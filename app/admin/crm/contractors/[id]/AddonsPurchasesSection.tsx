'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader as Loader2, Plus, X, Pencil, Trash2 } from 'lucide-react';
import { ADDON_LIST, getAddonById } from '@/lib/tiers-config';

interface Purchase {
  id: string;
  purchase_type: string;
  item_name: string;
  quantity: number;
  price: number;
  status: string;
  purchased_at: string;
  notes?: string | null;
}

interface AddonsPurchasesSectionProps {
  contractorId: string;
  purchasedAddons: string[];
  purchases: Purchase[];
  onChanged: () => Promise<void> | void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

export default function AddonsPurchasesSection({ contractorId, purchasedAddons, purchases, onChanged, showToast }: AddonsPurchasesSectionProps) {
  const [busy, setBusy] = useState<string | null>(null);
  const [addonToAdd, setAddonToAdd] = useState('');

  const [editing, setEditing] = useState<Purchase | null>(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ purchase_type: '', item_name: '', quantity: 1, price: 0, status: 'pending', notes: '' });

  async function saveAddons(next: string[]) {
    setBusy('addons');
    try {
      const res = await fetch(`/api/admin/contractors/${contractorId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ purchasedAddons: next }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update add-ons');
      showToast('Add-ons updated');
      await onChanged();
      setAddonToAdd('');
    } catch (err: any) {
      showToast(err.message || 'Failed to update add-ons', 'error');
    } finally {
      setBusy(null);
    }
  }

  function openAdd() {
    setForm({ purchase_type: '', item_name: '', quantity: 1, price: 0, status: 'pending', notes: '' });
    setAdding(true);
    setEditing(null);
  }

  function openEdit(p: Purchase) {
    setForm({ purchase_type: p.purchase_type, item_name: p.item_name, quantity: p.quantity, price: p.price, status: p.status, notes: p.notes || '' });
    setEditing(p);
    setAdding(false);
  }

  async function savePurchase() {
    if (!form.purchase_type || !form.item_name) {
      showToast('Purchase type and item name are required', 'error');
      return;
    }
    setBusy('purchase-save');
    try {
      if (editing) {
        const res = await fetch('/api/admin/contractor-purchases', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ purchaseId: editing.id, contractorId, ...form }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to save purchase');
      } else {
        const res = await fetch('/api/admin/contractor-purchases', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contractorId, ...form }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to add purchase');
      }
      showToast('Purchase saved');
      setAdding(false);
      setEditing(null);
      await onChanged();
    } catch (err: any) {
      showToast(err.message || 'Failed to save purchase', 'error');
    } finally {
      setBusy(null);
    }
  }

  async function deletePurchase(id: string) {
    if (!confirm('Delete this purchase record?')) return;
    setBusy('purchase-delete-' + id);
    try {
      const res = await fetch(`/api/admin/contractor-purchases?purchaseId=${id}&contractorId=${contractorId}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete purchase');
      showToast('Purchase deleted');
      await onChanged();
    } catch (err: any) {
      showToast(err.message || 'Failed to delete purchase', 'error');
    } finally {
      setBusy(null);
    }
  }

  const availableAddons = ADDON_LIST.filter((a) => !purchasedAddons.includes(a.id));

  return (
    <div className="space-y-5">
      <Card className="bg-lw-dark-card border-lw-dark-border text-white p-5">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-zinc-400 mb-3">Add-ons (purchased_addons)</h4>
        <div className="flex flex-wrap gap-2 mb-4">
          {purchasedAddons.length === 0 && <p className="text-sm text-zinc-500">No add-ons.</p>}
          {purchasedAddons.map((id) => {
            const addon = getAddonById(id);
            return (
              <Badge key={id} variant="outline" className="text-xs gap-1.5 pr-1 text-zinc-300 border-lw-dark-border bg-lw-dark-surface">
                {addon?.name || id}
                <button onClick={() => saveAddons(purchasedAddons.filter((a) => a !== id))} disabled={!!busy} className="hover:text-red-400">
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-2">
          <Select value={addonToAdd} onValueChange={setAddonToAdd}>
            <SelectTrigger className="w-full sm:w-64 h-9 text-sm">
              <SelectValue placeholder="Select an add-on to grant..." />
            </SelectTrigger>
            <SelectContent>
              {availableAddons.map((a) => (
                <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button size="sm" disabled={!addonToAdd || !!busy} onClick={() => saveAddons([...purchasedAddons, addonToAdd])}>
            {busy === 'addons' ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Plus className="h-3.5 w-3.5 mr-1.5" />}
            Grant
          </Button>
        </div>
      </Card>

      <Card className="bg-lw-dark-card border-lw-dark-border text-white p-5">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-zinc-400">Purchases ({purchases.length})</h4>
          <Button size="sm" variant="outline" onClick={openAdd}>
            <Plus className="h-3.5 w-3.5 mr-1" /> Add
          </Button>
        </div>

        {purchases.length === 0 ? (
          <p className="text-sm text-zinc-500">No purchases recorded.</p>
        ) : (
          <div className="space-y-2">
            {purchases.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-3 p-3 rounded-lg border border-lw-dark-border text-sm">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-white truncate">{p.item_name}</span>
                    <Badge variant="outline" className="text-xs text-zinc-300 border-lw-dark-border bg-lw-dark-surface">{p.status}</Badge>
                  </div>
                  <p className="text-xs text-zinc-500">{p.purchase_type} · Qty {p.quantity} · ${Number(p.price).toFixed(2)}</p>
                </div>
                <div className="flex gap-1 flex-shrink-0">
                  <Button size="sm" variant="ghost" onClick={() => openEdit(p)} className="h-7 w-7 p-0"><Pencil className="h-3.5 w-3.5" /></Button>
                  <Button size="sm" variant="ghost" onClick={() => deletePurchase(p.id)} disabled={busy === 'purchase-delete-' + p.id} className="h-7 w-7 p-0 text-red-400 hover:text-red-300">
                    {busy === 'purchase-delete-' + p.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {(adding || editing) && (
          <div className="mt-4 p-4 rounded-lg border border-lw-dark-border bg-lw-dark-surface space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-zinc-400 mb-1 block">Purchase Type *</label>
                <Select value={form.purchase_type} onValueChange={(v) => setForm({ ...form, purchase_type: v })}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select type" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="badge">Badge</SelectItem>
                    <SelectItem value="decal">Decal</SelectItem>
                    <SelectItem value="marketing_kit">Marketing Kit</SelectItem>
                    <SelectItem value="business_cards">Business Cards</SelectItem>
                    <SelectItem value="yard_sign">Yard Sign</SelectItem>
                    <SelectItem value="vehicle_magnet">Vehicle Magnet</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs font-medium text-zinc-400 mb-1 block">Item Name *</label>
                <Input value={form.item_name} onChange={(e) => setForm({ ...form, item_name: e.target.value })} className="h-9 text-sm" />
              </div>
              <div>
                <label className="text-xs font-medium text-zinc-400 mb-1 block">Quantity</label>
                <Input type="number" min={1} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: parseInt(e.target.value) || 1 })} className="h-9 text-sm" />
              </div>
              <div>
                <label className="text-xs font-medium text-zinc-400 mb-1 block">Price ($)</label>
                <Input type="number" min={0} step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: parseFloat(e.target.value) || 0 })} className="h-9 text-sm" />
              </div>
              <div>
                <label className="text-xs font-medium text-zinc-400 mb-1 block">Status</label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="shipped">Shipped</SelectItem>
                    <SelectItem value="delivered">Delivered</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} placeholder="Notes" className="text-sm" />
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={savePurchase} disabled={busy === 'purchase-save'}>
                {busy === 'purchase-save' ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : null}
                {editing ? 'Save Changes' : 'Add Purchase'}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => { setAdding(false); setEditing(null); }}>Cancel</Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
