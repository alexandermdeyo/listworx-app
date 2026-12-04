'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { BookOpen, ChevronDown } from 'lucide-react';
import Navigation from '@/components/Navigation';
import { PageShell } from '@/components/design-system';
import Brushstroke from '@/components/brand/Brushstroke';
import { PrintStyles } from '@/components/toolbox/ToolDocument';

/** Shared building blocks so every Toolbox calculator looks and works the same. */

export const inputClass =
  'h-12 w-full rounded-lg border !border-mailer-border !bg-mailer-black/60 px-4 text-base !text-white placeholder:text-white/40 focus:!border-lw-rust focus:outline-none focus:ring-2 focus:ring-lw-rust/40';

export const num = (v: string) => (v.trim() === '' ? 0 : Number(v.replace(/[$,%\s]/g, '')));

export function ToolPage({ free, title, accent, intro, children }: { free: boolean; title: string; accent: string; intro: string; children: ReactNode }) {
  return (
    <PageShell surface="marketing" className="!bg-mailer-black !text-white">
      <PrintStyles />
      <Navigation variant="light" />
      <section className="relative overflow-hidden bg-mailer-black pb-8 pt-12 md:pt-16">
        <Brushstroke variant="corner" className="pointer-events-none absolute left-0 top-0 z-0 w-[110px] md:w-[180px]" />
        <div className="container relative z-10 mx-auto max-w-6xl px-4">
          <p className="lw-label !text-white mb-3 pl-[72px] md:pl-0">{free ? 'Free tool' : 'Members'} · ListWorx Toolbox</p>
          <h1 className="text-4xl font-bold tracking-tight text-white md:text-5xl">
            {title} <span className="text-lw-rust">{accent}</span>
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-white/75">{intro}</p>
        </div>
      </section>
      <section className="bg-mailer-black pb-16">{children}</section>
    </PageShell>
  );
}

export function Card({ title, sub, children }: { title?: string; sub?: string; children: ReactNode }) {
  return (
    <div className="min-w-0 rounded-2xl border border-mailer-border bg-mailer-card/60 p-6 md:p-8">
      {title && <h2 className="mb-1 text-lg font-bold text-white">{title}</h2>}
      {sub && <p className="mb-5 text-sm text-white/60">{sub}</p>}
      {!sub && title && <div className="mb-4" />}
      {children}
    </div>
  );
}

export function NumberField({
  label,
  unit,
  value,
  onChange,
  help,
}: {
  label: string;
  unit: '$' | '%' | 'hrs' | 'sq ft' | '';
  value: string;
  onChange: (v: string) => void;
  help?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-white">{label}</span>
      <span className="relative block">
        {unit === '$' && <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/50">$</span>}
        <input
          inputMode="decimal"
          className={`${inputClass} ${unit === '$' ? 'pl-8' : unit ? 'pr-14' : ''}`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        {unit && unit !== '$' && <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-white/50">{unit}</span>}
      </span>
      {help && <span className="mt-1.5 block text-xs leading-relaxed text-white/50">{help}</span>}
    </label>
  );
}

export function Toggle<T extends string>({ value, options, onChange, label }: { value: T; options: Array<[T, string]>; onChange: (v: T) => void; label: string }) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={`grid gap-2 rounded-xl border border-mailer-border bg-mailer-black/40 p-1.5 ${options.length > 2 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2'}`}
    >
      {options.map(([v, text]) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={value === v}
          onClick={() => onChange(v)}
          className={`rounded-lg px-3 py-3 text-sm font-semibold transition-colors ${value === v ? 'bg-lw-rust text-white' : 'text-white/70 hover:text-white'}`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

/** The results panel: sticky beside the inputs on desktop. */
export function ResultPanel({ children }: { children: ReactNode }) {
  return (
    <div id="results" className="min-w-0 scroll-mt-24">
      <div className="relative overflow-hidden rounded-2xl border border-mailer-border bg-mailer-ink p-6 md:p-8 lg:sticky lg:top-24">
        <div className="absolute left-0 top-0 h-1 w-full bg-lw-rust" />
        {children}
      </div>
    </div>
  );
}

export function Rows({ rows }: { rows: Array<[string, string]> }) {
  return (
    <dl className="mt-5 grid gap-3 border-t border-mailer-border pt-5 text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-4">
          <dt className="text-white/70">{k}</dt>
          <dd className="font-bold tabular-nums text-white">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Phones: the answer stays pinned at the bottom while typing. */
export function StickyAnswer({ label, value }: { label: string; value: string }) {
  return (
    <a
      href="#results"
      className="fixed inset-x-3 bottom-3 z-40 flex items-center justify-between gap-3 rounded-xl border border-mailer-border bg-mailer-ink/95 px-4 py-3 shadow-2xl backdrop-blur lg:hidden print:hidden"
    >
      <span className="text-xs font-bold uppercase tracking-[0.14em] text-white/60">{label}</span>
      <span className="text-xl font-bold tabular-nums text-lw-rust">{value}</span>
      <span className="text-xs font-semibold text-white/70">Details</span>
    </a>
  );
}

export function HowFigured({ children }: { children: ReactNode }) {
  return (
    <details className="group rounded-2xl border border-mailer-border bg-mailer-card/60 p-6 md:p-8">
      <summary className="flex cursor-pointer list-none items-center justify-between text-lg font-bold text-white">
        How this is figured
        <ChevronDown className="h-5 w-5 text-white/60 transition-transform group-open:rotate-180" />
      </summary>
      <div className="mt-5 grid gap-4 text-sm leading-relaxed text-white/75">
        {children}
        <p className="text-white/50">Every figure comes from the numbers you enter. General business guidance only, not tax or accounting advice.</p>
      </div>
    </details>
  );
}

export function Faqs({ items }: { items: Array<[string, string]> }) {
  return (
    <div className="rounded-2xl border border-mailer-border bg-mailer-card/40 p-6 md:p-8">
      <h2 className="mb-4 text-lg font-bold text-white">Questions</h2>
      <div className="grid gap-4">
        {items.map(([q, a]) => (
          <div key={q}>
            <h3 className="font-semibold text-white">{q}</h3>
            <p className="mt-1 text-sm leading-relaxed text-white/70">{a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Related({ text, links }: { text: string; links: Array<[string, string]> }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-mailer-border bg-mailer-card/40 p-6 sm:flex-row sm:items-center sm:justify-between">
      <p className="flex items-start gap-3 text-sm text-white/75">
        <BookOpen className="mt-0.5 h-5 w-5 shrink-0 text-lw-rust" />
        {text}
      </p>
      <div className="flex shrink-0 flex-wrap gap-3">
        {links.map(([label, href]) => (
          <Link key={href} href={href} className="rounded-lg border border-white/30 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10">
            {label}
          </Link>
        ))}
      </div>
    </div>
  );
}
