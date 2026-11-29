import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { getPartnerViewer } from '@/lib/server/partner-access';

export const dynamic = 'force-dynamic';

const TYPES: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };

/** POST multipart (file, partnerId) -> uploads a new logo and returns its URL for a change request. */
export async function POST(request: NextRequest) {
  const viewer = await getPartnerViewer(request);
  if (!viewer) return NextResponse.json({ error: 'Sign in' }, { status: 401 });
  const form = await request.formData();
  const file = form.get('file');
  const partnerId = String(form.get('partnerId') || '');
  if (!viewer.partnerIds.includes(partnerId) && !viewer.isAdmin) return NextResponse.json({ error: 'Not your listing.' }, { status: 403 });
  if (!(file instanceof File)) return NextResponse.json({ error: 'Choose a file.' }, { status: 400 });
  const ext = TYPES[file.type];
  if (!ext) return NextResponse.json({ error: 'Use a PNG, JPG or WebP image.' }, { status: 400 });
  if (file.size > 5 * 1024 * 1024) return NextResponse.json({ error: 'Logos must be under 5 MB.' }, { status: 400 });
  const db = createSupabaseAdminClient();
  const path = `promo-partners/submitted/${partnerId}/${Date.now()}.${ext}`;
  const { error } = await db.storage.from('logos').upload(path, Buffer.from(await file.arrayBuffer()), { contentType: file.type, upsert: false });
  if (error) return NextResponse.json({ error: `Upload failed: ${error.message}` }, { status: 500 });
  return NextResponse.json({ url: db.storage.from('logos').getPublicUrl(path).data.publicUrl });
}
