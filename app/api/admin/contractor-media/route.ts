import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { requireAdminRequest } from '@/lib/server/require-admin';

type Kind = 'work_photo' | 'project_photo' | 'work_video' | 'profile_video';

const TABLE: Record<'work_photo' | 'project_photo' | 'work_video', string> = {
  work_photo: 'contractor_work_photos',
  project_photo: 'contractor_project_photos',
  work_video: 'contractor_work_videos',
};

const BUCKET: Record<'work_photo' | 'project_photo' | 'work_video' | 'profile_video', string> = {
  work_photo: 'contractor-work-photos',
  project_photo: 'contractor-project-photos',
  work_video: 'contractor-work-videos',
  profile_video: 'contractor-work-videos',
};

const IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const VIDEO_TYPES = ['video/mp4', 'video/quicktime', 'video/webm'];
const MAX_PHOTO_SIZE = 10 * 1024 * 1024;
const MAX_VIDEO_SIZE = 200 * 1024 * 1024;

async function logAudit(
  supabaseAdmin: ReturnType<typeof createSupabaseAdminClient>,
  adminId: string,
  contractorId: string,
  action: string,
  changes: Record<string, any>
) {
  await supabaseAdmin.from('audit_logs').insert({
    user_id: adminId,
    action,
    table_name: 'contractor_profiles',
    record_id: contractorId,
    changes: { admin_id: adminId, ...changes },
    created_at: new Date().toISOString(),
  });
}

async function getUserId(supabaseAdmin: ReturnType<typeof createSupabaseAdminClient>, contractorId: string) {
  const { data } = await supabaseAdmin.from('contractor_profiles').select('user_id').eq('id', contractorId).maybeSingle();
  return data?.user_id as string | undefined;
}

export async function POST(request: NextRequest) {
  const adminId = await requireAdminRequest(request);
  if (!adminId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const supabaseAdmin = createSupabaseAdminClient();

  try {
    const form = await request.formData();
    const kind = form.get('kind') as Kind;
    const contractorId = form.get('contractorId') as string;
    if (!kind || !contractorId) {
      return NextResponse.json({ error: 'kind and contractorId are required' }, { status: 400 });
    }

    const userId = await getUserId(supabaseAdmin, contractorId);
    if (!userId) return NextResponse.json({ error: 'Contractor not found' }, { status: 404 });

    const file = form.get('file') as File | null;
    const videoUrl = (form.get('videoUrl') as string | null) || null;
    const caption = (form.get('caption') as string | null) || '';
    const isPublic = form.get('isPublic') !== 'false';

    if (kind === 'work_video' && !file && videoUrl) {
      const platform = (form.get('platform') as string | null) || 'other';
      const { data, error } = await supabaseAdmin
        .from('contractor_work_videos')
        .insert({ contractor_id: contractorId, video_url: videoUrl, platform, caption })
        .select()
        .single();
      if (error) throw error;
      await logAudit(supabaseAdmin, adminId, contractorId, 'contractor_work_video_add', { videoId: data.id, videoUrl });
      return NextResponse.json({ item: data });
    }

    if (!file) return NextResponse.json({ error: 'file is required' }, { status: 400 });

    const isVideo = kind === 'work_video' || kind === 'profile_video';
    const allowedTypes = isVideo ? VIDEO_TYPES : IMAGE_TYPES;
    const maxSize = isVideo ? MAX_VIDEO_SIZE : MAX_PHOTO_SIZE;

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ error: `Unsupported file type: ${file.type}` }, { status: 400 });
    }
    if (file.size > maxSize) {
      return NextResponse.json({ error: `File exceeds the ${Math.round(maxSize / (1024 * 1024))}MB limit` }, { status: 400 });
    }

    const ext = file.name.split('.').pop() || (isVideo ? 'mp4' : 'jpg');
    const bucket = BUCKET[kind];
    let storagePath: string;

    if (kind === 'project_photo') {
      const pairId = (form.get('pairId') as string | null) || crypto.randomUUID();
      const stage = form.get('stage') as string;
      if (stage !== 'before' && stage !== 'after') {
        return NextResponse.json({ error: 'stage must be "before" or "after"' }, { status: 400 });
      }
      storagePath = `${userId}/project-photos/${pairId}-${stage}-${Date.now()}.${ext}`;

      const arrayBuffer = await file.arrayBuffer();
      const { error: uploadErr } = await supabaseAdmin.storage.from(bucket).upload(storagePath, arrayBuffer, { contentType: file.type });
      if (uploadErr) throw uploadErr;
      const { data: urlData } = supabaseAdmin.storage.from(bucket).getPublicUrl(storagePath);

      const { data, error } = await supabaseAdmin
        .from('contractor_project_photos')
        .insert({
          contractor_id: contractorId,
          pair_id: pairId,
          project_label: (form.get('projectLabel') as string | null) || '',
          stage,
          storage_path: storagePath,
          public_url: urlData.publicUrl,
          caption,
          is_public: isPublic,
        })
        .select()
        .single();
      if (error) throw error;

      await logAudit(supabaseAdmin, adminId, contractorId, 'contractor_project_photo_add', { photoId: data.id, pairId, stage });
      return NextResponse.json({ item: data });
    }

    if (kind === 'work_photo') {
      storagePath = `${userId}/work-photos/${Date.now()}-${file.name}`;
      const arrayBuffer = await file.arrayBuffer();
      const { error: uploadErr } = await supabaseAdmin.storage.from(bucket).upload(storagePath, arrayBuffer, { contentType: file.type });
      if (uploadErr) throw uploadErr;
      const { data: urlData } = supabaseAdmin.storage.from(bucket).getPublicUrl(storagePath);

      const { data, error } = await supabaseAdmin
        .from('contractor_work_photos')
        .insert({ contractor_id: contractorId, storage_path: storagePath, public_url: urlData.publicUrl, caption })
        .select()
        .single();
      if (error) throw error;

      await logAudit(supabaseAdmin, adminId, contractorId, 'contractor_work_photo_add', { photoId: data.id });
      return NextResponse.json({ item: data });
    }

    if (kind === 'work_video') {
      storagePath = `${userId}/work-videos/${Date.now()}-${file.name}`;
      const arrayBuffer = await file.arrayBuffer();
      const { error: uploadErr } = await supabaseAdmin.storage.from(bucket).upload(storagePath, arrayBuffer, { contentType: file.type });
      if (uploadErr) throw uploadErr;
      const { data: urlData } = supabaseAdmin.storage.from(bucket).getPublicUrl(storagePath);

      const { data, error } = await supabaseAdmin
        .from('contractor_work_videos')
        .insert({ contractor_id: contractorId, video_url: urlData.publicUrl, storage_path: storagePath, platform: 'upload', caption })
        .select()
        .single();
      if (error) throw error;

      await logAudit(supabaseAdmin, adminId, contractorId, 'contractor_work_video_upload', { videoId: data.id });
      return NextResponse.json({ item: data });
    }

    if (kind === 'profile_video') {
      storagePath = `${userId}/profile-video/${Date.now()}-${file.name}`;
      const arrayBuffer = await file.arrayBuffer();
      const { error: uploadErr } = await supabaseAdmin.storage.from(bucket).upload(storagePath, arrayBuffer, { contentType: file.type, upsert: true });
      if (uploadErr) throw uploadErr;
      const { data: urlData } = supabaseAdmin.storage.from(bucket).getPublicUrl(storagePath);

      const { error } = await supabaseAdmin
        .from('contractor_profiles')
        .update({ profile_video_url: urlData.publicUrl, updated_at: new Date().toISOString() })
        .eq('id', contractorId);
      if (error) throw error;

      await logAudit(supabaseAdmin, adminId, contractorId, 'contractor_profile_video_upload', { url: urlData.publicUrl });
      return NextResponse.json({ url: urlData.publicUrl });
    }

    return NextResponse.json({ error: 'Unknown kind' }, { status: 400 });
  } catch (err: any) {
    console.error('Admin contractor-media POST error:', err);
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const adminId = await requireAdminRequest(request);
  if (!adminId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const supabaseAdmin = createSupabaseAdminClient();

  try {
    const { id, kind, contractorId, ...rest } = await request.json();
    if (!id || !kind || !contractorId || !(kind in TABLE)) {
      return NextResponse.json({ error: 'id, kind and contractorId are required' }, { status: 400 });
    }

    const allowedByKind: Record<string, string[]> = {
      work_photo: ['caption', 'display_order'],
      project_photo: ['caption', 'display_order', 'project_label', 'stage', 'is_public'],
      work_video: ['caption', 'display_order', 'video_url', 'platform'],
    };

    const updatePayload: Record<string, any> = {};
    for (const field of allowedByKind[kind] || []) {
      if (field in rest) updatePayload[field] = rest[field];
    }

    const { error } = await supabaseAdmin
      .from(TABLE[kind as keyof typeof TABLE])
      .update(updatePayload)
      .eq('id', id)
      .eq('contractor_id', contractorId);
    if (error) throw error;

    await logAudit(supabaseAdmin, adminId, contractorId, `contractor_${kind}_edit`, { id, fields: Object.keys(updatePayload) });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('Admin contractor-media PATCH error:', err);
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const adminId = await requireAdminRequest(request);
  if (!adminId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const supabaseAdmin = createSupabaseAdminClient();

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const kind = searchParams.get('kind') as keyof typeof TABLE | null;
    const contractorId = searchParams.get('contractorId');
    if (!id || !kind || !contractorId || !(kind in TABLE)) {
      return NextResponse.json({ error: 'id, kind and contractorId are required' }, { status: 400 });
    }

    const table = TABLE[kind];
    const { data: row } = await supabaseAdmin.from(table).select('storage_path').eq('id', id).eq('contractor_id', contractorId).maybeSingle();

    if (row?.storage_path) {
      const bucket = kind === 'work_photo' ? 'contractor-work-photos' : kind === 'project_photo' ? 'contractor-project-photos' : 'contractor-work-videos';
      await supabaseAdmin.storage.from(bucket).remove([row.storage_path]);
    }

    const { error } = await supabaseAdmin.from(table).delete().eq('id', id).eq('contractor_id', contractorId);
    if (error) throw error;

    await logAudit(supabaseAdmin, adminId, contractorId, `contractor_${kind}_delete`, { id });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('Admin contractor-media DELETE error:', err);
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}
