/**
 * Social media buttons in each platform's own colors, for contractor profiles.
 * Simple glyphs drawn inline (no image requests).
 */
export type SocialNetwork = 'facebook' | 'instagram' | 'youtube' | 'tiktok' | 'linkedin' | 'google';

const LABELS: Record<SocialNetwork, string> = {
  facebook: 'Facebook',
  instagram: 'Instagram',
  youtube: 'YouTube',
  tiktok: 'TikTok',
  linkedin: 'LinkedIn',
  google: 'Google reviews',
};

function Glyph({ network }: { network: SocialNetwork }) {
  switch (network) {
    case 'facebook':
      return <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="#FFFFFF"><path d="M13.5 22v-8h2.7l.4-3.2h-3.1V8.8c0-.9.3-1.6 1.6-1.6h1.7V4.4c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.3H7.4V14h2.7v8z" /></svg>;
    case 'instagram':
      return <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.4" cy="6.6" r="0.8" fill="#FFFFFF" /></svg>;
    case 'youtube':
      return <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="#FFFFFF"><path d="M9.5 8.2v7.6L16 12z" /></svg>;
    case 'tiktok':
      return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="#FFFFFF"><path d="M16.6 3c.4 2.2 1.8 3.6 4 3.8v3.1c-1.5.1-2.8-.4-4-1.2v6.5c0 3.3-2.5 5.8-5.7 5.8S5.2 18.5 5.2 15.3c0-3.4 2.9-6 6.4-5.6v3.2c-1.6-.4-3.2.7-3.2 2.4 0 1.4 1.1 2.5 2.5 2.5s2.6-1 2.6-2.8V3z" /></svg>;
    case 'linkedin':
      return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="#FFFFFF"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3zM9.5 9.5h3.8v1.6h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.1c0-1.2 0-2.8-1.7-2.8s-2 1.3-2 2.7V21h-4z" /></svg>;
    case 'google':
      return (
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24">
          <path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.4z" />
          <path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z" />
          <path fill="#FBBC05" d="M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2z" />
          <path fill="#EA4335" d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.4L6.4 10c.8-2.3 3-4.1 5.6-4.1z" />
        </svg>
      );
  }
}

const BACKGROUNDS: Record<SocialNetwork, string> = {
  facebook: '#1877F2',
  instagram: 'linear-gradient(45deg, #F58529 0%, #DD2A7B 55%, #8134AF 100%)',
  youtube: '#FF0000',
  tiktok: '#000000',
  linkedin: '#0A66C2',
  google: '#FFFFFF',
};

export default function SocialBrandIcon({ network, href }: { network: SocialNetwork; href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={LABELS[network]}
      title={LABELS[network]}
      className={`flex h-11 w-11 items-center justify-center rounded-full transition-transform hover:scale-105 ${network === 'google' ? 'border border-[#DADCE0]' : ''}`}
      style={{ background: BACKGROUNDS[network] }}
    >
      <Glyph network={network} />
    </a>
  );
}
