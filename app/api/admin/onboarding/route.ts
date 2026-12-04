import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { requireAdminRequest } from '@/lib/server/require-admin';
import { loadChecklists } from '@/lib/server/onboarding';

export const dynamic = 'force-dynamic';

/** GET ?ids=a,b,c -> each contractor's setup checklist percent and missing items. */
export async function GET(request: NextRequest) {
  if (!(await requireAdminRequest(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const ids = (request.nextUrl.searchParams.get('ids') || '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 500);
  const checklists = await loadChecklists(createSupabaseAdminClient(), ids);
  const summary: Record<string, { percent: number; allComplete: boolean; missing: string[] }> = {};
  for (const [id, c] of Object.entries(checklists)) {
    summary[id] = {
      percent: c.percent,
      allComplete: c.allComplete,
      missing: c.missingItems.map((i) =>
        i.locked ? `${i.label} (after approval)` : i.missing.length ? `${i.label}: ${i.missing.join(', ')}` : i.label
      ),
    };
  }
  return NextResponse.json({ checklists: summary });
}
