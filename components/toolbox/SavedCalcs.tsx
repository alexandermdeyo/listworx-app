'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { inputClass } from './ToolParts';
import { FolderOpen, Save, Trash2, Loader as Loader2, CircleCheck as Check } from 'lucide-react';

type Saved = { id: string; name: string; data: any; updated_at: string };

/**
 * Save and reopen this calculator's inputs (signed-in users). Each tool passes
 * its current form and a function that loads a saved one back in.
 */
export default function SavedCalcs<T extends object>({
  tool,
  value,
  onLoad,
  defaultName,
  freeAccount,
}: {
  tool: 'labor-rate' | 'break-even' | 'job-profitability' | 'project-estimating' | 'cleaning-estimator' | 'rental-property' | 'fix-and-flip' | 'home-sale' | 'max-offer' | 'deal-analyzer';
  value: T;
  onLoad: (data: T) => void;
  defaultName?: string;
  /** Free property tools: invite signed-out visitors to make a free account, and keep what they typed while they do. */
  freeAccount?: 'investor' | 'homeowner';
}) {
  const [saved, setSaved] = useState<Saved[] | null>(null);
  const [signedOut, setSignedOut] = useState(false);
  const [current, setCurrent] = useState<Saved | null>(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    const res = await fetch(`/api/toolbox/saved?tool=${tool}`, { cache: 'no-store' });
    if (res.status === 401) {
      setSignedOut(true);
      return;
    }
    if (res.ok) setSaved((await res.json()).saved || []);
  }, [tool]);

  useEffect(() => {
    load();
  }, [load]);

  // Back from signing up: put their numbers back on the page.
  const draftKey = `lw-draft-${tool}`;
  useEffect(() => {
    if (!freeAccount) return;
    try {
      const draft = window.sessionStorage.getItem(draftKey);
      if (draft) {
        window.sessionStorage.removeItem(draftKey);
        onLoad(JSON.parse(draft));
      }
    } catch {
      // Storage blocked: they retype it.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const keepDraft = () => {
    try {
      window.sessionStorage.setItem(draftKey, JSON.stringify(value));
    } catch {
      // Same as above.
    }
  };

  const save = async (asNew: boolean) => {
    const n = (name || current?.name || defaultName || '').trim();
    if (!n) {
      setMsg('Give it a name first.');
      return;
    }
    setBusy(true);
    setMsg('');
    const res = await fetch('/api/toolbox/saved', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tool, name: n, data: value, id: asNew ? undefined : current?.id }),
    });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setMsg(d.error || 'Could not save.');
      return;
    }
    setMsg('Saved.');
    setCurrent({ id: d.id, name: n, data: value, updated_at: new Date().toISOString() });
    setName('');
    load();
  };

  const remove = async (id: string) => {
    if (!confirm('Delete this saved calculation?')) return;
    await fetch(`/api/toolbox/saved?id=${id}`, { method: 'DELETE' });
    if (current?.id === id) setCurrent(null);
    load();
  };

  if (signedOut && freeAccount) {
    const back = encodeURIComponent(`/tools/${tool}`);
    return (
      <div className="no-print flex flex-col gap-3 rounded-xl border border-lw-rust/40 bg-lw-rust/10 p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-white/80">
          <strong className="text-white">Save this property with a free account.</strong> Come back to it, change the numbers, and keep every one you look at in one place.
        </p>
        <span className="flex shrink-0 items-center gap-4 text-sm font-semibold">
          <Link href={`/signup?for=${freeAccount}&redirect=${back}`} onClick={keepDraft} className="rounded-lg bg-lw-rust px-4 py-2.5 text-white hover:bg-lw-rust-hover">Create free account</Link>
          <Link href={`/login?redirect=${back}`} onClick={keepDraft} className="text-white underline underline-offset-2 hover:text-lw-rust">Sign in</Link>
        </span>
      </div>
    );
  }

  if (signedOut) {
    return (
      <p className="no-print rounded-xl border border-mailer-border bg-mailer-card/40 px-4 py-3 text-sm text-white/70">
        <Link href="/login" className="font-semibold text-lw-rust hover:underline">Sign in</Link> to save this calculation and come back to it later.
      </p>
    );
  }

  return (
    <div className="no-print rounded-xl border border-mailer-border bg-mailer-card/40 p-4">
      <div className="flex flex-wrap items-end gap-2">
        <label className="min-w-[180px] flex-1">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-white/60">
            {current ? `Saved as "${current.name}"` : 'Save this calculation'}
          </span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            placeholder={current ? 'New name (optional)' : defaultName || 'Name, e.g. Smith kitchen'}
            className={`${inputClass} !h-10 !text-sm`}
          />
        </label>
        <button onClick={() => save(!current)} disabled={busy} className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-lw-rust px-3 py-2 text-sm font-semibold text-white hover:bg-lw-rust-hover disabled:opacity-60">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} {current ? 'Update' : 'Save'}
        </button>
        {current && (
          <button onClick={() => save(true)} disabled={busy} className="rounded-lg border border-mailer-border px-3 py-2 text-sm text-white/80 hover:border-lw-rust">
            Save as new
          </button>
        )}
      </div>
      {msg && (
        <p className="mt-2 flex items-center gap-1.5 text-sm text-white/70">
          {msg === 'Saved.' && <Check className="h-4 w-4 text-emerald-400" />} {msg}
        </p>
      )}
      {saved && saved.length > 0 && (
        <details className="mt-3">
          <summary className="flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-white/80">
            <FolderOpen className="h-4 w-4 text-lw-rust" /> Open a saved calculation ({saved.length})
          </summary>
          <ul className="mt-2 divide-y divide-mailer-border/60">
            {saved.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                <button
                  onClick={() => {
                    onLoad(s.data as T);
                    setCurrent(s);
                    setMsg(`Opened "${s.name}".`);
                  }}
                  className="min-w-0 flex-1 truncate text-left text-white hover:text-lw-rust"
                >
                  {s.name} <span className="text-white/40">· {new Date(s.updated_at).toLocaleDateString()}</span>
                </button>
                <button onClick={() => remove(s.id)} className="p-1 text-white/40 hover:text-red-400" aria-label={`Delete ${s.name}`}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
