'use client';

import { useState, useEffect, useRef } from 'react';
import { createClient } from '@/lib/supabase-browser';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { formatDateOnly, daysUntilDateOnly, isPastDateOnly } from '@/lib/date-only';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  FileText,
  Eye,
  Download,
  CalendarDays,
  Shield,
  Loader2,
  RefreshCw,
  CheckCircle2,
  Clock,
  XCircle,
  FileBadge,
  FileCheck,
  CircleAlert,
  Upload,
  RotateCw,
  Trash2,
} from 'lucide-react';

interface ContractorDocument {
  id: string;
  contractor_id: string;
  document_type: 'LICENSE' | 'INSURANCE' | 'CERTIFICATION' | 'AWARD' | 'OTHER';
  document_url: string;
  storage_path: string | null;
  expiration_date: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'EXPIRED' | null;
  notes: string | null;
  label: string | null;
  is_public: boolean | null;
  created_at: string | null;
  updated_at: string | null;
  file_name: string | null;
  source?: 'application';
}

interface AdminContractorDocumentsProps {
  contractorId: string;
  /** Renders on a dark page (the admin contractor Manage page) instead of the default light card. */
  dark?: boolean;
}

function statusBadge(status: ContractorDocument['status']) {
  switch (status) {
    case 'APPROVED':
      return (
        <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 gap-1">
          <CheckCircle2 className="h-3 w-3" />
          Approved
        </Badge>
      );
    case 'REJECTED':
      return (
        <Badge className="bg-red-100 text-red-800 border-red-200 gap-1">
          <XCircle className="h-3 w-3" />
          Rejected
        </Badge>
      );
    case 'EXPIRED':
      return (
        <Badge className="bg-red-100 text-red-800 border-red-200 gap-1">
          <CircleAlert className="h-3 w-3" />
          Expired
        </Badge>
      );
    default:
      return (
        <Badge className="bg-amber-100 text-amber-800 border-amber-200 gap-1">
          <Clock className="h-3 w-3" />
          Pending
        </Badge>
      );
  }
}

function isExpired(dateStr: string | null | undefined): boolean {
  return isPastDateOnly(dateStr);
}

function isExpiringSoon(dateStr: string | null | undefined): boolean {
  const days = daysUntilDateOnly(dateStr);
  return days !== null && days >= 0 && days <= 60;
}

function getDisplayFileName(doc: ContractorDocument): string {
  if (doc.file_name) return doc.file_name;

  if (!doc.document_url) return 'document';

  try {
    const url = new URL(doc.document_url);
    const pathname = url.pathname;
    const lastPart = pathname.split('/').pop();
    return lastPart || 'document';
  } catch {
    const parts = doc.document_url.split('/');
    return parts[parts.length - 1] || 'document';
  }
}

export default function AdminContractorDocuments({
  contractorId,
  dark = false,
}: AdminContractorDocumentsProps) {
  const supabase = createClient();
  const box = dark
    ? 'border-lw-dark-border bg-lw-dark-card text-white'
    : 'border-gray-200 bg-gray-50 text-gray-900';
  const labelColor = dark ? 'text-zinc-300' : 'text-gray-700';
  const hint = dark ? 'text-zinc-400' : 'text-gray-500';
  const heading = dark ? 'text-white' : 'text-gray-900';
  const icon = dark ? 'text-zinc-500' : 'text-gray-400';
  const noteBox = dark
    ? 'bg-lw-dark-surface text-zinc-300 border-lw-dark-border'
    : 'bg-gray-100 text-gray-700 border-gray-200';
  const dangerText = dark ? 'text-red-400' : 'text-red-600';
  const dangerButton = dark
    ? 'border-red-900 text-red-400 hover:bg-red-950/40'
    : 'border-red-200 text-red-600 hover:bg-red-50';

  const [documents, setDocuments] = useState<ContractorDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [editingReview, setEditingReview] = useState<string | null>(null);
  const [reviewStatus, setReviewStatus] = useState<string>('');
  const [reviewNotes, setReviewNotes] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [licenseStatus, setLicenseStatus] = useState<string | null>(null);
  const [insuranceStatus, setInsuranceStatus] = useState<string | null>(null);

  const [uploadDocType, setUploadDocType] = useState('LICENSE');
  const [uploadLabel, setUploadLabel] = useState('');
  const [uploadExpiration, setUploadExpiration] = useState('');
  const [uploadStatus, setUploadStatus] = useState('PENDING');
  const [uploadIsPublic, setUploadIsPublic] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [replacingId, setReplacingId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);

  useEffect(() => {
    fetchDocuments();
  }, [contractorId]);

  async function getAuthToken(): Promise<string | null> {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    return session?.access_token ?? null;
  }

  async function fetchDocuments() {
    setLoading(true);
    setError(null);

    try {
      const token = await getAuthToken();
      if (!token) throw new Error('Not authenticated');

      const res = await fetch(
        `/api/admin/contractor-documents?contractorId=${contractorId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to load documents');
      }

      const data = await res.json();
      setDocuments(data.documents ?? []);
      setLicenseStatus(data.licenseStatus ?? null);
      setInsuranceStatus(data.insuranceStatus ?? null);
    } catch (err: any) {
      setError(err.message || 'Failed to load documents');
    } finally {
      setLoading(false);
    }
  }

  async function handleSignedUrl(
    documentUrl: string,
    download: boolean,
    fileName: string
  ) {
    const key = documentUrl + (download ? '-dl' : '-view');
    setActionLoading(key);

    try {
      const token = await getAuthToken();
      if (!token) throw new Error('Not authenticated');

      const res = await fetch('/api/admin/contractor-documents', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'signed-url',
          documentUrl,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate URL');

      if (download) {
        const link = document.createElement('a');
        link.href = data.signedUrl;
        link.download = fileName;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to open document');
    } finally {
      setActionLoading(null);
    }
  }

  function startEditReview(doc: ContractorDocument) {
    setEditingReview(doc.id);
    setReviewStatus(doc.status || 'PENDING');
    setReviewNotes(doc.notes ?? '');
  }

  async function submitReview(documentId: string) {
    setActionLoading('review-' + documentId);

    try {
      const token = await getAuthToken();
      if (!token) throw new Error('Not authenticated');

      const res = await fetch('/api/admin/contractor-documents', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'update-review',
          documentId,
          reviewStatus,
          reviewNotes,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update review');

      setSuccessMessage('Review updated successfully.');
      setTimeout(() => setSuccessMessage(null), 3000);
      setEditingReview(null);
      await fetchDocuments();
    } catch (err: any) {
      setError(err.message || 'Failed to update review');
    } finally {
      setActionLoading(null);
    }
  }

  async function handleUpload(file: File) {
    if (!file) return;
    setUploading(true);
    setError(null);

    try {
      const token = await getAuthToken();
      if (!token) throw new Error('Not authenticated');

      const formData = new FormData();
      formData.append('contractorId', contractorId);
      formData.append('file', file);
      formData.append('documentType', uploadDocType);
      formData.append('label', uploadLabel);
      if (uploadExpiration) formData.append('expirationDate', uploadExpiration);
      formData.append('status', uploadStatus);
      formData.append('isPublic', String(uploadIsPublic));

      const res = await fetch('/api/admin/contractor-documents', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');

      setSuccessMessage('Document uploaded.');
      setTimeout(() => setSuccessMessage(null), 3000);
      setUploadLabel('');
      setUploadExpiration('');
      setUploadStatus('PENDING');
      setUploadIsPublic(false);
      await fetchDocuments();
    } catch (err: any) {
      setError(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  }

  async function handleReplace(documentId: string, file: File) {
    setReplacingId(documentId);
    setError(null);

    try {
      const token = await getAuthToken();
      if (!token) throw new Error('Not authenticated');

      const formData = new FormData();
      formData.append('action', 'replace');
      formData.append('contractorId', contractorId);
      formData.append('documentId', documentId);
      formData.append('file', file);

      const res = await fetch('/api/admin/contractor-documents', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Replace failed');

      setSuccessMessage('Document replaced.');
      setTimeout(() => setSuccessMessage(null), 3000);
      await fetchDocuments();
    } catch (err: any) {
      setError(err.message || 'Replace failed');
    } finally {
      setReplacingId(null);
    }
  }

  async function handleDelete(documentId: string) {
    setActionLoading('delete-' + documentId);
    setError(null);

    try {
      const token = await getAuthToken();
      if (!token) throw new Error('Not authenticated');

      const res = await fetch('/api/admin/contractor-documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: 'delete', documentId, contractorId }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed');

      setDeleteConfirmId(null);
      setSuccessMessage('Document deleted.');
      setTimeout(() => setSuccessMessage(null), 3000);
      await fetchDocuments();
    } catch (err: any) {
      setError(err.message || 'Delete failed');
    } finally {
      setActionLoading(null);
    }
  }

  const DOC_TYPE_LABELS: Record<
    string,
    { label: string; icon: React.ElementType }
  > = {
    LICENSE: { label: 'Proof of License', icon: FileBadge },
    INSURANCE: { label: 'Proof of Insurance', icon: FileCheck },
    CERTIFICATION: { label: 'Certification', icon: FileText },
    AWARD: { label: 'Award', icon: FileText },
    OTHER: { label: 'Other Document', icon: FileText },
  };

  if (loading) {
    return (
      <div className={`flex items-center gap-2 py-4 text-sm ${hint}`}>
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading documents...
      </div>
    );
  }

  return (
    <div className="mt-4">
      <div className="flex items-center justify-between mb-3">
        <h4 className={`font-semibold text-sm flex items-center gap-2 ${heading}`}>
          <Shield className="h-4 w-4" />
          Compliance Documents ({documents.length})
        </h4>
        <Button
          size="sm"
          variant="ghost"
          onClick={fetchDocuments}
          disabled={loading}
          className="h-7 w-7 p-0"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
        </Button>
      </div>

      <div className={`mb-3 text-xs space-y-0.5 ${heading}`}>
        <p>
          Has license:{' '}
          <span className={licenseStatus === 'later' ? `font-semibold ${dark ? 'text-amber-400' : 'text-amber-700'}` : 'font-semibold'}>
            {({ uploaded: 'Yes (uploaded)', later: 'Yes, will upload later', not_required: 'No, not required for their trade' } as Record<string, string>)[licenseStatus || ''] || 'Not answered'}
          </span>
        </p>
        <p>
          Has insurance:{' '}
          <span className={insuranceStatus === 'later' || insuranceStatus === 'none' ? `font-semibold ${dark ? 'text-amber-400' : 'text-amber-700'}` : 'font-semibold'}>
            {({ uploaded: 'Yes (uploaded)', later: 'Yes, will upload later', none: 'No insurance' } as Record<string, string>)[insuranceStatus || ''] || 'Not answered'}
          </span>
        </p>
      </div>

      {error && <p className={`text-xs mb-3 ${dangerText}`}>{error}</p>}

      {successMessage && (
        <p className={`text-xs mb-3 ${dark ? 'text-emerald-400' : 'text-emerald-600'}`}>{successMessage}</p>
      )}

      <div className={`mb-5 rounded-lg border p-3 space-y-3 ${box}`}>
        <p className={`text-xs font-semibold ${hint}`}>Upload a document on this contractor's behalf</p>
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <Label className={`text-xs ${labelColor}`}>Type</Label>
            <Select value={uploadDocType} onValueChange={setUploadDocType}>
              <SelectTrigger className="h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="LICENSE">License</SelectItem>
                <SelectItem value="INSURANCE">Insurance</SelectItem>
                <SelectItem value="CERTIFICATION">Certification</SelectItem>
                <SelectItem value="AWARD">Award</SelectItem>
                <SelectItem value="OTHER">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className={`text-xs ${labelColor}`}>Label</Label>
            <Input value={uploadLabel} onChange={(e) => setUploadLabel(e.target.value)} placeholder="e.g. General Liability Insurance" className="h-8 text-xs" />
          </div>
          <div>
            <Label className={`text-xs ${labelColor}`}>Expiration date</Label>
            <Input type="date" value={uploadExpiration} onChange={(e) => setUploadExpiration(e.target.value)} className="h-8 text-xs" />
          </div>
          <div>
            <Label className={`text-xs ${labelColor}`}>Status</Label>
            <Select value={uploadStatus} onValueChange={setUploadStatus}>
              <SelectTrigger className="h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="APPROVED">Approved</SelectItem>
                <SelectItem value="REJECTED">Rejected</SelectItem>
                <SelectItem value="EXPIRED">Expired</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Switch checked={uploadIsPublic} onCheckedChange={setUploadIsPublic} id="admin-doc-public" />
          <Label htmlFor="admin-doc-public" className={`text-xs cursor-pointer ${labelColor}`}>Public — shows on contractor's profile</Label>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept="application/pdf,image/jpeg,image/png"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleUpload(file);
            e.target.value = '';
          }}
        />
        <Button size="sm" onClick={() => fileInputRef.current?.click()} disabled={uploading} className="h-8 text-xs">
          {uploading ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Upload className="h-3.5 w-3.5 mr-1.5" />}
          Upload Document
        </Button>
        <p className={`text-xs ${hint}`}>PDF, JPG, or PNG — max 10MB. Stored under the contractor's own folder so it also appears in their dashboard.</p>
      </div>

      <input
        ref={replaceInputRef}
        type="file"
        className="hidden"
        accept="application/pdf,image/jpeg,image/png"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file && replaceTargetId) handleReplace(replaceTargetId, file);
          e.target.value = '';
          setReplaceTargetId(null);
        }}
      />

      {documents.length === 0 ? (
        <p className={`text-sm ${hint}`}>No license or insurance documents uploaded yet.</p>
      ) : (
        <div className="space-y-3">
          {documents.map((doc) => {
            const { label, icon: Icon } = DOC_TYPE_LABELS[doc.document_type] ?? {
              label: doc.document_type,
              icon: FileText,
            };

            const expired = isExpired(doc.expiration_date);
            const expiringSoon = isExpiringSoon(doc.expiration_date);
            const isViewLoading = actionLoading === doc.document_url + '-view';
            const isDlLoading = actionLoading === doc.document_url + '-dl';
            const isReviewLoading = actionLoading === 'review-' + doc.id;
            const isEditing = editingReview === doc.id;

            return (
              <div
                key={doc.id}
                className={`p-4 border rounded-lg space-y-3 ${box}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2 min-w-0">
                    <Icon className={`h-4 w-4 flex-shrink-0 mt-0.5 ${icon}`} />
                    <div className="min-w-0">
                      <p className={`text-sm font-semibold ${heading}`}>{label}</p>
                      <p
                        className={`text-xs truncate ${hint}`}
                        title={getDisplayFileName(doc)}
                      >
                        {getDisplayFileName(doc)}
                      </p>
                      <p className={`text-xs ${hint}`}>
                        Uploaded{' '}
                        {doc.created_at
                          ? new Date(doc.created_at).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })
                          : 'recently'}
                      </p>
                    </div>
                  </div>
                  {doc.source === 'application' ? (
                    <Badge className={dark ? 'bg-lw-dark-surface text-zinc-300 border-lw-dark-border' : 'bg-slate-100 text-slate-700 border-slate-200'}>
                      From application
                    </Badge>
                  ) : (
                    statusBadge(doc.status)
                  )}
                </div>

                {doc.expiration_date && (
                  <div
                    className={`flex items-center gap-1.5 text-xs rounded px-2.5 py-1.5 border ${
                      expired
                        ? dark ? 'bg-red-950/30 border-red-900 text-red-400' : 'bg-red-50 border-red-200 text-red-700'
                        : expiringSoon
                        ? dark ? 'bg-amber-950/30 border-amber-900 text-amber-400' : 'bg-amber-50 border-amber-200 text-amber-700'
                        : dark ? 'bg-lw-dark-surface border-lw-dark-border text-zinc-400' : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    <CalendarDays className="h-3.5 w-3.5 flex-shrink-0" />
                    <span>
                      {expired ? 'Expired: ' : expiringSoon ? 'Expires soon: ' : 'Expires: '}
                      <span className="font-semibold">
                        {formatDateOnly(doc.expiration_date, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                    </span>
                  </div>
                )}

                {doc.notes && !isEditing && (
                  <p className={`text-xs px-3 py-2 rounded border ${noteBox}`}>
                    <span className="font-semibold">Review note: </span>
                    {doc.notes}
                  </p>
                )}

                {isEditing ? (
                  <div className="space-y-2 pt-1">
                    <Select value={reviewStatus} onValueChange={setReviewStatus}>
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="PENDING">Pending</SelectItem>
                        <SelectItem value="APPROVED">Approved</SelectItem>
                        <SelectItem value="REJECTED">Rejected</SelectItem>
                        <SelectItem value="EXPIRED">Expired</SelectItem>
                      </SelectContent>
                    </Select>

                    <Textarea
                      value={reviewNotes}
                      onChange={(e) => setReviewNotes(e.target.value)}
                      placeholder="Review notes (optional)"
                      className="text-xs min-h-[60px] resize-none"
                    />

                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => submitReview(doc.id)}
                        disabled={isReviewLoading}
                        className="h-7 text-xs"
                      >
                        {isReviewLoading ? (
                          <Loader2 className="h-3 w-3 animate-spin mr-1" />
                        ) : null}
                        Save Review
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setEditingReview(null)}
                        disabled={isReviewLoading}
                        className="h-7 text-xs"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 flex-wrap">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        handleSignedUrl(
                          doc.document_url,
                          false,
                          getDisplayFileName(doc)
                        )
                      }
                      disabled={isViewLoading || isDlLoading}
                      className="h-7 text-xs"
                    >
                      {isViewLoading ? (
                        <Loader2 className="h-3 w-3 animate-spin mr-1" />
                      ) : (
                        <Eye className="h-3 w-3 mr-1" />
                      )}
                      View
                    </Button>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        handleSignedUrl(
                          doc.document_url,
                          true,
                          getDisplayFileName(doc)
                        )
                      }
                      disabled={isViewLoading || isDlLoading}
                      className="h-7 text-xs"
                    >
                      {isDlLoading ? (
                        <Loader2 className="h-3 w-3 animate-spin mr-1" />
                      ) : (
                        <Download className="h-3 w-3 mr-1" />
                      )}
                      Download
                    </Button>

                    {doc.source !== 'application' && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => startEditReview(doc)}
                          className="h-7 text-xs"
                        >
                          Review
                        </Button>

                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setReplaceTargetId(doc.id);
                            replaceInputRef.current?.click();
                          }}
                          disabled={replacingId === doc.id}
                          className="h-7 text-xs"
                        >
                          {replacingId === doc.id ? (
                            <Loader2 className="h-3 w-3 animate-spin mr-1" />
                          ) : (
                            <RotateCw className="h-3 w-3 mr-1" />
                          )}
                          Replace
                        </Button>

                        {deleteConfirmId === doc.id ? (
                          <div className="flex items-center gap-2">
                            <span className={`text-xs font-medium ${dangerText}`}>Delete this document?</span>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleDelete(doc.id)}
                              disabled={actionLoading === 'delete-' + doc.id}
                              className="h-7 text-xs"
                            >
                              {actionLoading === 'delete-' + doc.id ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Confirm'}
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => setDeleteConfirmId(null)} className="h-7 text-xs">
                              Cancel
                            </Button>
                          </div>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setDeleteConfirmId(doc.id)}
                            className={`h-7 text-xs ${dangerButton}`}
                          >
                            <Trash2 className="h-3 w-3 mr-1" /> Delete
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}