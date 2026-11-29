'use client';

import { CircleCheck as CheckCircle, Loader as Loader2 } from 'lucide-react';
import { MEMBERSHIP_PLANS, type MembershipTierId } from '@/lib/membership/benefits';

/** Step 1 of applying: pick a membership (light theme, matches the application card). */
export default function PlanPicker({
  selected,
  saving,
  onPick,
}: {
  selected: MembershipTierId | null;
  saving: MembershipTierId | null;
  onPick: (id: MembershipTierId) => void;
}) {
  return (
    <div>
      <p className="lw-label-lg mb-2 !text-brand-orange">Step 1 of 2</p>
      <h2 className="text-2xl font-bold tracking-tight text-mkt-ink md:text-3xl">Choose your membership</h2>
      <p className="mt-2 max-w-2xl text-mkt-ink/70">
        Every plan gets the same referrals. Paid plans add business resources and member pricing. You can change your plan anytime after you join.
      </p>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {MEMBERSHIP_PLANS.map((plan) => {
          const isSelected = selected === plan.id;
          const featured = plan.id === 'growth';
          return (
            <div
              key={plan.id}
              className={`relative flex h-full flex-col rounded-2xl border bg-white p-6 ${
                isSelected || featured ? 'border-lw-rust shadow-md shadow-lw-rust/10' : 'border-zinc-200'
              }`}
            >
              {featured && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-lw-rust px-3 py-0.5 text-xs font-bold text-white">
                  Most Popular
                </span>
              )}
              <h3 className="text-xs font-bold uppercase tracking-widest text-mkt-ink/60">{plan.name}</h3>
              <div className="mt-3 text-4xl font-bold text-mkt-ink">
                {plan.priceLabel}
                <span className="text-lg font-normal text-mkt-ink/50">/mo</span>
              </div>
              <p className="mt-2 text-sm text-mkt-ink/70">{plan.tagline}</p>
              <ul className="mt-4 flex-1 space-y-2 text-sm text-mkt-ink/80">
                {plan.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2">
                    <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-lw-rust" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => onPick(plan.id)}
                disabled={!!saving}
                className={`mt-5 inline-flex items-center justify-center rounded-md px-4 py-2.5 text-sm font-semibold transition disabled:opacity-60 ${
                  featured || isSelected ? 'bg-lw-rust text-white hover:bg-lw-rust-hover' : 'border-2 border-lw-rust text-lw-rust hover:bg-lw-rust/10'
                }`}
              >
                {saving === plan.id && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {plan.id === 'network' ? 'Join free' : `Choose ${plan.name}`}
              </button>
            </div>
          );
        })}
      </div>
      <p className="mt-5 text-xs text-mkt-ink/60">
        Paid plans are billed monthly through Stripe when you submit your application. If your application is not approved, your payment is refunded.
      </p>
    </div>
  );
}
