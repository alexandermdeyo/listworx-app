'use client';

// Shared chat panel for MIA (My IronClad Assistant).

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowUp, Check, Copy, Loader2, RotateCcw } from 'lucide-react';
import MiaAvatar, { MiaWordmark } from '@/components/assistant/MiaAvatar';
import { authFetch } from '@/lib/auth-fetch';
import ChatText from '@/components/assistant/ChatText';

type Msg = { role: 'user' | 'assistant'; content: string };

function CopyReply({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
      className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}

export type Starter = { label: string; prompt: string };

/**
 * The Assistant chat panel, shared by the contractor dashboard and admin.
 * The endpoint decides who is asking and what the assistant knows; this only renders.
 */
export default function AssistantChat({
  endpoint,
  starters,
  backHref,
  backLabel,
  intro,
  footnote,
  signedOutText,
  subtitle = 'My IronClad Assistant',
  introText,
  introKey,
}: {
  endpoint: string;
  starters: Starter[];
  backHref: string;
  backLabel: string;
  intro: string;
  footnote: string;
  signedOutText: string;
  subtitle?: string;
  /** MIA's one-time self-introduction, shown in the thread the first time this panel opens. */
  introText?: string;
  introKey?: string;
}) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [used, setUsed] = useState<number | null>(null);
  const [signedOut, setSignedOut] = useState(false);
  const [showIntro, setShowIntro] = useState(false);

  // MIA introduces herself once (per browser). Display only: it is never sent to her as chat history.
  useEffect(() => {
    if (!introText || !introKey) return;
    try {
      if (!window.localStorage.getItem(introKey)) {
        setShowIntro(true);
        window.localStorage.setItem(introKey, new Date().toISOString());
      }
    } catch {
      setShowIntro(true);
    }
  }, [introText, introKey]);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    authFetch(endpoint).then(async (r) => {
      if (r.status === 401 || r.status === 403) return setSignedOut(true);
      const j = await r.json().catch(() => ({}));
      if (r.ok) setUsed(j.used ?? 0);
    });
  }, [endpoint]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages, busy]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || busy) return;
    const next = [...messages, { role: 'user' as const, content }];
    setMessages(next);
    setDraft('');
    setError('');
    setBusy(true);
    try {
      const r = await authFetch(endpoint, { method: 'POST', body: JSON.stringify({ messages: next }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        setError(j.error || 'Something went wrong. Please try again.');
        setMessages(messages);
        setDraft(content);
      } else {
        setMessages([...next, { role: 'assistant', content: j.reply }]);
        if (typeof j.used === 'number') setUsed(j.used);
      }
    } catch {
      setError('Could not reach ListWorx. Check your connection and try again.');
      setMessages(messages);
      setDraft(content);
    } finally {
      setBusy(false);
    }
  }

  function applyStarter(prompt: string) {
    setDraft(prompt);
    requestAnimationFrame(() => {
      const el = inputRef.current;
      if (el) { el.focus(); el.setSelectionRange(prompt.length, prompt.length); }
    });
  }

  return (
    <div className="flex min-h-screen flex-col bg-brand-navy-deep text-white">
      <header className="border-b border-lw-dark-border px-4 py-4">
        <div className="mx-auto flex max-w-3xl items-start justify-between gap-4">
          <div>
            <Link href={backHref} className="text-sm text-zinc-400 hover:text-white">← {backLabel}</Link>
            <div className="mt-3"><MiaWordmark subtitle={subtitle} /></div>
            <p className="mt-3 text-sm text-zinc-400">{intro}</p>
          </div>
          <div className="shrink-0 text-right">
            {used !== null && <p className="text-xs text-zinc-400"><span className="text-base font-semibold text-white">{used}</span> MIA {used === 1 ? 'answer' : 'answers'} this month</p>}
            {messages.length > 0 && (
              <button type="button" onClick={() => { setMessages([]); setError(''); }} className="mt-2 inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-white">
                <RotateCcw className="h-3.5 w-3.5" /> New chat
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 px-4 py-6">
        <div className="mx-auto max-w-3xl space-y-4">
          {signedOut && <p className="text-red-400">{signedOutText}</p>}

          {!messages.length && !signedOut && (
            <div className="rounded-xl border border-lw-dark-border bg-brand-navy p-5">
              <p className="font-semibold">What can MIA help with?</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {starters.map((s) => (
                  <button key={s.label} type="button" onClick={() => applyStarter(s.prompt)} className="rounded-full border border-lw-dark-border px-3 py-1.5 text-sm text-zinc-200 hover:border-[#F06000] hover:text-white">
                    {s.label}
                  </button>
                ))}
              </div>
              <p className="mt-4 text-xs text-zinc-500">{footnote}</p>
            </div>
          )}

          {showIntro && introText && (
            <div className="flex items-start justify-start gap-2">
              <MiaAvatar size={32} />
              <div className="max-w-[85%] rounded-2xl border border-lw-dark-border bg-brand-navy px-4 py-3 text-[15px] text-zinc-100">
                <p className="mb-1 text-xs font-bold uppercase tracking-wide text-[#F06000]">MIA</p>
                {introText}
              </div>
            </div>
          )}

          {messages.map((m, i) =>
            m.role === 'user' ? (
              <div key={i} className="flex justify-end">
                <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl bg-[#F06000] px-4 py-3 text-[15px] text-white">{m.content}</div>
              </div>
            ) : (
              <div key={i} className="flex items-start justify-start gap-2">
                <MiaAvatar size={32} />
                <div className="min-w-0 max-w-[85%] rounded-2xl border border-lw-dark-border bg-brand-navy px-4 py-3 text-[15px] text-zinc-100">
                  <ChatText text={m.content} />
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-white/10 pt-2">
                    <span className="text-xs font-semibold text-[#F06000]">Drafted by MIA</span>
                    <CopyReply text={m.content} />
                  </div>
                </div>
              </div>
            ),
          )}

          {busy && (
            <div className="flex items-start justify-start gap-2">
              <MiaAvatar size={32} />
              <div className="inline-flex items-center gap-2 rounded-2xl border border-lw-dark-border bg-brand-navy px-4 py-3 text-sm text-zinc-400">
                <Loader2 className="h-4 w-4 animate-spin text-[#F06000]" /> MIA is working on it…
              </div>
            </div>
          )}
          {error && <p className="text-sm text-red-400">{error}</p>}
          <div ref={endRef} />
        </div>
      </main>

      <form
        onSubmit={(e) => { e.preventDefault(); send(draft); }}
        className="sticky bottom-0 border-t border-lw-dark-border bg-brand-navy-deep px-4 py-3"
      >
        <div className="mx-auto flex max-w-3xl items-end gap-2">
          <label htmlFor="assistant-input" className="sr-only">Message MIA</label>
          <textarea
            id="assistant-input"
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(draft); } }}
            rows={Math.min(6, Math.max(1, draft.split('\n').length))}
            placeholder="Ask MIA a question or describe what you need written…"
            disabled={signedOut}
            className="min-h-[44px] flex-1 resize-none rounded-xl border border-lw-dark-border bg-brand-navy px-3 py-2.5 text-[16px] text-white placeholder:text-zinc-500 focus:border-[#F06000] focus:outline-none"
          />
          <button type="submit" disabled={busy || !draft.trim() || signedOut} aria-label="Ask MIA" title="Ask MIA" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F06000] disabled:opacity-40">
            <ArrowUp className="h-5 w-5" />
          </button>
        </div>
      </form>
    </div>
  );
}
