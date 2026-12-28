'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/**
 * The branded PDF layout for every Toolbox tool. Shown only when printing:
 * the visitor presses "Download PDF", the browser's own print dialog opens,
 * and "Save as PDF" makes the file. No PDF software on the server.
 *
 * Free tools carry ListWorx branding (plus the company name the visitor types).
 * Business Pro members' PDFs carry their own logo and company name with a small
 * "ListWorx member" mark; Growth PDFs show the company name only (owner decision, Nov 28 2026).
 */
/** `member`: true only when the viewer's plan includes their logo on PDFs (Business Pro). */
export type DocBrand = { companyName?: string; logoUrl?: string | null; member?: boolean };

export const PRINT_ROOT_ID = 'lw-print-doc';

/** Print only the document: hides the page around it and sets a letter page. */
export function PrintStyles() {
  return (
    <style
      dangerouslySetInnerHTML={{
        __html: `
      @media print {
        @page { size: letter; margin: 0.45in; }
        html, body { background: #fff !important; min-height: 0 !important; height: auto !important; }
        body > *:not(#${PRINT_ROOT_ID}) { display: none !important; }
        #${PRINT_ROOT_ID} { display: block !important; }
        #${PRINT_ROOT_ID} * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      }
    `,
      }}
    />
  );
}

/** `splits` lets a long section run onto the next page instead of jumping there whole. */
export function DocSection({ title, children, splits }: { title: string; children: ReactNode; splits?: boolean }) {
  return (
    <section className={`mb-5 ${splits ? '' : 'break-inside-avoid'}`}>
      <h2 className="mb-2 border-b-2 border-brand-orange pb-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-brand-orange">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Label / value rows. The last row can be shown as the total. */
export function DocRows({ rows, totalLast, compact, dense }: { rows: Array<[string, string]>; totalLast?: boolean; compact?: boolean; dense?: boolean }) {
  const py = dense ? 'py-[2px]' : compact ? 'py-1.5' : 'py-2';
  return (
    <table className={`w-full border-collapse ${dense ? 'text-[11px]' : 'text-[13px]'}`}>
      <tbody>
        {rows.map(([k, v], i) => {
          const total = totalLast && i === rows.length - 1;
          return (
            <tr key={k} className={`break-inside-avoid ${total ? 'border-t-2 border-brand-navy' : 'border-b border-brand-line'}`}>
              <td className={`${py} pr-4 ${total ? 'font-extrabold text-brand-ink' : 'text-[#3B4656]'}`}>{k}</td>
              <td className={`${py} text-right tabular-nums ${total ? 'text-base font-extrabold text-brand-ink' : 'font-semibold text-brand-ink'}`}>{v}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export default function ToolDocument({
  title,
  subtitle,
  brand,
  freeTool,
  children,
  date = new Date(),
  preview,
  eyebrow = 'ListWorx Toolbox',
  footer,
  banner,
  headerNote,
  companyLead,
  aside,
}: {
  /** Shown to the right of the title, for example who a quote is prepared for. */
  aside?: ReactNode;
  /** Replaces "Contractor Toolbox" on the right of the header. */
  headerNote?: ReactNode;
  /** Customer-facing documents: with no logo, the company name leads the header instead of the ListWorx wordmark. */
  companyLead?: boolean;
  title: string;
  /** Small orange label above the title. */
  eyebrow?: string;
  /** Replaces the footer text (the IronClad Standards shield stays). */
  footer?: ReactNode;
  /** A strip under the header, for example "Internal: do not send to the customer". */
  banner?: ReactNode;
  subtitle?: string;
  brand?: DocBrand;
  /** Free tools print the Toolbox line in the footer. */
  freeTool?: boolean;
  children: ReactNode;
  date?: Date;
  /** Show on screen (for previews); otherwise it appears only when printing. */
  preview?: boolean;
}) {
  const company = brand?.companyName?.trim();
  const logo = brand?.member && brand.logoUrl ? brand.logoUrl : null;
  const dateText = date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

  // Printed copies live directly under <body> so nothing else on the page prints.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!preview && !mounted) return null;

  const doc = (
    <div id={preview ? undefined : PRINT_ROOT_ID} className={`${preview ? 'block' : 'hidden'} bg-white font-sans text-brand-ink`}>
      {/* Header */}
      <div className="flex items-center justify-between gap-6 rounded-t-lg bg-brand-navy px-7 py-4">
        {logo ? (
          <div className="flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logo} alt={company || 'Company logo'} className="h-12 w-auto max-w-[180px] rounded bg-white object-contain p-1" />
            {company && <span className="text-lg font-extrabold text-white">{company}</span>}
          </div>
        ) : companyLead && company ? (
          <span className="text-xl font-extrabold text-white">{company}</span>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/brand/badge-kit/listworx-wordmark-for-dark-backgrounds-560.png" alt="ListWorx" className="h-8 w-auto" />
        )}
        <div className="text-right text-[11px] leading-snug text-white/75">
          {headerNote ? (
            headerNote
          ) : logo || (companyLead && company) ? (
            <>
              <div className="font-bold text-white">ListWorx member</div>
              <div>listworx.co</div>
            </>
          ) : (
            <>
              {company && <div className="text-sm font-bold text-white">{company}</div>}
              <div>Contractor Toolbox</div>
            </>
          )}
        </div>
      </div>
      <div className="h-1 bg-brand-orange" />
      {banner && <div className="bg-[#FFF4EE] px-7 py-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#B4441A]">{banner}</div>}

      {/* Title */}
      <div className="flex items-start justify-between gap-6 px-7 pb-1 pt-5">
        <div>
          <p className="mb-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-brand-orange">{eyebrow}</p>
          <h1 className="text-2xl font-extrabold leading-tight text-brand-ink">{title}</h1>
          <p className="mt-1 text-[12px] text-[#6B7686]">
            {subtitle ? `${subtitle} · ` : ''}
            {dateText}
          </p>
        </div>
        {aside}
      </div>

      <div className="px-7 pt-4">{children}</div>

      {/* Footer */}
      <div className="mx-7 mt-4 flex break-inside-avoid items-center gap-4 border-t border-brand-line pb-4 pt-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/badge-kit/ironclad-standards-240.png" alt="IronClad Standards" className="h-12 w-12" />
        <div className="text-[11px] leading-relaxed text-[#6B7686]">
          {footer ? (
            footer
          ) : freeTool ? (
            <>
              <strong className="text-brand-ink">This is one of ListWorx&apos;s free tools.</strong> Members get the full
              Toolbox: job profitability, estimating, markup and margin and more, with new tools being added.{' '}
              <span className="font-bold text-brand-orange">listworx.co/pricing</span>
            </>
          ) : (
            <>
              <strong className="text-brand-ink">Made with the ListWorx Toolbox.</strong> General business guidance only, not
              tax, legal or accounting advice. <span className="font-bold text-brand-orange">listworx.co</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
  return preview ? doc : createPortal(doc, document.body);
}
