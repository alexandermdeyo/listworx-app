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
}: {
  tool: 'labor-rate' | 'break-even' | 'job-profitability' | 'project-estimating' | 'cleaning-estimator';
  value: T;
  onLoad: (data: T) => void;
  defaultName?: string;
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
