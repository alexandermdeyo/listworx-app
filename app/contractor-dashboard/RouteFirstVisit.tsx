'use client';

import { usePathname } from 'next/navigation';
import FirstVisitExplainer from './FirstVisitExplainer';

// Dashboard sections that are their own pages (the main dashboard's tabs handle theirs).
const ROUTE_SECTIONS: Record<string, string> = {
  '/contractor-dashboard/flyers': 'flyers',
  '/contractor-dashboard/social-posts': 'social-posts',
  '/contractor-dashboard/media': 'media',
  '/contractor-dashboard/ai-toolkit': 'ai-toolkit',
  '/contractor-dashboard/assistant': 'assistant',
};

export default function RouteFirstVisit() {
  const pathname = usePathname() || '';
  const section = ROUTE_SECTIONS[pathname.replace(/\/$/, '')] || null;
  return section ? <FirstVisitExplainer section={section} /> : null;
}
