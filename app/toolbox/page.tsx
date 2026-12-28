import Link from 'next/link';
import { ArrowRight, Calculator, ClipboardList, Lock, Sparkles } from 'lucide-react';
import Navigation from '@/components/Navigation';
import { PageShell } from '@/components/design-system';
import Brushstroke from '@/components/brand/Brushstroke';
import { getPageViewer } from '@/lib/server/toolbox-page';
import { pageMetadata } from '@/lib/seo';
import { TOOLS, getTool, isClientTool, isPublished, tierHasPaidTools, type Tool } from '@/lib/toolbox/registry';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'The ListWorx Toolbox | Calculators, Checklists and Forms',
  description:
    'Free and member calculators, checklists and print-and-fill forms for contractors, homeowners, realtors and investors: labor rate, estimating, home sale prep, rental property, fix and flip and more.',
  path: '/toolbox',
});

function ToolTile({ t, open }: { t: Tool; open: boolean }) {
  const Icon = t.kind === 'calculator' ? Calculator : ClipboardList;
  return (
    <Link
      href={open ? `/tools/${t.slug}` : '/pricing'}
      className={`flex flex-col rounded-2xl border p-6 transition-colors ${open ? 'border-mailer-border bg-mailer-card/60 hover:border-lw-rust/60' : 'border-mailer-border bg-mailer-black/40 hover:border-white/30'}`}
    >
      <div className="flex items-start justify-between gap-3">
        <span className={`flex h-11 w-11 items-center justify-center rounded-lg ${open ? 'bg-lw-rust/10' : 'bg-white/5'}`}>
          <Icon className={`h-5 w-5 ${open ? 'text-lw-rust' : 'text-white/40'}`} />
        </span>
        {t.access === 'free' ? (
          <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/75">Free</span>
        ) : (
          <span className="flex items-center gap-1 rounded-full border border-mailer-border px-3 py-1 text-xs font-semibold text-white/70">
            {!open && <Lock className="h-3 w-3" />} Members
          </span>
        )}
      </div>
      <h3 className="mt-4 text-lg font-bold text-white">{t.title}</h3>
      <p className="mt-1 flex-1 text-sm leading-relaxed text-white/70">{t.summary}</p>
      <span className={`mt-4 inline-flex items-center text-sm font-semibold ${open ? 'text-lw-rust' : 'text-white/60'}`}>
        {open ? 'Open' : 'See plans'} <ArrowRight className="ml-1 h-4 w-4" />
      </span>
    </Link>
  );
}

export default async function ToolboxPage({ searchParams }: { searchParams: { locked?: string } }) {
  const viewer = await getPageViewer();
  const member = viewer.isAdmin || tierHasPaidTools(viewer.tier);
  const shown = TOOLS.filter((t) => viewer.isAdmin || isPublished(t));
  const contractorTools = shown.filter((t) => !isClientTool(t));
  const general = contractorTools.filter((t) => !t.trade);
  const cleaning = contractorTools.filter((t) => t.trade === 'cleaning');
  const clientGroups: Array<[string, Tool[]]> = [
    ['For homeowners and realtors', shown.filter((t) => t.audience.includes('homeowner'))],
    ['For real estate investors', shown.filter((t) => t.audience.includes('investor'))],
  ];
  const locked = searchParams.locked ? getTool(searchParams.locked) : undefined;
  const open = (t: Tool) => t.access === 'free' || member;
  const groups: Array<[string, Tool[]]> = [
    ['Calculators', general.filter((t) => t.kind === 'calculator')],
    ['Checklists and forms', general.filter((t) => t.kind === 'checklist')],
  ];

  return (
    <PageShell surface="marketing" className="!bg-mailer-black !text-white">
      <Navigation variant="light" />
      <section className="relative overflow-hidden bg-mailer-black pb-10 pt-12 md:pt-16">
        <Brushstroke variant="corner" className="pointer-events-none absolute left-0 top-0 z-0 w-[110px] md:w-[180px]" />
        <div className="container relative z-10 mx-auto max-w-6xl px-4">
          <p className="lw-label !text-white mb-3 pl-[72px] md:pl-0">Business Tools</p>
          <h1 className="text-4xl font-bold tracking-tight text-white md:text-5xl">
            The ListWorx <span className="text-lw-rust">Toolbox</span>
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-white/75">
            Calculators to price jobs and know your numbers, and checklists your crew can use on a phone or print and fill in by hand.
            Some are free for everyone, including the homeowner, realtor and investor tools. Growth and Business Pro members get every tool.
          </p>
          {locked && !member && (
            <div className="mt-6 flex max-w-2xl flex-col gap-3 rounded-xl border border-lw-rust/40 bg-lw-rust/10 p-4 text-sm text-white/80 sm:flex-row sm:items-center sm:justify-between">
              <span>
                <strong className="text-white">{locked.title}</strong> is part of the member Toolbox, included with Growth and Business Pro.
              </span>
              <span className="flex shrink-0 gap-2">
                <Link href="/pricing" className="rounded-lg bg-lw-rust px-4 py-2 font-semibold text-white hover:bg-lw-rust-hover">
                  See plans
                </Link>
                {!viewer.signedIn && (
                  <Link href="/login" className="rounded-lg border border-white/30 px-4 py-2 font-semibold text-white hover:bg-white/10">
                    Sign in
                  </Link>
                )}
              </span>
            </div>
          )}
        </div>
      </section>

      <section className="bg-mailer-black pb-16">
        <div className="container mx-auto grid max-w-6xl gap-12 px-4">
          {groups.map(([title, list]) =>
            list.length ? (
              <div key={title}>
                <h2 className="mb-4 text-sm font-bold uppercase tracking-[0.18em] text-white/60">{title}</h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {list.map((t) => (
                    <ToolTile key={t.slug} t={t} open={open(t)} />
                  ))}
                </div>
              </div>
            ) : null,
          )}

          {cleaning.length > 0 && (
            <div>
              <h2 className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-[0.18em] text-lw-rust">
                <Sparkles className="h-4 w-4" /> For cleaning businesses
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {cleaning.map((t) => (
                  <ToolTile key={t.slug} t={t} open={open(t)} />
                ))}
              </div>
            </div>
          )}

          {clientGroups.map(([title, list]) =>
            list.length ? (
              <div key={title}>
                <h2 className="mb-4 text-sm font-bold uppercase tracking-[0.18em] text-white/60">{title}</h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {list.map((t) => (
                    <ToolTile key={t.slug} t={t} open={open(t)} />
                  ))}
                </div>
              </div>
            ) : null,
          )}

          <div className="relative overflow-hidden rounded-2xl border border-lw-rust/30 bg-mailer-ink p-6 md:p-8">
            <div className="absolute left-0 top-0 h-1 w-full bg-lw-rust" />
            <div className="grid gap-6 md:grid-cols-[1.4fr_1fr] md:items-center">
              <div>
                <h2 className="text-2xl font-bold text-white">{member ? 'Every tool is included in your plan.' : 'Get every tool with a membership.'}</h2>
                <p className="mt-2 text-white/70">
                  Growth and Business Pro include the whole Toolbox. Business Pro puts your own logo on every PDF. Joining the ListWorx
                  network is free, and paid plans never buy referral priority.
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row md:justify-end">
                <Link href={member ? '/contractor-dashboard' : '/pricing'} className="rounded-lg bg-lw-rust px-6 py-3 text-center font-semibold text-white hover:bg-lw-rust-hover">
                  {member ? 'Go to your dashboard' : 'See membership plans'}
                </Link>
                {!viewer.signedIn && (
                  <Link href="/apply" className="rounded-lg border border-white/30 px-6 py-3 text-center font-semibold text-white hover:bg-white/10">
                    Join free
                  </Link>
                )}
              </div>
            </div>
          </div>

          <p className="text-sm text-white/60">
            Looking for a contractor instead?{' '}
            <Link href="/request" className="font-semibold text-lw-rust hover:underline">
              Request one free
            </Link>{' '}
            and we&apos;ll match you with contractors who have agreed to the IronClad Standards.
          </p>
        </div>
      </section>
    </PageShell>
  );
}
