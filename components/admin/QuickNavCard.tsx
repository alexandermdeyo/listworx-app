import Link from 'next/link';
import type { ComponentType } from 'react';
import MiaAvatar from '@/components/assistant/MiaAvatar';

/** Admin dashboard Quick Navigation card: a photo banner, or a built-in banner in the same style when there is no photo yet. */
export default function QuickNavCard({
  href,
  title,
  desc,
  image,
  icon: Icon,
  badge,
  mia,
}: {
  href: string;
  title: string;
  desc: string;
  image?: string;
  icon: ComponentType<{ className?: string }>;
  badge?: string | null;
  mia?: boolean;
}) {
  return (
    <Link href={href} className="group block rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F06000]">
      <div className="relative aspect-[12/5] overflow-hidden rounded-2xl bg-[#0A2237] shadow-sm ring-1 ring-black/5 transition-all group-hover:-translate-y-0.5 group-hover:shadow-lg group-hover:ring-2 group-hover:ring-[#F06000]">
        {image ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt="" loading="lazy" className="h-full w-full object-cover object-left" />
            <span className="sr-only">{title}: {desc}</span>
          </>
        ) : (
          <div className={`relative flex h-full w-full items-center gap-4 overflow-hidden bg-gradient-to-br from-[#0A2237] via-[#0d2a45] to-[#123456] px-6 ${badge ? 'pt-8' : ''}`}>
            <div className="absolute -right-10 top-0 h-full w-1/3 skew-x-[-24deg] bg-gradient-to-b from-[#F06000]/45 to-transparent" />
            <div className="absolute bottom-5 left-0 h-1.5 w-2/3 -rotate-[5deg] bg-gradient-to-r from-[#F06000] to-transparent" />
            {mia ? (
              <div className="relative"><MiaAvatar size={56} /></div>
            ) : (
              <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-[#F06000] bg-[#0A2237]">
                <Icon className="h-7 w-7 text-[#F06000]" />
              </div>
            )}
            <div className="relative min-w-0 border-l-2 border-[#F06000] pl-4">
              <h3 className="text-xl font-extrabold leading-tight text-white" style={{ fontFamily: 'var(--font-display)' }}>{title}</h3>
              <p className="mt-1 text-xs leading-snug text-zinc-300">{desc}</p>
            </div>
          </div>
        )}
        {badge && (
          <span className="absolute right-3 top-3 rounded-full bg-[#F06000] px-2.5 py-1 text-xs font-bold text-white shadow-md">{badge}</span>
        )}
      </div>
    </Link>
  );
}
