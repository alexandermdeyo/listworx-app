import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { requireAdminRequest } from '@/lib/server/require-admin';

const DOCUMENT_TYPES = ['LICENSE', 'INSURANCE', 'CERTIFICATION', 'OTHER', 'AWARD'];
const MAX_UPLOAD_SIZE = 10 * 1024 * 1024;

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

function extractStoragePathFromDocumentUrl(documentUrl: string): string | null {
  if (!documentUrl) return null;

  try {
    const url = new URL(documentUrl);

    const possibleMarkers = [
      '/storage/v1/object/sign/contractor-documents/',
      '/storage/v1/object/public/contractor-documents/',
      '/storage/v1/object/authenticated/contractor-documents/',
      '/object/sign/contractor-documents/',
      '/object/public/contractor-documents/',
      '/object/authenticated/contractor-documents/',
      '/contractor-documents/',
    ];

    for (const marker of possibleMarkers) {
      const idx = url.pathname.indexOf(marker);
      if (idx !== -1) {
        const extracted = url.pathname.slice(idx + marker.length);
        if (extracted) {
          return decodeURIComponent(extracted);
        }
      }
    }

    return null;
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  try {
    const adminId = await requireAdminRequest(request);
    if (!adminId) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

    const { searchParams } = new URL(request.url);
    const contractorId = searchParams.get('contractorId');

    if (!contractorId) {
      return NextResponse.json({ error: 'contractorId required' }, { status: 400 });
    }

    const supabaseAdmin = createSupabaseAdminClient();

    const { data: documents, error } = await supabaseAdmin
      .from('contractor_documents')
      .select('*')
      .eq('contractor_id', contractorId)
      .order('document_type');

    if (error) throw error;

    // License/insurance files uploaded on the application form are stored on
    // the contractor profile, not in contractor_documents. Include them so the
    // admin sees every file the contractor has sent.
    const { data: profile } = await supabaseAdmin
      .from('contractor_profiles')
      .select('license_document_url, insurance_document_url, license_expiration_date, insurance_expiration_date, license_status, insurance_status, created_at')
      .eq('id', contractorId)
      .maybeSingle();

    const applicationDocuments: any[] = [];
    if (profile?.license_document_url) {
      applicationDocuments.push({
        id: `application-license-${contractorId}`,
        contractor_id: contractorId,
        document_type: 'LICENSE',
        document_url: profile.license_document_url,
        expiration_date: profile.license_expiration_date ?? null,
        status: null,
        notes: null,
        created_at: profile.created_at ?? null,
        updated_at: null,
        file_name: 'License (uploaded with application)',
        source: 'application',
      });
    }
    if (profile?.insurance_document_url) {
      applicationDocuments.push({
        id: `application-insurance-${contractorId}`,
        contractor_id: contractorId,
        document_type: 'INSURANCE',
        document_url: profile.insurance_document_url,
        expiration_date: profile.insurance_expiration_date ?? null,
        status: null,
        notes: null,
        created_at: profile.created_at ?? null,
        updated_at: null,
        file_name: 'Insurance (uploaded with application)',
        source: 'application',
      });
    }

    return NextResponse.json({
      documents: [...applicationDocuments, ...(documents ?? [])],
      licenseStatus: profile?.license_status ?? null,
      insuranceStatus: profile?.insurance_status ?? null,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const adminId = await requireAdminRequest(request);
  if (!adminId) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  const supabaseAdmin = createSupabaseAdminClient();
  const contentType = request.headers.get('content-type') || '';

  // Multipart requests are file uploads: a brand-new document, or replacing
  // an existing one's file.
  if (contentType.includes('multipart/form-data')) {
    try {
      const form = await request.formData();
      const action = form.get('action') as string;
      const contractorId = form.get('contractorId') as string;
      const file = form.get('file') as File | null;

      if (!contractorId || !file) {
        return NextResponse.json({ error: 'contractorId and file are required' }, { status: 400 });
      }
      if (file.size > MAX_UPLOAD_SIZE) {
        return NextResponse.json({ error: 'File must be under 10MB' }, { status: 400 });
      }

      const { data: profile } = await supabaseAdmin
        .from('contractor_profiles')
        .select('user_id')
        .eq('id', contractorId)
        .maybeSingle();
      if (!profile?.user_id) return NextResponse.json({ error: 'Contractor not found' }, { status: 404 });

      const ext = file.name.split('.').pop() || 'bin';
      const arrayBuffer = await file.arrayBuffer();

      if (action === 'replace') {
        const documentId = form.get('documentId') as string;
        if (!documentId) return NextResponse.json({ error: 'documentId required' }, { status: 400 });

        const { data: existing } = await supabaseAdmin
          .from('contractor_documents')
          .select('*')
          .eq('id', documentId)
          .maybeSingle();
        if (!existing) return NextResponse.json({ error: 'Document not found' }, { status: 404 });

        const storagePath = `${profile.user_id}/profile-documents/${Date.now()}-${(existing.document_type || 'other').toLowerCase()}.${ext}`;
        const { error: uploadErr } = await supabaseAdmin.storage.from('contractor-documents').upload(storagePath, arrayBuffer, { contentType: file.type });
        if (uploadErr) throw uploadErr;

        const { data: signedUrlData } = await supabaseAdmin.storage.from('contractor-documents').createSignedUrl(storagePath, 60 * 60 * 24 * 365);

        if (existing.storage_path) {
          await supabaseAdmin.storage.from('contractor-documents').remove([existing.storage_path]);
        }

        const { error: updateErr } = await supabaseAdmin
          .from('contractor_documents')
          .update({
            document_url: signedUrlData?.signedUrl || '',
            storage_path: storagePath,
            file_name: file.name,
            status: 'PENDING',
            updated_at: new Date().toISOString(),
          })
          .eq('id', documentId);
        if (updateErr) throw updateErr;

        await logAudit(supabaseAdmin, adminId, contractorId, 'contractor_document_replace', { documentId, fileName: file.name });
        return NextResponse.json({ success: true });
      }

      // Default: brand-new document, uploaded by admin on the contractor's behalf.
      const documentType = (form.get('documentType') as string) || 'OTHER';
      if (!DOCUMENT_TYPES.includes(documentType)) {
        return NextResponse.json({ error: 'Invalid documentType' }, { status: 400 });
      }
      const label = (form.get('label') as string) || '';
      const expirationDate = (form.get('expirationDate') as string) || null;
      const status = (form.get('status') as string) || 'PENDING';
      const notes = (form.get('notes') as string) || null;
      const isPublic = form.get('isPublic') === 'true';

      const storagePath = `${profile.user_id}/profile-documents/${Date.now()}-${documentType.toLowerCase()}.${ext}`;
      const { error: uploadErr } = await supabaseAdmin.storage.from('contractor-documents').upload(storagePath, arrayBuffer, { contentType: file.type });
      if (uploadErr) throw uploadErr;

      const { data: signedUrlData, error: signErr } = await supabaseAdmin.storage.from('contractor-documents').createSignedUrl(storagePath, 60 * 60 * 24 * 365);
      if (signErr || !signedUrlData?.signedUrl) throw new Error('Could not generate document link after upload');

      const { data: inserted, error: insertErr } = await supabaseAdmin
        .from('contractor_documents')
        .insert({
          contractor_id: contractorId,
          document_type: documentType,
          document_url: signedUrlData.signedUrl,
          storage_path: storagePath,
          file_name: file.name,
          label: label || null,
          is_public: isPublic,
          expiration_date: expirationDate,
          status,
          notes,
        })
        .select()
        .single();
      if (insertErr) throw insertErr;

      await logAudit(supabaseAdmin, adminId, contractorId, 'contractor_document_upload', { documentId: inserted.id, documentType, fileName: file.name });
      return NextResponse.json({ document: inserted });
    } catch (err: any) {
      console.error('Admin contractor-documents upload error:', err);
      return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
    }
  }

  try {
    const body = await request.json();
    const { action, documentUrl, documentId, reviewStatus, reviewNotes, contractorId } = body;

    if (action === 'signed-url') {
      if (!documentUrl) {
        return NextResponse.json({ error: 'documentUrl required' }, { status: 400 });
      }

      if (
        typeof documentUrl === 'string' &&
        documentUrl.includes('/contractor-documents/') &&
        (documentUrl.startsWith('http://') || documentUrl.startsWith('https://'))
      ) {
        const storagePath = extractStoragePathFromDocumentUrl(documentUrl);

        if (storagePath) {
          const { data, error } = await supabaseAdmin.storage.from('contractor-documents').createSignedUrl(storagePath, 600);

          if (!error && data?.signedUrl) {
            return NextResponse.json({ signedUrl: data.signedUrl });
          }
        }

        return NextResponse.json({ signedUrl: documentUrl });
      }

      return NextResponse.json({ error: 'Could not determine document URL' }, { status: 400 });
    }

    if (action === 'update-review') {
      if (!documentId || !reviewStatus) {
        return NextResponse.json({ error: 'documentId and reviewStatus required' }, { status: 400 });
      }

      const { error } = await supabaseAdmin
        .from('contractor_documents')
        .update({
          status: reviewStatus,
          notes: reviewNotes ?? null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', documentId);

      if (error) throw error;

      if (contractorId) {
        await logAudit(supabaseAdmin, adminId, contractorId, 'contractor_document_review', { documentId, reviewStatus });
      }

      return NextResponse.json({ success: true });
    }

    if (action === 'delete') {
      if (!documentId || !contractorId) {
        return NextResponse.json({ error: 'documentId and contractorId required' }, { status: 400 });
      }

      const { data: existing } = await supabaseAdmin.from('contractor_documents').select('storage_path').eq('id', documentId).maybeSingle();
      if (existing?.storage_path) {
        await supabaseAdmin.storage.from('contractor-documents').remove([existing.storage_path]);
      }

      const { error } = await supabaseAdmin.from('contractor_documents').delete().eq('id', documentId);
      if (error) throw error;

      await logAudit(supabaseAdmin, adminId, contractorId, 'contractor_document_delete', { documentId });

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}
