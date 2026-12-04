'use client';

import { useRef, useState } from 'react';
import { createClient } from '@/lib/supabase-browser';
import { ownedMediaPath } from '@/lib/media-paths';
import { Button } from '@/components/ui/button';
import { CircleAlert as AlertCircle, Image as ImageIcon, Loader as Loader2, Trash2, Upload } from 'lucide-react';

/** The contractor's own header photo across the top of his public profile. */
export default function BannerUpload({
  userId,
  bannerUrl,
  onChange,
}: {
  userId: string;
  bannerUrl: string | null;
  onChange: (url: string | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(url: string | null) {
    const supabase = createClient();
    const { error: updateError } = await supabase.from('contractor_profiles').update({ banner_url: url }).eq('user_id', userId);
    if (updateError) throw new Error(`Could not save: ${updateError.message}`);
    onChange(url);
  }

  async function upload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      if (file.size > 8 * 1024 * 1024) throw new Error('Banner photos must be under 8MB.');
      const supabase = createClient();
      const path = ownedMediaPath(userId, 'banner', file.name);
      const { error: storageError } = await supabase.storage.from('logos').upload(path, file, { upsert: true, contentType: file.type });
      if (storageError) throw new Error(`Upload failed: ${storageError.message}`);
      const { data } = supabase.storage.from('logos').getPublicUrl(path);
      await save(data.publicUrl);
    } catch (err: any) {
      setError(err.message || 'Upload failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    setError(null);
    try {
      await save(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div id="profile-banner" className="scroll-mt-24 rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
      <h3 className="text-base font-bold text-gray-900">Profile banner</h3>
      <p className="mt-1 text-sm text-gray-500">A wide photo across the top of your public profile, like your crew, your truck or a finished job.</p>
      <div className="mt-4 overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
        {bannerUrl ? (
          <img src={bannerUrl} alt="Your profile banner" className="h-36 w-full object-cover sm:h-44" />
        ) : (
          <div className="flex h-36 flex-col items-center justify-center gap-2 text-gray-400 sm:h-44">
            <ImageIcon className="h-8 w-8" />
            <span className="text-sm">No banner yet. ListWorx shows a standard banner until you add one.</span>
          </div>
        )}
      </div>
      <input ref={inputRef} type="file" className="hidden" accept="image/png,image/jpeg,image/jpg,image/webp" onChange={upload} disabled={busy} />
      <div className="mt-3 flex flex-wrap gap-2">
        <Button onClick={() => inputRef.current?.click()} disabled={busy} variant="outline" size="sm" className="border-gray-300 text-gray-700 hover:bg-gray-50">
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
          {bannerUrl ? 'Replace banner' : 'Upload banner'}
        </Button>
        {bannerUrl && (
          <Button onClick={remove} disabled={busy} variant="outline" size="sm" className="border-gray-300 text-gray-700 hover:bg-gray-50">
            <Trash2 className="mr-2 h-4 w-4" /> Remove
          </Button>
        )}
      </div>
      <p className="mt-2 text-xs text-gray-400">Wide photos look best, at least 1600 pixels across. PNG, JPG or WebP, under 8MB.</p>
      {error && (
        <p className="mt-2 flex items-start gap-2 text-sm text-red-600"><AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />{error}</p>
      )}
    </div>
  );
}
