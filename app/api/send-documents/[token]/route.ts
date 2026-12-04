import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { sendEmail } from '@/lib/send-email';
import { BASE_URL } from '@/lib/server/notify';
import { sharedDocumentsEmail } from '@/lib/server/proof-of-insurance-email';
import { defaultSelection, shareLabel, validSelection, SHARE_MAX_TOTAL_BYTES } from '@/lib/document-share';
import { downloadDocument, getShareRequest, loadShareableDocuments, shareStatus } from '@/lib/server/document-share';

export const dynamic = 'force-dynamic';

const NOT_FOUND = NextResponse.json({ error: 'This link isn’t valid. Check that you used the whole link from the email.' }, { status: 404 });

/** GET: what the contractor's private picker page shows. */
export async function GET(_request: NextRequest, { params }: { params: { token: string } }) {
  const db = createSupabaseAdminClient();
  const row = await getShareRequest(db, params.token);
  if (!row) return NOT_FOUND;
  const { data: profile } = await db.from('contractor_profiles').select('company_name, email').eq('id', row.contractor_id).maybeSingle();
  const status = shareStatus(row);
  const docs = status === 'ready' ? await loadShareableDocuments(db, row.contractor_id) : [];
  return NextResponse.json({
    status,
    businessName: profile?.company_name || '',
    contractorEmail: profile?.email || '',
    requester: { name: row.requester_name, email: row.requester_email, phone: row.requester_phone, message: row.message },
    documents: docs.map((d) => ({
      id: d.id,
      label: shareLabel(d),
      expirationDate: d.expiration_date || null,
      underReview: String(d.status || '').toUpperCase() === 'PENDING',
    })),
    preselected: defaultSelection(docs),
  });
}

/** POST { documentIds }: email the picked documents to the requester. Works once. */
export async function POST(request: NextRequest, { params }: { params: { token: string } }) {
  const db = createSupabaseAdminClient();
  const row = await getShareRequest(db, params.token);
  if (!row) return NOT_FOUND;
  const status = shareStatus(row);
  if (status === 'sent') return NextResponse.json({ error: 'These documents were already sent.' }, { status: 409 });
  if (status === 'expired') return NextResponse.json({ error: 'This link has expired.' }, { status: 410 });

  const body = await request.json().catch(() => ({}));
  const docs = await loadShareableDocuments(db, row.contractor_id);
  const ids = validSelection(body?.documentIds, docs);
  if (!ids.length) return NextResponse.json({ error: 'Pick at least one document to send.' }, { status: 400 });
  const picked = docs.filter((d) => ids.includes(d.id));

  // Claim the link first so a double tap can't send twice.
  const { data: claimed } = await db
    .from('document_share_requests')
    .update({ sent_at: new Date().toISOString(), sent_document_ids: ids })
    .eq('id', row.id)
    .is('sent_at', null)
    .select('id')
    .maybeSingle();
  if (!claimed) return NextResponse.json({ error: 'These documents were already sent.' }, { status: 409 });
  const release = () => db.from('document_share_requests').update({ sent_at: null, sent_document_ids: [] }).eq('id', row.id);

  const attachments: Array<{ filename: string; content: string }> = [];
  let total = 0;
  for (const doc of picked) {
    const file = await downloadDocument(db, doc);
    if (!file) {
      await release();
      return NextResponse.json({ error: `We couldn’t open “${shareLabel(doc)}”. Uncheck it or re-upload it in your dashboard, then try again.` }, { status: 422 });
    }
    total += file.buffer.length;
    const base = shareLabel(doc).replace(/[^A-Za-z0-9 _.-]+/g, '').trim() || 'Document';
    attachments.push({ filename: `${base}${file.extension}`, content: file.buffer.toString('base64') });
  }
  if (total > SHARE_MAX_TOTAL_BYTES) {
    await release();
    return NextResponse.json({ error: 'Those files are too large to email together. Try sending fewer documents.' }, { status: 413 });
  }

  const { data: profile } = await db.from('contractor_profiles').select('id, company_name, email, profile_slug').eq('id', row.contractor_id).maybeSingle();
  const email = sharedDocumentsEmail({
    companyName: profile?.company_name,
    requesterName: row.requester_name,
    documentLabels: picked.map(shareLabel),
    profileUrl: `${BASE_URL.replace(/\/$/, '')}/contractors/${profile?.profile_slug || row.contractor_id}`,
  });

  try {
    await sendEmail({
      to: row.requester_email,
      subject: email.subject,
      html: email.html,
      text: email.text,
      replyTo: profile?.email || undefined,
      attachments,
    });
  } catch (error) {
    console.error('[send-documents] send failed', error);
    await release();
    return NextResponse.json({ error: 'We couldn’t send the email. Please try again in a few minutes.' }, { status: 502 });
  }

  return NextResponse.json({ ok: true, sentTo: row.requester_name, documents: picked.map(shareLabel) });
}
