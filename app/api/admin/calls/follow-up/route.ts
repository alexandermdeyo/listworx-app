import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { requireAdminRequest } from '@/lib/server/require-admin';
import { brandedEmail, esc } from '@/lib/server/notify';
import { sendEmail } from '@/lib/send-email';
import { OWNER_EMAIL } from '@/lib/server/call-tracker';

export const dynamic = 'force-dynamic';

const SIGN_OFF = 'Alex Deyo\nFounder and Owner, ListWorx';

function render(subject: string, body: string) {
  const paragraphs = body.trim().split(/\n{2,}/).map((p) => `<p style="margin:0 0 14px;">${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
  const html = brandedEmail({
    kicker: 'ListWorx',
    title: subject,
    preheader: body.trim().slice(0, 120),
    body: paragraphs + `<p style="margin:26px 0 0;">Alex Deyo<br><span style="color:#5A6575;">Founder and Owner, ListWorx</span></p>`,
  });
  return { html, text: `${body.trim()}\n\n${SIGN_OFF}` };
}

/**
 * POST { item_id, to, subject, body, send }
 * send false -> returns the exact email that would go out (preview). send true -> sends it and logs it on the contractor's record.
 * Nothing is ever sent without send: true, which only the admin's own tap provides.
 */
export async function POST(request: NextRequest) {
  if (!(await requireAdminRequest(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const b = await request.json().catch(() => ({}));
  const to = String(b.to || '').trim();
  const subject = String(b.subject || '').trim();
  const body = String(b.body || '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
  if (!subject || !body.trim()) return NextResponse.json({ error: 'Add a subject and a message.' }, { status: 400 });
  const { html, text } = render(subject, body);
  if (!b.send) return NextResponse.json({ html, text, to, subject });

  const db = createSupabaseAdminClient();
  const { data: item } = b.item_id ? await db.from('call_list_items').select('id, contact_id').eq('id', b.item_id).maybeSingle() : { data: null };
  try {
    const res: any = await sendEmail({ to, subject, html, text, replyTo: OWNER_EMAIL });
    const now = new Date().toISOString();
    await db.from('contact_emails').insert({ contact_id: item?.contact_id || null, item_id: item?.id || null, to_email: to, subject, body_text: text, resend_id: res?.id || null, sent_at: now });
    if (item?.contact_id) await db.from('contractor_contacts').update({ last_touch_at: now }).eq('id', item.contact_id);
    return NextResponse.json({ sent: true });
  } catch (err: any) {
    return NextResponse.json({ error: `Not sent: ${err?.message || err}` }, { status: 502 });
  }
}
