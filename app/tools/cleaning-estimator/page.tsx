import { requireToolPage } from '@/lib/server/toolbox-page';
import { pageMetadata } from '@/lib/seo';
import CleaningEstimatorTool from './CleaningEstimatorTool';

export const dynamic = 'force-dynamic';

export const metadata = {
  ...pageMetadata({
    title: 'Cleaning Job Estimator | ListWorx Toolbox',
    description: 'Price residential and commercial cleans, one time or recurring, from your own production rate and costs.',
    path: '/tools/cleaning-estimator',
  }),
  robots: { index: false, follow: false },
};

/** Paid (Growth and Business Pro) tool. Access is checked on the server. Business Pro members get their logo on the PDF. */
export default async function Page() {
  const { viewer } = await requireToolPage('cleaning-estimator');
  return <CleaningEstimatorTool brand={{ companyName: viewer.profile?.companyName || '', logoUrl: viewer.profile?.logoUrl, member: viewer.logoOnPdfs }} />;
}
