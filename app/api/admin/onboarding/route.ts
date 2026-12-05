import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { requireAdminRequest } from '@/lib/server/require-admin';
import { loadChecklists } from '@/lib/server/onboarding';
import type { AdminOnboardingSummary } from '@/lib/onboarding-checklist';

export const dynamic = 'force-dynamic';

/**
 * GET ?ids=a,b,c -> each contractor's onboarding: checklist percent, missing items,
 * whether he has seen the guided tour, and which onboarding emails went out and when.
 */
export async function GET(request: NextRequest) {
  if (!(await requireAdminRequest(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const ids = (request.nextUrl.searchParams.get('ids') || '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 500);
  const db = createSupabaseAdminClient();
  const [checklists, rowsRes, kitRes] = await Promise.all([
    loadChecklists(db, ids),
    ids.length ? db.from('contractor_onboarding').select('*').in('contractor_id', ids) : Promise.resolve({ data: [] as any[] }),
    // Contractors activated before the "You're verified" email existed got the
    // badge-kit email instead; it served the same purpose, so count it.
    ids.length
      ? db.from('audit_logs').select('record_id, created_at').eq('action', 'badge_kit_email_sent').in('record_id', ids)
      : Promise.resolve({ data: [] as any[] }),
  ]);
  const rows = new Map(((rowsRes as any).data || []).map((r: any) => [r.contractor_id, r]));
  const kits = new Map<string, string>();
  for (const k of ((kitRes as any).data || []) as any[]) if (!kits.has(k.record_id)) kits.set(k.record_id, k.created_at);

  const summary: Record<string, AdminOnboardingSummary> = {};
  for (const [id, c] of Object.entries(checklists)) {
    const row: any = rows.get(id) || {};
    summary[id] = {
      percent: c.percent,
      allComplete: c.allComplete,
      missing: c.missingItems.map((i) =>
        i.locked ? `${i.label} (after approval)` : i.missing.length ? `${i.label}: ${i.missing.join(', ')}` : i.label
      ),
      tour: { status: row.tour_status || null, at: row.tour_status_at || null },
      emails: {
        welcome: row.welcome_email_sent_at || null,
        reminder: row.reminder_email_sent_at || null,
        verified: row.verified_email_sent_at || kits.get(id) || null,
      },
    };
  }
  return NextResponse.json({ checklists: summary });
}
