'use client';

import { useEffect, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase-browser';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader as Loader2 } from 'lucide-react';

interface AuditEntry {
  id: string;
  action: string;
  changes: Record<string, any>;
  created_at: string;
  admin_email?: string;
}

export default function ActivityLogSection({ contractorId }: { contractorId: string }) {
  const supabaseRef = useRef(createClient());
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contractorId]);

  async function load() {
    setLoading(true);
    try {
      const supabase = supabaseRef.current;
      const { data } = await supabase
        .from('audit_logs')
        .select('*')
        .eq('record_id', contractorId)
        .order('created_at', { ascending: false })
        .limit(100);

      const rows = data || [];
      const enriched = await Promise.all(
        rows.map(async (log: AuditEntry) => {
          const adminId = log.changes?.admin_id;
          if (!adminId) return log;
          const { data: u } = await supabase.from('users').select('email').eq('id', adminId).maybeSingle();
          return { ...log, admin_email: u?.email };
        })
      );
      setLogs(enriched);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="bg-lw-dark-card border-lw-dark-border text-white p-5">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-zinc-400 mb-4">Every admin change to this contractor</h4>
      {loading ? (
        <div className="flex items-center gap-2 text-sm text-zinc-400"><Loader2 className="h-4 w-4 animate-spin" /> Loading...</div>
      ) : logs.length === 0 ? (
        <p className="text-sm text-zinc-400">No recorded admin activity yet.</p>
      ) : (
        <div className="divide-y divide-lw-dark-border">
          {logs.map((log) => (
            <div key={log.id} className="py-3 first:pt-0 last:pb-0">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Badge variant="outline" className="text-xs capitalize text-zinc-300 border-lw-dark-border bg-lw-dark-surface">{log.action.replace(/_/g, ' ')}</Badge>
                  {log.admin_email && <span className="text-xs text-zinc-400 ml-2">by {log.admin_email}</span>}
                  {log.changes && Object.keys(log.changes).length > 0 && (
                    <p className="text-xs text-zinc-400 mt-1 break-all">{JSON.stringify(log.changes)}</p>
                  )}
                </div>
                <p className="text-xs text-zinc-400 flex-shrink-0">{new Date(log.created_at).toLocaleString()}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
