'use client';

import SavedCalcs from '@/components/toolbox/SavedCalcs';
import { useMemo, useState } from 'react';
import { Download, Info, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ToolDocument, { DocRows, DocSection, type DocBrand } from '@/components/toolbox/ToolDocument';
import { Card, Faqs, HowFigured, NumberField, Related, ResultPanel, Rows, StickyAnswer, Toggle, ToolPage, inputClass, num } from '@/components/toolbox/ToolParts';
import { cleaningEstimate, money, pct, type CleaningFrequency, type CleaningResult } from '@/lib/toolbox/calculators';

const FREQ: Array<[CleaningFrequency, string]> = [
  ['one-time', 'One time'],
  ['weekly', 'Weekly'],
  ['biweekly', 'Every 2 weeks'],
  ['monthly', 'Monthly'],
];
const SERVICE = ['Standard', 'Deep', 'Move-in / move-out', 'Commercial'] as const;

export type CleaningForm = {
  frequency: CleaningFrequency;
  hoursMode: 'rate' | 'hours';
  service: (typeof SERVICE)[number];
  customer: string;
  companyName: string;
} & Record<'squareFeet' | 'sqftPerHour' | 'laborHours' | 'extraTimePct' | 'crewSize' | 'laborCostPerHour' | 'suppliesPerVisit' | 'travelPerVisit' | 'overheadPct' | 'targetMarginPct', string>;

export const emptyCleaningForm = (companyName = ''): CleaningForm => ({
  frequency: 'biweekly',
  hoursMode: 'rate',
  service: 'Standard',
  customer: '',
  companyName,
  squareFeet: '',
  sqftPerHour: '',
  laborHours: '',
  extraTimePct: '',
  crewSize: '1',
  laborCostPerHour: '',
  suppliesPerVisit: '',
  travelPerVisit: '',
  overheadPct: '',
  targetMarginPct: '',
});

export const toCleaningInputs = (f: CleaningForm) => ({
  frequency: f.frequency,
  hoursMode: f.hoursMode,
  squareFeet: num(f.squareFeet),
  sqftPerHour: num(f.sqftPerHour),
  laborHours: num(f.laborHours),
  extraTimePct: num(f.extraTimePct),
  crewSize: num(f.crewSize) || 1,
  laborCostPerHour: num(f.laborCostPerHour),
  suppliesPerVisit: num(f.suppliesPerVisit),
  travelPerVisit: num(f.travelPerVisit),
  overheadPct: num(f.overheadPct),
  targetMarginPct: num(f.targetMarginPct),
});

const freqLabel = (f: CleaningFrequency) => FREQ.find(([v]) => v === f)?.[1] || f;
const hrs = (h: number) => `${h.toLocaleString('en-US', { maximumFractionDigits: 2 })} hrs`;

export function CleaningDocument({ f, r, brand }: { f: CleaningForm; r: CleaningResult; brand: DocBrand }) {
  const recurring = f.frequency !== 'one-time';
  return (
    <ToolDocument
      title={f.customer.trim() ? `Cleaning estimate: ${f.customer.trim()}` : 'Cleaning estimate'}
      subtitle={`${f.service} · ${freqLabel(f.frequency)}`}
      brand={brand}
      banner="Internal: your costs and profit. Do not send to the customer."
    >
      <div className="mb-5 grid grid-cols-4 gap-3">
        {[
          ['Price per visit', money(r.pricePerVisit), true],
          ['Profit per visit', money(r.profitPerVisit), false],
          [recurring ? 'Monthly revenue' : 'Margin', recurring ? money(r.monthlyRevenue) : pct(r.marginPct), false],
          ['Labor hours', hrs(r.laborHours), false],
        ].map(([k, v, hot]) => (
          <div key={k as string} className={`rounded-lg p-3 ${hot ? 'bg-brand-navy' : 'bg-brand-mist'}`}>
            <div className={`text-[10px] font-bold uppercase tracking-[0.12em] ${hot ? 'text-white/70' : 'text-[#6B7686]'}`}>{k}</div>
            <div className={`mt-1 text-lg font-extrabold tabular-nums ${hot ? 'text-brand-orange' : 'text-brand-ink'}`}>{v}</div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-6">
        <DocSection title="Time and cost per visit">
          <DocRows
            totalLast
            rows={[
              ...(f.hoursMode === 'rate' ? ([[`${num(f.squareFeet).toLocaleString('en-US')} sq ft at ${num(f.sqftPerHour).toLocaleString('en-US')} sq ft / hr`, hrs(num(f.squareFeet) / num(f.sqftPerHour))]] as Array<[string, string]>) : []),
              ...(num(f.extraTimePct) > 0 ? ([[`Extra time (${num(f.extraTimePct)}%)`, `included`]] as Array<[string, string]>) : []),
              ['Labor hours (all cleaners)', hrs(r.laborHours)],
              [`Time on site (crew of ${Math.max(1, Math.floor(num(f.crewSize) || 1))})`, hrs(r.onSiteHours)],
              [`Labor at ${money(num(f.laborCostPerHour))} / hr`, money(r.laborCost)],
              ['Supplies', money(num(f.suppliesPerVisit))],
              ['Travel', money(num(f.travelPerVisit))],
              ['Cost per visit', money(r.visitCost)],
            ]}
          />
        </DocSection>
        <DocSection title="Price and profit">
          <DocRows
            rows={[
              ['Price per visit', money(r.pricePerVisit)],
              [`Overhead (${num(f.overheadPct)}%)`, money(r.overhead)],
              [`Profit (${pct(r.marginPct)})`, money(r.profitPerVisit)],
              ['Price per labor hour', money(r.pricePerLaborHour)],
              ...(r.pricePerSqft !== null ? ([['Price per sq ft', `$${r.pricePerSqft.toFixed(3)}`]] as Array<[string, string]>) : []),
              ...(recurring
                ? ([
                    ['Visits a year', String(r.visitsPerYear)],
                    ['Revenue a month', money(r.monthlyRevenue)],
                    ['Profit a month', money(r.monthlyProfit)],
                    ['Revenue a year', money(r.yearlyRevenue)],
                  ] as Array<[string, string]>)
                : []),
            ]}
          />
        </DocSection>
      </div>
      <p className="text-[11px] leading-relaxed text-[#6B7686]">
        Price = cost per visit ÷ (1 − overhead % − target margin %). Built from your own production rate, labor cost and supplies; no
        industry prices are used.
      </p>
    </ToolDocument>
  );
}

export default function CleaningEstimatorTool({ brand }: { brand: DocBrand }) {
  const [f, setF] = useState<CleaningForm>(() => emptyCleaningForm(brand.companyName || ''));
  const set = <K extends keyof CleaningForm>(k: K, v: CleaningForm[K]) => setF((s) => ({ ...s, [k]: v }));
  const filled =
    f.laborCostPerHour.trim() !== '' &&
    f.targetMarginPct.trim() !== '' &&
    (f.hoursMode === 'rate' ? f.squareFeet.trim() !== '' && f.sqftPerHour.trim() !== '' : f.laborHours.trim() !== '');
  const result = useMemo(() => cleaningEstimate(toCleaningInputs(f)), [f]);
  const r = filled && result.ok ? result.value : null;
  const recurring = f.frequency !== 'one-time';

  return (
    <ToolPage free={false} title="Cleaning Job" accent="Estimator" intro="Price a residential or commercial clean, one time or recurring, from your own production rate, labor cost and supplies.">
      <div className="container mx-auto mb-6 max-w-6xl px-4">
        <SavedCalcs tool="cleaning-estimator" value={f} onLoad={(d) => setF((prev) => ({ ...prev, ...d }))} defaultName={''} />
      </div>
      <div className="container mx-auto grid max-w-6xl gap-6 px-4 lg:grid-cols-[1.3fr_1fr]">
        <div className="grid min-w-0 content-start gap-6">
          <Card title="The job">
            <div className="grid gap-5">
              <div>
                <span className="mb-2 block text-sm font-semibold text-white">Type of clean</span>
                <Toggle label="Type of clean" value={f.service} onChange={(v) => set('service', v)} options={SERVICE.map((s) => [s, s])} />
              </div>
              <div>
                <span className="mb-2 block text-sm font-semibold text-white">How often</span>
                <Toggle label="How often" value={f.frequency} onChange={(v) => set('frequency', v)} options={FREQ} />
              </div>
              <div>
                <span className="mb-2 block text-sm font-semibold text-white">How do you figure time?</span>
                <Toggle
                  label="How do you figure time?"
                  value={f.hoursMode}
                  onChange={(v) => set('hoursMode', v)}
                  options={[
                    ['rate', 'From square feet'],
                    ['hours', 'I know the hours'],
                  ]}
                />
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                {f.hoursMode === 'rate' ? (
                  <>
                    <NumberField label="Square feet to clean" unit="sq ft" value={f.squareFeet} onChange={(v) => set('squareFeet', v)} />
                    <NumberField
                      label="Your production rate"
                      unit="sq ft"
                      value={f.sqftPerHour}
                      onChange={(v) => set('sqftPerHour', v)}
                      help="Square feet one cleaner finishes in an hour on this type of clean, from your own past jobs."
                    />
                  </>
                ) : (
                  <NumberField label="Labor hours for the visit" unit="hrs" value={f.laborHours} onChange={(v) => set('laborHours', v)} help="All cleaners combined: 2 cleaners for 3 hours is 6." />
                )}
                <NumberField
                  label="Extra time"
                  unit="%"
                  value={f.extraTimePct}
                  onChange={(v) => set('extraTimePct', v)}
                  help="Add time for deep, move-in or move-out cleans, pets or heavy buildup."
                />
                <NumberField label="Crew size" unit="" value={f.crewSize} onChange={(v) => set('crewSize', v)} help="Splits the hours to show time on site." />
              </div>
            </div>
          </Card>
          <Card title="Your costs and profit">
            <div className="grid gap-5 sm:grid-cols-2">
              <NumberField
                label="Labor cost per hour"
                unit="$"
                value={f.laborCostPerHour}
                onChange={(v) => set('laborCostPerHour', v)}
                help="What an hour of a cleaner's time costs you, with payroll taxes and insurance."
              />
              <NumberField label="Supplies per visit" unit="$" value={f.suppliesPerVisit} onChange={(v) => set('suppliesPerVisit', v)} />
              <NumberField label="Travel per visit" unit="$" value={f.travelPerVisit} onChange={(v) => set('travelPerVisit', v)} help="Fuel and drive time to get there." />
              <NumberField label="Overhead" unit="%" value={f.overheadPct} onChange={(v) => set('overheadPct', v)} help="Your overhead as a share of sales." />
              <NumberField label="Target profit margin" unit="%" value={f.targetMarginPct} onChange={(v) => set('targetMarginPct', v)} />
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-white">Customer (for the PDF)</span>
                <input className={inputClass} value={f.customer} onChange={(e) => set('customer', e.target.value)} />
              </label>
            </div>
          </Card>
        </div>

        <ResultPanel>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-white/60">Price per visit</p>
          {r ? (
            <>
              <p className="mt-2 text-6xl font-bold tabular-nums text-lw-rust">{money(r.pricePerVisit)}</p>
              <p className="mt-2 text-white/70">
                {hrs(r.onSiteHours)} on site, {pct(r.marginPct)} profit after overhead.
              </p>
              <Rows
                rows={[
                  ['Cost per visit', money(r.visitCost)],
                  ['Profit per visit', money(r.profitPerVisit)],
                  ['Price per labor hour', money(r.pricePerLaborHour)],
                  ...(r.pricePerSqft !== null ? ([['Price per sq ft', `$${r.pricePerSqft.toFixed(3)}`]] as Array<[string, string]>) : []),
                  ...(recurring
                    ? ([
                        ['Revenue a month', money(r.monthlyRevenue)],
                        ['Profit a month', money(r.monthlyProfit)],
                        ['Revenue a year', money(r.yearlyRevenue)],
                      ] as Array<[string, string]>)
                    : []),
                ]}
              />
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Button onClick={() => window.print()} className="rounded-lg bg-lw-rust px-6 py-5 text-white hover:bg-lw-rust-hover">
                  <Download className="mr-2 h-4 w-4" /> Download PDF
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setF(emptyCleaningForm(f.companyName))}
                  className="rounded-lg border-white/30 bg-transparent px-6 py-5 text-white hover:bg-white/10 hover:text-white"
                >
                  <RotateCcw className="mr-2 h-4 w-4" /> Start over
                </Button>
              </div>
            </>
          ) : (
            <p className="mt-3 flex gap-2 text-white/60">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-lw-rust" />
              {filled && !result.ok ? result.error : 'Enter the job, your labor cost and a target margin to see the price.'}
            </p>
          )}
        </ResultPanel>
      </div>

      <div className="container mx-auto mt-10 grid max-w-6xl grid-cols-1 gap-6 px-4">
        <HowFigured>
          <p>
            <strong className="text-white">Labor hours</strong> = square feet ÷ your production rate, plus any extra time. Your production rate
            comes from your own jobs: time a few cleans of each type and divide the square feet by the hours.
          </p>
          <p>
            <strong className="text-white">Cost per visit</strong> = labor hours × your labor cost per hour + supplies + travel.
          </p>
          <p>
            <strong className="text-white">Price per visit</strong> = cost per visit ÷ (1 − overhead % − target margin %). Recurring revenue uses
            52 weekly, 26 every-two-weeks or 12 monthly visits a year.
          </p>
        </HowFigured>
        <Faqs
          items={[
            ['Why no standard price per square foot?', 'Rates vary with your area, your crew and the homes you clean. Pricing from your own production rate and costs means the price covers what the job actually costs you.'],
            ['Should recurring cleans cost less?', 'Many cleaners charge less for recurring visits because the home stays cleaner and each visit is faster. Lower your hours or production time for recurring visits, rather than cutting your margin.'],
          ]}
        />
        <Related text="Print the room-by-room checklist for your crew, or check your labor cost." links={[['Cleaning Checklist', '/tools/cleaning-checklist'], ['Commercial Checklist', '/tools/commercial-cleaning-checklist'], ['Labor Rate Calculator', '/tools/labor-rate']]} />
      </div>

      {r && <StickyAnswer label="Per visit" value={money(r.pricePerVisit)} />}
      {r && <CleaningDocument f={f} r={r} brand={brand} />}
    </ToolPage>
  );
}
