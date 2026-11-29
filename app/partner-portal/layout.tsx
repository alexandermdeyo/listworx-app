import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Partner sign in | ListWorx',
  description: 'Sign in to your ListWorx partner dashboard.',
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
