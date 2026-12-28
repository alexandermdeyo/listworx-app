'use client';

import { useEffect, useState } from 'react';
import { Reveal } from '@/components/motion';
import { KEVIN_LOGO, KEVIN_PATH } from '@/lib/partners/kevin-craig';

/** Partners booked through ListWorx: their logo opens their ListWorx page, not their own site. */
const HOUSE_PARTNERS: LogoItem[] = [
  { id: 'kevin-craig', name: 'Oakridge Visuals', logo_url: KEVIN_LOGO, link_url: KEVIN_PATH, internal: true },
];

interface LogoItem {
  internal?: boolean;
  id: string;
  name: string;
  logo_url: string;
  link_url: string | null;
}

/**
 * Two auto-scrolling logo rows near the top of the homepage:
 *   1. Companies ListWorx partners / markets with  (admin: /admin/crm/partners)
 *   2. Contractors in the network an admin has chosen to feature
 *      (admin: /admin/crm/contractors → "Feature on Homepage")
 *
 * Each row is a CSS marquee (pauses on hover, falls back to a static wrap for
 * reduced motion — see .lw-marquee in globals.css). A row is hidden when it has
 * no logos; the whole section is hidden when both are empty.
 */
export default function HomepageTrustBars({
  placement = 'home',
  partnersOnly = false,
  partnersTitle = 'Our partners',
}: {
  /** Where this strip is, so partner clicks are counted by page. */
  placement?: 'home' | 'contractors' | 'partner_page' | 'other';
  /** Hide the featured-contractors row (e.g. on the contractor page). */
  partnersOnly?: boolean;
  partnersTitle?: string;
} = {}) {
  const [partners, setPartners] = useState<LogoItem[]>(HOUSE_PARTNERS);
  const [pros, setPros] = useState<LogoItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    Promise.allSettled([
      fetch('/api/promo-partners').then((r) => r.json()),
      partnersOnly ? Promise.resolve({ contractors: [] }) : fetch('/api/featured-contractors').then((r) => r.json()),
    ]).then(([p, c]) => {
      if (p.status === 'fulfilled' && Array.isArray(p.value?.partners)) {
        setPartners([
          ...HOUSE_PARTNERS,
          ...p.value.partners.map((x: any) => ({
            id: String(x.id),
            name: x.name ?? '',
            logo_url: x.logo_url,
            // Partner clicks go through the counter, then on to their website.
            link_url: x.link_url ? `/go/partner/${x.id}?from=${placement}` : null,
          })),
        ]);
      }
      if (!partnersOnly && c.status === 'fulfilled' && Array.isArray(c.value?.contractors)) {
        setPros(
          c.value.contractors.map((x: any) => ({
            id: String(x.id),
            name: x.company_name ?? '',
            logo_url: x.logo_url,
            link_url: x.link_url ?? null,
          })),
        );
      }
      setLoaded(true);
    });
  }, [placement, partnersOnly]);

  if (!loaded || (partners.length === 0 && pros.length === 0)) {
    return null;
  }

  return (
    <section className="border-b border-zinc-200 bg-white py-8 md:py-10">
      <div className="container mx-auto px-4">
        {partners.length > 0 && (
          <Reveal className={pros.length > 0 ? 'mb-12' : ''}>
            <p className="mb-6 text-center text-xs font-semibold uppercase tracking-widest text-mkt-ink/50">
              {partnersTitle}
            </p>
            <LogoMarquee items={partners} durationSeconds={Math.max(24, partners.length * 6)} />
          </Reveal>
        )}

        {pros.length > 0 && (
          <Reveal>
            <p className="mb-6 text-center text-xs font-semibold uppercase tracking-widest text-mkt-ink/50">
              Contractors in the ListWorx network
            </p>
            <LogoMarquee items={pros} durationSeconds={Math.max(24, pros.length * 6)} />
          </Reveal>
        )}
      </div>
    </section>
  );
}

function LogoMarquee({
  items,
  durationSeconds,
}: {
  items: LogoItem[];
  durationSeconds: number;
}) {
  // A few logos sit still and centered. They start scrolling once there are enough to fill the row.
  const still = items.length < 5;
  const group = (clone: boolean) => (
    <div
      className="lw-marquee__group"
      {...(clone ? { 'data-clone': '', 'aria-hidden': true } : {})}
    >
      {items.map((it, i) => {
        const img = (
          <img
            src={it.logo_url}
            alt={it.name}
            loading="lazy"
            className="h-10 w-auto max-w-[150px] object-contain transition-all duration-300 md:h-12 md:max-w-[180px]"
          />
        );
        const key = `${clone ? 'c' : 'o'}-${it.id}-${i}`;
        return it.link_url ? (
          <a
            key={key}
            href={it.link_url}
            {...(it.internal ? {} : { target: '_blank', rel: 'noopener nofollow sponsored' })}
            className="inline-flex shrink-0"
            aria-label={it.name}
          >
            {img}
          </a>
        ) : (
          <span key={key} className="inline-flex shrink-0">
            {img}
          </span>
        );
      })}
    </div>
  );

  if (still) return <div className="flex flex-wrap items-center justify-center gap-x-14 gap-y-6">{group(false).props.children}</div>;

  return (
    <div className="lw-marquee">
      <div
        className="lw-marquee__track"
        style={{ ['--lw-marquee-duration' as string]: `${durationSeconds}s` }}
      >
        {group(false)}
        {group(true)}
      </div>
    </div>
  );
}
