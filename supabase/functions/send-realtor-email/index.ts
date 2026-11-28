import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import {
  BASE_URL, C, FONT, button, card, checklist, corsHeaders, details, esc, isServiceRole, json, link, p, sectionTitle,
  sendEmail, shell, small, strong,
} from './brand.ts';

// Requestor-facing emails (realtors, homeowners, property managers) plus the
// admin alert for new requests and website messages.
// Server-only: deployed with verify_jwt = true and only the service-role key may call it.
// Only contractors an admin has certified get the IronClad Certified label.

type Contractor = {
  name: string;
  company: string;
  phone: string;
  email: string;
  website?: string;
  bio?: string;
  logoUrl?: string | null;
  profileUrl?: string;
  specialties: string[];
  ironcladCertified?: boolean;
};

interface EmailRequest {
  type: 'requestor_welcome' | 'job_submission' | 'contractor_match' | 'quality_assurance' | 'admin_new_job_request';
  to: string;
  realtorName: string;
  role?: string;
  clientName?: string;
  clientEmail?: string;
  clientPhone?: string;
  propertyAddress?: string;
  services?: string[];
  contractors?: Contractor[];
  companyName?: string;
  jobRequestId?: string;
  matchedContractors?: number;
  feedbackToken?: string;
}

const REQUESTOR_LINKS: Array<[string, string]> = [
  ['My requests', `${BASE_URL}/requestor-dashboard`],
  ['Find contractors', `${BASE_URL}/contractors`],
  ['IronClad Standards', `${BASE_URL}/ironclad`],
];
const ADMIN_LINKS: Array<[string, string]> = [['Job requests', `${BASE_URL}/admin/crm/job-requests`], ['Contractors', `${BASE_URL}/admin/crm/contractors`]];

const STANDARDS_NOTE =
  'Contractors referred through ListWorx have agreed to follow the IronClad Standards. Only contractors marked IronClad Certified have been individually certified by ListWorx. ListWorx makes the referral but is not a party to any service agreement.';

const contactLine = () => small(`Questions? Reply to this email or reach us at ${link('adeyo@listworx.co', 'mailto:adeyo@listworx.co')}.`);

function safeUrl(u?: string | null): string {
  return u && /^https?:\/\//i.test(u) ? u : '';
}

function contractorCard(c: Contractor, index: number, total: number): string {
  const logo = safeUrl(c.logoUrl);
  const initial = esc((c.company || '?').charAt(0).toUpperCase());
  const logoBlock = logo
    ? `<img src="${esc(logo)}" alt="${esc(c.company)}" width="56" height="56" style="display:block;width:56px;height:56px;border-radius:10px;object-fit:contain;background:#FFFFFF;border:1px solid ${C.line};">`
    : `<div style="width:56px;height:56px;border-radius:10px;background:${C.navy};text-align:center;line-height:56px;font-family:${FONT};font-size:24px;font-weight:800;color:#FFFFFF;">${initial}</div>`;
  const row = (label: string, value: string) =>
    `<tr><td style="padding:5px 0;width:84px;vertical-align:top;font-family:${FONT};font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:${C.muted};">${label}</td><td style="padding:5px 0;font-family:${FONT};font-size:15px;">${value}</td></tr>`;
  const website = safeUrl(c.website);
  const profile = safeUrl(c.profileUrl);
  const tags = (c.specialties || []).slice(0, 4)
    .map((s) => `<span style="display:inline-block;background:${C.mist};border:1px solid ${C.line};color:${C.text};font-family:${FONT};font-size:12px;font-weight:600;padding:3px 10px;border-radius:20px;margin:2px 4px 2px 0;">${esc(s)}</span>`)
    .join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;border:1px solid ${C.line};border-radius:12px;border-collapse:separate;overflow:hidden;">
<tr><td style="background:${C.mist};padding:18px 20px;border-bottom:1px solid ${C.line};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td width="72" valign="middle">${logoBlock}</td>
<td valign="middle" style="font-family:${FONT};">
<p style="margin:0 0 4px;font-size:11px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:${C.orange};">Referral ${index + 1} of ${total}</p>
<p style="margin:0 0 2px;font-size:19px;font-weight:800;line-height:1.25;color:${C.ink};">${esc(c.company)}</p>
<p style="margin:0;font-size:13px;color:${C.muted};">${esc(c.name)}</p>
${c.ironcladCertified === true ? `<p style="margin:6px 0 0;"><span style="display:inline-block;background:${C.navy};color:#FFFFFF;font-family:${FONT};font-size:11px;font-weight:700;letter-spacing:.04em;padding:3px 10px;border-radius:20px;">IronClad Certified</span></p>` : ''}
</td></tr></table>
</td></tr>
<tr><td style="padding:16px 20px;background:#FFFFFF;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${c.phone ? row('Phone', link(c.phone, `tel:${c.phone}`)) : ''}
${c.email ? row('Email', link(c.email, `mailto:${c.email}`)) : ''}
${website ? row('Website', link(website.replace(/^https?:\/\//i, ''), website)) : ''}
${profile ? row('Profile', link('View on ListWorx →', profile)) : ''}
</table>
${c.bio ? `<p style="margin:12px 0 0;padding-top:12px;border-top:1px solid ${C.line};font-family:${FONT};font-size:14px;line-height:1.6;color:${C.text};">${esc(c.bio)}</p>` : ''}
${tags ? `<div style="margin-top:12px;padding-top:12px;border-top:1px solid ${C.line};">${tags}</div>` : ''}
</td></tr></table>`;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 200, headers: corsHeaders });
  if (!isServiceRole(req)) return json({ error: 'Forbidden' }, 403);

  try {
    const r: EmailRequest = await req.json();
    const name = esc(r.realtorName || 'there');
    let subject = '';
    let html = '';
    let text = '';

    switch (r.type) {
      // job_submission is the old name the signup route used for this welcome.
      case 'requestor_welcome':
      case 'job_submission': {
        const request = `${BASE_URL}/request`;
        subject = 'Welcome to ListWorx';
        html = shell({
          kicker: 'Account ready',
          title: 'Welcome to ListWorx',
          preheader: 'Your account is ready. Request a contractor whenever you need one.',
          body: `${p(`Hi ${name}, your ListWorx account is ready${r.role && r.role !== 'Member' ? ` as a ${esc(r.role)}` : ''}. Whenever you need a contractor, send us a request and we will refer contractors from our network.`)}
${sectionTitle('How it works')}
${checklist([
  `${strong('Tell us what you need.')} Share the property and the work.`,
  `${strong('Get your referrals.')} We email you contractors from the network with their contact details.`,
  `${strong('You reach out.')} Contact whoever you prefer. No commitment and no pressure.`,
])}
${card({ eyebrow: 'IronClad Standards', inner: esc(STANDARDS_NOTE) })}
${contactLine()}`,
          buttons: button('Request a contractor', request) + button('My requests', `${BASE_URL}/requestor-dashboard`, 'outline'),
          links: REQUESTOR_LINKS,
        });
        text = `Welcome to ListWorx\n\nHi ${r.realtorName},\n\nYour ListWorx account is ready. Whenever you need a contractor, send us a request and we will refer contractors from our network.\n\nRequest a contractor: ${request}\n\n${STANDARDS_NOTE}\n\nThe ListWorx Team`;
        break;
      }

      case 'contractor_match': {
        const list = r.contractors || [];
        const count = list.length;
        const plural = count === 1 ? '' : 's';
        subject = `Your ListWorx referrals: ${count} contractor${plural}`;
        html = shell({
          kicker: 'Your referrals',
          title: count ? `Your ${count} contractor referral${plural}` : 'We are working on your request',
          preheader: count ? 'Review your referrals and contact whoever you prefer.' : 'Our team will follow up with you directly.',
          body: `${p(`Hi ${name}, here ${count === 1 ? 'is your referral' : 'are your referrals'} for ${strong(r.propertyAddress || 'your request')}.${count ? ' Contact whoever you prefer. It is entirely your choice.' : ''}`)}
${details([['Services', esc((r.services || []).join(', '))]])}
${count
  ? `${p('Each contractor has been told about this referral and may expect to hear from you.', C.muted)}${sectionTitle(`Your referral${plural}`)}${list.map((c, i) => contractorCard(c, i, count)).join('')}`
  : card({ tone: 'warn', inner: 'We did not find a match for this request yet. Our team has been notified and will follow up with you directly.' })}
${small(esc(STANDARDS_NOTE))}
${contactLine()}`,
          buttons: button('View my requests', `${BASE_URL}/requestor-dashboard`),
          links: REQUESTOR_LINKS,
        });
        text = `Your contractor referrals\n\nHi ${r.realtorName},\n\nHere ${count === 1 ? 'is your referral' : 'are your referrals'} for ${r.propertyAddress || 'your request'}.\n\n${list.map((c, i) => `Referral ${i + 1} of ${count}\n${c.company}\nContact: ${c.name}\nPhone: ${c.phone}\nEmail: ${c.email}\n${c.website ? `Website: ${c.website}\n` : ''}${c.ironcladCertified === true ? 'IronClad Certified\n' : ''}${c.specialties?.length ? `Specialties: ${c.specialties.join(', ')}` : ''}`).join('\n\n') || 'No match yet. Our team will follow up with you directly.'}\n\n${STANDARDS_NOTE}\n\nThe ListWorx Team`;
        break;
      }

      case 'quality_assurance': {
        const feedback = `${BASE_URL}/feedback/${encodeURIComponent(r.feedbackToken || '')}`;
        subject = 'How did the work go?';
        html = shell({
          kicker: 'Quick feedback',
          title: 'How did the work go?',
          preheader: 'Tell us how it went. It takes about 2 minutes.',
          body: `${p(`Hi ${name}, we hope the work at ${strong(r.propertyAddress || 'your property')}${r.companyName ? ` with ${strong(r.companyName)}` : ''} went well.`)}
${p('Your feedback takes about 2 minutes and helps us decide which contractors stay in the ListWorx network.')}
${card({ tone: 'warn', eyebrow: 'Something go wrong?', inner: `Missed appointments, surprise pricing or unprofessional conduct are IronClad Standards violations. ${link('Tell us directly →', 'mailto:adeyo@listworx.co')}` })}
${small(`Button not working? Copy this link: ${link(feedback, feedback)}`)}`,
          buttons: button('Leave feedback', feedback),
          links: REQUESTOR_LINKS,
        });
        text = `How did the work go?\n\nHi ${r.realtorName},\n\nWe hope the work at ${r.propertyAddress || 'your property'}${r.companyName ? ` with ${r.companyName}` : ''} went well. Leave feedback (about 2 minutes):\n${feedback}\n\nIf something went wrong, email adeyo@listworx.co.\n\nThe ListWorx Team`;
        break;
      }

      case 'admin_new_job_request': {
        const isJob = (r.services || []).length > 0;
        subject = isJob ? `New job request: ${r.propertyAddress || ''}`.trim() : `New website message from ${r.realtorName}`;
        html = shell({
          kicker: 'Admin alert',
          title: isJob ? 'New job request' : 'New website message',
          preheader: isJob ? `${r.matchedContractors || 0} contractors matched.` : `From ${r.realtorName}.`,
          body: `${details([
            ['Name', esc(r.clientName || r.realtorName)],
            ['Email', r.clientEmail ? link(r.clientEmail, `mailto:${r.clientEmail}`) : ''],
            ['Phone', r.clientPhone && /\d/.test(r.clientPhone) ? link(r.clientPhone, `tel:${r.clientPhone}`) : esc(r.clientPhone)],
            [isJob ? 'Property' : 'Message', esc(r.propertyAddress)],
            ['Services', esc((r.services || []).join(', '))],
            ['Matched contractors', isJob ? String(r.matchedContractors || 0) : ''],
          ])}
${isJob ? small('The requestor has been sent their referrals.') : ''}`,
          buttons: button(isJob ? 'Open job requests' : 'Open admin dashboard', isJob ? `${BASE_URL}/admin/crm/job-requests` : `${BASE_URL}/admin`),
          ironclad: false,
          links: ADMIN_LINKS,
        });
        text = `${isJob ? 'New job request' : 'New website message'}\n\nName: ${r.clientName || r.realtorName}\nEmail: ${r.clientEmail}\nPhone: ${r.clientPhone}\n${isJob ? 'Property' : 'Message'}: ${r.propertyAddress}\n${isJob ? `Services: ${(r.services || []).join(', ')}\nMatched contractors: ${r.matchedContractors || 0}` : ''}`;
        break;
      }

      default:
        throw new Error(`Unknown email type: ${(r as { type?: string }).type}`);
    }

    return json(await sendEmail(r.to, subject, html, text));
  } catch (error) {
    console.error('send-realtor-email error:', error);
    return json({ error: (error as Error).message }, 500);
  }
});
