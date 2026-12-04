'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase-browser';
import { ArrowLeft, ExternalLink, Monitor, Smartphone } from 'lucide-react';

/**
 * Lets a contractor see his public profile the way homeowners do, on a computer
 * and on a phone, without leaving the dashboard.
 */
export default function ProfilePreviewPage() {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [view, setView] = useState<'phone' | 'computer'>('phone');

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        window.location.href = '/login?redirect=/contractor-dashboard/preview';
        return;
      }
      const { data } = await supabase.from('contractor_profiles').select('id, profile_slug').eq('user_id', user.id).maybeSingle();
      if (!data) return setError('We couldn’t find your contractor profile.');
      setUrl(`/contractors/${data.profile_slug || data.id}`);
    })();
  }, []);

  const tab = (id: 'phone' | 'computer', label: string, Icon: typeof Monitor) => (
    <button
      type="button"
      onClick={() => setView(id)}
      aria-pressed={view === id}
      className={`flex min-h-[44px] items-center gap-2 rounded-lg px-4 text-sm font-semibold ${view === id ? 'bg-brand-orange text-white' : 'bg-white text-brand-ink border border-brand-line'}`}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );

  return (
    <div className="min-h-screen bg-brand-mist text-brand-ink">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-brand-navy px-4 py-3 text-white">
        <Link href="/contractor-dashboard" className="flex min-h-[44px] items-center gap-2 text-sm font-semibold text-white/90 hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Back to dashboard
        </Link>
        <h1 className="text-lg font-bold">Your public profile</h1>
        {url ? (
          <a href={url} target="_blank" rel="noopener noreferrer" className="flex min-h-[44px] items-center gap-2 text-sm font-semibold text-white/90 hover:text-white">
            Open in a new tab <ExternalLink className="h-4 w-4" />
          </a>
        ) : <span />}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 px-4 py-4">
        {tab('phone', 'Phone', Smartphone)}
        {tab('computer', 'Computer', Monitor)}
      </div>
      <p className="px-4 pb-4 text-center text-sm text-gray-600">This is exactly what homeowners and realtors see. Change anything from My Profile in your dashboard.</p>

      {error && <p className="px-4 text-center text-red-600">{error}</p>}
      {url && (
        <div className="flex justify-center px-2 pb-10">
          {view === 'phone' ? (
            <div className="rounded-[44px] border-[10px] border-brand-ink bg-brand-ink shadow-2xl" style={{ width: 410, maxWidth: '100%' }}>
              <iframe title="Your profile on a phone" src={url} className="block w-full rounded-[34px] bg-white" style={{ height: 780 }} />
            </div>
          ) : (
            <div className="w-full max-w-[1280px] overflow-hidden rounded-xl border border-brand-line bg-white shadow-xl">
              <iframe title="Your profile on a computer" src={url} className="block w-full" style={{ height: 820 }} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
