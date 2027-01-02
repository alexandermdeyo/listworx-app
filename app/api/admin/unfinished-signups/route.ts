import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { requireAdminRequest } from '@/lib/server/require-admin';
import { readDraft } from '@/lib/server/application-draft-store';
import { findIdleRequesters, findUnfinishedSignups } from '@/lib/unfinished-signups';

export const dynamic = 'force-dynamic';

/** GET -> contractor accounts with a login but no application yet (admin only). */
export async function GET(request: NextRequest) {
  if (!(await requireAdminRequest(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const db = createSupabaseAdminClient();
  const [users, apps, profiles, requesters, requests, listings] = await Promise.all([
    db.from('users').select('id, role, name, email, phone, created_at').in('role', ['CONTRACTOR']),
    db.from('contractor_applications').select('email'),
    db.from('contractor_profiles').select('user_id'),
    db.from('users').select('id, role, name, email, phone, created_at').in('role', ['HOMEOWNER', 'REALTOR', 'PROPERTY_MANAGER']),
    db.from('job_requests').select('requester_email, requestor_id'),
    db.from('listings').select('user_id'),
  ]);
  if (users.error) return NextResponse.json({ error: 'Could not load accounts.' }, { status: 500 });
  const signups = findUnfinishedSignups(
    (users.data || []) as any[],
    ((apps.data || []) as any[]).map((a) => a.email),
    ((profiles.data || []) as any[]).map((p) => p.user_id),
  );
  // What they filled in before stopping, so follow-up can be a phone call.
  const started = await Promise.all(
    signups.map(async (s) => {
      const draft = await readDraft(db, s.id);
      if (!draft) return { ...s, draft: null };
      const f = draft.form as Record<string, string>;
      const name = [f.first_name, f.last_name].filter(Boolean).join(' ').trim();
      return { ...s, name: name || s.name, phone: f.phone || s.phone, draft: { step: draft.step, company: f.company_name || null, savedAt: draft.savedAt } };
    }),
  );
  const idleRequesters = findIdleRequesters(
    (requesters.data || []) as any[],
    ((requests.data || []) as any[]).map((r) => r.requester_email),
    [...((requests.data || []) as any[]).map((r) => r.requestor_id), ...((listings.data || []) as any[]).map((l) => l.user_id)],
  );
  return NextResponse.json({ count: signups.length, signups: started, idleRequesters });
}
