import Link from 'next/link';
import { ReadingPage } from '@/components/site/CompareParts';
import { getCoverage } from '@/lib/server/coverage';
import { PROGRESS } from '@/lib/progress';
import { pageMetadata } from '@/lib/seo';

export const revalidate = 3600;

export const metadata = pageMetadata({
  title: 'Building ListWorx: What Changed and When',
  description: 'A dated log of what ListWorx has added for contractors, homeowners, and realtors in Middle Tennessee, with the live county count.',
  path: '/building-listworx',
});

const day = (d: string) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date(`${d}T00:00:00Z`));

export default async function ProgressPage() {
  const coverage = await getCoverage();
  return (
    <ReadingPage eyebrow="Building ListWorx" title="What changed, and when" intro="We’re a new network, and we’d rather show you the work than tell you how big we are.">
      {coverage && (
        <p className="rounded-2xl bg-brand-mist p-6 text-lg">
          <strong>Live now: {coverage.services} {coverage.serviceLabel} in {coverage.counties} Tennessee {coverage.counties === 1 ? 'county' : 'counties'}.</strong> As of {coverage.asOf}.
        </p>
      )}
      <ol className="divide-y divide-zinc-200">
        {PROGRESS.map((p) => (
          <li key={p.title} className="grid gap-2 py-6 first:pt-0 md:grid-cols-[200px_1fr]">
            <time dateTime={p.date} className="font-semibold text-mkt-ink/65">{day(p.date)}</time>
            <div>
              <h2 className="text-xl font-bold">{p.title}</h2>
              <p className="mt-1 text-mkt-ink/75">{p.body}</p>
              {p.href && <Link href={p.href} className="mt-2 inline-block font-semibold text-lw-rust underline">{p.cta}</Link>}
            </div>
          </li>
        ))}
      </ol>
    </ReadingPage>
  );
}
