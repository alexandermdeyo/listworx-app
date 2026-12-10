// Video Tracker: shared rules. Import-free so tests can load it.

export const VIDEO_STATUSES = [
  { key: 'to_film', label: 'To film' },
  { key: 'filmed', label: 'Filmed' },
  { key: 'posted', label: 'Posted' },
  { key: 'skipped', label: 'Skipped' },
] as const;

export const PLATFORMS = ['Facebook', 'Instagram', 'TikTok', 'YouTube', 'LinkedIn', 'Nextdoor', 'Other'] as const;

export type PostLog = { platform: string; posted_at: string; url?: string | null };

export const isVideoStatus = (s: unknown) => VIDEO_STATUSES.some((v) => v.key === s);
export const statusLabel = (s: string) => VIDEO_STATUSES.find((v) => v.key === s)?.label || s;

/** Cleans the post log: known platforms, a date, an http(s) link or none. One entry per platform. */
export function cleanPosts(input: unknown): PostLog[] {
  if (!Array.isArray(input)) return [];
  const out = new Map<string, PostLog>();
  for (const p of input) {
    const platform = String((p as any)?.platform || '').trim();
    if (!(PLATFORMS as readonly string[]).includes(platform)) continue;
    const d = String((p as any)?.posted_at || '').slice(0, 10);
    const posted_at = /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : new Date().toISOString().slice(0, 10);
    const raw = String((p as any)?.url || '').trim();
    const url = /^https?:\/\/\S+$/i.test(raw) ? raw.slice(0, 500) : null;
    out.set(platform, { platform, posted_at, url });
  }
  return Array.from(out.values());
}

/** Ready-to-paste caption: the saved caption, or the hook plus the close. */
export function defaultCaption(v: { caption?: string | null; hook?: string | null; close_line?: string | null }) {
  if (v.caption && v.caption.trim()) return v.caption.trim();
  return [v.hook, v.close_line].map((s) => String(s || '').trim()).filter(Boolean).join('\n\n');
}

/** Safe storage name for an uploaded video. */
export function videoPath(id: string, fileName: string, now = Date.now()) {
  const ext = (String(fileName).toLowerCase().match(/\.(mp4|mov|m4v|webm)$/) || [, 'mp4'])[1];
  return `${id}/${now}.${ext}`;
}

export const MAX_VIDEO_BYTES = 500 * 1024 * 1024;
