'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { X } from 'lucide-react';
import { authFetch } from '@/lib/auth-fetch';
import RatingChips from '@/components/admin/RatingChips';
import type { RatingFact } from '@/lib/call-tracker';
import { CONTACT_COLUMNS, HANDLING_STATUSES, csvRowsToContacts, extractRatings, handlingLabel, outcomeLabel, parseCsv, telHref } from '@/lib/call-tracker';

type Row = { id: string; business_name: string; trade: string | null; contact_person: string | null; phone: string | null; email: string | null; city: string | null; already_invited: string | null; handling_status: string; last_touch_at: string | null; ratings?: RatingFact[] };
const input = 'rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-[16px] text-white';
const btn = 'rounded-lg px-3 py-2 text-sm font-semibold disabled:opacity-40';

function Importer({ onDone, startOpen }: { onDone: () => void; startOpen: boolean }) {
  const [contacts, setContacts] = useState<Record<string, string | null>[] | null>(null);
  const [preview, setPreview] = useState<any>(null);
  const [links, setLinks] = useState<Record<string, { profileId?: string; applicationId?: string }>>({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const post = async (body: any) => {
    const r = await authFetch('/api/admin/contacts', { method: 'POST', body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Something went wrong.');
    return j;
  };
  return (
    <details open={startOpen} className="rounded-2xl border border-[#F06000]/60 bg-zinc-900 p-4">
      <summary className="cursor-pointer text-base font-bold text-white">Import the contractor sheet (CSV)</summary>
      <div className="mt-3 space-y-3 text-sm text-zinc-300">
        <p>Step 1: choose the file. Step 2: check the matches. Step 3: tap Import.</p>
        <label className="inline-flex cursor-pointer items-center justify-center rounded-xl bg-[#F06000] px-5 py-3 text-base font-bold text-white">
          {contacts ? 'Choose a different file' : 'Choose the CSV file'}
          <input type="file" accept=".csv,text/csv" className="sr-only" onChange={async (e) => {
          const f = e.target.files?.[0]; if (!f) return;
          setMsg(''); setPreview(null);
          const { contacts: c, missing } = csvRowsToContacts(parseCsv(await f.text()));
          if (missing.length) { setMsg(`Missing columns: ${missing.join(', ')}`); return; }
          setContacts(c);
          try { setBusy(true); const p = await post({ action: 'preview', contacts: c.map((x) => ({ business_name: x.business_name })) }); setPreview(p); } catch (err: any) { setMsg(err.message); } finally { setBusy(false); }
        }} />
        </label>
        {busy && !preview && <p>Reading the file…</p>}
        {preview && contacts && (
          <div className="space-y-2">
            <p><strong className="text-white">{contacts.length}</strong> rows in the file. {preview.alreadyImported ? <span className="text-amber-300">{preview.alreadyImported} contractors are already in the database; importing again would add copies.</span> : 'The database is empty, so every row will be added.'}</p>
            <p className="font-semibold text-white">Matches with current members and applicants ({preview.matches.length}): check the ones to link.</p>
            {preview.matches.length === 0 && <p>No exact Business Name matches.</p>}
            {preview.matches.map((m: any) => {
              const key = m.kind === 'member' ? 'profileId' : 'applicationId';
              const on = links[m.business_name]?.[key as 'profileId'] === m.id;
              return (
                <label key={`${m.kind}-${m.id}`} className="flex items-center gap-2">
                  <input type="checkbox" checked={on} onChange={() => setLinks((l) => ({ ...l, [m.business_name]: { ...l[m.business_name], [key]: on ? undefined : m.id } }))} />
                  <span><strong className="text-white">{m.business_name}</strong>: {m.kind === 'member' ? 'member profile' : 'application'} ({m.status})</span>
                </label>
              );
            })}
            <button className="w-full rounded-xl bg-[#F06000] px-5 py-3 text-base font-bold text-white disabled:opacity-40" disabled={busy} onClick={async () => {
              setBusy(true); setMsg('');
              try { const r = await post({ action: 'import', contacts, links }); setMsg(`Imported ${r.inserted} of ${contacts.length} rows.${r.linkedCalls ? ` Linked ${r.linkedCalls} call cards to their records.` : ''}`); onDone(); } catch (err: any) { setMsg(err.message); } finally { setBusy(false); }
            }}>{busy ? 'Importing…' : `Import ${contacts.length} rows`}</button>
          </div>
        )}
        {msg && <p className="text-white">{msg}</p>}
      </div>
    </details>
  );
}

function ReviewsBox({ notes }: { notes: string | null }) {
  const [all, setAll] = useState(false);
  const ratings = extractRatings(notes);
  return (
    <div className="rounded-xl border border-amber-400/30 bg-zinc-800 p-3">
      <p className="text-xs font-bold uppercase tracking-wide text-amber-300">Reviews and research</p>
      <RatingChips ratings={ratings} className="mt-2" />
      {!ratings.length && notes && <p className="mt-1 text-xs text-zinc-400">No star rating with a number in the notes. Read them below.</p>}
      {notes ? (
        <>
          <p className={`mt-2 whitespace-pre-wrap break-words text-zinc-100 ${all ? '' : 'line-clamp-6'}`}>{notes}</p>
          {notes.length > 400 && <button className="mt-1 text-sm font-semibold text-[#F06000]" onClick={() => setAll(!all)}>{all ? 'Show less' : 'Show all notes'}</button>}
        </>
      ) : <p className="mt-1 text-zinc-500">No research notes in the sheet for this contractor.</p>}
    </div>
  );
}

function Detail({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
  const [data, setData] = useState<any>(null);
  const [notes, setNotes] = useState('');
  const [lists, setLists] = useState<any[]>([]);
  const [listId, setListId] = useState('');
  const [msg, setMsg] = useState('');
  const load = useCallback(async () => {
    const r = await authFetch(`/api/admin/contacts/${id}`);
    const j = await r.json(); setData(j); setNotes(j.contact?.handling_notes || '');
    const l = await (await authFetch('/api/admin/calls')).json(); setLists(l.lists || []); setListId(l.lists?.[0]?.id || '');
  }, [id]);
  useEffect(() => { load(); }, [load]);
  const patch = async (body: any) => { await authFetch(`/api/admin/contacts/${id}`, { method: 'PATCH', body: JSON.stringify(body) }); onChanged(); load(); };
  const c = data?.contact;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60" onClick={onClose}>
      <div className="h-full w-full max-w-lg overflow-y-auto bg-zinc-900 p-4" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-start justify-between gap-2">
          <h2 className="text-xl font-bold text-white">{c?.business_name || 'Loading…'}</h2>
          <button onClick={onClose} aria-label="Close"><X className="h-5 w-5 text-zinc-400" /></button>
        </div>
        {c && (
          <div className="space-y-4 text-sm">
            {c.phone && <a href={telHref(c.phone)} className="block rounded-xl bg-green-600 py-3 text-center text-lg font-bold text-white">Call {c.phone}</a>}
            <ReviewsBox notes={c.notes} />
            <div className="rounded-xl bg-zinc-800 p-3">
              <p className="text-xs font-bold uppercase tracking-wide text-zinc-400">How I'm handling him</p>
              <select className={`${input} mt-2 w-full`} value={c.handling_status} onChange={(e) => patch({ handling_status: e.target.value })}>
                {HANDLING_STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
              </select>
              <textarea rows={3} className={`${input} mt-2 w-full`} placeholder="My notes on this contractor" value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== (c.handling_notes || '') && patch({ handling_notes: notes })} />
              {lists.length > 0 && (
                <div className="mt-2 flex gap-2">
                  <select className={`${input} flex-1`} value={listId} onChange={(e) => setListId(e.target.value)}>{lists.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
                  <button className={`${btn} bg-[#F06000] text-white`} onClick={async () => {
                    const r = await authFetch('/api/admin/calls', { method: 'POST', body: JSON.stringify({ action: 'add_item', list_id: listId, contact_id: c.id }) });
                    setMsg(r.ok ? 'Added to the call list.' : 'Could not add.'); onChanged(); load();
                  }}>Add to call list</button>
                </div>
              )}
              {msg && <p className="mt-1 text-green-400">{msg}</p>}
            </div>
            {data.application && <p className="rounded-lg bg-zinc-800 p-3 text-zinc-200">Application: {data.application.applicationStatus} · License: {data.application.license} · Insurance: {data.application.insurance}</p>}
            <dl className="divide-y divide-zinc-800 rounded-xl border border-zinc-800">
              {Object.entries(CONTACT_COLUMNS).filter(([, field]) => field !== 'notes').map(([label, field]) => (
                <div key={field} className="grid grid-cols-3 gap-2 px-3 py-2">
                  <dt className="text-zinc-400">{label}</dt>
                  <dd className="col-span-2 whitespace-pre-wrap break-words text-zinc-100">
                    {c[field] ? (/^https?:\/\//.test(c[field]) ? <a href={c[field]} target="_blank" rel="noreferrer" className="text-[#F06000] underline">{c[field]}</a> : c[field]) : <span className="text-zinc-600">(blank)</span>}
                  </dd>
                </div>
              ))}
            </dl>
            {data.calls.length > 0 && (
              <div><p className="font-semibold text-white">Calls</p>{data.calls.map((k: any) => <p key={k.id} className="text-zinc-300">{k.call_lists?.name}: {outcomeLabel(k.outcome) || 'not called yet'}{k.callback_date ? ` (call back ${k.callback_date})` : ''}{k.note ? ` · ${k.note}` : ''}</p>)}</div>
            )}
            {data.emails.length > 0 && (
              <div className="space-y-2"><p className="font-semibold text-white">Follow-up emails sent</p>
                {data.emails.map((m: any) => (
                  <details key={m.id} className="rounded-lg bg-zinc-800 p-2"><summary className="cursor-pointer text-zinc-200">{new Date(m.sent_at).toLocaleDateString('en-US', { timeZone: 'America/Chicago' })}: {m.subject}</summary><pre className="mt-2 whitespace-pre-wrap font-sans text-zinc-300">{m.body_text}</pre></details>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function ContactsPageInner() {
  const params = useSearchParams();
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [q, setQ] = useState('');
  const [f, setF] = useState({ trade: '', city: '', invited: '', status: '' });
  const [options, setOptions] = useState<Record<string, string[]>>({ trade: [], city: [], invited: [] });
  const [open, setOpen] = useState<string | null>(params.get('id'));
  const [error, setError] = useState('');

  const load = useCallback(async (withOptions = false) => {
    const sp = new URLSearchParams({ page: String(page) });
    if (q.trim()) sp.set('q', q.trim());
    Object.entries(f).forEach(([k, v]) => v && sp.set(k, v));
    if (withOptions) sp.set('withOptions', '1');
    const r = await authFetch(`/api/admin/contacts?${sp}`);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setError(r.status === 401 ? 'Admin sign-in required.' : j.error || 'Could not load.');
    setRows(j.contacts || []); setTotal(j.total || 0);
    if (j.options) setOptions(j.options);
  }, [page, q, f]);
  useEffect(() => { const t = setTimeout(() => load(), 250); return () => clearTimeout(t); }, [load]);
  useEffect(() => { load(true); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const select = (key: keyof typeof f, label: string, opts: { value: string; label: string }[]) => (
    <select className={input} value={f[key]} onChange={(e) => { setPage(0); setF({ ...f, [key]: e.target.value }); }} aria-label={label}>
      <option value="">{label}: all</option>
      {opts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );

  return (
    <div className="min-h-screen bg-zinc-950 pb-20 text-zinc-100">
      <header className="border-b border-zinc-800 px-4 py-3">
        <div className="mx-auto max-w-5xl">
          <div className="flex justify-between text-xs text-zinc-400"><Link href="/admin/crm">← Admin</Link><Link href="/admin/crm/calls" className="underline">Call Tracker</Link></div>
          <h1 className="mt-1 text-2xl font-extrabold" style={{ fontFamily: 'var(--font-display)' }}>Contractor Database</h1>
          <p className="text-sm text-zinc-400">{total} contractors{Object.values(f).some(Boolean) || q ? ' match' : ''}. Tap one for his full record.</p>
        </div>
      </header>
      <main className="mx-auto max-w-5xl space-y-4 px-4 py-4">
        {error && <p className="text-red-400">{error}</p>}
        <Importer onDone={() => load(true)} startOpen={total === 0 && !q && !Object.values(f).some(Boolean)} />
        <div className="grid gap-2 sm:grid-cols-5">
          <input className={`${input} sm:col-span-5`} placeholder="Search business, person, phone or email" value={q} onChange={(e) => { setPage(0); setQ(e.target.value); }} />
          {select('trade', 'Trade', options.trade.map((v) => ({ value: v, label: v })))}
          {select('city', 'City', options.city.map((v) => ({ value: v, label: v })))}
          {select('invited', 'Already Invited', options.invited.map((v) => ({ value: v, label: v })))}
          {select('status', 'My status', HANDLING_STATUSES.map((s) => ({ value: s.key, label: s.label })))}
          <button className={`${btn} bg-zinc-800 text-white`} onClick={() => { setQ(''); setF({ trade: '', city: '', invited: '', status: '' }); setPage(0); }}>Clear</button>
        </div>
        <div className="divide-y divide-zinc-800 overflow-hidden rounded-2xl border border-zinc-800">
          {rows.map((r) => (
            <button key={r.id} onClick={() => setOpen(r.id)} className="block w-full px-4 py-3 text-left hover:bg-zinc-900">
              <div className="flex items-start justify-between gap-2">
                <span className="font-semibold text-white">{r.business_name}</span>
                <span className="shrink-0 rounded-full bg-zinc-800 px-2 py-0.5 text-xs text-zinc-300">{handlingLabel(r.handling_status)}</span>
              </div>
              <p className="text-sm text-zinc-400">{[r.trade, r.city, r.contact_person, r.phone].filter(Boolean).join(' · ')}{r.already_invited ? ` · Invited: ${r.already_invited}` : ''}</p>
              <RatingChips ratings={r.ratings || []} className="mt-1.5" />
            </button>
          ))}
          {!rows.length && !error && <p className="px-4 py-6 text-zinc-400">No contractors yet. Import the sheet above.</p>}
        </div>
        {total > 50 && (
          <div className="flex items-center justify-between text-sm">
            <button className={`${btn} bg-zinc-800 text-white`} disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page + 1} of {Math.ceil(total / 50)}</span>
            <button className={`${btn} bg-zinc-800 text-white`} disabled={(page + 1) * 50 >= total} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </main>
      {open && <Detail id={open} onClose={() => setOpen(null)} onChanged={() => load()} />}
    </div>
  );
}

export default function ContactsPage() {
  return (
    <Suspense fallback={null}>
      <ContactsPageInner />
    </Suspense>
  );
}
