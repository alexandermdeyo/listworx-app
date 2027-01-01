import { MapPin } from 'lucide-react';
import type { Coverage } from '@/lib/server/coverage';
import { COMMUNITY_COUNTS } from '@/lib/proof';

/** Dated, real usage numbers for the homepage hero. Renders nothing without real data. */
export default function CoverageBadge({ coverage }: { coverage: Coverage | null }) {
  if (!coverage && COMMUNITY_COUNTS.length === 0) return null;
  return (
    <ul className="mt-4 flex flex-wrap gap-2 text-sm">
      {coverage && (
        <li className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-brand-navy/70 px-3 py-2 text-white">
          <MapPin className="h-4 w-4 shrink-0 text-brand-orange" aria-hidden="true" />
          <span>
            <strong>
              Live now: {coverage.services} {coverage.serviceLabel} in {coverage.counties} Tennessee {coverage.counties === 1 ? 'county' : 'counties'}.
            </strong>{' '}
            <span className="text-white/80">As of {coverage.asOf}</span>
          </span>
        </li>
      )}
      {COMMUNITY_COUNTS.map((c) => (
        <li key={c.label} className="rounded-xl border border-white/30 bg-brand-navy/70 px-3 py-2 text-white">
          <strong>{c.count.toLocaleString('en-US')} {c.label}.</strong> <span className="text-white/80">As of {c.asOf}</span>
        </li>
      ))}
    </ul>
  );
}
