'use client';

import { useState } from 'react';
import { Download, Info, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ToolDocument, { DocRows, DocSection, type DocBrand } from '@/components/toolbox/ToolDocument';
import { Card, Faqs, HowFigured, NumberField, Related, ResultPanel, Rows, StickyAnswer, Toggle, ToolPage, num } from '@/components/toolbox/ToolParts';
import { marginToMarkup, markupToMargin, money, pct } from '@/lib/toolbox/calculators';

type Mode = 'markup' | 'margin';
const MARKUPS = [10, 15, 20, 25, 30, 35, 40, 50, 60, 75, 100];

/** Everything the screen and the PDF show, from the two inputs. */
export function convert(mode: Mode, pctIn: string, costIn: string) {
  if (pctIn.trim() === '') return null;
  const p = num(pctIn);
  const r = mode === 'markup' ? markupToMargin(p) : marginToMarkup(p);
  if (!r.ok) return { error: r.error };
  const markup = mode === 'markup' ? p : r.value;
  const margin = mode === 'markup' ? r.value : p;
  const cost = num(costIn);
  const price = cost > 0 ? Math.round(cost * (1 + markup / 100) * 100) / 100 : null;
  return { markup, margin, cost: cost > 0 ? cost : null, price, profit: price !== null ? Math.round((price - cost) * 100) / 100 : null };
}

const tableRows = () =>
  MARKUPS.map((m) => {
    const r = markupToMargin(m);
    return [m, r.ok ? r.value : 0] as const;
  });

export function MarkupMarginDocument({ result, brand }: { result: NonNullable<ReturnType<typeof convert>> & { markup: number }; brand: DocBrand }) {
  const r = result as { markup: number; margin: number; cost: number | null; price: number | null; profit: number | null };
  return (
    <ToolDocument title="Markup and Margin" subtitle="Quick reference" brand={brand}>
      <div className="mb-5 grid grid-cols-2 gap-3">
        {[
          ['Markup', pct(r.markup, 2), true],
          ['Margin', pct(r.margin, 2), false],
        ].map(([k, v, hot]) => (
          <div key={k as string} className={`rounded-lg p-3 ${hot ? 'bg-brand-navy' : 'bg-brand-mist'}`}>
            <div className={`text-[10px] font-bold uppercase tracking-[0.12em] ${hot ? 'text-white/70' : 'text-[#6B7686]'}`}>{k}</div>
            <div className={`mt-1 text-xl font-extrabold tabular-nums ${hot ? 'text-brand-orange' : 'text-brand-ink'}`}>{v}</div>
          </div>
        ))}
      </div>
      {r.price !== null && r.cost !== null && r.profit !== null && (
        <DocSection title="On your cost">
          <DocRows
            totalLast
            rows={[
              ['Your cost', money(r.cost)],
              [`Markup (${pct(r.markup, 2)})`, money(r.profit)],
              ['Price', money(r.price)],
            ]}
          />
        </DocSection>
      )}
      <DocSection title="Markup to margin">
        <table className="w-full border-collapse text-[12px]">
          <thead>
            <tr className="border-b-2 border-brand-navy text-left text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#6B7686]">
              <th className="py-1.5">Markup</th>
              <th className="py-1.5 text-right">Margin</th>
              <th className="py-1.5 text-right">$1,000 cost sells for</th>
            </tr>
          </thead>
          <tbody>
            {tableRows().map(([m, g]) => (
              <tr key={m} className="border-b border-brand-line">
                <td className="py-1 text-brand-ink">{pct(m, 0)}</td>
                <td className="py-1 text-right tabular-nums text-brand-ink">{pct(g, 2)}</td>
                <td className="py-1 text-right tabular-nums text-brand-ink">{money(1000 * (1 + m / 100))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </DocSection>
      <p className="text-[11px] leading-relaxed text-[#6B7686]">
        Markup is figured on your cost. Margin is figured on the price. Margin = markup ÷ (100 + markup). Markup = margin ÷ (100 − margin).
      </p>
    </ToolDocument>
  );
}

export default function MarkupMarginTool({ brand }: { brand: DocBrand }) {
  const [mode, setMode] = useState<Mode>('markup');
  const [p, setP] = useState('');
  const [cost, setCost] = useState('');
  const r = convert(mode, p, cost);
  const ok = r && !('error' in r) ? r : null;

  return (
    <ToolPage free={false} title="Markup vs" accent="Margin" intro="Turn a markup into the margin you actually keep, or a target margin into the markup to use. The most common pricing mistake, cleared up.">
      <div className="container mx-auto grid max-w-6xl gap-6 px-4 lg:grid-cols-[1.2fr_1fr]">
        <div className="grid min-w-0 content-start gap-6">
          <Toggle
            label="What do you know?"
            value={mode}
            onChange={setMode}
            options={[
              ['markup', 'I know my markup'],
              ['margin', 'I know my margin'],
            ]}
          />
          <Card title="Your numbers">
            <div className="grid gap-5 sm:grid-cols-2">
              <NumberField
                label={mode === 'markup' ? 'Markup' : 'Margin'}
                unit="%"
                value={p}
                onChange={setP}
                help={mode === 'markup' ? 'What you add on top of your cost.' : 'The share of the price you want to keep.'}
              />
              <NumberField label="Your cost (optional)" unit="$" value={cost} onChange={setCost} help="Shows the price and what you keep in dollars." />
            </div>
          </Card>
          <Card title="Markup to margin at a glance" sub="What common markups really leave you.">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[360px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-mailer-border text-left text-xs font-bold uppercase tracking-[0.12em] text-white/50">
                    <th className="py-2">Markup</th>
                    <th className="py-2 text-right">Margin</th>
                    <th className="py-2 text-right">$1,000 cost sells for</th>
                  </tr>
                </thead>
                <tbody>
                  {tableRows().map(([m, g]) => (
                    <tr key={m} className={`border-b border-mailer-border/60 ${ok && Math.abs(ok.markup - m) < 0.005 ? 'bg-lw-rust/10 font-bold text-white' : 'text-white/80'}`}>
                      <td className="py-2">{pct(m, 0)}</td>
                      <td className="py-2 text-right tabular-nums">{pct(g, 2)}</td>
                      <td className="py-2 text-right tabular-nums">{money(1000 * (1 + m / 100))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        <ResultPanel>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-white/60">{mode === 'markup' ? 'Your margin' : 'Markup to use'}</p>
          {ok ? (
            <>
              <p className="mt-2 text-6xl font-bold tabular-nums text-lw-rust">{pct(mode === 'markup' ? ok.margin : ok.markup, 2)}</p>
              <p className="mt-3 leading-relaxed text-white/75">
                {mode === 'markup'
                  ? `A ${pct(ok.markup, 2)} markup leaves you a ${pct(ok.margin, 2)} margin, before any costs that aren't in your cost figure.`
                  : `To keep ${pct(ok.margin, 2)} of the price, mark your cost up ${pct(ok.markup, 2)}.`}
              </p>
              {ok.price !== null && ok.cost !== null && ok.profit !== null && (
                <Rows
                  rows={[
                    ['Your cost', money(ok.cost)],
                    ['Price', money(ok.price)],
                    ['You keep', money(ok.profit)],
                  ]}
                />
              )}
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Button onClick={() => window.print()} className="rounded-lg bg-lw-rust px-6 py-5 text-white hover:bg-lw-rust-hover">
                  <Download className="mr-2 h-4 w-4" /> Download PDF
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setP('');
                    setCost('');
                  }}
                  className="rounded-lg border-white/30 bg-transparent px-6 py-5 text-white hover:bg-white/10 hover:text-white"
                >
                  <RotateCcw className="mr-2 h-4 w-4" /> Start over
                </Button>
              </div>
            </>
          ) : (
            <p className="mt-3 flex gap-2 text-white/60">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-lw-rust" />
              {r && 'error' in r ? r.error : `Enter your ${mode} to convert it.`}
            </p>
          )}
        </ResultPanel>
      </div>

      <div className="container mx-auto mt-10 grid max-w-6xl grid-cols-1 gap-6 px-4">
        <HowFigured>
          <p>
            <strong className="text-white">Markup</strong> is figured on your cost: a $1,000 cost with a 30% markup sells for $1,300.
            <strong className="text-white"> Margin</strong> is figured on the price: the $300 you keep is 23.08% of $1,300.
          </p>
          <p>Margin = markup ÷ (100 + markup). Markup = margin ÷ (100 − margin).</p>
          <p>
            That is why a 30% markup never gives you a 30% margin. If you need to keep 30% of the price, the markup has to be about
            42.86%.
          </p>
        </HowFigured>
        <Faqs
          items={[
            ['Should I price with markup or margin?', 'Either works if you know which one you are using. Many contractors mark up cost but set goals in margin. This tool keeps the two straight so a goal of 30% margin does not turn into a 30% markup by mistake.'],
            ['Does margin here include overhead?', 'Only if your cost figure includes it. For a full picture with overhead, use the Job Profitability Calculator.'],
          ]}
        />
        <Related text="See what a whole job leaves you after overhead, or price one line by line." links={[['Job Profitability', '/tools/job-profitability'], ['Estimating Worksheet', '/tools/project-estimating']]} />
      </div>

      {ok && <StickyAnswer label={mode === 'markup' ? 'Margin' : 'Markup'} value={pct(mode === 'markup' ? ok.margin : ok.markup, 2)} />}
      {ok && <MarkupMarginDocument result={ok} brand={brand} />}
    </ToolPage>
  );
}
