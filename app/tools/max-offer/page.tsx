import { requireToolPage } from '@/lib/server/toolbox-page';
import { pageMetadata } from '@/lib/seo';
import PropertyCalc from '@/components/toolbox/PropertyCalc';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'Free Maximum Offer Calculator (70% Rule) | ListWorx',
  description: 'Use the 70% rule, or any percent you choose, to find your top offer on a house that needs work. See your profit with cash or a loan. Free PDF download.',
  path: '/tools/max-offer',
});

/** Free for everyone. Publish state is checked on the server. */
export default async function Page() {
  const { viewer } = await requireToolPage('max-offer');
  return <PropertyCalc kind="offer" brand={{ companyName: viewer.profile?.companyName || '', logoUrl: viewer.profile?.logoUrl, member: viewer.logoOnPdfs }} />;
}
