import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { requireAdminRequest } from '@/lib/server/require-admin';
import { extractRatings } from '@/lib/call-tracker';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const LIST_COLUMNS = 'id, business_name, trade, contact_person, phone, email, city, already_invited, handling_status, last_touch_at, contractor_profile_id, contractor_application_id, notes';

/** GET ?q=&trade=&city=&invited=&status=&page= -> contacts page + filter options. */
export async function GET(request: NextRequest) {
  if (!(await requireAdminRequest(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const db = createSupabaseAdminClient();
  const sp = request.nextUrl.searchParams;
  const page = Math.max(0, Number(sp.get('page')) || 0);
  const size = 50;
  let q = db.from('contractor_contacts').select(LIST_COLUMNS, { count: 'exact' });
  const text = (sp.get('q') || '').trim();
  if (text) {
    const t = text.replace(/[%,()]/g, ' ');
    q = q.or(`business_name.ilike.%${t}%,contact_person.ilike.%${t}%,email.ilike.%${t}%,phone.ilike.%${t}%`);
  }
  for (const [param, col] of [['trade', 'trade'], ['city', 'city'], ['invited', 'already_invited'], ['status', 'handling_status']] as const) {
    const v = sp.get(param);
    if (v === '(blank)') q = q.is(col, null);
    else if (v) q = q.eq(col, v);
  }
  const { data, count, error } = await q.order('business_name').range(page * size, page * size + size - 1);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  let options: Record<string, string[]> | undefined;
  if (sp.get('withOptions')) {
    const all: any[] = [];
    for (let from = 0; ; from += 1000) {
      const { data: chunk } = await db.from('contractor_contacts').select('trade, city, already_invited').range(from, from + 999);
      all.push(...(chunk || []));
      if (!chunk || chunk.length < 1000) break;
    }
    const uniq = (k: string) => Array.from(new Set(all.map((r) => r[k] ?? '(blank)'))).sort();
    options = { trade: uniq('trade'), city: uniq('city'), invited: uniq('already_invited') };
  }
  const contacts = ((data || []) as any[]).map(({ notes, ...c }) => ({ ...c, ratings: extractRatings(notes) }));
  return NextResponse.json({ contacts, total: count ?? 0, page, size, options });
}

/**
 * POST { action: 'preview', contacts } -> matches with existing members/applicants and how many are already imported.
 * POST { action: 'import', contacts, links: { [business_name]: { profileId?, applicationId? } } } -> inserts every row exactly as given.
 */
export async function POST(request: NextRequest) {
  if (!(await requireAdminRequest(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const db = createSupabaseAdminClient();
  const body = await request.json().catch(() => ({}));
  const contacts: Record<string, string | null>[] = Array.isArray(body?.contacts) ? body.contacts : [];

  if (body?.action === 'preview') {
    const [profiles, apps, existing] = await Promise.all([
      db.from('contractor_profiles').select('id, company_name, partner_status'),
      db.from('contractor_applications').select('id, company_name, business_name, status'),
      db.from('contractor_contacts').select('id', { count: 'exact', head: true }),
    ]);
    const names = new Set(contacts.map((c) => c.business_name));
    const matches: any[] = [];
    for (const p of (profiles.data || []) as any[]) if (p.company_name && names.has(p.company_name)) matches.push({ business_name: p.company_name, kind: 'member', id: p.id, status: p.partner_status });
    for (const a of (apps.data || []) as any[]) {
      const n = names.has(a.business_name) ? a.business_name : names.has(a.company_name) ? a.company_name : null;
      if (n) matches.push({ business_name: n, kind: 'application', id: a.id, status: a.status });
    }
    return NextResponse.json({ rows: contacts.length, alreadyImported: existing.count ?? 0, matches });
  }

  if (body?.action === 'import') {
    const links: Record<string, { profileId?: string; applicationId?: string }> = body?.links || {};
    const rows = contacts.map((c) => ({
      ...c,
      business_name: c.business_name || '(no name)',
      contractor_profile_id: links[c.business_name || '']?.profileId || null,
      contractor_application_id: links[c.business_name || '']?.applicationId || null,
      handling_status: links[c.business_name || '']?.profileId ? 'member' : links[c.business_name || '']?.applicationId ? 'applied' : 'not_contacted',
    }));
    let inserted = 0;
    for (let i = 0; i < rows.length; i += 200) {
      const { error, count } = await db.from('contractor_contacts').insert(rows.slice(i, i + 200), { count: 'exact' });
      if (error) return NextResponse.json({ error: `Stopped at row ${i + 1}: ${error.message}`, inserted }, { status: 500 });
      inserted += count ?? 0;
    }
    // Link existing call cards (like the seeded founding calls) to their new contractor records by exact Business Name.
    let linkedCalls = 0;
    const { data: unlinked } = await db.from('call_list_items').select('id, company, background').is('contact_id', null);
    for (const item of (unlinked || []) as any[]) {
      const { data: match } = await db.from('contractor_contacts').select('id, notes').eq('business_name', item.company).limit(2);
      if (match && match.length === 1) {
        await db.from('call_list_items').update({ contact_id: match[0].id, ...(item.background ? {} : { background: match[0].notes ? String(match[0].notes).slice(0, 280) : null }) }).eq('id', item.id);
        await db.from('contractor_contacts').update({ handling_status: 'call_list' }).eq('id', match[0].id).eq('handling_status', 'not_contacted');
        linkedCalls++;
      }
    }
    return NextResponse.json({ inserted, linkedCalls });
  }
  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}
