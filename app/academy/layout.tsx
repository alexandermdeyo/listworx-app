import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'ListWorx Academy: The Business Side of the Trade',
  description:
    'Learn the business side of contracting: the Contractor Business Playbook, practical guides, the ListWorx Toolbox, and courses on the way.',
  path: '/academy',
});

export default function AcademyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
