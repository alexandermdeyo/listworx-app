import { Quote } from 'lucide-react';
import { TESTIMONIALS } from '@/lib/proof';

/** Named quotes from contractors, homeowners, and realtors. Hidden until lib/proof.ts has real ones. */
export default function TestimonialWall({ className = '' }: { className?: string }) {
  if (TESTIMONIALS.length === 0) return null;
  return (
    <section className={`border-y border-zinc-200 bg-white py-12 md:py-14 ${className}`}>
      <div className="container mx-auto px-4">
        <h2 className="text-3xl font-bold tracking-tight text-brand-ink md:text-4xl">What people say after the job.</h2>
        <ul className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {TESTIMONIALS.slice(0, 6).map((t) => (
            <li key={`${t.name}-${t.company}`} className="flex flex-col rounded-2xl border border-zinc-200 p-6">
              <Quote className="h-6 w-6 text-brand-orange" aria-hidden="true" />
              <blockquote className="mt-3 flex-1 text-brand-ink/80">{t.quote}</blockquote>
              <div className="mt-5 flex items-center gap-3">
                {t.photo && <img src={t.photo.src} alt={t.photo.alt} loading="lazy" className="h-12 w-12 rounded-full object-cover" />}
                <p className="text-sm text-brand-ink/70">
                  <span className="block font-bold text-brand-ink">{t.name}</span>
                  {[t.company, t.trade, `${t.county} County`].filter(Boolean).join(', ')}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
