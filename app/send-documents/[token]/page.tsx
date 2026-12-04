'use client';

import { useEffect, useState } from 'react';
import { CircleCheck as CheckCircle2, CircleAlert as AlertCircle, FileText, Loader as Loader2, Send, ShieldCheck } from 'lucide-react';

type Doc = { id: string; label: string; expirationDate: string | null; underReview: boolean };
type Data = {
  status: 'ready' | 'sent' | 'expired';
  businessName: string;
  contractorEmail: string;
  requester: { name: string; email: string; phone: string; message: string };
  documents: Doc[];
  preselected: string[];
};

function joinList(items: string[]) {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

function formatDate(value: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(value);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/**
 * Private, single-use page from the "proof of insurance request" email. The contractor
 * checks which of his on-file documents to send; ListWorx emails them to the requester.
 * No login: the link itself is the key.
 */
export default function SendDocumentsPage({ params }: { params: { token: string } }) {
  const [data, setData] = useState<Data | null>(null);
  const [loadError, setLoadError] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [sent, setSent] = useState<string[] | null>(null);

  useEffect(() => {
    fetch(`/api/send-documents/${encodeURIComponent(params.token)}`, { cache: 'no-store' })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body?.error || 'This link isn’t valid.');
        setData(body);
        setSelected(body.preselected || []);
      })
      .catch((e) => setLoadError(e.message));
  }, [params.token]);

  function toggle(id: string) {
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  }

  async function send() {
    setSending(true);
    setSendError('');
    try {
      const res = await fetch(`/api/send-documents/${encodeURIComponent(params.token)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentIds: selected }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body?.error || 'We couldn’t send the documents. Please try again.');
      setSent(body.documents || []);
    } catch (e: any) {
      setSendError(e.message);
    } finally {
      setSending(false);
    }
  }

  const name = data?.requester.name || '';

  return (
    <div className="min-h-screen bg-brand-mist text-brand-ink">
      <header className="bg-brand-navy px-5 py-4">
        <img src="/brand/listworx-wordmark-light.png" alt="ListWorx" className="h-6 w-auto" />
      </header>
      <div className="h-1 bg-brand-orange" />

      <main className="mx-auto max-w-xl px-4 py-6 sm:py-10">
        <div className="rounded-2xl border border-brand-line bg-white p-5 shadow-sm sm:p-7">
          {!data && !loadError && (
            <p className="flex items-center gap-2 text-sm text-gray-500"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</p>
          )}

          {loadError && (
            <div className="space-y-2">
              <h1 className="text-xl font-extrabold">This link isn’t working</h1>
              <p className="text-sm text-gray-600">{loadError}</p>
            </div>
          )}

          {data && sent && (
            <div className="space-y-3 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
              <h1 className="text-xl font-extrabold">Sent to {name}</h1>
              <p className="text-sm text-gray-600">ListWorx emailed your {joinList(sent.map((d) => d.toLowerCase()))} to {name}. If they write back, it comes straight to you.</p>
            </div>
          )}

          {data && !sent && data.status === 'sent' && (
            <div className="space-y-2">
              <h1 className="text-xl font-extrabold">Already sent</h1>
              <p className="text-sm text-gray-600">Your documents were already sent to {name}. Each link works once.</p>
            </div>
          )}

          {data && !sent && data.status === 'expired' && (
            <div className="space-y-2">
              <h1 className="text-xl font-extrabold">This link has expired</h1>
              <p className="text-sm text-gray-600">Links work for 7 days. You can still email {name} at <a className="font-semibold text-brand-orange" href={`mailto:${data.requester.email}`}>{data.requester.email}</a>.</p>
            </div>
          )}

          {data && !sent && data.status === 'ready' && (
            <div className="space-y-5">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-widest text-brand-orange">Proof of insurance request</p>
                <h1 className="mt-1 text-2xl font-extrabold leading-tight">Send your documents to {name}</h1>
                <p className="mt-2 text-sm text-gray-600">Check what you want to send. These are already on file with ListWorx, so there’s nothing to scan.</p>
              </div>

              {data.requester.message && (
                <blockquote className="rounded-lg border-l-4 border-brand-orange bg-brand-mist px-4 py-3 text-sm text-gray-700">
                  “{data.requester.message}”<span className="mt-1 block text-xs text-gray-500">{name}</span>
                </blockquote>
              )}

              {data.documents.length === 0 ? (
                <p className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                  You don’t have any documents on file that can be sent. Upload your certificate of insurance in your ListWorx dashboard, or email {name} at {data.requester.email}.
                </p>
              ) : (
                <ul className="space-y-2">
                  {data.documents.map((doc) => {
                    const on = selected.includes(doc.id);
                    return (
                      <li key={doc.id}>
                        <label className={`flex min-h-[56px] cursor-pointer items-center gap-3 rounded-xl border-2 px-4 py-3 transition-colors ${on ? 'border-brand-orange bg-orange-50' : 'border-brand-line bg-white'}`}>
                          <input type="checkbox" className="h-5 w-5 accent-[#F26A21]" checked={on} onChange={() => toggle(doc.id)} />
                          <FileText className="h-5 w-5 flex-shrink-0 text-gray-400" />
                          <span className="min-w-0 flex-1">
                            <span className="block font-semibold">{doc.label}</span>
                            <span className="block text-xs text-gray-500">
                              {doc.expirationDate ? `Valid through ${formatDate(doc.expirationDate)}` : 'No expiration date'}
                              {doc.underReview ? ' · Under ListWorx review' : ''}
                            </span>
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              )}

              {sendError && (
                <p className="flex items-start gap-2 text-sm text-red-600"><AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />{sendError}</p>
              )}

              {data.documents.length > 0 && (
                <button
                  type="button"
                  onClick={send}
                  disabled={sending || selected.length === 0}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-orange text-base font-bold text-white hover:bg-brand-orange-hover disabled:opacity-50"
                >
                  {sending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
                  {selected.length === 0 ? 'Pick at least one document' : `Send ${selected.length} document${selected.length === 1 ? '' : 's'} to ${name}`}
                </button>
              )}

              <div className="rounded-xl border border-brand-line bg-brand-mist p-4">
                <p className="flex items-center gap-2 text-sm font-bold"><ShieldCheck className="h-4 w-4 text-emerald-600" />How your documents are protected</p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-relaxed text-gray-600">
                  <li>Only the documents you check are sent, and only to {name} at {data.requester.email}.</li>
                  <li>This link was emailed only to you. It works once and expires in 7 days.</li>
                  <li>Your files stay private in ListWorx. They’re never posted on your public profile.</li>
                  <li>If {name} replies, it comes to you{data.contractorEmail ? ` at ${data.contractorEmail}` : ''}.</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
