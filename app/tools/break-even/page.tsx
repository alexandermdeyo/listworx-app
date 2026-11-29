import { requireToolPage } from '@/lib/server/toolbox-page';
import { pageMetadata } from '@/lib/seo';
import BreakEvenTool from './BreakEvenTool';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'Free Break-Even Calculator for Contractors | ListWorx',
  description: 'Find how many jobs and how much in sales it takes each month to cover the cost of running your business. Free, with a PDF download.',
  path: '/tools/break-even',
});

/** Free tool. Access is checked on the server. Business Pro members get their logo on the PDF. */
export default async function Page() {
  const { viewer } = await requireToolPage('break-even');
  return <BreakEvenTool brand={{ companyName: viewer.profile?.companyName || '', logoUrl: viewer.profile?.logoUrl, member: viewer.logoOnPdfs }} />;
}
