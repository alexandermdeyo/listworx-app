'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { CircleCheck as CheckCircle2, Loader as Loader2, Mail } from 'lucide-react';

/**
 * "Request proof of insurance" on a public contractor profile. ListWorx emails the
 * contractor at the address on file (never shown here); the contractor replies to
 * the requester directly.
 */
const field = 'border-zinc-300 bg-white text-mkt-ink placeholder:text-zinc-400';

export default function ProofOfInsuranceRequestButton({
  contractorId,
  businessName,
}: {
  contractorId: string;
  businessName: string;
}) {
  const empty = { name: '', email: '', phone: '', message: '', company_website: '' };
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');

  function update(field: keyof typeof empty, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setState('sending');
    try {
      const res = await fetch('/api/proof-of-insurance-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contractorId, ...form }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'We couldn’t send your request. Please try again.');
      setState('sent');
    } catch (err: any) {
      setError(err.message || 'We couldn’t send your request. Please try again.');
      setState('idle');
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next && state === 'sent') {
          setForm(empty);
          setState('idle');
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outlineOrange" size="sm" className="mt-4 w-full">
          <Mail className="mr-2 h-4 w-4" />
          Request proof of insurance
        </Button>
      </DialogTrigger>
      <DialogContent className="border-zinc-200 bg-white text-mkt-ink sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Request proof of insurance</DialogTitle>
          <DialogDescription className="text-mkt-ink/70">
            We’ll ask {businessName} to send you their current certificate of insurance. It will come to you by email.
          </DialogDescription>
        </DialogHeader>

        {state === 'sent' ? (
          <div className="flex flex-col items-center gap-3 py-4 text-center">
            <CheckCircle2 className="h-10 w-10 text-emerald-600" />
            <p className="text-sm text-gray-700">Your request was sent. When {businessName} sends their documents, they’ll arrive at {form.email}.</p>
            <Button variant="outlineOrange" size="sm" onClick={() => setOpen(false)}>Close</Button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="poi-name">Your name</Label>
              <Input className={field} id="poi-name" required maxLength={100} value={form.name} onChange={(e) => update('name', e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="poi-email">Your email</Label>
              <Input className={field} id="poi-email" type="email" required maxLength={200} value={form.email} onChange={(e) => update('email', e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="poi-phone">Phone (optional)</Label>
              <Input className={field} id="poi-phone" type="tel" maxLength={40} value={form.phone} onChange={(e) => update('phone', e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="poi-message">Note (optional)</Label>
              <Textarea className={field} id="poi-message" rows={3} maxLength={1000} placeholder="For example, the project you’re planning" value={form.message} onChange={(e) => update('message', e.target.value)} />
            </div>
            {/* Hidden from people; bots fill it in. */}
            <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
              <label htmlFor="poi-company-website">Company website</label>
              <input id="poi-company-website" tabIndex={-1} autoComplete="off" value={form.company_website} onChange={(e) => update('company_website', e.target.value)} />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button type="submit" className="w-full" disabled={state === 'sending'}>
              {state === 'sending' ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Sending…</> : 'Send request'}
            </Button>
            <p className="text-center text-xs text-gray-500">Your name and email go only to this contractor.</p>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
