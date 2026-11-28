import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { sendEmail } from '@/lib/send-email';
import { notifyAdmin, brandedEmail, detailRows, esc, BASE_URL } from '@/lib/server/notify';
import { QUESTIONS, READINESS_OPTIONS, scoreAnswers } from '@/lib/scorecard';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const clip = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n);

/**
 * POST /api/scorecard: public submission of the Contractor Business Growth Scorecard.
 * The score is always recomputed here from the answers, never taken from the browser.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Bots fill hidden fields; people never see this one.
    if (clip(body.company_website, 200)) return NextResponse.json({ ok: true });

    const name = clip(body.name, 120);
    const business = clip(body.business, 160);
    const email = clip(body.email, 200).toLowerCase();
    const phone = clip(body.phone, 40);
    const trade = clip(body.trade, 80);
    const county = clip(body.county, 80);
    const readiness = READINESS_OPTIONS.includes(body.readiness) ? (body.readiness as string) : '';
    const newsletter = body.newsletter === true;

    if (!name || !business || !EMAIL_REGEX.test(email)) {
      return NextResponse.json({ ok: false, error: 'Name, business name and a valid email are required.' }, { status: 400 });
    }

    const answers: Record<string, number> = {};
    for (const q of QUESTIONS) {
      const v = body.answers?.[q.id];
      if (typeof v === 'number') answers[q.id] = v;
    }
    const result = scoreAnswers(answers);
    if (!result.complete) {
      return NextResponse.json({ ok: false, error: 'Please answer every question.' }, { status: 400 });
    }

    const supabase = createSupabaseAdminClient();

    // Keep a record for follow-up. Best effort: the person still gets their results.
    const { error: insertError } = await supabase.from('scorecard_submissions').insert({
      name,
      business_name: business,
      email,
      phone: phone || null,
      trade: trade || null,
      county: county || null,
      readiness: readiness || null,
      answers,
      score_pct: result.pct,
      tier: result.tier.id,
      area_scores: Object.fromEntries(result.areas.map((a) => [a.area.id, a.pct])),
      newsletter_opt_in: newsletter,
    });
    if (insertError) console.error('[scorecard] could not save submission:', insertError.message);

    // Newsletter only with the box they ticked themselves.
    if (newsletter) {
      const { error: nlError } = await supabase
        .from('newsletter_subscribers')
        .insert({ email, name, source: 'scorecard' });
      if (nlError && nlError.code === '23505') {
        await supabase
          .from('newsletter_subscribers')
          .update({ active: true, unsubscribed_at: null })
          .eq('email', email)
          .eq('active', false);
      } else if (nlError) {
        console.error('[scorecard] newsletter signup failed:', nlError.message);
      }
    }

    const areaRows: Array<[string, unknown]> = result.areas.map((a) => [a.area.name, `${a.pct}%`]);
    const answerRows: Array<[string, unknown]> = QUESTIONS.map((q) => [q.text, q.options[answers[q.id]].label]);

    await Promise.allSettled([
      notifyAdmin(
        `📊 Scorecard: ${business} scored ${result.pct}% (${result.tier.label})`,
        brandedEmail({
          kicker: 'Admin alert',
          title: 'New Business Growth Scorecard',
          body:
            detailRows([
              ['Business', business],
              ['Name', name],
              ['Email', email],
              ['Phone', phone],
              ['Trade', trade],
              ['County', county],
              ['Ready to grow?', readiness],
              ['Score', `${result.pct}% · ${result.tier.label}`],
              ['Weakest areas', result.focus.map((f) => `${f.area.name} (${f.pct}%)`).join(', ')],
              ['Newsletter', newsletter ? 'Opted in' : 'No'],
            ]) +
            `<p style="margin:18px 0 6px;font-weight:700;color:#1A1A1A;">Area scores</p>` +
            detailRows(areaRows) +
            `<p style="margin:18px 0 6px;font-weight:700;color:#1A1A1A;">Their answers</p>` +
            detailRows(answerRows),
          ctaLabel: 'Open admin dashboard',
          ctaHref: `${BASE_URL}/admin/crm`,
        }),
        email,
      ),
      sendEmail({
        to: email,
        subject: `Your ListWorx Business Growth Scorecard: ${result.pct}%`,
        html: brandedEmail({
          kicker: 'Business Growth Scorecard',
          title: `${name.split(' ')[0]}, you scored ${result.pct}% · ${result.tier.label}`,
          body:
            `<p>${esc(result.tier.summary)}</p>` +
            detailRows(areaRows) +
            result.focus
              .map(
                (f) =>
                  `<p style="margin:20px 0 6px;font-weight:700;color:#1A1A1A;">Focus on: ${esc(f.area.name)}</p>` +
                  `<p style="margin:0 0 8px;">${esc(f.area.gap)}</p>` +
                  `<ul style="margin:0 0 8px;padding-left:18px;">${f.area.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` +
                  `<p style="margin:0;color:#666;"><strong style="color:#E85000;">How ListWorx helps:</strong> ${esc(f.area.listworx)}</p>`,
              )
              .join('') +
            `<p style="margin-top:22px;">Network membership is free. Questions? Reply to this email or call 615-362-4996.</p>`,
          ctaLabel: 'Join ListWorx Free',
          ctaHref: `${BASE_URL}/apply`,
        }),
      }),
    ]);

    return NextResponse.json({ ok: true, pct: result.pct });
  } catch (err: unknown) {
    console.error('[scorecard] submit failed', err);
    return NextResponse.json({ ok: false, error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
