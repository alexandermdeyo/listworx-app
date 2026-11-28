import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { sendEmail } from '@/lib/send-email';
import {
  notifyAdmin,
  brandedEmail,
  detailRows,
  emailBars,
  emailCard,
  emailChecklist,
  esc,
  BASE_URL,
  EMAIL_COLORS as C,
} from '@/lib/server/notify';
import { AREAS, QUESTIONS, READINESS_OPTIONS, scoreAnswers } from '@/lib/scorecard';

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

    const focusIds = new Set(result.focus.map((f) => f.area.id));
    const bars = emailBars(result.areas.map((a) => ({ label: a.area.name, pct: a.pct, highlight: focusIds.has(a.area.id) })));
    const firstName = name.split(' ')[0];

    const scoreBlock = emailCard({
      tone: 'navy',
      inner: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td width="120" valign="middle" style="font-size:52px;font-weight:800;line-height:1;color:${C.orange};">${result.pct}<span style="font-size:20px;color:#FFFFFF;">%</span></td>
<td valign="middle" style="padding-left:12px;"><p style="margin:0 0 4px;font-size:11px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:${C.orange};">Your level</p>
<p style="margin:0 0 6px;font-size:22px;font-weight:800;color:#FFFFFF;">${esc(result.tier.label)}</p>
<p style="margin:0;font-size:14px;line-height:1.55;color:#D7DEE8;">${esc(result.tier.summary)}</p></td></tr></table>`,
    });

    const focusCards = result.focus
      .map((f, i) =>
        emailCard({
          tone: 'white',
          eyebrow: `Focus area ${i + 1} · ${f.pct}%`,
          title: f.area.name,
          inner:
            `<p style="margin:0 0 10px;">${esc(f.area.gap)}</p>` +
            emailChecklist(f.area.steps) +
            `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px;"><tr><td style="background:#FEF1E9;border-left:4px solid ${C.orange};border-radius:6px;padding:12px 14px;font-size:14px;line-height:1.55;color:${C.ink};"><strong style="color:${C.orange};">How ListWorx helps:</strong> ${esc(f.area.listworx)}</td></tr></table>`,
        }),
      )
      .join('');

    const answersByArea = AREAS.map((area) =>
      emailCard({
        tone: 'white',
        eyebrow: `${area.name} · ${result.areas.find((a) => a.area.id === area.id)!.pct}%`,
        inner: QUESTIONS.filter((q) => q.area === area.id)
          .map(
            (q) =>
              `<p style="margin:0 0 2px;font-size:13px;color:${C.muted};">${esc(q.text)}</p><p style="margin:0 0 12px;font-size:15px;font-weight:700;color:${C.ink};">${esc(q.options[answers[q.id]].label)}</p>`,
          )
          .join(''),
      }),
    ).join('');

    await Promise.allSettled([
      notifyAdmin(
        `📊 Scorecard: ${business} scored ${result.pct}% (${result.tier.label})`,
        brandedEmail({
          kicker: 'Admin alert · Business Growth Scorecard',
          title: `${business} scored ${result.pct}%`,
          preheader: `${name} · ${result.tier.label} · weakest: ${result.focus.map((f) => f.area.name).join(', ')}`,
          ironclad: false,
          body:
            `<p style="margin:0 0 6px;">A contractor just finished the scorecard. Here's who they are and where they struggle, so you can follow up.</p>` +
            detailRows([
              ['Business', business],
              ['Name', name],
              ['Email', email],
              ['Phone', phone],
              ['Trade', trade],
              ['County', county],
              ['Ready to grow?', readiness],
              ['Level', `${result.pct}% · ${result.tier.label}`],
              ['Weakest areas', result.focus.map((f) => `${f.area.name} (${f.pct}%)`).join(', ')],
              ['Newsletter', newsletter ? 'Opted in' : 'No'],
            ]) +
            emailCard({ eyebrow: 'Area scores', title: 'Where they stand', inner: bars }) +
            `<p style="margin:22px 0 0;font-size:12px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:${C.orange};">Their answers</p>` +
            answersByArea,
          ctaLabel: `Email ${firstName}`,
          ctaHref: `mailto:${email}?subject=${encodeURIComponent('Your ListWorx Business Growth Scorecard')}`,
          secondaryCtaLabel: 'Open admin dashboard',
          secondaryCtaHref: `${BASE_URL}/admin/crm`,
        }),
        email,
      ),
      sendEmail({
        to: email,
        subject: `Your ListWorx Business Growth Scorecard: ${result.pct}%`,
        html: brandedEmail({
          kicker: 'Business Growth Scorecard',
          title: `${firstName}, here's your score`,
          preheader: `You scored ${result.pct}% (${result.tier.label}). Here's what to work on first.`,
          body:
            `<p style="margin:0;">Thanks for taking the ListWorx Business Growth Scorecard. Your score is based only on your own answers.</p>` +
            scoreBlock +
            emailCard({ eyebrow: 'Your six areas', title: 'How each part of your business scored', inner: bars }) +
            `<p style="margin:26px 0 4px;font-size:12px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:${C.orange};">Your action plan</p>` +
            `<p style="margin:0;font-size:20px;font-weight:800;color:${C.ink};">Start with these two.</p>` +
            focusCards +
            `<p style="margin:22px 0 0;">Network membership is free, and every member gets equal consideration for referrals. Questions? Reply to this email or call Alex at 615-362-4996.</p>`,
          ctaLabel: 'Join ListWorx Free',
          ctaHref: `${BASE_URL}/apply`,
          secondaryCtaLabel: 'See How It Works',
          secondaryCtaHref: `${BASE_URL}/contractors`,
        }),
      }),
    ]);

    return NextResponse.json({ ok: true, pct: result.pct });
  } catch (err: unknown) {
    console.error('[scorecard] submit failed', err);
    return NextResponse.json({ ok: false, error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
