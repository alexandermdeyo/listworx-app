'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { FileUp, Loader as Loader2, ScanText, X } from 'lucide-react';
import type { ListingFill } from '@/lib/toolbox/listing-fields';

type Picked = { name: string; type: string; data: string };
const MAX_FILES = 6;

const toBase64 = (b: Blob) =>
  new Promise<string>((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).split(',')[1] || '');
    r.onerror = no;
    r.readAsDataURL(b);
  });

/** Shrinks a screenshot so several fit in one upload. Tall phone screenshots keep enough width to read. */
async function shrink(file: File): Promise<Picked> {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 1100 / Math.min(img.width, img.height), 2200 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * scale);
  c.height = Math.round(img.height * scale);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('image'))), 'image/jpeg', 0.8));
  return { name: file.name, type: 'image/jpeg', data: await toBase64(blob) };
}

/** Paste a listing or add screenshots / a PDF, and get the boxes filled in. */
export default function ListingReader({ onFill, keepDraft }: { onFill: (f: ListingFill) => void; keepDraft: () => void }) {
  const [text, setText] = useState('');
  const [files, setFiles] = useState<Picked[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [signIn, setSignIn] = useState(false);
  const [fill, setFill] = useState<ListingFill | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const add = async (picked: FileList | File[]) => {
    setMsg('');
    const next = [...files];
    for (const f of Array.from(picked)) {
      if (next.length >= MAX_FILES) { setMsg(`Up to ${MAX_FILES} files at a time.`); break; }
      try {
        if (f.type === 'application/pdf') {
          if (f.size > 3_500_000) { setMsg('That PDF is over 3.5 MB. Try screenshots, or paste the text.'); continue; }
          next.push({ name: f.name, type: f.type, data: await toBase64(f) });
        } else if (f.type.startsWith('image/')) next.push(await shrink(f));
        else setMsg('Use screenshots or a PDF.');
      } catch {
        setMsg(`Could not open ${f.name}. Try a screenshot instead.`);
      }
    }
    setFiles(next);
  };

  const read = async () => {
    setBusy(true); setMsg(''); setSignIn(false);
    try {
      const r = await fetch('/api/toolbox/read-listing', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, files: files.map(({ type, data }) => ({ type, data })) }) });
      const j = await r.json().catch(() => ({}));
      if (r.status === 401) setSignIn(true);
      else if (!r.ok) setMsg(j.error || 'Could not read that listing. Try again.');
      else { setFill(j.fill); onFill(j.fill); setText(''); setFiles([]); }
    } catch {
      setMsg('Could not reach the listing reader. Check your connection and try again.');
    }
    setBusy(false);
  };

  const back = encodeURIComponent('/tools/deal-analyzer');
  return (
    <div className="no-print rounded-2xl border border-lw-rust/40 bg-mailer-card/60 p-6 md:p-8">
      <h2 className="text-lg font-bold text-white">Start with a listing</h2>
      <p className="mb-4 mt-1 text-sm text-white/70">
        Open it on Zillow or any site, select the whole page, copy it and paste it here. Or add screenshots or a PDF. It fills in what the listing says and leaves the rest for you.
      </p>
      <textarea
        aria-label="Paste the listing"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onPaste={(e) => { const f = Array.from(e.clipboardData.files); if (f.length) { e.preventDefault(); add(f); } }}
        rows={4}
        placeholder="Paste the listing here"
        className="w-full rounded-lg border !border-mailer-border !bg-mailer-black/60 p-4 text-base !text-white placeholder:text-white/40 focus:!border-lw-rust focus:outline-none focus:ring-2 focus:ring-lw-rust/40"
      />
      {files.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {files.map((f, i) => (
            <li key={i} className="flex max-w-full items-center gap-2 rounded-lg border border-mailer-border bg-mailer-black/40 px-3 py-2 text-sm text-white/80">
              <span className="truncate">{f.name}</span>
              <button aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, x) => x !== i))} className="text-white/60 hover:text-white"><X className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      )}
      <input ref={input} type="file" multiple accept="image/*,application/pdf" className="hidden" onChange={(e) => { if (e.target.files) add(e.target.files); e.target.value = ''; }} />
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <button onClick={read} disabled={busy || (!text.trim() && !files.length)} className="inline-flex items-center justify-center gap-2 rounded-lg bg-lw-rust px-5 py-3 font-semibold text-white hover:bg-lw-rust-hover disabled:opacity-50">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ScanText className="h-4 w-4" />} {busy ? 'Reading the listing' : 'Read this listing'}
        </button>
        <button onClick={() => input.current?.click()} className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/30 px-5 py-3 font-semibold text-white hover:bg-white/10">
          <FileUp className="h-4 w-4" /> Add screenshots or a PDF
        </button>
      </div>
      <div aria-live="polite">
        {msg && <p className="mt-3 text-sm text-amber-300">{msg}</p>}
        {signIn && (
          <p className="mt-3 text-sm text-white/80">
            Reading a listing needs a free account.{' '}
            <Link href={`/signup?for=investor&redirect=${back}`} onClick={keepDraft} className="font-semibold text-lw-rust hover:underline">Create one</Link> or{' '}
            <Link href={`/login?redirect=${back}`} onClick={keepDraft} className="font-semibold text-lw-rust hover:underline">sign in</Link>. Typing the numbers in yourself doesn&apos;t.
          </p>
        )}
        {fill && (
          <div className="mt-5 grid gap-3 border-t border-mailer-border pt-5 text-sm text-white/80">
            <p className="font-semibold text-white">{[fill.address, ...fill.facts].filter(Boolean).join(' · ') || 'Listing read.'}</p>
            {fill.financing.length > 0 && <p><strong className="text-white">Financing it mentions:</strong> {fill.financing.join('; ')}</p>}
            {fill.signals.length > 0 && <p><strong className="text-white">Room to negotiate:</strong> {fill.signals.join('; ')}</p>}
            {fill.condition.length > 0 && <p><strong className="text-white">Condition:</strong> {fill.condition.join('; ')}</p>}
            <p className="text-amber-300"><strong>You still need:</strong> {fill.missing.join(', ')}. The listing doesn&apos;t give these, so add your own numbers below.</p>
            <p className="text-white/60">Check the filled boxes against the listing. It can misread a number.</p>
          </div>
        )}
      </div>
    </div>
  );
}
