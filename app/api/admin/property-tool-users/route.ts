import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { requireAdminRequest } from '@/lib/server/require-admin';
import { summarizePropertyUsers } from '@/lib/toolbox/property-users';

export const dynamic = 'force-dynamic';

/** GET -> who has saved a property in the free investor and seller calculators (admin only). */
export async function GET(request: NextRequest) {
  if (!(await requireAdminRequest(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const db = createSupabaseAdminClient();
  const { data: rows, error } = await db
    .from('toolbox_saved_calculations')
    .select('user_id, tool, updated_at')
    .in('tool', ['rental-property', 'fix-and-flip', 'home-sale', 'max-offer', 'deal-analyzer'])
    .order('updated_at', { ascending: false })
    .limit(5000);
  if (error) return NextResponse.json({ error: 'Could not load.' }, { status: 500 });
  const ids = Array.from(new Set((rows || []).map((r: any) => r.user_id)));
  const { data: users } = ids.length ? await db.from('users').select('id, name, email, role').in('id', ids) : { data: [] as any[] };
  return NextResponse.json(summarizePropertyUsers((rows || []) as any[], (users || []) as any[]), { headers: { 'Cache-Control': 'private, no-store' } });
}
