import { requireToolPage } from '@/lib/server/toolbox-page';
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

/** Paid tool (Growth and Business Pro). Access is checked on the server. Business Pro members get their logo on the PDF. */
export default async function JobProfitabilityPage() {
  const { viewer } = await requireToolPage('job-profitability');
  return <JobProfitabilityTool brand={{ companyName: viewer.profile?.companyName || '', logoUrl: viewer.profile?.logoUrl, member: viewer.logoOnPdfs }} />;
}
