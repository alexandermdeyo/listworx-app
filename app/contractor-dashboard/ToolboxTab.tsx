'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Calculator, ClipboardList, Lock, Sparkles } from 'lucide-react';

type DashTool = {
  slug: string;
  title: string;
  summary: string;
  kind: 'calculator' | 'checklist';
  audience: string[];
  access: 'free' | 'paid';
  locked: boolean;
  trade: string | null;
  recommended: boolean;
};

const FILTERS: Array<[string, string]> = [
  ['all', 'Everything'],
  ['office', 'Owner & office'],
  ['field', 'Crew & field'],
  ['customer', 'With the customer'],
];

function ToolCard({ t }: { t: DashTool }) {
  const Icon = t.kind === 'calculator' ? Calculator : ClipboardList;
  return (
    <Link
      href={t.locked ? '/pricing' : `/tools/${t.slug}`}
      className={`flex flex-col rounded-2xl border p-5 shadow-sm transition-colors ${
        t.locked ? 'border-brand-line bg-brand-mist/60 hover:border-brand-ink/30' : 'border-brand-line bg-white hover:border-brand-orange'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <span className={`flex h-10 w-10 items-center justify-center rounded-lg ${t.locked ? 'bg-brand-ink/5' : 'bg-brand-orange/10'}`}>
          <Icon className={`h-5 w-5 ${t.locked ? 'text-brand-ink/40' : 'text-brand-orange'}`} />
        </span>
        {t.locked ? (
          <span className="flex items-center gap-1 rounded-full border border-brand-line bg-white px-2.5 py-1 text-xs font-semibold text-brand-ink/60">
            <Lock className="h-3 w-3" /> Growth & Business Pro
          </span>
        ) : t.access === 'free' ? (
          <span className="rounded-full bg-brand-mist px-2.5 py-1 text-xs font-semibold text-brand-ink/70">Free</span>
        ) : null}
      </div>
      <h3 className={`mt-4 font-bold ${t.locked ? 'text-brand-ink/70' : 'text-brand-ink'}`}>{t.title}</h3>
      <p className="mt-1 text-sm leading-relaxed text-brand-ink/60">{t.summary}</p>
      <span className={`mt-4 inline-flex items-center text-sm font-semibold ${t.locked ? 'text-brand-ink/60' : 'text-brand-orange'}`}>
        {t.locked ? 'Upgrade to unlock' : 'Open'} <ArrowRight className="ml-1 h-4 w-4" />
      </span>
    </Link>
  );
}

/** Dashboard Toolbox tab. Locks come from the server, which checks the member's verified plan. */
export default function ToolboxTab() {
  const [tools, setTools] = useState<DashTool[] | null>(null);
  const [paid, setPaid] = useState(false);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    let live = true;
    fetch('/api/toolbox/tools', { cache: 'no-store' })
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error(body.error || 'Could not load the Toolbox.');
        if (live) {
          setTools(body.tools);
          setPaid(Boolean(body.paid));
        }
      })
      .catch((e) => live && setError(e.message || 'Could not load the Toolbox.'));
    return () => {
      live = false;
    };
  }, []);

  const shown = useMemo(() => (tools || []).filter((t) => filter === 'all' || t.audience.includes(filter)), [tools, filter]);
  const recommended = shown.filter((t) => t.recommended);
  const rest = shown.filter((t) => !t.recommended);
  const groups: Array<[string, DashTool[]]> = [
    ['Calculators', rest.filter((t) => t.kind === 'calculator')],
    ['Checklists and forms', rest.filter((t) => t.kind === 'checklist')],
  ];

  if (error) return <p className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900">{error}</p>;
  if (!tools) return <p className="text-sm text-brand-ink/60">Loading the Toolbox…</p>;

  return (
    <div className="grid gap-8">
      <div className="relative overflow-hidden rounded-2xl bg-brand-navy p-6 text-white md:p-8">
        <div className="absolute left-0 top-0 h-1 w-full bg-brand-orange" />
        <h2 className="text-2xl font-bold text-white">The ListWorx Toolbox</h2>
        <p className="mt-2 max-w-2xl text-white/70">
          Calculators to price jobs and check your numbers, and checklists your crew can use on the job or print to fill in by hand.
        </p>
        {!paid && (
          <p className="mt-4 flex flex-wrap items-center gap-3 text-sm text-white/75">
            Your plan includes the free tools. Growth and Business Pro unlock every tool.
            <Link href="/pricing" className="rounded-lg bg-brand-orange px-4 py-2 font-semibold text-white hover:opacity-90">
              See plans
            </Link>
          </p>
        )}
      </div>

      <div role="radiogroup" aria-label="Who is it for" className="flex flex-wrap gap-2">
        {FILTERS.map(([v, l]) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={filter === v}
            onClick={() => setFilter(v)}
            className={`rounded-full border px-4 py-2 text-sm font-semibold ${filter === v ? 'border-brand-orange bg-brand-orange text-white' : 'border-brand-line bg-white text-brand-ink/70 hover:border-brand-ink/30'}`}
          >
            {l}
          </button>
        ))}
      </div>

      {recommended.length > 0 && (
        <section>
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-[0.16em] text-brand-orange">
            <Sparkles className="h-4 w-4" /> Recommended for your trade
          </h3>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {recommended.map((t) => (
              <ToolCard key={t.slug} t={t} />
            ))}
          </div>
        </section>
      )}

      {groups.map(([title, list]) =>
        list.length ? (
          <section key={title}>
            <h3 className="mb-3 text-sm font-bold uppercase tracking-[0.16em] text-brand-ink/60">{title}</h3>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {list.map((t) => (
                <ToolCard key={t.slug} t={t} />
              ))}
            </div>
          </section>
        ) : null,
      )}
    </div>
  );
}
