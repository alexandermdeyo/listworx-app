import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { requireAdminRequest } from '@/lib/server/require-admin';
import { buildAdminAssistantPrompt, trimChat, type PlaybookSection } from '@/lib/assistant-prompt';
import { logAiUsage } from '@/lib/server/ai-usage';
import { ADMIN_TOOLS, adminSchemaSummary, runAdminTool } from '@/lib/server/admin-assistant-tools';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const MODEL = process.env.AI_ASSISTANT_MODEL || 'claude-sonnet-4-6';

async function monthlyAdminUsage(db: ReturnType<typeof createSupabaseAdminClient>, adminId: string) {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 6));
  const { count } = await db.from('ai_usage_log').select('id', { count: 'exact', head: true }).eq('admin_user_id', adminId).gte('created_at', start.toISOString());
  return count || 0;
}

/** GET: this month's admin assistant usage. */
export async function GET(request: NextRequest) {
  const adminId = await requireAdminRequest(request);
  if (!adminId) return NextResponse.json({ error: 'Admin sign-in required.' }, { status: 401 });
  return NextResponse.json({ used: await monthlyAdminUsage(createSupabaseAdminClient(), adminId) });
}

/** POST { messages } -> { reply, used }. Admin only. */
export async function POST(request: NextRequest) {
  const adminId = await requireAdminRequest(request);
  if (!adminId) return NextResponse.json({ error: 'Admin sign-in required.' }, { status: 401 });
  if (!process.env.ANTHROPIC_API_KEY) return NextResponse.json({ error: 'The assistant is not set up yet: the Claude API key is missing.' }, { status: 503 });

  const body = await request.json().catch(() => ({}));
  const messages = trimChat(Array.isArray(body?.messages) ? body.messages : []);
  if (!messages.length || messages[messages.length - 1].role !== 'user') return NextResponse.json({ error: 'Type a message first.' }, { status: 400 });

  const db = createSupabaseAdminClient();
  const [playbook, me] = await Promise.all([
    db.from('playbook_sections').select('chapter, section, title, body').eq('active', true).order('chapter').order('sort'),
    db.from('users').select('name').eq('id', adminId).maybeSingle(),
  ]);
  const system = buildAdminAssistantPrompt((playbook.data || []) as PlaybookSection[], (me.data as any)?.name, adminSchemaSummary());

  // Tool loop: Claude may read ListWorx data (read only) a few times before answering.
  const convo: any[] = [...messages];
  let inputTokens = 0;
  let outputTokens = 0;
  let model = MODEL;
  let reply = '';
  const started = Date.now();
  for (let round = 0; round < 8; round++) {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 2500,
        system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
        tools: ADMIN_TOOLS,
        messages: convo,
      }),
    });
    if (!res.ok) {
      const detail = (await res.text()).slice(0, 500);
      console.error('[admin-assistant] Anthropic error', res.status, detail);
      const keyProblem = res.status === 401 || res.status === 403;
      return NextResponse.json({ error: keyProblem ? 'The Claude API key on this site is not valid. Update ANTHROPIC_API_KEY in Netlify.' : 'The assistant could not answer just now. Please try again.' }, { status: 502 });
    }
    const data = await res.json();
    model = data.model || MODEL;
    const u = data.usage || {};
    inputTokens += (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0);
    outputTokens += u.output_tokens || 0;
    const content = (data.content || []) as any[];
    reply = content.filter((c) => c.type === 'text').map((c) => c.text).join('\n').trim();
    const calls = content.filter((c) => c.type === 'tool_use');
    if (data.stop_reason !== 'tool_use' || !calls.length) break;
    if (Date.now() - started > 40000) { reply = reply || 'That lookup is taking too long. Try a narrower question.'; break; }
    convo.push({ role: 'assistant', content });
    const results = await Promise.all(calls.map(async (c) => ({ type: 'tool_result', tool_use_id: c.id, content: await runAdminTool(db, c.name, c.input) })));
    convo.push({ role: 'user', content: results });
  }
  await logAiUsage(db, { adminUserId: adminId, feature: 'admin_assistant', model, inputTokens, outputTokens });
  return NextResponse.json({ reply: reply || 'Sorry, I did not get that. Could you ask again?', used: await monthlyAdminUsage(db, adminId) });
}
