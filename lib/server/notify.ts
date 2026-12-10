import { sendEmail } from '@/lib/send-email';

/** Where admin alerts go. Set ADMIN_NOTIFICATION_EMAIL to change (comma-separate for several). */
export const ADMIN_EMAILS = (process.env.ADMIN_NOTIFICATION_EMAIL || process.env.ADMIN_EMAIL || 'adeyo@listworx.co')
  .split(',')
  .map((e) => e.trim())
  .filter(Boolean);

export const BASE_URL = process.env.APP_BASE_URL || process.env.NEXT_PUBLIC_BASE_URL || 'https://listworx.co';

export function esc(v: unknown): string {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
}

const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

/** Brand colors (match tailwind `brand.*`). Email clients need literal hex values. */
export const EMAIL_COLORS = {
  navy: '#0F2342',
  navyDeep: '#0A1830',
  orange: '#F26A21',
  ink: '#152235',
  text: '#3B4656',
  muted: '#6B7686',
  mist: '#F3F5F8',
  line: '#E3E7ED',
} as const;
const C = EMAIL_COLORS;

/** A bulletproof orange (or outline) button that renders in every email client. */
export function emailButton(label: string, href: string, variant: 'primary' | 'outline' = 'primary') {
  const primary = variant === 'primary';
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="display:inline-table;margin:6px 8px 6px 0;"><tr><td style="border-radius:8px;background:${primary ? C.orange : '#FFFFFF'};${primary ? '' : `border:2px solid ${C.navy};`}">
<a href="${esc(href)}" style="display:inline-block;padding:${primary ? '14px 28px' : '12px 26px'};font-family:${FONT};font-size:16px;font-weight:700;line-height:1.2;color:${primary ? '#FFFFFF' : C.navy};text-decoration:none;border-radius:8px;">${esc(label)}</a>
</td></tr></table>`;
}

/** A light card with an optional orange eyebrow and title. `inner` is trusted HTML. */
export function emailCard(opts: { eyebrow?: string; title?: string; inner: string; tone?: 'mist' | 'white' | 'navy' }) {
  const tone = opts.tone || 'mist';
  const bg = tone === 'navy' ? C.navy : tone === 'white' ? '#FFFFFF' : C.mist;
  const titleColor = tone === 'navy' ? '#FFFFFF' : C.ink;
  const border = tone === 'white' ? `border:1px solid ${C.line};` : '';
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0;border-collapse:separate;"><tr><td style="background:${bg};${border}border-radius:12px;padding:20px 22px;font-family:${FONT};">
${opts.eyebrow ? `<p style="margin:0 0 6px;font-size:11px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:${C.orange};">${esc(opts.eyebrow)}</p>` : ''}
${opts.title ? `<p style="margin:0 0 10px;font-size:18px;font-weight:800;line-height:1.3;color:${titleColor};">${esc(opts.title)}</p>` : ''}
<div style="font-size:15px;line-height:1.65;color:${tone === 'navy' ? '#D7DEE8' : C.text};">${opts.inner}</div>
</td></tr></table>`;
}

/** Horizontal percentage bars built from tables (no images, works in Outlook). Highlighted rows show in orange. */
export function emailBars(rows: Array<{ label: string; pct: number; highlight?: boolean }>) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows
    .map((r) => {
      const pct = Math.max(0, Math.min(100, Math.round(r.pct)));
      const fill = r.highlight ? C.orange : C.navy;
      return `<tr><td style="padding:8px 0 2px;font-family:${FONT};font-size:14px;font-weight:700;color:${C.ink};">${esc(r.label)}</td>
<td align="right" style="padding:8px 0 2px;font-family:${FONT};font-size:14px;font-weight:800;color:${r.highlight ? C.orange : C.ink};">${pct}%</td></tr>
<tr><td colspan="2" style="padding:0 0 6px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.line};border-radius:6px;"><tr>
${pct > 0 ? `<td width="${pct}%" style="background:${fill};height:10px;line-height:10px;font-size:0;border-radius:6px;">&nbsp;</td>` : ''}
${pct < 100 ? `<td style="height:10px;line-height:10px;font-size:0;">&nbsp;</td>` : ''}
</tr></table></td></tr>`;
    })
    .join('')}</table>`;
}

/** A checklist with orange check marks. Items are plain text (escaped). */
export function emailChecklist(items: string[]) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${items
    .map(
      (i) =>
        `<tr><td width="28" valign="top" style="padding:5px 0;font-family:${FONT};font-size:16px;font-weight:800;color:${C.orange};">&#10003;</td><td style="padding:5px 0;font-family:${FONT};font-size:15px;line-height:1.55;color:${C.text};">${esc(i)}</td></tr>`,
    )
    .join('')}</table>`;
}

/**
 * ListWorx-branded email shell: navy header with the ListWorx wordmark, orange rule,
 * white content card, buttons, an IronClad Standards strip and a navy footer.
 * `body` is trusted HTML (escape user input first).
 */
export function brandedEmail(opts: {
  kicker?: string;
  title: string;
  body: string;
  ctaLabel?: string;
  ctaHref?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  /** Show the IronClad Standards strip above the footer. Default true. */
  ironclad?: boolean;
  /** Hidden inbox preview text. */
  preheader?: string;
  /** Extra HTML at the bottom of the footer, e.g. postal address and unsubscribe link. */
  footerExtra?: string;
}) {
  const showIronclad = opts.ironclad !== false;
  const buttons =
    (opts.ctaHref ? emailButton(opts.ctaLabel || 'Open', opts.ctaHref) : '') +
    (opts.secondaryCtaHref ? emailButton(opts.secondaryCtaLabel || 'Learn more', opts.secondaryCtaHref, 'outline') : '');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${esc(opts.title)}</title></head>
<body style="margin:0;padding:0;background:${C.mist};-webkit-text-size-adjust:100%;">
${opts.preheader ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${C.mist};">${esc(opts.preheader)}</div>` : ''}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.mist};"><tr><td align="center" style="padding:28px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#FFFFFF;border-radius:14px;overflow:hidden;border:1px solid ${C.line};">
<tr><td align="left" style="background:${C.navy};padding:22px 32px;">
<a href="${BASE_URL}" style="text-decoration:none;"><img src="${BASE_URL}/brand/badge-kit/listworx-wordmark-for-dark-backgrounds-560.png" alt="ListWorx" width="190" style="display:block;border:0;width:190px;max-width:190px;height:auto;"></a>
</td></tr>
<tr><td style="background:${C.orange};height:4px;font-size:4px;line-height:4px;">&nbsp;</td></tr>
<tr><td style="padding:32px 32px 10px;font-family:${FONT};">
${opts.kicker ? `<p style="margin:0 0 10px;font-size:12px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:${C.orange};">${esc(opts.kicker)}</p>` : ''}
<h1 style="margin:0 0 18px;font-family:${FONT};font-size:26px;line-height:1.25;font-weight:800;color:${C.ink};">${esc(opts.title)}</h1>
<div style="font-size:15px;line-height:1.7;color:${C.text};">${opts.body}</div>
${buttons ? `<div style="margin:26px 0 8px;">${buttons}</div>` : ''}
</td></tr>
${
  showIronclad
    ? `<tr><td style="padding:22px 32px 26px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid ${C.line};"><tr>
<td width="76" valign="middle" style="padding-top:20px;"><a href="${BASE_URL}/ironclad"><img src="${BASE_URL}/brand/badge-kit/ironclad-standards-240.png" alt="IronClad Standards" width="64" height="64" style="display:block;border:0;width:64px;height:64px;"></a></td>
<td valign="middle" style="padding:20px 0 0 4px;font-family:${FONT};font-size:13px;line-height:1.55;color:${C.muted};"><strong style="color:${C.ink};">Built on the IronClad Standards.</strong> Every ListWorx contractor is reviewed for licensing, insurance and how they do business. <a href="${BASE_URL}/ironclad" style="color:${C.orange};font-weight:700;text-decoration:none;">See the standards &rarr;</a></td>
</tr></table></td></tr>`
    : ''
}
<tr><td style="background:${C.navyDeep};padding:24px 32px;font-family:${FONT};font-size:12px;line-height:1.7;color:#A9B4C4;">
<a href="${BASE_URL}" style="color:#FFFFFF;font-weight:700;text-decoration:none;">listworx.co</a> &nbsp;&middot;&nbsp; <a href="tel:6153624996" style="color:#A9B4C4;text-decoration:none;">615-362-4996</a> &nbsp;&middot;&nbsp; <a href="mailto:adeyo@listworx.co" style="color:#A9B4C4;text-decoration:none;">adeyo@listworx.co</a><br>
<strong style="color:#D7DEE8;">ListWorx LLC</strong> &middot; Gallatin, Tennessee${opts.footerExtra ? `<br>${opts.footerExtra}` : ''}
</td></tr>
</table></td></tr></table></body></html>`;
}

/** Two-column details table. Values are escaped. */
export function detailRows(rows: Array<[string, unknown]>) {
  const kept = rows.filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${C.line};border-radius:10px;border-collapse:separate;margin:10px 0 6px;">${kept
    .map(
      ([k, v], i) =>
        `<tr><td style="padding:11px 14px;background:${C.mist};width:36%;vertical-align:top;font-family:${FONT};font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:${C.muted};${i < kept.length - 1 ? `border-bottom:1px solid ${C.line};` : ''}">${esc(k)}</td><td style="padding:11px 14px;font-family:${FONT};font-size:14px;line-height:1.5;color:${C.ink};white-space:pre-wrap;${i < kept.length - 1 ? `border-bottom:1px solid ${C.line};` : ''}">${esc(v)}</td></tr>`,
    )
    .join('')}</table>`;
}

/** Sends an alert to the admin inbox. Never throws. */
export async function notifyAdmin(subject: string, html: string, replyTo?: string) {
  try {
    await sendEmail({ to: ADMIN_EMAILS, subject, html, replyTo });
    return true;
  } catch (err) {
    console.error('[notifyAdmin] failed:', subject, err);
    return false;
  }
}

/** Calls the send-contractor-email edge function with the server key. Never throws. */
export async function sendContractorTemplate(payload: Record<string, unknown>) {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/send-contractor-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}` },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const text = await res.text();
      console.error('[sendContractorTemplate] failed:', payload.type, text);
      return { ok: false, error: text };
    }
    return { ok: true };
  } catch (err: any) {
    console.error('[sendContractorTemplate] error:', payload.type, err);
    return { ok: false, error: err?.message || 'send failed' };
  }
}
