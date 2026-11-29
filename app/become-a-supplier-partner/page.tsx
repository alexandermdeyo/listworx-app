import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import Link from 'next/link';
import { CircleCheck as CheckCircle, ArrowRight, Store } from 'lucide-react';
import Navigation from '@/components/Navigation';
import { PageShell } from '@/components/design-system';
import { Reveal } from '@/components/motion';
import { Button } from '@/components/ui/button';
import PartnerInquiryForm from '@/components/site/PartnerInquiryForm';
import PartnerCards from '@/components/partners/PartnerCards';
import PartnerPricing from '@/components/partners/PartnerPricing';

export const metadata: Metadata = pageMetadata({
  title: 'Become a Supplier Partner | ListWorx',
  description:
    'Put your business in front of every ListWorx contractor, featured placement in their dashboard, a logo on the homepage, and newsletter mentions.',
  path: '/become-a-supplier-partner',
});

const WHAT_YOU_GET = [
  'Featured placement in every contractor’s dashboard, the exact audience buying what you sell',
  'Logo on the ListWorx homepage',
  'Mentions in the ListWorx newsletter',
  'Occasional promotional content, including shoots filmed at your location',
];

export default function SupplierPartnerPage() {
  return (
    <PageShell surface="marketing">
      <Navigation variant="light" />

      {/* ================= HERO ================= */}
      <section className="relative overflow-hidden border-b border-zinc-200 bg-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -left-28 h-80 w-80 rounded-full bg-lw-rust/[0.07] blur-3xl"
        />
        <div className="container relative mx-auto grid items-center gap-12 px-4 py-12 md:py-16 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="max-w-2xl">
            <Reveal immediate delay={0}>
              <p className="lw-label-lg mb-3 !text-lw-rust">
                <span className="inline-flex items-center gap-2">
                  <Store className="h-4 w-4" />
                  Become a Supplier Partner
                </span>
              </p>
              <h1 className="text-4xl font-bold leading-[1.05] tracking-tight text-mkt-ink md:text-6xl">
                Get your business in front of every ListWorx contractor
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-mkt-ink/70 md:text-xl">
                ListWorx contractors buy materials every week. Put your name where they&apos;re
                already looking.
              </p>
            </Reveal>
            <Reveal immediate delay={120}>
              <div className="mt-8">
                <div className="flex flex-wrap gap-3">
                  <Link href="#inquire">
                    <Button size="lg" className="bg-lw-rust text-white hover:bg-lw-rust-hover">
                      Become a Partner
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                  <Link href="#pricing">
                    <Button size="lg" variant="outline" className="border-2 border-lw-rust bg-transparent text-lw-rust hover:bg-lw-rust/10">
                      See pricing
                    </Button>
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>

          <Reveal immediate delay={200} className="relative hidden lg:block">
            <div className="lw-figure-zoom relative ml-auto w-full max-w-[560px] overflow-hidden rounded-2xl border border-zinc-200 shadow-[0_40px_80px_-40px_rgba(31,31,31,0.5)]">
              <img
                src="/images/brand/contractor-van.webp"
                alt="A contractor beside his work van, ready for the next job"
                className="block h-full w-full object-cover"
                style={{ objectPosition: '30% 40%' }}
                loading="eager"
              />
            </div>
          </Reveal>
        </div>
      </section>

      {/* ================= WHAT YOU GET ================= */}
      <section className="container mx-auto px-4 py-12 md:py-16">
        <div className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
          <Reveal>
            <p className="lw-label-lg mb-3 !text-lw-rust">What you get</p>
            <h2 className="text-3xl font-bold tracking-tight text-mkt-ink md:text-4xl">
              A direct line to the people spending the money.
            </h2>
            <ul className="mt-8 space-y-5">
              {WHAT_YOU_GET.map((line, i) => (
                <Reveal as="li" key={line} delay={i * 70} className="flex items-start gap-3">
                  <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-lw-rust" />
                  <span className="text-lg text-mkt-ink/75">{line}</span>
                </Reveal>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={120} className="lw-figure-zoom overflow-hidden rounded-2xl border border-zinc-200 shadow-[0_30px_60px_-40px_rgba(31,31,31,0.5)]">
            <img
              src="/images/library/plans-new-build-a.webp"
              alt="Two builders reviewing plans on a new build"
              className="block h-full w-full object-cover"
              loading="lazy"
            />
          </Reveal>
        </div>
      </section>

      {/* ================= PARTNER PRICING (approved 2026-11-29) ================= */}
      <PartnerPricing />

      {/* ================= CONDITION ================= */}
      <section className="py-8">
        <div className="container mx-auto max-w-3xl px-4 text-center">
          <p className="text-mkt-ink/70">
            Partners display ListWorx materials at their location. It&apos;s part of being a partner, not an add-on.
          </p>
        </div>
      </section>

      {/* ================= CURRENT PARTNERS (cards, hidden until partners are added) ===== */}
      <PartnerCards
        title="Current ListWorx partners"
        intro="These businesses support ListWorx contractors with products, services and member perks."
      />

      {/* ================= INQUIRY FORM ================= */}
      <section id="inquire" className="container mx-auto scroll-mt-24 px-4 py-12 md:py-16">
        <div className="mx-auto max-w-2xl">
          <Reveal className="mb-8">
            <p className="lw-label-lg mb-3 !text-lw-rust">Start the conversation</p>
            <h2 className="text-3xl font-bold tracking-tight text-mkt-ink md:text-4xl">
              Tell us about your business.
            </h2>
            <p className="mt-3 text-mkt-ink/70">
              A few details and we&apos;ll follow up about Founding Supplier partnership.
            </p>
          </Reveal>
          <Reveal delay={80}>
            <PartnerInquiryForm kind="supplier" />
          </Reveal>
        </div>
      </section>
    </PageShell>
  );
}
