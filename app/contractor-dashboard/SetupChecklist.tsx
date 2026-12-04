'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase-browser';
import type { ChecklistItem, ChecklistTarget } from '@/lib/onboarding-checklist';
import { ArrowRight, CircleCheck as CheckCircle2, Circle, Lock, Loader as Loader2 } from 'lucide-react';

type Checklist = { items: ChecklistItem[]; percent: number; allComplete: boolean };

/** Shared by the checklist and the "confirm" controls elsewhere on the dashboard. */
export async function onboardingRequest(method: 'GET' | 'POST', action?: string, extra?: Record<string, unknown>): Promise<Checklist> {
  const { data } = await createClient().auth.getSession();
  const token = data.session?.access_token;
  const res = await fetch('/api/contractor/onboarding', {
    method,
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: method === 'POST' ? JSON.stringify({ action, ...(extra || {}) }) : undefined,
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body?.error || 'Could not load your setup checklist.');
  return body as Checklist;
}

export default function SetupChecklist({
  onNavigate,
  refreshKey,
}: {
  onNavigate: (target: ChecklistTarget) => void;
  /** Changes whenever the profile changes, so the checklist re-reads. */
  refreshKey?: string;
}) {
  const [checklist, setChecklist] = useState<Checklist | null>(null);
  const [error, setError] = useState('');
  const [savingBadge, setSavingBadge] = useState(false);

  useEffect(() => {
    let live = true;
    onboardingRequest('GET')
      .then((c) => live && (setChecklist(c), setError('')))
      .catch((e) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [refreshKey]);

  async function toggleBadge(checked: boolean) {
    setSavingBadge(true);
    setError('');
    try {
      setChecklist(await onboardingRequest('POST', checked ? 'confirm_badge' : 'unconfirm_badge'));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSavingBadge(false);
    }
  }

  if (!checklist) {
    return error ? null : (
      <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white p-4 text-sm text-gray-500 shadow-sm">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading your setup checklist…
      </div>
    );
  }

  if (checklist.allComplete) {
    return (
      <div id="setup-checklist" className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
        Profile complete
      </div>
    );
  }

  const onlyLockedLeft = checklist.items.every((i) => i.complete || i.locked);

  return (
    <section id="setup-checklist" className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Finish setting up your profile</h2>
          <p className="text-sm text-gray-500">
            {onlyLockedLeft
              ? 'You’ve done everything you can for now. The website badge unlocks once ListWorx approves your account.'
              : 'A complete profile builds trust with homeowners and realtors.'}
          </p>
        </div>
        <p className="text-2xl font-extrabold text-lw-rust" aria-label={`${checklist.percent} percent complete`}>
          {checklist.percent}%
        </p>
      </div>

      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-gray-100" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={checklist.percent}>
        <div className="h-full rounded-full bg-lw-rust transition-all" style={{ width: `${checklist.percent}%` }} />
      </div>

      <ul className="mt-4 divide-y divide-gray-100">
        {checklist.items.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center gap-3 py-3">
            {item.id === 'badge' && !item.locked ? (
              <input
                type="checkbox"
                aria-label="I added the website badge to my website"
                className="h-5 w-5 cursor-pointer accent-[#F26A21]"
                checked={item.complete}
                disabled={savingBadge}
                onChange={(e) => toggleBadge(e.target.checked)}
              />
            ) : item.complete ? (
              <CheckCircle2 className="h-5 w-5 flex-shrink-0 text-emerald-600" />
            ) : item.locked ? (
              <Lock className="h-5 w-5 flex-shrink-0 text-gray-300" />
            ) : (
              <Circle className="h-5 w-5 flex-shrink-0 text-gray-300" />
            )}

            <div className="min-w-0 flex-1">
              <p className={`text-sm font-medium ${item.complete ? 'text-gray-400 line-through' : item.locked ? 'text-gray-400' : 'text-gray-900'}`}>
                {item.label}
              </p>
              {item.locked && item.lockedReason && <p className="text-xs text-gray-400">{item.lockedReason}</p>}
              {!item.complete && item.missing.length > 0 && <p className="text-xs text-gray-500">Still needed: {item.missing.join(', ')}</p>}
              {item.id === 'badge' && !item.locked && !item.complete && (
                <p className="text-xs text-gray-500">Check this box once the badge is on your website.</p>
              )}
            </div>

            {!item.locked && !(item.complete && item.id !== 'badge') && (
              <button
                type="button"
                onClick={() => onNavigate(item.target)}
                className="inline-flex items-center gap-1 text-sm font-semibold text-lw-rust hover:underline"
              >
                {item.id === 'badge' ? 'Get the badge' : 'Go'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </li>
        ))}
      </ul>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </section>
  );
}
