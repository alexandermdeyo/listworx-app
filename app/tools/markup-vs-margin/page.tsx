import { requireToolPage } from '@/lib/server/toolbox-page';
import { pageMetadata } from '@/lib/seo';
import MarkupMarginTool from './MarkupMarginTool';

export const dynamic = 'force-dynamic';

export const metadata = {
  ...pageMetadata({
    title: 'Markup vs Margin Calculator | ListWorx Toolbox',
    description: 'Convert markup to margin and back, and see the price and profit on your cost.',
    path: '/tools/markup-vs-margin',
  }),
  robots: { index: false, follow: false },
};

/** Paid (Growth and Business Pro) tool. Access is checked on the server. Business Pro members get their logo on the PDF. */
export default async function Page() {
  const { viewer } = await requireToolPage('markup-vs-margin');
  return <MarkupMarginTool brand={{ companyName: viewer.profile?.companyName || '', logoUrl: viewer.profile?.logoUrl, member: viewer.logoOnPdfs }} />;
}
