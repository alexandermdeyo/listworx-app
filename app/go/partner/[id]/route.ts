import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { getRequestUser } from '@/lib/server/require-admin';
import { isBotUserAgent, isPartnerLive, normalizePlacement, safePartnerLink } from '@/lib/partners/rules';
import { BASE_URL } from '@/lib/server/notify';

export const dynamic = 'force-dynamic';

/**
 * /go/partner/<id>?from=home -> counts one click for the partner, then sends
 * the visitor to the partner's website. Unknown, hidden or expired partners
 * go back to the ListWorx home page. Counting never blocks the redirect.
 */
export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  // Behind Netlify, request.url can be the internal deploy host; send people to the real site.
  const home = new URL('/', BASE_URL);
  const id = String(params.id || '');
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.redirect(home, 302);

  const db = createSupabaseAdminClient();
  const { data: partner } = await db
    .from('promo_partners')
    .select('id, link_url, is_visible, logo_url, starts_at, ends_at')
    .eq('id', id)
    .maybeSingle();
  const target = partner && isPartnerLive(partner) ? safePartnerLink(partner.link_url) : null;
  if (!target) return NextResponse.redirect(home, 302);

  if (!isBotUserAgent(request.headers.get('user-agent'))) {
    try {
      let contractorId: string | null = null;
      const user = await getRequestUser(request);
      if (user) {
        const { data: c } = await db.from('contractor_profiles').select('id').eq('user_id', user.id).maybeSingle();
        contractorId = c?.id || null;
      }
      await db.from('promo_partner_clicks').insert({
        partner_id: id,
        placement: normalizePlacement(request.nextUrl.searchParams.get('from')),
        contractor_id: contractorId,
      });
    } catch (err) {
      console.error('[go/partner] click not recorded:', err);
    }
  }

  const res = NextResponse.redirect(target, 302);
  res.headers.set('Cache-Control', 'no-store');
  res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return res;
}
