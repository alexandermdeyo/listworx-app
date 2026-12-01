'use client';

import { useRef, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Loader as Loader2, Upload, Trash2, Plus, Globe, Lock } from 'lucide-react';

interface WorkVideo {
  id: string;
  video_url: string;
  platform: string;
  caption: string;
  storage_path?: string | null;
}

interface VideosSectionProps {
  contractorId: string;
  workVideos: WorkVideo[];
  profile: Record<string, any>;
  onChanged: () => Promise<void> | void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

export default function VideosSection({ contractorId, workVideos, profile, onChanged, showToast }: VideosSectionProps) {
  const [busy, setBusy] = useState<string | null>(null);
  const [newUrl, setNewUrl] = useState('');
  const [newCaption, setNewCaption] = useState('');
  const videoFileRef = useRef<HTMLInputElement>(null);
  const profileVideoFileRef = useRef<HTMLInputElement>(null);

  const [profileVideo, setProfileVideo] = useState({
    profile_video_url: profile.profile_video_url || '',
    profile_video_title: profile.profile_video_title || '',
    profile_video_description: profile.profile_video_description || '',
    profile_video_is_public: Boolean(profile.profile_video_is_public),
  });

  async function addVideoByUrl() {
    if (!newUrl.trim()) return;
    setBusy('add-url');
    try {
      const formData = new FormData();
      formData.append('kind', 'work_video');
      formData.append('contractorId', contractorId);
      formData.append('videoUrl', newUrl.trim());
      formData.append('caption', newCaption);
      const res = await fetch('/api/admin/contractor-media', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add video');
      showToast('Video added');
      setNewUrl('');
      setNewCaption('');
      await onChanged();
    } catch (err: any) {
      showToast(err.message || 'Failed to add video', 'error');
    } finally {
      setBusy(null);
    }
  }

  async function uploadVideoFile(file: File) {
    setBusy('upload-video');
    try {
      const formData = new FormData();
      formData.append('kind', 'work_video');
      formData.append('contractorId', contractorId);
      formData.append('file', file);
      formData.append('caption', newCaption);
      const res = await fetch('/api/admin/contractor-media', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      showToast('Video uploaded');
      setNewCaption('');
      await onChanged();
    } catch (err: any) {
      showToast(err.message || 'Upload failed', 'error');
    } finally {
      setBusy(null);
    }
  }

  async function deleteVideo(id: string) {
    if (!confirm('Delete this video?')) return;
    setBusy('delete-' + id);
    try {
      const res = await fetch(`/api/admin/contractor-media?id=${id}&kind=work_video&contractorId=${contractorId}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed');
      showToast('Video deleted');
      await onChanged();
    } catch (err: any) {
      showToast(err.message || 'Delete failed', 'error');
    } finally {
      setBusy(null);
    }
  }

  async function saveProfileVideoFields() {
    setBusy('profile-video-fields');
    try {
      const res = await fetch(`/api/admin/contractors/${contractorId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileVideo),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Save failed');
      showToast('Profile video saved');
      await onChanged();
    } catch (err: any) {
      showToast(err.message || 'Save failed', 'error');
    } finally {
      setBusy(null);
    }
  }

  async function uploadProfileVideoFile(file: File) {
    setBusy('profile-video-upload');
    try {
      const formData = new FormData();
      formData.append('kind', 'profile_video');
      formData.append('contractorId', contractorId);
      formData.append('file', file);
      const res = await fetch('/api/admin/contractor-media', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      setProfileVideo((prev) => ({ ...prev, profile_video_url: data.url }));
      showToast('Profile video uploaded');
      await onChanged();
    } catch (err: any) {
      showToast(err.message || 'Upload failed', 'error');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-5">
      <Card className="bg-lw-dark-card border-lw-dark-border text-white p-5">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-zinc-400 mb-3">Work Videos ({workVideos.length})</h4>

        <div className="mb-4 p-3 rounded-lg border border-lw-dark-border bg-lw-dark-surface space-y-2">
          <Input value={newUrl} onChange={(e) => setNewUrl(e.target.value)} placeholder="YouTube / Vimeo / Loom URL" className="h-8 text-sm" />
          <Input value={newCaption} onChange={(e) => setNewCaption(e.target.value)} placeholder="Caption" className="h-8 text-sm" />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={addVideoByUrl} disabled={!newUrl.trim() || !!busy}>
              {busy === 'add-url' ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Plus className="h-3.5 w-3.5 mr-1.5" />} Add by URL
            </Button>
            <input ref={videoFileRef} type="file" accept="video/mp4,video/quicktime,video/webm" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadVideoFile(f); e.target.value = ''; }} />
            <Button size="sm" variant="outline" onClick={() => videoFileRef.current?.click()} disabled={!!busy}>
              {busy === 'upload-video' ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Upload className="h-3.5 w-3.5 mr-1.5" />} Upload File (max 200MB)
            </Button>
          </div>
        </div>

        {workVideos.length === 0 ? (
          <p className="text-sm text-zinc-400">No work videos yet.</p>
        ) : (
          <div className="space-y-2">
            {workVideos.map((v) => (
              <div key={v.id} className="flex items-center justify-between gap-3 p-3 rounded-lg border border-lw-dark-border text-sm">
                <div className="min-w-0">
                  <a href={v.video_url} target="_blank" rel="noopener noreferrer" className="text-lw-rust hover:underline truncate block">{v.video_url}</a>
                  <p className="text-xs text-zinc-400">{v.platform} {v.caption ? `· ${v.caption}` : ''}</p>
                </div>
                <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-red-400 flex-shrink-0" onClick={() => deleteVideo(v.id)} disabled={busy === 'delete-' + v.id}>
                  {busy === 'delete-' + v.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="bg-lw-dark-card border-lw-dark-border text-white p-5 space-y-3">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-zinc-400">Profile Video</h4>
        <div>
          <Label className="text-xs text-zinc-300">Video URL</Label>
          <Input value={profileVideo.profile_video_url} onChange={(e) => setProfileVideo({ ...profileVideo, profile_video_url: e.target.value })} className="h-8 text-sm" placeholder="https://..." />
        </div>
        <div>
          <Label className="text-xs text-zinc-300">Title</Label>
          <Input value={profileVideo.profile_video_title} onChange={(e) => setProfileVideo({ ...profileVideo, profile_video_title: e.target.value })} className="h-8 text-sm" />
        </div>
        <div>
          <Label className="text-xs text-zinc-300">Description</Label>
          <Input value={profileVideo.profile_video_description} onChange={(e) => setProfileVideo({ ...profileVideo, profile_video_description: e.target.value })} className="h-8 text-sm" />
        </div>
        <div className="flex items-center gap-2">
          {profileVideo.profile_video_is_public ? <Globe className="h-3.5 w-3.5 text-lw-rust" /> : <Lock className="h-3.5 w-3.5 text-zinc-400" />}
          <Label className="text-xs text-zinc-300">Public — shows on profile</Label>
          <Switch checked={profileVideo.profile_video_is_public} onCheckedChange={(checked) => setProfileVideo({ ...profileVideo, profile_video_is_public: checked })} />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={saveProfileVideoFields} disabled={busy === 'profile-video-fields'}>
            {busy === 'profile-video-fields' ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : null} Save
          </Button>
          <input ref={profileVideoFileRef} type="file" accept="video/mp4,video/quicktime,video/webm" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadProfileVideoFile(f); e.target.value = ''; }} />
          <Button size="sm" variant="outline" onClick={() => profileVideoFileRef.current?.click()} disabled={!!busy}>
            {busy === 'profile-video-upload' ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Upload className="h-3.5 w-3.5 mr-1.5" />} Upload File Instead
          </Button>
        </div>
      </Card>
    </div>
  );
}
