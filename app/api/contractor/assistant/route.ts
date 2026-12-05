import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { getRequestUser } from '@/lib/server/require-admin';
import { buildAssistantSystemPrompt, trimChat, type PlaybookSection } from '@/lib/assistant-prompt';
import { logAiUsage, monthlyUsage } from '@/lib/server/ai-usage';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const MODEL = process.env.AI_ASSISTANT_MODEL || 'claude-sonnet-4-6';

/**
 * The signed-in contractor only. The profile is looked up from the session's user id,
 * never from anything the browser sends, so one contractor can never load another's data.
 */
async function getContractor(request: NextRequest) {
  const user = await getRequestUser(request);
  if (!user) return null;
  const db = createSupabaseAdminClient();
  const { data } = await db
    .from('contractor_profiles')
    .select('id, company_name, owner_name, city, state, years_in_business, website, business_website, phone, bio, business_description, archived')
    .eq('user_id', user.id)
    .maybeSingle();
  if (!data || data.archived === true) return null; // no profile yet: he has not finished his application
  return { db, contractor: data as any };
}

/** GET: this month's assistant usage, for the panel header. */
export async function GET(request: NextRequest) {
  const ctx = await getContractor(request);
  if (!ctx) return NextResponse.json({ error: 'Please sign in with your contractor account.' }, { status: 401 });
  const used = await monthlyUsage(ctx.db, ctx.contractor.id, 'assistant_chat');
  return NextResponse.json({ used, businessName: ctx.contractor.company_name || null });
}

/** POST { messages: [{role, content}] } -> { reply, used } */
export async function POST(request: NextRequest) {
  const ctx = await getContractor(request);
  if (!ctx) return NextResponse.json({ error: 'Please sign in with your contractor account.' }, { status: 401 });
  if (!process.env.ANTHROPIC_API_KEY) return NextResponse.json({ error: 'The assistant is not set up yet.' }, { status: 503 });

  const body = await request.json().catch(() => ({}));
  const messages = trimChat(Array.isArray(body?.messages) ? body.messages : []);
  if (!messages.length || messages[messages.length - 1].role !== 'user') {
    return NextResponse.json({ error: 'Type a message first.' }, { status: 400 });
  }

  const { db, contractor } = ctx;
  const [trades, counties, playbook] = await Promise.all([
    db.from('contractor_categories').select('categories(name)').eq('contractor_id', contractor.id),
    db.from('contractor_counties').select('counties(name, state_code)').eq('contractor_id', contractor.id),
    db.from('playbook_sections').select('chapter, section, title, body').eq('active', true).order('chapter').order('sort'),
  ]);

  const system = buildAssistantSystemPrompt(
    {
      companyName: contractor.company_name,
      ownerName: contractor.owner_name,
      city: contractor.city,
      state: contractor.state,
      trades: ((trades.data || []) as any[]).map((r) => r.categories?.name).filter(Boolean),
      serviceArea: ((counties.data || []) as any[])
        .map((r) => (r.counties ? `${r.counties.name}${r.counties.state_code ? `, ${r.counties.state_code}` : ''}` : null))
        .filter(Boolean) as string[],
      yearsInBusiness: contractor.years_in_business,
      website: contractor.business_website || contractor.website,
      phone: contractor.phone,
      about: contractor.business_description || contractor.bio,
    },
    (playbook.data || []) as PlaybookSection[],
  );

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 1500,
      // The system prompt (profile + Playbook) is the same on every turn, so it is cached.
      system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
      messages,
    }),
  });

  if (!res.ok) {
    console.error('[assistant] Anthropic error', res.status, (await res.text()).slice(0, 500));
    return NextResponse.json({ error: 'The Assistant could not answer just now. Please try again in a few minutes.' }, { status: 502 });
  }
  const data = await res.json();
  const reply = ((data.content || []) as any[]).filter((c) => c.type === 'text').map((c) => c.text).join('\n').trim();

  const usage = data.usage || {};
  await logAiUsage(db, {
    contractorId: contractor.id,
    feature: 'assistant_chat',
    model: data.model || MODEL,
    inputTokens: (usage.input_tokens || 0) + (usage.cache_read_input_tokens || 0) + (usage.cache_creation_input_tokens || 0),
    outputTokens: usage.output_tokens ?? null,
  });
  const used = await monthlyUsage(db, contractor.id, 'assistant_chat');
  return NextResponse.json({ reply: reply || 'Sorry, I did not get that. Could you ask again?', used });
}
