import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { suppress } from '@/lib/server/outreach';

export const dynamic = 'force-dynamic';

const page = (title: string, inner: string) =>
  new NextResponse(
    `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title></head>
<body style="margin:0;background:#F3F5F8;font-family:Arial,Helvetica,sans-serif;color:#1B2430;">
<div style="max-width:520px;margin:48px auto;background:#fff;border-radius:14px;border:1px solid #E1E6ED;overflow:hidden;">
<div style="background:#0A2237;padding:20px 28px;color:#fff;font-weight:800;font-size:20px;">ListWorx</div>
<div style="height:4px;background:#F06000;"></div>
<div style="padding:28px;">${inner}</div></div></body></html>`,
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } },
  );

const valid = (t: string | null) => !!t && /^[0-9a-f-]{36}$/i.test(t);

async function emailFor(token: string) {
  const { data } = await createSupabaseAdminClient().from('outreach_messages').select('to_email').eq('unsubscribe_token', token).maybeSingle();
  return (data?.to_email as string) || null;
}

/** GET: a confirm page. Link scanners open links, so the unsubscribe itself happens on POST. */
export async function GET(request: NextRequest) {
  const t = request.nextUrl.searchParams.get('t');
  if (!valid(t) || !(await emailFor(t!))) return page('Link not found', '<h1 style="font-size:22px;margin:0 0 12px;">That link didn\'t work</h1><p>Reply to the email with "unsubscribe" and we\'ll take you off the list.</p>');
  return page(
    'Unsubscribe',
    `<h1 style="font-size:22px;margin:0 0 12px;">Stop ListWorx emails?</h1><p style="line-height:1.6;">Press the button and you won't get any more outreach emails from ListWorx.</p>
<form method="POST" action="/api/outreach/unsubscribe?t=${t}"><button type="submit" style="margin-top:12px;background:#F06000;color:#fff;border:0;border-radius:8px;padding:12px 20px;font-size:16px;font-weight:700;cursor:pointer;">Unsubscribe</button></form>`,
  );
}

/** POST: one-click unsubscribe (from the mail app's button or the confirm page). */
export async function POST(request: NextRequest) {
  const t = request.nextUrl.searchParams.get('t');
  const email = valid(t) ? await emailFor(t!) : null;
  if (!email) return page('Link not found', '<h1 style="font-size:22px;margin:0 0 12px;">That link didn\'t work</h1><p>Reply to the email with "unsubscribe" and we\'ll take you off the list.</p>');
  await suppress(createSupabaseAdminClient(), email);
  return page('Unsubscribed', '<h1 style="font-size:22px;margin:0 0 12px;">You\'re unsubscribed</h1><p style="line-height:1.6;">You won\'t get any more outreach emails from ListWorx. Sorry to bother you.</p>');
}
