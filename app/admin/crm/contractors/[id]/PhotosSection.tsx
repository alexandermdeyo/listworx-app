'use client';

import { useRef, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader as Loader2, Upload, Trash2, ArrowUp, ArrowDown, ImageIcon } from 'lucide-react';

interface Photo {
  id: string;
  storage_path: string | null;
  public_url: string;
  caption: string;
  display_order: number;
}

interface ProjectPhoto extends Photo {
  pair_id: string;
  project_label: string;
  stage: 'before' | 'after';
  is_public: boolean;
}

interface PhotosSectionProps {
  contractorId: string;
  workPhotos: Photo[];
  projectPhotos: ProjectPhoto[];
  onChanged: () => Promise<void> | void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

export default function PhotosSection({ contractorId, workPhotos, projectPhotos, onChanged, showToast }: PhotosSectionProps) {
  const [busy, setBusy] = useState<string | null>(null);
  const workFileRef = useRef<HTMLInputElement>(null);

  const [newLabel, setNewLabel] = useState('');
  const beforeFileRef = useRef<HTMLInputElement>(null);
  const afterFileRef = useRef<HTMLInputElement>(null);
  const [pendingPairId, setPendingPairId] = useState<string | null>(null);

  async function uploadMedia(kind: string, extra: Record<string, string>, file: File) {
    const formData = new FormData();
    formData.append('kind', kind);
    formData.append('contractorId', contractorId);
    formData.append('file', file);
    Object.entries(extra).forEach(([k, v]) => formData.append(k, v));
    const res = await fetch('/api/admin/contractor-media', { method: 'POST', body: formData });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Upload failed');
    return data;
  }

  async function handleWorkPhotoUpload(file: File) {
    setBusy('work-upload');
    try {
      await uploadMedia('work_photo', {}, file);
      showToast('Work photo uploaded');
      await onChanged();
    } catch (err: any) {
      showToast(err.message || 'Upload failed', 'error');
    } finally {
      setBusy(null);
    }
  }

  async function patchMedia(id: string, kind: string, payload: Record<string, any>) {
    const res = await fetch('/api/admin/contractor-media', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, kind, contractorId, ...payload }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Update failed');
  }

  async function deleteMedia(id: string, kind: string) {
    if (!confirm('Delete this photo? This removes the file too.')) return;
    setBusy('delete-' + id);
    try {
      const res = await fetch(`/api/admin/contractor-media?id=${id}&kind=${kind}&contractorId=${contractorId}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed');
      showToast('Deleted');
      await onChanged();
    } catch (err: any) {
      showToast(err.message || 'Delete failed', 'error');
    } finally {
      setBusy(null);
    }
  }

  async function reorderWorkPhoto(photo: Photo, direction: 'up' | 'down') {
    const sorted = [...workPhotos].sort((a, b) => a.display_order - b.display_order);
    const idx = sorted.findIndex((p) => p.id === photo.id);
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= sorted.length) return;
    const other = sorted[swapIdx];
    setBusy('reorder-' + photo.id);
    try {
      await patchMedia(photo.id, 'work_photo', { display_order: other.display_order });
      await patchMedia(other.id, 'work_photo', { display_order: photo.display_order });
      await onChanged();
    } catch (err: any) {
      showToast(err.message || 'Reorder failed', 'error');
    } finally {
      setBusy(null);
    }
  }

  async function handleProjectUpload(stage: 'before' | 'after', file: File) {
    setBusy('project-upload-' + stage);
    try {
      const data = await uploadMedia('project_photo', {
        projectLabel: newLabel,
        stage,
        pairId: pendingPairId || '',
      }, file);
      if (!pendingPairId) setPendingPairId(data.item.pair_id);
      showToast(`${stage === 'before' ? 'Before' : 'After'} photo uploaded`);
      await onChanged();
    } catch (err: any) {
      showToast(err.message || 'Upload failed', 'error');
    } finally {
      setBusy(null);
    }
  }

  const pairs = Array.from(new Set(projectPhotos.map((p) => p.pair_id))).map((pairId) => {
    const items = projectPhotos.filter((p) => p.pair_id === pairId);
    return { pairId, label: items[0]?.project_label || '', before: items.find((p) => p.stage === 'before'), after: items.find((p) => p.stage === 'after') };
  });

  return (
    <div className="space-y-5">
      <Card className="bg-lw-dark-card border-lw-dark-border text-white p-5">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-zinc-400 mb-3">Work Photos ({workPhotos.length})</h4>
        <input ref={workFileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleWorkPhotoUpload(f); e.target.value = ''; }} />
        <Button size="sm" variant="outline" onClick={() => workFileRef.current?.click()} disabled={busy === 'work-upload'} className="mb-4">
          {busy === 'work-upload' ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Upload className="h-3.5 w-3.5 mr-1.5" />}
          Upload Photo
        </Button>

        {workPhotos.length === 0 ? (
          <p className="text-sm text-zinc-400">No work photos uploaded yet.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[...workPhotos].sort((a, b) => a.display_order - b.display_order).map((photo) => (
              <div key={photo.id} className="rounded-lg border border-lw-dark-border overflow-hidden">
                <div className="aspect-video bg-lw-dark-surface">
                  <img src={photo.public_url} alt={photo.caption} className="w-full h-full object-cover" />
                </div>
                <div className="p-2 space-y-1.5">
                  <Input
                    defaultValue={photo.caption}
                    placeholder="Caption"
                    className="h-7 text-xs"
                    onBlur={(e) => { if (e.target.value !== photo.caption) patchMedia(photo.id, 'work_photo', { caption: e.target.value }).then(onChanged); }}
                  />
                  <div className="flex items-center justify-between">
                    <div className="flex gap-1">
                      <Button size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={() => reorderWorkPhoto(photo, 'up')} disabled={!!busy}><ArrowUp className="h-3 w-3" /></Button>
                      <Button size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={() => reorderWorkPhoto(photo, 'down')} disabled={!!busy}><ArrowDown className="h-3 w-3" /></Button>
                    </div>
                    <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-red-400" onClick={() => deleteMedia(photo.id, 'work_photo')} disabled={busy === 'delete-' + photo.id}>
                      {busy === 'delete-' + photo.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="bg-lw-dark-card border-lw-dark-border text-white p-5">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-zinc-400 mb-3">Before / After Project Photos</h4>

        <div className="mb-5 p-3 rounded-lg border border-lw-dark-border bg-lw-dark-surface space-y-2">
          <Label className="text-xs text-zinc-300">New project label</Label>
          <Input value={newLabel} onChange={(e) => setNewLabel(e.target.value)} placeholder="e.g. Kitchen Remodel — Smith residence" className="h-8 text-sm" />
          <div className="flex gap-2 pt-1">
            <input ref={beforeFileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleProjectUpload('before', f); e.target.value = ''; }} />
            <Button size="sm" variant="outline" onClick={() => beforeFileRef.current?.click()} disabled={!newLabel.trim() || busy === 'project-upload-before'}>
              {busy === 'project-upload-before' ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Upload className="h-3.5 w-3.5 mr-1.5" />} Upload "Before"
            </Button>
            <input ref={afterFileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleProjectUpload('after', f); e.target.value = ''; }} />
            <Button size="sm" variant="outline" onClick={() => afterFileRef.current?.click()} disabled={!newLabel.trim() || busy === 'project-upload-after'}>
              {busy === 'project-upload-after' ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Upload className="h-3.5 w-3.5 mr-1.5" />} Upload "After"
            </Button>
          </div>
          {pendingPairId && <p className="text-xs text-zinc-400">Adding to pair {pendingPairId.slice(0, 8)}… — <button className="underline" onClick={() => { setPendingPairId(null); setNewLabel(''); }}>start a new pair</button></p>}
        </div>

        {pairs.length === 0 ? (
          <p className="text-sm text-zinc-400">No before/after photos uploaded yet.</p>
        ) : (
          <div className="space-y-4">
            {pairs.map(({ pairId, label, before, after }) => (
              <div key={pairId} className="rounded-lg border border-lw-dark-border p-3">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-semibold text-white">{label || '(Untitled project)'}</p>
                  {(before || after) && (
                    <Switch
                      checked={before?.is_public ?? after?.is_public ?? true}
                      onCheckedChange={async (checked) => {
                        if (before) await patchMedia(before.id, 'project_photo', { is_public: checked });
                        if (after) await patchMedia(after.id, 'project_photo', { is_public: checked });
                        await onChanged();
                      }}
                    />
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {[{ stage: 'before' as const, item: before }, { stage: 'after' as const, item: after }].map(({ stage, item }) => (
                    <div key={stage} className="relative">
                      <p className="text-xs font-medium text-zinc-400 mb-1 capitalize">{stage}</p>
                      {item ? (
                        <div className="relative rounded-lg overflow-hidden border border-lw-dark-border aspect-video bg-lw-dark-surface">
                          <img src={item.public_url} alt={stage} className="w-full h-full object-cover" />
                          <button
                            onClick={() => deleteMedia(item.id, 'project_photo')}
                            className="absolute top-1 right-1 bg-black/60 rounded-full p-1 text-white hover:bg-black/80"
                          >
                            {busy === 'delete-' + item.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}
                          </button>
                        </div>
                      ) : (
                        <div className="aspect-video rounded-lg border-2 border-dashed border-lw-dark-border flex items-center justify-center">
                          <ImageIcon className="h-5 w-5 text-zinc-600" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
