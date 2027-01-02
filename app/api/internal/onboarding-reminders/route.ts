import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { internalJobSecretMatches } from '@/lib/internal-job-secret';
import { sendDueSetupReminders, sendFinishApplicationEmails } from '@/lib/server/onboarding-email-send';

export const dynamic = 'force-dynamic';

/**
 * POST /api/internal/onboarding-reminders  (header: x-job-secret)
 * Called once a day by the Netlify scheduled function onboarding-reminders.
 * Sends onboarding Email 2 to contractors who joined 7 to 14 days ago and
 * still have unfinished setup items.
 */
export async function POST(request: NextRequest) {
  if (!internalJobSecretMatches('onboarding-reminders', request.headers.get('x-job-secret'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const db = createSupabaseAdminClient();
    const result = await sendDueSetupReminders(db);
    const finishApplication = await sendFinishApplicationEmails(db);
    return NextResponse.json({ ...result, finishApplication });
  } catch (err: any) {
    console.error('[onboarding-reminders] run failed:', err);
    return NextResponse.json({ error: err?.message || 'failed' }, { status: 500 });
  }
}
