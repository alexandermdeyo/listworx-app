import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import ChecklistTool from '@/components/toolbox/ChecklistTool';
import { getChecklist } from '@/lib/toolbox/checklists';
import { getTool } from '@/lib/toolbox/registry';
import { requireToolPage } from '@/lib/server/toolbox-page';
import { pageMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

/** Every Toolbox checklist and form. Calculators have their own pages. */
export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const c = getChecklist(params.slug);
  const tool = getTool(params.slug);
  if (!c || !tool) return {};
  const meta = pageMetadata({ title: `${c.title} | ListWorx`, description: tool.summary, path: `/tools/${c.slug}` });
  // Free, published tools are public pages people can find; member tools stay out of search.
  return tool.access === 'free' && tool.status === 'published' ? meta : { ...meta, robots: { index: false, follow: false } };
}

export default async function ChecklistPage({ params }: { params: { slug: string } }) {
  const c = getChecklist(params.slug);
  if (!c) notFound();
  const { tool, viewer } = await requireToolPage(params.slug);
  return (
    <ChecklistTool
      c={c}
      free={tool.access === 'free'}
      faqs={c.faqs}
      brand={{ companyName: viewer.profile?.companyName || '', logoUrl: viewer.profile?.logoUrl, member: viewer.logoOnPdfs }}
    />
  );
}
