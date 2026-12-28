'use client';

import { useEffect, useState } from 'react';
import { ALL_PACKAGE_NAMES } from '@/lib/partners/kevin-craig';

const field = 'mt-1 block min-h-[48px] w-full rounded-md border border-[#22201a]/30 bg-white px-3 py-2 text-[16px] text-[#22201a] focus:border-[#7d6236] focus:outline-none focus:ring-2 focus:ring-[#7d6236]/40';

/** Sends a booking request to ListWorx (existing contact form API). ListWorx quotes, collects payment and books Kevin. */
export default function BookKevinForm() {
  const [f, setF] = useState({ name: '', email: '', phone: '', role: 'Contractor', pkg: 'Not sure yet', details: '' });
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));

  // "Book this" links carry the package name: ?package=Job%20Reels#book
  useEffect(() => {
    const pick = (name: string | null) => name && ALL_PACKAGE_NAMES.includes(name) && setF((x) => ({ ...x, pkg: name }));
    pick(new URLSearchParams(window.location.search).get('package'));
    const onPick = (e: Event) => pick((e as CustomEvent<string>).detail);
    window.addEventListener('kc-package', onPick);
    return () => window.removeEventListener('kc-package', onPick);
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState('sending');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: f.name,
          email: f.email,
          phone: f.phone,
          message: `KEVIN CRAIG BOOKING REQUEST\nPackage: ${f.pkg}\nI am a: ${f.role}\n\n${f.details || 'No details given.'}`,
        }),
      });
      setState(res.ok ? 'done' : 'error');
    } catch {
      setState('error');
    }
  };

  if (state === 'done') {
    return (
      <div role="status" className="rounded-md bg-white p-8">
        <p className="kc-serif text-[32px] leading-tight">We’ve got your request.</p>
        <p className="mt-3">ListWorx will reach out with your price and dates. Nothing is charged until you say yes.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-4 rounded-md bg-white p-6 sm:grid-cols-2 md:p-8">
      <label className="block">Name<input id="kc-name" required autoComplete="name" value={f.name} onChange={set('name')} className={field} /></label>
      <label className="block">Email<input id="kc-email" required type="email" autoComplete="email" value={f.email} onChange={set('email')} className={field} /></label>
      <label className="block">Phone<input id="kc-phone" type="tel" autoComplete="tel" value={f.phone} onChange={set('phone')} className={field} /></label>
      <label className="block">I am a<select id="kc-role" value={f.role} onChange={set('role')} className={field}><option>Contractor</option><option>Builder</option><option>Realtor</option><option>Designer</option><option>Other</option></select></label>
      <label className="block sm:col-span-2">Package<select id="kc-package" value={f.pkg} onChange={set('pkg')} className={field}>{ALL_PACKAGE_NAMES.map((n) => <option key={n}>{n}</option>)}</select></label>
      <label className="block sm:col-span-2">Tell us about the project<textarea id="kc-details" rows={4} value={f.details} onChange={set('details')} placeholder="Town, type of job or listing, and when you need it" className={field} /></label>
      <div className="sm:col-span-2">
        <button disabled={state === 'sending'} className="kc-btn w-full sm:w-auto">{state === 'sending' ? 'Sending' : 'Send to ListWorx'}</button>
        {state === 'error' && <p role="alert" className="mt-3 text-[#9b2c1a]">That didn’t send. Please try again, or email adeyo@listworx.co.</p>}
      </div>
    </form>
  );
}
