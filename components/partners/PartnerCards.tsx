'use client';

import { useEffect, useState } from 'react';
import { ExternalLink, Star, Tag } from 'lucide-react';
import { Reveal } from '@/components/motion';
import { PARTNER_TYPE_LABELS, type PartnerType } from '@/lib/partners/rules';

type Partner = {
  id: string;
  name: string;
  logo_url: string;
  link_url: string | null;
  is_featured: boolean;
  partner_type: PartnerType;
  description: string | null;
  member_perk: string | null;
};

/**
 * Partner cards for the public partner pages: logo, name, type, one line on
 * what they offer, and a website button that counts the click. Featured
 * partners get a larger card at the top. Hidden when there are no partners.
 */
export default function PartnerCards({
  types,
  title = 'Current ListWorx partners',
  intro,
}: {
  types?: PartnerType[];
  title?: string;
  intro?: string;
}) {
  const [partners, setPartners] = useState<Partner[]>([]);
  const typeKey = (types || []).join(',');

  useEffect(() => {
    const wanted = typeKey ? (typeKey.split(',') as PartnerType[]) : [];
    fetch('/api/promo-partners')
      .then((r) => r.json())
      .then((d) => {
        const list: Partner[] = Array.isArray(d?.partners) ? d.partners : [];
        setPartners(wanted.length ? list.filter((p) => wanted.includes(p.partner_type)) : list);
      })
      .catch(() => {});
  }, [typeKey]);

  if (!partners.length) return null;
  const featured = partners.filter((p) => p.is_featured);
  const rest = partners.filter((p) => !p.is_featured);

  return (
    <section className="border-b border-zinc-200 bg-white py-12 md:py-14">
      <div className="container mx-auto max-w-6xl px-4">
        <Reveal className="mb-8 text-center">
          <h2 className="text-2xl font-bold tracking-tight text-mkt-ink md:text-3xl">{title}</h2>
          {intro && <p className="mx-auto mt-3 max-w-2xl text-mkt-ink/70">{intro}</p>}
        </Reveal>

        {featured.length > 0 && (
          <div className="mb-6 grid gap-5 md:grid-cols-2">
            {featured.map((p) => (
              <Card key={p.id} p={p} big />
            ))}
          </div>
        )}
        {rest.length > 0 && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((p) => (
              <Card key={p.id} p={p} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function Card({ p, big = false }: { p: Partner; big?: boolean }) {
  const href = p.link_url ? `/go/partner/${p.id}?from=partner_page` : null;
  return (
    <div
      className={`relative flex h-full flex-col rounded-2xl border bg-white p-6 shadow-sm ${
        big ? 'border-lw-rust shadow-md shadow-lw-rust/10' : 'border-zinc-200'
      }`}
    >
      {big && (
        <span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-lw-rust px-2.5 py-0.5 text-xs font-bold text-white">
          <Star className="h-3 w-3" /> Featured
        </span>
      )}
      <div className={`flex items-center ${big ? 'h-20' : 'h-14'}`}>
        <img src={p.logo_url} alt={p.name} loading="lazy" className={`w-auto object-contain ${big ? 'max-h-20 max-w-[220px]' : 'max-h-14 max-w-[170px]'}`} />
      </div>
      <p className="mt-4 text-xs font-bold uppercase tracking-widest text-lw-rust">{PARTNER_TYPE_LABELS[p.partner_type] || 'Partner'}</p>
      <h3 className="mt-1 text-lg font-bold text-mkt-ink">{p.name}</h3>
      {p.description && <p className="mt-2 flex-1 text-sm leading-relaxed text-mkt-ink/70">{p.description}</p>}
      {p.member_perk && (
        <p className="mt-3 inline-flex items-start gap-1.5 rounded-lg bg-lw-rust/10 px-3 py-2 text-sm font-medium text-mkt-ink">
          <Tag className="mt-0.5 h-4 w-4 shrink-0 text-lw-rust" />
          Member perk: {p.member_perk}
        </p>
      )}
      {href && (
        <a
          href={href}
          target="_blank"
          rel="noopener nofollow sponsored"
          className="mt-5 inline-flex items-center justify-center gap-2 rounded-md border-2 border-lw-rust px-4 py-2 text-sm font-semibold text-lw-rust transition hover:bg-lw-rust hover:text-white"
        >
          Visit website <ExternalLink className="h-4 w-4" />
        </a>
      )}
    </div>
  );
}
