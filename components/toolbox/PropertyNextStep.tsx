import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { KEVIN_PATH } from '@/lib/partners/kevin-craig';

const COPY = {
  investor: { title: 'Need the work priced?', body: 'Tell us about the property once and pick from up to three contractors. It’s free.' },
  seller: { title: 'Need something fixed before you list?', body: 'Tell us about the job once and pick from up to three contractors. It’s free. When the house is ready, our media partner, Kevin Craig, can photograph and film it.' },
  homeowner: { title: 'Need a hand with any of this?', body: 'Tell us about the job once and pick from up to three contractors. It’s free.' },
};

/** Under the free homeowner, seller and investor tools: a contractor request instead of the contractor membership pitch. */
export default function PropertyNextStep({ kind }: { kind: keyof typeof COPY }) {
  const c = COPY[kind];
  return (
    <div className="relative overflow-hidden rounded-2xl border border-lw-rust/30 bg-mailer-ink p-6 md:p-8">
      <div className="absolute left-0 top-0 h-1 w-full bg-lw-rust" />
      <h2 className="text-2xl font-bold text-white">{c.title}</h2>
      <p className="mt-2 max-w-2xl text-white/70">{c.body}</p>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <Link href="/request" className="inline-flex items-center justify-center rounded-lg bg-lw-rust px-6 py-3 font-semibold text-white hover:bg-lw-rust-hover">
          Request a contractor <ArrowRight className="ml-2 h-4 w-4" />
        </Link>
        {kind === 'seller' && (
          <Link href={KEVIN_PATH} className="inline-flex items-center justify-center rounded-lg border border-white/30 px-6 py-3 font-semibold text-white hover:bg-white/10">
            See Kevin&apos;s work
          </Link>
        )}
      </div>
    </div>
  );
}
