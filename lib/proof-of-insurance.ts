// "Request proof of insurance" from a public contractor profile.
// ListWorx emails the contractor at the address on file; the contractor's email is
// never shown to the requester. The contractor's reply goes straight to the requester.
// Kept import-free so tests can load it directly.

export const POI_LIMITS = {
  nameMax: 100,
  emailMax: 200,
  phoneMax: 40,
  messageMax: 1000,
  perIpPerHour: 5,
  perContractorPerDay: 20,
} as const;

const EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

export type ProofOfInsuranceInput = {
  contractorId: string;
  name: string;
  email: string;
  phone: string;
  message: string;
};

function clean(value: unknown, max: number) {
  return String(value ?? '').replace(/[\r\n]+/g, ' ').trim().slice(0, max);
}

/** Returns the cleaned request, or an error message for the requester. */
export function parseProofOfInsuranceRequest(body: any): { ok: true; value: ProofOfInsuranceInput } | { ok: false; error: string } {
  const contractorId = String(body?.contractorId ?? '').trim();
  const name = clean(body?.name, POI_LIMITS.nameMax);
  const email = clean(body?.email, POI_LIMITS.emailMax).toLowerCase();
  const phone = clean(body?.phone, POI_LIMITS.phoneMax);
  // Keep the requester's line breaks in the message, but cap its length.
  const message = String(body?.message ?? '').trim().slice(0, POI_LIMITS.messageMax);

  if (!contractorId) return { ok: false, error: 'Missing contractor.' };
  if (!name) return { ok: false, error: 'Please enter your name.' };
  if (!EMAIL_RE.test(email)) return { ok: false, error: 'Please enter a valid email address so the contractor can reply.' };
  // Links are the usual spam payload; a real request never needs one.
  if (/https?:\/\/|www\./i.test(message)) return { ok: false, error: 'Please remove links from your message.' };
  return { ok: true, value: { contractorId, name, email, phone, message } };
}

/** A contractor can be asked only while their insurance is approved and not expired,
 *  the same rule that shows the button on the profile. */
export function hasVerifiedInsurance(
  documents: Array<{ document_type?: string | null; status?: string | null; expiration_date?: string | null }>,
  today: Date = new Date()
) {
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  return documents.some((d) =>
    String(d.document_type || '').toLowerCase().includes('insurance') &&
    String(d.status || '').toLowerCase() === 'approved' &&
    (!d.expiration_date || String(d.expiration_date).slice(0, 10) >= todayKey)
  );
}

/** Best-effort, per-server-instance limiter. Stops a single visitor from hammering a
 *  contractor's inbox; it is not a durable cross-instance limit. */
export function createRateLimiter() {
  const hits = new Map<string, number[]>();
  return function allow(key: string, limit: number, windowMs: number, now = Date.now()) {
    const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (recent.length >= limit) {
      hits.set(key, recent);
      return false;
    }
    recent.push(now);
    hits.set(key, recent);
    return true;
  };
}
