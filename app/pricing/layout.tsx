import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'ListWorx Contractor Pricing: $0, $199, $299 a Month, No Per-Lead Fees',
  description:
    'ListWorx pricing in one place. Free for homeowners and realtors. Contractor memberships at $0, $199, and $299 a month with no per-lead fees. Photo and video from $474.',
  path: '/pricing',
});

export default function PricingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
