import Link from 'next/link';
import { ArrowRight, Camera, CircleCheck as CheckCircle, Clock, CreditCard, CalendarCheck } from 'lucide-react';
import Navigation from '@/components/Navigation';
import { pageMetadata } from '@/lib/seo';
import { MEDIA_SERVICES } from '@/lib/media/catalog';
import { BUNDLES, CONTRACTOR_GROUPS, KEVIN_LOGO_LIGHT, KEVIN_PATH, REALTOR_GROUPS, type Pkg } from '@/lib/partners/kevin-craig';
import Brushstroke from '@/components/brand/Brushstroke';
import HeroPhoto from '@/components/brand/HeroPhoto';
import PhotoStrip from '@/components/brand/PhotoStrip';
import { LIB } from '@/lib/brand/photos';

export const metadata = pageMetadata({
  title: 'ListWorx Media Services: Contractor and Real Estate Photography and Video',
  description:
    'Job, project, and listing photography, film, and websites for contractors and realtors in Middle Tennessee, by featured media partner Kevin Craig. Clear pricing, member discounts, and online booking.',
  path: '/media-services',
});

const request = (name: string) => `${KEVIN_PATH}?package=${encodeURIComponent(name)}#book`;
const shoots = (groups: typeof CONTRACTOR_GROUPS) => groups.filter((g) => g.title !== 'Websites').flatMap((g) => g.items);
const sites = [...CONTRACTOR_GROUPS, ...REALTOR_GROUPS].filter((g) => g.title === 'Websites').flatMap((g) => g.items);

const LISTS = [
  { title: 'For contractors', items: shoots(CONTRACTOR_GROUPS), note: CONTRACTOR_GROUPS[1].note },
  { title: 'For realtors', items: shoots(REALTOR_GROUPS), note: REALTOR_GROUPS[0].note },
];

const ADDONS = [
  ['Agent on camera', 'You, on screen, in your property film.', '$420 to $900'],
  ['Extra vertical reel', 'One more clip for social from the same shoot.', '$270 to $420'],
  ['Neighborhood footage', 'Film of the area around the listing.', '$720 to $1,440'],
];

/** One row in a price list. Fixed prices go to online booking; the rest go to a price request. */
function PriceRow({ item }: { item: Pkg }) {
  const online = MEDIA_SERVICES.find((s) => s.name === item.name);
  return (
    <li className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="font-semibold">{item.name}</p>
        <p className="mt-0.5 text-sm text-white/80">{item.bestFor}</p>
        <p className="text-sm text-white/60">{item.body}{item.hosting ? ` ${item.hosting}.` : ''}</p>
      </div>
      <div className="flex shrink-0 items-center justify-between gap-4 sm:w-[156px] sm:flex-col sm:items-end sm:gap-2">
        <span className="whitespace-nowrap text-base font-bold sm:text-right">{item.price}</span>
        <Link
          href={online ? `/media-services/book?service=${online.code}` : request(item.name)}
          aria-label={`${online ? 'Book' : 'Get a price for'} ${item.name}`}
          className="whitespace-nowrap rounded-md border-2 border-lw-rust px-4 py-1.5 text-sm font-semibold hover:bg-lw-rust/10"
        >
          {online ? 'Book' : 'Get a price'}
        </Link>
      </div>
    </li>
  );
}

const STEPS = [
  { icon: Camera, title: 'Pick a service', desc: 'Choose a package or a single service. If the price depends on the job, we’ll send yours first.' },
  { icon: Clock, title: 'Request a time', desc: 'Pick an open date and start time from our calendar.' },
  { icon: CreditCard, title: 'Pay up front', desc: 'Secure checkout through Stripe. Members see their discount before paying.' },
  { icon: CalendarCheck, title: 'Get confirmed', desc: 'We confirm your appointment by email or suggest another time.' },
];

export default function MediaServicesPage() {
  return (
    <div className="min-h-screen bg-mailer-black text-white">
      <Navigation />

      <section className="relative isolate overflow-hidden bg-mailer-black pb-14 pt-12 md:pb-16 md:pt-16">
        <HeroPhoto src={LIB.videoCrew.src} position="60% 40%" />
        <Brushstroke variant="corner" className="pointer-events-none absolute left-0 top-0 z-10 w-[110px] md:w-[180px]" />
        <div className="absolute left-0 top-0 h-1 w-full bg-lw-rust" />
        {/* Content sits above the corner brush mark; only the eyebrow label is nudged right so it isn't covered. */}
        <div className="container relative z-20 mx-auto max-w-5xl px-4">
          <p className="lw-label !text-white mb-3 pl-[72px] md:pl-[clamp(0px,calc(150px_-_(100vw_-_64rem)_/_2),130px)]">ListWorx Media Services</p>
          <h1 className="text-4xl font-bold tracking-tight md:text-6xl">Look as good online as you are on the job.</h1>
          <p className="mt-5 max-w-2xl text-lg text-white/70">
            Job, project, and listing photography, film, and websites for contractors and realtors. Clear prices, online booking, and
            member discounts.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/media-services/book" className="inline-flex items-center gap-2 rounded-md bg-lw-rust px-6 py-3 font-semibold text-white hover:bg-lw-rust-hover">
              Book a shoot <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="mailto:adeyo@listworx.co?subject=Custom%20media%20quote"
              className="inline-flex items-center gap-2 rounded-md border-2 border-lw-rust px-6 py-3 font-semibold text-white hover:bg-lw-rust/10"
            >
              Request a custom quote
            </a>
          </div>
          <p className="mt-6 text-sm text-white/55">
            ListWorx members save on every eligible service: <strong className="text-white">Growth 5%</strong>,{' '}
            <strong className="text-white">Business Pro 10%</strong>. Discounts are applied automatically when you&apos;re signed in.
          </p>
        </div>
      </section>

      <section className="bg-mailer-black pb-12 md:pb-14">
        <div className="container mx-auto max-w-6xl px-4">
          <PhotoStrip
            photos={[
              { ...LIB.mediaFilming, caption: 'Real estate video' },
              { ...LIB.droneLake, caption: 'Drone photography' },
              { ...LIB.mediaCamera, caption: 'Jobsite photography' },
              { ...LIB.kitchenLake, caption: 'Finished-project photos' },
            ]}
          />
        </div>
      </section>

      <section className="bg-mailer-black pb-12 md:pb-14">
        <div className="container mx-auto max-w-6xl px-4">
          <div className="flex flex-col gap-5 rounded-2xl border border-mailer-border bg-mailer-card p-6 md:flex-row md:items-center md:gap-8 md:p-7">
            <img src={KEVIN_LOGO_LIGHT} alt="Oakridge Visuals" className="h-12 w-auto self-start md:self-center" />
            <p className="flex-1 text-white/75">
              We&apos;re fortunate to have <strong className="text-white">Kevin Craig of Oakridge Visuals</strong> as our featured media partner. He films and
              photographs luxury homes around Nashville, and he shoots every service on this page. You book and pay through ListWorx.
            </p>
            <Link href={KEVIN_PATH} className="inline-flex shrink-0 items-center gap-2 self-start font-semibold text-lw-rust hover:underline md:self-center">
              See Kevin&apos;s work <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-mailer-ink py-12 md:py-14">
        <div className="container mx-auto max-w-6xl px-4">
          <h2 className="text-3xl font-bold md:text-4xl">Packages</h2>
          <p className="mt-2 text-sm text-white/55">Photo, video, and a website together, for about 10% less than buying them one at a time. Bigger homes and bigger sites are quoted.</p>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {BUNDLES.map((p, i) => (
              <div key={p.name} className={`flex flex-col rounded-2xl border bg-mailer-card p-7 ${i === 1 ? 'border-lw-rust' : 'border-mailer-border'}`}>
                <h3 className="text-lg font-bold">{p.name}</h3>
                <div className="mt-3 text-4xl font-bold">{p.price}</div>
                <p className="mt-3 text-sm text-white/65">For {p.bestFor.charAt(0).toLowerCase() + p.bestFor.slice(1)}</p>
                <ul className="mt-5 flex-1 space-y-2 text-sm text-white/75">
                  {[p.body, p.hosting].map((line) => (
                    <li key={line} className="flex items-start gap-2.5">
                      <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-lw-rust" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
                <Link href={request(p.name)} aria-label={`Request ${p.name}`} className="mt-6 block rounded-md bg-lw-rust px-4 py-2.5 text-center text-sm font-semibold hover:bg-lw-rust-hover">
                  Request this package
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-mailer-black py-12 md:py-14">
        <div className="container mx-auto grid max-w-6xl gap-10 px-4 lg:grid-cols-2">
          {LISTS.map((l) => (
            <div key={l.title}>
              <h2 className="text-3xl font-bold">{l.title}</h2>
              <p className="mt-2 text-sm text-white/55">Photo and film. Book on its own.</p>
              <ul className="mt-6 divide-y divide-mailer-border rounded-2xl border border-mailer-border bg-mailer-card">
                {l.items.map((item) => <PriceRow key={item.name} item={item} />)}
              </ul>
              <p className="mt-4 text-sm text-white/55">{l.note}</p>
            </div>
          ))}
          <div>
            <h2 className="text-3xl font-bold">Websites</h2>
            <p className="mt-2 text-sm text-white/55">Every site works on phones, includes basic SEO, and comes with an editor.</p>
            <ul className="mt-6 divide-y divide-mailer-border rounded-2xl border border-mailer-border bg-mailer-card">
              {sites.map((item) => <PriceRow key={item.name} item={item} />)}
            </ul>
            <p className="mt-4 text-sm text-white/55">{REALTOR_GROUPS[2].note}</p>
          </div>
          <div>
            <h2 className="text-3xl font-bold">Add-ons</h2>
            <p className="mt-2 text-sm text-white/55">Added to a film when you request it. Not sold on their own.</p>
            <ul className="mt-6 divide-y divide-mailer-border rounded-2xl border border-mailer-border bg-mailer-card">
              {ADDONS.map(([name, summary, price]) => (
                <li key={name} className="flex items-center justify-between gap-4 p-5">
                  <div>
                    <p className="font-semibold">{name}</p>
                    <p className="text-sm text-white/60">{summary}</p>
                  </div>
                  <span className="shrink-0 text-lg font-bold">{price}</span>
                </li>
              ))}
            </ul>
            <div className="mt-6 rounded-2xl border border-mailer-border bg-mailer-card/60 p-5 text-sm text-white/65">
              <p className="font-semibold text-white">Need something else?</p>
              <p className="mt-1">
                Multiple locations, larger projects, or real estate listing shoots outside these packages?{' '}
                <a className="font-semibold text-lw-rust underline" href="mailto:adeyo@listworx.co?subject=Custom%20media%20quote">
                  Request a custom quote
                </a>
                .
              </p>
              <p className="mt-3 text-white/50">Matterport 3D scanning is not available yet.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-mailer-ink py-12 md:py-14">
        <div className="container mx-auto max-w-6xl px-4">
          <h2 className="text-3xl font-bold">How booking works</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <div key={s.title} className="rounded-2xl border border-mailer-border bg-mailer-card p-6">
                <s.icon className="h-6 w-6 text-lw-rust" />
                <p className="mt-4 text-xs font-bold uppercase tracking-widest text-white/40">Step {i + 1}</p>
                <p className="mt-1 font-semibold">{s.title}</p>
                <p className="mt-1 text-sm text-white/60">{s.desc}</p>
              </div>
            ))}
          </div>
          <p className="mt-8 max-w-3xl text-sm text-white/55">
            Media services are paid 100% up front. When a price depends on the job, we confirm it with you before you pay. Your requested time is held for you while you check out, and it is not final until we
            confirm it. Drone work happens only where it is legally permitted and operationally feasible. If we can&apos;t find a time that works for
            you, we&apos;ll cancel and refund your order.
          </p>
          <p className="mt-3 text-sm text-white/55">
            Already booked?{' '}
            <Link href="/media-services/orders" className="font-semibold text-lw-rust underline">
              See your orders
            </Link>
            .
          </p>
        </div>
      </section>
    </div>
  );
}
