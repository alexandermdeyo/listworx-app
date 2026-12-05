import type { AdminOnboardingSummary } from '@/lib/onboarding-checklist';

function onboardingDate(iso: string | null) {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/Chicago' });
}

/** Onboarding Step 5: checklist, tour and onboarding emails for one contractor. */
export function OnboardingPanel({ data }: { data: AdminOnboardingSummary }) {
  const tourLabel =
    data.tour.status === 'finished' ? `Finished ${onboardingDate(data.tour.at)}`
    : data.tour.status === 'skipped' ? `Skipped ${onboardingDate(data.tour.at)}`
    : 'Not seen yet';
  const emails: Array<[string, string | null]> = [
    ['1. Welcome', data.emails.welcome],
    ['2. Setup reminder', data.emails.reminder],
    ["3. You're verified", data.emails.verified],
  ];
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <h4 className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-400">Onboarding</h4>
      <div className="grid gap-5 md:grid-cols-3">
        <div>
          <p className="text-sm font-semibold text-gray-900">Setup checklist: {data.percent}% done</p>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-gray-100">
            <div className={`h-full ${data.allComplete ? 'bg-emerald-500' : 'bg-orange-500'}`} style={{ width: `${data.percent}%` }} />
          </div>
          {data.missing.length ? (
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-gray-700">
              {data.missing.map((m) => <li key={m}>{m}</li>)}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-emerald-700">Nothing missing.</p>
          )}
        </div>
        <div>
          <p className="text-sm font-semibold text-gray-900">Guided tour</p>
          <p className={`mt-1 text-sm ${data.tour.status ? 'text-gray-700' : 'text-amber-700'}`}>{tourLabel}</p>
        </div>
        <div>
          <p className="text-sm font-semibold text-gray-900">Onboarding emails</p>
          <ul className="mt-1 space-y-1 text-sm">
            {emails.map(([label, at]) => (
              <li key={label} className="flex justify-between gap-3">
                <span className="text-gray-700">{label}</span>
                <span className={at ? 'text-gray-900' : 'text-gray-400'}>{at ? `Sent ${onboardingDate(at)}` : 'Not sent'}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
