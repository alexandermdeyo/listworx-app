import { notFound } from 'next/navigation';
import { ACES_PARTNER_ENABLED } from '@/lib/flags';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'ListWorx + ACES: From Licensed to Working | ListWorx',
  description:
    'ACES prepares contractors to get licensed. ListWorx gives newly licensed contractors a vetted referral network to put that license to work.',
  path: '/partners/aces',
});

export default function AcesPartnerLayout({ children }: { children: React.ReactNode }) {
  // Off until ACES is a signed partner (owner decision, Nov 28 2026).
  if (!ACES_PARTNER_ENABLED) notFound();
  return children;
}
