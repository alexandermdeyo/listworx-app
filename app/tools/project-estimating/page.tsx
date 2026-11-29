import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase-server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { checkToolAccess, getTool, tierHasPaidTools } from '@/lib/toolbox/registry';
import { pageMetadata } from '@/lib/seo';
import EstimatingTool, { type ContractorProfile } from './EstimatingTool';

export const dynamic = 'force-dynamic';

export const metadata = {
  ...pageMetadata({
    title: 'Project Estimating Worksheet | ListWorx Toolbox',
    description: 'Build an estimate from your real costs and markup, then print a customer quote and your own job sheet.',
    path: '/tools/project-estimating',
  }),
  robots: { index: false, follow: false },
};

/**
 * Paid tool (Growth and Business Pro). Access is checked here on the server; while the tool
 * is a draft only admins can open it. The contractor's own profile fills in the business details.
 */
export default async function ProjectEstimatingPage() {
  const tool = getTool('project-estimating');
  let viewer = { signedIn: false, tier: null as string | null, isAdmin: false };
  let profile: ContractorProfile | undefined;
  try {
    const { data } = await createClient().auth.getUser();
    if (data.user) {
      const admin = createSupabaseAdminClient();
      const [{ data: u }, { data: cp }] = await Promise.all([
        admin.from('users').select('role').eq('id', data.user.id).maybeSingle(),
        admin.from('contractor_profiles').select('*').eq('user_id', data.user.id).maybeSingle(),
      ]);
      viewer = { signedIn: true, tier: (cp?.tier as string) || null, isAdmin: u?.role === 'ADMIN' };
      if (cp) {
        profile = {
          companyName: cp.company_name,
          ownerName: cp.owner_name,
          phone: cp.phone,
          email: cp.email,
          licenseNumber: cp.license_number ?? null,
          logoUrl: cp.logo_url,
        };
      }
    }
  } catch {
    /* signed out */
  }
  if (!checkToolAccess(tool, viewer as Parameters<typeof checkToolAccess>[1]).ok) notFound();
  return <EstimatingTool profile={profile} member={tierHasPaidTools(viewer.tier as never)} />;
}
