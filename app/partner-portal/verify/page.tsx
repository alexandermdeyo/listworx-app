'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Navigation from '@/components/Navigation';
import { createClient } from '@/lib/supabase-browser';
import { Loader as Loader2 } from 'lucide-react';

function Verify() {
  const params = useSearchParams();
  const [error, setError] = useState('');

  useEffect(() => {
    const token_hash = params.get('token_hash') || '';
    if (!token_hash) {
      setError('This sign-in link is missing its code.');
      return;
    }
    createClient()
      .auth.verifyOtp({ token_hash, type: 'magiclink' })
      .then(({ error: err }) => {
        if (err) setError('This sign-in link has expired or was already used.');
        else window.location.replace('/partner-dashboard');
      });
  }, [params]);

  return (
    <div className="container mx-auto max-w-md px-4 py-24 text-center">
      {error ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-8">
          <p className="font-semibold text-brand-ink">{error}</p>
          <a href="/partner-portal" className="mt-4 inline-block rounded-lg bg-brand-orange px-5 py-2.5 font-semibold text-white">Get a new link</a>
        </div>
      ) : (
        <p className="inline-flex items-center gap-2 text-brand-ink/70"><Loader2 className="h-5 w-5 animate-spin text-brand-orange" /> Signing you in…</p>
      )}
    </div>
  );
}

export default function VerifyPage() {
  return (
    <div className="min-h-screen bg-brand-mist">
      <Navigation />
      <Suspense fallback={null}><Verify /></Suspense>
    </div>
  );
}
