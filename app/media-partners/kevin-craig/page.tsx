import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/jost/400.css';
import '@fontsource/jost/500.css';
import './kevin.css';
import Link from 'next/link';
import Navigation from '@/components/Navigation';
import { pageMetadata } from '@/lib/seo';
import Film from '@/components/partners/kevin/Film';
import BookLink from '@/components/partners/kevin/BookLink';
import BookKevinForm from '@/components/partners/kevin/BookKevinForm';
import { BUNDLES, CONTRACTOR_GROUPS, FILMS, HOSTING, JOURNAL, KEVIN_LOGO, KEVIN_PATH, PHOTOS, REALTOR_GROUPS, type Pkg } from '@/lib/partners/kevin-craig';

export const metadata = pageMetadata({
  title: 'Kevin Craig, Oakridge Visuals | ListWorx Media Partner',
  description:
    'Film, photography and websites by Kevin Craig of Oakridge Visuals, for contractors, builders and realtors around Nashville. See the packages and book through ListWorx.',
  path: KEVIN_PATH,
});

function Row({ p }: { p: Pkg }) {
  const fixed = p.price.startsWith('$') && !p.price.includes(' to ');
  return (
    <li className="grid gap-x-8 gap-y-2 border-t border-current/20 py-6 md:grid-cols-[1.1fr_1.7fr_auto] md:items-start" style={{ borderColor: 'rgba(34,32,26,.2)' }}>
      <div>
        <h4 className="kc-serif text-[27px] leading-tight">{p.name}</h4>
        <p className="mt-1 text-[16px] opacity-75">{p.bestFor}</p>
      </div>
      <p>{p.body}</p>
      <div className="flex flex-wrap items-center justify-between gap-3 md:w-[210px] md:flex-col md:items-end md:text-right">
        <div>
          <p className="kc-serif text-[27px] leading-tight">{p.price}</p>
          {p.hosting && <p className="text-[15px] opacity-75">{p.hosting}</p>}
        </div>
        <BookLink pkg={p.name} className="inline-flex min-h-[44px] items-center font-medium underline decoration-[#a08250] decoration-2 underline-offset-4">
          {fixed ? 'Book this' : 'Get a quote'}
        </BookLink>
      </div>
    </li>
  );
}

function Packages({ groups }: { groups: typeof CONTRACTOR_GROUPS }) {
  return (
    <>
      {groups.map((g) => (
        <div key={g.title} className="mt-12">
          <h3 className="kc-serif mb-4 text-[34px] leading-none text-[#7d6236]">{g.title}</h3>
          <ul>{g.items.map((p) => <Row key={p.name} p={p} />)}</ul>
          {g.note && <p className="border-t pt-5 text-[16px] opacity-80" style={{ borderColor: 'rgba(34,32,26,.2)' }}>{g.note}</p>}
        </div>
      ))}
    </>
  );
}

export default function KevinCraigPage() {
  return (
    <div className="kc min-h-screen">
      <Navigation variant="navy" />

      <section className="kc-wrap pb-14 pt-10 md:pt-14">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
          <img src={KEVIN_LOGO} alt="Oakridge Visuals" className="h-12 w-auto md:h-14" />
          <span className="border-l border-[#22201a]/30 pl-6 text-[16px]">Featured Media Partner of <strong className="font-medium">List<span className="text-[#b8480c]">Worx</span></strong></span>
        </div>
        <h1 className="kc-serif mt-10 max-w-[17ch] text-[46px] leading-[1.02] md:text-[82px]">You built something beautiful. Let people see it.</h1>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-[62ch] space-y-4 text-[19px]">
            <p className="kc-serif text-[29px] leading-[1.2] md:text-[34px]">We’re extremely fortunate to have partnered with Kevin Craig and Oakridge Visuals.</p>
            <p>Kevin films and photographs luxury homes around Nashville, and he puts the same care into every job. Work at this level can be hard for a contractor or a realtor to find, let alone book. Now it’s part of ListWorx, and we’re proud to put his name next to ours.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href="#book" className="kc-btn">Book Kevin</a>
            <a href="#films" className="kc-btn kc-btn-line">Watch his films</a>
          </div>
        </div>
        <figure className="mt-10">
          <img src={PHOTOS.front.src} alt={PHOTOS.front.alt} className="aspect-[4/3] w-full rounded-md object-cover md:aspect-[21/10]" />
          <figcaption className="mt-3 text-[15px] opacity-75">Motivational Mansion, Franklin. Photographed by Kevin Craig.</figcaption>
        </figure>
      </section>

      <section className="kc-dark py-16 md:py-24">
        <div className="kc-wrap grid items-center gap-10 md:grid-cols-[.8fr_1.2fr] md:gap-16">
          <img src={PHOTOS.kevin.src} alt={PHOTOS.kevin.alt} loading="lazy" className="aspect-[4/5] w-full rounded-md object-cover" />
          <div>
            <h2 className="kc-serif text-[40px] leading-[1.05] md:text-[60px]">One person, from the first call to the last file.</h2>
            <p className="mt-6 max-w-[56ch] text-[19px]">Kevin is the owner and director of Oakridge Visuals in Franklin, Tennessee. He spent five years in commercial film and brand work before opening the studio. He’s on every shoot and in every edit.</p>
            <p className="mt-4 max-w-[56ch] text-[19px]">He shoots in Franklin, Brentwood, Belle Meade, College Grove, Leiper’s Fork and Nashville, mostly luxury homes. That same eye is available for your finished kitchen, your roof, or your next listing.</p>
          </div>
        </div>
      </section>

      <section id="films" className="kc-wrap scroll-mt-24 py-16 md:py-24">
        <h2 className="kc-serif text-[40px] leading-[1.05] md:text-[60px]">Watch his work</h2>
        <div className="mt-10 grid gap-10 md:grid-cols-2">{FILMS.map((f) => <Film key={f.vimeoId} {...f} />)}</div>
      </section>

      <section className="kc-wrap pb-16 md:pb-24">
        <h2 className="kc-serif text-[40px] leading-[1.05] md:text-[60px]">Inside the Motivational Mansion</h2>
        <p className="mt-4 max-w-[60ch]">A gated estate on 4.1 acres in Franklin. Kevin made the film, 70 edited photographs and the website for it.</p>
        <div className="mt-8 grid gap-4 md:grid-cols-6">
          {([['dusk', 'md:col-span-4'], ['cabana', 'md:col-span-2'], ['greatRoom', 'md:col-span-3'], ['kitchen', 'md:col-span-3']] as const).map(([k, span]) => (
            <img key={k} src={PHOTOS[k].src} alt={PHOTOS[k].alt} loading="lazy" className={`h-[260px] w-full rounded-md object-cover md:h-[430px] ${span}`} />
          ))}
        </div>
      </section>

      <section id="contractors" className="scroll-mt-24 bg-white/60 py-16 md:py-24">
        <div className="kc-wrap">
          <h2 className="kc-serif text-[40px] leading-[1.05] md:text-[60px]">For contractors and builders</h2>
          <p className="mt-4 max-w-[60ch]">Your finished work is the best salesperson you’ve got. Get it on camera before the customer moves the furniture back in.</p>
          <Packages groups={CONTRACTOR_GROUPS} />
        </div>
      </section>

      <section id="realtors" className="scroll-mt-24 py-16 md:py-24">
        <div className="kc-wrap">
          <h2 className="kc-serif text-[40px] leading-[1.05] md:text-[60px]">For realtors</h2>
          <p className="mt-4 max-w-[60ch]">A listing gets one first impression. Lead with film, back it up with strong photos, and give people a place to find you.</p>
          <Packages groups={REALTOR_GROUPS} />
        </div>
      </section>

      <section id="bundles" className="scroll-mt-24 bg-white/60 py-16 md:py-24">
        <div className="kc-wrap">
          <h2 className="kc-serif text-[40px] leading-[1.05] md:text-[60px]">Bundles</h2>
          <p className="mt-4 max-w-[60ch]">Photo, film and a website together, for about 10% less than buying them one at a time. Bigger homes and bigger sites are quoted.</p>
          <ul className="mt-10">{BUNDLES.map((p) => <Row key={p.name} p={p} />)}</ul>
          <h3 className="kc-serif mt-12 text-[34px] leading-none text-[#7d6236]">What website hosting covers</h3>
          <dl className="mt-5 grid gap-6 md:grid-cols-3">{HOSTING.map(([t, d]) => <div key={t}><dt className="kc-serif text-[26px]">{t}</dt><dd>{d}</dd></div>)}</dl>
          <p className="mt-6 text-[16px] opacity-80">Every site works on phones, includes basic SEO and comes with an editor so you can make changes yourself.</p>
        </div>
      </section>

      <section className="kc-wrap py-16 md:py-24">
        <h2 className="kc-serif text-[40px] leading-[1.05] md:text-[60px]">From Kevin’s journal</h2>
        <div className="mt-10 grid gap-10 md:grid-cols-3">
          {JOURNAL.map((j) => (
            <article key={j.title} className="flex flex-col">
              <img src={j.photo.src} alt={j.photo.alt} loading="lazy" className="aspect-[3/2] w-full rounded-md object-cover" />
              <p className="mt-4 text-[16px] text-[#7d6236]">{j.tag}</p>
              <h3 className="kc-serif mt-1 text-[29px] leading-[1.1]">{j.title}</h3>
              <p className="mt-3">{j.body}</p>
              <BookLink pkg={j.book} className="mt-auto inline-flex min-h-[44px] items-center pt-3 font-medium underline decoration-[#a08250] decoration-2 underline-offset-4">{`Ask about ${j.book}`}</BookLink>
            </article>
          ))}
        </div>
      </section>

      <section id="book" className="kc-dark scroll-mt-20 py-16 md:py-24">
        <div className="kc-wrap grid gap-12 md:grid-cols-[.9fr_1.1fr]">
          <div>
            <h2 className="kc-serif text-[40px] leading-[1.05] md:text-[60px]">Book Kevin through ListWorx</h2>
            <p className="mt-6 text-[19px]">Tell us what you need. ListWorx confirms your price and date, takes payment up front, and Kevin handles the rest.</p>
            <p className="kc-serif mt-10 text-[30px] leading-tight">Not a member yet? It’s free to join.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/apply" className="kc-btn kc-btn-light">Join as a contractor</Link>
              <Link href="/realtors" className="kc-btn kc-btn-line">Join as a realtor</Link>
            </div>
            <p className="mt-8 text-[16px] opacity-85">Growth members save 5% and Business Pro members save 10%. Website hosting is billed monthly. Drone work happens only where it’s legally permitted and safe to fly.</p>
          </div>
          <div className="text-[#22201a]"><BookKevinForm /></div>
        </div>
      </section>
    </div>
  );
}
