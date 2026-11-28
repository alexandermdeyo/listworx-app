import type { ReactNode } from 'react';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Free Contractor Business Growth Scorecard | ListWorx',
  description:
    'Answer 12 quick questions and get a free score on your reviews, marketing, pricing, paperwork, systems and growth, plus a practical action plan for your contracting business.',
  path: '/scorecard',
});

export default function ScorecardLayout({ children }: { children: ReactNode }) {
  return children;
}
