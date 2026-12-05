'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowUp, Check, Copy, Loader2, RotateCcw, Sparkles } from 'lucide-react';
import { authFetch } from '@/lib/auth-fetch';
import ChatText from '@/components/assistant/ChatText';

type Msg = { role: 'user' | 'assistant'; content: string };

const STARTERS = [
  { label: 'Draft an email', prompt: 'Help me write an email to a customer. Here is the situation: ' },
  { label: 'Reply to a customer text', prompt: 'A customer texted me this. Help me write a short, professional reply:\n\n' },
  { label: 'Write a social caption', prompt: 'Write a Facebook and Instagram caption for a job I just finished. The job was: ' },
  { label: 'Respond to a review', prompt: 'Help me respond to this review on Google:\n\n' },
  { label: 'What does an employee really cost me?', prompt: 'Walk me through what one employee really costs me per billable hour. My numbers: wage $__ an hour, ' },
  { label: 'Price a job', prompt: 'Help me check my price on a job. Here are the details: ' },
];

function CopyReply({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
      className="mt-2 inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}

export default function AssistantPage() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [used, setUsed] = useState<number | null>(null);
  const [signedOut, setSignedOut] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    authFetch('/api/contractor/assistant').then(async (r) => {
      if (r.status === 401) return setSignedOut(true);
      const j = await r.json().catch(() => ({}));
      if (r.ok) setUsed(j.used ?? 0);
    });
  }, []);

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
      const r = await authFetch('/api/contractor/assistant', { method: 'POST', body: JSON.stringify({ messages: next }) });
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
            <Link href="/contractor-dashboard" className="text-sm text-zinc-400 hover:text-white">← Dashboard</Link>
            <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold"><Sparkles className="h-5 w-5 text-[#C65A1E]" /> Assistant</h1>
            <p className="mt-1 text-sm text-zinc-400">Drafts emails, texts, captions and review replies, and answers business questions from the Contractor Business Playbook. It never sends or posts anything. You review and send.</p>
          </div>
          <div className="shrink-0 text-right">
            {used !== null && <p className="text-xs text-zinc-400"><span className="text-base font-semibold text-white">{used}</span> {used === 1 ? 'answer' : 'answers'} this month</p>}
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
          {signedOut && <p className="text-red-400">Sign in with your contractor account to use the Assistant.</p>}

          {!messages.length && !signedOut && (
            <div className="rounded-xl border border-lw-dark-border bg-brand-navy p-5">
              <p className="font-semibold">What can I help with?</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {STARTERS.map((s) => (
                  <button key={s.label} type="button" onClick={() => applyStarter(s.prompt)} className="rounded-full border border-lw-dark-border px-3 py-1.5 text-sm text-zinc-200 hover:border-[#C65A1E] hover:text-white">
                    {s.label}
                  </button>
                ))}
              </div>
              <p className="mt-4 text-xs text-zinc-500">For legal, tax or licensing questions it gives general information only. Confirm with your own attorney, accountant or licensing board. Don&apos;t paste Social Security numbers or bank details.</p>
            </div>
          )}

          {messages.map((m, i) => (
            <div key={i} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
              <div className={`max-w-[88%] rounded-2xl px-4 py-3 text-[15px] ${m.role === 'user' ? 'whitespace-pre-wrap bg-[#C65A1E] text-white' : 'border border-lw-dark-border bg-brand-navy text-zinc-100'}`}>
                {m.role === 'assistant' ? (<><ChatText text={m.content} /><CopyReply text={m.content} /></>) : m.content}
              </div>
            </div>
          ))}

          {busy && (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-2 rounded-2xl border border-lw-dark-border bg-brand-navy px-4 py-3 text-sm text-zinc-400">
                <Loader2 className="h-4 w-4 animate-spin text-[#C65A1E]" /> Writing…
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
          <label htmlFor="assistant-input" className="sr-only">Message the Assistant</label>
          <textarea
            id="assistant-input"
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(draft); } }}
            rows={Math.min(6, Math.max(1, draft.split('\n').length))}
            placeholder="Ask a question or describe what you need written…"
            disabled={signedOut}
            className="min-h-[44px] flex-1 resize-none rounded-xl border border-lw-dark-border bg-brand-navy px-3 py-2.5 text-[16px] text-white placeholder:text-zinc-500 focus:border-[#C65A1E] focus:outline-none"
          />
          <button type="submit" disabled={busy || !draft.trim() || signedOut} aria-label="Send" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#C65A1E] disabled:opacity-40">
            <ArrowUp className="h-5 w-5" />
          </button>
        </div>
      </form>
    </div>
  );
}
