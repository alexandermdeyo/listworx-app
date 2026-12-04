'use client';

import SavedCalcs from '@/components/toolbox/SavedCalcs';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { AlertTriangle, BookOpen, CheckCircle2, ChevronDown, Download, Info, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Navigation from '@/components/Navigation';
import { PageShell } from '@/components/design-system';
import Brushstroke from '@/components/brand/Brushstroke';
import ToolDocument, { DocRows, DocSection, PrintStyles, type DocBrand } from '@/components/toolbox/ToolDocument';
import { jobProfitability, money, pct, type JobInputs, type JobMode, type JobResult, type OverheadMode } from '@/lib/toolbox/calculators';

/* ---------- form ---------- */

type CostKey = 'materials' | 'laborWages' | 'payrollBurdenPct' | 'subcontractors' | 'equipment' | 'travelFuel' | 'permits' | 'disposal' | 'otherDirect' | 'contingencyPct';

const COSTS: Array<{ key: CostKey; label: string; unit: '$' | '%'; help?: string }> = [
  { key: 'materials', label: 'Materials', unit: '$' },
  { key: 'laborWages', label: 'Direct labor wages', unit: '$', help: 'Wages for the hours on this job, before taxes and insurance.' },
  {
    key: 'payrollBurdenPct',
    label: 'Payroll burden',
    unit: '%',
    help: "Payroll taxes, workers' comp and benefits as a % of those wages. Enter 0 if your labor figure already includes them.",
  },
  { key: 'subcontractors', label: 'Subcontractors', unit: '$' },
  { key: 'equipment', label: 'Equipment rental', unit: '$' },
  { key: 'travelFuel', label: 'Travel and fuel', unit: '$' },
  { key: 'permits', label: 'Permits', unit: '$' },
  { key: 'disposal', label: 'Disposal fees', unit: '$' },
  { key: 'otherDirect', label: 'Other job expenses', unit: '$' },
  { key: 'contingencyPct', label: 'Contingency', unit: '%', help: 'Cushion for surprises, as a % of the costs above.' },
];

export type JobForm = Record<CostKey | 'overhead' | 'targetMarginPct' | 'price' | 'laborHours' | 'jobName' | 'companyName', string> & {
  mode: JobMode;
  overheadMode: OverheadMode;
};

export const emptyJobForm = (companyName = ''): JobForm => ({
  mode: 'price',
  overheadMode: 'amount',
  materials: '',
  laborWages: '',
  payrollBurdenPct: '',
  subcontractors: '',
  equipment: '',
  travelFuel: '',
  permits: '',
  disposal: '',
  otherDirect: '',
  contingencyPct: '',
  overhead: '',
  targetMarginPct: '',
  price: '',
  laborHours: '',
  jobName: '',
  companyName,
});

const n = (v: string) => (v.trim() === '' ? 0 : Number(v.replace(/[$,%\s]/g, '')));

export function toJobInputs(f: JobForm): JobInputs {
  return {
    mode: f.mode,
    overheadMode: f.overheadMode,
    materials: n(f.materials),
    laborWages: n(f.laborWages),
    payrollBurdenPct: n(f.payrollBurdenPct),
    subcontractors: n(f.subcontractors),
    equipment: n(f.equipment),
    travelFuel: n(f.travelFuel),
    permits: n(f.permits),
    disposal: n(f.disposal),
    otherDirect: n(f.otherDirect),
    contingencyPct: n(f.contingencyPct),
    overhead: n(f.overhead),
    targetMarginPct: n(f.targetMarginPct),
    price: n(f.price),
    laborHours: n(f.laborHours),
  };
}

/** True once there is enough to show a result: a cost, a target margin, and a price in "what will I make" mode. */
const ready = (f: JobForm) =>
  COSTS.some((c) => c.unit === '$' && n(f[c.key]) > 0) && f.targetMarginPct.trim() !== '' && (f.mode === 'price' || n(f.price) > 0);

/* ---------- what the numbers mean ---------- */

function verdict(f: JobForm, r: JobResult) {
  const target = n(f.targetMarginPct);
  if (r.losesMoney)
    return {
      tone: 'bad' as const,
      title: 'This job loses money',
      text: `After job costs and overhead you are ${money(-r.operatingProfit)} short. You need at least ${money(r.breakEvenPrice)} just to break even, and ${money(r.recommendedPrice)} to make a ${pct(target, 0)} profit.`,
    };
  if (r.belowTarget)
    return {
      tone: 'warn' as const,
      title: 'Below your target',
      text: `You keep ${pct(r.operatingMarginPct)} after overhead, under your ${pct(target, 0)} target. Charging ${money(r.shortOfTarget)} more (${money(r.recommendedPrice)}) would hit it.`,
    };
  return {
    tone: 'good' as const,
    title: f.mode === 'price' ? 'Priced to hit your target' : 'Meets your target',
    text: `You keep ${money(r.operatingProfit)} (${pct(r.operatingMarginPct)}) after paying for the job and your share of overhead.`,
  };
}

function markupNote(r: JobResult) {
  return `Your markup on job cost is ${pct(r.markupPct)}, which is a ${pct(r.grossMarginPct)} gross margin. Markup and margin are not the same number: markup is figured on your cost, margin on the price.`;
}

/* ---------- PDF ---------- */

export function JobProfitabilityDocument({ form, r, brand, preview }: { form: JobForm; r: JobResult; brand: DocBrand; preview?: boolean }) {
  const v = verdict(form, r);
  const ohLabel = form.overheadMode === 'percent' ? `Overhead (${n(form.overhead)}% of price)` : 'Overhead for this job';
  return (
    <ToolDocument
      title={form.jobName.trim() ? `Job profitability: ${form.jobName.trim()}` : 'Job profitability'}
      subtitle={form.mode === 'price' ? 'What to charge' : 'What this job makes'}
      brand={brand}
      preview={preview}
      banner="Internal: your costs and profit. Do not send to the customer."
    >
      <div className="mb-3 grid grid-cols-4 gap-3">
        {[
          [form.mode === 'price' ? 'Recommended price' : 'Price', money(r.price), true],
          ['Operating profit', money(r.operatingProfit), false],
          ['Operating margin', pct(r.operatingMarginPct), false],
          ['Break-even price', money(r.breakEvenPrice), false],
        ].map(([k, val, hot]) => (
          <div key={k as string} className={`rounded-lg px-3 py-2 ${hot ? 'bg-brand-navy' : 'bg-brand-mist'}`}>
            <div className={`text-[10px] font-bold uppercase tracking-[0.12em] ${hot ? 'text-white/70' : 'text-[#6B7686]'}`}>{k}</div>
            <div className={`mt-0.5 text-lg font-extrabold tabular-nums ${hot ? 'text-brand-orange' : 'text-brand-ink'}`}>{val}</div>
          </div>
        ))}
      </div>
      <p className="mb-4 rounded-lg border border-brand-line px-4 py-2 text-[12px] leading-relaxed text-[#3B4656]">
        <strong className="text-brand-ink">{v.title}.</strong> {v.text}
      </p>
      <div className="-mb-4 grid grid-cols-2 gap-6">
        <DocSection title="Job costs">
          <DocRows
            compact
            totalLast
            rows={[
              ...COSTS.filter((c) => c.unit === '$' && n(form[c.key]) > 0).flatMap((c) =>
                c.key === 'laborWages'
                  ? ([
                      ['Direct labor wages', money(n(form.laborWages))],
                      [`Payroll burden (${n(form.payrollBurdenPct)}%)`, money(r.payrollBurden)],
                    ] as Array<[string, string]>)
                  : ([[c.label, money(n(form[c.key]))]] as Array<[string, string]>),
              ),
              [`Contingency (${n(form.contingencyPct)}%)`, money(r.contingency)],
              ['Total job cost', money(r.jobCost)],
            ]}
          />
        </DocSection>
        <DocSection title="From price to profit">
          <DocRows
            compact
            totalLast
            rows={[
              ['Price', money(r.price)],
              ['Less job cost', money(-r.jobCost)],
              [`Gross profit (${pct(r.grossMarginPct)})`, money(r.grossProfit)],
              [`Less ${ohLabel.toLowerCase()}`, money(-r.overhead)],
              [`Operating profit (${pct(r.operatingMarginPct)})`, money(r.operatingProfit)],
            ]}
          />
          <div className="mt-2">
            <DocRows
              compact
              rows={[
                ['Markup on job cost', pct(r.markupPct)],
                ...(form.mode === 'profit' ? ([[`Price for a ${pct(n(form.targetMarginPct), 0)} margin`, money(r.recommendedPrice)]] as Array<[string, string]>) : []),
                ...(r.profitPerLaborHour !== null ? ([['Profit per labor hour', money(r.profitPerLaborHour)]] as Array<[string, string]>) : []),
              ]}
            />
          </div>
          <table className="mt-3 w-full border-collapse text-[12px]">
            <thead>
              <tr className="border-b-2 border-brand-navy text-left text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#6B7686]">
                <th className="py-1.5 pr-3">Margin</th>
                <th className="py-1.5 pr-3 text-right">Price</th>
                <th className="py-1.5 text-right">You keep</th>
              </tr>
            </thead>
            <tbody>
              {r.marginTable.map((m) => (
                <tr key={m.marginPct} className={`border-b border-brand-line ${m.marginPct === n(form.targetMarginPct) ? 'bg-brand-mist font-bold' : ''}`}>
                  <td className="py-0.5 pr-3 text-brand-ink">{pct(m.marginPct, 0)}</td>
                  <td className="py-0.5 pr-3 text-right tabular-nums text-brand-ink">{money(m.price)}</td>
                  <td className="py-0.5 text-right tabular-nums text-brand-ink">{money(m.operatingProfit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </DocSection>
      </div>
    </ToolDocument>
  );
}

/* ---------- screen ---------- */

const inputClass =
  'h-12 w-full rounded-lg border !border-mailer-border !bg-mailer-black/60 px-4 text-base !text-white placeholder:text-white/40 focus:!border-lw-rust focus:outline-none focus:ring-2 focus:ring-lw-rust/40';

function NumberField({ label, unit, value, onChange, help }: { label: string; unit: '$' | '%' | 'hrs'; value: string; onChange: (v: string) => void; help?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-white">{label}</span>
      <span className="relative block">
        {unit === '$' && <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/50">$</span>}
        <input
          inputMode="decimal"
          className={`${inputClass} ${unit === '$' ? 'pl-8' : 'pr-12'}`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        {unit !== '$' && <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-white/50">{unit}</span>}
      </span>
      {help && <span className="mt-1.5 block text-xs leading-relaxed text-white/50">{help}</span>}
    </label>
  );
}

function Toggle<T extends string>({ value, options, onChange, label }: { value: T; options: Array<[T, string]>; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-2 gap-2 rounded-xl border border-mailer-border bg-mailer-black/40 p-1.5">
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

/** One bar showing where the price goes: job cost, overhead, profit (or the loss past the price). */
function PriceBar({ r }: { r: JobResult }) {
  const total = Math.max(r.price, r.totalBusinessCost);
  const w = (x: number) => `${Math.max(0, (x / total) * 100)}%`;
  const parts = [
    { label: 'Job cost', value: r.jobCost, cls: 'bg-sky-300/80' },
    { label: 'Overhead', value: r.overhead, cls: 'bg-white/50' },
    r.operatingProfit >= 0
      ? { label: 'Profit', value: r.operatingProfit, cls: 'bg-lw-rust' }
      : { label: 'Loss', value: -r.operatingProfit, cls: 'bg-red-500/80' },
  ];
  return (
    <div className="mt-6">
      <div className="flex h-4 gap-0.5 overflow-hidden rounded-full bg-mailer-black/60" aria-hidden>
        {parts.map((p) => (
          <div key={p.label} className={p.cls} style={{ width: w(p.value) }} />
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-white/70">
        {parts.map((p) => (
          <li key={p.label} className="flex items-center gap-2">
            <span className={`h-2.5 w-2.5 rounded-full ${p.cls}`} />
            {p.label} {money(p.value)}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function JobProfitabilityTool({ brand, initial }: { brand?: DocBrand; initial?: JobForm }) {
  const [form, setForm] = useState<JobForm>(() => initial || emptyJobForm(brand?.companyName || ''));
  const set = <K extends keyof JobForm>(k: K, v: JobForm[K]) => setForm((f) => ({ ...f, [k]: v }));
  const filled = ready(form);
  const result = useMemo(() => jobProfitability(toJobInputs(form)), [form]);
  const r = filled && result.ok ? result.value : null;
  const v = r ? verdict(form, r) : null;
  const target = n(form.targetMarginPct);
  const docBrand: DocBrand = { ...brand, companyName: form.companyName };

  return (
    <PageShell surface="marketing" className="!bg-mailer-black !text-white">
      <PrintStyles />
      <Navigation variant="light" />

      <section className="relative overflow-hidden bg-mailer-black pb-8 pt-12 md:pt-16">
        <Brushstroke variant="corner" className="pointer-events-none absolute left-0 top-0 z-0 w-[110px] md:w-[180px]" />
        <div className="container relative z-10 mx-auto max-w-6xl px-4">
          <p className="lw-label !text-white mb-3 pl-[72px] md:pl-0">Members · ListWorx Toolbox</p>
          <h1 className="text-4xl font-bold tracking-tight text-white md:text-5xl">
            Job Profitability <span className="text-lw-rust">Calculator</span>
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-white/75">
            Know what to charge before you quote, or see what a job will really leave you once every cost and your overhead are
            paid.
          </p>
        </div>
      </section>

      <section className="bg-mailer-black pb-16">
      <div className="container mx-auto mb-6 max-w-6xl px-4">
        <SavedCalcs tool="job-profitability" value={form} onLoad={(d) => setForm((prev) => ({ ...prev, ...d }))} defaultName={''} />
      </div>
        <div className="container mx-auto grid max-w-6xl gap-6 px-4 lg:grid-cols-[1.35fr_1fr]">
          {/* Inputs */}
          <div className="grid min-w-0 content-start gap-6">
            <Toggle
              label="What do you want to know?"
              value={form.mode}
              onChange={(m) => set('mode', m)}
              options={[
                ['price', 'What should I charge?'],
                ['profit', 'What will I actually make?'],
              ]}
            />

            <div className="rounded-2xl border border-mailer-border bg-mailer-card/60 p-6 md:p-8">
              <h2 className="mb-1 text-lg font-bold text-white">Job costs</h2>
              <p className="mb-5 text-sm text-white/60">What this job costs you. Leave a box blank if it doesn&apos;t apply.</p>
              <div className="grid gap-5 sm:grid-cols-2">
                {COSTS.map((c) => (
                  <NumberField key={c.key} label={c.label} unit={c.unit} help={c.help} value={form[c.key]} onChange={(val) => set(c.key, val)} />
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-mailer-border bg-mailer-card/60 p-6 md:p-8">
              <h2 className="mb-1 text-lg font-bold text-white">Overhead and profit</h2>
              <p className="mb-5 text-sm text-white/60">
                Overhead is what it costs to run the business: truck, insurance, phone, office, your time selling.
              </p>
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Toggle
                    label="How do you figure overhead?"
                    value={form.overheadMode}
                    onChange={(m) => set('overheadMode', m)}
                    options={[
                      ['amount', 'Dollars for this job'],
                      ['percent', 'Percent of the price'],
                    ]}
                  />
                </div>
                <NumberField
                  label={form.overheadMode === 'amount' ? 'Overhead for this job' : 'Overhead'}
                  unit={form.overheadMode === 'amount' ? '$' : '%'}
                  value={form.overhead}
                  onChange={(val) => set('overhead', val)}
                  help={
                    form.overheadMode === 'amount'
                      ? 'Your share of monthly overhead this job should carry.'
                      : 'Your yearly overhead as a share of yearly sales.'
                  }
                />
                <NumberField
                  label="Target profit margin"
                  unit="%"
                  value={form.targetMarginPct}
                  onChange={(val) => set('targetMarginPct', val)}
                  help="What you want to keep after job costs and overhead."
                />
                {form.mode === 'profit' && (
                  <NumberField label="Your price for the job" unit="$" value={form.price} onChange={(val) => set('price', val)} help="The price you quoted or agreed on." />
                )}
                <NumberField label="Crew hours (optional)" unit="hrs" value={form.laborHours} onChange={(val) => set('laborHours', val)} help="Shows profit per labor hour." />
              </div>
            </div>

            <div className="rounded-2xl border border-mailer-border bg-mailer-card/60 p-6 md:p-8">
              <h2 className="mb-5 text-lg font-bold text-white">For the PDF (optional)</h2>
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-white">Job name</span>
                  <input className={inputClass} value={form.jobName} onChange={(e) => set('jobName', e.target.value)} />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-white">Company name</span>
                  <input className={inputClass} value={form.companyName} onChange={(e) => set('companyName', e.target.value)} />
                </label>
              </div>
            </div>
          </div>

          {/* Results */}
          <div id="results" className="min-w-0 scroll-mt-24">
            <div className="relative overflow-hidden rounded-2xl border border-mailer-border bg-mailer-ink p-6 md:p-8 lg:sticky lg:top-24">
              <div className="absolute left-0 top-0 h-1 w-full bg-lw-rust" />
              {r && v ? (
                <>
                  <p className="text-sm font-bold uppercase tracking-[0.18em] text-white/60">
                    {form.mode === 'price' ? 'Charge at least' : 'You keep'}
                  </p>
                  <p className={`mt-2 text-5xl font-bold tabular-nums ${r.losesMoney ? 'text-red-400' : 'text-lw-rust'}`}>
                    {money(form.mode === 'price' ? r.recommendedPrice : r.operatingProfit)}
                  </p>
                  <p className="mt-2 text-white/70">
                    {form.mode === 'price'
                      ? `for a ${pct(target, 0)} profit after costs and overhead.`
                      : `${pct(r.operatingMarginPct)} of the price, after costs and overhead.`}
                  </p>

                  <div
                    className={`mt-5 flex gap-3 rounded-xl border p-4 text-sm leading-relaxed ${
                      v.tone === 'good' ? 'border-emerald-400/30 bg-emerald-400/10' : v.tone === 'warn' ? 'border-amber-400/40 bg-amber-400/10' : 'border-red-400/40 bg-red-500/10'
                    }`}
                  >
                    {v.tone === 'good' ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
                    ) : (
                      <AlertTriangle className={`mt-0.5 h-5 w-5 shrink-0 ${v.tone === 'warn' ? 'text-amber-300' : 'text-red-300'}`} />
                    )}
                    <p className="text-white/80">
                      <strong className="text-white">{v.title}.</strong> {v.text}
                    </p>
                  </div>

                  <PriceBar r={r} />

                  <label className="mt-6 block border-t border-mailer-border pt-5">
                    <span className="flex justify-between text-sm font-semibold text-white">
                      Try a different margin <span className="tabular-nums text-lw-rust">{pct(target, 0)}</span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={60}
                      step={1}
                      value={Math.min(60, Math.round(target))}
                      onChange={(e) => set('targetMarginPct', e.target.value)}
                      className="mt-3 w-full accent-[#F26A21]"
                      aria-label="Target profit margin"
                    />
                  </label>

                  <dl className="mt-5 grid gap-3 text-sm">
                    {[
                      ...(form.mode === 'profit' ? [['Price', money(r.price)]] : []),
                      ['Total job cost', money(r.jobCost)],
                      [`Gross profit (${pct(r.grossMarginPct)})`, money(r.grossProfit)],
                      ['Overhead', money(r.overhead)],
                      [`Operating profit (${pct(r.operatingMarginPct)})`, money(r.operatingProfit)],
                      ['Markup on job cost', pct(r.markupPct)],
                      ['Break-even price', money(r.breakEvenPrice)],
                      ...(form.mode === 'profit' ? [[`Price for a ${pct(target, 0)} margin`, money(r.recommendedPrice)]] : []),
                      ...(r.profitPerLaborHour !== null ? [['Profit per labor hour', money(r.profitPerLaborHour)]] : []),
                    ].map(([k, val]) => (
                      <div key={k} className="flex justify-between gap-4">
                        <dt className="text-white/70">{k}</dt>
                        <dd className="font-bold tabular-nums text-white">{val}</dd>
                      </div>
                    ))}
                  </dl>

                  <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                    <Button onClick={() => window.print()} className="rounded-lg bg-lw-rust px-6 py-5 text-white hover:bg-lw-rust-hover">
                      <Download className="mr-2 h-4 w-4" /> Download PDF
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setForm(emptyJobForm(form.companyName))}
                      className="rounded-lg border-white/30 bg-transparent px-6 py-5 text-white hover:bg-white/10 hover:text-white"
                    >
                      <RotateCcw className="mr-2 h-4 w-4" /> Start over
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-sm font-bold uppercase tracking-[0.18em] text-white/60">{form.mode === 'price' ? 'Charge at least' : 'You keep'}</p>
                  <p className="mt-3 flex gap-2 text-white/60">
                    <Info className="mt-0.5 h-5 w-5 shrink-0 text-lw-rust" />
                    {filled && !result.ok
                      ? result.error
                      : form.mode === 'price'
                        ? 'Enter your job costs and a target margin to see what to charge.'
                        : 'Enter your job costs, a target margin and your price to see what you keep.'}
                  </p>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Margin table + explanations */}
        <div className="container mx-auto mt-10 grid max-w-6xl grid-cols-1 gap-6 px-4">
          {r && (
            <div className="min-w-0 rounded-2xl border border-mailer-border bg-mailer-card/60 p-6 md:p-8">
              <h2 className="mb-1 text-lg font-bold text-white">Price at other margins</h2>
              <p className="mb-5 text-sm text-white/60">Same costs and overhead. Your target is highlighted.</p>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[480px] border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-mailer-border text-left text-xs font-bold uppercase tracking-[0.12em] text-white/50">
                      <th className="py-2 pr-4">Margin</th>
                      <th className="py-2 pr-4 text-right">Price</th>
                      <th className="py-2 pr-4 text-right">You keep</th>
                      <th className="py-2 text-right">Markup on cost</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.marginTable.map((m) => (
                      <tr key={m.marginPct} className={`border-b border-mailer-border/60 ${m.marginPct === target ? 'bg-lw-rust/10 font-bold text-white' : 'text-white/80'}`}>
                        <td className="py-2.5 pr-4">{pct(m.marginPct, 0)}</td>
                        <td className="py-2.5 pr-4 text-right tabular-nums">{money(m.price)}</td>
                        <td className="py-2.5 pr-4 text-right tabular-nums">{money(m.operatingProfit)}</td>
                        <td className="py-2.5 text-right tabular-nums">{pct(m.markupPct)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <details className="group rounded-2xl border border-mailer-border bg-mailer-card/60 p-6 md:p-8">
            <summary className="flex cursor-pointer list-none items-center justify-between text-lg font-bold text-white">
              How this is figured
              <ChevronDown className="h-5 w-5 text-white/60 transition-transform group-open:rotate-180" />
            </summary>
            <div className="mt-5 grid gap-4 text-sm leading-relaxed text-white/75">
              <p>
                <strong className="text-white">Job cost</strong> is everything the job itself costs you: materials, labor wages plus payroll
                burden, subs, equipment, travel, permits, disposal and other job expenses, plus your contingency.
              </p>
              <p>
                <strong className="text-white">Gross profit</strong> = price minus job cost. It has to pay your overhead before you keep a
                dollar. <strong className="text-white">Operating profit</strong> = gross profit minus overhead. That is what the job really
                leaves you, and it is what the target margin is measured on.
              </p>
              <p>
                <strong className="text-white">The price to charge</strong> = (job cost + overhead) ÷ (1 − target margin) when overhead is in
                dollars, or job cost ÷ (1 − overhead % − target margin) when overhead is a percent of the price.
                <strong className="text-white"> Break-even</strong> is the same math with a 0% margin.
              </p>
              {r && <p>{markupNote(r)}</p>}
              <p>
                <strong className="text-white">Nothing is counted twice.</strong> Payroll burden is only added to the wages you enter, so if
                your labor figure already includes taxes and insurance, set burden to 0. Overhead is either a dollar amount or a percent,
                never both.
              </p>
              <p className="text-white/50">Every figure comes from the numbers you enter. General business guidance only, not tax or accounting advice.</p>
            </div>
          </details>

          <div className="flex flex-col gap-3 rounded-2xl border border-mailer-border bg-mailer-card/40 p-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-start gap-3 text-sm text-white/75">
              <BookOpen className="mt-0.5 h-5 w-5 shrink-0 text-lw-rust" />
              Not sure what your labor really costs? The free Labor Rate Calculator works out your payroll burden and true hourly cost.
            </p>
            <div className="flex shrink-0 gap-3">
              <Link href="/tools/labor-rate" className="rounded-lg border border-white/30 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10">
                Labor Rate Calculator
              </Link>
              <Link href="/learning-center" className="rounded-lg border border-white/30 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10">
                Learning Center
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Phones: the answer stays in view while typing */}
      {r && (
        <a
          href="#results"
          className="fixed inset-x-3 bottom-3 z-40 flex items-center justify-between gap-3 rounded-xl border border-mailer-border bg-mailer-ink/95 px-4 py-3 shadow-2xl backdrop-blur lg:hidden print:hidden"
        >
          <span className="text-xs font-bold uppercase tracking-[0.14em] text-white/60">{form.mode === 'price' ? 'Charge at least' : 'You keep'}</span>
          <span className={`text-xl font-bold tabular-nums ${r.losesMoney ? 'text-red-400' : 'text-lw-rust'}`}>
            {money(form.mode === 'price' ? r.recommendedPrice : r.operatingProfit)}
          </span>
          <span className="text-xs font-semibold text-white/70">Details</span>
        </a>
      )}

      {r && <JobProfitabilityDocument form={form} r={r} brand={docBrand} />}
    </PageShell>
  );
}
