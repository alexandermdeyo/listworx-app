import { requireToolPage } from '@/lib/server/toolbox-page';
import { pageMetadata } from '@/lib/seo';
import PropertyCalc from '@/components/toolbox/PropertyCalc';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'Free Home Sale Calculator: What Will I Walk Away With? | ListWorx',
  description: 'Estimate what you will walk away with when you sell your home, after the mortgage, commissions and closing costs. Free, with a PDF download.',
  path: '/tools/home-sale',
});

/** Free for everyone. Publish state is checked on the server. */
export default async function Page() {
  const { viewer } = await requireToolPage('home-sale');
  return <PropertyCalc kind="seller" brand={{ companyName: viewer.profile?.companyName || '', logoUrl: viewer.profile?.logoUrl, member: viewer.logoOnPdfs }} />;
}
