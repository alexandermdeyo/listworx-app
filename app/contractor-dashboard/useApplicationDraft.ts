'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { authFetch } from '@/lib/auth-fetch';
import { cleanDraft, newestDraft, type ApplicationDraft } from '@/lib/application-draft';
import type { ApplicationFormState } from './types';

const URL_PATH = '/api/contractor/application-draft';
const SAVE_DELAY = 800;

export type DraftStatus = 'idle' | 'saving' | 'saved' | 'device-only';

/**
 * Saves the application while it is being filled in: to the device on every
 * change, and to the contractor's account right after. Puts it all back,
 * on any device, when they return.
 */
export function useApplicationDraft(opts: {
  enabled: boolean;
  userId: string;
  form: ApplicationFormState;
  step: number;
  onRestore: (draft: ApplicationDraft) => void;
}) {
  const { enabled, userId, form, step } = opts;
  const key = `lw_application_draft_${userId}`;
  const [ready, setReady] = useState(!enabled);
  const [status, setStatus] = useState<DraftStatus>('idle');
  const onRestoreRef = useRef(opts.onRestore);
  onRestoreRef.current = opts.onRestore;
  const lastContent = useRef<string | null>(null);
  const pending = useRef<ApplicationDraft | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sending = useRef<Promise<void> | null>(null);
  const stopped = useRef(!enabled);
  const flushRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    (async () => {
      let local: ApplicationDraft | null = null;
      try { local = cleanDraft(JSON.parse(localStorage.getItem(key) || 'null')); } catch { /* storage blocked */ }
      // Never hold the form up on a weak signal.
      const remote = await Promise.race([
        authFetch(URL_PATH, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((j) => cleanDraft(j?.draft)).catch(() => null),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 5000)),
      ]);
      if (cancelled) return;
      const draft = newestDraft(local, remote);
      if (draft) {
        onRestoreRef.current(draft);
        setStatus('saved');
        // Answers typed without signal are only on this device. Send them up now.
        if (draft === local && draft.savedAt !== remote?.savedAt) {
          pending.current = draft;
          void flushRef.current();
        }
      }
      setReady(true);
    })();
    return () => { cancelled = true; };
  }, [enabled, key]);

  // One save at a time, always ending on the latest answers.
  const flush = useCallback(async () => {
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    if (sending.current) return sending.current;
    sending.current = (async () => {
      while (pending.current && !stopped.current) {
        const draft = pending.current;
        pending.current = null;
        setStatus('saving');
        const ok = await authFetch(URL_PATH, { method: 'POST', body: JSON.stringify(draft) }).then((r) => r.ok).catch(() => false);
        if (!ok) {
          pending.current = pending.current || draft;
          setStatus('device-only');
          return;
        }
        if (!pending.current) setStatus('saved');
      }
    })().finally(() => { sending.current = null; });
    return sending.current;
  }, []);
  flushRef.current = flush;

  useEffect(() => {
    if (!enabled || !ready || stopped.current) return;
    const content = JSON.stringify({ form, step });
    if (lastContent.current === null || lastContent.current === content) {
      lastContent.current = content;
      return;
    }
    lastContent.current = content;
    const draft = cleanDraft({ form, step, savedAt: new Date().toISOString() });
    if (!draft) return;
    pending.current = draft;
    try { localStorage.setItem(key, JSON.stringify(draft)); } catch { /* storage blocked */ }
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => { void flush(); }, SAVE_DELAY);
  }, [enabled, ready, form, step, key, flush]);

  // Switching apps, locking the phone, closing the tab, or getting signal back.
  useEffect(() => {
    if (!enabled) return;
    const save = () => {
      if (!pending.current || stopped.current) return;
      if (document.visibilityState === 'hidden') {
        // keepalive lets this finish after the page is gone. Cookies carry the sign-in.
        void fetch(URL_PATH, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(pending.current), keepalive: true }).catch(() => {});
      } else {
        void flush();
      }
    };
    document.addEventListener('visibilitychange', save);
    window.addEventListener('pagehide', save);
    window.addEventListener('online', save);
    return () => {
      document.removeEventListener('visibilitychange', save);
      window.removeEventListener('pagehide', save);
      window.removeEventListener('online', save);
    };
  }, [enabled, flush]);

  /** Call once the application is safely in. */
  const clear = useCallback(async () => {
    stopped.current = true;
    pending.current = null;
    if (timer.current) clearTimeout(timer.current);
    try { localStorage.removeItem(key); } catch { /* storage blocked */ }
    if (sending.current) await sending.current.catch(() => {});
    if (enabled) await authFetch(URL_PATH, { method: 'DELETE' }).catch(() => {});
  }, [enabled, key]);

  return { ready, status, clear };
}
