import { requireToolPage } from '@/lib/server/toolbox-page';
import { pageMetadata } from '@/lib/seo';
import EstimatingTool from './EstimatingTool';

export const dynamic = 'force-dynamic';

export const metadata = {
  ...pageMetadata({
    title: 'Project Estimating Worksheet | ListWorx Toolbox',
    description: 'Build an estimate from your real costs and markup, then print a customer quote and your own job sheet.',
    path: '/tools/project-estimating',
  }),
  robots: { index: false, follow: false },
};

/** Paid tool (Growth and Business Pro). Access is checked on the server; the member's profile fills in their business details. */
export default async function ProjectEstimatingPage() {
  const { viewer } = await requireToolPage('project-estimating');
  const p = viewer.profile;
  return (
    <EstimatingTool
      profile={p ? { companyName: p.companyName, ownerName: p.ownerName, phone: p.phone, email: p.email, licenseNumber: p.licenseNumber, logoUrl: p.logoUrl } : undefined}
      member={viewer.logoOnPdfs}
    />
  );
}
