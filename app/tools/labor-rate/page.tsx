import { requireToolPage } from '@/lib/server/toolbox-page';
import { pageMetadata } from '@/lib/seo';
import LaborRateTool from './LaborRateTool';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'Free Labor Rate Calculator for Contractors | ListWorx',
  description:
    'Find what an hour of labor really costs once payroll taxes, workers’ comp, benefits and unbilled time are counted, and the rate you need to bill. Free, with a PDF download.',
  path: '/tools/labor-rate',
});

/** Free tool, open to everyone once published. */
export default async function LaborRatePage() {
  await requireToolPage('labor-rate');
  return <LaborRateTool />;
}
