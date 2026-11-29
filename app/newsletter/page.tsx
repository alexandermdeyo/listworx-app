import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, CircleCheck as CheckCircle, FileText, HardHat, Building2, Home } from 'lucide-react';
import { pageMetadata } from '@/lib/seo';
import Navigation from '@/components/Navigation';
import { PageShell } from '@/components/design-system';
import { Reveal } from '@/components/motion';
import InsiderSignupForm from '@/components/newsletter/InsiderSignupForm';

export const metadata: Metadata = pageMetadata({
  title: 'The ListWorx Insider | Free Newsletter',
  description:
    'One email, twice a month. Real numbers, real standards, and the contractors and partners raising the bar in Middle Tennessee. No spam, unsubscribe anytime.',
  path: '/newsletter',
});

// Current issue. Swap the PDF at the same address when the final Issue 01 lands (links inside stay live).
const ISSUE_PDF = '/newsletter/listworx-insider-issue-01-sample.pdf';
const ISSUE_COVER = '/newsletter/listworx-insider-issue-01-cover.webp';

// Copy: "Newsletter Signup and Welcome Pack", section 1 (approved 2026-11-29).
const AUDIENCES = [
  {
    icon: HardHat,
    title: 'For Contractors',
    lead: 'Know your numbers.',
    body: 'Each issue breaks down one piece of running a profitable contracting business, straight from the Contractor Business Playbook, plus tools like the free Contractor Scorecard.',
  },
  {
    icon: Building2,
    title: 'For Realtors and Property Managers',
    lead: '',
    body: 'Vetted contractors you can actually refer with confidence, and guides you can hand to clients.',
  },
  {
    icon: Home,
    title: 'For Homeowners',
    lead: 'How to hire right the first time.',
    body: 'The questions to ask, the red flags to catch, and what good work really costs.',
  },
];

// First article of the current issue (Issue 01, page 3), word for word from the PDF.
const FIRST_ARTICLE = {
  kicker: 'New at ListWorx • Education',
  title: 'Take the Scorecard. Know your numbers.',
  intro:
    'Most contractors have never had anyone show them, plainly, where their business is strong and where it is leaking. The new ListWorx Contractor Scorecard does exactly that.',
  how: [
    'Answer a short set of questions about your business',
    'Get a score you can actually understand',
    'Get a path of practical advice for what to fix first',
    'See where ListWorx tools, education and partners can help',
  ],
  close: 'No hype. No pressure. Just a clear picture and a next step.',
};

export default function NewsletterPage() {
  return (
    <PageShell surface="marketing">
      <Navigation variant="light" />

      {/* ================= HERO + FORM ================= */}
      <section className="relative overflow-hidden border-b border-zinc-200 bg-white">
        <div aria-hidden="true" className="pointer-events-none absolute -right-28 -top-28 h-96 w-96 rounded-full bg-lw-rust/[0.07] blur-3xl" />
        <div className="container relative mx-auto grid items-start gap-10 px-4 py-12 md:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
          <Reveal immediate>
            <p className="lw-label-lg mb-3 !text-lw-rust">IronClad Contractors • Trusted by Realtors • Chosen by Homeowners</p>
            <h1 className="text-4xl font-bold leading-[1.05] tracking-tight text-mkt-ink md:text-6xl">The ListWorx Insider</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-mkt-ink/75 md:text-xl">
              One email, twice a month. Real numbers, real standards, and the contractors and partners raising the bar in Middle Tennessee.
              No spam, no selling your address, unsubscribe anytime.
            </p>
            <ul className="mt-6 space-y-2 text-mkt-ink/75">
              {['Contractors', 'Realtors and Property Managers', 'Homeowners'].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-lw-rust" /> A version written for {t.toLowerCase()}
                </li>
              ))}
            </ul>
          </Reveal>
          <div id="signup" className="scroll-mt-24">
            <Reveal immediate delay={120}>
              <InsiderSignupForm />
            </Reveal>
          </div>
        </div>
      </section>

      {/* ================= WHAT IS INSIDE ================= */}
      <section className="container mx-auto px-4 py-12 md:py-16">
        <Reveal className="mb-8 text-center">
          <p className="lw-label-lg mb-2 !text-lw-rust">What is inside</p>
          <h2 className="text-3xl font-bold tracking-tight text-mkt-ink md:text-4xl">Written for the way you work</h2>
        </Reveal>
        <div className="grid gap-5 md:grid-cols-3">
          {AUDIENCES.map((a, i) => (
            <Reveal key={a.title} delay={i * 80} className="flex h-full flex-col rounded-2xl border border-zinc-200 bg-white p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-lw-rust/10">
                <a.icon className="h-6 w-6 text-lw-rust" />
              </span>
              <h3 className="mt-4 text-lg font-bold text-mkt-ink">{a.title}</h3>
              <p className="mt-2 leading-relaxed text-mkt-ink/75">
                {a.lead && <strong className="font-semibold text-mkt-ink">{a.lead} </strong>}
                {a.body}
              </p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ================= CURRENT ISSUE PREVIEW ================= */}
      <section className="border-y border-zinc-200 bg-lw-light-bg py-12 md:py-16">
        <div className="container mx-auto grid max-w-6xl items-center gap-10 px-4 lg:grid-cols-[0.8fr_1.2fr]">
          <Reveal>
            <a href={ISSUE_PDF} target="_blank" rel="noopener" className="group block" aria-label="Open the current issue (PDF)">
              <img
                src={ISSUE_COVER}
                alt="Cover of The ListWorx Insider, Issue 01"
                width={1275}
                height={1650}
                loading="lazy"
                className="mx-auto w-full max-w-sm rounded-lg border border-zinc-200 bg-white shadow-[0_30px_60px_-30px_rgba(10,34,55,0.45)] transition group-hover:-translate-y-1"
              />
            </a>
          </Reveal>
          <Reveal delay={120}>
            <p className="lw-label-lg mb-2 !text-lw-rust">Current issue • Vol. 1, Issue 01</p>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-mkt-ink/60">{FIRST_ARTICLE.kicker}</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-mkt-ink md:text-4xl">{FIRST_ARTICLE.title}</h2>
            <p className="mt-4 text-lg leading-relaxed text-mkt-ink/75">{FIRST_ARTICLE.intro}</p>
            <p className="mt-5 font-semibold text-mkt-ink">How it works</p>
            <ul className="mt-2 space-y-2">
              {FIRST_ARTICLE.how.map((h) => (
                <li key={h} className="flex items-start gap-2 text-mkt-ink/80">
                  <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-lw-rust" /> {h}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-mkt-ink/75">{FIRST_ARTICLE.close}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a
                href={ISSUE_PDF}
                target="_blank"
                rel="noopener"
                className="inline-flex items-center gap-2 rounded-lg bg-lw-rust px-6 py-3 font-bold text-white transition hover:bg-lw-rust-hover"
              >
                <FileText className="h-5 w-5" /> Read the full issue
              </a>
              <Link
                href="#signup"
                className="inline-flex items-center gap-2 rounded-lg border-2 border-lw-rust px-6 py-3 font-bold text-lw-rust transition hover:bg-lw-rust/10"
              >
                Get every issue free <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ================= BOTTOM FORM ================= */}
      <section className="container mx-auto max-w-2xl px-4 py-12 md:py-16">
        <Reveal className="mb-6 text-center">
          <h2 className="text-3xl font-bold tracking-tight text-mkt-ink">Get the next issue</h2>
          <p className="mt-2 text-mkt-ink/70">One email, twice a month. Unsubscribe anytime.</p>
        </Reveal>
        <Reveal delay={80}>
          <InsiderSignupForm source="newsletter_page_bottom" />
        </Reveal>
      </section>
    </PageShell>
  );
}
