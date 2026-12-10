'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Check, ChevronDown, ChevronUp, Copy, Download, Plus, Trash2, Upload, Video } from 'lucide-react';
import { authFetch } from '@/lib/auth-fetch';
import { createClient } from '@/lib/supabase-browser';
import { PLATFORMS, VIDEO_STATUSES, defaultCaption, statusLabel, type PostLog } from '@/lib/video-tracker';

type Prompt = {
  id: string; position: number; week: number | null; title: string; audience: string | null; hook: string | null; point: string | null; close_line: string | null;
  caption: string | null; status: string; filmed_at: string | null; video_path: string | null; video_name: string | null; video_bytes: number | null;
  posts: PostLog[]; promotion_notes: string | null; notes: string | null;
};

const btn = 'rounded-lg px-3 py-2 text-sm font-semibold transition-colors disabled:opacity-40';
const input = 'w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-[#F06000] focus:outline-none';
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Chicago' });
const STATUS_TONE: Record<string, string> = { to_film: 'bg-zinc-800 text-zinc-200', filmed: 'bg-sky-900/60 text-sky-200', posted: 'bg-emerald-900/60 text-emerald-200', skipped: 'bg-zinc-900 text-zinc-500' };

async function api(body?: any) {
  const r = await authFetch('/api/admin/videos', body ? { method: 'POST', body: JSON.stringify(body) } : { cache: 'no-store' });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Something went wrong.');
  return j;
}

/** Uploads straight to storage with a progress bar; falls back to the Supabase client if the direct PUT is refused. */
function putWithProgress(url: string, file: File, onProgress: (pct: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url);
    xhr.setRequestHeader('Content-Type', file.type || 'video/mp4');
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`Upload failed (${xhr.status}).`)));
    xhr.onerror = () => reject(new Error('Upload failed. Check your connection.'));
    xhr.send(file);
  });
}

function PromptCard({ p, onChange, onDelete }: { p: Prompt; onChange: (p: Prompt) => void; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(p);
  const [err, setErr] = useState('');
  const [progress, setProgress] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => setEdit(p), [p]);

  const save = async (patch: Partial<Prompt> & Record<string, any>) => {
    setErr('');
    try { onChange((await api({ action: 'update', id: p.id, ...patch })).prompt); } catch (e: any) { setErr(e.message); }
  };
  const dirty = (['title', 'audience', 'hook', 'point', 'close_line', 'caption', 'promotion_notes', 'notes'] as const).some((k) => (edit[k] || '') !== (p[k] || ''));

  const upload = async (file: File) => {
    setErr(''); setProgress(0);
    try {
      const u = await api({ action: 'upload_url', id: p.id, name: file.name, size: file.size });
      try {
        await putWithProgress(u.signedUrl, file, setProgress);
      } catch {
        const { error } = await createClient().storage.from('content-videos').uploadToSignedUrl(u.path, u.token, file, { contentType: file.type || 'video/mp4' });
        if (error) throw new Error(error.message);
      }
      onChange((await api({ action: 'attach', id: p.id, path: u.path, name: file.name, size: file.size })).prompt);
    } catch (e: any) { setErr(e.message); }
    setProgress(null);
  };

  const download = async () => {
    try { window.open((await api({ action: 'download_url', id: p.id })).url, '_blank'); } catch (e: any) { setErr(e.message); }
  };

  const caption = defaultCaption(p);
  const postedOn = (platform: string) => p.posts.find((x) => x.platform === platform);
  const togglePlatform = (platform: string) => {
    const has = postedOn(platform);
    save({ posts: has ? p.posts.filter((x) => x.platform !== platform) : [...p.posts, { platform, posted_at: today(), url: null }] });
  };
  const setUrl = (platform: string, url: string) => save({ posts: p.posts.map((x) => (x.platform === platform ? { ...x, url } : x)) });

  return (
    <div className={`rounded-xl border border-zinc-800 bg-zinc-900 ${p.status === 'skipped' ? 'opacity-60' : ''}`}>
      <button className="flex w-full items-start gap-3 p-4 text-left" onClick={() => setOpen(!open)}>
        <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${p.status === 'posted' ? 'border-emerald-500 bg-emerald-600' : 'border-zinc-600'}`}>
          {p.status === 'posted' && <Check className="h-4 w-4 text-white" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-white">{p.position}. {p.title}</p>
          <p className="mt-0.5 text-xs text-zinc-400">
            {[p.week ? `Week ${p.week}` : null, p.audience, p.video_path ? 'Video uploaded' : null, p.posts.length ? `Posted on ${p.posts.map((x) => x.platform).join(', ')}` : null].filter(Boolean).join(' · ')}
          </p>
        </div>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_TONE[p.status] || ''}`}>{statusLabel(p.status)}</span>
        {open ? <ChevronUp className="h-5 w-5 shrink-0 text-zinc-400" /> : <ChevronDown className="h-5 w-5 shrink-0 text-zinc-400" />}
      </button>

      {open && (
        <div className="space-y-4 border-t border-zinc-800 p-4">
          {err && <p className="text-sm text-red-400">{err}</p>}

          <div className="space-y-2 rounded-lg bg-zinc-950 p-3 text-sm">
            <p><span className="font-bold text-[#F06000]">Say first: </span><span className="text-zinc-100">{p.hook || '(no hook yet)'}</span></p>
            <p><span className="font-bold text-[#F06000]">The point: </span><span className="text-zinc-300">{p.point || '(no point yet)'}</span></p>
            <p><span className="font-bold text-[#F06000]">Close: </span><span className="text-zinc-100">{p.close_line || '(no close yet)'}</span></p>
          </div>

          <div>
            <p className="mb-1 text-xs font-bold uppercase tracking-wide text-zinc-400">Status</p>
            <div className="flex flex-wrap gap-2">
              {VIDEO_STATUSES.map((s) => (
                <button key={s.key} className={`${btn} ${p.status === s.key ? 'bg-[#F06000] text-white' : 'border border-zinc-700 text-zinc-200 hover:bg-zinc-800'}`} onClick={() => save({ status: s.key })}>{s.label}</button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-1 text-xs font-bold uppercase tracking-wide text-zinc-400">Video</p>
            <input ref={fileRef} type="file" accept="video/mp4,video/quicktime,video/x-m4v,video/webm,.mp4,.mov,.m4v,.webm" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ''; }} />
            <div className="flex flex-wrap items-center gap-2">
              <button className={`${btn} border border-zinc-700 text-zinc-100 hover:bg-zinc-800`} disabled={progress !== null} onClick={() => fileRef.current?.click()}>
                <Upload className="mr-1 inline h-4 w-4" />{p.video_path ? 'Replace video' : 'Upload video'}
              </button>
              {p.video_path && <button className={`${btn} border border-zinc-700 text-zinc-100 hover:bg-zinc-800`} onClick={download}><Download className="mr-1 inline h-4 w-4" />Download</button>}
              {p.video_name && <span className="text-xs text-zinc-400">{p.video_name}{p.video_bytes ? ` · ${(p.video_bytes / 1048576).toFixed(0)} MB` : ''}</span>}
            </div>
            {progress !== null && (
              <div className="mt-2 h-2 w-full overflow-hidden rounded bg-zinc-800"><div className="h-full bg-[#F06000] transition-all" style={{ width: `${progress}%` }} /></div>
            )}
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wide text-zinc-400">Caption to paste</p>
              <button className="text-sm font-semibold text-[#F06000]" onClick={async () => { await navigator.clipboard.writeText(caption); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
                <Copy className="mr-1 inline h-4 w-4" />{copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <textarea className={`${input} min-h-[90px]`} value={edit.caption ?? caption} onChange={(e) => setEdit({ ...edit, caption: e.target.value })} />
          </div>

          <div>
            <p className="mb-1 text-xs font-bold uppercase tracking-wide text-zinc-400">Where you posted it</p>
            <div className="flex flex-wrap gap-2">
              {PLATFORMS.map((pl) => (
                <button key={pl} className={`${btn} ${postedOn(pl) ? 'bg-emerald-700 text-white' : 'border border-zinc-700 text-zinc-200 hover:bg-zinc-800'}`} onClick={() => togglePlatform(pl)}>
                  {postedOn(pl) && <Check className="mr-1 inline h-4 w-4" />}{pl}
                </button>
              ))}
            </div>
            {p.posts.map((x) => (
              <div key={x.platform} className="mt-2 flex items-center gap-2 text-sm">
                <span className="w-24 shrink-0 text-zinc-300">{x.platform}</span>
                <span className="shrink-0 text-xs text-zinc-500">{x.posted_at}</span>
                <input className={input} placeholder="Link to the post (optional)" defaultValue={x.url || ''} onBlur={(e) => e.target.value !== (x.url || '') && setUrl(x.platform, e.target.value)} />
              </div>
            ))}
          </div>

          <div>
            <p className="mb-1 text-xs font-bold uppercase tracking-wide text-zinc-400">How you promoted it</p>
            <textarea className={`${input} min-h-[70px]`} placeholder="Boosted on Facebook for $20, shared in 3 contractor groups, sent to the newsletter..." value={edit.promotion_notes || ''} onChange={(e) => setEdit({ ...edit, promotion_notes: e.target.value })} />
          </div>

          <details>
            <summary className="cursor-pointer text-sm font-semibold text-zinc-300">Edit the prompt and notes</summary>
            <div className="mt-3 space-y-2">
              <input className={input} value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} placeholder="Title" />
              <input className={input} value={edit.audience || ''} onChange={(e) => setEdit({ ...edit, audience: e.target.value })} placeholder="Who it's for" />
              <textarea className={input} value={edit.hook || ''} onChange={(e) => setEdit({ ...edit, hook: e.target.value })} placeholder="Say first (hook)" />
              <textarea className={input} value={edit.point || ''} onChange={(e) => setEdit({ ...edit, point: e.target.value })} placeholder="The point" />
              <textarea className={input} value={edit.close_line || ''} onChange={(e) => setEdit({ ...edit, close_line: e.target.value })} placeholder="Close" />
              <textarea className={input} value={edit.notes || ''} onChange={(e) => setEdit({ ...edit, notes: e.target.value })} placeholder="Notes (views, what worked, ideas)" />
              <button className="text-sm text-red-400 hover:text-red-300" onClick={() => { if (window.confirm(`Delete "${p.title}"${p.video_path ? ' and its video' : ''}?`)) onDelete(); }}>
                <Trash2 className="mr-1 inline h-4 w-4" />Delete this video
              </button>
            </div>
          </details>

          {dirty && (
            <button className={`${btn} bg-[#F06000] text-white hover:bg-orange-600`} onClick={() => save({ title: edit.title, audience: edit.audience, hook: edit.hook, point: edit.point, close_line: edit.close_line, caption: edit.caption, promotion_notes: edit.promotion_notes, notes: edit.notes })}>
              Save changes
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function VideoTrackerPage() {
  const [prompts, setPrompts] = useState<Prompt[] | null>(null);
  const [err, setErr] = useState('');
  const [filter, setFilter] = useState<'all' | 'open' | 'posted'>('open');
  const [newTitle, setNewTitle] = useState('');

  const load = useCallback(async () => {
    try { setPrompts((await api()).prompts); } catch (e: any) { setErr(e.message); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const replace = (p: Prompt) => setPrompts((all) => (all || []).map((x) => (x.id === p.id ? p : x)));
  const shown = (prompts || []).filter((p) => (filter === 'all' ? true : filter === 'posted' ? p.status === 'posted' : !['posted', 'skipped'].includes(p.status)));
  const done = (prompts || []).filter((p) => p.status === 'posted').length;

  return (
    <div className="min-h-screen bg-zinc-950 px-4 py-6 text-white md:px-8">
      <div className="mx-auto max-w-3xl space-y-5">
        <div>
          <Link href="/admin/crm" className="text-sm text-zinc-400 hover:text-white">← Admin</Link>
          <h1 className="mt-1 flex items-center gap-2 text-2xl font-extrabold"><Video className="h-6 w-6 text-[#F06000]" /> Video Tracker</h1>
          <p className="text-sm text-zinc-400">Your video prompts. Film one, upload it, copy the caption, post it, then tap where it went.</p>
          {prompts && <p className="mt-2 text-sm text-zinc-200">{done} of {prompts.length} posted</p>}
        </div>
        {err && <p className="text-sm text-red-400">{err}</p>}

        <div className="flex flex-wrap gap-2">
          {([['open', 'Still to do'], ['posted', 'Posted'], ['all', 'All']] as const).map(([k, label]) => (
            <button key={k} className={`${btn} ${filter === k ? 'bg-[#F06000] text-white' : 'border border-zinc-700 text-zinc-200'}`} onClick={() => setFilter(k)}>{label}</button>
          ))}
        </div>

        <div className="space-y-2">
          {shown.map((p) => (
            <PromptCard key={p.id} p={p} onChange={replace} onDelete={async () => { try { await api({ action: 'delete', id: p.id }); setPrompts((all) => (all || []).filter((x) => x.id !== p.id)); } catch (e: any) { setErr(e.message); } }} />
          ))}
          {prompts && !shown.length && <p className="text-sm text-zinc-500">Nothing here.</p>}
        </div>

        <div className="flex gap-2">
          <input className={input} placeholder="Add a new video idea (title)" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
          <button className={`${btn} shrink-0 bg-[#F06000] text-white`} disabled={!newTitle.trim()} onClick={async () => {
            try { const r = await api({ action: 'create', title: newTitle }); setPrompts((all) => [...(all || []), r.prompt]); setNewTitle(''); setFilter('open'); } catch (e: any) { setErr(e.message); }
          }}><Plus className="mr-1 inline h-4 w-4" />Add</button>
        </div>
      </div>
    </div>
  );
}
