import { brandedEmail, detailRows, esc } from '@/lib/server/notify';
import type { ProofOfInsuranceInput } from '@/lib/proof-of-insurance';

/** Email to the contractor. The button opens his private page to pick which documents to send. */
export function proofOfInsuranceRequestEmail(input: {
  companyName?: string | null;
  ownerName?: string | null;
  request: ProofOfInsuranceInput;
  /** Private, single-use link to the document picker. */
  sendUrl: string;
}) {
  const businessName = input.companyName || 'your business';
  const firstName = String(input.ownerName || '').trim().split(/\s+/)[0];
  const name = input.request.name;
  const html = brandedEmail({
    kicker: 'Proof of insurance request',
    title: 'A potential customer wants your certificate of insurance',
    preheader: `${name} found ${businessName} on ListWorx and is asking for proof of insurance.`,
    body:
      `<p style="margin:0 0 14px;">${firstName ? `Hi ${esc(firstName)},` : 'Hello,'}</p>` +
      `<p style="margin:0 0 14px;">${esc(name)} found <strong>${esc(businessName)}</strong> on ListWorx and is asking for a current certificate of insurance before hiring.</p>` +
      detailRows([
        ['Name', name],
        ['Email', input.request.email],
        ['Phone', input.request.phone],
        ['Message', input.request.message],
      ]) +
      `<p style="margin:16px 0 0;"><strong>No scanning needed.</strong> Tap the button, check the documents you want to send from the ones already on file with ListWorx, and we’ll email them to ${esc(name)} for you. Answering quickly is a great way to win the job.</p>` +
      `<p style="margin:14px 0 0;font-size:13px;color:#6B7686;">This link is just for you. It works once and expires in 7 days. ListWorx hasn’t shared your email address with ${esc(name)}.</p>`,
    ctaLabel: `Choose documents to send`,
    ctaHref: input.sendUrl,
  });
  const text =
    `${name} found ${businessName} on ListWorx and is asking for a current certificate of insurance.\n\n` +
    `Name: ${name}\nEmail: ${input.request.email}\n${input.request.phone ? `Phone: ${input.request.phone}\n` : ''}${input.request.message ? `Message: ${input.request.message}\n` : ''}\n` +
    `Choose which documents to send (no scanning needed, they're already on file):\n${input.sendUrl}\n\n` +
    `This link is just for you. It works once and expires in 7 days.`;
  return { subject: `Proof of insurance request from ${name}`, html, text };
}

/** Email to the requester, with the documents the contractor picked attached. Reply-To is the contractor. */
export function sharedDocumentsEmail(input: {
  companyName?: string | null;
  requesterName: string;
  documentLabels: string[];
  profileUrl: string;
}) {
  const businessName = input.companyName || 'Your contractor';
  const firstName = input.requesterName.trim().split(/\s+/)[0];
  const list = input.documentLabels.map((l) => `<li style="margin:0 0 4px;">${esc(l)}</li>`).join('');
  const html = brandedEmail({
    kicker: 'Documents you requested',
    title: `${businessName} sent their documents`,
    preheader: `${businessName} sent the documents you asked for. They’re attached.`,
    body:
      `<p style="margin:0 0 14px;">${firstName ? `Hi ${esc(firstName)},` : 'Hello,'}</p>` +
      `<p style="margin:0 0 10px;"><strong>${esc(businessName)}</strong> sent the documents you asked for. They’re attached to this email:</p>` +
      `<ul style="margin:0 0 14px;padding-left:20px;">${list}</ul>` +
      `<p style="margin:0 0 14px;">Have a question? Just reply to this email and it goes straight to ${esc(businessName)}.</p>` +
      `<p style="margin:0;font-size:13px;color:#6B7686;">ListWorx reviews contractors’ licenses and insurance documents when they join, but we don’t confirm coverage with insurance companies. For a big job, it’s smart to call the insurer listed on the certificate.</p>`,
    ctaLabel: `View ${businessName} on ListWorx`,
    ctaHref: input.profileUrl,
  });
  const text =
    `${businessName} sent the documents you asked for. They're attached:\n` +
    input.documentLabels.map((l) => `- ${l}`).join('\n') +
    `\n\nHave a question? Reply to this email and it goes straight to ${businessName}.\n` +
    `View their profile: ${input.profileUrl}`;
  return { subject: `Documents from ${businessName}`, html, text };
}
