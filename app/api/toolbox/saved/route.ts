import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { getRequestUser } from '@/lib/server/require-admin';

export const dynamic = 'force-dynamic';

const SAVABLE_TOOLS = ['labor-rate', 'break-even', 'job-profitability', 'project-estimating', 'cleaning-estimator', 'rental-property', 'fix-and-flip', 'home-sale', 'max-offer', 'deal-analyzer'] as const;
const MAX_PER_USER = 200;
const MAX_BYTES = 50_000;

const isTool = (t: unknown): t is (typeof SAVABLE_TOOLS)[number] => (SAVABLE_TOOLS as readonly string[]).includes(String(t));

/** GET ?tool= -> the signed-in user's saved calculations for one tool (newest first). */
export async function GET(request: NextRequest) {
  const user = await getRequestUser(request);
  if (!user) return NextResponse.json({ error: 'Sign in to see saved calculations.' }, { status: 401 });
  const tool = request.nextUrl.searchParams.get('tool');
  if (!isTool(tool)) return NextResponse.json({ error: 'Unknown tool' }, { status: 400 });
  const { data } = await createSupabaseAdminClient()
    .from('toolbox_saved_calculations')
    .select('id, name, data, updated_at')
    .eq('user_id', user.id)
    .eq('tool', tool)
    .order('updated_at', { ascending: false })
    .limit(100);
  return NextResponse.json({ saved: data || [] }, { headers: { 'Cache-Control': 'private, no-store' } });
}

/** POST { tool, name, data, id? } -> save (or overwrite one of your own). */
export async function POST(request: NextRequest) {
  const user = await getRequestUser(request);
  if (!user) return NextResponse.json({ error: 'Sign in to save calculations.' }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const name = String(body.name || '').trim().slice(0, 80);
  if (!isTool(body.tool) || !name || typeof body.data !== 'object' || body.data === null) {
    return NextResponse.json({ error: 'Give the calculation a name.' }, { status: 400 });
  }
  if (JSON.stringify(body.data).length > MAX_BYTES) return NextResponse.json({ error: 'This calculation is too large to save.' }, { status: 400 });
  const db = createSupabaseAdminClient();
  const now = new Date().toISOString();
  if (body.id) {
    const { data, error } = await db
      .from('toolbox_saved_calculations')
      .update({ name, data: body.data, updated_at: now })
      .eq('id', String(body.id))
      .eq('user_id', user.id)
      .select('id')
      .maybeSingle();
    if (error || !data) return NextResponse.json({ error: 'Could not update that calculation.' }, { status: 404 });
    return NextResponse.json({ ok: true, id: data.id });
  }
  const { count } = await db.from('toolbox_saved_calculations').select('id', { count: 'exact', head: true }).eq('user_id', user.id);
  if ((count || 0) >= MAX_PER_USER) return NextResponse.json({ error: 'You have reached 200 saved calculations. Delete a few to save more.' }, { status: 400 });
  const { data, error } = await db
    .from('toolbox_saved_calculations')
    .insert({ user_id: user.id, tool: body.tool, name, data: body.data })
    .select('id')
    .single();
  if (error) return NextResponse.json({ error: 'Could not save.' }, { status: 500 });
  return NextResponse.json({ ok: true, id: data.id });
}

/** DELETE ?id= -> delete one of your saved calculations. */
export async function DELETE(request: NextRequest) {
  const user = await getRequestUser(request);
  if (!user) return NextResponse.json({ error: 'Sign in' }, { status: 401 });
  const id = request.nextUrl.searchParams.get('id') || '';
  await createSupabaseAdminClient().from('toolbox_saved_calculations').delete().eq('id', id).eq('user_id', user.id);
  return NextResponse.json({ ok: true });
}
