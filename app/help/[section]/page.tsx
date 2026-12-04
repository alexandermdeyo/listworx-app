import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Navigation from '@/components/Navigation';
import { PageShell } from '@/components/design-system';
import { FIRST_VISIT_SECTIONS, getFirstVisitSection } from '@/lib/first-visit';

// Short help pages behind the dashboard's first-visit "Learn More" buttons.
export function generateStaticParams() {
  return FIRST_VISIT_SECTIONS.map((s) => ({ section: s.key }));
}

export function generateMetadata({ params }: { params: { section: string } }): Metadata {
  const info = getFirstVisitSection(params.section);
  return { title: info ? `${info.title} help | ListWorx` : 'Help | ListWorx', robots: { index: false, follow: false } };
}

export default function SectionHelpPage({ params }: { params: { section: string } }) {
  const info = getFirstVisitSection(params.section);
  if (!info) notFound();

  return (
    <PageShell surface="marketing">
      <Navigation variant="light" />
      <main className="mx-auto max-w-2xl px-4 py-10 md:py-14">
        <p className="text-sm font-semibold uppercase tracking-widest text-brand-orange">Dashboard help</p>
        <h1 className="mt-2 text-3xl font-bold text-mkt-ink md:text-4xl">{info.title}</h1>
        <div className="mt-6 space-y-4 text-lg leading-relaxed text-mkt-ink/80">
          {info.help.map((para) => (
            <p key={para}>{para}</p>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/contractor-dashboard" className="inline-flex min-h-[44px] items-center rounded-lg bg-brand-orange px-5 font-bold text-white hover:bg-brand-orange-hover">
            Back to my dashboard
          </Link>
          <a href="mailto:adeyo@listworx.co" className="inline-flex min-h-[44px] items-center rounded-lg border border-gray-300 px-5 font-semibold text-mkt-ink hover:bg-gray-50">
            Still have a question? Email us
          </a>
        </div>
      </main>
    </PageShell>
  );
}
