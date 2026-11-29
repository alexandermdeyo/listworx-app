import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import DemoAccessGate from './DemoAccessGate';
import { ACES_PARTNER_ENABLED } from '@/lib/flags';

export const metadata: Metadata = {
  title: 'ListWorx Demo',
  robots: { index: false, follow: false },
};

export default function AcesDemoLayout({ children }: { children: React.ReactNode }) {
  if (!ACES_PARTNER_ENABLED) notFound();
  return <DemoAccessGate>{children}</DemoAccessGate>;
}
