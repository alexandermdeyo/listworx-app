'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Navigation from '@/components/Navigation';
import { createClient } from '@/lib/supabase-browser';
import ApplicationForm from '@/app/contractor-dashboard/ApplicationForm';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Loader as Loader2,
  CircleAlert as AlertCircle,
  ArrowRight,
  CircleCheck as CheckCircle2,
  Shield,
} from 'lucide-react';
import { Reveal } from '@/components/motion';
import Brushstroke from '@/components/brand/Brushstroke';
import HeroPhoto from '@/components/brand/HeroPhoto';
import { LIB } from '@/lib/brand/photos';
import IroncladBadge from '@/components/site/IroncladBadge';
import PlanPicker from '@/components/membership/PlanPicker';
import { MEMBERSHIP_PLANS, type MembershipTierId } from '@/lib/membership/benefits';
import { normalizePlan, isPaidPlan } from '@/lib/membership/admin-plan';

export type FounderSelection = {
  tierId: string;
  tierName: string;
  addons: string[];
  total: number;
};

const LS_KEY = 'lw_founder_selection';

function readFounderSelection(params: URLSearchParams): FounderSelection | null {
  const tierId = params.get('tier');
  if (tierId) {
    const addons = params.get('addons') ? params.get('addons')!.split(',').filter(Boolean) : [];
    const total = Number(params.get('total') || 0);
    // derive a display name from the id
    const tierName = tierId
      .split('_')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
    return { tierId, tierName, addons, total };
  }
  try {
    const stored = localStorage.getItem(LS_KEY);
    if (stored) return JSON.parse(stored) as FounderSelection;
  } catch {
    // ignore
  }
  return null;
}

type Role =
  | 'ADMIN'
  | 'CONTRACTOR'
  | 'REALTOR'
  | 'HOMEOWNER'
  | 'PROPERTY_MANAGER'
  | null;

function normalizeRole(role?: string | null): Role {
  const normalized = (role || '').toUpperCase();

  if (
    normalized === 'ADMIN' ||
    normalized === 'CONTRACTOR' ||
    normalized === 'REALTOR' ||
    normalized === 'HOMEOWNER' ||
    normalized === 'PROPERTY_MANAGER'
  ) {
    return normalized as Role;
  }

  return null;
}

function isRequestorRole(role: Role) {
  return role === 'REALTOR' || role === 'HOMEOWNER' || role === 'PROPERTY_MANAGER';
}

function normalizePartnerStatus(status?: string | null) {
  return (status || '').toString().trim().toLowerCase();
}

function getContractorDestination(partnerStatus: string) {
  if (partnerStatus === 'active') return '/contractor-dashboard';
  if (partnerStatus === 'approved') return '/billing';
  return '/apply';
}

interface AuthenticatedContractorState {
  userId: string;
  userEmail: string;
  existingProfile: any;
}

export default function ApplyPage() {
  const supabaseRef = useRef(createClient());
  const supabase = supabaseRef.current;
  const searchParams = useSearchParams();
  const formSectionRef = useRef<HTMLDivElement>(null);

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authError, setAuthError] = useState('');
  const [authRequired, setAuthRequired] = useState(false);
  const [state, setState] = useState<AuthenticatedContractorState | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [founderSelection, setFounderSelection] = useState<FounderSelection | null>(null);
  const [chosenPlan, setChosenPlan] = useState<MembershipTierId | null>(null);
  const [savingPlan, setSavingPlan] = useState<MembershipTierId | null>(null);
  const [planError, setPlanError] = useState('');
  const [startingCheckout, setStartingCheckout] = useState(false);

  const savePlan = useCallback(async (plan: MembershipTierId) => {
    setPlanError('');
    setSavingPlan(plan);
    try {
      const res = await fetch('/api/contractor/plan-choice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not save your plan.');
      setChosenPlan(plan);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setPlanError(err.message || 'Could not save your plan.');
    } finally {
      setSavingPlan(null);
    }
  }, []);

  useEffect(() => {
    setFounderSelection(readFounderSelection(searchParams));
  }, [searchParams]);

  const refreshFromApplication = useCallback(() => {
    setReloadTick((prev) => prev + 1);
  }, []);

  // After the application is saved: a paid plan goes straight to Stripe so
  // everything is done in one sitting. Free Network just finishes.
  const afterApplication = useCallback(async () => {
    if (!isPaidPlan(chosenPlan) || !state?.userId) {
      refreshFromApplication();
      return;
    }
    setStartingCheckout(true);
    setPlanError('');
    try {
      const { data: profile } = await supabase.from('contractor_profiles').select('id').eq('user_id', state.userId).maybeSingle();
      if (!profile?.id) throw new Error('Your application was saved, but we could not start payment.');
      const plan = MEMBERSHIP_PLANS.find((p) => p.id === chosenPlan)!;
      const res = await fetch('/api/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contractorId: profile.id, tierId: plan.id, tierName: plan.name, billingPeriod: 'monthly' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) throw new Error(data.error || 'Could not start payment.');
      window.location.assign(data.url);
    } catch (err: any) {
      setStartingCheckout(false);
      setPlanError(`${err.message || 'Could not start payment.'} Your application is saved. You can pay from your dashboard, or email adeyo@listworx.co.`);
      setTimeout(refreshFromApplication, 6000);
    }
  }, [chosenPlan, state?.userId, supabase, refreshFromApplication]);

  useEffect(() => {
    let cancelled = false;

    async function resolveApplyState() {
      setCheckingAuth(true);
      setAuthError('');
      setAuthRequired(false);

      try {
        const { data: { user } } = await supabase.auth.getUser();

        if (!user?.id) {
          // No account yet — creating one is step 1. Send them straight to the
          // contractor create-account page instead of a scroll-to-a-card dance.
          const wanted = normalizePlan(new URLSearchParams(window.location.search).get('plan'));
          window.location.replace(`/contractor-portal?intent=apply${wanted ? `&plan=${wanted}` : ''}`);
          return;
        }

        const [{ data: appUser, error: appUserError }, { data: profile, error: profileError }] =
          await Promise.all([
            supabase.from('users').select('role').eq('id', user.id).maybeSingle(),
            supabase
              .from('contractor_profiles')
              .select('*')
              .eq('user_id', user.id)
              .maybeSingle(),
          ]);

        if (appUserError) {
          console.error('[apply] role lookup failed', appUserError);
        }

        if (profileError) {
          console.error('[apply] contractor profile lookup failed', profileError);
        }

        const role = normalizeRole(appUser?.role);
        const hasContractorProfile = !!profile;
        const partnerStatus = normalizePartnerStatus(profile?.partner_status);
        const destination = getContractorDestination(partnerStatus);

        if (role === 'ADMIN') {
          window.location.replace('/admin/crm');
          return;
        }

        if (isRequestorRole(role)) {
          window.location.replace('/requestor-dashboard');
          return;
        }

        const isContractor = role === 'CONTRACTOR' || hasContractorProfile;

        if (!isContractor) {
          window.location.replace('/');
          return;
        }

        if (destination !== '/apply') {
          window.location.replace(destination);
          return;
        }

        let existingProfile: any = profile || null;

        if (existingProfile?.id) {
          const [countiesRes, categoriesRes] = await Promise.all([
            supabase
              .from('contractor_counties')
              .select('county_id, counties(id, name, state_code)')
              .eq('contractor_id', existingProfile.id),
            supabase
              .from('contractor_categories')
              .select('category_id, categories(id, name)')
              .eq('contractor_id', existingProfile.id),
          ]);

          const liveCounties = (countiesRes.data || []).map((row: any) => row.counties).filter(Boolean);
          const liveTrades = (categoriesRes.data || []).map((row: any) => row.categories).filter(Boolean);

          existingProfile = {
            ...existingProfile,
            _liveCounties: liveCounties,
            _liveTrades: liveTrades,
          };
        }

        if (!cancelled) {
          const fromUrl = normalizePlan(new URLSearchParams(window.location.search).get('plan'));
          const saved = normalizePlan(user.user_metadata?.chosen_plan);
          if (fromUrl && fromUrl !== saved) {
            void savePlan(fromUrl);
          } else {
            setChosenPlan(saved);
          }
          setState({
            userId: user.id,
            userEmail: user.email || '',
            existingProfile,
          });
          setCheckingAuth(false);
        }
      } catch (err: any) {
        if (!cancelled) {
          setAuthError(err?.message || 'Something went wrong while loading your application.');
          setState(null);
          setCheckingAuth(false);
        }
      }
    }

    void resolveApplyState();

    return () => {
      cancelled = true;
    };
  }, [reloadTick, supabase, savePlan]);

  const scrollToForm = () => {
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-white text-mkt-ink mkt-scope">
      <Navigation variant="light" />

      {/* ABOVE THE FOLD */}
      <section className="overflow-hidden relative isolate bg-mkt-navy py-14 md:py-16 text-center">
        <HeroPhoto src={LIB.paintCrew2.src} position="50% 30%" strength="strong" className="md:left-0" />
        <Brushstroke variant="corner" className="pointer-events-none absolute left-0 top-0 z-10 w-[110px] md:w-[180px]" />
        <div className="container relative z-20 mx-auto px-4 max-w-2xl">
          <Reveal immediate delay={0}>
            <IroncladBadge variant="standards" href="/ironclad" className="mx-auto mb-4 h-24 md:h-28" priority />
            <p className="text-lw-rust text-sm font-semibold uppercase tracking-widest mb-4">Contractor Applications</p>
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-8 leading-tight">
              Join the ListWorx Network: Free
            </h1>
          </Reveal>
          <Reveal immediate delay={100}>
            <ul className="mx-auto mb-10 max-w-lg space-y-3 text-left">
              <li className="flex items-start gap-3 !text-white text-base">
                <CheckCircle2 className="h-5 w-5 text-lw-rust shrink-0 mt-0.5" />
                Network membership is free, no per-lead fees, no bidding war, ever.
              </li>
              <li className="flex items-start gap-3 !text-white text-base">
                <CheckCircle2 className="h-5 w-5 text-lw-rust shrink-0 mt-0.5" />
                Every profile is reviewed against IronClad Standards, business entity, license, and insurance confirmed.
              </li>
              <li className="flex items-start gap-3 !text-white text-base">
                <CheckCircle2 className="h-5 w-5 text-lw-rust shrink-0 mt-0.5" />
                Upgrade to Growth or Business Pro anytime for added marketing and business-growth support.
              </li>
            </ul>
          </Reveal>
          <Reveal immediate delay={180}>
            <Button
              size="lg"
              onClick={scrollToForm}
              className="bg-lw-rust hover:bg-lw-rust-hover text-white font-semibold px-8"
            >
              Start Your Application
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Reveal>
        </div>
      </section>

      {/* BELOW THE FOLD: rate reminder / verified / urgency */}
      <section className="py-14 bg-white border-b border-zinc-200">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="grid gap-6 sm:grid-cols-3 mb-10">
            {[
              { name: 'Network', price: 'Free', note: 'No per-lead fees, ever' },
              { name: 'Growth', price: '$199/mo', note: 'Adds marketing and growth support' },
              { name: 'Business Pro', price: '$299/mo', note: 'Adds content and growth support' },
            ].map((tier) => (
              <div key={tier.name} className="lw-card-light p-5 text-center">
                <p className="text-xs font-bold uppercase tracking-widest text-lw-rust mb-1">{tier.name}</p>
                <p className="text-2xl font-bold text-mkt-ink">{tier.price}</p>
                <p className="text-xs text-mkt-ink/60 mt-1">{tier.note}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-6 sm:grid-cols-2 max-w-2xl mx-auto">
            <div className="flex items-start gap-3">
              <Shield className="h-5 w-5 text-lw-rust shrink-0 mt-0.5" />
              <p className="text-sm text-mkt-ink/80">
                <span className="font-semibold text-mkt-ink">No bidding wars.</span> You&apos;re matched by fit, trade, service area, and availability, not by who pays the most.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <Shield className="h-5 w-5 text-lw-rust shrink-0 mt-0.5" />
              <p className="text-sm text-mkt-ink/80">
                <span className="font-semibold text-mkt-ink">IronClad Verified</span> means ListWorx has confirmed your business entity, license, and insurance, before homeowners ever see your profile.{' '}
                <Link href="/ironclad" target="_blank" rel="noopener noreferrer" className="text-lw-rust underline underline-offset-2">
                  Read the standards
                </Link>.
              </p>
            </div>
          </div>

          <p className="mt-8 text-center text-sm font-semibold text-mkt-ink/70">
            Applications are reviewed within 72 hours.
          </p>
        </div>
      </section>

      {/* APPLICATION FORM */}
      <div ref={formSectionRef} className="container mx-auto px-4 py-12 max-w-6xl">
        {checkingAuth ? (
          <div className="py-20 flex items-center justify-center text-lw-text/60 gap-3">
            <Loader2 className="h-5 w-5 animate-spin" />
            Loading your application...
          </div>
        ) : authError ? (
          <div className="max-w-xl mx-auto">
            <Alert className="bg-red-50 border-red-200">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-700">{authError}</AlertDescription>
            </Alert>
          </div>
        ) : authRequired ? (
          <div className="max-w-xl mx-auto text-center lw-card-light p-8">
            <h2 className="text-xl font-bold text-mkt-ink mb-3">Create your free account to get started</h2>
            <p className="text-mkt-ink/70 mb-6">
              Your application takes about 10 minutes. Create a free contractor account first, no payment required until after approval.
            </p>
            <Link href="/contractor-portal">
              <Button size="lg" className="bg-lw-rust hover:bg-lw-rust-hover text-white font-semibold px-8">
                Continue to Create Account
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        ) : !state ? null : (
          <div>
            {planError && (
              <Alert className="mb-6 border-red-200 bg-red-50">
                <AlertCircle className="h-4 w-4 text-red-600" />
                <AlertDescription className="text-red-700">{planError}</AlertDescription>
              </Alert>
            )}
            {startingCheckout ? (
              <div className="lw-card-light mx-auto max-w-xl p-8 text-center">
                <Loader2 className="mx-auto h-8 w-8 animate-spin text-lw-rust" />
                <p className="mt-4 font-semibold text-mkt-ink">Application saved. Taking you to secure payment...</p>
              </div>
            ) : !chosenPlan && !state.existingProfile ? (
              <Reveal className="bg-lw-surface-card rounded-2xl border border-lw-border-light p-6 sm:p-8 shadow-sm">
                <PlanPicker selected={chosenPlan} saving={savingPlan} onPick={savePlan} />
              </Reveal>
            ) : (
            <>
            {chosenPlan && !state.existingProfile && (
              <Reveal className="mb-6 rounded-xl border border-lw-rust/40 bg-lw-rust/5 px-5 py-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-lw-rust">Step 2 of 2: Your application</p>
                    <p className="text-sm text-lw-text mt-1">
                      Membership: <span className="font-semibold">{MEMBERSHIP_PLANS.find((p) => p.id === chosenPlan)?.name}</span>{' '}
                      {isPaidPlan(chosenPlan)
                        ? `(${MEMBERSHIP_PLANS.find((p) => p.id === chosenPlan)?.priceLabel}/mo, you pay when you submit)`
                        : '(free, no credit card)'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setChosenPlan(null)}
                    className="text-xs text-lw-rust underline underline-offset-2 whitespace-nowrap self-start sm:self-center"
                  >
                    Change plan
                  </button>
                </div>
              </Reveal>
            )}
            {founderSelection && (
                <Reveal className="mb-6 rounded-xl border border-lw-rust/40 bg-lw-rust/5 px-5 py-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-lw-rust">Your Membership Selection</p>
                      <p className="text-sm text-lw-text mt-0.5">
                        <span className="font-semibold">{founderSelection.tierName}</span>
                        {founderSelection.addons.length > 0 && (
                          <> + {founderSelection.addons.length} add-on{founderSelection.addons.length !== 1 ? 's' : ''}</>
                        )}
                        {founderSelection.total > 0 && (
                          <span className="ml-2 text-lw-text/60">
                            ${founderSelection.total} in add-ons billed after approval
                          </span>
                        )}
                      </p>
                    </div>
                    <a
                      href="/apply"
                      className="text-xs text-lw-rust underline underline-offset-2 whitespace-nowrap self-start sm:self-center"
                    >
                      Change selections
                    </a>
                  </div>
                </Reveal>
              )}

            <Reveal delay={founderSelection ? 70 : 0} className="bg-lw-surface-card rounded-2xl border border-lw-border-light p-6 sm:p-8 shadow-sm">
              <ApplicationForm
                userId={state.userId}
                userEmail={state.userEmail}
                existingProfile={state.existingProfile}
                founderSelection={founderSelection ?? undefined}
                onSuccess={afterApplication}
              />
            </Reveal>
            </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
