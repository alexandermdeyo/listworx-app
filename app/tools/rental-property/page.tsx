import { requireToolPage } from '@/lib/server/toolbox-page';
import { pageMetadata } from '@/lib/seo';
import PropertyCalc from '@/components/toolbox/PropertyCalc';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'Free Rental Property Calculator | ListWorx',
  description: 'See the monthly cash flow, cap rate, cash-on-cash return, GRM and DSCR on a rental property. Free, with a PDF download.',
  path: '/tools/rental-property',
});

/** Free for everyone. Publish state is checked on the server. */
export default async function Page() {
  const { viewer } = await requireToolPage('rental-property');
  return <PropertyCalc kind="rental" brand={{ companyName: viewer.profile?.companyName || '', logoUrl: viewer.profile?.logoUrl, member: viewer.logoOnPdfs }} />;
}
