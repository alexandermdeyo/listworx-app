'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Loader as Loader2, CircleCheck as CheckCircle2, CircleAlert as AlertCircle, BadgeCheck } from 'lucide-react';

export type PlanId = 'network' | 'growth' | 'business_pro';

export type PlanInfo = {
  plan: PlanId | null;
  planName: string | null;
  source: 'stripe' | 'admin' | 'free' | null;
  status: string | null;
  endsAt: string | null;
  chosenPlan: PlanId | null;
  adminNote: string | null;
};

export const PLAN_LABELS: Record<PlanId, string> = { network: 'Network (free)', growth: 'Growth', business_pro: 'Business Pro' };
const SOURCE_LABELS = { stripe: 'Paid in Stripe', admin: 'Given by admin', free: 'Free' } as const;

const fmtDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '');

/** Admin: see a contractor's plan, change it, and activate them in one step. */
export default function MembershipControl({
  contractorId,
  partnerStatus,
  info,
  onChanged,
  dark = false,
}: {
  contractorId: string;
  partnerStatus: string;
  info: PlanInfo | undefined;
  onChanged: () => void;
  /** Renders on a dark page (the admin contractor Manage page) instead of the default light panel. */
  dark?: boolean;
}) {
  const isActive = partnerStatus === 'active';
  const heading = dark ? 'text-white' : 'text-gray-900';
  const label = dark ? 'text-zinc-400' : 'text-gray-600';
  const divider = dark ? 'border-lw-dark-border' : 'border-gray-200';
  const unselectedPlan = dark
    ? 'border-lw-dark-border bg-lw-dark-surface text-zinc-300 hover:border-lw-rust'
    : 'border-gray-300 bg-white text-gray-700 hover:border-lw-rust';
  const checkboxLabel = dark ? 'text-zinc-200' : 'text-gray-800';
  const [plan, setPlan] = useState<PlanId>(info?.plan || info?.chosenPlan || 'network');
  const [activate, setActivate] = useState(!isActive);
  const [endsAt, setEndsAt] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const stripeLocked = info?.source === 'stripe' && info.status === 'active';
  const paid = plan !== 'network';

  const save = async () => {
    setResult(null);
    if (!note.trim()) {
      setResult({ ok: false, msg: 'Add a short note saying why.' });
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/admin/contractor-membership', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contractorId, plan, activate: activate && !isActive, endsAt: paid && endsAt ? endsAt : null, note }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not save.');
      setResult({ ok: true, msg: data.message || 'Saved.' });
      setNote('');
      onChanged();
    } catch (err: any) {
      setResult({ ok: false, msg: err.message || 'Could not save.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={`${dark ? '' : 'border-t pt-4'} ${divider}`}>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <BadgeCheck className="h-4 w-4 text-lw-rust" />
        <h4 className={`text-sm font-semibold ${heading}`}>Membership</h4>
      </div>

      <div className="grid gap-3 sm:grid-cols-3 mb-4 text-sm">
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">Current plan</p>
          <p className="mt-1 font-semibold text-gray-900">{info?.planName || 'None yet'}</p>
          {info?.source && (
            <p className="text-xs text-gray-600 mt-0.5">
              {SOURCE_LABELS[info.source]}
              {info.endsAt ? ` until ${fmtDate(info.endsAt)}` : ''}
              {info.status && info.status !== 'active' ? ` · ${info.status}` : ''}
            </p>
          )}
        </div>
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">Picked when applying</p>
          <p className="mt-1 font-semibold text-gray-900">{info?.chosenPlan ? PLAN_LABELS[info.chosenPlan] : 'Not recorded'}</p>
        </div>
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">Account</p>
          <p className={`mt-1 font-semibold capitalize ${isActive ? 'text-emerald-700' : 'text-amber-700'}`}>{partnerStatus.replace('_', ' ')}</p>
          <p className="text-xs text-gray-600 mt-0.5">{isActive ? 'Getting referrals' : 'Not getting referrals'}</p>
        </div>
      </div>

      {stripeLocked ? (
        <p className="text-sm text-gray-700 rounded-lg border border-amber-200 bg-amber-50 p-3">
          This contractor pays for {info?.planName} through Stripe. To change their plan, change it in Stripe or have them use Manage Billing, so what they are charged matches.
          {!isActive && ' You can still activate them below.'}
        </p>
      ) : null}

      <div className="space-y-3">
        {!stripeLocked && (
          <div>
            <p className={`text-xs font-medium mb-1.5 uppercase tracking-wide ${label}`}>Set plan</p>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(PLAN_LABELS) as PlanId[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPlan(p)}
                  className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${plan === p ? 'border-lw-rust bg-lw-rust text-white' : unselectedPlan}`}
                >
                  {PLAN_LABELS[p]}
                </button>
              ))}
            </div>
            {paid && (
              <p className={`mt-2 text-xs ${label}`}>
                This gives the plan for free, without Stripe billing. To charge them, have them upgrade from their dashboard instead.
              </p>
            )}
          </div>
        )}

        {!stripeLocked && paid && (
          <label className="block">
            <span className={`block text-xs font-medium mb-1.5 uppercase tracking-wide ${label}`}>Ends on (optional)</span>
            <input type="date" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} className="rounded-lg border border-gray-300 bg-white text-black px-3 py-2 text-sm" />
            <span className={`block text-xs mt-1 ${label}`}>Leave blank to keep it until you change it. After this date they have Network benefits.</span>
          </label>
        )}

        {!isActive && (
          <label className={`flex items-center gap-2 text-sm ${checkboxLabel}`}>
            <input type="checkbox" checked={activate} onChange={(e) => setActivate(e.target.checked)} className="h-4 w-4 accent-[#E85000]" />
            Activate now so they start getting referrals
          </label>
        )}

        <label className="block">
          <span className={`block text-xs font-medium mb-1.5 uppercase tracking-wide ${label}`}>Note (required)</span>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Example: Approved, picked free Network on the phone"
            className="w-full rounded-lg border border-gray-300 bg-white text-black px-3 py-2 text-sm"
          />
        </label>

        <Button onClick={save} disabled={saving || (stripeLocked && (isActive || !activate))} className="bg-lw-rust hover:bg-lw-rust/90 text-white">
          {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <CheckCircle2 className="h-4 w-4 mr-2" />}
          {!isActive && activate ? 'Save and activate' : 'Save plan'}
        </Button>

        {result && (
          <p className={`flex items-start gap-2 text-sm ${result.ok ? (dark ? 'text-emerald-400' : 'text-emerald-700') : (dark ? 'text-red-400' : 'text-red-600')}`}>
            {result.ok ? <CheckCircle2 className="h-4 w-4 mt-0.5" /> : <AlertCircle className="h-4 w-4 mt-0.5" />}
            {result.msg}
          </p>
        )}
      </div>
    </div>
  );
}
