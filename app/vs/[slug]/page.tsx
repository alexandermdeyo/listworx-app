import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CompareTable, JoinRow, ReadingPage } from '@/components/site/CompareParts';
import { CHECKED_ON, COMPARISONS, getComparison } from '@/lib/compare';
import { pageMetadata } from '@/lib/seo';

export const dynamicParams = false;
export const generateStaticParams = () => COMPARISONS.map((c) => ({ slug: c.slug }));

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const c = getComparison(params.slug);
  return c ? pageMetadata({ title: c.title, description: c.description, path: `/vs/${c.slug}` }) : {};
}

export default function ComparePage({ params }: { params: { slug: string } }) {
  const c = getComparison(params.slug);
  if (!c) notFound();
  return (
    <ReadingPage eyebrow="For contractors" title={c.h1} intro={c.intro}>
      <section>
        <h2 className="mb-5 text-3xl font-bold">Side by side</h2>
        <CompareTable them={c.name} rows={c.rows} />
        {c.note && (
          <p className="mt-5 text-mkt-ink/75">
            {c.note.text}{' '}
            <a href={c.note.href} target="_blank" rel="noopener noreferrer" className="font-semibold text-lw-rust underline">{c.note.linkLabel}</a>
          </p>
        )}
      </section>
      <section className="grid gap-8 md:grid-cols-2">
        <div>
          <h2 className="text-2xl font-bold">{c.name} may fit you if</h2>
          <p className="mt-3 text-mkt-ink/75">{c.theyFit}</p>
        </div>
        <div>
          <h2 className="text-2xl font-bold">ListWorx may fit you if</h2>
          <p className="mt-3 text-mkt-ink/75">{c.weFit}</p>
        </div>
      </section>
      <JoinRow />
      <section className="text-sm text-mkt-ink/70">
        <h2 className="text-base font-bold text-mkt-ink">Where this comes from</h2>
        <p className="mt-2">
          Checked {CHECKED_ON}. Other companies change their prices and rules, so check with them before you decide. {c.name} is a trademark of its owner and isn&apos;t
          affiliated with ListWorx.
        </p>
        <ul className="mt-3 space-y-1.5">
          {c.sources.map((s) => (
            <li key={s.href}><a href={s.href} target="_blank" rel="noopener noreferrer" className="underline hover:text-lw-rust">{s.label}</a></li>
          ))}
        </ul>
        <p className="mt-5">
          More: <Link href="/flat-monthly-contractor-network" className="font-semibold text-lw-rust underline">how flat monthly contractor networks work</Link>
        </p>
      </section>
    </ReadingPage>
  );
}
