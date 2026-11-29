'use client';

import Link from 'next/link';
import { ArrowRight, BookOpen, DollarSign, HardHat, Lock, Scale, Shield, TrendingUp, Wrench } from 'lucide-react';
import { LIB } from '@/lib/brand/photos';
import { LEARNING_RESOURCES } from '@/lib/learning/resources';

/**
 * Dashboard Academy tab: the Manual Library (Playbook + guides), the Toolbox, and planned courses.
 * No outside training partner is shown until one is signed (owner decision, Nov 28 2026).
 */

const COMING_SOON = [
  { name: 'Insurance Basics for Contractors', text: 'What coverage your trade needs and how certificates work.', icon: Shield },
  { name: 'Bookkeeping and Job Costing', text: 'Track every job so you know what you actually made.', icon: DollarSign },
  { name: 'Jobsite Safety', text: 'Safety habits for you, your crew and the customer’s home.', icon: HardHat },
  { name: 'Marketing and Reviews', text: 'Get found, get reviews and turn customers into referrals.', icon: TrendingUp },
  { name: 'Contracts and Getting Paid', text: 'Estimates, change orders and payment terms that protect you.', icon: Scale },
];

export default function AcademyTab() {
  const guides = LEARNING_RESOURCES.filter((r) => r.audience === 'Contractors' || r.audience === 'Everyone');
  return (
    <div className="grid gap-6">
      <div className="relative grid items-center gap-6 overflow-hidden rounded-2xl bg-brand-navy p-6 text-white md:grid-cols-[180px_1fr] md:p-8">
        <div className="absolute left-0 top-0 h-1 w-full bg-brand-orange" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={LIB.playbookBook.src} alt={LIB.playbookBook.alt} className="mx-auto w-36 rounded-lg shadow-xl md:w-full" />
        <div>
          <p className="mb-1 text-xs font-bold uppercase tracking-widest text-brand-orange">The Manual Library · Flagship</p>
          <h2 className="text-2xl font-bold">The Contractor Business Playbook</h2>
          <p className="mt-2 text-white/80">
            Pricing, estimating, cash flow, hiring and growth, written for contractors. It&apos;s in production now, chapter by chapter, and
            members get it first as a download and in print.
          </p>
        </div>
      </div>

      <section>
        <h3 className="mb-3 text-sm font-bold uppercase tracking-[0.16em] text-brand-ink/60">Guides you can read now</h3>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {guides.map((g) => (
            <Link key={g.slug} href={`/learning-center/${g.slug}`} className="flex flex-col rounded-2xl border border-brand-line bg-white p-5 shadow-sm hover:border-brand-orange">
              <div className="flex items-start justify-between gap-3">
                <span className="rounded-lg bg-brand-orange/10 p-2.5">
                  <BookOpen className="h-5 w-5 text-brand-orange" />
                </span>
                <span className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${g.access === 'free' ? 'bg-brand-mist text-brand-ink/70' : 'bg-brand-navy text-white'}`}>
                  {g.access !== 'free' && <Lock className="h-3 w-3" />}
                  {g.access === 'free' ? 'Free' : 'Growth & Business Pro'}
                </span>
              </div>
              <h4 className="mt-4 font-bold text-brand-ink">{g.title}</h4>
              <span className="mt-auto inline-flex items-center pt-3 text-sm font-semibold text-brand-orange">
                Read it <ArrowRight className="ml-1 h-4 w-4" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <Link href="/toolbox" className="flex items-center justify-between gap-4 rounded-2xl border border-brand-line bg-white p-5 shadow-sm hover:border-brand-orange">
        <span className="flex items-center gap-3">
          <span className="rounded-lg bg-brand-orange/10 p-2.5">
            <Wrench className="h-5 w-5 text-brand-orange" />
          </span>
          <span>
            <span className="block font-bold text-brand-ink">Put it to work in the Toolbox</span>
            <span className="text-sm text-brand-ink/60">Calculators, checklists and print-and-fill forms.</span>
          </span>
        </span>
        <ArrowRight className="h-5 w-5 shrink-0 text-brand-orange" />
      </Link>

      <section>
        <h3 className="mb-3 text-sm font-bold uppercase tracking-[0.16em] text-brand-ink/60">Courses on the way</h3>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {COMING_SOON.map((c) => (
            <div key={c.name} className="rounded-2xl border border-brand-line bg-white/70 p-5">
              <div className="flex items-start justify-between">
                <c.icon className="h-5 w-5 text-brand-ink/40" />
                <span className="rounded-full bg-gray-200 px-2.5 py-1 text-xs font-bold text-gray-600">Coming soon</span>
              </div>
              <h4 className="mt-3 font-bold text-brand-ink/80">{c.name}</h4>
              <p className="mt-1 text-sm text-brand-ink/60">{c.text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
