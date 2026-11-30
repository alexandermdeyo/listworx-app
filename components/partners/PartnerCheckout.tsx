'use client';

import { useEffect, useState } from 'react';
import { Loader as Loader2, Lock, CircleCheck as CheckCircle2 } from 'lucide-react';
import { PARTNER_PLANS, type PartnerPlan } from '@/lib/partners/pricing';

/** Sign up and pay for the Partner Package online (Stripe Checkout). */
export default function PartnerCheckout() {
  const [annualPlan, setAnnualPlan] = useState<PartnerPlan>('founding_annual');
  const [spotsLeft, setSpotsLeft] = useState<number | null>(null);
  const [choice, setChoice] = useState<'annual' | 'monthly' | null>(null);
  const [form, setForm] = useState({ company: '', contactName: '', email: '', phone: '', website: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [paid, setPaid] = useState(false);

  useEffect(() => {
    setPaid(new URLSearchParams(window.location.search).get('partner_paid') === '1');
    fetch('/api/partners/checkout')
      .then((r) => r.json())
      .then((d) => {
        if (d.annualPlan) setAnnualPlan(d.annualPlan);
        if (typeof d.foundingSpotsLeft === 'number') setSpotsLeft(d.foundingSpotsLeft);
      })
      .catch(() => {});
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/partners/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, plan: choice }),
      });
      const d = await res.json();
      if (!res.ok || !d.url) throw new Error(d.error || 'Could not start checkout.');
      window.location.assign(d.url);
    } catch (err: any) {
      setError(err.message);
      setBusy(false);
    }
  };

  if (paid) {
    return (
      <div role="status" className="mt-5 rounded-xl border-2 border-emerald-500 bg-emerald-50 p-4 text-sm text-emerald-900">
        <p className="flex items-center gap-2 font-bold"><CheckCircle2 className="h-5 w-5" /> Welcome, partner. Your payment went through.</p>
        <p className="mt-1">Check your email for your partner dashboard link. Upload your logo and description there, and we will put you live.</p>
      </div>
    );
  }

  const annual = PARTNER_PLANS[annualPlan];
  const input = 'w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm text-mkt-ink focus:border-lw-rust focus:outline-none focus:ring-2 focus:ring-lw-rust/30';

  return (
    <div className="mt-5">
      <p className="text-sm font-semibold text-mkt-ink">Sign up online</p>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setChoice('annual')}
          className={`rounded-lg border-2 px-3 py-2.5 text-sm font-bold ${choice === 'annual' ? 'border-lw-rust bg-lw-rust text-white' : 'border-lw-rust text-lw-rust hover:bg-lw-rust/10'}`}
        >
          {annual.priceLabel}
          {annualPlan === 'founding_annual' ? ' (founding)' : ''}
        </button>
        <button
          type="button"
          onClick={() => setChoice('monthly')}
          className={`rounded-lg border-2 px-3 py-2.5 text-sm font-bold ${choice === 'monthly' ? 'border-lw-rust bg-lw-rust text-white' : 'border-zinc-300 text-mkt-ink hover:border-lw-rust'}`}
        >
          {PARTNER_PLANS.monthly.priceLabel}
        </button>
      </div>
      {annualPlan === 'founding_annual' && spotsLeft !== null && (
        <p className="mt-1.5 text-xs text-mkt-ink/60">{spotsLeft} of 10 founding spots left.</p>
      )}

      {choice && (
        <form onSubmit={submit} className="mt-4 space-y-3">
          <input required placeholder="Company name" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className={input} />
          <input required placeholder="Your name" value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} className={input} />
          <input required type="email" placeholder="Email (your dashboard login)" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={input} />
          <div className="grid gap-3 sm:grid-cols-2">
            <input type="tel" placeholder="Phone (optional)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={input} />
            <input placeholder="Website (optional)" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className={input} />
          </div>
          {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
          <button type="submit" disabled={busy} className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-lw-rust px-5 py-3 font-semibold text-white hover:bg-lw-rust-hover disabled:opacity-60">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
            Continue to secure payment ({choice === 'monthly' ? PARTNER_PLANS.monthly.priceLabel : annual.priceLabel})
          </button>
          <p className="text-xs text-mkt-ink/60">Billed through Stripe and renews automatically. Cancel anytime by emailing adeyo@listworx.co.</p>
        </form>
      )}
    </div>
  );
}
