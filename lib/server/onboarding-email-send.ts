import type { SupabaseClient } from '@supabase/supabase-js';
import { sendEmail } from '@/lib/send-email';
import { reminderLines } from '@/lib/onboarding-checklist';
import { getOnboardingRow, loadChecklists, updateOnboarding } from '@/lib/server/onboarding';
import { readDraft } from '@/lib/server/application-draft-store';
import { findUnfinishedSignups } from '@/lib/unfinished-signups';
import { finishApplicationEmail, setupReminderEmail, welcomeEmail } from '@/lib/server/onboarding-emails';

const REPLY_TO = 'adeyo@listworx.co';
const DAY = 24 * 60 * 60 * 1000;

/**
 * Email 1. Sent when a contractor submits his application. Sent once per profile
 * (contractor_onboarding.welcome_email_sent_at). Never throws.
 */
export async function sendWelcomeEmail(
  db: SupabaseClient<any>,
  input: { to: string; ownerName?: string | null; companyName?: string | null },
) {
  try {
    const to = input.to.trim();
    if (!to) return { status: 'skipped' as const };
    const { data: profile } = await db.from('contractor_profiles').select('id').ilike('email', to).limit(1).maybeSingle();
    if (profile?.id) {
      const row = await getOnboardingRow(db, profile.id);
      if (row?.welcome_email_sent_at) return { status: 'already_sent' as const };
    }
    const email = welcomeEmail({ ownerName: input.ownerName, companyName: input.companyName });
    await sendEmail({ to, subject: email.subject, html: email.html, text: email.text, replyTo: REPLY_TO });
    if (profile?.id) await updateOnboarding(db, profile.id, { welcome_email_sent_at: new Date().toISOString() });
    return { status: 'sent' as const };
  } catch (err: any) {
    console.error('[onboarding-email] welcome failed:', err?.message || err);
    return { status: 'failed' as const };
  }
}

/**
 * Email 2. Daily job. Sends once to each contractor who joined 7 to 14 days ago
 * and still has unfinished, unlocked checklist items. The 14-day cap means
 * contractors who joined long before this launched are not swept up.
 */
export async function sendDueSetupReminders(db: SupabaseClient<any>, now = new Date()) {
  const from = new Date(now.getTime() - 14 * DAY).toISOString();
  const to = new Date(now.getTime() - 7 * DAY).toISOString();
  const { data: profiles, error } = await db
    .from('contractor_profiles')
    .select('id, user_id, email, owner_name, partner_status, archived, created_at')
    .gte('created_at', from)
    .lte('created_at', to);
  if (error) throw error;
  const candidates = (profiles || []).filter(
    (p: any) => p.archived !== true && !['rejected', 'removed', 'suspended', 'cancelled'].includes(String(p.partner_status || '').toLowerCase()),
  );
  const checklists = await loadChecklists(db, candidates.map((p: any) => p.id));
  const { data: rows } = await db.from('contractor_onboarding').select('contractor_id, reminder_email_sent_at').in('contractor_id', candidates.map((p: any) => p.id));
  const alreadySent = new Set(((rows || []) as any[]).filter((r) => r.reminder_email_sent_at).map((r) => r.contractor_id));

  const results: Array<{ id: string; status: string }> = [];
  for (const p of candidates as any[]) {
    if (alreadySent.has(p.id)) continue;
    const checklist = checklists[p.id];
    const missing = checklist ? reminderLines(checklist) : [];
    if (!missing.length) continue;
    let address = String(p.email || '').trim();
    if (!address && p.user_id) {
      const { data: user } = await db.from('users').select('email').eq('id', p.user_id).maybeSingle();
      address = String(user?.email || '').trim();
    }
    if (!address) { results.push({ id: p.id, status: 'no_email' }); continue; }
    try {
      const email = setupReminderEmail({ ownerName: p.owner_name, missing });
      await sendEmail({ to: address, subject: email.subject, html: email.html, text: email.text, replyTo: REPLY_TO });
      await updateOnboarding(db, p.id, { reminder_email_sent_at: new Date().toISOString() });
      results.push({ id: p.id, status: 'sent' });
    } catch (err: any) {
      console.error(`[onboarding-email] reminder failed for ${p.id}:`, err?.message || err);
      results.push({ id: p.id, status: 'failed' });
    }
  }
  return { checked: candidates.length, results };
}


/**
 * "Finish your application". Daily job, sent once to each contractor login that is
 * 1 to 7 days old and has no application. OFF until the owner approves the copy:
 * it only runs when admin_settings has finish_application_email_enabled = true.
 */
export async function sendFinishApplicationEmails(db: SupabaseClient<any>, now = new Date()) {
  const { data: setting } = await db.from('admin_settings').select('value').eq('key', 'finish_application_email_enabled').maybeSingle();
  if (String(setting?.value) !== 'true') return { enabled: false, results: [] };

  const [users, apps, profiles] = await Promise.all([
    db
      .from('users')
      .select('id, role, name, email, phone, created_at')
      .in('role', ['CONTRACTOR'])
      .gte('created_at', new Date(now.getTime() - 7 * DAY).toISOString())
      .lte('created_at', new Date(now.getTime() - DAY).toISOString()),
    db.from('contractor_applications').select('email'),
    db.from('contractor_profiles').select('user_id'),
  ]);
  // If any list fails to load, stop: a partial list could email people who already applied.
  const failed = users.error || apps.error || profiles.error;
  if (failed) throw failed;

  const waiting = findUnfinishedSignups(
    (users.data || []) as any[],
    ((apps.data || []) as any[]).map((a) => a.email),
    ((profiles.data || []) as any[]).map((p) => p.user_id),
  );
  const results: Array<{ id: string; status: string }> = [];
  for (const person of waiting) {
    try {
      const { data: account, error: accountError } = await db.auth.admin.getUserById(person.id);
      if (accountError) throw accountError;
      if (!person.email || account.user?.app_metadata?.finish_application_email_sent_at) continue;
      const draft = await readDraft(db, person.id);
      // Account names are made from the email address, so only greet by a name they typed.
      const email = finishApplicationEmail({ ownerName: (draft?.form.first_name as string) || null, hasSavedAnswers: !!draft });
      // Marked first, so a failure can never turn into a repeat email every day.
      const { error: markError } = await db.auth.admin.updateUserById(person.id, {
        app_metadata: { ...(account.user?.app_metadata || {}), finish_application_email_sent_at: now.toISOString() },
      });
      if (markError) throw markError;
      await sendEmail({ to: person.email, subject: email.subject, html: email.html, text: email.text, replyTo: REPLY_TO });
      results.push({ id: person.id, status: 'sent' });
    } catch (err: any) {
      console.error(`[onboarding-email] finish-application failed for ${person.id}:`, err?.message || err);
      results.push({ id: person.id, status: 'failed' });
    }
  }
  return { enabled: true, results };
}
