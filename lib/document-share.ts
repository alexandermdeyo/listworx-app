// Which on-file documents a contractor can send from a proof-of-insurance request.
// Kept import-free so tests can load it directly.

export type ShareableDoc = {
  id: string;
  document_type?: string | null;
  status?: string | null;
  expiration_date?: string | null;
  label?: string | null;
  file_name?: string | null;
  storage_path?: string | null;
  document_url?: string | null;
};

export const SHARE_MAX_DOCUMENTS = 10;
export const SHARE_MAX_TOTAL_BYTES = 30 * 1024 * 1024; // under Resend's 40 MB email limit

function dateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Friendly name for the picker and the email. */
export function shareLabel(doc: ShareableDoc) {
  const type = String(doc.document_type || '').toUpperCase();
  if (type === 'INSURANCE') return 'Certificate of insurance';
  if (type === 'LICENSE') return 'License';
  const custom = String(doc.label || '').trim();
  if (custom) return custom;
  if (type === 'CERTIFICATION') return 'Certification';
  if (type === 'AWARD') return 'Award';
  return String(doc.file_name || 'Document').trim() || 'Document';
}

/** Documents that can be sent: has a file, not rejected or expired. Insurance first. */
export function shareableDocuments(docs: ShareableDoc[], today: Date = new Date()) {
  const key = dateKey(today);
  const order = (d: ShareableDoc) => ({ INSURANCE: 0, LICENSE: 1 } as Record<string, number>)[String(d.document_type || '').toUpperCase()] ?? 2;
  return docs
    .filter((d) => {
      const status = String(d.status || '').toUpperCase();
      if (status === 'REJECTED' || status === 'EXPIRED') return false;
      if (d.expiration_date && String(d.expiration_date).slice(0, 10) < key) return false;
      return Boolean(String(d.storage_path || '').trim() || String(d.document_url || '').trim());
    })
    .sort((a, b) => order(a) - order(b));
}

/** The documents to tick by default: the certificate of insurance. */
export function defaultSelection(docs: ShareableDoc[]) {
  return docs.filter((d) => String(d.document_type || '').toUpperCase() === 'INSURANCE').map((d) => d.id);
}

/** Keeps only ids that belong to the shareable list, without duplicates. */
export function validSelection(requested: unknown, shareable: ShareableDoc[]) {
  const allowed = new Set(shareable.map((d) => d.id));
  const ids = Array.isArray(requested) ? requested.map(String) : [];
  return Array.from(new Set(ids.filter((id) => allowed.has(id)))).slice(0, SHARE_MAX_DOCUMENTS);
}
