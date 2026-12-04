'use client';

import SavedCalcs from '@/components/toolbox/SavedCalcs';
import { useMemo, useState } from 'react';
import { Calculator, Download, Info, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Navigation from '@/components/Navigation';
import { PageShell } from '@/components/design-system';
import Brushstroke from '@/components/brand/Brushstroke';
import ToolboxUpsell from '@/components/toolbox/ToolboxUpsell';
import ToolDocument, { DocRows, DocSection, PrintStyles, type DocBrand } from '@/components/toolbox/ToolDocument';
import { laborRate, money, pct, type LaborInputs, type LaborResult } from '@/lib/toolbox/calculators';

type Field = { key: keyof LaborInputs; label: string; unit: '$' | '%' | 'hrs'; help: string };

const FIELDS: Field[] = [
  { key: 'hourlyWage', label: 'Hourly wage', unit: '$', help: 'What you pay this person per hour. For yourself, the hourly pay you want to take home.' },
  { key: 'paidHoursPerYear', label: 'Paid hours per year', unit: 'hrs', help: 'Hours you pay for in a year. Full time at 40 hours a week for 52 weeks is 2,080.' },
  { key: 'payrollTaxPct', label: 'Employer payroll taxes', unit: '%', help: 'Your share of payroll taxes as a percent of wages. Your payroll service or accountant can tell you.' },
  { key: 'workersCompPct', label: "Workers' comp", unit: '%', help: 'Your workers’ comp rate as a percent of wages. It is on your policy.' },
  { key: 'benefitsPerYear', label: 'Benefits per year', unit: '$', help: 'Health insurance, retirement and other benefits you pay for this person in a year.' },
  { key: 'otherCostsPerYear', label: 'Other yearly costs', unit: '$', help: 'Tools, phone, uniforms, training and anything else this person costs you in a year.' },
  { key: 'billablePct', label: 'Billable share of hours', unit: '%', help: 'How much of the paid time is billed to customers. Drive time, shop time and estimates are paid but not billed.' },
  { key: 'targetMarginPct', label: 'Target margin', unit: '%', help: 'The margin you want on labor, on top of covering its cost.' },
];

export type LaborForm = Record<keyof LaborInputs, string> & { companyName: string };

export const EMPTY_LABOR_FORM: LaborForm = {
  hourlyWage: '',
  paidHoursPerYear: '',
  payrollTaxPct: '',
  workersCompPct: '',
  benefitsPerYear: '',
  otherCostsPerYear: '',
  billablePct: '',
  targetMarginPct: '',
  companyName: '',
};

const inputClass =
  'h-12 w-full rounded-lg border !border-mailer-border !bg-mailer-black/60 px-4 text-base !text-white placeholder:text-white/40 focus:!border-lw-rust focus:outline-none focus:ring-2 focus:ring-lw-rust/40';

export function toInputs(f: LaborForm): LaborInputs {
  const n = (v: string) => (v.trim() === '' ? NaN : Number(v.replace(/[$,%\s]/g, '')));
  return {
    hourlyWage: n(f.hourlyWage),
    paidHoursPerYear: n(f.paidHoursPerYear),
    payrollTaxPct: n(f.payrollTaxPct),
    workersCompPct: n(f.workersCompPct),
    benefitsPerYear: n(f.benefitsPerYear),
    otherCostsPerYear: n(f.otherCostsPerYear),
    billablePct: n(f.billablePct),
    targetMarginPct: n(f.targetMarginPct),
  };
}

const shown = (f: Field, v: string) => (f.unit === '$' ? money(Number(v)) : f.unit === '%' ? `${v}%` : `${Number(v).toLocaleString('en-US')} hrs`);

/** The PDF. Exported so the admin review page can preview it on screen. */
export function LaborRateDocument({ form, r, preview, brand }: { form: LaborForm; r: LaborResult; preview?: boolean; brand?: DocBrand }) {
  const docBrand = brand || { companyName: form.companyName };
  return (
    <ToolDocument title="Labor Rate Worksheet" subtitle="What an hour of labor really costs" brand={docBrand} freeTool={!docBrand.member} preview={preview}>
      <div className="mb-6 grid grid-cols-3 gap-3">
        {[
          ['Rate to bill', money(r.billRate) + ' / hr', true],
          ['True cost per billable hour', money(r.costPerBillableHour), false],
          ['Total yearly cost', money(r.totalAnnualCost), false],
        ].map(([k, v, hot]) => (
          <div key={k as string} className={`rounded-lg p-3 ${hot ? 'bg-brand-navy text-white' : 'bg-brand-mist'}`}>
            <div className={`text-[10px] font-bold uppercase tracking-[0.12em] ${hot ? 'text-white/70' : 'text-[#6B7686]'}`}>{k}</div>
            <div className={`mt-1 text-xl font-extrabold tabular-nums ${hot ? 'text-brand-orange' : 'text-brand-ink'}`}>{v}</div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-6">
        <DocSection title="What you entered">
          <DocRows rows={FIELDS.map((f) => [f.label, shown(f, form[f.key])] as [string, string])} />
        </DocSection>
        <DocSection title="The math">
          <DocRows
            totalLast
            rows={[
              ['Yearly wages', money(r.annualWages)],
              ['Payroll taxes', money(r.payrollTaxes)],
              ["Workers' comp", money(r.workersComp)],
              ['Benefits and other costs', money(r.totalAnnualCost - r.annualWages - r.payrollTaxes - r.workersComp)],
              ['Cost per paid hour', money(r.costPerPaidHour)],
              ['Billable hours per year', Math.round(r.billableHours).toLocaleString('en-US')],
              ['Cost per billable hour', money(r.costPerBillableHour)],
              [`Rate to bill (${form.targetMarginPct}% margin)`, `${money(r.billRate)} / hr`],
            ]}
          />
        </DocSection>
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-[#6B7686]">
        Rate to bill = cost per billable hour ÷ (1 − target margin). Every figure above comes from the numbers entered on this
        worksheet. Check payroll tax and workers&apos; comp rates with your payroll service or accountant.
      </p>
    </ToolDocument>
  );
}

export default function LaborRateTool({ initial = EMPTY_LABOR_FORM }: { initial?: LaborForm }) {
  const [form, setForm] = useState<LaborForm>(initial);
  const result = useMemo(() => laborRate(toInputs(form)), [form]);
  const filled = FIELDS.every((f) => form[f.key].trim() !== '');
  const r = result.ok ? result.value : null;

  return (
    <PageShell surface="marketing" className="!bg-mailer-black !text-white">
      <PrintStyles />
      <Navigation variant="light" />

      <section className="relative overflow-hidden bg-mailer-black pb-8 pt-12 md:pt-16">
        <Brushstroke variant="corner" className="pointer-events-none absolute left-0 top-0 z-0 w-[110px] md:w-[180px]" />
        <div className="container relative z-10 mx-auto max-w-5xl px-4">
          <p className="lw-label !text-white mb-3 pl-[72px] md:pl-0">Free tool · ListWorx Toolbox</p>
          <h1 className="text-4xl font-bold tracking-tight text-white md:text-5xl">
            Labor Rate <span className="text-lw-rust">Calculator</span>
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-white/75">
            Find what an hour of labor really costs you once taxes, insurance and unbilled time are counted, and the rate you
            need to bill to cover it.
          </p>
        </div>
      </section>

      <section className="bg-mailer-black pb-16">
      <div className="container mx-auto mb-6 max-w-6xl px-4">
        <SavedCalcs tool="labor-rate" value={form} onLoad={(d) => setForm((prev) => ({ ...prev, ...d }))} defaultName={''} />
      </div>
        <div className="container mx-auto grid max-w-5xl gap-6 px-4 lg:grid-cols-[1.15fr_1fr]">
          {/* Inputs */}
          <div className="rounded-2xl border border-mailer-border bg-mailer-card/60 p-6 md:p-8">
            <h2 className="mb-6 flex items-center gap-3 text-xl font-bold text-white">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-lw-rust/10">
                <Calculator className="h-5 w-5 text-lw-rust" />
              </span>
              Your numbers
            </h2>
            <div className="grid gap-5 sm:grid-cols-2">
              {FIELDS.map((f) => (
                <label key={f.key} className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-white">{f.label}</span>
                  <span className="relative block">
                    {f.unit === '$' && <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/50">$</span>}
                    <input
                      inputMode="decimal"
                      className={`${inputClass} ${f.unit === '$' ? 'pl-8' : ''} ${f.unit !== '$' ? 'pr-12' : ''}`}
                      value={form[f.key]}
                      onChange={(e) => setForm((s) => ({ ...s, [f.key]: e.target.value }))}
                    />
                    {f.unit !== '$' && <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-white/50">{f.unit}</span>}
                  </span>
                  <span className="mt-1.5 block text-xs leading-relaxed text-white/50">{f.help}</span>
                </label>
              ))}
            </div>
            <label className="mt-6 block border-t border-mailer-border pt-6">
              <span className="mb-1.5 block text-sm font-semibold text-white">Company name for the PDF (optional)</span>
              <input className={inputClass} value={form.companyName} onChange={(e) => setForm((s) => ({ ...s, companyName: e.target.value }))} />
            </label>
          </div>

          {/* Result */}
          <div className="flex flex-col gap-6">
            <div className="relative overflow-hidden rounded-2xl border border-mailer-border bg-mailer-ink p-6 md:p-8 lg:sticky lg:top-24">
              <div className="absolute left-0 top-0 h-1 w-full bg-lw-rust" />
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-white/60">Rate to bill</p>
              {r && filled ? (
                <>
                  <p className="mt-2 text-6xl font-bold tabular-nums text-lw-rust">
                    {money(r.billRate)}
                    <span className="ml-1 text-2xl text-white/60">/ hr</span>
                  </p>
                  <p className="mt-2 text-white/70">
                    to cover the true cost and keep a {pct(Number(form.targetMarginPct), 0)} margin.
                  </p>
                  <dl className="mt-6 grid gap-3 border-t border-mailer-border pt-5 text-sm">
                    {[
                      ['True cost per billable hour', money(r.costPerBillableHour)],
                      ['Cost per paid hour', money(r.costPerPaidHour)],
                      ['Billable hours per year', Math.round(r.billableHours).toLocaleString('en-US')],
                      ['Total yearly cost', money(r.totalAnnualCost)],
                    ].map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-4">
                        <dt className="text-white/70">{k}</dt>
                        <dd className="font-bold tabular-nums text-white">{v}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                    <Button onClick={() => window.print()} className="rounded-lg bg-lw-rust px-6 py-5 text-white hover:bg-lw-rust-hover">
                      <Download className="mr-2 h-4 w-4" /> Download PDF
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setForm(EMPTY_LABOR_FORM)}
                      className="rounded-lg border-white/30 bg-transparent px-6 py-5 text-white hover:bg-white/10 hover:text-white"
                    >
                      <RotateCcw className="mr-2 h-4 w-4" /> Start over
                    </Button>
                  </div>
                </>
              ) : (
                <p className="mt-3 flex gap-2 text-white/60">
                  <Info className="mt-0.5 h-5 w-5 shrink-0 text-lw-rust" />
                  {filled && !result.ok ? result.error : 'Fill in your numbers to see the rate you need to bill.'}
                </p>
              )}
            </div>
            <p className="text-xs leading-relaxed text-white/40">
              Every figure comes from the numbers you enter. General business guidance only, not tax or accounting advice.
            </p>
          </div>
        </div>

        <div className="container mx-auto mt-10 max-w-5xl px-4">
          <ToolboxUpsell />
        </div>
      </section>

      {r && filled && <LaborRateDocument form={form} r={r} />}
    </PageShell>
  );
}
