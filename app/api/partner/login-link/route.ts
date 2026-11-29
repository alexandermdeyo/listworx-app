import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { sendPartnerSignInEmail } from '@/lib/server/partner-access';

export const dynamic = 'force-dynamic';

/**
 * POST { email } -> emails a sign-in link if the address belongs to a partner
 * login. The reply is the same either way, so it never reveals who is a partner.
 */
export async function POST(request: NextRequest) {
  const { email } = await request.json().catch(() => ({ email: '' }));
  const clean = String(email || '').trim().toLowerCase();
  const ok = NextResponse.json({ ok: true, message: 'If that email has a ListWorx partner login, a sign-in link is on its way.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean) || clean.length > 200) return ok;
  try {
    const db = createSupabaseAdminClient();
    const { data: user } = await db.from('users').select('id, role').eq('email', clean).maybeSingle();
    if (!user || user.role !== 'PARTNER') return ok;
    const { data: link } = await db.from('promo_partner_users').select('partner_id').eq('user_id', user.id).limit(1);
    if (!link?.length) return ok;
    await sendPartnerSignInEmail(clean);
  } catch (err) {
    console.error('[partner/login-link]', err);
  }
  return ok;
}
