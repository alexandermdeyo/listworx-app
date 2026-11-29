import Link from 'next/link';
import { ArrowRight, Lock, Wrench } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TOOLS } from '@/lib/toolbox/registry';

/**
 * Shown under every free tool's result: the free tool sells the paid Toolbox
 * (owner decision, Nov 28 2026). Lists the paid tools by name, never invented features.
 */
export default function ToolboxUpsell({ className = '' }: { className?: string }) {
  const paid = TOOLS.filter((t) => t.access === 'paid');
  return (
    <div className={`relative overflow-hidden rounded-2xl border border-lw-rust/30 bg-mailer-ink p-6 md:p-8 ${className}`}>
      <div className="absolute left-0 top-0 h-1 w-full bg-lw-rust" />
      <div className="grid gap-6 md:grid-cols-[1.1fr_1fr] md:items-center">
        <div>
          <p className="mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-[0.18em] text-lw-rust">
            <Wrench className="h-4 w-4" /> The ListWorx Toolbox
          </p>
          <h3 className="mb-3 text-2xl font-bold text-white">This is one of our free tools.</h3>
          <p className="mb-5 text-white/70">
            Members get the full Toolbox: job profitability, estimating, markup and margin and more, with new tools being
            added. Included with Growth and Business Pro. Business Pro puts your own logo on every PDF.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/toolbox">
              <Button className="w-full rounded-lg bg-lw-rust px-6 py-5 text-white hover:bg-lw-rust-hover sm:w-auto">
                See the Toolbox <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <Link href="/pricing">
              <Button variant="outline" className="w-full rounded-lg border-white/30 bg-transparent px-6 py-5 text-white hover:bg-white/10 hover:text-white sm:w-auto">
                Membership plans
              </Button>
            </Link>
          </div>
        </div>
        <ul className="grid gap-2">
          {paid.map((t) => (
            <li key={t.slug} className="flex items-center gap-3 rounded-lg border border-mailer-border bg-mailer-black/40 px-4 py-3 text-sm text-white/80">
              <Lock className="h-4 w-4 shrink-0 text-lw-rust" />
              {t.title}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
