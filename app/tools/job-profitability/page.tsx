import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase-server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { checkToolAccess, getTool, tierHasDocLogo } from '@/lib/toolbox/registry';
import { pageMetadata } from '@/lib/seo';
import JobProfitabilityTool from './JobProfitabilityTool';

export const dynamic = 'force-dynamic';

export const metadata = {
  ...pageMetadata({
    title: 'Job Profitability Calculator | ListWorx Toolbox',
    description: 'Know what to charge, or see what a job really leaves you after every cost and your overhead.',
    path: '/tools/job-profitability',
  }),
  robots: { index: false, follow: false },
};

/**
 * Paid tool (Growth and Business Pro). Access is checked here on the server; while the tool
 * is a draft only admins can open it. Business Pro members get their logo on the PDF.
 */
export default async function JobProfitabilityPage() {
  const tool = getTool('job-profitability');
  let viewer = { signedIn: false, tier: null as string | null, isAdmin: false };
  let companyName = '';
  let logoUrl: string | null = null;
  try {
    const { data } = await createClient().auth.getUser();
    if (data.user) {
      const admin = createSupabaseAdminClient();
      const [{ data: u }, { data: cp }] = await Promise.all([
        admin.from('users').select('role').eq('id', data.user.id).maybeSingle(),
        admin.from('contractor_profiles').select('*').eq('user_id', data.user.id).maybeSingle(),
      ]);
      viewer = { signedIn: true, tier: (cp?.tier as string) || null, isAdmin: u?.role === 'ADMIN' };
      companyName = (cp?.company_name as string) || '';
      logoUrl = (cp?.logo_url as string) || null;
    }
  } catch {
    /* signed out */
  }
  if (!checkToolAccess(tool, viewer as Parameters<typeof checkToolAccess>[1]).ok) notFound();
  return <JobProfitabilityTool brand={{ companyName, logoUrl, member: tierHasDocLogo(viewer.tier) }} />;
}
