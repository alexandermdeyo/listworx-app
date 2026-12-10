import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { requireAdminRequest } from '@/lib/server/require-admin';
import { sendBatch } from '@/lib/server/outreach';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * POST { id } -> sends the next batch of an approved campaign (about 25 at a time).
 * The admin page calls this again until nothing is left. Only campaigns Alex approved are ever sent.
 */
export async function POST(request: NextRequest) {
  if (!(await requireAdminRequest(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const b = await request.json().catch(() => ({}));
  if (!b.id) return NextResponse.json({ error: 'Missing campaign.' }, { status: 400 });
  try {
    return NextResponse.json(await sendBatch(createSupabaseAdminClient(), String(b.id)));
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Sending failed.' }, { status: 500 });
  }
}
