import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { getRequestUser } from '@/lib/server/require-admin';
import { cleanDraft } from '@/lib/application-draft';
import { deleteDraft, readDraft, writeDraft } from '@/lib/server/application-draft-store';

export const dynamic = 'force-dynamic';

const signInFirst = () => NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });

/** The signed-in contractor's own unfinished application. Nobody else's can be read or written here. */
export async function GET(request: NextRequest) {
  const user = await getRequestUser(request);
  if (!user) return signInFirst();
  return NextResponse.json({ draft: await readDraft(createSupabaseAdminClient(), user.id) });
}

export async function POST(request: NextRequest) {
  const user = await getRequestUser(request);
  if (!user) return signInFirst();
  const draft = cleanDraft(await request.json().catch(() => null));
  if (!draft) return NextResponse.json({ error: 'Nothing to save.' }, { status: 400 });
  try {
    await writeDraft(createSupabaseAdminClient(), user.id, draft);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[application-draft] save failed', err);
    return NextResponse.json({ error: 'Could not save.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const user = await getRequestUser(request);
  if (!user) return signInFirst();
  try {
    await deleteDraft(createSupabaseAdminClient(), user.id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[application-draft] delete failed', err);
    return NextResponse.json({ error: 'Could not clear.' }, { status: 500 });
  }
}
