import Link from 'next/link';
import { CheckCircle } from 'lucide-react';
import Navigation from '@/components/Navigation';
import { Button } from '@/components/ui/button';
import { PageShell } from '@/components/design-system';
import { Reveal } from '@/components/motion';
import { pageMetadata, faqStructuredData } from '@/lib/seo';
import JsonLd from '@/components/seo/JsonLd';
import HeroPhoto from '@/components/brand/HeroPhoto';
import IronCladCallout from '@/components/brand/IronCladCallout';
import { LIB } from '@/lib/brand/photos';
import Brushstroke from '@/components/brand/Brushstroke';

export const metadata = pageMetadata({
  title: 'FAQ: How ListWorx Referrals Work | ListWorx',
  description:
    'Answers about ListWorx: how contractor referrals work, IronClad certification, memberships, and what homeowners, realtors, and contractors can expect.',
  path: '/faq',
});

const generalFaqs = [
  ['What is ListWorx?', 'ListWorx is a contractor referral network for realtors and homeowners. We match each request with up to three active, approved contractors from our network who cover your trade and county. No referral fees. No bidding wars.'],
  ['How are contractors vetted?', 'Every contractor in the network is reviewed against IronClad Standards before approval: valid licensing and insurance, professional communication, no history of ghosting customers, and a commitment to responding within 24 hours.'],
  ['Does it cost realtors or homeowners anything to use ListWorx?', 'No. ListWorx is free for realtors and homeowners. Joining the network is free for contractors too. Contractors who want extra business support can choose a paid Growth or Business Pro membership.'],
  ['How fast will I get matched with a contractor?', 'Instantly, in under 30 seconds. The moment you submit a request, you will see your matched contractor profiles right on your screen. We also send the same information to your email, and it stays saved in your dashboard so you can find it anytime.'],
  ['What if I have a bad experience with a contractor?', 'Tell us. Every job is followed by a feedback survey covering response time, quality, and professionalism. Contractors who violate IronClad Standards lose their network status.'],
];

const membershipFaqs = [
  ['What does a contractor membership cost?', 'Network is free. Growth is $199 a month and Business Pro is $299 a month. There are no per-lead fees and no activation fees, and you can cancel anytime. See the full comparison on our pricing page.'],
  ['Do paid plans get more referrals?', 'No. Network, Growth, and Business Pro members all get equal consideration for a referral. Paying more gets you business resources and member pricing on media. It never buys placement, approval, or IronClad Certification.'],
  ['How many referrals will I get?', 'We can\'t promise a number, and we won\'t. ListWorx is new in Middle Tennessee, and volume depends on your trade and county. That is why Network is $0: you are not paying while demand builds. And nobody can pay to jump ahead of you.'],
  ['What happens if I cancel a paid plan?', 'Your plan stays active through the month you already paid for. After that you move to Network for free and can still receive referrals.'],
]

const requestorFaqs = [
  ['How do I request a contractor?', 'The moment you submit a request ListWorx gets to work. Within about 30 seconds you will see up to three contractor cards on your screen: company name, contact info, a link to their full profile, and their IronClad status if they have earned it.\n\nYou will also get an email with those same three cards so you have everything in one place.\n\nFrom there it is completely up to you. Review the contractors, check out their profiles, and reach out to whoever feels like the right fit. Nobody is going to pressure you and no contractor is going to blow up your phone because they do not have your number.\n\nWhen you have made your choice just mark who you picked in your dashboard. We keep track of it so we can follow up after the job and make sure everything went the way it should.'],
  ['Why only three contractors per request?', 'Most lead-generation services dump your contact info to 20+ contractors who all call you within minutes. We do not do that. We send you the best three matches in your area. You decide who to talk to.'],
  ['Do contractors pay to be shown to me?', 'No. Joining the ListWorx network is free for contractors, and no one pays per lead or per referral. Your matches come from active, reviewed contractors who cover your trade and county. A rotation spreads referrals around, so the same contractors are not sent every request. Your matches are never set by tier. Paid plans buy tools and member pricing, not placement.'],
  ['Can I request a specific contractor?', 'Not directly through a job request, but your dashboard keeps track of contractors you have worked with before. If you had a great experience with someone you can find them in your saved contractors and reach out to them directly through their profile page.\n\nWe are also building a preferred contractor feature for realtors specifically, so the contractors you trust show up first when it matters.'],
  ['What information do you share with the contractors?', 'None. That is not how we work.\n\nWhen we refer a contractor to you, they get one short email saying ListWorx referred them and to expect a call. That\'s it: no name, no phone number, no email address, no anything.\n\nYou get their information, not the other way around. You review the three contractors we matched you with, decide who you want to reach out to, and you make the call. The power stays with you.'],
];

function FaqGroup({ title, faqs }: { title: string; faqs: string[][] }) {
  return (
    <section className="mb-12">
      <h2 className="mb-6 text-3xl font-bold text-mkt-ink">{title}</h2>
      <div className="space-y-4">
        {faqs.map(([q, a]) => {
          const paragraphs = a.split('\n\n');
          return (
            <div key={q} className="lw-card-light p-6">
              <h3 className="mb-2 text-lg font-bold text-mkt-ink">{q}</h3>
              {paragraphs.map((para, i) => (
                <p
                  key={i}
                  className={`text-mkt-ink/70 leading-relaxed${i < paragraphs.length - 1 ? ' mb-3' : ''}`}
                >
                  {para}
                </p>
              ))}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default function FaqPage() {
  return (
    <PageShell surface="marketing">
      <JsonLd data={faqStructuredData([...generalFaqs, ...membershipFaqs, ...requestorFaqs].map(([q, a]) => ({ q, a })))} />
      <Navigation variant="light" />
      <section className="relative isolate overflow-hidden bg-brand-navy text-white">
        <HeroPhoto src={LIB.tabletConsult.src} position="50% 30%" />
        <Brushstroke variant="corner" className="pointer-events-none absolute left-0 top-0 z-10 w-[110px] md:w-[180px]" />
        <div className="container relative z-20 mx-auto px-4 py-12 md:py-16">
          <p className="lw-label-lg !text-white mb-3">FAQ</p>
          <h1 className="max-w-2xl text-4xl font-bold md:text-6xl">Frequently Asked Questions</h1>
          <p className="mt-4 max-w-xl text-lg text-white/85">Everything you need to know about ListWorx, IronClad certification, memberships, and how referrals work.</p>
        </div>
      </section>

      <section className="container mx-auto px-4 py-10 md:py-14">
        <div className="mx-auto max-w-4xl">
          <IronCladCallout className="mb-10" />
          <Reveal as="div">
            <FaqGroup title="About ListWorx" faqs={generalFaqs} />
          </Reveal>
          <FaqGroup title="Memberships and Pricing" faqs={membershipFaqs} />
          <FaqGroup title="For Realtors and Homeowners" faqs={requestorFaqs} />
        </div>
      </section>

      <section className="bg-mkt-ink py-16 md:py-20">
        <div className="container mx-auto px-4 max-w-2xl text-center">
          <h3 className="mb-3 text-2xl font-bold text-white">Still have questions?</h3>
          <p className="mb-6 text-white/70">Email us at <a className="text-lw-rust hover:underline" href="mailto:adeyo@listworx.co">adeyo@listworx.co</a> and we will get back to you within one business day.</p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <Link href="/apply">
              <Button size="lg" className="bg-lw-rust hover:bg-lw-rust-hover text-white">Apply to Join the Network</Button>
            </Link>
            <Link href="/request">
              <Button size="lg" variant="outlineOrange">Request a Referral</Button>
            </Link>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
