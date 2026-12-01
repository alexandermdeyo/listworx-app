'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import {
  Loader as Loader2,
  Pause,
  Play,
  UserX,
  Bell,
  BellOff,
  Shield,
  Star,
  Video,
  Globe,
  EyeOff,
} from 'lucide-react';

interface StatusSectionProps {
  contractorId: string;
  profile: Record<string, any>;
  onChanged: () => Promise<void> | void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

export default function StatusSection({ contractorId, profile, onChanged, showToast }: StatusSectionProps) {
  const [busy, setBusy] = useState<string | null>(null);

  async function runStatusAction(action: string, label?: string) {
    if (label && !confirm(label)) return;
    setBusy(action);
    try {
      const res = await fetch('/api/admin/contractor-status', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contractorId, action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Action failed');
      showToast('Status updated');
      await onChanged();
    } catch (err: any) {
      showToast(err.message || 'Action failed', 'error');
    } finally {
      setBusy(null);
    }
  }

  async function patchProfile(payload: Record<string, any>, successMsg: string) {
    setBusy(Object.keys(payload)[0]);
    try {
      const res = await fetch(`/api/admin/contractors/${contractorId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Update failed');
      showToast(successMsg);
      await onChanged();
    } catch (err: any) {
      showToast(err.message || 'Update failed', 'error');
    } finally {
      setBusy(null);
    }
  }

  const published = Boolean(profile.profile_published);

  return (
    <div className="space-y-5">
      <Card className="bg-lw-dark-card border-lw-dark-border text-white p-5">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-zinc-400 mb-4">Lifecycle</h4>
        <div className="flex flex-wrap gap-2">
          {profile.partner_status !== 'paused' && (
            <Button size="sm" variant="outline" disabled={!!busy} onClick={() => runStatusAction('pause', 'Pause this contractor? They will stop receiving referrals.')} className="border-amber-900 text-amber-400 hover:bg-amber-950/40">
              {busy === 'pause' ? <Loader2 className="h-3.5 w-3.5 mr-2 animate-spin" /> : <Pause className="h-3.5 w-3.5 mr-2" />} Pause
            </Button>
          )}
          {profile.partner_status !== 'active' && (
            <Button size="sm" variant="outline" disabled={!!busy} onClick={() => runStatusAction('activate', 'Activate this contractor?')} className="border-emerald-900 text-emerald-400 hover:bg-emerald-950/40">
              {busy === 'activate' ? <Loader2 className="h-3.5 w-3.5 mr-2 animate-spin" /> : <Play className="h-3.5 w-3.5 mr-2" />} Activate
            </Button>
          )}
          <Button size="sm" variant="outline" disabled={!!busy} onClick={() => runStatusAction('remove', 'Remove this contractor from the system? This cannot be easily undone.')} className="border-red-900 text-red-400 hover:bg-red-950/40">
            {busy === 'remove' ? <Loader2 className="h-3.5 w-3.5 mr-2 animate-spin" /> : <UserX className="h-3.5 w-3.5 mr-2" />} Remove
          </Button>
          <Button size="sm" variant="outline" disabled={!!busy} onClick={() => runStatusAction('toggle_emails')} className={(profile.notification_email ?? true) ? 'border-amber-900 text-amber-400 hover:bg-amber-950/40' : 'border-emerald-900 text-emerald-400 hover:bg-emerald-950/40'}>
            {busy === 'toggle_emails' ? <Loader2 className="h-3.5 w-3.5 mr-2 animate-spin" /> : (profile.notification_email ?? true) ? <BellOff className="h-3.5 w-3.5 mr-2" /> : <Bell className="h-3.5 w-3.5 mr-2" />}
            {(profile.notification_email ?? true) ? 'Disable Emails' : 'Enable Emails'}
          </Button>
        </div>
      </Card>

      <Card className="bg-lw-dark-card border-lw-dark-border text-white p-5 space-y-4">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-zinc-400">Visibility &amp; Standing</h4>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {published ? <Globe className="h-4 w-4 text-lw-rust" /> : <EyeOff className="h-4 w-4 text-zinc-500" />}
            <Label className="text-zinc-200">Profile Published</Label>
          </div>
          <Switch
            checked={published}
            disabled={!!busy}
            onCheckedChange={(checked) => patchProfile({ profile_published: checked }, checked ? 'Profile published' : 'Profile un-published')}
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-lw-rust" />
            <Label className="text-zinc-200">IronClad Certified</Label>
          </div>
          <Switch
            checked={!!profile.ironclad_certified}
            disabled={!!busy}
            onCheckedChange={(checked) => patchProfile({ ironclad_certified: checked }, checked ? 'Marked IronClad Compliant' : 'IronClad certification removed')}
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Star className="h-4 w-4 text-amber-500" />
            <Label className="text-zinc-200">Featured on Homepage</Label>
          </div>
          <Switch
            checked={!!profile.featured_on_homepage}
            disabled={!!busy}
            onCheckedChange={(checked) => patchProfile({ featured_on_homepage: checked }, checked ? 'Featured on homepage' : 'Removed from homepage')}
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Video className="h-4 w-4 text-lw-rust" />
            <Label className="text-zinc-200">Media Partner</Label>
          </div>
          <Switch
            checked={!!profile.is_media_partner}
            disabled={!!busy}
            onCheckedChange={(checked) => patchProfile({ is_media_partner: checked }, checked ? 'Marked as Media Partner' : 'Removed as Media Partner')}
          />
        </div>

        {profile.is_media_partner && (
          <div className="flex items-center gap-2 pt-1">
            <Label className="text-sm text-zinc-300">Elite quarterly session rate $</Label>
            <Input
              type="number"
              min={0}
              step="1"
              defaultValue={profile.media_quarterly_rate ?? ''}
              onBlur={(e) => patchProfile({ media_quarterly_rate: e.target.value === '' ? null : Number(e.target.value) }, 'Quarterly rate saved')}
              className="w-28 h-8 text-sm"
            />
          </div>
        )}
      </Card>

      <Card className="bg-lw-dark-card border-lw-dark-border text-white p-5">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-zinc-400 mb-2">Admin Notes</h4>
        <textarea
          defaultValue={profile.admin_notes || ''}
          onBlur={(e) => patchProfile({ admin_notes: e.target.value }, 'Notes saved')}
          rows={3}
          placeholder="Internal notes about this contractor (not visible to them)..."
          className="w-full resize-none rounded-lg border border-lw-dark-border bg-lw-dark-surface px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-lw-rust focus:outline-none"
        />
      </Card>
    </div>
  );
}
