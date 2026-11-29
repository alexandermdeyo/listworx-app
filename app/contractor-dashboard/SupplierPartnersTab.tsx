'use client';

import { useEffect, useMemo, useState } from 'react';
import { Copy, ExternalLink, Sparkles, Star, Tag, CircleCheck as Check } from 'lucide-react';
import { PARTNER_TYPE_LABELS, type PartnerType } from '@/lib/partners/rules';
import { PartnerPackageCard } from '@/components/partners/PartnerPricing';

type DashPartner = {
  id: string;
  name: string;
  logo_url: string;
  has_link: boolean;
  is_featured: boolean;
  partner_type: PartnerType;
  description: string | null;
  category: string;
  member_perk: string | null;
  perk_code: string | null;
  matchesTrade: boolean;
};

function PartnerCard({ p, active }: { p: DashPartner; active: boolean }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    if (!p.perk_code) return;
    try {
      await navigator.clipboard.writeText(p.perk_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked: the code is still visible */
    }
  };
  return (
    <div className={`relative flex h-full flex-col rounded-2xl border bg-white p-5 shadow-sm ${p.is_featured ? 'border-brand-orange' : 'border-brand-line'}`}>
      {p.is_featured && (
        <span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-brand-orange px-2.5 py-0.5 text-xs font-bold text-white">
          <Star className="h-3 w-3" /> Featured
        </span>
      )}
      <div className="flex h-14 items-center">
        <img src={p.logo_url} alt={p.name} loading="lazy" className="max-h-14 w-auto max-w-[170px] object-contain" />
      </div>
      <p className="mt-3 text-xs font-bold uppercase tracking-[0.14em] text-brand-orange">
        {PARTNER_TYPE_LABELS[p.partner_type] || 'Partner'} · {p.category}
      </p>
      <h4 className="mt-1 text-lg font-bold text-brand-ink">{p.name}</h4>
      {p.description && <p className="mt-1.5 flex-1 text-sm leading-relaxed text-brand-ink/70">{p.description}</p>}
      {p.member_perk && (
        <div className="mt-3 rounded-xl bg-brand-orange/10 p-3 text-sm">
          <p className="flex items-start gap-1.5 font-semibold text-brand-ink">
            <Tag className="mt-0.5 h-4 w-4 shrink-0 text-brand-orange" /> Member perk: {p.member_perk}
          </p>
          {p.perk_code ? (
            <button
              type="button"
              onClick={copy}
              className="mt-2 inline-flex items-center gap-2 rounded-lg border border-brand-orange/40 bg-white px-3 py-1.5 font-mono text-sm font-bold text-brand-ink hover:border-brand-orange"
              aria-label={`Copy code ${p.perk_code}`}
            >
              {p.perk_code}
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4 text-brand-ink/50" />}
            </button>
          ) : (
            !active && <p className="mt-1 text-xs text-brand-ink/60">Your code shows here once your membership is active.</p>
          )}
        </div>
      )}
      {p.has_link && (
        <a
          href={`/go/partner/${p.id}?from=dashboard`}
          target="_blank"
          rel="noopener nofollow sponsored"
          className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg border-2 border-brand-orange px-4 py-2 text-sm font-semibold text-brand-orange transition hover:bg-brand-orange hover:text-white"
        >
          Visit website <ExternalLink className="h-4 w-4" />
        </a>
      )}
    </div>
  );
}

/** Contractor dashboard: Supplier Partners, with member perks and trade matching. */
export default function SupplierPartnersTab() {
  const [partners, setPartners] = useState<DashPartner[] | null>(null);
  const [active, setActive] = useState(false);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('All');

  useEffect(() => {
    let live = true;
    fetch('/api/contractor/partners', { cache: 'no-store' })
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error(body.error || 'Could not load partners.');
        if (live) {
          setPartners(body.partners || []);
          setActive(Boolean(body.active));
        }
      })
      .catch((e) => live && setError(e.message || 'Could not load partners.'));
    return () => {
      live = false;
    };
  }, []);

  const categories = useMemo(() => ['All', ...Array.from(new Set((partners || []).map((p) => p.category)))], [partners]);
  const shown = (partners || []).filter((p) => filter === 'All' || p.category === filter);
  const forYou = shown.filter((p) => p.matchesTrade && !p.is_featured);
  const featured = shown.filter((p) => p.is_featured);
  const rest = shown.filter((p) => !p.matchesTrade && !p.is_featured);

  if (error) return <p className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900">{error}</p>;
  if (!partners) return <p className="text-sm text-brand-ink/60">Loading partners…</p>;

  const grid = (list: DashPartner[]) => (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {list.map((p) => (
        <PartnerCard key={p.id} p={p} active={active} />
      ))}
    </div>
  );

  return (
    <div className="grid gap-8">
      <div className="relative overflow-hidden rounded-2xl bg-brand-navy p-6 text-white md:p-8">
        <div className="absolute left-0 top-0 h-1 w-full bg-brand-orange" />
        <h2 className="text-2xl font-bold text-white">Supplier Partners</h2>
        <p className="mt-2 max-w-2xl text-white/70">
          Businesses that support ListWorx contractors. Use your member perks and discount codes when you buy from them.
        </p>
      </div>

      {partners.length === 0 ? (
        <p className="rounded-2xl border border-brand-line bg-white p-6 text-brand-ink/70">
          Partner perks are coming soon. As suppliers join ListWorx, their member discounts will show up here.
        </p>
      ) : (
        <>
          {categories.length > 2 && (
            <div role="radiogroup" aria-label="Category" className="flex flex-wrap gap-2">
              {categories.map((c) => (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={filter === c}
                  onClick={() => setFilter(c)}
                  className={`rounded-full border px-4 py-2 text-sm font-semibold ${filter === c ? 'border-brand-orange bg-brand-orange text-white' : 'border-brand-line bg-white text-brand-ink/70 hover:border-brand-ink/30'}`}
                >
                  {c}
                </button>
              ))}
            </div>
          )}
          {featured.length > 0 && <section>{grid(featured)}</section>}
          {forYou.length > 0 && (
            <section>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-[0.16em] text-brand-orange">
                <Sparkles className="h-4 w-4" /> For your trade
              </h3>
              {grid(forYou)}
            </section>
          )}
          {rest.length > 0 && (
            <section>
              {(featured.length > 0 || forYou.length > 0) && (
                <h3 className="mb-3 text-sm font-bold uppercase tracking-[0.16em] text-brand-ink/60">More partners</h3>
              )}
              {grid(rest)}
            </section>
          )}
        </>
      )}

      <section className="grid items-start gap-6 rounded-2xl border border-brand-line bg-white p-6 md:grid-cols-[1fr_1.2fr] md:p-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-orange">Know a great supplier?</p>
          <h3 className="mt-2 text-xl font-bold text-brand-ink">Your suppliers can partner with ListWorx too</h3>
          <p className="mt-2 text-sm leading-relaxed text-brand-ink/70">
            The suppliers you already buy from can put their business in front of ListWorx contractors, with member perks for you. Send them this.
          </p>
        </div>
        <PartnerPackageCard compact />
      </section>
    </div>
  );
}
