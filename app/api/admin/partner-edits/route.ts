import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { requireAdminRequest } from '@/lib/server/require-admin';
import { splitPartnerEdit } from '@/lib/partners/rules';

export const dynamic = 'force-dynamic';

/** GET -> partner changes waiting for review. */
export async function GET(request: NextRequest) {
  if (!(await requireAdminRequest(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const db = createSupabaseAdminClient();
  const { data } = await db
    .from('promo_partner_edits')
    .select('id, partner_id, changes, created_at, promo_partners(name)')
    .eq('status', 'pending')
    .order('created_at', { ascending: true });
  return NextResponse.json({
    edits: (data || []).map((e: any) => ({ ...e, partner_name: Array.isArray(e.promo_partners) ? e.promo_partners[0]?.name : e.promo_partners?.name })),
  });
}

/** POST { id, action: 'approve' | 'reject', note } */
export async function POST(request: NextRequest) {
  const adminId = await requireAdminRequest(request);
  if (!adminId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id, action, note } = await request.json().catch(() => ({}));
  if (!id || !['approve', 'reject'].includes(action)) return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  const db = createSupabaseAdminClient();
  const { data: edit } = await db.from('promo_partner_edits').select('*').eq('id', id).eq('status', 'pending').maybeSingle();
  if (!edit) return NextResponse.json({ error: 'Already reviewed.' }, { status: 409 });
  const now = new Date().toISOString();

  if (action === 'approve') {
    const { pub, priv } = splitPartnerEdit(edit.changes || {});
    if (Object.keys(pub).length) {
      const { error } = await db.from('promo_partners').update({ ...pub, updated_at: now }).eq('id', edit.partner_id);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (Object.keys(priv).length) {
      const { error } = await db.from('promo_partner_private').upsert({ partner_id: edit.partner_id, ...priv, updated_at: now }, { onConflict: 'partner_id' });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }
  await db
    .from('promo_partner_edits')
    .update({ status: action === 'approve' ? 'approved' : 'rejected', admin_note: String(note || '').slice(0, 300) || null, reviewed_at: now })
    .eq('id', id);
  return NextResponse.json({ ok: true });
}
