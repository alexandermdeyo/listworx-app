'use client';

import { useCallback, useEffect, useState } from 'react';
import AdminApiPage, { adminBtnGhost } from '@/components/admin/AdminApiPage';
import { authFetch } from '@/lib/auth-fetch';

type Signup = { id: string; role?: string | null; name: string | null; email: string | null; phone: string | null; created_at: string };

const fmt = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/Chicago' });
const daysAgo = (iso: string) => Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86400000));
const first = (name: string | null) => (name ? ' ' + name.trim().split(/\s+/)[0] : '');
const ROLE_LABEL: Record<string, string> = { HOMEOWNER: 'Homeowner', REALTOR: 'Realtor', PROPERTY_MANAGER: 'Property manager' };

const SIGNOFF = '\n\nIf you have any questions, just reply. It comes straight to me.\n\nAlex Deyo\nFounder and Owner, ListWorx';

function contractorEmail(r: Signup) {
  return {
    subject: 'Finish your ListWorx application',
    body: `Hi${first(r.name)},\n\nI saw you created a ListWorx account but didn't get a chance to finish your application. It only takes a few minutes: sign in at https://listworx.co/login and it picks up where you left off.${SIGNOFF}`,
  };
}

function requesterEmail(r: Signup) {
  const realtor = r.role === 'REALTOR';
  return {
    subject: realtor ? 'Your ListWorx account is ready' : 'Need a contractor? ListWorx can help',
    body: realtor
      ? `Hi${first(r.name)},\n\nThanks for creating a ListWorx account. Whenever you or a client need a vetted contractor, sign in at https://listworx.co/login and send a request. We match it with up to three IronClad contractors, and you get their contact information.${SIGNOFF}`
      : `Hi${first(r.name)},\n\nThanks for creating a ListWorx account. Whenever you're ready for a project, sign in at https://listworx.co/login and tell us what you need. We match your request with up to three vetted contractors, and you get their contact information.${SIGNOFF}`,
  };
}

function CopyEmails({ rows }: { rows: Signup[] }) {
  const [copied, setCopied] = useState(false);
  const emails = rows.map((r) => r.email).filter(Boolean) as string[];
  if (!emails.length) return null;
  return (
    <button className={adminBtnGhost} onClick={() => { navigator.clipboard.writeText(emails.join(', ')); setCopied(true); setTimeout(() => setCopied(false), 2000); }}>
      {copied ? 'Copied' : 'Copy all emails'}
    </button>
  );
}

function SignupTable({ rows, showRole, draft }: { rows: Signup[]; showRole?: boolean; draft: (r: Signup) => { subject: string; body: string } }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-800">
      <table className="w-full text-left text-sm">
        <thead className="bg-zinc-900 text-xs uppercase tracking-wide text-zinc-400">
          <tr>
            <th className="px-4 py-3">Name</th>
            {showRole && <th className="px-4 py-3">Type</th>}
            <th className="px-4 py-3">Email</th>
            <th className="px-4 py-3">Phone</th>
            <th className="px-4 py-3">Signed up</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const d = draft(r);
            return (
              <tr key={r.id} className="border-t border-zinc-800">
                <td className="px-4 py-3 text-white">{r.name || <span className="text-zinc-500">No name given</span>}</td>
                {showRole && <td className="px-4 py-3">{ROLE_LABEL[String(r.role)] || r.role}</td>}
                <td className="break-all px-4 py-3">{r.email || <span className="text-zinc-500">None</span>}</td>
                <td className="px-4 py-3">{r.phone || <span className="text-zinc-500">None</span>}</td>
                <td className="whitespace-nowrap px-4 py-3">{fmt(r.created_at)} <span className="text-zinc-500">({daysAgo(r.created_at)} days ago)</span></td>
                <td className="px-4 py-3 text-right">
                  {r.email && (
                    <a className={adminBtnGhost} href={`mailto:${r.email}?subject=${encodeURIComponent(d.subject)}&body=${encodeURIComponent(d.body)}`}>
                      Email
                    </a>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function UnfinishedSignupsPage() {
  const [contractors, setContractors] = useState<Signup[] | null>(null);
  const [requesters, setRequesters] = useState<Signup[] | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    const r = await authFetch('/api/admin/unfinished-signups');
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setError(r.status === 401 ? 'Admin sign-in required.' : j.error || 'Could not load.');
    setContractors(j.signups || []);
    setRequesters(j.idleRequesters || []);
  }, []);
  useEffect(() => { load(); }, [load]);

  return (
    <AdminApiPage title="Signed up, nothing sent yet" description="People who created a login but stopped there. Follow up with them by email.">
      {error && <p className="text-red-400">{error}</p>}

      {contractors && (
        <section className="mb-10">
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <h2 className="text-lg font-bold text-white">Contractors: signed up, no application</h2>
            <span className="text-sm text-zinc-300"><strong className="text-white">{contractors.length}</strong> outstanding</span>
            <CopyEmails rows={contractors} />
          </div>
          {contractors.length ? <SignupTable rows={contractors} draft={contractorEmail} /> : <p className="text-zinc-400">Nobody is waiting. Every contractor who signed up has sent an application.</p>}
        </section>
      )}

      {requesters && (
        <section>
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <h2 className="text-lg font-bold text-white">Homeowners, realtors and property managers: signed up, no request</h2>
            <span className="text-sm text-zinc-300"><strong className="text-white">{requesters.length}</strong> outstanding</span>
            <CopyEmails rows={requesters} />
          </div>
          {requesters.length ? (
            <SignupTable rows={requesters} showRole draft={requesterEmail} />
          ) : (
            <p className="text-zinc-400">Everyone who signed up has sent a request.</p>
          )}
          <p className="mt-2 text-xs text-zinc-500">A realtor who has made a listing in the Listing Studio does not count as idle.</p>
        </section>
      )}
    </AdminApiPage>
  );
}
