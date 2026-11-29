'use client';

import { useCallback, useEffect, useState } from 'react';
import Navigation from '@/components/Navigation';
import { createClient } from '@/lib/supabase-browser';
import { PLACEMENT_LABELS, PARTNER_TYPE_LABELS, type Placement, type PartnerType } from '@/lib/partners/rules';
import { Loader as Loader2, LogOut, MousePointerClick, Upload, CircleCheck as CheckCircle2, CircleAlert as AlertCircle, Clock } from 'lucide-react';

type Partner = {
  id: string;
  name: string;
  logo_url: string;
  link_url: string | null;
  is_visible: boolean;
  is_featured: boolean;
  is_live: boolean;
  partner_type: PartnerType;
  description: string | null;
  category: string | null;
  member_perk: string | null;
  perk_code: string | null;
  contact_name: string | null;
  contact_email: string | null;
  starts_at: string | null;
  ends_at: string | null;
};
type Clicks = { total: number; byMonth: Record<string, number>; byPlacement: Record<string, number>; fromContractors: number };
type Edit = { id: string; changes: Record<string, string | null>; status: string; admin_note: string | null; created_at: string };

const FIELDS: Array<[keyof Partner, string, string]> = [
  ['description', 'What you offer (one or two sentences)', 'textarea'],
  ['link_url', 'Website', 'url'],
  ['member_perk', 'Member perk shown to contractors', 'text'],
  ['perk_code', 'Discount code (only active ListWorx contractors see it)', 'text'],
  ['contact_name', 'Contact name', 'text'],
  ['contact_email', 'Contact email', 'email'],
];

const monthKey = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit' }).format(d).slice(0, 7);
const monthLabel = (k: string) => new Date(`${k}-15T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
const fmtDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : '');

export default function PartnerDashboardPage() {
  const [data, setData] = useState<{ partner: Partner; clicks: Clicks; edits: Edit[]; others: Array<{ id: string; name: string }> } | null>(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState<Record<string, string>>({});
  const [logo, setLogo] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const load = useCallback(async (id?: string) => {
    const res = await fetch(`/api/partner/me${id ? `?id=${id}` : ''}`, { cache: 'no-store' });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(body.error || 'Could not load your dashboard.');
      return;
    }
    setData(body);
    const p: Partner = body.partner;
    setForm(Object.fromEntries(FIELDS.map(([k]) => [k, String(p[k] ?? '')])));
    setLogo(p.logo_url);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const signOut = async () => {
    await createClient().auth.signOut();
    window.location.replace('/partner-portal');
  };

  const uploadLogo = async (file: File) => {
    if (!data) return;
    setUploading(true);
    setResult(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('partnerId', data.partner.id);
      const res = await fetch('/api/partner/logo', { method: 'POST', body: fd });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || 'Upload failed.');
      setLogo(body.url);
    } catch (err: any) {
      setResult({ ok: false, msg: err.message });
    } finally {
      setUploading(false);
    }
  };

  const submit = async () => {
    if (!data) return;
    setBusy(true);
    setResult(null);
    try {
      const res = await fetch('/api/partner/me', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ partnerId: data.partner.id, changes: { ...form, logo_url: logo } }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || 'Could not send.');
      setResult({ ok: true, msg: body.message });
      await load(data.partner.id);
    } catch (err: any) {
      setResult({ ok: false, msg: err.message });
    } finally {
      setBusy(false);
    }
  };

  if (error) {
    return (
      <div className="min-h-screen bg-brand-mist">
        <Navigation />
        <div className="container mx-auto max-w-lg px-4 py-20 text-center">
          <p className="font-semibold text-brand-ink">{error}</p>
          <a href="/partner-portal" className="mt-4 inline-block rounded-lg bg-brand-orange px-5 py-2.5 font-semibold text-white">Sign in again</a>
        </div>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="min-h-screen bg-brand-mist">
        <Navigation />
        <p className="py-24 text-center text-brand-ink/60"><Loader2 className="mx-auto h-6 w-6 animate-spin text-brand-orange" /></p>
      </div>
    );
  }

  const { partner: p, clicks, edits } = data;
  const now = new Date();
  const thisMonth = monthKey(now);
  const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 15);
  const lastMonth = monthKey(lastMonthDate);
  const months = Array.from({ length: 12 }, (_, i) => monthKey(new Date(now.getFullYear(), now.getMonth() - 11 + i, 15)));
  const maxMonth = Math.max(1, ...months.map((m) => clicks.byMonth[m] || 0));
  const status = p.is_live ? 'Live on ListWorx' : !p.is_visible ? 'Not showing yet' : p.ends_at && Date.parse(p.ends_at) <= Date.now() ? 'Ended' : 'Scheduled';
  const pendingCount = edits.filter((e) => e.status === 'pending').length;

  return (
    <div className="min-h-screen bg-brand-mist">
      <Navigation />
      <div className="container mx-auto max-w-5xl px-4 py-10">
        <div className="relative overflow-hidden rounded-2xl bg-brand-navy p-6 text-white md:p-8">
          <div className="absolute left-0 top-0 h-1 w-full bg-brand-orange" />
          <div className="flex flex-wrap items-center gap-5">
            <div className="flex h-16 w-32 items-center justify-center rounded-xl bg-white p-2">
              <img src={p.logo_url} alt={p.name} className="max-h-12 max-w-[110px] object-contain" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-orange">ListWorx Partner · {PARTNER_TYPE_LABELS[p.partner_type] || 'Partner'}</p>
              <h1 className="mt-1 text-2xl font-bold text-white md:text-3xl">{p.name}</h1>
              <p className="mt-1 text-sm text-white/70">
                {status}
                {p.is_featured ? ' · Featured' : ''}
                {p.ends_at ? ` · through ${fmtDate(p.ends_at)}` : ''}
              </p>
            </div>
            <button onClick={signOut} className="inline-flex items-center gap-2 rounded-lg border border-white/30 px-3 py-2 text-sm text-white/80 hover:bg-white/10">
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
          {data.others.length > 1 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {data.others.map((o) => (
                <button key={o.id} onClick={() => load(o.id)} className={`rounded-full border px-3 py-1 text-xs font-semibold ${o.id === p.id ? 'border-brand-orange bg-brand-orange text-white' : 'border-white/30 text-white/80'}`}>
                  {o.name}
                </button>
              ))}
            </div>
          )}
        </div>

        <section className="mt-8">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-[0.16em] text-brand-ink/60">
            <MousePointerClick className="h-4 w-4 text-brand-orange" /> Visits to your website from ListWorx
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['This month', clicks.byMonth[thisMonth] || 0],
              ['Last month', clicks.byMonth[lastMonth] || 0],
              ['Last 12 months', clicks.total],
              ['From ListWorx contractors', clicks.fromContractors],
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-2xl border border-zinc-200 bg-white p-5">
                <p className="text-3xl font-bold text-brand-ink">{Number(value).toLocaleString()}</p>
                <p className="mt-1 text-sm text-brand-ink/60">{label}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
            <div className="rounded-2xl border border-zinc-200 bg-white p-5">
              <p className="mb-4 text-sm font-semibold text-brand-ink">By month</p>
              <div className="flex h-40 items-end gap-1.5" role="img" aria-label="Visits by month for the last 12 months">
                {months.map((m) => {
                  const v = clicks.byMonth[m] || 0;
                  return (
                    <div key={m} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                      <span className="text-[10px] font-semibold text-brand-ink/70">{v || ''}</span>
                      <div className={`w-full rounded-t ${m === thisMonth ? 'bg-brand-orange' : 'bg-brand-navy/70'}`} style={{ height: `${Math.max(v ? 4 : 1, (v / maxMonth) * 100)}%` }} />
                      <span className="text-[10px] text-brand-ink/50">{monthLabel(m)}</span>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="rounded-2xl border border-zinc-200 bg-white p-5">
              <p className="mb-3 text-sm font-semibold text-brand-ink">Where people clicked</p>
              {clicks.total === 0 ? (
                <p className="text-sm text-brand-ink/60">No visits yet. Your numbers show here as soon as people click your logo or card.</p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {Object.entries(clicks.byPlacement)
                    .sort((a, b) => b[1] - a[1])
                    .map(([k, v]) => (
                      <li key={k} className="flex items-center justify-between border-b border-zinc-100 pb-2 last:border-0">
                        <span className="text-brand-ink/80">{PLACEMENT_LABELS[k as Placement] || k}</span>
                        <span className="font-semibold text-brand-ink">{v.toLocaleString()}</span>
                      </li>
                    ))}
                </ul>
              )}
            </div>
          </div>
        </section>

        <section className="mt-10 rounded-2xl border border-zinc-200 bg-white p-6">
          <h2 className="text-lg font-bold text-brand-ink">Your listing</h2>
          <p className="mt-1 text-sm text-brand-ink/60">Send changes to ListWorx. We review them before they go live, usually within a business day.</p>
          {pendingCount > 0 && (
            <p className="mt-3 inline-flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
              <Clock className="h-4 w-4" /> {pendingCount} change request{pendingCount > 1 ? 's' : ''} waiting for review
            </p>
          )}
          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <div className="md:col-span-2 flex flex-wrap items-center gap-4">
              <div className="flex h-16 w-36 items-center justify-center rounded-xl border border-zinc-200 bg-white p-2">
                <img src={logo} alt="Logo" className="max-h-12 max-w-[120px] object-contain" />
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium text-brand-ink hover:border-brand-orange">
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Upload a new logo
                <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => e.target.files?.[0] && uploadLogo(e.target.files[0])} />
              </label>
              <span className="text-xs text-brand-ink/50">PNG with a transparent background works best, at least 600 px wide.</span>
            </div>
            {FIELDS.map(([key, label, type]) => (
              <label key={key} className={`block ${type === 'textarea' ? 'md:col-span-2' : ''}`}>
                <span className="mb-1.5 block text-sm font-medium text-brand-ink">{label}</span>
                {type === 'textarea' ? (
                  <textarea
                    rows={3}
                    maxLength={400}
                    value={form[key] || ''}
                    onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-brand-ink focus:border-brand-orange focus:outline-none"
                  />
                ) : (
                  <input
                    type={type}
                    value={form[key] || ''}
                    onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-brand-ink focus:border-brand-orange focus:outline-none"
                  />
                )}
              </label>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <button onClick={submit} disabled={busy || uploading} className="inline-flex items-center gap-2 rounded-lg bg-brand-orange px-5 py-2.5 font-semibold text-white hover:opacity-90 disabled:opacity-60">
              {busy && <Loader2 className="h-4 w-4 animate-spin" />} Send changes for review
            </button>
            {result && (
              <p className={`flex items-center gap-2 text-sm ${result.ok ? 'text-emerald-700' : 'text-red-600'}`}>
                {result.ok ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />} {result.msg}
              </p>
            )}
          </div>

          {edits.length > 0 && (
            <div className="mt-8">
              <p className="mb-2 text-sm font-semibold text-brand-ink">Recent change requests</p>
              <ul className="divide-y divide-zinc-100 text-sm">
                {edits.map((e) => (
                  <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span className="text-brand-ink/80">{fmtDate(e.created_at)}: {Object.keys(e.changes).map((k) => k.replace('_', ' ')).join(', ')}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${e.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : e.status === 'rejected' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-800'}`}>
                      {e.status === 'pending' ? 'Waiting for review' : e.status}
                      {e.admin_note ? `: ${e.admin_note}` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <p className="mt-8 text-center text-sm text-brand-ink/60">
          Questions about your partnership? Email <a href="mailto:adeyo@listworx.co" className="font-semibold text-brand-orange">adeyo@listworx.co</a> or call 615-362-4996.
        </p>
      </div>
    </div>
  );
}
