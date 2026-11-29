import type { NextRequest } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { getRequestUser } from '@/lib/server/require-admin';
import { sendEmail } from '@/lib/send-email';
import { brandedEmail, esc, BASE_URL } from '@/lib/server/notify';

export type PartnerViewer = { userId: string; partnerIds: string[]; isAdmin: boolean };

/** The signed-in partner (or admin) and the partner companies they manage. */
export async function getPartnerViewer(request: NextRequest): Promise<PartnerViewer | null> {
  const user = await getRequestUser(request);
  if (!user) return null;
  const db = createSupabaseAdminClient();
  const [{ data: role }, { data: links }] = await Promise.all([
    db.from('users').select('role').eq('id', user.id).maybeSingle(),
    db.from('promo_partner_users').select('partner_id').eq('user_id', user.id),
  ]);
  const isAdmin = role?.role === 'ADMIN';
  const partnerIds = (links || []).map((l: any) => l.partner_id);
  if (!isAdmin && (role?.role !== 'PARTNER' || !partnerIds.length)) return null;
  return { userId: user.id, partnerIds, isAdmin };
}

/**
 * Emails a one-time sign-in link for the partner dashboard. The link carries a
 * hashed token that /partner-portal/verify exchanges for a session, so no
 * password is ever set or typed.
 */
export async function sendPartnerSignInEmail(email: string, opts: { invited?: boolean; partnerName?: string } = {}) {
  const db = createSupabaseAdminClient();
  const { data, error } = await db.auth.admin.generateLink({ type: 'magiclink', email });
  const hashed = (data as any)?.properties?.hashed_token;
  if (error || !hashed) throw new Error(error?.message || 'Could not create a sign-in link.');
  const link = `${BASE_URL}/partner-portal/verify?token_hash=${encodeURIComponent(hashed)}`;
  const title = opts.invited
    ? `Your ListWorx partner dashboard is ready${opts.partnerName ? `, ${esc(opts.partnerName)}` : ''}`
    : 'Sign in to your ListWorx partner dashboard';
  await sendEmail({
    to: email,
    subject: opts.invited ? 'Your ListWorx partner dashboard' : 'Your ListWorx sign-in link',
    replyTo: 'adeyo@listworx.co',
    html: brandedEmail({
      kicker: 'ListWorx Partners',
      title,
      body: `<p>${
        opts.invited
          ? 'You now have your own ListWorx partner dashboard. See how many people visit your website from ListWorx each month, and send us updates to your listing.'
          : 'Use the button below to sign in. No password needed.'
      }</p><p>This link works once and expires in one hour. Next time, sign in at <a href="${BASE_URL}/partner-portal" style="color:#E85000;">listworx.co/partner-portal</a> and we will email you a new link.</p>
      <p>Didn't ask for this? You can ignore this email.</p>`,
      ctaLabel: 'Open my dashboard',
      ctaHref: link,
    }),
  });
}
