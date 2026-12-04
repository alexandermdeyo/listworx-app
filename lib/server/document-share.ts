import { createHash, randomBytes } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { ProofOfInsuranceInput } from '@/lib/proof-of-insurance';
import { shareableDocuments, type ShareableDoc } from '@/lib/document-share';

const BUCKET = 'contractor-documents';

export function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

/** Stores the request and returns the private link token (only its hash is saved). */
export async function createShareRequest(db: SupabaseClient<any>, req: ProofOfInsuranceInput) {
  const token = randomBytes(32).toString('base64url');
  const { error } = await db.from('document_share_requests').insert({
    token_hash: hashToken(token),
    contractor_id: req.contractorId,
    requester_name: req.name,
    requester_email: req.email,
    requester_phone: req.phone,
    message: req.message,
  });
  if (error) throw new Error(error.message);
  return token;
}

/** Looks up a link. Returns null for an unknown token. */
export async function getShareRequest(db: SupabaseClient<any>, token: string) {
  if (!token || token.length < 20 || token.length > 100) return null;
  const { data } = await db.from('document_share_requests').select('*').eq('token_hash', hashToken(token)).maybeSingle();
  return data as null | {
    id: string; contractor_id: string; requester_name: string; requester_email: string; requester_phone: string;
    message: string; expires_at: string; sent_at: string | null; sent_document_ids: string[];
  };
}

export function shareStatus(row: { expires_at: string; sent_at: string | null }, now = new Date()) {
  if (row.sent_at) return 'sent' as const;
  if (new Date(row.expires_at) < now) return 'expired' as const;
  return 'ready' as const;
}

export async function loadShareableDocuments(db: SupabaseClient<any>, contractorId: string) {
  const { data } = await db
    .from('contractor_documents')
    .select('id, document_type, status, expiration_date, label, file_name, storage_path, document_url')
    .eq('contractor_id', contractorId);
  return shareableDocuments((data || []) as ShareableDoc[]);
}

function storagePathFromUrl(documentUrl: string) {
  try {
    const path = new URL(documentUrl).pathname;
    const marker = `/${BUCKET}/`;
    const idx = path.indexOf(marker);
    return idx === -1 ? null : decodeURIComponent(path.slice(idx + marker.length)) || null;
  } catch {
    return null;
  }
}

function extensionOf(path: string) {
  const m = /\.([a-z0-9]{1,5})$/i.exec(path);
  return m ? `.${m[1].toLowerCase()}` : '';
}

/** Downloads a document from private storage for attaching to an email. */
export async function downloadDocument(db: SupabaseClient<any>, doc: ShareableDoc) {
  const path = String(doc.storage_path || '').trim() || storagePathFromUrl(String(doc.document_url || ''));
  if (!path) return null;
  const { data, error } = await db.storage.from(BUCKET).download(path);
  if (error || !data) return null;
  const buffer = Buffer.from(await data.arrayBuffer());
  return { buffer, extension: extensionOf(String(doc.file_name || '')) || extensionOf(path) };
}
