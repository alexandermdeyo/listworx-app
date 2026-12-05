import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { requireAdminRequest } from '@/lib/server/require-admin';
import { findUnfinishedSignups } from '@/lib/unfinished-signups';

export const dynamic = 'force-dynamic';

/** GET -> contractor accounts with a login but no application yet (admin only). */
export async function GET(request: NextRequest) {
  if (!(await requireAdminRequest(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const db = createSupabaseAdminClient();
  const [users, apps, profiles] = await Promise.all([
    db.from('users').select('id, role, name, email, phone, created_at').ilike('role', 'contractor'),
    db.from('contractor_applications').select('email'),
    db.from('contractor_profiles').select('user_id'),
  ]);
  if (users.error) return NextResponse.json({ error: 'Could not load accounts.' }, { status: 500 });
  const signups = findUnfinishedSignups(
    (users.data || []) as any[],
    ((apps.data || []) as any[]).map((a) => a.email),
    ((profiles.data || []) as any[]).map((p) => p.user_id),
  );
  return NextResponse.json({ count: signups.length, signups });
}
