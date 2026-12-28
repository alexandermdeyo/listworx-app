'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Check, ClipboardCheck, Download, FileDown, Printer, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Navigation from '@/components/Navigation';
import { PageShell } from '@/components/design-system';
import Brushstroke from '@/components/brand/Brushstroke';
import PropertyNextStep from '@/components/toolbox/PropertyNextStep';
import ToolboxUpsell from '@/components/toolbox/ToolboxUpsell';
import ToolDocument, { DocSection, PrintStyles, type DocBrand } from '@/components/toolbox/ToolDocument';
import { COMPARE_ROWS, SCORE_CHOICES, scoreAssessment, type Checklist } from '@/lib/toolbox/checklists';

type State = {
  fields: Record<string, string>;
  checked: Record<string, boolean>;
  scores: Record<string, number | undefined>;
  tables: Record<string, string[][]>;
  notes: string;
};

const blankTables = (c: Checklist) =>
  Object.fromEntries(
    (c.tables || []).map((t) => [
      t.title,
      t.rows === 0 ? COMPARE_ROWS.map(() => t.columns.slice(1).map(() => '')) : Array.from({ length: Math.min(t.rows, 4) }, () => t.columns.map(() => '')),
    ]),
  );

const blank = (c: Checklist, companyName = ''): State => ({
  fields: companyName ? Object.fromEntries(c.fields.filter((f) => /^company/i.test(f.label)).map((f) => [f.label, companyName])) : {},
  checked: {},
  scores: {},
  tables: blankTables(c),
  notes: '',
});

const inputClass =
  'h-11 w-full rounded-lg border !border-mailer-border !bg-mailer-black/60 px-3 text-base !text-white placeholder:text-white/40 focus:!border-lw-rust focus:outline-none focus:ring-2 focus:ring-lw-rust/40';

/* ---------- the filled-in printout ---------- */

export function ChecklistDocument({ c, s, brand, preview }: { c: Checklist; s: State; brand: DocBrand; preview?: boolean }) {
  const score = c.scored ? scoreAssessment(c, s.scores) : null;
  return (
    <ToolDocument
      title={c.title}
      subtitle={c.subtitle}
      brand={brand}
      preview={preview}
      freeTool={!brand.member && !c.customerFacing}
      eyebrow={c.customerFacing ? 'Checklist' : 'ListWorx Toolbox'}
      companyLead={c.customerFacing}
    >
      <div className="mb-4 grid grid-cols-2 gap-x-6 gap-y-2 text-[12px]">
        {c.fields.map((f) => (
          <div key={f.label} className={`border-b border-brand-line pb-1 ${f.wide ? 'col-span-2' : ''}`}>
            <span className="mr-2 text-[9px] font-extrabold uppercase tracking-[0.12em] text-[#6B7686]">{f.label}</span>
            <span className="text-brand-ink">{s.fields[f.label] || ''}</span>
          </div>
        ))}
      </div>
      {score && (
        <div className="mb-4 rounded-lg bg-brand-mist px-4 py-3 text-[12px] text-brand-ink">
          <strong>Score: {score.points} of {score.max}</strong> ({Math.round(score.pct)}%).{' '}
          {score.bySection.map((b) => `${b.title} ${b.points}/${b.max}`).join(' · ')}
        </div>
      )}
      {c.sections.map((sec, si) => (
        <DocSection key={sec.title} title={sec.title}>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-1 text-[11px]">
            {sec.items.map((item, ii) => {
              const k = `${si}.${ii}`;
              const scoreLabel = c.scored && s.scores[k] !== undefined ? SCORE_CHOICES.find((x) => x.points === s.scores[k])?.label : null;
              return (
                <li key={k} className="flex items-start gap-2">
                  <span className={`mt-0.5 inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-sm border border-brand-ink text-[9px] font-bold ${s.checked[k] ? 'bg-brand-navy text-white' : ''}`}>
                    {s.checked[k] ? '✓' : ''}
                  </span>
                  <span className="flex-1 text-brand-ink">{item}</span>
                  {c.scored && <span className="w-14 text-right font-bold text-brand-ink">{scoreLabel || '-'}</span>}
                </li>
              );
            })}
          </ul>
        </DocSection>
      ))}
      {(c.tables || []).map((t) => {
        const rows = s.tables[t.title] || [];
        const compare = t.rows === 0;
        const used = compare ? rows : rows.filter((r) => r.some((v) => v.trim()));
        if (!compare && !used.length) return null;
        return (
          <DocSection key={t.title} title={t.title}>
            <table className="w-full border-collapse text-[11px]">
              <thead>
                <tr className="border-b-2 border-brand-navy text-left text-[9px] font-extrabold uppercase tracking-[0.12em] text-[#6B7686]">
                  {t.columns.map((h, i) => (
                    <th key={i} className="py-1 pr-2">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {used.map((r, ri) => (
                  <tr key={ri} className="border-b border-brand-line">
                    {compare && <td className="py-1 pr-2 font-bold text-brand-ink">{COMPARE_ROWS[ri]}</td>}
                    {r.map((v, ci) => (
                      <td key={ci} className="py-1 pr-2 text-brand-ink">
                        {v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </DocSection>
        );
      })}
      {s.notes.trim() && (
        <DocSection title="Notes">
          <p className="whitespace-pre-line text-[12px] text-brand-ink">{s.notes}</p>
        </DocSection>
      )}
      {c.signoff?.length ? (
        <DocSection title="Sign-off">
          {c.signoffNote && <p className="mb-6 text-[11px] text-[#3B4656]">{c.signoffNote}</p>}
          <div className={`grid gap-x-8 gap-y-7 text-[10px] text-[#6B7686] ${c.signoff.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
            {c.signoff.map((l, i) => (
              <div key={i} className="mt-4 border-t border-brand-ink pt-1">
                {l}
              </div>
            ))}
          </div>
        </DocSection>
      ) : null}
      {c.note && <p className="text-[10px] leading-relaxed text-[#6B7686]">{c.note}</p>}
      <p className="mt-1 text-[9px] text-[#6B7686]">{c.version}</p>
    </ToolDocument>
  );
}

/* ---------- the screen ---------- */

export default function ChecklistTool({
  c,
  free,
  brand,
  faqs,
}: {
  c: Checklist;
  free: boolean;
  brand: DocBrand;
  faqs?: Array<[string, string]>;
}) {
  const [s, setS] = useState<State>(() => blank(c, brand.companyName || ''));
  // Long lists take more than one sitting: keep what's filled in on this device.
  const storeKey = `lw-checklist-${c.slug}-${c.version}`;
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storeKey);
      if (saved) setS((p) => ({ ...p, ...JSON.parse(saved) }));
    } catch {
      // Private browsing or blocked storage: the list still works, it just isn't remembered.
    }
    setLoaded(true);
  }, [storeKey]);
  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(storeKey, JSON.stringify(s));
    } catch {
      // Same as above.
    }
  }, [loaded, s, storeKey]);
  const total = c.sections.reduce((n, sec) => n + sec.items.length, 0);
  const done = c.scored ? Object.values(s.scores).filter((v) => v !== undefined).length : Object.values(s.checked).filter(Boolean).length;
  const score = useMemo(() => (c.scored ? scoreAssessment(c, s.scores) : null), [c, s.scores]);
  const docBrand: DocBrand = { ...brand, companyName: s.fields[c.fields.find((f) => /^company/i.test(f.label))?.label || ''] || brand.companyName };
  const pdfHref = `/api/toolbox/forms/${c.slug}`;

  const setTable = (title: string, ri: number, ci: number, v: string) =>
    setS((p) => ({ ...p, tables: { ...p.tables, [title]: p.tables[title].map((r, i) => (i === ri ? r.map((x, j) => (j === ci ? v : x)) : r)) } }));

  return (
    <PageShell surface="marketing" className="!bg-mailer-black !text-white">
      <PrintStyles />
      <Navigation variant="light" />

      <section className="relative overflow-hidden bg-mailer-black pb-8 pt-12 md:pt-16">
        <Brushstroke variant="corner" className="pointer-events-none absolute left-0 top-0 z-0 w-[110px] md:w-[180px]" />
        <div className="container relative z-10 mx-auto max-w-4xl px-4">
          <p className="lw-label !text-white mb-3 pl-[72px] md:pl-0">{free ? 'Free tool' : 'Members'} · ListWorx Toolbox</p>
          <h1 className="text-4xl font-bold tracking-tight text-white md:text-5xl">{c.title}</h1>
          <p className="mt-4 max-w-2xl text-lg text-white/75">{c.subtitle}.</p>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/60">{c.instructions}</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <a href={pdfHref} className="inline-flex items-center justify-center rounded-lg bg-lw-rust px-5 py-3 text-sm font-semibold text-white hover:bg-lw-rust-hover">
              <FileDown className="mr-2 h-4 w-4" /> Download the form to print and fill in
            </a>
            <Button
              variant="outline"
              onClick={() => window.print()}
              className="rounded-lg border-white/30 bg-transparent px-5 py-5 text-white hover:bg-white/10 hover:text-white"
            >
              <Printer className="mr-2 h-4 w-4" /> Print or save what you filled in here
            </Button>
          </div>
        </div>
      </section>

      <section className="bg-mailer-black pb-16">
        <div className="container mx-auto grid max-w-4xl gap-6 px-4">
          {/* Progress */}
          {!c.fillIn && (
          <div className="sticky top-16 z-20 rounded-xl border border-mailer-border bg-mailer-ink/95 p-4 backdrop-blur md:top-20">
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 font-semibold text-white">
                <ClipboardCheck className="h-4 w-4 text-lw-rust" />
                {c.scored ? `${done} of ${total} answered` : `${done} of ${total} done`}
              </span>
              {score && score.answered > 0 && (
                <span className="font-bold tabular-nums text-lw-rust">
                  Score {score.points} / {score.max}
                </span>
              )}
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-mailer-black/60">
              <div className="h-full bg-lw-rust transition-all" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
            </div>
          </div>
          )}

          <div className="rounded-2xl border border-mailer-border bg-mailer-card/60 p-6 md:p-8">
            <div className="grid gap-4 sm:grid-cols-2">
              {c.fields.map((f) => (
                <label key={f.label} className={`block ${f.wide ? 'sm:col-span-2' : ''}`}>
                  <span className="mb-1.5 block text-sm font-semibold text-white">{f.label}</span>
                  <input className={inputClass} value={s.fields[f.label] || ''} onChange={(e) => setS((p) => ({ ...p, fields: { ...p.fields, [f.label]: e.target.value } }))} />
                </label>
              ))}
            </div>
          </div>

          {c.sections.map((sec, si) => (
            <div key={sec.title} className="rounded-2xl border border-mailer-border bg-mailer-card/60 p-6 md:p-8">
              <h2 className="mb-4 flex items-baseline justify-between gap-3 text-lg font-bold text-white">
                {sec.title}
                {!c.scored && !c.fillIn && (
                  <span className="shrink-0 text-sm font-semibold tabular-nums text-white/60">
                    {sec.items.filter((_, ii) => s.checked[`${si}.${ii}`]).length} of {sec.items.length}
                  </span>
                )}
              </h2>
              <ul className={`grid gap-2 ${c.scored ? '' : 'sm:grid-cols-2'}`}>
                {sec.items.map((item, ii) => {
                  const k = `${si}.${ii}`;
                  if (c.scored)
                    return (
                      <li key={k} className="rounded-xl border border-mailer-border bg-mailer-black/30 p-3">
                        <p className="mb-2 text-sm text-white/90">{item}</p>
                        <div role="radiogroup" aria-label={item} className="grid grid-cols-3 gap-2">
                          {SCORE_CHOICES.map((ch) => (
                            <button
                              key={ch.label}
                              type="button"
                              role="radio"
                              aria-checked={s.scores[k] === ch.points}
                              onClick={() => setS((p) => ({ ...p, scores: { ...p.scores, [k]: ch.points } }))}
                              className={`rounded-lg border px-2 py-2.5 text-sm font-semibold transition-colors ${
                                s.scores[k] === ch.points ? 'border-lw-rust bg-lw-rust text-white' : 'border-mailer-border text-white/70 hover:border-white/40'
                              }`}
                            >
                              {ch.label}
                            </button>
                          ))}
                        </div>
                      </li>
                    );
                  const on = Boolean(s.checked[k]);
                  return (
                    <li key={k}>
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={on}
                        onClick={() => setS((p) => ({ ...p, checked: { ...p.checked, [k]: !on } }))}
                        className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left text-sm transition-colors ${
                          on ? 'border-lw-rust/50 bg-lw-rust/10 text-white' : 'border-mailer-border bg-mailer-black/30 text-white/80 hover:border-white/30'
                        }`}
                      >
                        <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border ${on ? 'border-lw-rust bg-lw-rust' : 'border-white/40'}`}>
                          {on && <Check className="h-3.5 w-3.5 text-white" />}
                        </span>
                        <span className={on ? 'line-through decoration-white/40' : ''}>{item}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}

          {score && score.answered > 0 && (
            <div className="rounded-2xl border border-mailer-border bg-mailer-ink p-6 md:p-8">
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-white/60">Your score</p>
              <p className="mt-2 text-5xl font-bold tabular-nums text-lw-rust">
                {score.points} <span className="text-2xl text-white/60">of {score.max}</span>
              </p>
              <div className="mt-6 grid gap-3">
                {score.bySection.map((b) => (
                  <div key={b.title}>
                    <div className="flex justify-between text-sm">
                      <span className="text-white/80">{b.title}</span>
                      <span className="font-bold tabular-nums text-white">
                        {b.points}/{b.max}
                      </span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-mailer-black/60">
                      <div className={`h-full ${b.pct >= 100 ? 'bg-emerald-400' : b.pct >= 50 ? 'bg-lw-rust' : 'bg-red-400'}`} style={{ width: `${b.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-5 text-sm leading-relaxed text-white/70">
                Start with your lowest area. Every line that isn&apos;t a Yes is a small, specific fix. Read the full{' '}
                <Link href="/ironclad" className="font-semibold text-lw-rust underline-offset-2 hover:underline">
                  IronClad Standards
                </Link>
                .
              </p>
            </div>
          )}

          {(c.tables || []).map((t) => {
            const compare = t.rows === 0;
            const rows = s.tables[t.title] || [];
            return (
              <div key={t.title} className="min-w-0 rounded-2xl border border-mailer-border bg-mailer-card/60 p-6 md:p-8">
                <h2 className="mb-4 text-lg font-bold text-white">{t.title}</h2>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[520px] border-collapse text-sm">
                    <thead>
                      <tr className="text-left text-xs font-bold uppercase tracking-[0.12em] text-white/50">
                        {t.columns.map((h, i) => (
                          <th key={i} className="pb-2 pr-2">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r, ri) => (
                        <tr key={ri}>
                          {compare && <td className="py-1 pr-2 font-semibold text-white/80">{COMPARE_ROWS[ri]}</td>}
                          {r.map((v, ci) =>
                            !compare && t.columns[ci] === '#' ? (
                              <td key={ci} className="py-1 pr-2 text-white/50">
                                {ri + 1}
                              </td>
                            ) : (
                              <td key={ci} className="py-1 pr-2">
                                <input className={`${inputClass} h-10`} value={v} onChange={(e) => setTable(t.title, ri, ci, e.target.value)} aria-label={`${t.columns[ci] || COMPARE_ROWS[ri]} row ${ri + 1}`} />
                              </td>
                            ),
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!compare && (
                  <button
                    type="button"
                    onClick={() => setS((p) => ({ ...p, tables: { ...p.tables, [t.title]: [...p.tables[t.title], t.columns.map(() => '')] } }))}
                    className="mt-3 text-sm font-semibold text-lw-rust hover:underline"
                  >
                    + Add a row
                  </button>
                )}
              </div>
            );
          })}

          <div className="rounded-2xl border border-mailer-border bg-mailer-card/60 p-6 md:p-8">
            <label className="block">
              <span className="mb-1.5 block text-lg font-bold text-white">Notes</span>
              <textarea className={`${inputClass} min-h-[110px] py-2`} value={s.notes} onChange={(e) => setS((p) => ({ ...p, notes: e.target.value }))} />
            </label>
          </div>

          {c.note && <p className="text-sm leading-relaxed text-white/60">{c.note}</p>}

          <div className="flex flex-col gap-3 sm:flex-row">
            <Button onClick={() => window.print()} className="rounded-lg bg-lw-rust px-6 py-5 text-white hover:bg-lw-rust-hover">
              <Download className="mr-2 h-4 w-4" /> Print or save this copy
            </Button>
            <a
              href={pdfHref}
              className="inline-flex items-center justify-center rounded-lg border border-white/30 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10"
            >
              <FileDown className="mr-2 h-4 w-4" /> Blank form to print
            </a>
            <Button
              variant="outline"
              onClick={() => setS(blank(c, brand.companyName || ''))}
              className="rounded-lg border-white/30 bg-transparent px-6 py-5 text-white hover:bg-white/10 hover:text-white"
            >
              <RotateCcw className="mr-2 h-4 w-4" /> Start over
            </Button>
          </div>

          {faqs?.length ? (
            <div className="rounded-2xl border border-mailer-border bg-mailer-card/40 p-6 md:p-8">
              <h2 className="mb-4 text-lg font-bold text-white">Questions</h2>
              <div className="grid gap-4">
                {faqs.map(([q, a]) => (
                  <div key={q}>
                    <h3 className="font-semibold text-white">{q}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-white/70">{a}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {c.forClients ? <PropertyNextStep kind={c.forClients} /> : free && <ToolboxUpsell />}
        </div>
      </section>

      <ChecklistDocument c={c} s={s} brand={docBrand} />
    </PageShell>
  );
}
