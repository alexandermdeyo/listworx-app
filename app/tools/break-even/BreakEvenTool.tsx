'use client';

import SavedCalcs from '@/components/toolbox/SavedCalcs';
import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, Info, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ToolboxUpsell from '@/components/toolbox/ToolboxUpsell';
import ToolDocument, { DocRows, DocSection, type DocBrand } from '@/components/toolbox/ToolDocument';
import { Card, Faqs, HowFigured, NumberField, Related, ResultPanel, Rows, StickyAnswer, ToolPage, inputClass, num } from '@/components/toolbox/ToolParts';
import { breakEven, money, pct, type BreakEvenResult } from '@/lib/toolbox/calculators';

const COSTS = [
  ['shop', 'Shop or office rent'],
  ['vehicles', 'Truck and vehicle payments, fuel, upkeep'],
  ['insurance', 'Insurance'],
  ['phone', 'Phone, internet and software'],
  ['marketing', 'Marketing and memberships'],
  ['owner', 'Your own pay'],
  ['other', 'Everything else that comes every month'],
] as const;
type CostKey = (typeof COSTS)[number][0];

export type BreakEvenForm = Record<CostKey | 'price' | 'margin' | 'current' | 'companyName', string>;
export const EMPTY_BREAK_EVEN: BreakEvenForm = { shop: '', vehicles: '', insurance: '', phone: '', marketing: '', owner: '', other: '', price: '', margin: '', current: '', companyName: '' };

export const fixedTotal = (f: BreakEvenForm) => COSTS.reduce((s, [k]) => s + num(f[k]), 0);

export function BreakEvenDocument({ f, r, brand }: { f: BreakEvenForm; r: BreakEvenResult; brand: DocBrand }) {
  const fixed = fixedTotal(f);
  const current = num(f.current);
  return (
    <ToolDocument title="Break-Even Worksheet" subtitle="How much work it takes to cover the month" brand={brand} freeTool={!brand.member}>
      <div className="mb-5 grid grid-cols-3 gap-3">
        {[
          ['Jobs needed a month', String(r.jobsNeeded), true],
          ['Sales needed a month', money(r.revenueNeeded), false],
          ['Each job covers', money(r.contributionPerJob), false],
        ].map(([k, v, hot]) => (
          <div key={k as string} className={`rounded-lg p-3 ${hot ? 'bg-brand-navy' : 'bg-brand-mist'}`}>
            <div className={`text-[10px] font-bold uppercase tracking-[0.12em] ${hot ? 'text-white/70' : 'text-[#6B7686]'}`}>{k}</div>
            <div className={`mt-1 text-xl font-extrabold tabular-nums ${hot ? 'text-brand-orange' : 'text-brand-ink'}`}>{v}</div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-6">
        <DocSection title="Monthly fixed costs">
          <DocRows totalLast rows={[...COSTS.filter(([k]) => num(f[k]) > 0).map(([k, l]) => [l, money(num(f[k]))] as [string, string]), ['Total each month', money(fixed)]]} />
        </DocSection>
        <DocSection title="The math">
          <DocRows
            rows={[
              ['Average job price', money(num(f.price))],
              ['Average gross margin', pct(num(f.margin), 1)],
              ['Left from each job to cover the month', money(r.contributionPerJob)],
              ['Jobs needed (rounded up)', String(r.jobsNeeded)],
              ...(current > 0 ? ([['Jobs you do now', String(current)], [current >= r.jobsNeeded ? 'Over break-even by' : 'Short of break-even by', money(Math.abs(current * r.contributionPerJob - fixed))]] as Array<[string, string]>) : []),
            ]}
          />
        </DocSection>
      </div>
      <p className="text-[11px] leading-relaxed text-[#6B7686]">
        Jobs needed = monthly fixed costs ÷ (average job price × average gross margin), rounded up. Every figure comes from the numbers
        entered on this worksheet.
      </p>
    </ToolDocument>
  );
}

export default function BreakEvenTool({ brand }: { brand: DocBrand }) {
  const [f, setF] = useState<BreakEvenForm>({ ...EMPTY_BREAK_EVEN, companyName: brand.companyName || '' });
  const set = (k: keyof BreakEvenForm, v: string) => setF((s) => ({ ...s, [k]: v }));
  const fixed = fixedTotal(f);
  const filled = fixed > 0 && f.price.trim() !== '' && f.margin.trim() !== '';
  const result = useMemo(() => breakEven({ fixedMonthly: fixed, averageJobPrice: num(f.price), averageMarginPct: num(f.margin) }), [fixed, f.price, f.margin]);
  const r = filled && result.ok ? result.value : null;
  const current = num(f.current);
  const gap = r && current > 0 ? current * r.contributionPerJob - fixed : null;

  return (
    <ToolPage free title="Break-Even" accent="Calculator" intro="Find out how many jobs, and how much in sales, it takes every month just to cover the cost of running your business.">
      <div className="container mx-auto mb-6 max-w-6xl px-4">
        <SavedCalcs tool="break-even" value={f} onLoad={(d) => setF((prev) => ({ ...prev, ...d }))} defaultName={''} />
      </div>
      <div className="container mx-auto grid max-w-6xl gap-6 px-4 lg:grid-cols-[1.2fr_1fr]">
        <div className="grid min-w-0 content-start gap-6">
          <Card title="Monthly fixed costs" sub="Costs that come every month whether you work or not. Don't count materials or labor for specific jobs here.">
            <div className="grid gap-5 sm:grid-cols-2">
              {COSTS.map(([k, l]) => (
                <NumberField key={k} label={l} unit="$" value={f[k]} onChange={(v) => set(k, v)} />
              ))}
            </div>
            <p className="mt-5 text-sm font-semibold text-white">
              Total each month: <span className="tabular-nums text-lw-rust">{money(fixed)}</span>
            </p>
          </Card>
          <Card title="Your average job">
            <div className="grid gap-5 sm:grid-cols-2">
              <NumberField label="Average job price" unit="$" value={f.price} onChange={(v) => set('price', v)} />
              <NumberField
                label="Average gross margin"
                unit="%"
                value={f.margin}
                onChange={(v) => set('margin', v)}
                help="What's left of the price after that job's own materials and labor."
              />
              <NumberField label="Jobs you do now in a month (optional)" unit="" value={f.current} onChange={(v) => set('current', v)} help="Shows how far over or under break-even you are." />
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-white">Company name for the PDF (optional)</span>
                <input className={inputClass} value={f.companyName} onChange={(e) => set('companyName', e.target.value)} />
              </label>
            </div>
          </Card>
        </div>

        <ResultPanel>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-white/60">Jobs needed each month</p>
          {r ? (
            <>
              <p className="mt-2 text-6xl font-bold tabular-nums text-lw-rust">{r.jobsNeeded}</p>
              <p className="mt-2 text-white/70">just to cover {money(fixed)} a month before you make a profit.</p>
              {gap !== null && (
                <div className={`mt-5 flex gap-3 rounded-xl border p-4 text-sm leading-relaxed ${gap >= 0 ? 'border-emerald-400/30 bg-emerald-400/10' : 'border-amber-400/40 bg-amber-400/10'}`}>
                  {gap >= 0 ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" /> : <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />}
                  <p className="text-white/80">
                    {gap >= 0
                      ? `At ${current} jobs a month you cover your fixed costs with ${money(gap)} left over.`
                      : `At ${current} jobs a month you're ${money(-gap)} short. You need ${r.jobsNeeded - current} more job${r.jobsNeeded - current === 1 ? '' : 's'}, a higher price or a better margin.`}
                  </p>
                </div>
              )}
              <Rows
                rows={[
                  ['Sales needed a month', money(r.revenueNeeded)],
                  ['Each job covers', money(r.contributionPerJob)],
                  ['Monthly fixed costs', money(fixed)],
                ]}
              />
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Button onClick={() => window.print()} className="rounded-lg bg-lw-rust px-6 py-5 text-white hover:bg-lw-rust-hover">
                  <Download className="mr-2 h-4 w-4" /> Download PDF
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setF({ ...EMPTY_BREAK_EVEN, companyName: f.companyName })}
                  className="rounded-lg border-white/30 bg-transparent px-6 py-5 text-white hover:bg-white/10 hover:text-white"
                >
                  <RotateCcw className="mr-2 h-4 w-4" /> Start over
                </Button>
              </div>
            </>
          ) : (
            <p className="mt-3 flex gap-2 text-white/60">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-lw-rust" />
              {filled && !result.ok ? result.error : 'Enter your monthly costs and your average job to see your break-even.'}
            </p>
          )}
        </ResultPanel>
      </div>

      <div className="container mx-auto mt-10 grid max-w-6xl grid-cols-1 gap-6 px-4">
        <HowFigured>
          <p>
            Each job leaves <strong className="text-white">price × gross margin</strong> to pay the bills that come every month. Divide your
            monthly fixed costs by that amount and round up: that&apos;s how many jobs it takes to break even.
          </p>
          <p>Sales needed = monthly fixed costs ÷ gross margin. Example: $8,000 a month at a 40% margin takes $20,000 in sales.</p>
          <p>Every job past break-even is where profit starts.</p>
        </HowFigured>
        <Faqs
          items={[
            ['What counts as a fixed cost?', "Bills that come every month no matter how much you work: rent, truck payments, insurance, phone, software, marketing and the pay you take home. Materials and crew wages for a specific job are not fixed costs; they're already counted in your margin."],
            ['What if my jobs vary a lot in size?', 'Use an average from the last few months. You can run it again for a slow season and a busy season to see both.'],
            ['Should my own pay be in fixed costs?', "Yes. If it isn't, break-even means the business covers its bills while you work for free."],
          ]}
        />
        <Related text="Know your numbers per job too: what to charge, and what an hour of labor really costs." links={[['Labor Rate Calculator', '/tools/labor-rate'], ['Learning Center', '/learning-center']]} />
        <ToolboxUpsell />
      </div>

      {r && <StickyAnswer label="Jobs a month" value={String(r.jobsNeeded)} />}
      {r && <BreakEvenDocument f={f} r={r} brand={{ ...brand, companyName: f.companyName }} />}
    </ToolPage>
  );
}
