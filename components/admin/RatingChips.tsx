import type { RatingFact } from '@/lib/call-tracker';

/** Star rating chips, worded exactly as the research notes give them. */
export default function RatingChips({ ratings, className = '' }: { ratings: RatingFact[]; className?: string }) {
  if (!ratings.length) return null;
  return (
    <div className={`flex flex-wrap gap-1.5 ${className}`}>
      {ratings.map((r) => (
        <span key={`${r.source}-${r.rating}-${r.count}`} className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2 py-0.5 text-xs font-semibold text-amber-300">
          <span aria-hidden="true">★</span> {r.rating}
          {r.count ? ` · ${r.count} ${r.source ? `${r.source} ` : ''}reviews` : r.source ? ` on ${r.source}` : ''}
        </span>
      ))}
    </div>
  );
}
