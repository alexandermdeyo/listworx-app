import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { requireAdminRequest } from '@/lib/server/require-admin';
import { ensurePartnerLogin, sendPartnerSignInEmail } from '@/lib/server/partner-access';

export const dynamic = 'force-dynamic';

/** GET ?partnerId= -> the logins that manage this partner. */
export async function GET(request: NextRequest) {
  if (!(await requireAdminRequest(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const partnerId = request.nextUrl.searchParams.get('partnerId') || '';
  const db = createSupabaseAdminClient();
  const { data: links } = await db.from('promo_partner_users').select('user_id, created_at').eq('partner_id', partnerId);
  const ids = (links || []).map((l: any) => l.user_id);
  const { data: users } = ids.length ? await db.from('users').select('id, email, name').in('id', ids) : { data: [] };
  return NextResponse.json({
    logins: (links || []).map((l: any) => ({ userId: l.user_id, email: (users || []).find((u: any) => u.id === l.user_id)?.email || '', name: (users || []).find((u: any) => u.id === l.user_id)?.name || '', addedAt: l.created_at })),
  });
}

/** POST { partnerId, email, name } -> create (or reuse) a partner login and email them a sign-in link. */
export async function POST(request: NextRequest) {
  if (!(await requireAdminRequest(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const partnerId = String(body.partnerId || '');
  const email = String(body.email || '').trim().toLowerCase();
  const name = String(body.name || '').trim().slice(0, 120);
  if (!partnerId || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Enter the partner contact’s email address.' }, { status: 400 });
  }
  const db = createSupabaseAdminClient();
  const { data: partner } = await db.from('promo_partners').select('id, name').eq('id', partnerId).maybeSingle();
  if (!partner) return NextResponse.json({ error: 'Partner not found.' }, { status: 404 });

  const login = await ensurePartnerLogin({ partnerId, email, name, partnerName: partner.name });
  if (!login.ok) return NextResponse.json({ error: login.error }, { status: login.status });

  try {
    await sendPartnerSignInEmail(email, { invited: true, partnerName: partner.name });
  } catch (err: any) {
    return NextResponse.json({ ok: true, warning: `Login added, but the invite email failed: ${err.message}` });
  }
  return NextResponse.json({ ok: true, message: `Invite sent to ${email}.` });
}

/** DELETE ?partnerId=&userId= -> remove a login's access to this partner. */
export async function DELETE(request: NextRequest) {
  if (!(await requireAdminRequest(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const partnerId = request.nextUrl.searchParams.get('partnerId') || '';
  const userId = request.nextUrl.searchParams.get('userId') || '';
  const { error } = await createSupabaseAdminClient().from('promo_partner_users').delete().eq('partner_id', partnerId).eq('user_id', userId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
