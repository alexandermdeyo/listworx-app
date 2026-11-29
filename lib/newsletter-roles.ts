/** Newsletter subscriber roles (safe to import in the browser). */
export const NEWSLETTER_ROLES = ['contractor', 'realtor', 'homeowner', 'property_manager'] as const;
export type NewsletterRole = (typeof NEWSLETTER_ROLES)[number];

export const ROLE_LABELS: Record<NewsletterRole, string> = {
  contractor: 'Contractor',
  realtor: 'Realtor',
  homeowner: 'Homeowner',
  property_manager: 'Property Manager',
};

export const normalizeNewsletterRole = (v: unknown): NewsletterRole | null =>
  (NEWSLETTER_ROLES as readonly string[]).includes(String(v)) ? (String(v) as NewsletterRole) : null;



