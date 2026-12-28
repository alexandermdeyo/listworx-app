import Link from 'next/link';
import {
  ShieldCheck,
  FileCheck,
  Clock,
  Star,
  ClipboardList,
  MessageSquareText,
  ArrowRight,
} from 'lucide-react';
import Navigation from '@/components/Navigation';
import { Button } from '@/components/ui/button';
import { PageShell } from '@/components/design-system';
import { Reveal } from '@/components/motion';
import HomeownerHero from '@/components/site/HomeownerHero';
import { BrandHomeHero, BrandPathways, BrandFeaturedManual } from '@/components/brand/HomeBrandSections';
import IroncladBadge from '@/components/site/IroncladBadge';
import PhotoDark from '@/components/site/PhotoDark';
import CountUp from '@/components/site/CountUp';
import FeaturedMediaPartner from '@/components/partners/FeaturedMediaPartner';
import HomepageTrustBars from '@/components/site/HomepageTrustBars';
import FaqSection from '@/components/site/FaqSection';
import InsiderSignupForm from '@/components/newsletter/InsiderSignupForm';
import SocialFollow from '@/components/brand/SocialFollow';
import HolidayBanner from '@/components/site/HolidayBanner';
import ContractorRecruitBar from '@/components/site/ContractorRecruitBar';
import { pageMetadata, homepageStructuredData } from '@/lib/seo';
import JsonLd from '@/components/seo/JsonLd';
import { BRAND_PHOTOS } from '@/lib/brand/photos';

export const metadata = pageMetadata({
  title: 'ListWorx | Vetted Home Service Contractor Referral Network',
  description:
    'ListWorx matches homeowners and realtors with up to three vetted, licensed, and insured home service contractors. Free for homeowners and realtors. Built in Gallatin, TN for Sumner County, Nashville, and Middle Tennessee.',
  path: '',
});

// Rebuild hourly so seasonal banners switch on and off by date without a redeploy.
export const revalidate = 3600;

const homeownerFaqs = [
  {
    q: 'Does ListWorx cost anything for homeowners?',
    a: "No. ListWorx is free for homeowners and realtors, and joining the network is free for contractors too. You're never charged, and no contractor pays for your individual request.",
  },
  {
    q: 'How fast will I be matched?',
    a: 'In under 30 seconds. As soon as you submit a request, up to three matched contractor profiles show right on your screen. The same details go to your email and stay in your dashboard.',
  },
  {
    q: 'How are the contractors vetted?',
    a: 'Every pro is checked against IronClad Standards before they can take a referral: active license and insurance, professional communication, no history of ghosting customers, and a 24-hour response commitment.',
  },
  {
    q: 'What information do the contractors get about me?',
    a: 'None of your contact details. Each matched contractor sees the service type, the county, and a short summary of the job, no name, phone, or email. You get their info and decide who to call.',
  },
  {
    q: 'Why only three contractors per request?',
    a: 'Most lead services blast your number to a dozen companies. We send you up to three matches for your trade and area, and you choose who to contact. No phone blowing up.',
  },
  {
    q: 'What if a job goes wrong?',
    a: 'Tell us. Every job is followed by a quick survey on response time, quality, and professionalism. Pros who fall below IronClad Standards lose their place in the network.',
  },
];

const standards = [
  {
    icon: FileCheck,
    title: 'License & entity verified',
    body: 'Business license, insurance, and legal entity confirmed before a contractor ever receives a referral.',
  },
  {
    icon: ShieldCheck,
    title: 'Insurance kept current',
    body: 'Active general liability and workers-comp are a condition of staying in the network, not a one-time check.',
  },
  {
    icon: Clock,
    title: '24-hour response',
    body: 'Every match is committed to acknowledging your request within a day. No black holes.',
  },
  {
    icon: Star,
    title: 'Rated by real homeowners',
    body: 'Reviews come only from verified homeowners after confirmed jobs. Fall below standard and you’re removed.',
  },
];

const steps = [
  {
    n: '01',
    icon: ClipboardList,
    title: 'Describe the project',
    body: 'Tell us what you need and where. Two minutes from your phone, no account required.',
  },
  {
    n: '02',
    icon: MessageSquareText,
    title: 'Get matched',
    body: "Up to three verified contractors for your trade and area. You'll only see trades a verified pro actually covers in your county. Your details stay private until you reach out.",
  },
  {
    n: '03',
    icon: ShieldCheck,
    title: 'Get it done',
    body: 'Call the one you like, schedule the work, and rate them when it’s finished. That rating keeps the network honest.',
  },
];

export default function LandingPage() {
  return (
    <PageShell surface="marketing">
      <JsonLd data={homepageStructuredData} />
      <Navigation variant="navy" />
      <HolidayBanner />

      {/* BRAND REDESIGN: laid out to match the approved homepage mockup */}
      <BrandHomeHero />
      <BrandPathways />
      <FeaturedMediaPartner />
      <BrandFeaturedManual />


      {/* Homeowner request entry point (JobRequestWidget), unchanged logic */}
      <HomeownerHero variant="section" />
      <ContractorRecruitBar />

      {/* ============================================================= */}
      {/* TRUST BARS — partner companies + featured network contractors */}
      {/* admin: /admin/crm/partners  &  /admin/crm/contractors        */}
      {/* ============================================================= */}
      <HomepageTrustBars />

      {/* ============================================================= */}
      {/* HOW IT WORKS — asymmetric, light                             */}
      {/* ============================================================= */}
      <section id="how-it-works" className="container mx-auto scroll-mt-24 px-4 py-12 md:py-14">
        <Reveal className="mb-8 max-w-2xl">
          <p className="lw-label-lg mb-3 !text-brand-orange">How it works</p>
          <h2 className="text-3xl font-bold tracking-tight text-brand-ink md:text-5xl">
            Three steps. No profile scrolling.
          </h2>
        </Reveal>

        <div className="space-y-16 md:space-y-24">
          {/* Row 1 — copy left, photo right (balanced halves) */}
          <Reveal className="grid items-center gap-10 md:grid-cols-2 lg:gap-10">
            <div className="flex gap-5">
              <span className="text-5xl font-bold text-brand-orange/25">{steps[0].n}</span>
              <div>
                <h3 className="text-xl font-bold text-brand-ink">{steps[0].title}</h3>
                <p className="mt-2 text-brand-ink/70">{steps[0].body}</p>
              </div>
            </div>
            <div className="lw-figure-zoom aspect-[4/3] overflow-hidden rounded-2xl border border-zinc-200 shadow-sm">
              <img
                src="/images/redesign/jobrequest_phone-screenshot-man-dog.webp"
                alt="A homeowner starting a job request on his phone"
                className="h-full w-full object-cover"
                loading="lazy"
              />
            </div>
          </Reveal>

          {/* Row 2 — middle step, centered, carried by the numbers instead of a photo */}
          <Reveal className="border-y border-zinc-200 py-8 text-center">
            <span className="mx-auto block text-5xl font-bold text-brand-orange/25">{steps[1].n}</span>
            <h3 className="mt-2 text-xl font-bold text-brand-ink">{steps[1].title}</h3>
            <p className="mx-auto mt-2 max-w-xl text-brand-ink/70">{steps[1].body}</p>
            <div className="mx-auto mt-6 flex flex-col items-center gap-8 sm:flex-row sm:justify-center sm:gap-8">
              <div className="flex items-baseline gap-3">
                <span className="text-6xl font-bold text-brand-orange md:text-7xl">
                  <CountUp value={3} />
                </span>
                <span className="max-w-[9rem] text-left text-sm font-medium uppercase tracking-widest text-brand-ink/60">
                  verified matches, max
                </span>
              </div>
              <span className="hidden h-14 w-px bg-zinc-300 sm:block" />
              <div className="flex items-baseline gap-3">
                <span className="text-6xl font-bold text-brand-ink md:text-7xl">
                  <CountUp value={30} prefix="<" suffix="s" />
                </span>
                <span className="max-w-[10rem] text-left text-sm font-medium uppercase tracking-widest text-brand-ink/60">
                  to see them on screen
                </span>
              </div>
            </div>
          </Reveal>

          {/* Row 3 — photo left, copy right (mirror of row 1) */}
          <Reveal className="grid items-center gap-10 md:grid-cols-2 lg:gap-10">
            <div className="lw-figure-zoom order-2 aspect-[4/3] overflow-hidden rounded-2xl border border-zinc-200 shadow-sm md:order-1">
              <img
                src="/images/redesign/results_kitchen-white-cabinets.webp"
                alt="A finished kitchen with new white cabinetry"
                className="h-full w-full object-cover"
                loading="lazy"
              />
            </div>
            <div className="order-1 flex gap-5 md:order-2">
              <span className="text-5xl font-bold text-brand-orange/25">{steps[2].n}</span>
              <div>
                <h3 className="text-xl font-bold text-brand-ink">{steps[2].title}</h3>
                <p className="mt-2 text-brand-ink/70">{steps[2].body}</p>
              </div>
            </div>
          </Reveal>
        </div>

        <Reveal className="mt-8">
          <Link href="/request">
            <Button size="lg" className="bg-brand-orange text-white hover:bg-brand-orange-hover">
              Start a request, free
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </Reveal>
      </section>

      {/* ============================================================= */}
      {/* IRONCLAD STANDARDS — dark mailer band, no photo               */}
      {/* ============================================================= */}
      <section className="relative overflow-hidden bg-brand-navy-deep text-white">
        <div className="h-1 w-full bg-brand-orange" />

        <div className="container mx-auto grid gap-8 px-4 py-12 md:py-14 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <Reveal className="flex justify-center lg:justify-start">
            <IroncladBadge
              variant="standards"
              reveal
              className="h-52 md:h-64 lg:h-72"
              href="/ironclad"
            />
          </Reveal>

          <div>
            <Reveal>
              <p className="lw-label-lg mb-3">The IronClad Standard</p>
              <h2 className="text-3xl font-bold tracking-tight md:text-5xl">
                A badge only means something if it can be taken away.
              </h2>
              <p className="mt-4 max-w-xl text-white/65 md:text-lg">
                IronClad isn&apos;t a directory listing. It&apos;s a standard every
                ListWorx contractor is held to, checked up front, monitored after,
                and enforced.
              </p>
            </Reveal>

            <div className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2">
              {standards.map((s, i) => {
                const Icon = s.icon;
                return (
                  <Reveal key={s.title} delay={i * 80} className="flex gap-3">
                    <Icon className="mt-0.5 h-6 w-6 shrink-0 text-brand-orange" />
                    <div>
                      <h3 className="font-bold text-white">{s.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-white/60">
                        {s.body}
                      </p>
                    </div>
                  </Reveal>
                );
              })}
            </div>

            <Reveal delay={120}>
              <div className="mt-8 flex flex-wrap items-center gap-x-10 gap-y-6 border-t border-white/10 pt-8">
                <div>
                  <div className="text-3xl font-bold text-brand-orange md:text-4xl">
                    <CountUp value={100} suffix="%" />
                  </div>
                  <div className="text-xs uppercase tracking-widest text-white/50">
                    Licenses checked where required
                  </div>
                </div>
                <div>
                  <div className="text-3xl font-bold text-brand-orange md:text-4xl">
                    <CountUp value={24} suffix="hr" />
                  </div>
                  <div className="text-xs uppercase tracking-widest text-white/50">
                    Response commitment
                  </div>
                </div>
                <div>
                  <div className="text-3xl font-bold text-brand-orange md:text-4xl">
                    <CountUp value={3} />
                  </div>
                  <div className="text-xs uppercase tracking-widest text-white/50">
                    Verified matches / request
                  </div>
                </div>
                <Link href="/ironclad" className="ml-auto">
                  <Button
                    variant="outline"
                    className="border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white"
                  >
                    Read the full standard
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ============================================================= */}
      {/* WHAT "VERIFIED" MEANS — light, photo-led, image bleeds left  */}
      {/* ============================================================= */}
      <section className="overflow-hidden border-y border-zinc-200 bg-brand-mist py-12 md:py-14">
        <div className="container mx-auto px-4">
          <div className="grid items-center gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-10">
            <Reveal className="flex justify-center">
              <IroncladBadge
                variant="standards"
                reveal
                className="h-64 drop-shadow-2xl sm:h-72 md:h-80 lg:h-[22rem]"
                href="/ironclad"
              />
            </Reveal>

            <Reveal>
              <p className="lw-label-lg mb-3 !text-brand-orange">The IronClad badge</p>
              <h2 className="text-3xl font-bold tracking-tight text-brand-ink md:text-4xl">
                See this badge? The contractor&apos;s been vetted.
              </h2>
              <p className="mt-4 text-lg text-brand-ink/75">
                The IronClad badge means ListWorx reviewed the business and the contractor agreed to a
                standard they can be removed for breaking. It&apos;s a badge we can pull, not one we
                hand out.
              </p>
              <ul className="mt-6 space-y-4">
                {[
                  'License, insurance, and entity checked before the first referral.',
                  'Coverage monitored for as long as they’re in the network.',
                  'Rated by verified homeowners after real, confirmed jobs.',
                  'Slip below the standard and the referrals stop.',
                ].map((line, i) => (
                  <Reveal as="li" key={line} delay={i * 70} className="flex items-start gap-3">
                    <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-orange" />
                    <span className="text-brand-ink/75">{line}</span>
                  </Reveal>
                ))}
              </ul>
              <div className="mt-8">
                <Link href="/ironclad">
                  <Button variant="outlineOrange">
                    See every standard
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </Reveal>
          </div>

          {/* The two marks on a dark lineup so each badge sits on matching stock */}
          <Reveal className="mt-8 md:mt-10">
            <div className="rounded-3xl border border-mailer-border bg-mailer-ink p-8 md:p-12">
              <p className="lw-label-lg mb-2 !text-brand-orange">The two marks</p>
              <h3 className="text-2xl font-bold tracking-tight text-white md:text-3xl">
                One standard. Two ways it shows up.
              </h3>
              <p className="mt-3 max-w-2xl text-white/70">
                Every badge here traces back to the same IronClad Standard. The difference is how
                far a contractor has gone to earn it.
              </p>

              <div className="mx-auto mt-6 grid max-w-3xl gap-6 sm:grid-cols-2 sm:gap-8">
                {(
                  [
                    {
                      variant: 'standards',
                      href: '/ironclad',
                      name: 'IronClad Standards',
                      blurb:
                        'The standard every ListWorx contractor is checked against, monitored on, and held to. It is the badge homeowners look for.',
                    },
                    {
                      variant: 'partner',
                      href: '/ironclad',
                      name: 'IronClad Certified Partner',
                      blurb:
                        'A contractor who has cleared IronClad certification and holds an active place in the network.',
                    },
                  ] as const
                ).map((b, i) => (
                  <Reveal
                    key={b.name}
                    delay={i * 90}
                    className="rounded-2xl border border-mailer-border bg-mailer-card p-6 text-center"
                  >
                    <div className="flex justify-center">
                      <IroncladBadge
                        variant={b.variant}
                        reveal
                        hover={false}
                        href={b.href}
                        className="h-28 md:h-32"
                      />
                    </div>
                    <p className="mt-5 font-bold text-white">{b.name}</p>
                    <p className="mt-2 text-sm leading-relaxed text-white/75">{b.blurb}</p>
                  </Reveal>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============================================================= */}
      {/* RESULTS — magazine spread, two offset photos                 */}
      {/* ============================================================= */}
      <section className="container mx-auto px-4 py-12 md:py-14">
        <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <Reveal className="lw-figure-zoom overflow-hidden rounded-2xl border border-zinc-200 shadow-lg">
            <img
              src="/images/redesign/results_living-room-fireplace-lake.webp"
              alt="A finished great room with stone fireplace and lake view at sunset"
              className="block w-full object-cover"
              loading="lazy"
            />
          </Reveal>

          <div className="lg:pl-6">
            <Reveal>
              <p className="text-2xl font-bold leading-snug tracking-tight text-brand-ink md:text-3xl">
                The job&apos;s done when you&apos;d recommend them without thinking
                twice.
              </p>
              <p className="mt-4 text-brand-ink/65">
                Contractors stay in the network by keeping the IronClad Standards, not by
                spending more. Payment never buys placement.
              </p>
            </Reveal>

            <Reveal delay={120} className="lw-figure-zoom mt-8 overflow-hidden rounded-2xl border border-zinc-200 shadow-md sm:w-[80%] lg:ml-auto">
              <img
                src="/images/redesign/results_house-exterior-dusk.webp"
                alt="A home exterior photographed at dusk after exterior work"
                className="block w-full object-cover"
                loading="lazy"
              />
            </Reveal>
          </div>
        </div>
      </section>

      {/* ============================================================= */}
      {/* FAQ — homeowner-facing                                       */}
      {/* ============================================================= */}
      <FaqSection
        items={homeownerFaqs}
        tone="light"
        title="Before you send your first request."
        intro="The questions homeowners ask us most."
        className="border-y border-zinc-200"
        dense
      />

      {/* ============================================================= */}
      {/* NEWSLETTER — slim signup band                                */}
      {/* ============================================================= */}
      <section id="newsletter" className="scroll-mt-24 border-b border-zinc-200 bg-brand-mist py-12 md:py-16">
        <div className="container mx-auto grid max-w-5xl items-center gap-10 px-4 md:grid-cols-[0.8fr_1.2fr]">
          <Reveal className="text-center md:text-left">
            <Link href="/newsletter" className="group mx-auto block w-48 md:mx-0 md:w-56" aria-label="See The ListWorx Insider">
              <img
                src="/newsletter/listworx-insider-issue-01-cover.webp"
                alt="Cover of The ListWorx Insider newsletter"
                width={1275}
                height={1650}
                loading="lazy"
                className="w-full rounded-md border border-zinc-200 bg-white shadow-[0_24px_48px_-24px_rgba(10,34,55,0.45)] transition group-hover:-translate-y-1"
              />
            </Link>
            <p className="lw-label-lg mt-6 mb-2 !text-brand-orange">The ListWorx Insider</p>
            <h2 className="text-2xl font-bold tracking-tight text-brand-ink md:text-3xl">Our free newsletter</h2>
            <p className="mt-3 text-brand-ink/70">
              One email, twice a month. Real numbers, real standards, and the contractors and partners raising the bar in Middle Tennessee.
            </p>
            <Link href="/newsletter" className="mt-4 inline-flex items-center gap-1.5 font-semibold text-brand-orange hover:underline">
              See the current issue <ArrowRight className="h-4 w-4" />
            </Link>
          </Reveal>
          <Reveal delay={80}>
            <InsiderSignupForm source="homepage" />
            <SocialFollow />
          </Reveal>
        </div>
      </section>

      {/* ============================================================= */}
      {/* REALTORS BRIDGE — light, image right                         */}
      {/* ============================================================= */}
      <section className="overflow-hidden border-y border-zinc-200 bg-white py-12 md:py-14">
        <div className="container mx-auto grid items-center gap-8 px-4 lg:grid-cols-2">
          <Reveal className="order-2 lg:order-1">
            <p className="lw-label-lg mb-3 !text-brand-orange">For real estate pros</p>
            <h2 className="text-3xl font-bold tracking-tight text-brand-ink md:text-4xl">
              Refer a contractor without putting your name on the line.
            </h2>
            <p className="mt-4 max-w-xl text-brand-ink/70">
              Pre-listing prep, post-inspection repairs, move-in work. Send one
              request and reliably connect your clients with a shortlist of
              verified pros. Free for agents, and your client&apos;s info stays
              private until you share it.
            </p>
            <Link href="/realtors" className="mt-8 inline-block">
              <Button size="lg" variant="outlineOrange">
                How it works for agents
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </Reveal>

          <Reveal className="lw-figure-zoom relative order-1 overflow-hidden rounded-2xl border border-zinc-200 shadow-[0_30px_60px_-40px_rgba(31,31,31,0.5)] lg:order-2">
            <img
              src="/images/redesign/realtor_couple-consultation-laptop.webp"
              alt="A real estate agent reviewing options with clients at a kitchen table"
              className="block w-full object-cover"
              loading="lazy"
            />
          </Reveal>
        </div>
      </section>

      {/* ============================================================= */}
      {/* CONTRACTOR BRIDGE — dark mailer hit, full-bleed photo         */}
      {/* ============================================================= */}
      <section className="relative">
        <PhotoDark
          src={BRAND_PHOTOS.contractorBridge.src}
          alt={BRAND_PHOTOS.contractorBridge.alt}
          className="lw-photo-dark--contractor min-h-[440px] md:min-h-[480px]"
          bri={0.98}
          objectPosition="center 30%"
        >
          <div className="lw-photo-dark__content container mx-auto flex min-h-[440px] flex-col justify-end px-4 py-10 md:min-h-[480px] md:py-12">
            <Reveal className="max-w-2xl">
              <div className="mb-5 flex items-center gap-4 md:gap-5">
                <p className="lw-label-lg">For contractors</p>
                <IroncladBadge variant="partner" hover={false} className="h-16 md:h-20" />
              </div>
              <h2 className="text-3xl font-bold leading-[1.1] tracking-tight text-white md:text-5xl">
                Real work. Real standards. A partner in your growth.
              </h2>
              <p className="mt-4 max-w-xl text-white/75 md:text-lg">
                Joining the ListWorx network is free, and nobody pays per lead.
                Want more help winning work? Growth and Business Pro add marketing
                and business-growth support. Every member is reviewed against
                IronClad Standards.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link href="/apply">
                  <Button size="lg" className="bg-brand-orange text-white hover:bg-brand-orange-hover">
                    Join ListWorx Free
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/contractors">
                  <Button
                    size="lg"
                    variant="outline"
                    className="border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white"
                  >
                    Why partner with us
                  </Button>
                </Link>
              </div>
              <Link
                href="/scorecard"
                className="mt-5 inline-flex items-center gap-2 text-sm font-semibold !text-white underline-offset-4 hover:!text-brand-orange hover:underline md:text-base"
              >
                Not ready to join? Get your free Business Growth Score
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Reveal>
          </div>
        </PhotoDark>
      </section>
    </PageShell>
  );
}
