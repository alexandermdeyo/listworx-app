import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { requireAdminRequest } from '@/lib/server/require-admin';
import { isOutcome } from '@/lib/call-tracker';
import { applicationStatus, logOutcome, notifyOutcome } from '@/lib/server/call-tracker';

export const dynamic = 'force-dynamic';

/** GET ?list= -> call lists, the chosen list's cards (with email status and application status), and open reminders. */
export async function GET(request: NextRequest) {
  if (!(await requireAdminRequest(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const db = createSupabaseAdminClient();
  const { data: lists } = await db.from('call_lists').select('id, name, created_at').eq('archived', false).order('created_at');
  const listId = request.nextUrl.searchParams.get('list') || lists?.[0]?.id;
  let items: any[] = [];
  if (listId) {
    const { data } = await db.from('call_list_items').select('*, contractor_contacts(email, notes, role, website, already_invited)').eq('list_id', listId).order('position');
    items = data || [];
    const ids = items.map((i) => i.id);
    if (ids.length) {
      const { data: logs } = await db.from('call_outcome_log').select('id, item_id, notify_status, notify_error, created_at').in('item_id', ids).order('created_at', { ascending: false });
      const latest = new Map<string, any>();
      for (const l of (logs || []) as any[]) if (!latest.has(l.item_id)) latest.set(l.item_id, l);
      for (const i of items) {
        i.lastNotify = latest.get(i.id) || null;
        i.contactEmail = i.contractor_contacts?.email || null;
        i.research = i.contractor_contacts
          ? { notes: i.contractor_contacts.notes || null, role: i.contractor_contacts.role || null, website: i.contractor_contacts.website || null, alreadyInvited: i.contractor_contacts.already_invited || null }
          : null;
        delete i.contractor_contacts;
        if (i.application_id) i.applicationStatus = await applicationStatus(db, i.application_id);
      }
    }
  }
  const { data: reminders } = await db.from('admin_reminders').select('id, item_id, due_date, title').eq('done', false).order('due_date');
  return NextResponse.json({ lists: lists || [], listId: listId || null, items, reminders: reminders || [] });
}

/** POST { action, ... } */
export async function POST(request: NextRequest) {
  if (!(await requireAdminRequest(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const db = createSupabaseAdminClient();
  const b = await request.json().catch(() => ({}));

  if (b.action === 'create_list') {
    const name = String(b.name || '').trim();
    if (!name) return NextResponse.json({ error: 'Give the list a name.' }, { status: 400 });
    const { data, error } = await db.from('call_lists').insert({ name }).select('id').single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ id: data.id });
  }

  if (b.action === 'add_item') {
    if (!b.list_id) return NextResponse.json({ error: 'Pick a call list.' }, { status: 400 });
    const { count } = await db.from('call_list_items').select('id', { count: 'exact', head: true }).eq('list_id', b.list_id);
    let fields: Record<string, unknown> = { company: b.company, contact_person: b.contact_person || null, town: b.town || null, trade: b.trade || null, phone: b.phone || null, background: b.background || null };
    if (b.contact_id) {
      const { data: c } = await db.from('contractor_contacts').select('*').eq('id', b.contact_id).maybeSingle();
      if (!c) return NextResponse.json({ error: 'Contractor not found.' }, { status: 404 });
      fields = { contact_id: c.id, company: c.business_name, contact_person: c.contact_person, town: c.city, trade: c.trade, phone: c.phone, background: b.background || (c.notes ? String(c.notes).slice(0, 280) : null) };
      await db.from('contractor_contacts').update({ handling_status: 'call_list', last_touch_at: new Date().toISOString() }).eq('id', c.id).eq('handling_status', 'not_contacted');
    }
    if (!fields.company) return NextResponse.json({ error: 'Company is required.' }, { status: 400 });
    const { error } = await db.from('call_list_items').insert({ ...fields, list_id: b.list_id, section: b.section || 'Calls', position: (count ?? 0) + 1 });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (b.action === 'log_outcome') {
    if (!isOutcome(b.outcome)) return NextResponse.json({ error: 'Pick an outcome.' }, { status: 400 });
    if (b.outcome === 'call_back' && !b.callback_date) return NextResponse.json({ error: 'Pick a call-back date.' }, { status: 400 });
    try {
      const result = await logOutcome(db, String(b.item_id), { outcome: b.outcome, callbackDate: b.callback_date || null, note: typeof b.note === 'string' ? b.note : null });
      return NextResponse.json(result);
    } catch (err: any) {
      return NextResponse.json({ error: err?.message || 'Could not save.' }, { status: 500 });
    }
  }

  if (b.action === 'save_note') {
    const { error } = await db.from('call_list_items').update({ note: String(b.note ?? ''), updated_at: new Date().toISOString() }).eq('id', b.item_id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (b.action === 'retry_notify') return NextResponse.json({ notify: await notifyOutcome(db, String(b.log_id)) });

  if (b.action === 'reminder_done') {
    await db.from('admin_reminders').update({ done: true }).eq('id', b.id);
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}
