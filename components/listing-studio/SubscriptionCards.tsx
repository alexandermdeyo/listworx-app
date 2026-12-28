'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { CheckCircle, Loader2, Zap } from 'lucide-react';
import { STUDIO_PLANS, savingsPct } from '@/lib/listing-studio-plans';

export type RealtorProfile = {
  id: string;
  user_id: string;
  // Listing Studio subscription
  listing_studio_tier: string | null;
  listing_studio_status: string | null;
  listing_studio_interval: string | null;
  listing_studio_is_founder: boolean | null;
  // Legacy / shared fields still present in DB
  realtor_founder_tier: string | null;
  subscription_status: string | null;
  subscription_current_period_end: string | null;
  // Monthly allowances (reset each billing cycle by webhook)
  content_packages_remaining: number;
  flyers_remaining: number;
  landing_pages_remaining: number;
  slideshow_videos_remaining: number;
  // Top-up / purchased balances
  purchased_content_packages: number;
  purchased_flyers: number;
  purchased_landing_pages: number;
  purchased_slideshow_videos: number;
};

type BillingPeriod = 'monthly' | 'annual';

const TIERS = STUDIO_PLANS.map((p) => ({ ...p, savingsPct: savingsPct(p), highlightLabel: p.highlight ? 'Recommended' : null }));

// Monthly allocation limits per plan (used as fallback for usage bars)
const PLAN_LIMITS: Record<string, { content: number; flyers: number; landing: number; videos: number }> = {
  // legacy v1 tiers
  starter:            { content: 8,   flyers: 5,   landing: 5,   videos: 0 },
  pro_agent:          { content: 60,  flyers: 40,  landing: 40,  videos: 5 },
  founding_agent:     { content: 25,  flyers: 15,  landing: 15,  videos: 0 },
  founding_pro_agent: { content: 60,  flyers: 40,  landing: 40,  videos: 5 },
  // current tiers
  starter_agent:      { content: 15,  flyers: 8,   landing: 8,   videos: 0 },
  agent:              { content: 50,  flyers: 30,  landing: 30,  videos: 3 },
  elite:              { content: 150, flyers: 100, landing: 100, videos: 10 },
  founding_agent_pro: { content: 50,  flyers: 30,  landing: 30,  videos: 3 },
  founding_elite:     { content: 150, flyers: 100, landing: 100, videos: 10 },
};

function planLabel(plan: string) {
  if (plan === 'starter')            return 'Starter';
  if (plan === 'pro_agent')          return 'Pro Agent';
  if (plan === 'founding_agent')     return 'Founding Agent';
  if (plan === 'founding_pro_agent') return 'Founding Pro Agent';
  if (plan === 'starter_agent')      return 'Starter Agent';
  if (plan === 'agent')              return 'Agent Pro';
  if (plan === 'elite')              return 'Elite';
  if (plan === 'founding_agent_pro') return 'Founding Agent Pro';
  if (plan === 'founding_elite')     return 'Founding Elite';
  return plan;
}

// ─── Usage bar ────────────────────────────────────────────────────────────────

function UsageBar({
  label,
  remaining,
  total,
}: {
  label: string;
  remaining: number;
  total: number;
}) {
  const pct = total > 0 ? Math.min(100, Math.round((remaining / total) * 100)) : 0;

  return (
    <div>
      <div className="flex justify-between items-baseline text-xs mb-1">
        <span className="text-gray-500">{label}</span>
        <span className="font-semibold text-gray-700">
          {remaining}
          <span className="font-normal text-gray-400"> / {total}</span>
        </span>
      </div>
      <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
        <div
          className="h-full rounded-full bg-lw-rust transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

// ─── Active plan display ──────────────────────────────────────────────────────

function ActivePlanDisplay({ profile }: { profile: RealtorProfile }) {
  const plan = profile.listing_studio_tier || 'free';
  const limits = PLAN_LIMITS[plan] ?? { content: 0, flyers: 0, landing: 0, videos: 0 };
  const interval = profile.listing_studio_interval === 'annual' ? 'Annual' : 'Monthly';
  const canUpgrade = plan === 'starter_agent' || plan === 'agent';

  // Use purchased_* as the ceiling, fall back to plan limits so bars render on
  // fresh subscriptions before the webhook sets purchased quantities.
  const contentTotal  = profile.purchased_content_packages  || limits.content;

  return (
    <div className="rounded-2xl border border-gray-200 bg-white shadow-sm p-6">
      {/* Plan header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Zap className="h-5 w-5 text-lw-rust" />
            <h3 className="text-xl font-bold text-gray-900">Listing Studio</h3>
          </div>
          <p className="text-sm text-gray-500">Your content creation workspace</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center rounded-full bg-lw-rust/10 text-lw-rust border border-lw-rust/20 px-3 py-1 text-sm font-semibold">
            {planLabel(plan)}
          </span>
          <span className="inline-flex items-center rounded-full bg-gray-100 text-gray-600 px-3 py-1 text-xs font-medium">
            {interval}
          </span>
          {profile.listing_studio_is_founder && (
            <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-700 border border-amber-200 px-3 py-1 text-xs font-semibold">
              Founding Partner
            </span>
          )}
        </div>
      </div>

      {/* Usage bars */}
      <div className="space-y-4 mb-6">
        <UsageBar
          label="Content Packages"
          remaining={profile.content_packages_remaining}
          total={contentTotal}
        />
      </div>

      {/* Actions */}
      <div className="flex flex-wrap gap-3">
        <Button
          className="bg-lw-rust hover:bg-lw-rust-hover text-white font-semibold"
          onClick={() => { window.location.href = '/requestor-dashboard'; }}
        >
          Access Listing Studio
        </Button>
        <Button
          variant="outline"
          className="border-lw-rust/30 text-gray-700 hover:bg-lw-rust/5"
          onClick={() => { alert('Your credits reset automatically at the start of each billing cycle. Additional credit top-ups are coming soon.'); }}
        >
          Buy More Credits
        </Button>
        {canUpgrade && (
          <Button
            variant="outline"
            className="border-gray-200 text-gray-600 hover:bg-gray-50"
            onClick={() => { window.location.href = '/listing-studio'; }}
          >
            Upgrade Plan
          </Button>
        )}
      </div>
    </div>
  );
}

// ─── Free plan — upgrade cards ────────────────────────────────────────────────

function FreePlanCards() {
  const [period, setPeriod] = useState<BillingPeriod>('monthly');
  const [loadingTier, setLoadingTier] = useState<string | null>(null);

  async function handleCheckout(tierId: string, interval: BillingPeriod) {
    setLoadingTier(tierId);
    try {
      const res = await fetch('/api/listing-studio/create-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: tierId, interval }),
      });

      if (res.status === 401) {
        window.location.href = '/login?redirect=/requestor-dashboard/listing-studio';
        return;
      }
      if (res.status === 403) {
        alert('Listing Studio is available for realtors. Please create a realtor account.');
        return;
      }

      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        alert(data.error || 'Could not start checkout. Please try again.');
      }
    } catch (err) {
      console.error('Checkout error:', err);
    } finally {
      setLoadingTier(null);
    }
  }

  return (
    <div className="rounded-2xl bg-brand-navy-deep border border-lw-dark-border p-6 md:p-8">
      {/* Section header */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-lw-rust/30 bg-lw-rust/10 px-4 py-1.5 text-sm font-semibold text-lw-rust mb-4">
          <Zap className="h-4 w-4" />
          Listing Studio
        </div>
        <h3 className="text-3xl font-bold text-white mb-2">
          Content That Closes Listings
        </h3>
        <p className="text-zinc-400 max-w-xl mx-auto text-sm">
          Social posts, emails, open house copy and property descriptions, written from your listing in about 30 seconds.
        </p>
      </div>

      {/* Monthly / Annual toggle */}
      <div className="flex justify-center mb-8">
        <div className="inline-flex items-center rounded-full bg-brand-navy border border-lw-dark-border p-1">
          <button
            onClick={() => setPeriod('monthly')}
            className={`rounded-full px-5 py-2 text-sm font-medium transition-all ${
              period === 'monthly'
                ? 'bg-lw-rust text-white shadow'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Monthly
          </button>
          <button
            onClick={() => setPeriod('annual')}
            className={`rounded-full px-5 py-2 text-sm font-medium transition-all flex items-center gap-2 ${
              period === 'annual'
                ? 'bg-lw-rust text-white shadow'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Annual
            {period === 'monthly' ? (
              <span className="rounded-full bg-amber-400/20 text-amber-300 px-2 py-0.5 text-xs font-semibold">
                Save ~17%
              </span>
            ) : (
              <span className="rounded-full bg-white/20 text-white px-2 py-0.5 text-xs font-semibold">
                ✓ Saving ~17%
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Tier cards */}
      <div className="grid gap-4 md:grid-cols-3 mb-6">
        {TIERS.map((tier) => {
          const price = period === 'monthly' ? tier.monthlyPrice : tier.annualPrice;
          const isLoading = loadingTier === tier.id;

          return (
            <div
              key={tier.id}
              className={`relative rounded-xl p-6 flex flex-col transition-all ${
                tier.highlight
                  ? 'bg-white text-zinc-900 shadow-xl ring-2 ring-lw-rust'
                  : 'bg-brand-navy border border-lw-dark-border text-white'
              }`}
            >
              {/* Most popular badge */}
              {tier.highlightLabel && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                  <span className="rounded-full bg-lw-rust text-white text-xs font-bold px-3 py-1 shadow-md">
                    {tier.highlightLabel}
                  </span>
                </div>
              )}

              {/* Plan name + price */}
              <div className="mb-5">
                <p className={`text-xs font-bold uppercase tracking-widest mb-2 ${
                  tier.highlight ? 'text-lw-rust' : 'text-zinc-400'
                }`}>
                  {tier.name}
                </p>
                <div className="flex items-end gap-1">
                  <span className="text-4xl font-bold">${price}</span>
                  <span className={`text-sm mb-1.5 ${
                    tier.highlight ? 'text-zinc-500' : 'text-zinc-400'
                  }`}>
                    /mo
                  </span>
                </div>
                {period === 'annual' ? (
                  <p className={`text-xs mt-1 ${
                    tier.highlight ? 'text-gray-400' : 'text-zinc-500'
                  }`}>
                    Billed annually, save {tier.savingsPct}%
                  </p>
                ) : (
                  <p className={`text-xs mt-1 ${
                    tier.highlight ? 'text-gray-400' : 'text-zinc-600'
                  }`}>
                    Or ${tier.annualPrice}/mo billed annually
                  </p>
                )}
              </div>

              {/* Feature list */}
              <ul className="space-y-2.5 mb-6 flex-1">
                {tier.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm">
                    <CheckCircle className={`h-4 w-4 mt-0.5 shrink-0 ${
                      tier.highlight ? 'text-lw-rust' : 'text-lw-rust/60'
                    }`} />
                    <span className={tier.highlight ? 'text-zinc-700' : 'text-zinc-300'}>
                      {feature}
                    </span>
                  </li>
                ))}
              </ul>

              {/* CTA */}
              <Button
                onClick={() => handleCheckout(tier.id, period)}
                disabled={!!loadingTier}
                className={`w-full font-semibold ${
                  tier.highlight
                    ? 'bg-lw-rust hover:bg-lw-rust-hover text-white'
                    : 'bg-brand-navy-soft hover:bg-zinc-700 text-white border border-zinc-600'
                }`}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Redirecting...
                  </>
                ) : (
                  'Get Started'
                )}
              </Button>
            </div>
          );
        })}
      </div>

      <p className="text-center text-sm text-zinc-400">Coming soon, not included yet: PDF flyers, listing landing pages, slideshow videos and team seats.</p>
    </div>
  );
}

// ─── Main export ──────────────────────────────────────────────────────────────

export function SubscriptionCards({
  realtorProfile,
}: {
  realtorProfile: RealtorProfile | null;
}) {
  const isActive =
    !!realtorProfile?.listing_studio_tier &&
    realtorProfile?.listing_studio_status === 'active';

  if (isActive && realtorProfile) {
    return <ActivePlanDisplay profile={realtorProfile} />;
  }

  return <FreePlanCards />;
}
