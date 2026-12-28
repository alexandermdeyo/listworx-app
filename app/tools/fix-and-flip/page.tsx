import { requireToolPage } from '@/lib/server/toolbox-page';
import { pageMetadata } from '@/lib/seo';
import PropertyCalc from '@/components/toolbox/PropertyCalc';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'Free Fix and Flip Calculator | ListWorx',
  description: 'Find the most you can pay for a house and still make the profit you want, after repairs, holding and selling costs. Free, with a PDF download.',
  path: '/tools/fix-and-flip',
});

/** Free for everyone. Publish state is checked on the server. */
export default async function Page() {
  const { viewer } = await requireToolPage('fix-and-flip');
  return <PropertyCalc kind="flip" brand={{ companyName: viewer.profile?.companyName || '', logoUrl: viewer.profile?.logoUrl, member: viewer.logoOnPdfs }} />;
}
