import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { sendEmail } from '@/lib/send-email';
import { brandedEmail, detailRows, esc, BASE_URL } from '@/lib/server/notify';
import {
  POI_LIMITS,
  createRateLimiter,
  hasVerifiedInsurance,
  parseProofOfInsuranceRequest,
} from '@/lib/proof-of-insurance';

export const dynamic = 'force-dynamic';

const allow = createRateLimiter();
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

function createAdminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
}

const SENT = { ok: true, message: 'Your request was sent. The contractor will reply to you by email.' };

export async function POST(request: NextRequest) {
  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  // Honeypot: real people never fill the hidden field. Look successful, send nothing.
  if (typeof body?.company_website === 'string' && body.company_website.trim() !== '') {
    return NextResponse.json(SENT);
  }

  const parsed = parseProofOfInsuranceRequest(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const req = parsed.value;

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || request.headers.get('x-real-ip') || 'unknown';
  if (!allow(`ip:${ip}`, POI_LIMITS.perIpPerHour, HOUR) || !allow(`contractor:${req.contractorId}`, POI_LIMITS.perContractorPerDay, DAY)) {
    return NextResponse.json({ error: 'Too many requests. Please try again later.' }, { status: 429 });
  }

  const supabase = createAdminClient();
  const { data: profile } = await supabase
    .from('contractor_profiles')
    .select('id, company_name, owner_name, email, archived')
    .eq('id', req.contractorId)
    .maybeSingle();

  if (!profile || profile.archived || !profile.email) {
    return NextResponse.json({ error: 'This contractor can’t receive requests right now.' }, { status: 404 });
  }

  const { data: documents } = await supabase
    .from('contractor_documents')
    .select('document_type, status, expiration_date')
    .eq('contractor_id', profile.id);

  if (!hasVerifiedInsurance(documents || [])) {
    return NextResponse.json({ error: 'This contractor can’t receive requests right now.' }, { status: 404 });
  }

  const businessName = profile.company_name || 'your business';
  const firstName = String(profile.owner_name || '').trim().split(/\s+/)[0];
  const html = brandedEmail({
    kicker: 'Proof of insurance request',
    title: 'A potential customer wants your certificate of insurance',
    preheader: `${req.name} found ${businessName} on ListWorx and is asking for proof of insurance.`,
    body:
      `<p style="margin:0 0 14px;">${firstName ? `Hi ${esc(firstName)},` : 'Hello,'}</p>` +
      `<p style="margin:0 0 14px;">${esc(req.name)} found <strong>${esc(businessName)}</strong> on ListWorx and is asking for a current certificate of insurance before hiring.</p>` +
      detailRows([
        ['Name', req.name],
        ['Email', req.email],
        ['Phone', req.phone],
        ['Message', req.message],
      ]) +
      `<p style="margin:16px 0 0;"><strong>Just hit Reply</strong> and attach your certificate. Your reply goes straight to ${esc(req.name)}. Answering quickly is a great way to win the job.</p>` +
      `<p style="margin:14px 0 0;font-size:13px;color:#6B7686;">ListWorx didn’t share your email address with this person. They’ll only see it if you reply.</p>`,
    ctaLabel: 'Open your dashboard',
    ctaHref: `${BASE_URL}/contractor-dashboard`,
  });
  const text =
    `${req.name} found ${businessName} on ListWorx and is asking for a current certificate of insurance.\n\n` +
    `Name: ${req.name}\nEmail: ${req.email}\n${req.phone ? `Phone: ${req.phone}\n` : ''}${req.message ? `Message: ${req.message}\n` : ''}\n` +
    `Reply to this email and attach your certificate. Your reply goes straight to ${req.name}.\n` +
    `ListWorx didn't share your email address with this person.`;

  try {
    await sendEmail({
      to: profile.email,
      subject: `Proof of insurance request from ${req.name}`,
      html,
      text,
      replyTo: req.email,
    });
  } catch (error) {
    console.error('[proof-of-insurance-request] send failed', error);
    return NextResponse.json({ error: 'We couldn’t send your request. Please try again in a few minutes.' }, { status: 502 });
  }

  return NextResponse.json(SENT);
}
