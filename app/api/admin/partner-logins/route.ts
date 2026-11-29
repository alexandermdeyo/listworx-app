import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { requireAdminRequest } from '@/lib/server/require-admin';
import { sendPartnerSignInEmail } from '@/lib/server/partner-access';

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

  let userId: string;
  const { data: existing } = await db.from('users').select('id, role').eq('email', email).maybeSingle();
  if (existing) {
    // Never turn a contractor, homeowner, realtor or admin account into a partner login.
    if (existing.role !== 'PARTNER') {
      return NextResponse.json(
        { error: `That email already has a ListWorx ${String(existing.role).toLowerCase()} account. Use a different email for the partner login.` },
        { status: 409 },
      );
    }
    userId = existing.id;
  } else {
    const { data: created, error } = await db.auth.admin.createUser({ email, email_confirm: true, user_metadata: { name, account_type: 'partner' } });
    if (error || !created.user) {
      return NextResponse.json({ error: error?.message?.includes('already') ? 'That email already has a login. Ask us to link it.' : error?.message || 'Could not create the login.' }, { status: 409 });
    }
    userId = created.user.id;
    const { error: rowError } = await db.from('users').insert({ id: userId, role: 'PARTNER', name: name || partner.name, email });
    if (rowError) return NextResponse.json({ error: `Login created, but the profile failed: ${rowError.message}` }, { status: 500 });
  }

  const { error: linkError } = await db.from('promo_partner_users').upsert({ user_id: userId, partner_id: partnerId }, { onConflict: 'user_id,partner_id' });
  if (linkError) return NextResponse.json({ error: linkError.message }, { status: 500 });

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
