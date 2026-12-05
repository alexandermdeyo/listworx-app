'use client';

import { useCallback, useEffect, useState } from 'react';
import AdminApiPage, { adminBtnGhost } from '@/components/admin/AdminApiPage';
import { authFetch } from '@/lib/auth-fetch';

type Signup = { id: string; name: string | null; email: string | null; phone: string | null; created_at: string };

const fmt = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/Chicago' });
const daysAgo = (iso: string) => Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86400000));

export default function UnfinishedSignupsPage() {
  const [rows, setRows] = useState<Signup[] | null>(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const load = useCallback(async () => {
    const r = await authFetch('/api/admin/unfinished-signups');
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setError(r.status === 401 ? 'Admin sign-in required.' : j.error || 'Could not load.');
    setRows(j.signups);
  }, []);
  useEffect(() => { load(); }, [load]);

  const emails = (rows || []).map((r) => r.email).filter(Boolean) as string[];

  return (
    <AdminApiPage
      title="Signed up, no application"
      description="Contractors who created a login but never sent their application. Follow up with them by email."
    >
      {error && <p className="text-red-400">{error}</p>}
      {rows && (
        <div className="mb-4 flex flex-wrap items-center gap-3 text-sm">
          <span className="text-zinc-300"><strong className="text-white">{rows.length}</strong> outstanding</span>
          {emails.length > 0 && (
            <button className={adminBtnGhost} onClick={() => { navigator.clipboard.writeText(emails.join(', ')); setCopied(true); setTimeout(() => setCopied(false), 2000); }}>
              {copied ? 'Copied' : 'Copy all emails'}
            </button>
          )}
        </div>
      )}
      {rows && !rows.length && <p className="text-zinc-400">Nobody is waiting. Everyone who signed up has sent an application.</p>}
      {rows && rows.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-zinc-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-900 text-xs uppercase tracking-wide text-zinc-400">
              <tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Phone</th><th className="px-4 py-3">Signed up</th><th className="px-4 py-3" /></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-zinc-800">
                  <td className="px-4 py-3 text-white">{r.name || <span className="text-zinc-500">No name given</span>}</td>
                  <td className="px-4 py-3 break-all">{r.email || <span className="text-zinc-500">None</span>}</td>
                  <td className="px-4 py-3">{r.phone || <span className="text-zinc-500">None</span>}</td>
                  <td className="whitespace-nowrap px-4 py-3">{fmt(r.created_at)} <span className="text-zinc-500">({daysAgo(r.created_at)} days ago)</span></td>
                  <td className="px-4 py-3 text-right">
                    {r.email && (
                      <a
                        className={adminBtnGhost}
                        href={`mailto:${r.email}?subject=${encodeURIComponent('Finish your ListWorx application')}&body=${encodeURIComponent(`Hi${r.name ? ' ' + r.name.split(' ')[0] : ''},\n\nI saw you created a ListWorx account but didn't get a chance to finish your application. It only takes a few minutes: sign in at https://listworx.co/login and it picks up where you left off.\n\nIf you have any questions, just reply. It comes straight to me.\n\nAlex Deyo\nFounder and Owner, ListWorx`)}`}
                      >
                        Email
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminApiPage>
  );
}
