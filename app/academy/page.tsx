import Link from 'next/link';
import { ArrowRight, BookOpen, Calculator, FileText, HardHat, Lock, Scale, Shield, TrendingUp, Wrench } from 'lucide-react';
import Navigation from '@/components/Navigation';
import { PageShell } from '@/components/design-system';
import { Reveal } from '@/components/motion';
import HeroPhoto from '@/components/brand/HeroPhoto';
import Brushstroke from '@/components/brand/Brushstroke';
import IroncladBadge from '@/components/site/IroncladBadge';
import { LIB } from '@/lib/brand/photos';
import { LEARNING_RESOURCES } from '@/lib/learning/resources';
import { TOOLS } from '@/lib/toolbox/registry';

/**
 * ListWorx Academy: the business-side education for contractors. Home of the Manual Library
 * (the Contractor Business Playbook and the Learning Center guides), the Toolbox, and planned
 * courses. No outside training partner is named here until one is signed (owner decision, Nov 28 2026).
 */

const PLANNED = [
  { icon: Shield, title: 'Insurance Essentials', text: 'Certificates of insurance, liability coverage and what your trade needs.' },
  { icon: Calculator, title: 'Bookkeeping and Job Costing', text: 'Tracking every job so you know what you actually made.' },
  { icon: HardHat, title: 'Jobsite Safety', text: 'Safety habits and site protection that keep crews and customers safe.' },
  { icon: TrendingUp, title: 'Marketing and Reviews', text: 'Getting found, getting reviews and turning customers into referrals.' },
  { icon: Scale, title: 'Contracts and Getting Paid', text: 'Written estimates, change orders and payment terms that protect you.' },
  { icon: FileText, title: 'Licensing', text: 'What licensing your trade needs where you work, and how to keep it current.' },
];

export default function AcademyPage() {
  const guides = LEARNING_RESOURCES.filter((r) => r.audience === 'Contractors' || r.audience === 'Everyone');
  const toolCount = TOOLS.filter((t) => !t.audience.includes('homeowner')).length;

  return (
    <PageShell surface="marketing">
      <Navigation variant="light" />

      <section className="relative isolate overflow-hidden bg-brand-navy py-14 text-white md:py-20">
        <HeroPhoto src={LIB.hvacMentor.src} position="60% 30%" />
        <Brushstroke variant="corner" className="pointer-events-none absolute left-0 top-0 z-10 w-[110px] md:w-[180px]" />
        <div className="container relative z-20 mx-auto px-4">
          <Reveal immediate delay={0}>
            <p className="lw-label !text-white mb-3 pl-[72px] md:pl-0">ListWorx Academy</p>
            <h1 className="mb-6 max-w-2xl text-4xl font-bold md:text-6xl">Learn the business side of the trade.</h1>
          </Reveal>
          <Reveal immediate delay={100}>
            <p className="max-w-xl text-lg text-white/90 md:text-xl">
              You already know how to do the work. The Academy is where you learn to price it, run it and grow it: manuals written for
              contractors, tools you can use on the job, and courses on the way.
            </p>
          </Reveal>
        </div>
      </section>

      {/* The Playbook */}
      <section className="bg-white py-12 md:py-16">
        <div className="container mx-auto grid max-w-6xl items-center gap-10 px-4 md:grid-cols-[1fr_1.1fr]">
          <Reveal>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={LIB.playbookBook.src} alt={LIB.playbookBook.alt} className="mx-auto w-full max-w-sm rounded-xl shadow-[0_24px_60px_-28px_rgba(15,35,66,0.55)]" />
          </Reveal>
          <Reveal delay={80}>
            <p className="mb-2 text-xs font-bold uppercase tracking-widest text-brand-orange">The Manual Library · Flagship</p>
            <h2 className="mb-4 text-3xl font-bold text-brand-ink md:text-4xl">The Contractor Business Playbook</h2>
            <p className="mb-4 text-lg leading-relaxed text-brand-ink/80">
              From skilled tradesperson to successful business owner. A full-length manual on pricing, estimating, cash flow, hiring,
              marketing and the habits that keep customers coming back, with worked examples and worksheets you can use.
            </p>
            <p className="mb-6 text-brand-ink/70">
              The Playbook is in production now, chapter by chapter. Members will get it first, as a download and in print.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/pricing" className="inline-flex items-center justify-center rounded-lg bg-brand-orange px-6 py-3 font-semibold text-white hover:bg-brand-orange-hover">
                See membership plans <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
              <Link href="/apply" className="inline-flex items-center justify-center rounded-lg border border-brand-ink/20 px-6 py-3 font-semibold text-brand-ink hover:bg-brand-mist">
                Join the network free
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Guides */}
      <section className="bg-brand-mist py-12 md:py-16">
        <div className="container mx-auto max-w-6xl px-4">
          <Reveal as="h2" className="mb-2 text-3xl font-bold text-brand-ink md:text-4xl">
            Guides in the Manual Library
          </Reveal>
          <p className="mb-8 max-w-2xl text-brand-ink/70">Short, practical manuals you can read today. Some are free for everyone, some come with Growth and Business Pro.</p>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {guides.map((g, i) => (
              <Reveal key={g.slug} delay={i * 60}>
                <Link href={`/learning-center/${g.slug}`} className="lw-hover-lift flex h-full flex-col rounded-xl border border-brand-line bg-white p-6">
                  <div className="mb-4 flex items-start justify-between">
                    <span className="rounded-lg bg-brand-orange/10 p-2.5">
                      <BookOpen className="h-5 w-5 text-brand-orange" />
                    </span>
                    <span className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${g.access === 'free' ? 'bg-brand-mist text-brand-ink/70' : 'bg-brand-navy text-white'}`}>
                      {g.access !== 'free' && <Lock className="h-3 w-3" />}
                      {g.access === 'free' ? 'Free' : 'Growth & Business Pro'}
                    </span>
                  </div>
                  <h3 className="mb-2 font-bold text-brand-ink">{g.title}</h3>
                  <span className="mt-auto inline-flex items-center pt-3 text-sm font-semibold text-brand-orange">
                    Read it <ArrowRight className="ml-1 h-4 w-4" />
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
          <Link href="/learning-center" className="mt-8 inline-flex items-center font-semibold text-brand-orange hover:underline">
            Browse the whole Learning Center <ArrowRight className="ml-1 h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Toolbox */}
      <section className="bg-brand-navy py-12 text-white md:py-16">
        <div className="container mx-auto grid max-w-6xl items-center gap-8 px-4 md:grid-cols-[1.4fr_1fr]">
          <Reveal>
            <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-brand-orange">
              <Wrench className="h-4 w-4" /> Put it to work
            </p>
            <h2 className="mb-3 text-3xl font-bold md:text-4xl">The ListWorx Toolbox</h2>
            <p className="text-lg text-white/80">
              {toolCount} calculators, checklists and print-and-fill forms that turn what you learn into numbers and habits: labor rate,
              break-even, job profitability, estimating, jobsite checklists and more.
            </p>
          </Reveal>
          <Reveal delay={80} className="flex flex-col gap-3 sm:flex-row md:justify-end">
            <Link href="/toolbox" className="inline-flex items-center justify-center rounded-lg bg-brand-orange px-6 py-3 font-semibold text-white hover:bg-brand-orange-hover">
              Open the Toolbox <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* Courses on the way */}
      <section className="bg-white py-12 md:py-16">
        <div className="container mx-auto max-w-6xl px-4">
          <Reveal as="h2" className="mb-2 text-3xl font-bold text-brand-ink md:text-4xl">
            Courses on the way
          </Reveal>
          <p className="mb-8 max-w-2xl text-brand-ink/70">The topics we hear about most from contractors. They&apos;ll be added here as each one is ready.</p>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {PLANNED.map((c, i) => (
              <Reveal key={c.title} delay={i * 60}>
                <div className="flex h-full flex-col rounded-xl border border-brand-line bg-white p-6">
                  <div className="mb-4 flex items-start justify-between">
                    <span className="rounded-lg border border-brand-line bg-white p-2.5">
                      <c.icon className="h-5 w-5 text-brand-orange" />
                    </span>
                    <span className="rounded-full bg-gray-200 px-3 py-1 text-xs font-bold text-gray-600">Coming soon</span>
                  </div>
                  <h3 className="mb-2 font-bold text-brand-ink">{c.title}</h3>
                  <p className="text-sm text-brand-ink/70">{c.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-brand-mist py-12 md:py-16">
        <div className="container mx-auto flex max-w-4xl flex-col items-center px-4 text-center">
          <IroncladBadge variant="standards" href="/ironclad" className="mb-6 h-24" />
          <h2 className="mb-3 text-3xl font-bold text-brand-ink">Built on the IronClad Standards</h2>
          <p className="mb-6 max-w-2xl text-brand-ink/75">
            Everything in the Academy points the same direction: answer fast, price in writing, protect the customer&apos;s home and do
            the work right. That&apos;s what the IronClad Standards ask of every ListWorx contractor.
          </p>
          <Link href="/tools/ironclad-self-assessment" className="inline-flex items-center rounded-lg bg-brand-orange px-6 py-3 font-semibold text-white hover:bg-brand-orange-hover">
            Take the free IronClad Self-Assessment <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </div>
      </section>
    </PageShell>
  );
}
