import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase-server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { getVerifiedMembership } from '@/lib/server/membership';
import { checkToolAccess, getTool, tierHasDocLogo, type Tool } from '@/lib/toolbox/registry';

export type PageViewer = {
  signedIn: boolean;
  isAdmin: boolean;
  /** Verified from the subscriptions table, never from the browser. */
  tier: string | null;
  profile: {
    companyName: string;
    ownerName: string;
    phone: string;
    email: string;
    licenseNumber: string;
    logoUrl: string | null;
  } | null;
  /** True only for Business Pro: their logo goes on PDFs. */
  logoOnPdfs: boolean;
};

/** Who is viewing a Toolbox page, read from their session cookie and checked on the server. */
export async function getPageViewer(): Promise<PageViewer> {
  const empty: PageViewer = { signedIn: false, isAdmin: false, tier: null, profile: null, logoOnPdfs: false };
  try {
    const { data } = await createClient().auth.getUser();
    if (!data.user) return empty;
    const db = createSupabaseAdminClient();
    const [membership, { data: u }, { data: cp }] = await Promise.all([
      getVerifiedMembership(data.user.id),
      db.from('users').select('role').eq('id', data.user.id).maybeSingle(),
      db.from('contractor_profiles').select('*').eq('user_id', data.user.id).maybeSingle(),
    ]);
    const tier = membership.tier || null;
    return {
      signedIn: true,
      isAdmin: u?.role === 'ADMIN',
      tier,
      profile: cp
        ? {
            companyName: cp.company_name || '',
            ownerName: cp.owner_name || '',
            phone: cp.phone || '',
            email: cp.email || '',
            licenseNumber: cp.license_number || '',
            logoUrl: cp.logo_url || null,
          }
        : null,
      logoOnPdfs: tierHasDocLogo(tier),
    };
  } catch {
    return empty;
  }
}

/**
 * Server-side gate for a tool page. Drafts and unknown tools 404 for everyone but admins.
 * A paid tool a visitor can't open redirects them to the Toolbox page, which explains the plans.
 */
export async function requireToolPage(slug: string): Promise<{ tool: Tool; viewer: PageViewer }> {
  const tool = getTool(slug);
  const viewer = await getPageViewer();
  const access = checkToolAccess(tool, viewer);
  if (!tool || !access.ok) {
    if (tool && access.ok === false && (access.reason === 'sign_in' || access.reason === 'upgrade')) {
      redirect(`/toolbox?locked=${encodeURIComponent(slug)}`);
    }
    notFound();
  }
  return { tool: tool as Tool, viewer };
}
