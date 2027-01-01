import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import Navigation from '@/components/Navigation';
import { PageShell } from '@/components/design-system';
import Brushstroke from '@/components/brand/Brushstroke';
import type { Row } from '@/lib/compare';

/** Shared shell for the plain reading pages: comparisons, the category page, and the progress page. */
export function ReadingPage({ eyebrow, title, intro, children }: { eyebrow: string; title: string; intro: string; children: ReactNode }) {
  return (
    <PageShell surface="marketing">
      <Navigation variant="light" />
      <section className="relative overflow-hidden bg-brand-navy text-white">
        <Brushstroke variant="corner" className="pointer-events-none absolute left-0 top-0 z-10 w-[110px] md:w-[180px]" />
        <div className="relative z-20 mx-auto max-w-5xl px-6 py-12 md:py-16">
          <p className="lw-label-lg mb-3 !text-white">{eyebrow}</p>
          <h1 className="max-w-3xl text-4xl font-bold tracking-tight md:text-6xl">{title}</h1>
          <p className="mt-5 max-w-2xl text-lg text-white/85">{intro}</p>
        </div>
      </section>
      <div className="mx-auto max-w-5xl space-y-12 px-6 py-12 text-mkt-ink md:py-14">{children}</div>
    </PageShell>
  );
}

/** Side-by-side on a computer, stacked cards on a phone, so nothing scrolls sideways. */
export function CompareTable({ them, rows }: { them: string; rows: Row[] }) {
  return (
    <div role="table" aria-label={`${them} compared with ListWorx`} className="overflow-hidden rounded-2xl border border-zinc-200">
      <div role="row" className="hidden bg-brand-navy font-bold text-white md:grid md:grid-cols-[0.8fr_1.1fr_1.1fr]">
        <span role="columnheader" className="p-4">What to compare</span>
        <span role="columnheader" className="p-4">{them}</span>
        <span role="columnheader" className="p-4">ListWorx</span>
      </div>
      {rows.map((r) => (
        <div role="row" key={r.label} className="grid border-t border-zinc-200 first:border-t-0 md:grid-cols-[0.8fr_1.1fr_1.1fr]">
          <span role="rowheader" className="bg-brand-mist p-4 font-bold">{r.label}</span>
          <span role="cell" className="p-4 text-mkt-ink/75"><span className="block text-sm font-bold text-mkt-ink md:hidden">{them}</span>{r.them}</span>
          <span role="cell" className="border-t border-zinc-100 p-4 md:border-l md:border-t-0"><span className="block text-sm font-bold text-lw-rust md:hidden">ListWorx</span>{r.us}</span>
        </div>
      ))}
    </div>
  );
}

export function JoinRow() {
  return (
    <div className="flex flex-col items-start gap-4 rounded-2xl bg-brand-navy p-6 text-white sm:flex-row sm:items-center sm:justify-between">
      <p className="text-lg font-bold">Join the network free. No credit card, no per-lead fees.</p>
      <div className="flex flex-wrap gap-3">
        <Link href="/apply" className="br-btn-primary">Join ListWorx Free <ArrowRight className="h-4 w-4" /></Link>
        <Link href="/pricing" className="br-btn-outline-light">See pricing</Link>
      </div>
    </div>
  );
}
