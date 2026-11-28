import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Contractor Business Growth Scorecard | ListWorx',
  description:
    'Answer 12 quick questions and get a free score on your reviews, marketing, pricing, paperwork, systems and growth, with practical next steps.',
  // Unlisted until the owner approves it for the homepage.
  robots: { index: false, follow: false },
};

export default function ScorecardLayout({ children }: { children: ReactNode }) {
  return children;
}
