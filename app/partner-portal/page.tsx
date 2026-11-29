'use client';

import { useState } from 'react';
import Navigation from '@/components/Navigation';
import { Loader as Loader2, Mail, CircleCheck as CheckCircle2 } from 'lucide-react';

/** Partner sign in: enter your email, get a one-time link. No passwords. */
export default function PartnerPortalPage() {
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch('/api/partner/login-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      setSent(data.message || 'If that email has a ListWorx partner login, a sign-in link is on its way.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-mist">
      <Navigation />
      <div className="container mx-auto max-w-md px-4 py-16 md:py-24">
        <div className="relative overflow-hidden rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm">
          <div className="absolute left-0 top-0 h-1 w-full bg-brand-orange" />
          <p className="lw-label-lg mb-2 !text-brand-orange">ListWorx Partners</p>
          <h1 className="text-2xl font-bold tracking-tight text-brand-ink">Sign in to your partner dashboard</h1>
          <p className="mt-2 text-sm text-brand-ink/70">Enter the email ListWorx has on file for you. We will email you a link to sign in. No password needed.</p>
          {sent ? (
            <p className="mt-6 flex items-start gap-2 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> {sent} Check your inbox and spam folder.
            </p>
          ) : (
            <form onSubmit={submit} className="mt-6 space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-brand-ink">Email</span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-brand-ink focus:border-brand-orange focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
                />
              </label>
              <button
                type="submit"
                disabled={sending}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-orange px-4 py-3 font-semibold text-white hover:opacity-90 disabled:opacity-60"
              >
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
                Email me a sign-in link
              </button>
            </form>
          )}
          <p className="mt-6 text-xs text-brand-ink/60">
            Not a partner yet? <a href="/become-a-supplier-partner" className="font-semibold text-brand-orange hover:underline">See how to become one</a>.
          </p>
        </div>
      </div>
    </div>
  );
}
