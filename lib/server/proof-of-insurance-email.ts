import { brandedEmail, detailRows, esc } from '@/lib/server/notify';
import type { ProofOfInsuranceInput } from '@/lib/proof-of-insurance';

/** Email to the contractor; sent with Reply-To set to the requester. */
export function proofOfInsuranceRequestEmail(input: {
  companyName?: string | null;
  ownerName?: string | null;
  request: ProofOfInsuranceInput;
}) {
  const businessName = input.companyName || 'your business';
  const firstName = String(input.ownerName || '').trim().split(/\s+/)[0];
  const html = brandedEmail({
    kicker: 'Proof of insurance request',
    title: 'A potential customer wants your certificate of insurance',
    preheader: `${input.request.name} found ${businessName} on ListWorx and is asking for proof of insurance.`,
    body:
      `<p style="margin:0 0 14px;">${firstName ? `Hi ${esc(firstName)},` : 'Hello,'}</p>` +
      `<p style="margin:0 0 14px;">${esc(input.request.name)} found <strong>${esc(businessName)}</strong> on ListWorx and is asking for a current certificate of insurance before hiring.</p>` +
      detailRows([
        ['Name', input.request.name],
        ['Email', input.request.email],
        ['Phone', input.request.phone],
        ['Message', input.request.message],
      ]) +
      `<p style="margin:16px 0 0;"><strong>Reply to this email</strong> (or use the button below) and attach your certificate. It goes straight to ${esc(input.request.name)}. Answering quickly is a great way to win the job.</p>` +
      `<p style="margin:14px 0 0;font-size:13px;color:#6B7686;">ListWorx didn’t share your email address with this person. They’ll only see it if you reply.</p>`,
    // One action only: answer the requester. The button opens a reply to them, same as hitting Reply.
    ctaLabel: `Reply to ${input.request.name}`,
    ctaHref: `mailto:${encodeURIComponent(input.request.email)}?subject=${encodeURIComponent(`Certificate of insurance from ${businessName}`)}`,
  });
  const text =
    `${input.request.name} found ${businessName} on ListWorx and is asking for a current certificate of insurance.\n\n` +
    `Name: ${input.request.name}\nEmail: ${input.request.email}\n${input.request.phone ? `Phone: ${input.request.phone}\n` : ''}${input.request.message ? `Message: ${input.request.message}\n` : ''}\n` +
    `Reply to this email and attach your certificate. Your reply goes straight to ${input.request.name}.\n` +
    `ListWorx didn't share your email address with this person.`;

  return { subject: `Proof of insurance request from ${input.request.name}`, html, text };
}
