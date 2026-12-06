'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CalendarClock, Check, Mail, Phone, Plus, X } from 'lucide-react';
import { authFetch } from '@/lib/auth-fetch';
import { OUTCOMES, callProgress, extractRatings, nextUp, outcomeLabel, telHref } from '@/lib/call-tracker';

type Item = {
  id: string; section: string; position: number; company: string; contact_person: string | null; town: string | null; trade: string | null;
  phone: string | null; background: string | null; outcome: string | null; callback_date: string | null; note: string | null; contact_id: string | null;
  contactEmail: string | null; lastNotify: { id: string; notify_status: string; notify_error: string | null } | null;
  applicationStatus?: { applicationStatus: string; memberStatus: string | null; license: string; insurance: string } | null;
  research?: { notes: string | null; role: string | null; website: string | null; alreadyInvited: string | null } | null;
};

/** The research notes from the contractor sheet (reviews, owners, verdicts), shown in full on the card. */
function ResearchNotes({ research }: { research: NonNullable<Item['research']> }) {
  const [open, setOpen] = useState(false);
  const notes = research.notes || '';
  const long = notes.length > 320;
  return (
    <div className="mt-3 rounded-lg border border-zinc-800 bg-zinc-950/60 p-3">
      <p className="text-xs font-bold uppercase tracking-wide text-[#F06000]">Research notes</p>
      <p className="mt-1 text-xs text-zinc-400">
        {[research.role, research.alreadyInvited ? `Already invited: ${research.alreadyInvited}` : null].filter(Boolean).join(' · ')}
        {research.website && (
          <>
            {' · '}
            <a href={research.website} target="_blank" rel="noreferrer" className="text-[#F06000] underline">Website</a>
          </>
        )}
      </p>
      {notes ? (
        <>
          <p className={`mt-2 whitespace-pre-wrap break-words text-sm text-zinc-200 ${!open && long ? 'line-clamp-6' : ''}`}>{notes}</p>
          {long && (
            <button className="mt-1 text-sm font-semibold text-[#F06000]" onClick={() => setOpen(!open)}>
              {open ? 'Show less' : 'Show all notes'}
            </button>
          )}
        </>
      ) : (
        <p className="mt-2 text-sm text-zinc-500">No research notes for this contractor.</p>
      )}
    </div>
  );
}
type List = { id: string; name: string };
type Reminder = { id: string; item_id: string; due_date: string; title: string };

const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Chicago' });
const btn = 'rounded-lg px-3 py-2 text-sm font-semibold transition-colors disabled:opacity-40';

async function api(body: any) {
  const r = await authFetch('/api/admin/calls', { method: 'POST', body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Something went wrong.');
  return j;
}

function FollowUp({ item, onClose }: { item: Item; onClose: () => void }) {
  const [to, setTo] = useState(item.contactEmail || '');
  const [subject, setSubject] = useState(`Following up from ListWorx`);
  const [body, setBody] = useState(`Hi${item.contact_person ? ' ' + item.contact_person.split(' ')[0] : ''},\n\n`);
  const [preview, setPreview] = useState<string | null>(null);
  const [state, setState] = useState<'edit' | 'sending' | 'sent'>('edit');
  const [error, setError] = useState('');
  const call = async (send: boolean) => {
    setError('');
    const r = await authFetch('/api/admin/calls/follow-up', { method: 'POST', body: JSON.stringify({ item_id: item.id, to, subject, body, send }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Something went wrong.');
    return j;
  };
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center" onClick={onClose}>
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-2xl bg-zinc-900 p-4 sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-lg font-bold text-white">Follow-up email: {item.company}</h3>
          <button onClick={onClose} aria-label="Close"><X className="h-5 w-5 text-zinc-400" /></button>
        </div>
        {state === 'sent' ? (
          <div className="space-y-3"><p className="text-green-400">Sent to {to}. It's logged on his record.</p><button className={`${btn} bg-zinc-700 text-white`} onClick={onClose}>Done</button></div>
        ) : preview === null ? (
          <div className="space-y-3">
            <label className="block text-sm text-zinc-300">To<input className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-[16px] text-white" value={to} onChange={(e) => setTo(e.target.value)} inputMode="email" /></label>
            <label className="block text-sm text-zinc-300">Subject<input className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-[16px] text-white" value={subject} onChange={(e) => setSubject(e.target.value)} /></label>
            <label className="block text-sm text-zinc-300">Message<textarea rows={9} className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-[16px] text-white" value={body} onChange={(e) => setBody(e.target.value)} /></label>
            <p className="text-xs text-zinc-500">Your signature (Alex Deyo, Founder and Owner, ListWorx) and the ListWorx branding are added automatically.</p>
            {error && <p className="text-sm text-red-400">{error}</p>}
            <button className={`${btn} w-full bg-[#F06000] text-white`} onClick={async () => { try { setPreview((await call(false)).html); } catch (e: any) { setError(e.message); } }}>Preview the email</button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-zinc-300">This is exactly what <strong className="text-white">{to}</strong> will get. Subject: <strong className="text-white">{subject}</strong></p>
            <iframe title="Email preview" srcDoc={preview} className="h-[55vh] w-full rounded-lg bg-white" />
            {error && <p className="text-sm text-red-400">{error}</p>}
            <div className="flex gap-2">
              <button className={`${btn} flex-1 bg-zinc-700 text-white`} onClick={() => setPreview(null)} disabled={state === 'sending'}>Edit</button>
              <button className={`${btn} flex-1 bg-[#F06000] text-white`} disabled={state === 'sending'} onClick={async () => { setState('sending'); try { await call(true); setState('sent'); } catch (e: any) { setError(e.message); setState('edit'); } }}>
                {state === 'sending' ? 'Sending…' : 'Send it'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function CallCard({ item, isNext, onChanged }: { item: Item; isNext: boolean; onChanged: () => void }) {
  const [note, setNote] = useState(item.note || '');
  const [pickDate, setPickDate] = useState(false);
  const [date, setDate] = useState(item.callback_date || '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [emailOpen, setEmailOpen] = useState(false);

  async function log(outcome: string, callbackDate?: string) {
    setBusy(true); setMsg(null);
    try {
      const r = await api({ action: 'log_outcome', item_id: item.id, outcome, callback_date: callbackDate || null, note });
      setMsg(r.notify?.status === 'sent' ? { ok: true, text: `Saved: ${outcomeLabel(outcome)}. Email sent to you.` } : { ok: false, text: `Saved: ${outcomeLabel(outcome)}. But the email to you did NOT send: ${r.notify?.error || 'unknown error'}` });
      setPickDate(false);
      onChanged();
    } catch (e: any) {
      setMsg({ ok: false, text: e.message });
    } finally {
      setBusy(false);
    }
  }

  const failed = item.lastNotify?.notify_status === 'failed';
  return (
    <div className={`rounded-2xl border bg-zinc-900 p-4 ${isNext ? 'border-[#F06000] ring-1 ring-[#F06000]' : 'border-zinc-800'}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          {isNext && <span className="mb-1 inline-block rounded-full bg-[#F06000] px-2 py-0.5 text-xs font-bold text-white">Next up</span>}
          <h3 className="text-lg font-bold leading-tight text-white">{item.company}</h3>
          <p className="text-sm text-zinc-400">{[item.town, item.trade].filter(Boolean).join(' · ')}</p>
          {item.contact_person && <p className="text-sm text-zinc-200">{item.contact_person}</p>}
          {extractRatings(item.research?.notes).length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {extractRatings(item.research?.notes).map((r) => (
                <span key={`${r.source}-${r.count}`} className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2 py-0.5 text-xs font-semibold text-amber-300">
                  <span aria-hidden="true">★</span> {r.rating} · {r.count} {r.source ? `${r.source} ` : ''}reviews
                </span>
              ))}
            </div>
          )}
        </div>
        {item.outcome && <span className="shrink-0 rounded-full bg-zinc-700 px-2 py-1 text-xs font-semibold text-white">{outcomeLabel(item.outcome)}{item.outcome === 'call_back' && item.callback_date ? ` · ${item.callback_date}` : ''}</span>}
      </div>

      {item.phone && (
        <a href={telHref(item.phone)} className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-green-600 py-3 text-lg font-bold text-white active:bg-green-700">
          <Phone className="h-5 w-5" /> {item.phone}
        </a>
      )}
      {item.background && !(item.research?.notes && item.research.notes.startsWith(item.background)) && (
        <p className="mt-3 whitespace-pre-wrap text-sm text-zinc-300">{item.background}</p>
      )}
      {item.research && <ResearchNotes research={item.research} />}

      {item.applicationStatus && (
        <div className="mt-3 rounded-lg bg-zinc-800 p-3 text-sm text-zinc-200">
          <p className="font-semibold text-white">Application: {item.applicationStatus.applicationStatus}{item.applicationStatus.memberStatus ? ` · member status ${item.applicationStatus.memberStatus}` : ''}</p>
          <p>License: {item.applicationStatus.license} · Insurance: {item.applicationStatus.insurance}</p>
        </div>
      )}

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {OUTCOMES.map((o) => (
          <button
            key={o.key}
            disabled={busy}
            onClick={() => (o.key === 'call_back' ? setPickDate(true) : log(o.key))}
            className={`${btn} ${item.outcome === o.key ? 'bg-[#F06000] text-white' : 'bg-zinc-800 text-zinc-100 hover:bg-zinc-700'}`}
          >
            {o.label}
          </button>
        ))}
      </div>
      {pickDate && (
        <div className="mt-2 flex items-center gap-2">
          <input type="date" min={today()} value={date} onChange={(e) => setDate(e.target.value)} className="flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-[16px] text-white" />
          <button className={`${btn} bg-[#F06000] text-white`} disabled={!date || busy} onClick={() => log('call_back', date)}>Save</button>
          <button className={`${btn} bg-zinc-700 text-white`} onClick={() => setPickDate(false)}>Cancel</button>
        </div>
      )}

      <label className="mt-3 block text-xs font-semibold uppercase tracking-wide text-zinc-500">
        Note
        <textarea
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onBlur={() => { if (note !== (item.note || '')) api({ action: 'save_note', item_id: item.id, note }).then(onChanged).catch(() => setMsg({ ok: false, text: 'Note not saved. Check your connection.' })); }}
          placeholder="What he said, what he needs…"
          className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-[16px] normal-case tracking-normal text-white"
        />
      </label>

      {msg && <p className={`mt-2 text-sm ${msg.ok ? 'text-green-400' : 'text-red-400'}`}>{msg.text}</p>}
      {failed && !msg && (
        <div className="mt-2 flex items-start gap-2 rounded-lg bg-red-950/60 p-2 text-sm text-red-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="flex-1">The outcome email to you did not send{item.lastNotify?.notify_error ? `: ${item.lastNotify.notify_error}` : ''}.</span>
          <button className="font-semibold underline" onClick={async () => { const r = await api({ action: 'retry_notify', log_id: item.lastNotify!.id }); setMsg(r.notify.status === 'sent' ? { ok: true, text: 'Email sent.' } : { ok: false, text: `Still not sent: ${r.notify.error}` }); onChanged(); }}>Retry</button>
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-3 text-sm">
        <button className="inline-flex items-center gap-1 text-[#F06000]" onClick={() => setEmailOpen(true)}><Mail className="h-4 w-4" /> Send follow-up email</button>
        {item.contact_id && <Link href={`/admin/crm/contacts?id=${item.contact_id}`} className="text-zinc-400 underline">Full record</Link>}
      </div>
      {emailOpen && <FollowUp item={item} onClose={() => { setEmailOpen(false); onChanged(); }} />}
    </div>
  );
}

function AddCall({ listId, sections, onAdded }: { listId: string; sections: string[]; onAdded: () => void }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [section, setSection] = useState(sections[0] || 'Calls');
  const [manual, setManual] = useState({ company: '', contact_person: '', town: '', trade: '', phone: '', background: '' });
  const [error, setError] = useState('');
  useEffect(() => {
    if (!open || q.trim().length < 2) { setResults([]); return; }
    const t = setTimeout(async () => {
      const r = await authFetch(`/api/admin/contacts?q=${encodeURIComponent(q)}`);
      const j = await r.json().catch(() => ({}));
      setResults(j.contacts || []);
    }, 250);
    return () => clearTimeout(t);
  }, [q, open]);
  const add = async (fields: any) => {
    setError('');
    try { await api({ action: 'add_item', list_id: listId, section, ...fields }); setQ(''); setManual({ company: '', contact_person: '', town: '', trade: '', phone: '', background: '' }); onAdded(); } catch (e: any) { setError(e.message); }
  };
  if (!open) return <button className={`${btn} inline-flex items-center gap-1 bg-zinc-800 text-white`} onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Add a call</button>;
  const input = 'w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-[16px] text-white';
  return (
    <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
      <div className="flex items-center justify-between"><h3 className="font-bold text-white">Add a call</h3><button onClick={() => setOpen(false)} aria-label="Close"><X className="h-5 w-5 text-zinc-400" /></button></div>
      <label className="block text-sm text-zinc-300">Section
        <input list="call-sections" className={`${input} mt-1`} value={section} onChange={(e) => setSection(e.target.value)} />
        <datalist id="call-sections">{sections.map((s) => <option key={s} value={s} />)}</datalist>
      </label>
      <label className="block text-sm text-zinc-300">Find a contractor in the database
        <input className={`${input} mt-1`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Business, person, phone or email" />
      </label>
      {results.map((c) => (
        <button key={c.id} onClick={() => add({ contact_id: c.id })} className="block w-full rounded-lg bg-zinc-800 p-3 text-left text-sm text-zinc-200 hover:bg-zinc-700">
          <span className="font-semibold text-white">{c.business_name}</span> · {[c.city, c.trade].filter(Boolean).join(' · ')} {c.phone ? `· ${c.phone}` : ''}
        </button>
      ))}
      <details className="text-sm text-zinc-300">
        <summary className="cursor-pointer">Or type one in</summary>
        <div className="mt-2 grid gap-2">
          {(['company', 'contact_person', 'town', 'trade', 'phone', 'background'] as const).map((k) => (
            <input key={k} className={input} placeholder={k.replace('_', ' ')} value={manual[k]} onChange={(e) => setManual({ ...manual, [k]: e.target.value })} />
          ))}
          <button className={`${btn} bg-[#F06000] text-white`} disabled={!manual.company.trim()} onClick={() => add(manual)}>Add</button>
        </div>
      </details>
      {error && <p className="text-sm text-red-400">{error}</p>}
    </div>
  );
}

export default function CallTrackerPage() {
  const [lists, setLists] = useState<List[]>([]);
  const [listId, setListId] = useState<string | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async (id?: string | null) => {
    const r = await authFetch(`/api/admin/calls${id ? `?list=${id}` : ''}`);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setError(r.status === 401 ? 'Admin sign-in required.' : j.error || 'Could not load.'); return; }
    setLists(j.lists); setListId(j.listId); setItems(j.items); setReminders(j.reminders); setLoaded(true);
  }, []);
  useEffect(() => { load(); }, [load]);

  const sections = useMemo(() => Array.from(new Set(items.map((i) => i.section))), [items]);
  const progress = callProgress(items);
  const next = nextUp(items, sections);
  const due = reminders.filter((r) => r.due_date <= today());

  return (
    <div className="min-h-screen bg-zinc-950 pb-24 text-zinc-100">
      <header className="sticky top-0 z-30 border-b border-zinc-800 bg-zinc-950/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto max-w-2xl">
          <div className="flex items-center justify-between gap-2">
            <Link href="/admin/crm" className="text-xs text-zinc-400">← Admin</Link>
            <Link href="/admin/crm/contacts" className="text-xs text-zinc-400 underline">Contractor database</Link>
          </div>
          <h1 className="mt-1 text-2xl font-extrabold" style={{ fontFamily: 'var(--font-display)' }}>Call Tracker</h1>
          {lists.length > 0 && (
            <select value={listId || ''} onChange={(e) => load(e.target.value)} className="mt-2 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-[16px] text-white">
              {lists.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          )}
          {items.length > 0 && (
            <div className="mt-2">
              <div className="flex justify-between text-sm"><span className="font-semibold">{progress.done} of {progress.total} done</span><span className="text-zinc-400">{progress.total - progress.done} to go</span></div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-zinc-800"><div className="h-full bg-[#F06000]" style={{ width: `${progress.total ? (progress.done / progress.total) * 100 : 0}%` }} /></div>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 px-4 py-4">
        {error && <p className="text-red-400">{error}</p>}

        {reminders.length > 0 && (
          <div className="rounded-2xl border border-amber-700/60 bg-amber-950/40 p-3">
            <p className="flex items-center gap-2 text-sm font-bold text-amber-300"><CalendarClock className="h-4 w-4" /> Call-back reminders {due.length ? `(${due.length} due)` : ''}</p>
            <ul className="mt-2 space-y-1 text-sm">
              {reminders.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-2">
                  <span className={r.due_date <= today() ? 'font-semibold text-white' : 'text-zinc-300'}>{r.due_date}: {r.title}</span>
                  <button className="inline-flex items-center gap-1 text-xs text-zinc-400 underline" onClick={async () => { await api({ action: 'reminder_done', id: r.id }); load(listId); }}><Check className="h-3 w-3" /> Done</button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {sections.map((s) => (
          <section key={s} className="space-y-3">
            <h2 className="pt-2 text-xs font-bold uppercase tracking-wide text-zinc-400">{s}</h2>
            {items.filter((i) => i.section === s).map((i) => <CallCard key={`${i.id}-${i.outcome}-${i.note}`} item={i} isNext={i.id === next} onChanged={() => load(listId)} />)}
          </section>
        ))}

        {loaded && !items.length && !error && <p className="text-zinc-400">This list is empty. Add a call below.</p>}

        {listId && <AddCall listId={listId} sections={sections.length ? sections : ['Calls']} onAdded={() => load(listId)} />}

        <NewList onCreated={(id) => load(id)} />
      </main>
    </div>
  );
}

function NewList({ onCreated }: { onCreated: (id: string) => void }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  return (
    <div className="rounded-2xl border border-zinc-800 p-4">
      <p className="text-sm font-semibold text-white">Start a new call list</p>
      <div className="mt-2 flex gap-2">
        <input className="flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-[16px] text-white" placeholder="e.g. January plumbers push" value={name} onChange={(e) => setName(e.target.value)} />
        <button className={`${btn} bg-zinc-700 text-white`} disabled={!name.trim()} onClick={async () => { try { const r = await api({ action: 'create_list', name }); setName(''); onCreated(r.id); } catch (e: any) { setError(e.message); } }}>Create</button>
      </div>
      {error && <p className="mt-1 text-sm text-red-400">{error}</p>}
    </div>
  );
}
