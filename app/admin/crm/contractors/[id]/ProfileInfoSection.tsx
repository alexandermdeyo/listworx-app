'use client';

import { useRef, useState } from 'react';
import { createClient } from '@/lib/supabase-browser';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Loader as Loader2, Upload, Trash, Image as ImageIcon } from 'lucide-react';
import { ownedMediaPath } from '@/lib/media-paths';

interface ProfileInfoSectionProps {
  contractorId: string;
  profile: Record<string, any>;
  counties: Array<{ id: string; name: string; state_code: string }>;
  allCounties: Array<{ id: string; name: string; state_code: string }>;
  trades: Array<{ id: string; name: string }>;
  allTrades: Array<{ id: string; name: string }>;
  onChanged: () => Promise<void> | void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

const SOCIAL_FIELDS = [
  { key: 'facebook_url', label: 'Facebook' },
  { key: 'instagram_url', label: 'Instagram' },
  { key: 'tiktok_url', label: 'TikTok' },
  { key: 'linkedin_url', label: 'LinkedIn' },
  { key: 'youtube_url', label: 'YouTube' },
  { key: 'google_business_url', label: 'Google Business Profile' },
  { key: 'google_review_url', label: 'Google Reviews Link' },
  { key: 'yelp_url', label: 'Yelp' },
  { key: 'bbb_url', label: 'BBB' },
] as const;

export default function ProfileInfoSection({ contractorId, profile, counties, allCounties, trades, allTrades, onChanged, showToast }: ProfileInfoSectionProps) {
  const [busy, setBusy] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    company_name: profile.company_name || '',
    owner_name: profile.owner_name || '',
    email: profile.email || '',
    phone: profile.phone || '',
    tagline: profile.tagline || '',
    business_description: profile.business_description || profile.bio || '',
    years_in_business: profile.years_in_business ?? '',
    website: profile.website || profile.business_website || '',
    show_phone_public: Boolean(profile.show_phone_public),
    show_email_public: Boolean(profile.show_email_public),
    ...SOCIAL_FIELDS.reduce((acc, f) => ({ ...acc, [f.key]: profile[f.key] || '' }), {} as Record<string, string>),
  });

  const [selectedCounties, setSelectedCounties] = useState<string[]>(counties.map((c) => c.id));
  const [selectedTrades, setSelectedTrades] = useState<string[]>(trades.map((t) => t.id));

  async function saveProfile() {
    setBusy('profile');
    try {
      const website = form.website.trim() ? (form.website.startsWith('http') ? form.website : `https://${form.website}`) : '';
      const res = await fetch(`/api/admin/contractors/${contractorId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          website: website || null,
          business_website: website || null,
          business_description: form.business_description || null,
          bio: form.business_description || null,
          years_in_business: form.years_in_business === '' ? null : Number(form.years_in_business),
          countyIds: selectedCounties,
          tradeIds: selectedTrades,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Save failed');
      showToast('Profile saved');
      await onChanged();
    } catch (err: any) {
      showToast(err.message || 'Save failed', 'error');
    } finally {
      setBusy(null);
    }
  }

  async function handleLogoUpload(file: File) {
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) return showToast('Only JPG, PNG, or WebP images are allowed', 'error');
    if (file.size > 5 * 1024 * 1024) return showToast('File must be under 5MB', 'error');

    setBusy('logo');
    try {
      const supabase = createClient();
      const ext = file.name.split('.').pop();
      const path = `contractor-logos/${contractorId}.${ext}`;
      const { error: uploadError } = await supabase.storage.from('logos').upload(path, file, { upsert: true, contentType: file.type });
      if (uploadError) throw uploadError;
      const { data: urlData } = supabase.storage.from('logos').getPublicUrl(path);
      const publicUrl = `${urlData.publicUrl}?t=${Date.now()}`;
      const { error: updateError } = await supabase.from('contractor_profiles').update({ logo_url: publicUrl }).eq('id', contractorId);
      if (updateError) throw updateError;
      showToast('Logo uploaded');
      await onChanged();
    } catch (err: any) {
      showToast(err.message || 'Logo upload failed', 'error');
    } finally {
      setBusy(null);
    }
  }

  async function handleLogoDelete() {
    if (!confirm('Delete this contractor logo?')) return;
    setBusy('logo');
    try {
      const supabase = createClient();
      const { error } = await supabase.from('contractor_profiles').update({ logo_url: null, featured_on_homepage: false }).eq('id', contractorId);
      if (error) throw error;
      showToast('Logo deleted');
      await onChanged();
    } catch (err: any) {
      showToast(err.message || 'Failed to delete logo', 'error');
    } finally {
      setBusy(null);
    }
  }

  async function handleProfilePhotoUpload(file: File) {
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) return showToast('Only JPG, PNG, or WebP images are allowed', 'error');
    if (file.size > 5 * 1024 * 1024) return showToast('File must be under 5MB', 'error');

    setBusy('photo');
    try {
      const supabase = createClient();
      const path = ownedMediaPath(profile.user_id, 'profile-photo', file.name);
      const { error: uploadError } = await supabase.storage.from('logos').upload(path, file, { upsert: true, contentType: file.type });
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from('logos').getPublicUrl(path);
      const { error: updateError } = await supabase.from('contractor_profiles').update({ profile_photo_url: data.publicUrl }).eq('id', contractorId);
      if (updateError) throw updateError;
      showToast('Profile photo uploaded');
      await onChanged();
    } catch (err: any) {
      showToast(err.message || 'Upload failed', 'error');
    } finally {
      setBusy(null);
    }
  }

  function toggleCounty(id: string) {
    setSelectedCounties((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
  }
  function toggleTrade(id: string) {
    setSelectedTrades((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]));
  }

  return (
    <div className="space-y-5">
      <Card className="bg-lw-dark-card border-lw-dark-border text-white p-5">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-zinc-400 mb-4">Logo &amp; Profile Photo</h4>
        <div className="flex flex-wrap gap-6">
          <div>
            <p className="text-xs text-zinc-400 mb-2">Logo</p>
            <div className="w-24 h-16 rounded-lg border border-lw-dark-border bg-lw-dark-surface overflow-hidden flex items-center justify-center mb-2">
              {profile.logo_url ? <img src={profile.logo_url} alt="Logo" className="max-w-full max-h-full object-contain" /> : <ImageIcon className="h-6 w-6 text-zinc-600" />}
            </div>
            <input ref={logoInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleLogoUpload(f); e.target.value = ''; }} />
            <div className="flex gap-1.5">
              <Button size="sm" variant="outline" onClick={() => logoInputRef.current?.click()} disabled={busy === 'logo'} className="h-7 text-xs">
                {busy === 'logo' ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Upload className="h-3 w-3 mr-1" />} {profile.logo_url ? 'Replace' : 'Upload'}
              </Button>
              {profile.logo_url && (
                <Button size="sm" variant="outline" onClick={handleLogoDelete} disabled={busy === 'logo'} className="h-7 text-xs border-red-900 text-red-400"><Trash className="h-3 w-3" /></Button>
              )}
            </div>
          </div>
          <div>
            <p className="text-xs text-zinc-400 mb-2">Profile Photo</p>
            <div className="w-16 h-16 rounded-full border border-lw-dark-border bg-lw-dark-surface overflow-hidden flex items-center justify-center mb-2">
              {profile.profile_photo_url ? <img src={profile.profile_photo_url} alt="Profile" className="w-full h-full object-cover" /> : <ImageIcon className="h-6 w-6 text-zinc-600" />}
            </div>
            <input ref={photoInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleProfilePhotoUpload(f); e.target.value = ''; }} />
            <Button size="sm" variant="outline" onClick={() => photoInputRef.current?.click()} disabled={busy === 'photo'} className="h-7 text-xs">
              {busy === 'photo' ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Upload className="h-3 w-3 mr-1" />} {profile.profile_photo_url ? 'Replace' : 'Upload'}
            </Button>
          </div>
        </div>
      </Card>

      <Card className="bg-lw-dark-card border-lw-dark-border text-white p-5 space-y-3">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-zinc-400">Business Info</h4>
        <div className="grid sm:grid-cols-2 gap-3">
          <div><Label className="text-xs text-zinc-300">Company Name</Label><Input value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} className="h-8 text-sm" /></div>
          <div><Label className="text-xs text-zinc-300">Owner Name</Label><Input value={form.owner_name} onChange={(e) => setForm({ ...form, owner_name: e.target.value })} className="h-8 text-sm" /></div>
          <div><Label className="text-xs text-zinc-300">Email</Label><Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="h-8 text-sm" /></div>
          <div><Label className="text-xs text-zinc-300">Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="h-8 text-sm" /></div>
          <div><Label className="text-xs text-zinc-300">Years in Business</Label><Input type="number" min={0} value={form.years_in_business} onChange={(e) => setForm({ ...form, years_in_business: e.target.value })} className="h-8 text-sm" /></div>
          <div><Label className="text-xs text-zinc-300">Website</Label><Input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className="h-8 text-sm" /></div>
        </div>
        <div><Label className="text-xs text-zinc-300">Tagline</Label><Input value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value.slice(0, 100) })} className="h-8 text-sm" /></div>
        <div><Label className="text-xs text-zinc-300">Bio / Business Description</Label><Textarea value={form.business_description} onChange={(e) => setForm({ ...form, business_description: e.target.value })} rows={3} className="text-sm" /></div>

        <div className="flex gap-6 pt-1">
          <div className="flex items-center gap-2"><Switch checked={form.show_phone_public} onCheckedChange={(c) => setForm({ ...form, show_phone_public: c })} /><Label className="text-sm text-zinc-300">Show phone publicly</Label></div>
          <div className="flex items-center gap-2"><Switch checked={form.show_email_public} onCheckedChange={(c) => setForm({ ...form, show_email_public: c })} /><Label className="text-sm text-zinc-300">Show email publicly</Label></div>
        </div>
      </Card>

      <Card className="bg-lw-dark-card border-lw-dark-border text-white p-5 space-y-3">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-zinc-400">Website &amp; Social Links</h4>
        <div className="grid sm:grid-cols-2 gap-3">
          {SOCIAL_FIELDS.map((f) => (
            <div key={f.key}>
              <Label className="text-xs text-zinc-300">{f.label}</Label>
              <Input value={(form as any)[f.key]} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} className="h-8 text-sm" placeholder="https://..." />
            </div>
          ))}
        </div>
      </Card>

      <Card className="bg-lw-dark-card border-lw-dark-border text-white p-5">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-zinc-400 mb-3">Trades</h4>
        <div className="flex flex-wrap gap-2">
          {allTrades.map((t) => (
            <button
              key={t.id}
              onClick={() => toggleTrade(t.id)}
              className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${selectedTrades.includes(t.id) ? 'bg-lw-rust/10 border-lw-rust/40 text-lw-rust' : 'bg-lw-dark-surface border-lw-dark-border text-zinc-400 hover:border-zinc-500'}`}
            >
              {t.name}
            </button>
          ))}
        </div>
      </Card>

      <Card className="bg-lw-dark-card border-lw-dark-border text-white p-5">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-zinc-400 mb-3">Counties Served</h4>
        <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto">
          {allCounties.map((c) => (
            <button
              key={c.id}
              onClick={() => toggleCounty(c.id)}
              className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${selectedCounties.includes(c.id) ? 'bg-lw-rust/10 border-lw-rust/40 text-lw-rust' : 'bg-lw-dark-surface border-lw-dark-border text-zinc-400 hover:border-zinc-500'}`}
            >
              {c.name}, {c.state_code}
            </button>
          ))}
        </div>
      </Card>

      <Button onClick={saveProfile} disabled={busy === 'profile'} className="text-white" style={{ backgroundColor: '#F26A21' }}>
        {busy === 'profile' ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null} Save Profile Info
      </Button>
    </div>
  );
}
