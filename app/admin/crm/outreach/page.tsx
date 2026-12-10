'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowLeft, Check, Mail, RefreshCw, Send, Trash2, X } from 'lucide-react';
import { authFetch } from '@/lib/auth-fetch';
import { MERGE_FIELDS, TARGETABLE_STATUSES } from '@/lib/outreach';

type Counts = Record<string, number>;
type Campaign = { id: string; name: string; subject: string; status: string; created_by: string; created_at: string; approved_at: string | null; counts: Counts };
type Message = { id: string; to_email: string; to_name: string | null; company: string | null; status: string; error: string | null; sent_at: string | null };
type Detail = {
  campaign: { id: string; name: string; subject: string; body_template: string; status: string; created_by: string; filters: any };
  messages: Message[];
  preview: { to: string; subject: string; html: string; text: string } | null;
  unknownFields: string[];
  today: { sent: number; limit: number };
};

const btn = 'rounded-lg px-3 py-2 text-sm font-semibold transition-colors disabled:opacity-40';
const input = 'w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-[#F06000] focus:outline-none';
const STATUS_LABEL: Record<string, string> = { not_contacted: 'Not contacted', contacted: 'Contacted', call_list: 'On a call list', interested: 'Interested' };
const CAMPAIGN_LABEL: Record<string, string> = { draft: 'Draft, not sent', sending: 'Sending', done: 'Sent', cancelled: 'Cancelled' };

const STARTER_SUBJECT = 'A question for {company}';
const STARTER_BODY = `Hi {first_name},

I'm Alex Deyo, founder of ListWorx in Gallatin. We connect homeowners and realtors in Middle Tennessee with vetted local contractors, and I'm looking for good {trade} pros around {city}.

Joining the Network is free and nobody pays per lead. Every member agrees to the IronClad Standards, and I review every application myself.

If that sounds worth a look, you can apply here: https://listworx.co/apply

Or just reply to this email and I'll call you.`;

async function api(path: string, body?: any) {
  const r = await authFetch(path, body ? { method: 'POST', body: JSON.stringify(body) } : { cache: 'no-store' });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Something went wrong.');
  return j;
}

function MultiPick({ label, options, value, onChange }: { label: string; options: string[]; value: string[]; onChange: (v: string[]) => void }) {
  const [q, setQ] = useState('');
  const shown = options.filter((o) => o.toLowerCase().includes(q.toLowerCase())).slice(0, 60);
  return (
    <div>
      <p className="mb-1 text-xs font-bold uppercase tracking-wide text-zinc-400">{label} {value.length ? `(${value.length})` : '(any)'}</p>
      {value.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1">
          {value.map((v) => (
            <button key={v} onClick={() => onChange(value.filter((x) => x !== v))} className="flex items-center gap-1 rounded-full bg-[#F06000]/20 px-2 py-0.5 text-xs text-orange-200">
              {v} <X className="h-3 w-3" />
            </button>
          ))}
        </div>
      )}
      <input className={input} placeholder={`Search ${label.toLowerCase()}`} value={q} onChange={(e) => setQ(e.target.value)} />
      {q && (
        <div className="mt-1 max-h-40 overflow-y-auto rounded-lg border border-zinc-800 bg-zinc-950">
          {shown.map((o) => (
            <button key={o} className="block w-full px-3 py-1.5 text-left text-sm text-zinc-200 hover:bg-zinc-800" onClick={() => { if (!value.includes(o)) onChange([...value, o]); setQ(''); }}>
              {o}
            </button>
          ))}
          {!shown.length && <p className="px-3 py-1.5 text-sm text-zinc-500">No match</p>}
        </div>
      )}
    </div>
  );
}

function Skipped({ skipped }: { skipped: Counts }) {
  const rows = Object.entries(skipped);
  if (!rows.length) return null;
  return <p className="mt-1 text-xs text-zinc-400">Left out: {rows.map(([k, v]) => `${v} ${k}`).join(' · ')}</p>;
}

function NewCampaign({ options, onCreated }: { options: { trades: string[]; cities: string[] }; onCreated: (id: string) => void }) {
  const [name, setName] = useState('');
  const [subject, setSubject] = useState(STARTER_SUBJECT);
  const [body, setBody] = useState(STARTER_BODY);
  const [trades, setTrades] = useState<string[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [statuses, setStatuses] = useState<string[]>(['not_contacted']);
  const [skipInvited, setSkipInvited] = useState(true);
  const [skipEmailedBefore, setSkipEmailedBefore] = useState(true);
  const [limit, setLimit] = useState(50);
  const [count, setCount] = useState<{ count: number; skipped: Counts } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const filters = { trades, cities, statuses, skipInvited, skipEmailedBefore, limit };

  useEffect(() => setCount(null), [trades, cities, statuses, skipInvited, skipEmailedBefore, limit]);

  const check = async () => {
    setBusy(true); setErr('');
    try { setCount(await api('/api/admin/outreach', { action: 'count', filters })); } catch (e: any) { setErr(e.message); }
    setBusy(false);
  };
  const save = async () => {
    setBusy(true); setErr('');
    try { const r = await api('/api/admin/outreach', { action: 'create', name, subject, body, filters }); onCreated(r.id); } catch (e: any) { setErr(e.message); }
    setBusy(false);
  };

  return (
    <div className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-900 p-4">
      <h2 className="text-lg font-bold text-white">New campaign</h2>
      <input className={input} placeholder="Campaign name (only you see it), e.g. Painters, Gallatin" value={name} onChange={(e) => setName(e.target.value)} />
      <div className="grid gap-4 md:grid-cols-2">
        <MultiPick label="Trades" options={options.trades} value={trades} onChange={setTrades} />
        <MultiPick label="Cities" options={options.cities} value={cities} onChange={setCities} />
      </div>
      <div>
        <p className="mb-1 text-xs font-bold uppercase tracking-wide text-zinc-400">How you've handled them</p>
        <div className="flex flex-wrap gap-2">
          {TARGETABLE_STATUSES.map((s) => (
            <label key={s} className="flex items-center gap-2 rounded-lg border border-zinc-700 px-3 py-1.5 text-sm text-zinc-200">
              <input type="checkbox" checked={statuses.includes(s)} onChange={(e) => setStatuses(e.target.checked ? [...statuses, s] : statuses.filter((x) => x !== s))} />
              {STATUS_LABEL[s]}
            </label>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-4 text-sm text-zinc-200">
        <label className="flex items-center gap-2"><input type="checkbox" checked={skipInvited} onChange={(e) => setSkipInvited(e.target.checked)} /> Skip anyone marked Already Invited</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={skipEmailedBefore} onChange={(e) => setSkipEmailedBefore(e.target.checked)} /> Skip anyone emailed by an earlier campaign</label>
        <label className="flex items-center gap-2">Up to <input type="number" min={1} max={500} className={`${input} w-20`} value={limit} onChange={(e) => setLimit(Number(e.target.value) || 1)} /> people</label>
      </div>
      <p className="text-xs text-zinc-400">Members, applicants, anyone marked Not interested or Do not contact, and anyone who unsubscribed are always left out.</p>
      <input className={input} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" />
      <textarea className={`${input} min-h-[220px]`} value={body} onChange={(e) => setBody(e.target.value)} />
      <p className="text-xs text-zinc-400">
        Fill-ins: {MERGE_FIELDS.map((f) => `{${f}}`).join(' ')}. Your sign-off, the postal address and an unsubscribe link are added automatically.
      </p>
      {err && <p className="text-sm text-red-400">{err}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <button className={`${btn} border border-zinc-600 text-zinc-100 hover:bg-zinc-800`} disabled={busy} onClick={check}>Check who gets it</button>
        <button className={`${btn} bg-[#F06000] text-white hover:bg-orange-600`} disabled={busy || !subject.trim() || !body.trim()} onClick={save}>Save draft</button>
        {count && <span className="text-sm text-zinc-200">{count.count} people would get this.</span>}
      </div>
      {count && <Skipped skipped={count.skipped} />}
    </div>
  );
}

function CampaignView({ id, onBack }: { id: string; onBack: () => void }) {
  const [d, setD] = useState<Detail | null>(null);
  const [err, setErr] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState('');
  const [showText, setShowText] = useState(false);

  const load = useCallback(async () => {
    try {
      const j = await api(`/api/admin/outreach?id=${id}`);
      setD(j); setSubject(j.campaign.subject); setBody(j.campaign.body_template);
    } catch (e: any) { setErr(e.message); }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  const act = async (body: any) => {
    setErr('');
    try { await api('/api/admin/outreach', { id, ...body }); await load(); } catch (e: any) { setErr(e.message); }
  };

  const sendAll = async () => {
    setSending(true); setNote(''); setErr('');
    try {
      for (let i = 0; i < 60; i++) {
        const r = await api('/api/admin/outreach/send', { id });
        await load();
        if (r.stopped) { setNote(r.stopped); break; }
        if (!r.remaining) { setNote('All done.'); break; }
      }
    } catch (e: any) { setErr(`${e.message} Nothing is sent twice: press Send again to carry on.`); }
    setSending(false);
  };

  if (!d) return <p className="text-zinc-400">{err || 'Loading...'}</p>;
  const c = d.campaign;
  const drafts = d.messages.filter((m) => m.status === 'draft').length;
  const tally = d.messages.reduce<Counts>((a, m) => ({ ...a, [m.status]: (a[m.status] || 0) + 1 }), {});
  const dirty = subject !== c.subject || body !== c.body_template;

  return (
    <div className="space-y-4">
      <button className="flex items-center gap-1 text-sm text-zinc-300 hover:text-white" onClick={onBack}><ArrowLeft className="h-4 w-4" /> All campaigns</button>
      <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-white">{c.name}</h2>
          <span className="rounded-full bg-zinc-800 px-3 py-1 text-xs font-semibold text-zinc-200">{CAMPAIGN_LABEL[c.status] || c.status}{c.created_by === 'mia' ? ' · drafted by MIA' : ''}</span>
        </div>
        <p className="mt-1 text-sm text-zinc-400">
          {Object.entries(tally).map(([k, v]) => `${v} ${k}`).join(' · ') || 'No recipients'} · Today: {d.today.sent} of {d.today.limit} outreach emails sent
        </p>
        {err && <p className="mt-2 text-sm text-red-400">{err}</p>}
        {note && <p className="mt-2 text-sm text-emerald-400">{note}</p>}

        {c.status === 'draft' && (
          <div className="mt-4 space-y-3">
            <input className={input} value={subject} onChange={(e) => setSubject(e.target.value)} />
            <textarea className={`${input} min-h-[200px]`} value={body} onChange={(e) => setBody(e.target.value)} />
            {d.unknownFields.length > 0 && (
              <p className="flex items-center gap-2 text-sm text-amber-300"><AlertTriangle className="h-4 w-4" /> These fill-ins won't work: {d.unknownFields.map((f) => `{${f}}`).join(', ')}</p>
            )}
            {dirty && <button className={`${btn} border border-zinc-600 text-zinc-100 hover:bg-zinc-800`} onClick={() => act({ action: 'update', subject, body })}>Save changes</button>}
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-3">
          {c.status === 'draft' && !dirty && drafts > 0 && d.unknownFields.length === 0 && !confirming && (
            <button className={`${btn} bg-[#F06000] text-white hover:bg-orange-600`} onClick={() => setConfirming(true)}><Check className="mr-1 inline h-4 w-4" />Approve and send to {drafts}</button>
          )}
          {confirming && (
            <>
              <button className={`${btn} bg-[#F06000] text-white hover:bg-orange-600`} onClick={async () => { setConfirming(false); await act({ action: 'approve', expected: drafts }); await sendAll(); }}>
                Yes, send {drafts} emails now
              </button>
              <button className={`${btn} border border-zinc-600 text-zinc-100`} onClick={() => setConfirming(false)}>Not yet</button>
            </>
          )}
          {c.status === 'sending' && (
            <button className={`${btn} bg-[#F06000] text-white hover:bg-orange-600`} disabled={sending} onClick={sendAll}><Send className="mr-1 inline h-4 w-4" />{sending ? 'Sending...' : `Send the ${tally.queued || 0} queued`}</button>
          )}
          {(tally.failed || 0) > 0 && !sending && (
            <button className={`${btn} border border-zinc-600 text-zinc-100`} onClick={() => act({ action: 'retry' })}><RefreshCw className="mr-1 inline h-4 w-4" />Retry {tally.failed} failed</button>
          )}
          {['draft', 'sending'].includes(c.status) && !sending && (
            <button className={`${btn} border border-red-800 text-red-300 hover:bg-red-950`} onClick={() => act({ action: 'cancel' })}>Cancel campaign</button>
          )}
        </div>
      </div>

      {d.preview && (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm text-zinc-300">Preview as sent to {d.preview.to}{dirty ? ' (save changes to update)' : ''}</p>
            <button className="text-sm font-semibold text-[#F06000]" onClick={() => setShowText(!showText)}>{showText ? 'Show designed version' : 'Show plain-text version'}</button>
          </div>
          {showText ? (
            <pre className="whitespace-pre-wrap rounded-lg bg-white p-4 text-sm text-zinc-900">{`Subject: ${d.preview.subject}\n\n${d.preview.text}`}</pre>
          ) : (
            <iframe title="Email preview" sandbox="" srcDoc={d.preview.html} className="h-[640px] w-full rounded-lg bg-white" />
          )}
        </div>
      )}

      <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
        <p className="mb-2 text-sm font-semibold text-white">Recipients ({d.messages.length})</p>
        <div className="divide-y divide-zinc-800">
          {d.messages.map((m) => (
            <div key={m.id} className="flex items-center justify-between gap-2 py-2 text-sm">
              <div className="min-w-0">
                <p className="truncate text-zinc-100">{m.company || m.to_name || m.to_email}</p>
                <p className="truncate text-xs text-zinc-400">{[m.to_name, m.to_email].filter(Boolean).join(' · ')}{m.error ? ` · ${m.error}` : ''}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className={`text-xs ${m.status === 'sent' ? 'text-emerald-400' : m.status === 'failed' ? 'text-red-400' : 'text-zinc-400'}`}>{m.status}</span>
                {c.status === 'draft' && (
                  <button aria-label="Remove" className="text-zinc-500 hover:text-red-400" onClick={() => act({ action: 'remove', message_id: m.id })}><Trash2 className="h-4 w-4" /></button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function OutreachPage() {
  const [data, setData] = useState<{ campaigns: Campaign[]; today: { sent: number; limit: number }; options: { trades: string[]; cities: string[] } } | null>(null);
  const [err, setErr] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    try { setData(await api('/api/admin/outreach')); } catch (e: any) { setErr(e.message); }
  }, []);
  useEffect(() => { load(); }, [load]);

  return (
    <div className="min-h-screen bg-zinc-950 px-4 py-6 text-white md:px-8">
      <div className="mx-auto max-w-4xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link href="/admin/crm" className="text-sm text-zinc-400 hover:text-white">← Admin</Link>
            <h1 className="mt-1 flex items-center gap-2 text-2xl font-extrabold"><Mail className="h-6 w-6 text-[#F06000]" /> Outreach</h1>
            <p className="text-sm text-zinc-400">Recruiting emails to the Contractor Database. Nothing goes out until you approve the batch.</p>
          </div>
          {data && <p className="text-sm text-zinc-300">Today: {data.today.sent} of {data.today.limit} sent</p>}
        </div>
        {err && <p className="text-sm text-red-400">{err}</p>}

        {open ? (
          <CampaignView id={open} onBack={() => { setOpen(null); load(); }} />
        ) : (
          <>
            {creating && data ? (
              <NewCampaign options={data.options} onCreated={(id) => { setCreating(false); setOpen(id); }} />
            ) : (
              <button className={`${btn} bg-[#F06000] text-white hover:bg-orange-600`} onClick={() => setCreating(true)}>New campaign</button>
            )}
            <p className="text-sm text-zinc-400">Tip: ask MIA to draft one, e.g. "Draft an outreach email to painters in Gallatin who haven't been contacted." Her drafts show up here for you to approve.</p>
            <div className="space-y-2">
              {data?.campaigns.map((c) => (
                <button key={c.id} onClick={() => setOpen(c.id)} className="block w-full rounded-xl border border-zinc-800 bg-zinc-900 p-4 text-left hover:border-zinc-600">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-white">{c.name}</p>
                    <span className="text-xs text-zinc-300">{CAMPAIGN_LABEL[c.status] || c.status}{c.created_by === 'mia' ? ' · by MIA' : ''}</span>
                  </div>
                  <p className="mt-1 truncate text-sm text-zinc-400">{c.subject}</p>
                  <p className="mt-1 text-xs text-zinc-500">{Object.entries(c.counts).map(([k, v]) => `${v} ${k}`).join(' · ') || 'No recipients'} · {new Date(c.created_at).toLocaleDateString()}</p>
                </button>
              ))}
              {data && !data.campaigns.length && <p className="text-sm text-zinc-500">No campaigns yet.</p>}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
