'use client';

import { useEffect, useState } from 'react';
import { Loader as Loader2, Mail, Trash2, CircleCheck as Check, X } from 'lucide-react';

type Login = { userId: string; email: string; name: string; addedAt: string };

/** Admin: who can sign in to this partner's dashboard, and invite a new login. */
export function PartnerLogins({ partnerId, token }: { partnerId: string; token: string }) {
  const [logins, setLogins] = useState<Login[] | null>(null);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  const load = async () => {
    const res = await fetch(`/api/admin/partner-logins?partnerId=${partnerId}`, { headers, cache: 'no-store' });
    setLogins(res.ok ? (await res.json()).logins : []);
  };
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [partnerId]);

  const invite = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch('/api/admin/partner-logins', { method: 'POST', headers, body: JSON.stringify({ partnerId, email, name }) });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || 'Could not invite.');
      setMsg({ ok: true, text: body.warning || body.message });
      setEmail('');
      setName('');
      await load();
    } catch (err: any) {
      setMsg({ ok: false, text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (userId: string) => {
    if (!confirm('Remove this login’s access to the partner dashboard?')) return;
    await fetch(`/api/admin/partner-logins?partnerId=${partnerId}&userId=${userId}`, { method: 'DELETE', headers });
    await load();
  };

  return (
    <div className="mt-4 rounded-xl border border-lw-dark-border/60 bg-lw-dark-surface/40 p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-400">Partner dashboard logins</p>
      {logins === null ? (
        <Loader2 className="mt-2 h-4 w-4 animate-spin text-zinc-500" />
      ) : logins.length === 0 ? (
        <p className="mt-2 text-sm text-zinc-500">No logins yet. Invite their contact so they can see their click counts.</p>
      ) : (
        <ul className="mt-2 space-y-1.5">
          {logins.map((l) => (
            <li key={l.userId} className="flex items-center justify-between gap-2 text-sm text-zinc-300">
              <span>
                {l.name ? `${l.name} · ` : ''}
                {l.email}
              </span>
              <button onClick={() => remove(l.userId)} className="p-1 text-zinc-500 hover:text-red-400" title="Remove access">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Contact name" className="min-w-[140px] flex-1 rounded-lg border border-lw-dark-border bg-lw-dark-surface px-3 py-2 text-sm text-white placeholder:text-zinc-500" />
        <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="contact@business.com" className="min-w-[200px] flex-[2] rounded-lg border border-lw-dark-border bg-lw-dark-surface px-3 py-2 text-sm text-white placeholder:text-zinc-500" />
        <button onClick={invite} disabled={busy || !email} className="inline-flex items-center gap-2 rounded-lg bg-lw-rust px-3 py-2 text-sm font-semibold text-white hover:bg-lw-rust-hover disabled:opacity-50">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />} Invite
        </button>
      </div>
      {msg && <p className={`mt-2 text-sm ${msg.ok ? 'text-emerald-400' : 'text-red-400'}`}>{msg.text}</p>}
      <p className="mt-2 text-xs text-zinc-500">They get an email with a sign-in link. No password. Later they sign in at listworx.co/partner-portal.</p>
    </div>
  );
}

type Edit = { id: string; partner_id: string; partner_name: string; changes: Record<string, string | null>; created_at: string };

const LABELS: Record<string, string> = {
  description: 'Description', link_url: 'Website', member_perk: 'Member perk', perk_code: 'Discount code',
  contact_name: 'Contact name', contact_email: 'Contact email', logo_url: 'Logo',
};

/** Admin: changes partners sent from their dashboard, waiting for approval. */
export function PendingPartnerEdits({ token, onApplied }: { token: string; onApplied: () => void }) {
  const [edits, setEdits] = useState<Edit[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  const load = async () => {
    const res = await fetch('/api/admin/partner-edits', { headers, cache: 'no-store' });
    if (res.ok) setEdits((await res.json()).edits || []);
  };
  useEffect(() => {
    if (token) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const act = async (id: string, action: 'approve' | 'reject') => {
    const note = action === 'reject' ? prompt('Why not? (the partner sees this)') || '' : '';
    setBusy(id);
    await fetch('/api/admin/partner-edits', { method: 'POST', headers, body: JSON.stringify({ id, action, note }) });
    setBusy(null);
    await load();
    if (action === 'approve') onApplied();
  };

  if (!edits.length) return null;
  return (
    <div className="mb-8 rounded-2xl border border-amber-700/40 bg-amber-950/20 p-5">
      <h2 className="text-sm font-semibold text-amber-300">Partner changes waiting for review ({edits.length})</h2>
      <div className="mt-3 space-y-3">
        {edits.map((e) => (
          <div key={e.id} className="rounded-xl border border-lw-dark-border/60 bg-lw-dark-card p-4">
            <p className="text-sm font-semibold text-white">
              {e.partner_name} <span className="font-normal text-zinc-500">· {new Date(e.created_at).toLocaleDateString()}</span>
            </p>
            <dl className="mt-2 space-y-1.5 text-sm">
              {Object.entries(e.changes).map(([k, v]) => (
                <div key={k} className="flex flex-wrap gap-2">
                  <dt className="w-32 shrink-0 text-zinc-500">{LABELS[k] || k}</dt>
                  <dd className="min-w-0 flex-1 break-words text-zinc-200">
                    {k === 'logo_url' && v ? <img src={v} alt="New logo" className="max-h-12 rounded bg-white p-1" /> : v || <em className="text-zinc-500">(cleared)</em>}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="mt-3 flex gap-2">
              <button onClick={() => act(e.id, 'approve')} disabled={busy === e.id} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50">
                <Check className="h-4 w-4" /> Approve and publish
              </button>
              <button onClick={() => act(e.id, 'reject')} disabled={busy === e.id} className="inline-flex items-center gap-1.5 rounded-lg border border-lw-dark-border px-3 py-1.5 text-sm text-zinc-300 hover:text-red-400 disabled:opacity-50">
                <X className="h-4 w-4" /> Decline
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
