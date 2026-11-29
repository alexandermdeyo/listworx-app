'use client';

import SocialIcons, { useSocialLinks } from '@/components/brand/SocialIcons';

/** "Follow ListWorx" row for the homepage newsletter band. Hidden until a social link is set in Site Editor. */
export default function SocialFollow() {
  const links = useSocialLinks();
  if (!links.length) return null;
  return (
    <div className="mt-8 border-t border-zinc-200 pt-7">
      <p className="lw-label-lg mb-4 !text-brand-orange">Follow ListWorx</p>
      <SocialIcons content={Object.fromEntries(links.map((l) => [l.key, { value: l.url }]))} className="justify-center" />
    </div>
  );
}
