import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { newsletterEmailHtml, sendNewsletterBatch } from '@/lib/newsletter';
import { welcomeEmail } from '@/lib/newsletter-welcome';
import { normalizeNewsletterRole } from '@/lib/newsletter-roles';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Sends the role's welcome email once per subscriber. welcome_sent_at is
 * claimed before sending so a double submit can't send two; it is released
 * if the send fails so the next signup attempt can try again.
 */
async function sendWelcomeOnce(supabase: ReturnType<typeof createSupabaseAdminClient>, email: string) {
  const { data: claimed } = await supabase
    .from('newsletter_subscribers')
    .update({ welcome_sent_at: new Date().toISOString() })
    .eq('email', email)
    .eq('active', true)
    .is('welcome_sent_at', null)
    .not('role', 'is', null)
    .select('email, name, role, unsubscribe_token');
  const row = claimed?.[0];
  const role = normalizeNewsletterRole(row?.role);
  if (!row || !role) return false;
  try {
    const w = welcomeEmail(role, row.name);
    await sendNewsletterBatch([
      { to: row.email, subject: w.subject, html: newsletterEmailHtml({ bodyHtml: w.bodyHtml, previewText: w.subject, unsubscribeToken: row.unsubscribe_token }) },
    ]);
    return true;
  } catch (err) {
    console.error('[newsletter] welcome email failed:', err);
    await supabase.from('newsletter_subscribers').update({ welcome_sent_at: null }).eq('email', row.email);
    return false;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, name, source, role: rawRole } = body as { email?: string; name?: string; source?: string; role?: string };
    // Role tags the subscriber so each issue and welcome email uses the right version.
    const role = normalizeNewsletterRole(rawRole);

    if (!email || !EMAIL_REGEX.test(email)) {
      return NextResponse.json({ ok: false, error: 'A valid email address is required.' }, { status: 400 });
    }

    const supabase = createSupabaseAdminClient();
    const normalized = email.trim().toLowerCase();
    const cleanName = typeof name === 'string' ? name.trim().slice(0, 80) || null : null;

    const { error } = await supabase
      .from('newsletter_subscribers')
      .insert({ email: normalized, name: cleanName, source: String(source || 'website').slice(0, 60), role });

    let alreadySubscribed = false;
    if (error) {
      // Postgres unique violation code: already on the list. Re-activate if they had unsubscribed.
      if (error.code !== '23505') return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
      alreadySubscribed = true;
      const updates: Record<string, unknown> = { active: true, unsubscribed_at: null };
      if (role) updates.role = role;
      if (cleanName) updates.name = cleanName;
      await supabase.from('newsletter_subscribers').update(updates).eq('email', normalized);
    }

    const welcomed = await sendWelcomeOnce(supabase, normalized);
    return NextResponse.json({ ok: true, alreadySubscribed, welcomed });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message || 'Internal server error' }, { status: 500 });
  }
}
