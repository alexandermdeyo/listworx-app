import type { SupabaseClient } from '@supabase/supabase-js';
import { buildChecklist } from '@/lib/onboarding-checklist';

export type OnboardingRow = {
  contractor_id: string;
  trades_confirmed_at: string | null;
  badge_confirmed_at: string | null;
  tour_status: 'finished' | 'skipped' | null;
  tour_status_at: string | null;
  sections_seen: Record<string, string>;
  welcome_email_sent_at: string | null;
  reminder_email_sent_at: string | null;
  verified_email_sent_at: string | null;
};

const PROFILE_FIELDS =
  'id, company_name, phone, bio, business_description, logo_url, partner_status, license_status, license_document_url, insurance_document_url';

/** Reads the onboarding row. Missing table or row both read as "nothing done yet". */
export async function getOnboardingRow(db: SupabaseClient<any>, contractorId: string): Promise<OnboardingRow | null> {
  const { data, error } = await db.from('contractor_onboarding').select('*').eq('contractor_id', contractorId).maybeSingle();
  if (error) return null;
  return (data as OnboardingRow) || null;
}

/** Live checklist for one contractor, computed from the real profile, trades, areas and documents. */
export async function loadChecklist(db: SupabaseClient<any>, contractorId: string) {
  const [profileRes, tradesRes, countiesRes, docsRes, onboarding] = await Promise.all([
    db.from('contractor_profiles').select(PROFILE_FIELDS).eq('id', contractorId).maybeSingle(),
    db.from('contractor_categories').select('category_id', { count: 'exact', head: true }).eq('contractor_id', contractorId),
    db.from('contractor_counties').select('county_id', { count: 'exact', head: true }).eq('contractor_id', contractorId),
    db.from('contractor_documents').select('document_type, status, expiration_date').eq('contractor_id', contractorId),
    getOnboardingRow(db, contractorId),
  ]);
  if (!profileRes.data) return null;
  const checklist = buildChecklist({
    profile: profileRes.data as any,
    tradesCount: tradesRes.count || 0,
    countiesCount: countiesRes.count || 0,
    documents: (docsRes.data || []) as any[],
    onboarding,
  });
  return { checklist, onboarding };
}

/** Sets onboarding fields for a contractor, creating the row on first write. */
export async function updateOnboarding(db: SupabaseClient<any>, contractorId: string, fields: Partial<Omit<OnboardingRow, 'contractor_id'>>) {
  return db
    .from('contractor_onboarding')
    .upsert({ contractor_id: contractorId, ...fields, updated_at: new Date().toISOString() }, { onConflict: 'contractor_id' });
}

/** Checklists for many contractors at once (admin list): five queries total, not five per contractor. */
export async function loadChecklists(db: SupabaseClient<any>, ids: string[]) {
  if (!ids.length) return {};
  const [profiles, trades, counties, docs, rows] = await Promise.all([
    db.from('contractor_profiles').select(PROFILE_FIELDS).in('id', ids),
    db.from('contractor_categories').select('contractor_id').in('contractor_id', ids),
    db.from('contractor_counties').select('contractor_id').in('contractor_id', ids),
    db.from('contractor_documents').select('contractor_id, document_type, status, expiration_date').in('contractor_id', ids),
    db.from('contractor_onboarding').select('*').in('contractor_id', ids),
  ]);
  const count = (list: any[] | null, id: string) => (list || []).filter((r) => r.contractor_id === id).length;
  const out: Record<string, ReturnType<typeof buildChecklist>> = {};
  for (const p of (profiles.data || []) as any[]) {
    out[p.id] = buildChecklist({
      profile: p,
      tradesCount: count(trades.data, p.id),
      countiesCount: count(counties.data, p.id),
      documents: (docs.data || []).filter((d: any) => d.contractor_id === p.id),
      // A missing table (before the migration) reads as nothing confirmed yet.
      onboarding: rows.error ? null : ((rows.data || []) as any[]).find((r) => r.contractor_id === p.id) || null,
    });
  }
  return out;
}
