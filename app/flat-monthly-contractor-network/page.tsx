import Link from 'next/link';
import { CompareTable, JoinRow, ReadingPage } from '@/components/site/CompareParts';
import { COMPARISONS } from '@/lib/compare';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Flat Monthly Contractor Networks Explained | ListWorx',
  description: 'What a flat monthly contractor network is, how it differs from paying per lead, the math at $50 a lead, and what to ask before you join one.',
  path: '/flat-monthly-contractor-network',
});

const ROWS = [
  { label: 'What you pay for', them: 'Each contact, whether or not it turns into work.', us: 'A membership. The price is the same in a slow month and a busy one.' },
  { label: 'How the company makes money', them: 'More leads sold.', us: 'Members who stay.' },
  { label: 'Your monthly cost', them: 'Moves with lead volume and lead price.', us: '$0, $199, or $299. Budget around it.' },
  { label: 'Who else gets the job', them: 'Often up to five pros on the big platforms.', us: 'Up to three contractors per request.' },
];

const ASK = [
  'How many other contractors get the same request?',
  'Does a higher plan move me up the list?',
  'Who checks licenses and insurance, and how often?',
  'Can I cancel any month, and what happens to my profile if I do?',
  'How many active customers do you have in my county today?',
];

export default function FlatMonthlyPage() {
  return (
    <ReadingPage
      eyebrow="For contractors"
      title="Flat monthly contractor networks, explained"
      intro="You pay one price a month, or nothing, and referrals don’t cost extra. No buying contacts. No bidding wars. Here’s how it works and when it makes sense."
    >
      <section>
        <h2 className="mb-5 text-3xl font-bold">Pay per lead or flat monthly</h2>
        <CompareTable them="Pay per lead" rows={ROWS} />
      </section>
      <section>
        <h2 className="text-3xl font-bold">The math at $50 a lead</h2>
        <p className="mt-3 max-w-3xl text-mkt-ink/75">
          Say a shared lead costs $50 and you win one out of five. That job cost you $250 before you loaded the truck. Win two of those jobs a month and you spent $500 on
          leads. A $199 membership is $199 whether you win two jobs or ten. Run it with your own lead price and your own win rate.
        </p>
        <Link href="/blog/why-paying-per-lead-costs-more" className="mt-3 inline-block font-semibold text-lw-rust underline">Read why paying per lead costs more than you think</Link>
      </section>
      <section>
        <h2 className="text-3xl font-bold">Where flat monthly falls short</h2>
        <p className="mt-3 max-w-3xl text-mkt-ink/75">
          A new network has fewer homeowners than a national platform. If you pay every month and no requests come in, flat monthly is a bad deal too. That&apos;s why ListWorx
          Network is $0, and why we won&apos;t promise you a number of jobs.
        </p>
      </section>
      <section>
        <h2 className="text-3xl font-bold">Ask this before you join any network</h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-mkt-ink/80">{ASK.map((a) => <li key={a}>{a}</li>)}</ul>
      </section>
      <section>
        <h2 className="text-3xl font-bold">Compare ListWorx with</h2>
        <ul className="mt-4 flex flex-wrap gap-3">
          {COMPARISONS.map((c) => (
            <li key={c.slug}><Link href={`/vs/${c.slug}`} className="br-btn-outline">{c.name}</Link></li>
          ))}
        </ul>
      </section>
      <JoinRow />
    </ReadingPage>
  );
}
