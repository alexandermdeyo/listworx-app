'use client';

import { useEffect, useMemo, useState } from 'react';
import { CircleAlert, CircleCheck, CircleX, Download, HandCoins, RotateCcw, TrendingDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ListingReader from '@/components/toolbox/ListingReader';
import PropertyNextStep from '@/components/toolbox/PropertyNextStep';
import SavedCalcs from '@/components/toolbox/SavedCalcs';
import ToolDocument, { DocRows, DocSection, type DocBrand } from '@/components/toolbox/ToolDocument';
import { Card, Faqs, HowFigured, NumberField, Related, ToolPage, inputClass, num } from '@/components/toolbox/ToolParts';
import { pct } from '@/lib/toolbox/calculators';
import { CREATIVE_NOTES, DEAL_DEFAULTS, analyzeDeal, type Call, type Way } from '@/lib/toolbox/deal';
import { dealFromHash } from '@/lib/toolbox/deal-link';
import type { ListingFill } from '@/lib/toolbox/listing-fields';

type Unit = '$' | '%' | '';
type Field = [key: string, label: string, unit: Unit, help?: string];
type Group = { title: string; sub?: string; fields: Field[] };

const MAIN: Group[] = [
  { title: 'The property', fields: [
    ['price', 'Asking price', '$'], ['units', 'Number of units', ''], ['repairs', 'Repairs it needs', '$', 'Walk it with a contractor. A listing won’t tell you this.'], ['arv', 'Worth once it is fixed up (ARV)', '$', 'From recent sales of similar, fixed-up homes nearby.'],
  ] },
  { title: 'Rent and costs', fields: [
    ['rent', 'Total rent a month, every unit', '$'], ['otherIncome', 'Laundry, parking and other a month', '$'], ['taxes', 'Property taxes a year', '$'], ['insurance', 'Insurance a year', '$'], ['hoa', 'HOA a month', '$'], ['utilities', 'Utilities and lawn you pay a month', '$'],
  ] },
];
const TERMS: Group[] = [
  { title: 'Your goals', sub: 'The answer at the top is based on these. Change them to fit you.', fields: [
    ['goalRoi', 'ROI on a rental, at least', '%'], ['goalUnit', 'Cash flow per unit a month, at least', '$'], ['goalDscr', 'Debt coverage (DSCR), at least', ''], ['goalFlipProfit', 'Profit on a flip, at least', '$'], ['goalFlipRoi', 'ROI on a flip, at least', '%'], ['goalFee', 'Fee to assign a contract, at least', '$'], ['rulePct', 'Percent of ARV for your MAO', '%'],
  ] },
  { title: 'Everyday assumptions', sub: 'Starting points only. Use real numbers when you have them.', fields: [
    ['vacancyPct', 'Vacancy', '%'], ['maintPct', 'Repairs and upkeep', '%', 'Percent of rent.'], ['reservePct', 'Saving for big items', '%', 'Percent of rent.'], ['mgmtPct', 'Property manager', '%', 'Percent of rent.'], ['cushionPct', 'Repair cushion', '%'], ['buyPct', 'Closing costs to buy', '%'], ['sellPct', 'Commissions and costs to sell', '%'], ['months', 'Months to fix and sell', ''],
  ] },
  { title: 'Bank and flip loans', fields: [
    ['downPct', 'Bank loan: down payment', '%'], ['ratePct', 'Bank loan: interest', '%'], ['years', 'Bank loan: years', ''], ['flipBorrowPct', 'Flip loan: percent borrowed', '%', 'Of the price and repairs.'], ['flipRate', 'Flip loan: interest', '%'], ['flipPoints', 'Flip loan: points', '%'], ['refiPct', 'Refinance: percent of ARV', '%'], ['refiRate', 'Refinance: interest', '%'], ['refiYears', 'Refinance: years', ''],
  ] },
  { title: 'Creative terms', sub: 'What you would offer the seller, a lender or a partner. Every one of these is negotiable.', fields: [
    ['sfDownPct', 'Seller financing: down', '%'], ['sfRate', 'Seller financing: interest', '%'], ['sfYears', 'Seller financing: years', ''], ['sfBalloon', 'Seller financing: paid off in years', '', 'The balloon. Use 0 for none.'],
    ['stBalance', 'Seller’s loan: what they still owe', '$', 'Ask the seller.'], ['stPayment', 'Seller’s loan: payment a month', '$', 'Without taxes and insurance.'], ['stCash', 'Seller’s loan: cash to them at closing', '$'], ['noteRate', 'Rest owed to the seller: interest', '%'], ['noteYears', 'Rest owed to the seller: years', ''],
    ['plRate', 'Private lender: interest', '%'], ['partnerPct', 'Partner: their share of cash flow', '%'], ['leasePay', 'Lease: what you pay the owner a month', '$'], ['leaseFee', 'Lease: money up front', '$'],
  ] },
];
const FIELDS = [...MAIN, ...TERMS].flatMap((g) => g.fields);
const blank = () => Object.fromEntries(FIELDS.map(([k]) => [k, DEAL_DEFAULTS[k] || ''])) as Record<string, string>;

const usd = (n: number) => `${n < 0 ? '-' : ''}$${Math.round(Math.abs(n)).toLocaleString('en-US')}`;
const LOOK: Record<Call, { box: string; text: string; icon: typeof CircleCheck; tag: string }> = {
  good: { box: 'border-emerald-400 bg-emerald-500/10', text: 'text-emerald-300', icon: CircleCheck, tag: 'Buy' },
  creative: { box: 'border-lw-rust bg-lw-rust/10', text: 'text-lw-rust', icon: HandCoins, tag: 'Buy, the right way' },
  lower: { box: 'border-amber-300 bg-amber-500/10', text: 'text-amber-300', icon: TrendingDown, tag: 'Negotiate' },
  pass: { box: 'border-red-400 bg-red-500/10', text: 'text-red-300', icon: CircleX, tag: 'Pass' },
};
const earns = (w: Way) => (w.kind === 'rent' ? `${usd(w.monthly || 0)} a month` : `${usd(w.profit || 0)} ${w.id === 'assign' ? 'fee' : 'profit'}`);
const roiText = (w: Way) => (w.id === 'assign' ? 'None of your cash' : w.roi === null ? 'None of your cash' : pct(w.roi));

function WayRow({ w }: { w: Way }) {
  const note = CREATIVE_NOTES[w.id];
  return (
    <li className="rounded-xl border border-mailer-border bg-mailer-black/30 p-4">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <h3 className="font-bold text-white">{w.name}</h3>
        <span className={`inline-flex items-center gap-1.5 text-sm font-bold ${!w.ready ? 'text-white/60' : w.pass ? 'text-emerald-300' : 'text-amber-300'}`}>
          {w.ready ? w.pass ? <><CircleCheck className="h-4 w-4" /> Meets your goals</> : <><CircleAlert className="h-4 w-4" /> Misses</> : 'Needs a number'}
        </span>
      </div>
      {w.ready ? (
        <>
          <dl className="mt-3 grid grid-cols-3 gap-3 text-sm">
            <div><dt className="text-white/60">You make</dt><dd className="font-bold tabular-nums text-white">{earns(w)}</dd></div>
            <div><dt className="text-white/60">ROI</dt><dd className="font-bold tabular-nums text-white">{roiText(w)}</dd></div>
            <div><dt className="text-white/60">Your cash in</dt><dd className="font-bold tabular-nums text-white">{usd(w.cashIn)}</dd></div>
          </dl>
          <p className="mt-3 text-sm text-white/70">{w.detail}</p>
          {w.misses.length > 0 && <p className="mt-2 text-sm text-amber-300">Why: {w.misses.join('; ')}.</p>}
        </>
      ) : (
        <p className="mt-2 text-sm text-white/70">{w.needs}.</p>
      )}
      {note && (
        <details className="mt-3 text-sm text-white/75">
          <summary className="cursor-pointer font-semibold text-lw-rust">Who it helps, and the risk</summary>
          <p className="mt-2"><strong className="text-white">Who it helps:</strong> {note.helps}</p>
          <p className="mt-1"><strong className="text-white">The risk:</strong> {note.risk}</p>
        </details>
      )}
    </li>
  );
}

function Fields({ g, f, set }: { g: Group; f: Record<string, string>; set: (k: string, v: string) => void }) {
  return <>{g.fields.map(([k, label, unit, help]) => <NumberField key={k} label={label} unit={unit} help={help} value={f[k]} onChange={(v) => set(k, v)} />)}</>;
}

/** Paste a listing, get a straight answer, and see every way to buy it. */
export default function DealAnalyzer({ brand }: { brand: DocBrand }) {
  const [f, setF] = useState<Record<string, string>>(blank);
  const [address, setAddress] = useState('');
  const [rentEstimated, setRentEstimated] = useState(false);
  const set = (k: string, v: string) => setF((s) => ({ ...s, [k]: v }));
  const started = f.price.trim() !== '';
  const r = useMemo(() => analyzeDeal(Object.fromEntries(FIELDS.map(([k]) => [k, num(f[k])])), { rentEstimated }), [f, rentEstimated]);
  const v = started && r.ok ? r.value : null;
  const look = v ? LOOK[v.call] : null;
  const Icon = look?.icon;
  const roi = v ? (v.best && v.best.id !== 'assign' ? v.best.roi : v.targetWay.startsWith('flip') ? v.flipRoi : v.bankRoi) : null;
  const ordered = v ? [...v.ways].sort((a, z) => Number(z.ready && z.pass) - Number(a.ready && a.pass) || Number(z.ready) - Number(a.ready)) : [];
  const value = { f, address, rentEstimated };
  const load = (d: typeof value) => { setF({ ...blank(), ...(d.f || {}) }); setAddress(d.address || ''); setRentEstimated(!!d.rentEstimated); };
  // A link can open this page with a property already filled in.
  useEffect(() => {
    const d = dealFromHash(window.location.hash, FIELDS.map(([k]) => k));
    if (d) load(d);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const keys: Array<[string, string, string]> = v
    ? [
        ['ROI', roi === null ? (v.best ? 'No cash in' : 'Add the rent') : pct(roi), v.best ? v.best.name : v.targetWay.startsWith('flip') ? 'Fix and sell' : 'Rent it, bank loan'],
        ['NOI', v.noiYear === null ? 'Add the rent' : usd(v.noiYear), 'A year, before any loan'],
        ['MAO', v.mao === null ? 'Add the ARV' : usd(Math.max(0, v.mao)), `${f.rulePct || 0}% of ARV, less repairs and holding`],
        ['ARV', v.arv > 0 ? usd(v.arv) : 'Not entered', 'Worth once it is fixed up'],
        ['Price that works', v.target > 0 ? usd(v.target) : 'None', `As a ${v.targetWay}`],
        ['Most you can pay a month', v.maxPayment === null ? 'Add the rent' : usd(v.maxPayment), 'On all loans. Negotiate from here.'],
      ]
    : [];

  return (
    <ToolPage free title="Deal" accent="Analyzer" intro="Paste a listing and find out if it's a good buy. It runs the numbers as a rental, a flip and seven creative ways to pay for it.">
      <div className="container mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4">
        <section id="results" aria-live="polite" className={`scroll-mt-24 rounded-2xl border-2 p-6 md:p-8 ${look ? look.box : 'border-mailer-border bg-mailer-ink'}`}>
          {v && look && Icon ? (
            <>
              <p className={`flex items-center gap-2 text-sm font-bold uppercase tracking-[0.16em] ${look.text}`}><Icon className="h-5 w-5" /> {look.tag}</p>
              <h2 className="mt-2 text-3xl font-bold text-white md:text-4xl">{v.title}</h2>
              <p className="mt-2 max-w-3xl text-lg text-white/80">{v.line}</p>
              <dl className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3">
                {keys.map(([k, val, note], i) => (
                  <div key={k} className={`min-w-0 rounded-xl border bg-mailer-black/40 p-4 ${i === 0 ? 'border-lw-rust' : 'border-mailer-border'}`}>
                    <dt className="text-xs font-bold uppercase tracking-[0.12em] text-white/70">{k}</dt>
                    <dd><span className="block break-words text-2xl font-bold tabular-nums text-white">{val}</span><span className="block text-xs text-white/70">{note}</span></dd>
                  </div>
                ))}
              </dl>
              {v.confirm.length > 0 && (
                <div className="mt-6 rounded-xl border border-amber-300/50 bg-mailer-black/40 p-4 text-sm text-white/80">
                  <p className="font-bold text-amber-300">Check these before you trust the answer</p>
                  <ul className="mt-2 grid list-disc gap-1 pl-5">{v.confirm.map((c) => <li key={c}>{c}</li>)}</ul>
                </div>
              )}
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Button onClick={() => window.print()} className="rounded-lg bg-lw-rust px-6 py-5 text-white hover:bg-lw-rust-hover"><Download className="mr-2 h-4 w-4" /> Download PDF</Button>
                <Button variant="outline" onClick={() => { setF(blank()); setAddress(''); setRentEstimated(false); }} className="rounded-lg border-white/30 bg-transparent px-6 py-5 text-white hover:bg-white/10 hover:text-white"><RotateCcw className="mr-2 h-4 w-4" /> Start over</Button>
              </div>
            </>
          ) : (
            <p className="flex gap-3 text-lg text-white/75"><CircleAlert className="mt-1 h-5 w-5 shrink-0 text-lw-rust" />{started && !r.ok ? r.error : 'Your answer shows up here. Paste a listing, or type in the price and the rent or ARV.'}</p>
          )}
        </section>

        <ListingReader
          keepDraft={() => { try { window.sessionStorage.setItem('lw-draft-deal-analyzer', JSON.stringify(value)); } catch { /* they retype it */ } }}
          onFill={(x: ListingFill) => {
            // A new listing starts clean but keeps the person's own goals, assumptions and loan terms.
            const own = new Set(TERMS.flatMap((g) => g.fields.map(([k]) => k)));
            setF((s) => ({ ...blank(), ...Object.fromEntries(Object.entries(s).filter(([k]) => own.has(k) && !['stBalance', 'stPayment', 'stCash', 'leasePay', 'leaseFee'].includes(k))), ...x.fields }));
            setAddress(x.address);
            setRentEstimated(x.rentEstimated);
          }}
        />

        <div className="grid gap-6 lg:grid-cols-2">
          {MAIN.map((g, i) => (
            <Card key={g.title} title={g.title} sub={g.sub}>
              <div className="grid gap-5 sm:grid-cols-2">
                {i === 0 && (
                  <label className="block sm:col-span-2"><span className="mb-1.5 block text-sm font-semibold text-white">Property address (optional)</span><input className={inputClass} value={address} onChange={(e) => setAddress(e.target.value)} /></label>
                )}
                <Fields g={g} f={f} set={set} />
                {i === 1 && (
                  <label className="flex items-center gap-3 text-sm text-white/80 sm:col-span-2"><input type="checkbox" className="h-5 w-5" checked={rentEstimated} onChange={(e) => setRentEstimated(e.target.checked)} /> The rent is an estimate, not what tenants pay now</label>
                )}
              </div>
            </Card>
          ))}
        </div>

        {v && (
          <Card title="Every way to buy it" sub="The ones that meet your goals come first.">
            <ul className="grid gap-4 lg:grid-cols-2">{ordered.map((w) => <WayRow key={w.id} w={w} />)}</ul>
            <p className="mt-5 text-sm text-white/70">Have a real estate attorney review any creative deal before you sign. The rules vary by state, and both sides should know what can go wrong.</p>
          </Card>
        )}

        {TERMS.map((g, i) => (
          <details key={g.title} open={i === 0} className="rounded-2xl border border-mailer-border bg-mailer-card/60 p-6 md:p-8">
            <summary className="cursor-pointer text-lg font-bold text-white">{g.title}</summary>
            {g.sub && <p className="mt-1 text-sm text-white/70">{g.sub}</p>}
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"><Fields g={g} f={f} set={set} /></div>
          </details>
        ))}

        <SavedCalcs tool="deal-analyzer" value={value} defaultName={address.trim().slice(0, 80)} freeAccount="investor" onLoad={load} />

        <HowFigured>
          <p><strong className="text-white">The answer</strong> compares each way of buying to your goals. It says &ldquo;good buy&rdquo; only when a bank loan rental or a flip meets every goal at the asking price.</p>
          <p><strong className="text-white">ROI</strong> on a rental = a year of cash flow ÷ your cash in. On a flip = profit ÷ everything put in before it sells.</p>
          <p><strong className="text-white">NOI</strong> = a year of rent after vacancy, minus operating costs, before any loan payment.</p>
          <p><strong className="text-white">MAO</strong> = ARV × your percent, minus repairs, cushion and holding costs.</p>
          <p><strong className="text-white">Most you can pay a month</strong> = the largest total loan payment that still meets your cash flow and debt coverage goals.</p>
          <p><strong className="text-white">Price that works</strong> = the highest price that still meets every goal.</p>
          <p>It doesn&apos;t include income tax, or changes in rent or value.</p>
        </HowFigured>
        <Faqs items={[
          ['Why can’t I just paste a Zillow link?', 'Zillow doesn’t allow other tools to pull information from its pages. Copying the page yourself, or taking screenshots, works fine.'],
          ['Why doesn’t it fill in the ARV and repairs?', 'A listing won’t tell you either one. Get the ARV from recent sales nearby, and repair costs from a contractor who has walked it.'],
          ['Does “good buy” mean I should buy it?', 'It means the numbers you entered meet your goals. Check the rent, repairs, title and condition before you make an offer.'],
        ]} />
        <Related text="Want to go line by line?" links={[['Rental Property Calculator', '/tools/rental-property'], ['Fix and Flip Calculator', '/tools/fix-and-flip'], ['Private Lender Form', '/tools/private-lender-form']]} />
        <PropertyNextStep kind="investor" />
      </div>

      {v && (
        <ToolDocument title="Deal Worksheet" subtitle={address.trim() || undefined} brand={brand} headerNote="Free tool"
          footer={<><strong className="text-brand-ink">Made with the ListWorx Toolbox.</strong> An estimate from the numbers entered here. Not tax, legal, lending or investment advice. <span className="font-bold text-brand-orange">listworx.co/toolbox</span></>}>
          <div className="mb-3 rounded-lg bg-brand-navy px-4 py-3">
            <div className="text-xl font-extrabold text-brand-orange">{v.title}</div>
            <div className="text-[11px] text-white/80">{v.line}</div>
          </div>
          <div className="mb-4 grid grid-cols-3 gap-1.5">
            {keys.map(([k, val, note]) => (
              <div key={k} className="rounded-md border border-brand-line px-2 py-1.5"><div className="text-[8px] font-extrabold uppercase tracking-[0.08em] text-brand-orange">{k}</div><div className="text-[13px] font-extrabold tabular-nums text-brand-ink">{val}</div><div className="text-[9px] text-[#6B7686]">{note}</div></div>
            ))}
          </div>
          <DocSection title="Every way to buy it">
            <table className="w-full border-collapse text-[10.5px]">
              <thead><tr className="border-b-2 border-brand-navy text-left text-[9px] font-extrabold uppercase tracking-[0.1em] text-[#6B7686]"><th className="py-1">Way</th><th>You make</th><th>ROI</th><th>Your cash in</th><th className="text-right">Goals</th></tr></thead>
              <tbody>{ordered.filter((w) => w.ready).map((w) => <tr key={w.id} className="border-b border-brand-line text-brand-ink"><td className="py-[3px] font-semibold">{w.name}</td><td className="tabular-nums">{earns(w)}</td><td className="tabular-nums">{roiText(w)}</td><td className="tabular-nums">{usd(w.cashIn)}</td><td className="text-right font-bold">{w.pass ? 'Meets' : 'Misses'}</td></tr>)}</tbody>
            </table>
          </DocSection>
          {v.confirm.length > 0 && <DocSection title="Check before you make an offer"><ul className="list-disc pl-4 text-[10.5px] text-brand-ink">{v.confirm.map((c) => <li key={c}>{c}</li>)}</ul></DocSection>}
          <DocSection title="Numbers used" splits>
            <div className="grid grid-cols-3 gap-x-5">
              {[0, 1, 2].map((col) => {
                const used = FIELDS.filter(([k]) => num(f[k]) > 0);
                const size = Math.ceil(used.length / 3);
                return <DocRows key={col} dense rows={used.slice(col * size, (col + 1) * size).map(([k, l, u]) => [l, u === '$' ? usd(num(f[k])) : u === '%' ? `${num(f[k])}%` : String(num(f[k]))])} />;
              })}
            </div>
          </DocSection>
        </ToolDocument>
      )}
    </ToolPage>
  );
}
