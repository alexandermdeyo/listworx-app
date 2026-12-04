'use client';

import SavedCalcs from '@/components/toolbox/SavedCalcs';
import { useEffect, useMemo, useState } from 'react';
import { ClipboardList, FileText, Info, Plus, Printer, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Navigation from '@/components/Navigation';
import { PageShell } from '@/components/design-system';
import Brushstroke from '@/components/brand/Brushstroke';
import ToolDocument, { DocRows, DocSection, PrintStyles, type DocBrand } from '@/components/toolbox/ToolDocument';
import { estimate, money, pct, type EstimateCategory, type EstimateResult } from '@/lib/toolbox/calculators';

/* ---------- form ---------- */

export type EstimateLineForm = { description: string; category: EstimateCategory; quantity: string; unit: string; unitCost: string };

export type EstimateForm = {
  companyName: string;
  contactName: string;
  phone: string;
  email: string;
  license: string;
  customerName: string;
  customerAddress: string;
  customerContact: string;
  quoteNumber: string;
  jobTitle: string;
  scope: string;
  lines: EstimateLineForm[];
  contingencyPct: string;
  markupPct: string;
  materialsTaxPct: string;
  itemized: boolean;
  validDays: string;
  paymentTerms: string;
  notes: string;
};

export type ContractorProfile = {
  companyName?: string | null;
  ownerName?: string | null;
  phone?: string | null;
  email?: string | null;
  licenseNumber?: string | null;
  logoUrl?: string | null;
};

const CATEGORIES: Array<{ id: EstimateCategory; label: string }> = [
  { id: 'materials', label: 'Materials' },
  { id: 'labor', label: 'Labor' },
  { id: 'subcontractor', label: 'Subcontractor' },
  { id: 'permits', label: 'Permits' },
  { id: 'disposal', label: 'Disposal' },
  { id: 'equipment', label: 'Equipment' },
  { id: 'other', label: 'Other' },
];
const categoryLabel = (c: EstimateCategory) => CATEGORIES.find((x) => x.id === c)?.label || c;

const emptyLine = (): EstimateLineForm => ({ description: '', category: 'materials', quantity: '', unit: '', unitCost: '' });

export function emptyEstimateForm(p?: ContractorProfile): EstimateForm {
  return {
    companyName: p?.companyName || '',
    contactName: p?.ownerName || '',
    phone: p?.phone || '',
    email: p?.email || '',
    license: p?.licenseNumber || '',
    customerName: '',
    customerAddress: '',
    customerContact: '',
    quoteNumber: '',
    jobTitle: '',
    scope: '',
    lines: [emptyLine(), emptyLine(), emptyLine()],
    contingencyPct: '',
    markupPct: '',
    materialsTaxPct: '',
    itemized: true,
    validDays: '',
    paymentTerms: '',
    notes: '',
  };
}

const n = (v: string) => (v.trim() === '' ? 0 : Number(v.replace(/[$,%\s]/g, '')));
const usedLines = (f: EstimateForm) => f.lines.filter((l) => l.description.trim() || l.quantity.trim() || l.unitCost.trim());

export function calcEstimate(f: EstimateForm) {
  return estimate({
    lines: usedLines(f).map((l) => ({ description: l.description, category: l.category, quantity: n(l.quantity), unitCost: n(l.unitCost) })),
    contingencyPct: n(f.contingencyPct),
    markupPct: n(f.markupPct),
    materialsTaxPct: n(f.materialsTaxPct),
  });
}

const fmtDate = (d: Date) => d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
const qtyText = (l: EstimateLineForm) => `${n(l.quantity).toLocaleString('en-US')}${l.unit.trim() ? ` ${l.unit.trim()}` : ''}`;

/* ---------- client quote ---------- */

export function EstimateQuoteDocument({ form, r, brand, preview, date = new Date() }: { form: EstimateForm; r: EstimateResult; brand: DocBrand; preview?: boolean; date?: Date }) {
  const lines = usedLines(form);
  const days = n(form.validDays);
  const validUntil = days > 0 ? new Date(date.getTime() + days * 864e5) : null;
  const beforeTax = r.price - r.materialsTax;
  return (
    <ToolDocument
      title={form.jobTitle.trim() || 'Estimate'}
      eyebrow="Estimate"
      companyLead
      headerNote={
        (form.phone || form.email || form.license) && (
          <>
            {form.phone && <div className="font-bold text-white">{form.phone}</div>}
            {form.email && <div>{form.email}</div>}
            {form.license && <div>License #{form.license}</div>}
          </>
        )
      }
      aside={
        form.customerName.trim() || form.customerAddress.trim() ? (
          <div className="w-64 shrink-0 rounded-lg bg-brand-mist px-4 py-3 text-[12px] leading-snug">
            <div className="mb-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#6B7686]">Prepared for</div>
            <div className="font-bold text-brand-ink">{form.customerName}</div>
            {form.customerAddress && <div className="whitespace-pre-line text-[#3B4656]">{form.customerAddress}</div>}
            {form.customerContact && <div className="text-[#3B4656]">{form.customerContact}</div>}
          </div>
        ) : undefined
      }
      subtitle={form.quoteNumber.trim() ? `Estimate #${form.quoteNumber.trim()}` : undefined}
      brand={brand}
      date={date}
      preview={preview}
      footer={
        <>
          <strong className="text-brand-ink">{form.companyName.trim() || 'Your contractor'}</strong> is a member of the ListWorx
          contractor network and has agreed to follow the IronClad Standards.
        </>
      }
    >
      {form.scope.trim() && (
        <DocSection title="Scope of work">
          <p className="whitespace-pre-line text-[13px] leading-relaxed text-[#3B4656]">{form.scope}</p>
        </DocSection>
      )}

      <DocSection title="Price">
        <table className="w-full border-collapse text-[13px]">
          {form.itemized && (
            <thead>
              <tr className="border-b-2 border-brand-navy text-left text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#6B7686]">
                <th className="py-2 pr-4">Description</th>
                <th className="py-2 pr-4 text-right">Qty</th>
                <th className="py-2 text-right">Amount</th>
              </tr>
            </thead>
          )}
          <tbody>
            {form.itemized ? (
              lines.map((l, i) => (
                <tr key={i} className="border-b border-brand-line">
                  <td className="py-1.5 pr-4 text-brand-ink">{l.description || categoryLabel(l.category)}</td>
                  <td className="py-1.5 pr-4 text-right tabular-nums text-[#3B4656]">{qtyText(l)}</td>
                  <td className="py-1.5 text-right font-semibold tabular-nums text-brand-ink">{money(r.linePrices[i])}</td>
                </tr>
              ))
            ) : (
              <tr className="border-b border-brand-line">
                <td className="py-2 pr-4 text-brand-ink">All work described in the scope above</td>
                <td className="py-2 text-right font-semibold tabular-nums text-brand-ink">{money(beforeTax)}</td>
              </tr>
            )}
          </tbody>
        </table>
        <div className="mt-3 grid grid-cols-[1fr_16rem] items-start gap-8">
          <div className="text-[12px] leading-relaxed text-[#3B4656]">
            {validUntil && (
              <p className="mb-1">
                <strong className="text-brand-ink">Price good for {days} days</strong>, until {fmtDate(validUntil)}.
              </p>
            )}
            {form.paymentTerms.trim() && (
              <p className="mb-1 whitespace-pre-line">
                <strong className="text-brand-ink">Payment: </strong>
                {form.paymentTerms}
              </p>
            )}
            {form.notes.trim() && <p className="whitespace-pre-line">{form.notes}</p>}
          </div>
          <DocRows
            totalLast
            rows={[
              ...(r.materialsTax > 0 ? ([['Subtotal', money(beforeTax)], ['Sales tax on materials', money(r.materialsTax)]] as Array<[string, string]>) : []),
              ['Total', money(r.price)],
            ]}
          />
        </div>
      </DocSection>

      <DocSection title="Acceptance">
        <p className="mb-7 text-[12px] text-[#3B4656]">To accept this estimate, sign and date below.</p>
        <div className="grid grid-cols-2 gap-8 text-[11px] text-[#6B7686]">
          {['Customer signature', 'Date', `${[form.contactName.trim(), form.companyName.trim()].filter(Boolean).join(', ') || 'Contractor'} signature`, 'Date'].map((label, i) => (
            <div key={i} className="border-t border-brand-ink pt-1">
              {label}
            </div>
          ))}
        </div>
      </DocSection>
    </ToolDocument>
  );
}

/* ---------- internal job sheet ---------- */

export function EstimateJobSheetDocument({ form, r, brand, preview, date = new Date() }: { form: EstimateForm; r: EstimateResult; brand: DocBrand; preview?: boolean; date?: Date }) {
  const lines = usedLines(form);
  const cost = r.costWithContingency;
  return (
    <ToolDocument
      title={`Job sheet: ${form.jobTitle.trim() || 'Estimate'}`}
      eyebrow="Internal job sheet"
      subtitle={[form.customerName, form.quoteNumber.trim() ? `Estimate #${form.quoteNumber.trim()}` : ''].filter(Boolean).join(' · ') || undefined}
      brand={brand}
      date={date}
      preview={preview}
      banner="Internal: your costs and profit. Do not send to the customer."
    >
      <div className="mb-5 grid grid-cols-4 gap-3">
        {[
          ['Customer price', money(r.price), true],
          ['Your cost', money(cost), false],
          ['Profit', money(r.markup), false],
          ['Margin', pct(r.marginPct), false],
        ].map(([k, v, hot]) => (
          <div key={k as string} className={`rounded-lg p-3 ${hot ? 'bg-brand-navy' : 'bg-brand-mist'}`}>
            <div className={`text-[10px] font-bold uppercase tracking-[0.12em] ${hot ? 'text-white/70' : 'text-[#6B7686]'}`}>{k}</div>
            <div className={`mt-1 text-lg font-extrabold tabular-nums ${hot ? 'text-brand-orange' : 'text-brand-ink'}`}>{v}</div>
          </div>
        ))}
      </div>

      <DocSection title="Line items">
        <table className="w-full border-collapse text-[12px]">
          <thead>
            <tr className="border-b-2 border-brand-navy text-left text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#6B7686]">
              <th className="py-2 pr-3">Description</th>
              <th className="py-2 pr-3">Type</th>
              <th className="py-2 pr-3 text-right">Qty x unit cost</th>
              <th className="py-2 pr-3 text-right">Cost</th>
              <th className="py-2 text-right">Customer price</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l, i) => (
              <tr key={i} className="border-b border-brand-line">
                <td className="py-2 pr-3 text-brand-ink">{l.description || '-'}</td>
                <td className="py-2 pr-3 text-[#3B4656]">{categoryLabel(l.category)}</td>
                <td className="py-2 pr-3 text-right tabular-nums text-[#3B4656]">
                  {qtyText(l)} x {money(n(l.unitCost))}
                </td>
                <td className="py-2 pr-3 text-right tabular-nums text-brand-ink">{money(r.lineTotals[i])}</td>
                <td className="py-2 text-right font-semibold tabular-nums text-brand-ink">{money(r.linePrices[i])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </DocSection>

      <div className="grid grid-cols-2 gap-6">
        <DocSection title="Cost by type">
          <DocRows rows={CATEGORIES.filter((c) => r.costByCategory[c.id]).map((c) => [c.label, money(r.costByCategory[c.id] || 0)] as [string, string])} />
        </DocSection>
        <DocSection title="From cost to price">
          <DocRows
            totalLast
            rows={[
              ['Cost of line items', money(r.costSubtotal)],
              [`Contingency (${n(form.contingencyPct)}%)`, money(r.contingency)],
              [`Markup (${n(form.markupPct)}%)`, money(r.markup)],
              ...(r.materialsTax > 0 ? ([[`Sales tax on materials (${n(form.materialsTaxPct)}%)`, money(r.materialsTax)]] as Array<[string, string]>) : []),
              ['Customer price', money(r.price)],
            ]}
          />
        </DocSection>
      </div>
      <p className="text-[11px] leading-relaxed text-[#6B7686]">
        Markup is added to cost plus contingency. Margin is profit as a share of the price before tax. Every figure comes from the
        numbers entered on this worksheet.
      </p>
    </ToolDocument>
  );
}

/* ---------- the tool ---------- */

const inputClass =
  'h-11 w-full rounded-lg border !border-mailer-border !bg-mailer-black/60 px-3 text-base !text-white placeholder:text-white/40 focus:!border-lw-rust focus:outline-none focus:ring-2 focus:ring-lw-rust/40';
const areaClass = inputClass.replace('h-11', 'min-h-[96px] py-2');

function Field({ label, children, hint, className = '' }: { label: string; children: React.ReactNode; hint?: string; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-sm font-semibold text-white">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs leading-relaxed text-white/50">{hint}</span>}
    </label>
  );
}

function Card({ step, title, children }: { step: number; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-mailer-border bg-mailer-card/60 p-6 md:p-8">
      <h2 className="mb-5 flex items-center gap-3 text-lg font-bold text-white">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-lw-rust text-sm font-bold text-white">{step}</span>
        {title}
      </h2>
      {children}
    </div>
  );
}

export default function EstimatingTool({ profile, member, initial }: { profile?: ContractorProfile; member: boolean; initial?: EstimateForm }) {
  const [form, setForm] = useState<EstimateForm>(() => initial || emptyEstimateForm(profile));
  const [printing, setPrinting] = useState<'quote' | 'sheet' | null>(null);
  const result = useMemo(() => calcEstimate(form), [form]);
  const r = result.ok ? result.value : null;
  const brand: DocBrand = { companyName: form.companyName, logoUrl: profile?.logoUrl, member };

  const set = <K extends keyof EstimateForm>(k: K, v: EstimateForm[K]) => setForm((f) => ({ ...f, [k]: v }));
  const setLine = (i: number, patch: Partial<EstimateLineForm>) =>
    setForm((f) => ({ ...f, lines: f.lines.map((l, j) => (j === i ? { ...l, ...patch } : l)) }));

  useEffect(() => {
    if (!printing) return;
    const t = setTimeout(() => window.print(), 60);
    return () => clearTimeout(t);
  }, [printing]);
  const print = (kind: 'quote' | 'sheet') => {
    if (printing === kind) window.print();
    else setPrinting(kind);
  };

  return (
    <PageShell surface="marketing" className="!bg-mailer-black !text-white">
      <PrintStyles />
      <Navigation variant="light" />

      <section className="relative overflow-hidden bg-mailer-black pb-8 pt-12 md:pt-16">
        <Brushstroke variant="corner" className="pointer-events-none absolute left-0 top-0 z-0 w-[110px] md:w-[180px]" />
        <div className="container relative z-10 mx-auto max-w-6xl px-4">
          <p className="lw-label !text-white mb-3 pl-[72px] md:pl-0">Members · ListWorx Toolbox</p>
          <h1 className="text-4xl font-bold tracking-tight text-white md:text-5xl">
            Project Estimating <span className="text-lw-rust">Worksheet</span>
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-white/75">
            Build the estimate line by line with your real costs and markup. Print a clean quote for your customer and a job sheet
            for yourself that shows what you&apos;ll actually make.
          </p>
        </div>
      </section>

      <section className="bg-mailer-black pb-16">
      <div className="container mx-auto mb-6 max-w-6xl px-4">
        <SavedCalcs tool="project-estimating" value={form} onLoad={(d) => setForm((prev) => ({ ...prev, ...d }))} defaultName={''} />
      </div>
        <div className="container mx-auto grid max-w-6xl gap-6 px-4 lg:grid-cols-[1.6fr_1fr]">
          <div className="grid gap-6">
            <Card step={1} title="Your business">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Company name">
                  <input className={inputClass} value={form.companyName} onChange={(e) => set('companyName', e.target.value)} />
                </Field>
                <Field label="Your name">
                  <input className={inputClass} value={form.contactName} onChange={(e) => set('contactName', e.target.value)} />
                </Field>
                <Field label="Phone">
                  <input className={inputClass} value={form.phone} onChange={(e) => set('phone', e.target.value)} />
                </Field>
                <Field label="Email">
                  <input className={inputClass} value={form.email} onChange={(e) => set('email', e.target.value)} />
                </Field>
                <Field label="License number (optional)" hint="Shown on the quote only if you fill it in.">
                  <input className={inputClass} value={form.license} onChange={(e) => set('license', e.target.value)} />
                </Field>
              </div>
            </Card>

            <Card step={2} title="Customer and job">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Customer name">
                  <input className={inputClass} value={form.customerName} onChange={(e) => set('customerName', e.target.value)} />
                </Field>
                <Field label="Customer phone or email">
                  <input className={inputClass} value={form.customerContact} onChange={(e) => set('customerContact', e.target.value)} />
                </Field>
                <Field label="Job address" className="sm:col-span-2">
                  <input className={inputClass} value={form.customerAddress} onChange={(e) => set('customerAddress', e.target.value)} />
                </Field>
                <Field label="Job title" hint="The heading on the quote, like Interior repaint, first floor.">
                  <input className={inputClass} value={form.jobTitle} onChange={(e) => set('jobTitle', e.target.value)} />
                </Field>
                <Field label="Estimate number (optional)">
                  <input className={inputClass} value={form.quoteNumber} onChange={(e) => set('quoteNumber', e.target.value)} />
                </Field>
                <Field label="Scope of work" hint="What you will do, in plain words. This prints on the customer's quote." className="sm:col-span-2">
                  <textarea className={areaClass} value={form.scope} onChange={(e) => set('scope', e.target.value)} />
                </Field>
              </div>
            </Card>

            <Card step={3} title="Line items at your cost">
              <p className="-mt-2 mb-5 text-sm text-white/60">Enter what each item costs you. Your markup is added in step 4.</p>
              <div className="grid gap-4">
                {form.lines.map((l, i) => (
                  <div key={i} className="grid grid-cols-3 items-end gap-3 rounded-xl border border-mailer-border bg-mailer-black/40 p-4 sm:grid-cols-[9rem_1fr_1fr_1fr_2.75rem]">
                    <Field label="Description" className="col-span-full">
                      <input className={inputClass} value={l.description} onChange={(e) => setLine(i, { description: e.target.value })} />
                    </Field>
                    <Field label="Type" className="order-1 col-span-2 sm:col-span-1">
                      <select className={inputClass} value={l.category} onChange={(e) => setLine(i, { category: e.target.value as EstimateCategory })}>
                        {CATEGORIES.map((c) => (
                          <option key={c.id} value={c.id} className="bg-mailer-black">
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Qty" className="order-3">
                      <input inputMode="decimal" className={inputClass} value={l.quantity} onChange={(e) => setLine(i, { quantity: e.target.value })} />
                    </Field>
                    <Field label="Unit" className="order-4">
                      <input className={inputClass} placeholder="ea" value={l.unit} onChange={(e) => setLine(i, { unit: e.target.value })} />
                    </Field>
                    <Field label="Unit cost" className="order-5">
                      <input inputMode="decimal" className={inputClass} value={l.unitCost} onChange={(e) => setLine(i, { unitCost: e.target.value })} />
                    </Field>
                    <button
                      type="button"
                      aria-label={`Remove line ${i + 1}`}
                      onClick={() => setForm((f) => ({ ...f, lines: f.lines.length > 1 ? f.lines.filter((_, j) => j !== i) : [emptyLine()] }))}
                      className="order-2 flex h-11 w-11 items-center justify-center justify-self-end rounded-lg border border-mailer-border text-white/60 hover:border-lw-rust hover:text-lw-rust sm:order-6"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
              <Button
                variant="outline"
                onClick={() => setForm((f) => ({ ...f, lines: [...f.lines, emptyLine()] }))}
                className="mt-4 rounded-lg border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white"
              >
                <Plus className="mr-2 h-4 w-4" /> Add a line
              </Button>
            </Card>

            <Card step={4} title="Markup and quote terms">
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Contingency %" hint="Cushion for surprises, added to your cost.">
                  <input inputMode="decimal" className={inputClass} value={form.contingencyPct} onChange={(e) => set('contingencyPct', e.target.value)} />
                </Field>
                <Field label="Markup %" hint="Added on top of cost and contingency.">
                  <input inputMode="decimal" className={inputClass} value={form.markupPct} onChange={(e) => set('markupPct', e.target.value)} />
                </Field>
                <Field label="Sales tax on materials %" hint="Leave blank if you don't charge it.">
                  <input inputMode="decimal" className={inputClass} value={form.materialsTaxPct} onChange={(e) => set('materialsTaxPct', e.target.value)} />
                </Field>
                <Field label="Price good for (days)">
                  <input inputMode="numeric" className={inputClass} value={form.validDays} onChange={(e) => set('validDays', e.target.value)} />
                </Field>
                <Field label="Payment terms" className="sm:col-span-2">
                  <textarea className={areaClass} value={form.paymentTerms} onChange={(e) => set('paymentTerms', e.target.value)} />
                </Field>
                <Field label="Notes for the customer (optional)" className="sm:col-span-3">
                  <textarea className={areaClass} value={form.notes} onChange={(e) => set('notes', e.target.value)} />
                </Field>
              </div>
              <div className="mt-5 flex flex-wrap gap-3" role="radiogroup" aria-label="How prices show on the quote">
                {[
                  [true, 'Show each line with its price'],
                  [false, 'Show one total for the job'],
                ].map(([v, label]) => (
                  <button
                    key={String(v)}
                    type="button"
                    role="radio"
                    aria-checked={form.itemized === v}
                    onClick={() => set('itemized', v as boolean)}
                    className={`rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors ${
                      form.itemized === v ? 'border-lw-rust bg-lw-rust/10 text-white' : 'border-mailer-border text-white/70 hover:border-white/40'
                    }`}
                  >
                    {label as string}
                  </button>
                ))}
              </div>
            </Card>
          </div>

          {/* Summary */}
          <div>
            <div className="relative overflow-hidden rounded-2xl border border-mailer-border bg-mailer-ink p-6 md:p-8 lg:sticky lg:top-24">
              <div className="absolute left-0 top-0 h-1 w-full bg-lw-rust" />
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-white/60">Customer price</p>
              {r ? (
                <>
                  <p className="mt-2 text-5xl font-bold tabular-nums text-lw-rust">{money(r.price)}</p>
                  <dl className="mt-6 grid gap-3 border-t border-mailer-border pt-5 text-sm">
                    {[
                      ['Your cost (with contingency)', money(r.costWithContingency)],
                      ['Profit', money(r.markup)],
                      ['Margin', pct(r.marginPct)],
                      ...(r.materialsTax > 0 ? [['Sales tax on materials', money(r.materialsTax)]] : []),
                    ].map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-4">
                        <dt className="text-white/70">{k}</dt>
                        <dd className="font-bold tabular-nums text-white">{v}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="mt-6 grid gap-3">
                    <Button onClick={() => print('quote')} className="rounded-lg bg-lw-rust py-5 text-white hover:bg-lw-rust-hover">
                      <FileText className="mr-2 h-4 w-4" /> Print or save customer quote
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => print('sheet')}
                      className="rounded-lg border-white/30 bg-transparent py-5 text-white hover:bg-white/10 hover:text-white"
                    >
                      <ClipboardList className="mr-2 h-4 w-4" /> Print your job sheet
                    </Button>
                  </div>
                  <p className="mt-4 flex gap-2 text-xs leading-relaxed text-white/50">
                    <Printer className="mt-0.5 h-4 w-4 shrink-0" /> Choose &quot;Save as PDF&quot; in the print window to get a file you can email.
                    Your costs and profit never appear on the customer quote.
                  </p>
                </>
              ) : (
                <p className="mt-3 flex gap-2 text-white/60">
                  <Info className="mt-0.5 h-5 w-5 shrink-0 text-lw-rust" />
                  {result.ok ? '' : result.error}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {r && printing === 'quote' && <EstimateQuoteDocument form={form} r={r} brand={brand} />}
      {r && printing === 'sheet' && <EstimateJobSheetDocument form={form} r={r} brand={brand} />}
    </PageShell>
  );
}
