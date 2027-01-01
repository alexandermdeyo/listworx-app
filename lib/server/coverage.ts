import { createServerSupabaseClient } from '@/lib/supabase';

export type Coverage = { services: number; serviceLabel: string; counties: number; asOf: string };

/**
 * Live network coverage: what approved, active contractors really cover today.
 * Returns null (and the site shows nothing) if the numbers can't be read.
 * When every service is some kind of cleaning, the label says so, so the count
 * never suggests trades nobody covers yet. Checked by name, not trade group:
 * "Property Clean-Out" is filed under Moving & Hauling.
 */
export async function getCoverage(): Promise<Coverage | null> {
  try {
    const db = createServerSupabaseClient();
    const { data: pros } = await db.from('contractor_profiles').select('id').eq('partner_status', 'active').eq('archived', false);
    const ids = (pros || []).map((p: any) => p.id);
    if (!ids.length) return null;

    const [cats, cos] = await Promise.all([
      db.from('contractor_categories').select('category_id').in('contractor_id', ids),
      db.from('contractor_counties').select('county_id').in('contractor_id', ids),
    ]);
    const catIds = Array.from(new Set((cats.data || []).map((r: any) => r.category_id)));
    const countyIds = Array.from(new Set((cos.data || []).map((r: any) => r.county_id)));
    if (!catIds.length || !countyIds.length) return null;

    const [categories, counties] = await Promise.all([
      db.from('categories').select('id, name').in('id', catIds).eq('is_active', true),
      db.from('counties').select('id').in('id', countyIds).eq('state_code', 'TN'),
    ]);
    const services = categories.data || [];
    if (!services.length || !counties.data?.length) return null;

    const one = services.length === 1;
    const allCleaning = services.every((c: any) => /\bclean/i.test(c.name));
    const serviceLabel = allCleaning ? (one ? 'cleaning service' : 'cleaning services') : one ? 'trade' : 'trades';
    return {
      services: services.length,
      serviceLabel,
      counties: counties.data.length,
      asOf: new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date()),
    };
  } catch {
    return null;
  }
}
