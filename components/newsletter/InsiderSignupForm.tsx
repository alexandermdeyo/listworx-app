'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Loader as Loader2, CircleCheck as CheckCircle2, CircleAlert as AlertCircle } from 'lucide-react';
import { NEWSLETTER_ROLES, ROLE_LABELS, type NewsletterRole } from '@/lib/newsletter-roles';

/** The ListWorx Insider signup form (listworx.co/newsletter). Copy from the approved welcome pack. */
export default function InsiderSignupForm({ source = 'newsletter_page' }: { source?: string }) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<NewsletterRole | ''>('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!role) {
      setError('Please choose: Contractor, Realtor, Homeowner, or Property Manager.');
      setStatus('error');
      return;
    }
    setStatus('sending');
    setError('');
    try {
      const res = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name, role, source }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
      setStatus('done');
    } catch (err: any) {
      setError(err.message);
      setStatus('error');
    }
  };

  if (status === 'done') {
    return (
      <div role="status" className="rounded-2xl border-2 border-lw-rust bg-white p-6 text-center md:p-8">
        <CheckCircle2 className="mx-auto h-10 w-10 text-lw-rust" />
        <p className="mt-4 text-2xl font-bold tracking-tight text-mkt-ink">You are on the list.</p>
        <p className="mx-auto mt-3 max-w-md text-mkt-ink/75">
          Your first issue and your welcome gift are on the way to your inbox. Contractors, while you wait: take the free Contractor
          Scorecard at{' '}
          <Link href="/scorecard" className="font-semibold text-lw-rust underline underline-offset-2">
            listworx.co
          </Link>{' '}
          and see where your business stands.
        </p>
      </div>
    );
  }

  const input =
    'w-full rounded-lg border border-zinc-300 bg-white px-4 py-3 text-mkt-ink placeholder:text-mkt-ink/40 focus:border-lw-rust focus:outline-none focus:ring-2 focus:ring-lw-rust/30';

  return (
    <form onSubmit={submit} className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm md:p-8" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block sm:col-span-2">
          <span className="mb-1.5 block text-sm font-semibold text-mkt-ink">
            Email address <span className="text-lw-rust">*</span>
          </span>
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
        </label>
        <label className="block sm:col-span-2">
          <span className="mb-1.5 block text-sm font-semibold text-mkt-ink">
            First name <span className="font-normal text-mkt-ink/50">(optional)</span>
          </span>
          <input type="text" autoComplete="given-name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className={input} />
        </label>
      </div>

      <fieldset className="mt-5">
        <legend className="mb-2 text-sm font-semibold text-mkt-ink">I am a:</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {NEWSLETTER_ROLES.map((r) => (
            <label
              key={r}
              className={`flex cursor-pointer items-center justify-center rounded-lg border-2 px-3 py-2.5 text-center text-sm font-semibold transition ${
                role === r ? 'border-lw-rust bg-lw-rust text-white' : 'border-zinc-200 text-mkt-ink/80 hover:border-lw-rust/60'
              }`}
            >
              <input type="radio" name="role" value={r} checked={role === r} onChange={() => setRole(r)} className="sr-only" />
              {ROLE_LABELS[r]}
            </label>
          ))}
        </div>
      </fieldset>

      {status === 'error' && (
        <p className="mt-4 flex items-start gap-2 text-sm text-red-600" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </p>
      )}

      <button
        type="submit"
        disabled={status === 'sending'}
        className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-lw-rust px-6 py-3.5 text-base font-bold text-white transition hover:bg-lw-rust-hover disabled:opacity-60"
      >
        {status === 'sending' && <Loader2 className="h-5 w-5 animate-spin" />}
        Send Me the Newsletter
      </button>
      <p className="mt-3 text-center text-xs text-mkt-ink/60">Free forever. We never sell or share your email. One email per issue, about twice a month.</p>
    </form>
  );
}
