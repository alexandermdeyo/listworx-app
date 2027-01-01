import { Globe, Mail, Phone } from 'lucide-react';

const EXAMPLE = [
  { company: 'Painting company A', county: 'Sumner County' },
  { company: 'Painting company B', county: 'Sumner County' },
  { company: 'Painting company C', county: 'Sumner County' },
];

/**
 * Example of the results screen from /request, with no real companies on it.
 * Keep it in step with the matched view in app/request/page.tsx.
 */
export default function MatchResultsPreview({ className = '', stacked = false }: { className?: string; stacked?: boolean }) {
  return (
    <figure className={`rounded-2xl border border-zinc-200 bg-white p-4 text-left shadow-[0_30px_60px_-40px_rgba(31,31,31,0.5)] md:p-5 ${className}`}>
      <p className="text-lg font-bold text-brand-ink">Your Referrals Are Ready</p>
      <p className="mt-1 text-sm text-brand-ink/70">Here are your 3 vetted contractor matches.</p>
      <ul className={`mt-4 grid gap-3 ${stacked ? '' : 'md:grid-cols-3'}`}>
        {EXAMPLE.map((c, i) => (
          <li key={c.company} className="flex items-start gap-3 rounded-xl border border-zinc-200 p-3">
            <img src="/optimized/Ironclad_Standards_Logo.webp" alt="IronClad Standards badge" loading="lazy" className="h-12 w-auto shrink-0" />
            <div className="min-w-0">
              <p className="text-xs uppercase tracking-wider text-brand-ink/60">Referral {i + 1}</p>
              <p className="font-bold leading-snug text-brand-ink">{c.company}</p>
              <p className="text-sm text-brand-ink/70">{c.county}</p>
              <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs font-medium text-brand-ink/75">
                <span className="inline-flex items-center gap-1"><Phone className="h-3.5 w-3.5 text-brand-orange" aria-hidden="true" />Phone</span>
                <span className="inline-flex items-center gap-1"><Mail className="h-3.5 w-3.5 text-brand-orange" aria-hidden="true" />Email</span>
                <span className="inline-flex items-center gap-1"><Globe className="h-3.5 w-3.5 text-brand-orange" aria-hidden="true" />Profile</span>
              </p>
            </div>
          </li>
        ))}
      </ul>
      <figcaption className="mt-3 text-xs text-brand-ink/60">
        Example of the screen you see after you send a request. You may get fewer than three if fewer cover your trade and county.
      </figcaption>
    </figure>
  );
}
