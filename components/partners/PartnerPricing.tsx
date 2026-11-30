import Link from 'next/link';
import { ArrowRight, CircleCheck as CheckCircle, Star } from 'lucide-react';
import PartnerCheckout from './PartnerCheckout';
import { Reveal } from '@/components/motion';
import {
  PARTNER_CTA,
  PARTNER_MENU,
  PARTNER_PACKAGE as PKG,
  PARTNER_PRICING_HEADLINE,
  PARTNER_PRICING_SUBHEAD,
} from '@/lib/partners/pricing';

/** The featured Partner Package card. `compact` is the contractor-dashboard version. */
export function PartnerPackageCard({ compact = false, ctaHref = PARTNER_CTA.href }: { compact?: boolean; ctaHref?: string }) {
  return (
    <div className="relative flex h-full flex-col rounded-2xl border-2 border-lw-rust bg-white p-6 shadow-lg shadow-lw-rust/10 md:p-8">
      <span className="absolute -top-3 left-6 inline-flex items-center gap-1 rounded-full bg-lw-rust px-3 py-0.5 text-xs font-bold uppercase tracking-wide text-white">
        <Star className="h-3 w-3" /> {PKG.badge}
      </span>
      <h3 className="text-2xl font-bold tracking-tight text-mkt-ink">{PKG.name}</h3>
      <p className="mt-1 text-mkt-ink/70">{PKG.intro}</p>
      <ul className="mt-4 space-y-2.5">
        {PKG.includes.map((line) => (
          <li key={line} className="flex items-start gap-2.5 text-[15px] text-mkt-ink/80">
            <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-lw-rust" />
            <span>{line}</span>
          </li>
        ))}
      </ul>
      {PKG.boughtSeparately && !compact && <p className="mt-4 text-sm text-mkt-ink/60">Bought separately: {PKG.boughtSeparately}</p>}

      <div className="mt-6 rounded-xl bg-brand-navy p-5 text-white">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-lw-rust">{PKG.founding.label}</p>
        <p className="mt-1 text-4xl font-bold">
          {PKG.founding.price}
          <span className="text-lg font-normal text-white/60">{PKG.founding.per}</span>
        </p>
        <p className="mt-1 text-sm text-white/75">{PKG.founding.terms.charAt(0).toUpperCase() + PKG.founding.terms.slice(1)}</p>
      </div>
      {!compact && (
        <dl className="mt-4 space-y-1.5 text-sm text-mkt-ink/75">
          <div className="flex justify-between gap-4 border-b border-zinc-100 pb-1.5">
            <dt>{PKG.standard.label}</dt>
            <dd className="shrink-0 font-semibold text-mkt-ink">{PKG.standard.price}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt>{PKG.monthly.label}</dt>
            <dd className="shrink-0 font-semibold text-mkt-ink">{PKG.monthly.price}</dd>
          </div>
        </dl>
      )}
      {!compact && <PartnerCheckout />}
      <Link
        href={ctaHref}
        className={`mt-5 inline-flex items-center justify-center gap-2 rounded-md px-5 py-3 font-semibold transition ${
          compact ? 'bg-lw-rust text-white hover:bg-lw-rust-hover' : 'border-2 border-lw-rust text-lw-rust hover:bg-lw-rust/10'
        }`}
      >
        {PARTNER_CTA.label} <ArrowRight className="h-4 w-4" />
      </Link>
      <p className="mt-4 text-xs leading-relaxed text-mkt-ink/60">{PKG.foundingNote}</p>
    </div>
  );
}

/** Partner Pricing section for the Partners page: itemized menu plus the featured package. */
export default function PartnerPricing() {
  return (
    <section id="pricing" className="scroll-mt-24 border-y border-zinc-200 bg-lw-light-bg py-14 md:py-20">
      <div className="container mx-auto max-w-6xl px-4">
        <Reveal className="mx-auto max-w-3xl text-center">
          <p className="lw-label-lg mb-3 !text-lw-rust">Partner pricing</p>
          <h2 className="text-3xl font-bold tracking-tight text-mkt-ink md:text-5xl">{PARTNER_PRICING_HEADLINE}</h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg leading-relaxed text-mkt-ink/70">{PARTNER_PRICING_SUBHEAD}</p>
        </Reveal>

        <div className="mt-12 grid items-start gap-8 lg:grid-cols-[0.95fr_1.05fr]">
          <Reveal className="rounded-2xl border border-zinc-200 bg-white p-6 md:p-8">
            <h3 className="text-xl font-bold tracking-tight text-mkt-ink">Buy only what you need</h3>
            <ul className="mt-5 divide-y divide-zinc-100">
              {PARTNER_MENU.map((row) => (
                <li key={row.item} className="flex items-start justify-between gap-4 py-3">
                  <span className="text-[15px] text-mkt-ink/80">{row.item}</span>
                  <span className="shrink-0 font-semibold tabular-nums text-mkt-ink">{row.price}</span>
                </li>
              ))}
            </ul>
            <Link
              href={PARTNER_CTA.href}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-md border-2 border-lw-rust px-5 py-3 font-semibold text-lw-rust transition hover:bg-lw-rust/10"
            >
              {PARTNER_CTA.label} <ArrowRight className="h-4 w-4" />
            </Link>
          </Reveal>

          <Reveal delay={120}>
            <PartnerPackageCard />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
