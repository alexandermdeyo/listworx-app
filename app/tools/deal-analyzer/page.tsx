import { requireToolPage } from '@/lib/server/toolbox-page';
import { pageMetadata } from '@/lib/seo';
import DealAnalyzer from '@/components/toolbox/DealAnalyzer';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'Free Real Estate Deal Analyzer | ListWorx',
  description: 'Paste a listing and see if it is a good buy. Checks ROI, NOI, MAO and creative financing like seller financing and subject-to. Free, with a PDF download.',
  path: '/tools/deal-analyzer',
});

/** Free for everyone. Publish state is checked on the server. */
export default async function Page() {
  const { viewer } = await requireToolPage('deal-analyzer');
  return <DealAnalyzer brand={{ companyName: viewer.profile?.companyName || '', logoUrl: viewer.profile?.logoUrl, member: viewer.logoOnPdfs }} />;
}
