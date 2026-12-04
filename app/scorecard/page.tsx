'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Gauge,
  Lock,
  Megaphone,
  Settings2,
  Shield,
  Star,
  TrendingUp,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import Navigation from '@/components/Navigation';
import { PageShell } from '@/components/design-system';
import { Reveal } from '@/components/motion';
import PhotoDark from '@/components/site/PhotoDark';
import Brushstroke from '@/components/brand/Brushstroke';
import IroncladBadge from '@/components/site/IroncladBadge';
import { AREAS, QUESTIONS, READINESS_OPTIONS, scoreAnswers, type AreaId } from '@/lib/scorecard';

const AREA_ICONS: Record<AreaId, typeof Star> = {
  reputation: Star,
  marketing: Megaphone,
  numbers: BarChart3,
  trust: Shield,
  systems: Settings2,
  growth: TrendingUp,
};

type Stage = 'intro' | 'questions' | 'contact' | 'results';

const inputClass =
  'h-12 w-full rounded-lg border border-mailer-border bg-mailer-black/60 px-4 text-white placeholder:text-white/35 focus:border-lw-rust focus:outline-none focus:ring-2 focus:ring-lw-rust/40';

function ScoreRing({ pct }: { pct: number }) {
  const r = 54;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-44 w-44 shrink-0">
      <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90" role="img" aria-label={`Score ${pct} percent`}>
        <circle cx="64" cy="64" r={r} fill="none" stroke="#2A4166" strokeWidth="12" />
        <circle
          cx="64"
          cy="64"
          r={r}
          fill="none"
          stroke="#F26A21"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (c * pct) / 100}
          style={{ transition: 'stroke-dashoffset 1.2s ease-out' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-5xl font-bold text-white">{pct}</span>
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-white/50">out of 100</span>
      </div>
    </div>
  );
}

export default function ScorecardPage() {
  const [stage, setStage] = useState<Stage>('intro');
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [form, setForm] = useState({
    name: '',
    business: '',
    email: '',
    phone: '',
    trade: '',
    county: '',
    readiness: '',
    newsletter: false,
    company_website: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const result = useMemo(() => scoreAnswers(answers), [answers]);
  const q = QUESTIONS[step];
  const area = AREAS.find((a) => a.id === q.area)!;
  const AreaIcon = AREA_ICONS[q.area];
  const progress = stage === 'questions' ? Math.round((step / QUESTIONS.length) * 100) : 100;

  function start() {
    setStage('questions');
    setStep(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function choose(idx: number) {
    setAnswers((prev) => ({ ...prev, [q.id]: idx }));
    setTimeout(() => {
      if (step < QUESTIONS.length - 1) setStep((s) => s + 1);
      else setStage('contact');
    }, 220);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!form.name.trim() || !form.business.trim() || !form.email.trim()) {
      setError('Please add your name, business name and email.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/scorecard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, answers }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
      setStage('results');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const set = (k: keyof typeof form, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <PageShell surface="marketing" className="!bg-mailer-black !text-white">
      <Navigation variant="light" />

      {stage === 'intro' && (
        <>
          {/* ================= HERO ================= */}
          <section className="relative overflow-hidden bg-mailer-black py-16 md:py-24">
            <PhotoDark
              src="/images/redesign/contractor_painter-wall-crop.webp"
              alt=""
              className="lw-photo-dark--contractor absolute inset-0 z-0"
              bri={0.95}
              objectPosition="center 40%"
              priority
            />
            <div className="absolute inset-0 z-[1] bg-black/[0.18]" aria-hidden="true" />
            <Brushstroke variant="corner" className="pointer-events-none absolute left-0 top-0 z-10 w-[110px] md:w-[180px]" />
            <div className="relative z-20 container mx-auto px-4">
              <div className="mx-auto max-w-4xl text-center">
                <Reveal immediate>
                  <p className="lw-label-lg !text-white mb-5">Free · 3 minutes · 12 questions</p>
                  <h1 className="mb-6 text-4xl font-bold tracking-tight text-white md:text-6xl">
                    How strong is your business,
                    <br className="hidden md:block" /> <span className="text-lw-rust">beyond the work itself?</span>
                  </h1>
                </Reveal>
                <Reveal immediate delay={100}>
                  <p className="mx-auto mb-10 max-w-2xl text-lg text-white/80 md:text-xl">
                    You already know how to do the job. The Business Growth Scorecard shows how your reviews,
                    marketing, pricing, paperwork and systems stack up, and exactly what to fix first.
                  </p>
                </Reveal>
                <Reveal immediate delay={200}>
                  <Button
                    size="lg"
                    onClick={start}
                    className="rounded-lg bg-lw-rust px-10 py-6 text-lg text-white shadow-lg transition-all hover:bg-lw-rust-hover hover:shadow-xl"
                  >
                    <Gauge className="mr-2 h-5 w-5" />
                    Get My Score
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                  <p className="mt-4 flex items-center justify-center gap-2 text-sm text-white/55">
                    <Lock className="h-3.5 w-3.5" /> No cost, no obligation. Your answers stay private.
                  </p>
                </Reveal>
              </div>
            </div>
          </section>

          {/* ================= WHAT IT MEASURES ================= */}
          <section className="relative bg-mailer-ink py-14 md:py-20">
            <div className="absolute left-0 top-0 h-1 w-full bg-lw-rust" />
            <div className="container mx-auto px-4">
              <Reveal className="mx-auto mb-10 max-w-3xl text-center">
                <p className="lw-label mb-3">What you&apos;ll get</p>
                <h2 className="text-3xl font-bold tracking-tight text-white md:text-5xl">Six areas. One honest score.</h2>
                <p className="mt-4 text-lg text-white/65">
                  Built from what separates contractors who stay busy from contractors who stay stuck. No fluff,
                  no sales pitch, just where you stand and what to do next.
                </p>
              </Reveal>
              <div className="mx-auto grid max-w-5xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {AREAS.map((a, i) => {
                  const Icon = AREA_ICONS[a.id];
                  return (
                    <Reveal key={a.id} delay={i * 60} className="rounded-2xl border border-mailer-border bg-mailer-card/60 p-6">
                      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-lw-rust/15">
                        <Icon className="h-5 w-5 text-lw-rust" />
                      </div>
                      <h3 className="mb-2 text-lg font-bold text-white">{a.name}</h3>
                      <p className="text-sm leading-relaxed text-white/60">{a.gap}</p>
                    </Reveal>
                  );
                })}
              </div>
              <Reveal className="mt-12 flex flex-col items-center gap-6 text-center">
                <div className="flex flex-wrap justify-center gap-6 text-sm text-white/70">
                  <span className="flex items-center gap-2"><Clock className="h-4 w-4 text-lw-rust" /> About 3 minutes</span>
                  <span className="flex items-center gap-2"><ClipboardCheck className="h-4 w-4 text-lw-rust" /> Score + personal action plan</span>
                  <span className="flex items-center gap-2"><Award className="h-4 w-4 text-lw-rust" /> Built for independent contractors</span>
                </div>
                <Button size="lg" onClick={start} className="rounded-lg bg-lw-rust px-8 py-6 text-lg text-white hover:bg-lw-rust-hover">
                  Start the Scorecard
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Reveal>
            </div>
          </section>
        </>
      )}

      {(stage === 'questions' || stage === 'contact') && (
        <section className="relative min-h-[80vh] bg-mailer-black py-10 md:py-16">
          <Brushstroke variant="corner" className="pointer-events-none absolute left-0 top-0 z-0 hidden w-[150px] opacity-80 md:block" />
          <div className="container relative z-10 mx-auto max-w-3xl px-4">
            {/* Progress */}
            <div className="mb-8">
              <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-[0.18em] text-white/50">
                <span>{stage === 'questions' ? `Question ${step + 1} of ${QUESTIONS.length}` : 'Last step'}</span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-mailer-border">
                <div className="h-full rounded-full bg-lw-rust transition-all duration-500" style={{ width: `${progress}%` }} />
              </div>
            </div>

            {stage === 'questions' && (
              <div key={q.id} className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                <p className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-[0.18em] text-lw-rust">
                  <AreaIcon className="h-4 w-4" /> {area.name}
                </p>
                <h2 className="mb-8 text-2xl font-bold leading-tight text-white md:text-4xl">{q.text}</h2>
                <div className="grid gap-3">
                  {q.options.map((o, i) => {
                    const selected = answers[q.id] === i;
                    return (
                      <button
                        key={o.label}
                        type="button"
                        onClick={() => choose(i)}
                        className={`group flex min-h-[60px] w-full items-center gap-4 rounded-xl border px-5 py-4 text-left text-base transition-all md:text-lg ${
                          selected
                            ? 'border-lw-rust bg-lw-rust/15 text-white'
                            : 'border-mailer-border bg-mailer-card/50 text-white/85 [@media(hover:hover)]:hover:border-lw-rust/60 [@media(hover:hover)]:hover:bg-mailer-card'
                        }`}
                      >
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm font-bold ${
                            selected ? 'border-lw-rust bg-lw-rust text-white' : 'border-white/25 text-white/60 [@media(hover:hover)]:group-hover:border-lw-rust/70'
                          }`}
                        >
                          {String.fromCharCode(65 + i)}
                        </span>
                        {o.label}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-8 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => (step === 0 ? setStage('intro') : setStep((s) => s - 1))}
                    className="flex min-h-[44px] items-center gap-2 text-sm font-semibold text-white/60 hover:text-white"
                  >
                    <ArrowLeft className="h-4 w-4" /> Back
                  </button>
                  {answers[q.id] !== undefined && (
                    <button
                      type="button"
                      onClick={() => (step < QUESTIONS.length - 1 ? setStep((s) => s + 1) : setStage('contact'))}
                      className="flex min-h-[44px] items-center gap-2 text-sm font-semibold text-lw-rust hover:underline"
                    >
                      Next <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            )}

            {stage === 'contact' && (
              <form onSubmit={submit} className="animate-in fade-in slide-in-from-bottom-2 duration-300" noValidate>
                <p className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-[0.18em] text-lw-rust">
                  <CheckCircle2 className="h-4 w-4" /> Your score is ready
                </p>
                <h2 className="mb-3 text-2xl font-bold leading-tight text-white md:text-4xl">Where should we send your results?</h2>
                <p className="mb-8 text-white/65">
                  You&apos;ll see your score on the next screen, and we&apos;ll email you a copy with your action plan.
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="grid gap-1.5 text-sm font-semibold text-white/80">
                    Your name *
                    <input className={inputClass} value={form.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" required />
                  </label>
                  <label className="grid gap-1.5 text-sm font-semibold text-white/80">
                    Business name *
                    <input className={inputClass} value={form.business} onChange={(e) => set('business', e.target.value)} autoComplete="organization" required />
                  </label>
                  <label className="grid gap-1.5 text-sm font-semibold text-white/80">
                    Email *
                    <input type="email" className={inputClass} value={form.email} onChange={(e) => set('email', e.target.value)} autoComplete="email" required />
                  </label>
                  <label className="grid gap-1.5 text-sm font-semibold text-white/80">
                    Phone <span className="font-normal text-white/40">(optional)</span>
                    <input type="tel" className={inputClass} value={form.phone} onChange={(e) => set('phone', e.target.value)} autoComplete="tel" />
                  </label>
                  <label className="grid gap-1.5 text-sm font-semibold text-white/80">
                    Your trade <span className="font-normal text-white/40">(optional)</span>
                    <input className={inputClass} value={form.trade} onChange={(e) => set('trade', e.target.value)} placeholder="Roofing, painting, HVAC…" />
                  </label>
                  <label className="grid gap-1.5 text-sm font-semibold text-white/80">
                    County you work in <span className="font-normal text-white/40">(optional)</span>
                    <input className={inputClass} value={form.county} onChange={(e) => set('county', e.target.value)} placeholder="Sumner, Davidson…" />
                  </label>
                  <label className="grid gap-1.5 text-sm font-semibold text-white/80 sm:col-span-2">
                    Where are you right now? <span className="font-normal text-white/40">(optional)</span>
                    <select className={inputClass} value={form.readiness} onChange={(e) => set('readiness', e.target.value)}>
                      <option value="">Choose one</option>
                      {READINESS_OPTIONS.map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </label>
                  {/* Hidden from people; bots fill it in. */}
                  <input
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                    className="hidden"
                    value={form.company_website}
                    onChange={(e) => set('company_website', e.target.value)}
                  />
                </div>
                <label className="mt-5 flex min-h-[44px] cursor-pointer items-start gap-3 text-sm text-white/70">
                  <input
                    type="checkbox"
                    checked={form.newsletter}
                    onChange={(e) => set('newsletter', e.target.checked)}
                    className="mt-0.5 h-5 w-5 shrink-0 accent-[#F26A21]"
                  />
                  Also send me the ListWorx contractor newsletter with business tips. Unsubscribe anytime.
                </label>
                {error && <p className="mt-4 rounded-lg border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</p>}
                <div className="mt-8 flex flex-col-reverse items-stretch gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <button
                    type="button"
                    onClick={() => { setStage('questions'); setStep(QUESTIONS.length - 1); }}
                    className="flex min-h-[44px] items-center justify-center gap-2 text-sm font-semibold text-white/60 hover:text-white"
                  >
                    <ArrowLeft className="h-4 w-4" /> Back
                  </button>
                  <Button type="submit" size="lg" disabled={submitting} className="rounded-lg bg-lw-rust px-8 py-6 text-lg text-white hover:bg-lw-rust-hover">
                    {submitting ? 'Scoring…' : 'Show My Score'}
                    {!submitting && <ArrowRight className="ml-2 h-5 w-5" />}
                  </Button>
                </div>
                <p className="mt-6 flex items-start gap-2 text-xs leading-relaxed text-white/45">
                  <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  ListWorx uses your answers to send your results and to follow up personally. We never sell your
                  information or share your individual answers. See our{' '}
                  <Link href="/privacy" className="underline hover:text-white/70">privacy policy</Link>.
                </p>
              </form>
            )}
          </div>
        </section>
      )}

      {stage === 'results' && (
        <>
          <section className="relative overflow-hidden bg-mailer-black py-12 md:py-20">
            <Brushstroke variant="corner" className="pointer-events-none absolute left-0 top-0 z-0 w-[110px] md:w-[180px]" />
            <div className="container relative z-10 mx-auto max-w-5xl px-4">
              <Reveal immediate className="flex flex-col items-center gap-10 text-center md:flex-row md:text-left">
                <ScoreRing pct={result.pct} />
                <div>
                  <p className="lw-label-lg !text-white mb-3">Your Business Growth Score</p>
                  <h1 className="mb-4 text-4xl font-bold tracking-tight text-white md:text-5xl">
                    Your result: <span className="text-lw-rust">{result.tier.label}</span>
                  </h1>
                  <p className="max-w-2xl text-lg text-white/75">{result.tier.summary}</p>
                  <p className="mt-3 text-sm text-white/45">A copy is on its way to {form.email}.</p>
                </div>
              </Reveal>

              {/* Area bars */}
              <Reveal className="mt-14 grid gap-5 rounded-2xl border border-mailer-border bg-mailer-card/50 p-6 md:grid-cols-2 md:p-8">
                {result.areas.map((a) => {
                  const Icon = AREA_ICONS[a.area.id];
                  const weak = result.focus.some((f) => f.area.id === a.area.id);
                  return (
                    <div key={a.area.id}>
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <span className="flex items-center gap-2 font-semibold text-white">
                          <Icon className="h-4 w-4 text-lw-rust" /> {a.area.name}
                        </span>
                        <span className={`text-sm font-bold ${weak ? 'text-lw-rust' : 'text-white/70'}`}>{a.pct}%</span>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-mailer-border">
                        <div
                          className={`h-full rounded-full ${weak ? 'bg-lw-rust' : 'bg-white/70'}`}
                          style={{ width: `${Math.max(a.pct, 3)}%`, transition: 'width 1s ease-out' }}
                        />
                      </div>
                    </div>
                  );
                })}
              </Reveal>
            </div>
          </section>

          {/* Focus areas */}
          <section className="relative bg-mailer-ink py-14 md:py-20">
            <div className="absolute left-0 top-0 h-1 w-full bg-lw-rust" />
            <div className="container mx-auto max-w-5xl px-4">
              <Reveal className="mb-10 max-w-3xl">
                <p className="lw-label mb-3">Your action plan</p>
                <h2 className="text-3xl font-bold tracking-tight text-white md:text-4xl">Start with these two.</h2>
                <p className="mt-3 text-lg text-white/65">Your lowest-scoring areas are where small changes pay off fastest.</p>
              </Reveal>
              <div className="grid gap-6 md:grid-cols-2">
                {result.focus.map((f, i) => {
                  const Icon = AREA_ICONS[f.area.id];
                  return (
                    <Reveal key={f.area.id} delay={i * 100} className="flex flex-col rounded-2xl border border-mailer-border bg-mailer-black/50 p-6 md:p-8">
                      <div className="mb-4 flex items-center justify-between">
                        <span className="flex items-center gap-3 text-xl font-bold text-white">
                          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-lw-rust/15">
                            <Icon className="h-5 w-5 text-lw-rust" />
                          </span>
                          {f.area.name}
                        </span>
                        <span className="text-sm font-bold text-lw-rust">{f.pct}%</span>
                      </div>
                      <p className="mb-5 text-white/70">{f.area.gap}</p>
                      <ul className="mb-6 grid gap-3">
                        {f.area.steps.map((s) => (
                          <li key={s} className="flex gap-3 text-white/85">
                            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-lw-rust" />
                            {s}
                          </li>
                        ))}
                      </ul>
                      <div className="mt-auto rounded-xl border border-lw-rust/30 bg-lw-rust/[0.07] p-4 text-sm text-white/75">
                        <span className="font-bold text-lw-rust">How ListWorx helps: </span>
                        {f.area.listworx}
                      </div>
                    </Reveal>
                  );
                })}
              </div>
            </div>
          </section>

          {/* CTA */}
          <section className="relative overflow-hidden bg-mailer-black py-16 md:py-20">
            <div className="container relative mx-auto px-4">
              <Reveal className="mx-auto max-w-3xl text-center">
                <div className="mb-6 flex justify-center">
                  <IroncladBadge variant="partner" className="h-20" />
                </div>
                <h2 className="text-3xl font-bold tracking-tight text-white md:text-5xl">Ready to grow with backup?</h2>
                <p className="mx-auto mt-4 max-w-2xl text-lg text-white/70">
                  Join the ListWorx network free. Get reviewed against the IronClad Standards, get matched with
                  homeowners in your counties, and add Growth or Business Pro when you want more support.
                </p>
                <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
                  <Link href="/apply">
                    <Button size="lg" className="rounded-lg bg-lw-rust px-8 py-6 text-lg text-white shadow-lg hover:bg-lw-rust-hover">
                      <Award className="mr-2 h-5 w-5" />
                      Join Free
                      <ArrowRight className="ml-2 h-5 w-5" />
                    </Button>
                  </Link>
                  <Link href="/contractors">
                    <Button size="lg" variant="outline" className="rounded-lg border-white/40 bg-transparent px-8 py-6 text-lg text-white hover:bg-white/10 hover:text-white">
                      See How It Works
                    </Button>
                  </Link>
                </div>
                <p className="mt-6 text-sm text-white/50">
                  Questions? Call or text Alex at <a href="tel:6153624996" className="underline hover:text-white">615-362-4996</a>.
                </p>
              </Reveal>
            </div>
          </section>
        </>
      )}
    </PageShell>
  );
}
