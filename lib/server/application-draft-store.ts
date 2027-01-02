import type { SupabaseClient } from '@supabase/supabase-js';
import { cleanDraft, type ApplicationDraft } from '@/lib/application-draft';

// Drafts live as one private file per contractor, in the same private bucket as
// their license and insurance files. No database table is needed.
const BUCKET = 'contractor-documents';
const draftPath = (userId: string) => `${userId}/application-draft/draft.json`;

export async function readDraft(db: SupabaseClient<any>, userId: string): Promise<ApplicationDraft | null> {
  const { data, error } = await db.storage.from(BUCKET).download(draftPath(userId));
  if (error || !data) return null;
  try {
    return cleanDraft(JSON.parse(await data.text()));
  } catch {
    return null;
  }
}

export async function writeDraft(db: SupabaseClient<any>, userId: string, draft: ApplicationDraft) {
  const { error } = await db.storage
    .from(BUCKET)
    .upload(draftPath(userId), Buffer.from(JSON.stringify(draft)), { upsert: true, contentType: 'application/json', cacheControl: '0' });
  if (error) throw error;
}

export async function deleteDraft(db: SupabaseClient<any>, userId: string) {
  const { error } = await db.storage.from(BUCKET).remove([draftPath(userId)]);
  if (error) throw error;
}
