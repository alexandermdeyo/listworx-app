// ListWorx email design for the Supabase email functions.
// Mirrors brandedEmail() in lib/server/notify.ts (navy header, orange rule,
// IronClad Standards strip, navy footer). The same file lives in each email
// function folder; tests/edge-email-brand.test.mjs keeps the copies identical.

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

export const BASE_URL = Deno.env.get('APP_BASE_URL') || Deno.env.get('NEXT_PUBLIC_BASE_URL') || 'https://listworx.co';

export const C = {
  navy: '#0F2342',
  navyDeep: '#0A1830',
  orange: '#F26A21',
  ink: '#152235',
  text: '#3B4656',
  muted: '#6B7686',
  mist: '#F3F5F8',
  line: '#E3E7ED',
  success: '#1A7A35',
  successBg: '#EEF8F1',
  warn: '#B4441A',
  warnBg: '#FFF4EE',
};
export const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

/** Escape a value for HTML. Use on every value that came from a person or the database. */
export function esc(v: unknown): string {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
}

/** Server-only gate: the function is deployed with verify_jwt, and only the service-role key may call it. */
export function isServiceRole(req: Request): boolean {
  try {
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return payload?.role === 'service_role';
  } catch {
    return false;
  }
}

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
}

export async function sendEmail(to: string, subject: string, html: string, text: string) {
  const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
  const FROM_EMAIL = Deno.env.get('RESEND_FROM_EMAIL') || 'noreply@listworx.co';
  if (!RESEND_API_KEY) throw new Error('RESEND_API_KEY not configured');
  const from = FROM_EMAIL.includes('@') ? `ListWorx <${FROM_EMAIL}>` : FROM_EMAIL;
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: [to], subject, html, text }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(`Resend API error: ${JSON.stringify(data)}`);
  return { success: true, messageId: data.id };
}

/** A paragraph. `html` is trusted; escape values before passing them in. */
export function p(html: string, color = C.text): string {
  return `<p style="margin:0 0 14px;font-family:${FONT};font-size:15px;line-height:1.7;color:${color};">${html}</p>`;
}

export function small(html: string): string {
  return `<p style="margin:14px 0 0;font-family:${FONT};font-size:13px;line-height:1.6;color:${C.muted};">${html}</p>`;
}

export function strong(v: unknown): string {
  return `<strong style="color:${C.ink};">${esc(v)}</strong>`;
}

export function link(label: string, href: string): string {
  return `<a href="${esc(href)}" style="color:${C.orange};font-weight:700;text-decoration:none;">${esc(label)}</a>`;
}

/** Bulletproof orange (or outline) button. */
export function button(label: string, href: string, variant: 'primary' | 'outline' = 'primary'): string {
  const primary = variant === 'primary';
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="display:inline-table;margin:6px 8px 6px 0;"><tr><td style="border-radius:8px;background:${primary ? C.orange : '#FFFFFF'};${primary ? '' : `border:2px solid ${C.navy};`}">
<a href="${esc(href)}" style="display:inline-block;padding:${primary ? '14px 28px' : '12px 26px'};font-family:${FONT};font-size:16px;font-weight:700;line-height:1.2;color:${primary ? '#FFFFFF' : C.navy};text-decoration:none;border-radius:8px;">${esc(label)}</a>
</td></tr></table>`;
}

/** Card with an optional orange eyebrow and title. `inner` is trusted HTML. */
export function card(opts: { eyebrow?: string; title?: string; inner: string; tone?: 'mist' | 'white' | 'navy' | 'success' | 'warn' }): string {
  const tone = opts.tone || 'mist';
  const bg = { mist: C.mist, white: '#FFFFFF', navy: C.navy, success: C.successBg, warn: C.warnBg }[tone];
  const border = tone === 'white' ? `border:1px solid ${C.line};` : tone === 'success' ? `border-left:4px solid ${C.success};` : tone === 'warn' ? `border-left:4px solid ${C.warn};` : '';
  const onDark = tone === 'navy';
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0;border-collapse:separate;"><tr><td style="background:${bg};${border}border-radius:12px;padding:20px 22px;font-family:${FONT};">
${opts.eyebrow ? `<p style="margin:0 0 6px;font-size:11px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:${C.orange};">${esc(opts.eyebrow)}</p>` : ''}
${opts.title ? `<p style="margin:0 0 10px;font-size:18px;font-weight:800;line-height:1.3;color:${onDark ? '#FFFFFF' : C.ink};">${esc(opts.title)}</p>` : ''}
<div style="font-size:15px;line-height:1.65;color:${onDark ? '#D7DEE8' : C.text};">${opts.inner}</div>
</td></tr></table>`;
}

/** Orange-check list. Items are trusted HTML; escape values first. */
export function checklist(items: string[]): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${items
    .map((i) => `<tr><td width="28" valign="top" style="padding:5px 0;font-family:${FONT};font-size:16px;font-weight:800;color:${C.orange};">&#10003;</td><td style="padding:5px 0;font-family:${FONT};font-size:15px;line-height:1.55;color:${C.text};">${i}</td></tr>`)
    .join('')}</table>`;
}

/** Two-column details table. Values are trusted HTML; empty rows are dropped. */
export function details(rows: Array<[string, string | undefined | null]>): string {
  const kept = rows.filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${C.line};border-radius:10px;border-collapse:separate;margin:10px 0 6px;">${kept
    .map(([k, v], i) => {
      const rule = i < kept.length - 1 ? `border-bottom:1px solid ${C.line};` : '';
      return `<tr><td style="padding:11px 14px;background:${C.mist};width:36%;vertical-align:top;font-family:${FONT};font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:${C.muted};${rule}">${esc(k)}</td><td style="padding:11px 14px;font-family:${FONT};font-size:14px;line-height:1.5;color:${C.ink};${rule}">${v}</td></tr>`;
    })
    .join('')}</table>`;
}

export function sectionTitle(text: string): string {
  return `<p style="margin:24px 0 8px;font-family:${FONT};font-size:12px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:${C.orange};">${esc(text)}</p>`;
}

/**
 * Full email: navy header with the ListWorx wordmark, orange rule, content,
 * buttons, IronClad Standards strip, quick links and a navy footer.
 */
export function shell(opts: {
  kicker?: string;
  title: string;
  body: string;
  buttons?: string;
  preheader?: string;
  ironclad?: boolean;
  links?: Array<[string, string]>;
}): string {
  const showIronclad = opts.ironclad !== false;
  const links = (opts.links || [])
    .map(([label, href]) => `<a href="${esc(href)}" style="color:#FFFFFF;font-weight:700;text-decoration:none;">${esc(label)}</a>`)
    .join(' &nbsp;&middot;&nbsp; ');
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
${opts.buttons ? `<div style="margin:26px 0 8px;">${opts.buttons}</div>` : ''}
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
${links ? `${links}<br>` : ''}<a href="${BASE_URL}" style="color:#FFFFFF;font-weight:700;text-decoration:none;">listworx.co</a> &nbsp;&middot;&nbsp; <a href="tel:6153624996" style="color:#A9B4C4;text-decoration:none;">615-362-4996</a> &nbsp;&middot;&nbsp; <a href="mailto:adeyo@listworx.co" style="color:#A9B4C4;text-decoration:none;">adeyo@listworx.co</a><br>
<strong style="color:#D7DEE8;">ListWorx LLC</strong> &middot; Gallatin, Tennessee
</td></tr>
</table></td></tr></table></body></html>`;
}
