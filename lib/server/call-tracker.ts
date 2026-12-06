import type { SupabaseClient } from '@supabase/supabase-js';
import { sendEmail } from '@/lib/send-email';
import { handlingFromOutcome, outcomeEmailText, outcomeLabel, outcomeSubject, type OutcomeKey } from '@/lib/call-tracker';

export const OWNER_EMAIL = 'adeyo@listworx.co';

/** Sends Alex the outcome email for one log row and records whether it went. Never throws. */
export async function notifyOutcome(db: SupabaseClient<any>, logId: string) {
  const { data: log } = await db.from('call_outcome_log').select('*, call_list_items(company, contact_person, phone, town)').eq('id', logId).maybeSingle();
  if (!log) return { status: 'failed', error: 'Log entry not found.' };
  const item: any = (log as any).call_list_items || {};
  try {
    const text = outcomeEmailText({
      company: item.company,
      outcome: log.outcome,
      callbackDate: log.callback_date,
      note: log.note,
      contact: item.contact_person,
      phone: item.phone,
      town: item.town,
      loggedAt: new Date(log.created_at).toLocaleString('en-US', { timeZone: 'America/Chicago' }),
    });
    const html = `<pre style="font-family:Arial,Helvetica,sans-serif;font-size:15px;white-space:pre-wrap;line-height:1.5;margin:0">${text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre>`;
    await sendEmail({ to: OWNER_EMAIL, subject: outcomeSubject(item.company, log.outcome), html, text });
    await db.from('call_outcome_log').update({ notify_status: 'sent', notify_error: null, notified_at: new Date().toISOString() }).eq('id', logId);
    return { status: 'sent' as const };
  } catch (err: any) {
    const error = String(err?.message || err).slice(0, 500);
    await db.from('call_outcome_log').update({ notify_status: 'failed', notify_error: error }).eq('id', logId);
    console.error('[call-tracker] outcome email failed:', error);
    return { status: 'failed' as const, error };
  }
}

/** Finds the contractor application for a company: by contact link, email, then exact business name. */
async function findApplication(db: SupabaseClient<any>, item: any) {
  if (item.contact_id) {
    const { data: c } = await db.from('contractor_contacts').select('contractor_application_id, email').eq('id', item.contact_id).maybeSingle();
    if (c?.contractor_application_id) return c.contractor_application_id as string;
    if (c?.email) {
      const { data } = await db.from('contractor_applications').select('id').ilike('email', c.email).order('created_at', { ascending: false }).limit(1);
      if (data?.[0]) return data[0].id as string;
    }
  }
  const { data } = await db.from('contractor_applications').select('id').or(`business_name.eq.${JSON.stringify(item.company)},company_name.eq.${JSON.stringify(item.company)}`).order('created_at', { ascending: false }).limit(1);
  return (data?.[0]?.id as string) || null;
}

/** Saves an outcome on a call card, logs it, adds a reminder for Call back, links Applied to the application, and emails Alex. */
export async function logOutcome(db: SupabaseClient<any>, itemId: string, input: { outcome: OutcomeKey; callbackDate?: string | null; note?: string | null }) {
  const { data: item, error } = await db.from('call_list_items').select('*').eq('id', itemId).maybeSingle();
  if (error || !item) throw new Error('Call not found.');
  const now = new Date().toISOString();
  const callbackDate = input.outcome === 'call_back' ? input.callbackDate || null : null;
  const fields: Record<string, unknown> = { outcome: input.outcome, callback_date: callbackDate, note: input.note ?? item.note, outcome_at: now, updated_at: now };
  if (input.outcome === 'applied') fields.application_id = (await findApplication(db, item)) || item.application_id || null;
  await db.from('call_list_items').update(fields).eq('id', itemId);
  if (item.contact_id) {
    await db.from('contractor_contacts').update({ handling_status: handlingFromOutcome(input.outcome), last_touch_at: now, updated_at: now, ...(fields.application_id ? { contractor_application_id: fields.application_id } : {}) }).eq('id', item.contact_id);
  }

  if (input.outcome === 'call_back' && callbackDate) {
    await db.from('admin_reminders').insert({ item_id: itemId, due_date: callbackDate, title: `Call back ${item.company}${item.contact_person ? ` (${item.contact_person})` : ''}` });
  }

  const { data: log } = await db
    .from('call_outcome_log')
    .insert({ item_id: itemId, outcome: input.outcome, callback_date: callbackDate, note: input.note ?? item.note ?? null })
    .select('id')
    .single();
  const notify = log ? await notifyOutcome(db, log.id) : { status: 'failed', error: 'Could not record the outcome log.' };
  return { notify, label: outcomeLabel(input.outcome) };
}

/** Document status for an applied contractor: application status plus license and insurance uploads. */
export async function applicationStatus(db: SupabaseClient<any>, applicationId: string) {
  const { data: app } = await db.from('contractor_applications').select('id, status, email, business_name, company_name, created_at').eq('id', applicationId).maybeSingle();
  if (!app) return null;
  const { data: profile } = await db.from('contractor_profiles').select('id, partner_status, license_status, insurance_status').ilike('email', app.email || '').limit(1).maybeSingle();
  let documents: Array<{ document_type: string; status: string }> = [];
  if (profile?.id) {
    const { data } = await db.from('contractor_documents').select('document_type, status').eq('contractor_id', profile.id);
    documents = (data || []) as any[];
  }
  const has = (t: string) => documents.filter((d) => d.document_type === t).map((d) => d.status);
  return {
    applicationStatus: app.status,
    memberStatus: profile?.partner_status || null,
    license: profile?.license_status === 'not_required' ? 'not required' : has('license').join(', ') || 'not uploaded',
    insurance: has('insurance').join(', ') || 'not uploaded',
  };
}
