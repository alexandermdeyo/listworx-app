/**
 * Customer proof shown on the homepage and pricing page.
 * Nothing renders while these lists are empty. Only add real quotes from real
 * people who said yes to being quoted, and real counts you can see today.
 */
export type Testimonial = {
  quote: string;
  /** First name, or first name and last initial. */
  name: string;
  /** Company for a contractor, or "Homeowner" / "Realtor". */
  company: string;
  trade?: string;
  county: string;
  photo?: { src: string; alt: string };
  /** Date they agreed to be quoted, YYYY-MM-DD. Required. */
  permissionDate: string;
};

export const TESTIMONIALS: Testimonial[] = [];

/** e.g. { label: 'Facebook followers', count: 420, asOf: 'January 2027' } */
export type CommunityCount = { label: string; count: number; asOf: string };
export const COMMUNITY_COUNTS: CommunityCount[] = [];
