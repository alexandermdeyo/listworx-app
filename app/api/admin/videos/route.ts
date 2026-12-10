import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { requireAdminRequest } from '@/lib/server/require-admin';
import { MAX_VIDEO_BYTES, cleanPosts, isVideoStatus, videoPath } from '@/lib/video-tracker';

export const dynamic = 'force-dynamic';

const BUCKET = 'content-videos';
const TEXT_FIELDS = ['title', 'audience', 'hook', 'point', 'close_line', 'caption', 'promotion_notes', 'notes'] as const;

/** GET -> every prompt in order. */
export async function GET(request: NextRequest) {
  if (!(await requireAdminRequest(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { data, error } = await createSupabaseAdminClient().from('video_prompts').select('*').order('position').order('created_at');
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ prompts: data || [] });
}

/**
 * POST actions (admin only):
 *  { action: 'create', title, ... }                 -> new prompt at the end
 *  { action: 'update', id, ...fields, status?, posts? }
 *  { action: 'delete', id }
 *  { action: 'upload_url', id, name, size }         -> signed URL the browser uploads the video to directly
 *  { action: 'attach', id, path, name, size }       -> saves the uploaded video on the prompt (replaces any earlier one)
 *  { action: 'download_url', id }                   -> short-lived link to download the video
 */
export async function POST(request: NextRequest) {
  if (!(await requireAdminRequest(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const db = createSupabaseAdminClient();
  const b = await request.json().catch(() => ({}));
  const now = new Date().toISOString();

  const fields = () => {
    const out: Record<string, unknown> = {};
    for (const k of TEXT_FIELDS) if (k in b) out[k] = String(b[k] ?? '').slice(0, 5000).trim() || null;
    return out;
  };

  if (b.action === 'create') {
    const f = fields();
    if (!f.title) return NextResponse.json({ error: 'Give the video a title.' }, { status: 400 });
    const { data: last } = await db.from('video_prompts').select('position').order('position', { ascending: false }).limit(1).maybeSingle();
    const { data, error } = await db.from('video_prompts').insert({ ...f, position: (last?.position || 0) + 1, week: Number(b.week) || null }).select('*').single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ prompt: data });
  }

  const { data: row } = await db.from('video_prompts').select('id, status, filmed_at, video_path').eq('id', String(b.id || '')).maybeSingle();
  if (!row) return NextResponse.json({ error: 'Not found.' }, { status: 404 });

  if (b.action === 'update') {
    const patch: Record<string, unknown> = { ...fields(), updated_at: now };
    if ('title' in patch && !patch.title) return NextResponse.json({ error: 'The title cannot be empty.' }, { status: 400 });
    if ('status' in b) {
      if (!isVideoStatus(b.status)) return NextResponse.json({ error: 'Unknown status.' }, { status: 400 });
      patch.status = b.status;
      if (b.status !== 'to_film' && !row.filmed_at) patch.filmed_at = now;
      if (b.status === 'to_film') patch.filmed_at = null;
    }
    if ('posts' in b) {
      const posts = cleanPosts(b.posts);
      patch.posts = posts;
      if (posts.length && (patch.status || row.status) !== 'skipped') patch.status = 'posted';
    }
    if ('week' in b) patch.week = Number(b.week) || null;
    const { data, error } = await db.from('video_prompts').update(patch).eq('id', row.id).select('*').single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ prompt: data });
  }

  if (b.action === 'delete') {
    if (row.video_path) await db.storage.from(BUCKET).remove([row.video_path]);
    await db.from('video_prompts').delete().eq('id', row.id);
    return NextResponse.json({ ok: true });
  }

  if (b.action === 'upload_url') {
    const size = Number(b.size) || 0;
    if (size > MAX_VIDEO_BYTES) return NextResponse.json({ error: 'That video is over 500 MB. Export it smaller (1080p is plenty) and try again.' }, { status: 400 });
    if (!/\.(mp4|mov|m4v|webm)$/i.test(String(b.name || ''))) return NextResponse.json({ error: 'Upload an MP4, MOV, M4V or WebM video.' }, { status: 400 });
    const path = videoPath(row.id, String(b.name));
    const { data, error } = await db.storage.from(BUCKET).createSignedUploadUrl(path);
    if (error || !data) return NextResponse.json({ error: error?.message || 'Could not start the upload.' }, { status: 500 });
    return NextResponse.json({ path, token: data.token, signedUrl: data.signedUrl });
  }

  if (b.action === 'attach') {
    const path = String(b.path || '');
    if (!path.startsWith(`${row.id}/`)) return NextResponse.json({ error: 'That upload does not belong to this video.' }, { status: 400 });
    if (row.video_path && row.video_path !== path) await db.storage.from(BUCKET).remove([row.video_path]);
    const patch: Record<string, unknown> = { video_path: path, video_name: String(b.name || '').slice(0, 200) || null, video_bytes: Number(b.size) || null, updated_at: now };
    if (row.status === 'to_film') { patch.status = 'filmed'; patch.filmed_at = now; }
    const { data, error } = await db.from('video_prompts').update(patch).eq('id', row.id).select('*').single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ prompt: data });
  }

  if (b.action === 'download_url') {
    if (!row.video_path) return NextResponse.json({ error: 'No video uploaded yet.' }, { status: 400 });
    const { data, error } = await db.storage.from(BUCKET).createSignedUrl(row.video_path, 60 * 60, { download: true });
    if (error || !data) return NextResponse.json({ error: error?.message || 'Could not make a download link.' }, { status: 500 });
    return NextResponse.json({ url: data.signedUrl });
  }

  return NextResponse.json({ error: 'Unknown action.' }, { status: 400 });
}
