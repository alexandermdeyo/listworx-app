'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { onboardingRequest } from './SetupChecklist';
import { CircleCheck as CheckCircle2, Loader as Loader2 } from 'lucide-react';

/** "Are these right?" under the contractor's trades and service areas (setup checklist item). */
export default function TradesConfirm({ canEditApplication }: { canEditApplication: boolean }) {
  const [confirmed, setConfirmed] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    onboardingRequest('GET')
      .then((c) => setConfirmed(Boolean(c.items.find((i) => i.id === 'trades-confirmed')?.complete)))
      .catch(() => setConfirmed(false));
  }, []);

  async function confirm() {
    setSaving(true);
    setError('');
    try {
      const c = await onboardingRequest('POST', 'confirm_trades');
      setConfirmed(Boolean(c.items.find((i) => i.id === 'trades-confirmed')?.complete));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  if (confirmed === null) return null;

  return (
    <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm">
      {confirmed ? (
        <p className="flex items-center gap-2 font-medium text-emerald-700">
          <CheckCircle2 className="h-4 w-4" /> You confirmed your trades and service area.
        </p>
      ) : (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-gray-700">Are your trades and service areas above correct? They decide which job requests you’re matched to.</p>
          <Button size="sm" onClick={confirm} disabled={saving} className="flex-shrink-0 bg-lw-rust text-white hover:bg-lw-rust-hover">
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Yes, these are correct
          </Button>
        </div>
      )}
      <p className="mt-2 text-xs text-gray-500">
        Need a change?{' '}
        {canEditApplication ? 'Update them in Settings, under Edit Application.' : <>Email <a className="font-semibold text-lw-rust" href="mailto:adeyo@listworx.co">adeyo@listworx.co</a> and we’ll update them for you.</>}
      </p>
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}
