import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { requireAdminRequest } from '@/lib/server/require-admin';
import { applicationStatus } from '@/lib/server/call-tracker';
import { HANDLING_STATUSES } from '@/lib/call-tracker';

export const dynamic = 'force-dynamic';

/** GET -> the full contact record, his call cards, follow-up emails, and application status. */
export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  if (!(await requireAdminRequest(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const db = createSupabaseAdminClient();
  const { data: contact } = await db.from('contractor_contacts').select('*').eq('id', params.id).maybeSingle();
  if (!contact) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const [calls, emails] = await Promise.all([
    db.from('call_list_items').select('id, outcome, callback_date, note, outcome_at, call_lists(name)').eq('contact_id', params.id),
    db.from('contact_emails').select('id, to_email, subject, body_text, sent_at').eq('contact_id', params.id).order('sent_at', { ascending: false }),
  ]);
  const application = contact.contractor_application_id ? await applicationStatus(db, contact.contractor_application_id) : null;
  return NextResponse.json({ contact, calls: calls.data || [], emails: emails.data || [], application });
}

/** PATCH { handling_status?, handling_notes? } -> how Alex is handling this prospect. The sheet's own fields are never edited here. */
export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  if (!(await requireAdminRequest(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const fields: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (typeof body.handling_status === 'string') {
    if (!HANDLING_STATUSES.some((s) => s.key === body.handling_status)) return NextResponse.json({ error: 'Unknown status' }, { status: 400 });
    fields.handling_status = body.handling_status;
    fields.last_touch_at = new Date().toISOString();
  }
  if (typeof body.handling_notes === 'string') fields.handling_notes = body.handling_notes;
  const { error } = await createSupabaseAdminClient().from('contractor_contacts').update(fields).eq('id', params.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
