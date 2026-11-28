import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import {
  BASE_URL, C, button, card, checklist, corsHeaders, details, esc, isServiceRole, json, link, p, sectionTitle,
  sendEmail, shell, small, strong,
} from './brand.ts';

// Contractor-facing emails (plus the admin "new application" alert).
// Server-only: deployed with verify_jwt = true and only the service-role key may call it.
// Copy rules: no street address, no invented numbers, and IronClad Certification is
// earned through review. It is never part of a plan or promised in these emails.

interface EmailRequest {
  type:
    | 'application_received' | 'application_approved' | 'application_declined'
    | 'subscription_confirmation' | 'subscription_activated_welcome' | 'payment_failed' | 'subscription_suspended'
    | 'addon_purchase_confirmation' | 'admin_new_application' | 'invoice' | 'referral_notification';
  to: string;
  contractorName: string;
  companyName?: string;
  reason?: string;
  tierName?: string;
  isAnnual?: boolean;
  benefits?: string[];
  amountDue?: string;
  retryDate?: string;
  addonName?: string;
  addonDescription?: string;
  limitations?: string;
  email?: string;
  phone?: string;
  serviceArea?: string;
  invoiceNumber?: string;
  amount?: string;
  paidAt?: string;
  invoicePdfUrl?: string;
  applicationId?: string;
}

// Keep in step with MEMBERSHIP_PLANS in lib/membership/benefits.ts.
const PLAN_HIGHLIGHTS: Record<string, string[]> = {
  network: ['Contractor profile', 'Equal referral eligibility', 'IronClad Standards participation', 'Basic AI Toolkit', 'Basic educational resources'],
  growth: ['Everything in Network', 'Advanced business manuals and templates', 'Marketing templates and content resources', '5% off ListWorx Media Services'],
  business_pro: ['Everything in Growth', '2 custom branded social posts per month', 'Full Flyer Builder', '10% off ListWorx Media Services'],
};

function planId(tierName?: string): string | null {
  const n = String(tierName || '').trim().toLowerCase();
  if (n.includes('business pro')) return 'business_pro';
  if (n.includes('growth')) return 'growth';
  if (n.includes('network')) return 'network';
  return null;
}

const EQUAL_REFERRALS = 'Every plan has the same referral eligibility. A paid plan never buys referral priority, approval or IronClad Certification.';

const IRONCLAD_BASICS = [
  'Respond to every ListWorx referral within 24 hours',
  'Provide written estimates within 48 hours of the site visit',
  'Keep any license and insurance your trade requires current',
  'Communicate professionally and leave clean job sites',
];

const CONTRACTOR_LINKS: Array<[string, string]> = [['Your dashboard', `${BASE_URL}/contractor-dashboard`], ['IronClad Standards', `${BASE_URL}/ironclad`]];
const ADMIN_LINKS: Array<[string, string]> = [['Admin dashboard', `${BASE_URL}/admin`], ['Applications', `${BASE_URL}/admin/crm/applications`]];

const contactLine = () => small(`Questions? Reply to this email or reach Alex at ${link('adeyo@listworx.co', 'mailto:adeyo@listworx.co')} or 615-362-4996.`);

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 200, headers: corsHeaders });
  if (!isServiceRole(req)) return json({ error: 'Forbidden' }, 403);

  try {
    const r: EmailRequest = await req.json();
    const name = esc(r.contractorName || 'there');
    const company = esc(r.companyName || 'your business');
    const dashboard = `${BASE_URL}/contractor-dashboard`;
    let subject = '';
    let html = '';
    let text = '';

    switch (r.type) {
      case 'application_received': {
        subject = 'We received your ListWorx application';
        html = shell({
          kicker: 'Application received',
          title: 'Thanks for applying',
          preheader: 'We are reviewing your application and will be in touch within 2 to 3 business days.',
          body: `${p(`Hi ${name}, thanks for applying to join the ListWorx contractor network with ${strong(r.companyName || 'your business')}. We will review your application and get back to you within 2 to 3 business days.`)}
${sectionTitle('What we review')}
${checklist(['Licensing and insurance, where your trade requires them', 'Your business details and service history', 'Fit with the IronClad Standards'])}
${card({ eyebrow: 'Documents can wait', title: 'No uploads needed to apply', inner: 'Some trades do not require a license or insurance. If yours does, we will follow up with you about what we need. You can add documents any time from your dashboard.' })}
${contactLine()}`,
          buttons: button('Go to your dashboard', dashboard),
          links: CONTRACTOR_LINKS,
        });
        text = `Thanks for applying\n\nHi ${r.contractorName},\n\nWe received your application for ${r.companyName || 'your business'} and will get back to you within 2 to 3 business days.\n\nWhat we review: licensing and insurance where your trade requires them, your business details and service history, and fit with the IronClad Standards.\n\nNo uploads are needed to apply. If your trade requires a license or insurance, we will follow up with you.\n\nDashboard: ${dashboard}\n\nThe ListWorx Team`;
        break;
      }

      case 'application_approved': {
        const signIn = `${BASE_URL}/contractor-portal?email=${encodeURIComponent(r.to)}&redirect=${encodeURIComponent('/contractor-dashboard')}`;
        subject = "You're approved. Sign in and choose your plan";
        html = shell({
          kicker: 'Application approved',
          title: "You're approved",
          preheader: 'Sign in to your dashboard and choose your membership to get started.',
          body: `${p(`Congratulations, ${name}. ${strong(r.companyName || 'Your business')} has been approved to join the ListWorx contractor network.`)}
${card({ tone: 'success', eyebrow: 'Next step', title: 'Choose your membership', inner: `${p('Sign in to your dashboard and pick a plan. Network is free with no credit card. Growth and Business Pro add business resources and member pricing on ListWorx Media Services.')}<p style="margin:0;">${esc(EQUAL_REFERRALS)}</p>` })}
${sectionTitle('Every plan includes')}
${checklist(PLAN_HIGHLIGHTS.network.map(esc))}
${sectionTitle('What we ask of every member')}
${checklist(IRONCLAD_BASICS.map(esc))}
${small(`Button not working? Copy this link: ${link(signIn, signIn)}`)}
${contactLine()}`,
          buttons: button('Sign in to your dashboard', signIn),
          links: CONTRACTOR_LINKS,
        });
        text = `You're approved\n\nCongratulations, ${r.contractorName}. ${r.companyName || 'Your business'} has been approved to join the ListWorx contractor network.\n\nSign in and choose your plan. Network is free with no credit card. Growth and Business Pro add business resources and member pricing on ListWorx Media Services.\n\n${EQUAL_REFERRALS}\n\nSign in: ${signIn}\n\nThe ListWorx Team`;
        break;
      }

      case 'application_declined': {
        subject = 'An update on your ListWorx application';
        html = shell({
          kicker: 'Application update',
          title: 'About your application',
          preheader: 'An update on your ListWorx contractor application.',
          body: `${p(`Hi ${name}, thank you for your interest in joining ListWorx. After reviewing your application, we are not able to approve it at this time.`)}
${r.reason ? card({ tone: 'warn', eyebrow: 'Reason', inner: esc(r.reason) }) : ''}
${sectionTitle('What you can do')}
${checklist([`Contact us at ${link('adeyo@listworx.co', 'mailto:adeyo@listworx.co')} if you have questions`, 'Apply again once the items above are addressed', 'Ask us for a second review'])}
${small('We appreciate your interest and wish you well. If things change, we would be glad to hear from you again.')}`,
          ironclad: false,
          links: [['IronClad Standards', `${BASE_URL}/ironclad`]],
        });
        text = `About your application\n\nHi ${r.contractorName},\n\nAfter reviewing your application, we are not able to approve it at this time.\n\n${r.reason ? `Reason: ${r.reason}\n\n` : ''}Questions? adeyo@listworx.co\n\nThe ListWorx Team`;
        break;
      }

      case 'subscription_activated_welcome':
      case 'subscription_confirmation': {
        const tier = r.tierName || 'ListWorx';
        const id = planId(r.tierName);
        const perks = id ? PLAN_HIGHLIGHTS[id] : (r.benefits || []);
        const isWelcome = r.type === 'subscription_activated_welcome';
        subject = isWelcome ? `Welcome to ListWorx ${tier}` : `Your ListWorx ${tier} membership is active`;
        html = shell({
          kicker: isWelcome ? 'Welcome to the network' : 'Membership active',
          title: isWelcome ? `Welcome to ${tier}` : `${tier} is active`,
          preheader: `Your ${tier} membership is active.`,
          body: `${p(`Hi ${name}, your ${strong(tier)} membership for ${company} is active.`)}
${isWelcome ? '' : details([['Plan', esc(tier)], ['Billing', r.isAnnual === undefined ? '' : r.isAnnual ? 'Annual' : 'Monthly'], ['Status', `<span style="color:${C.success};font-weight:700;">Active</span>`]])}
${perks.length ? `${sectionTitle(`Your ${tier} membership includes`)}${checklist(perks.map(esc))}` : ''}
${sectionTitle('Get set up')}
${checklist(['Fill in your service counties and trades', 'Add your logo and project photos to your profile', 'Keep your phone and email current so referrals can reach you'])}
${card({ eyebrow: 'IronClad Standards', inner: `${checklist(IRONCLAD_BASICS.map(esc))}<p style="margin:10px 0 0;font-size:13px;color:${C.muted};">IronClad Certification is earned through a separate review. It is not part of any plan.</p>` })}
${contactLine()}`,
          buttons: button('Go to your dashboard', dashboard),
          links: CONTRACTOR_LINKS,
        });
        text = `${isWelcome ? `Welcome to ${tier}` : `${tier} is active`}\n\nHi ${r.contractorName},\n\nYour ${tier} membership for ${r.companyName || 'your business'} is active.\n\n${perks.length ? `Included:\n${perks.map((b) => `- ${b}`).join('\n')}\n\n` : ''}IronClad Certification is earned through a separate review. It is not part of any plan.\n\nDashboard: ${dashboard}\n\nThe ListWorx Team`;
        break;
      }

      case 'payment_failed': {
        const amount = r.amountDue ? `$${String(r.amountDue).replace(/^\$/, '')}` : '';
        subject = 'Action needed: your ListWorx payment did not go through';
        html = shell({
          kicker: 'Billing',
          title: "Your payment didn't go through",
          preheader: 'Update your payment method to keep your paid member resources.',
          body: `${p(`Hi ${name}, we could not process the payment for your ListWorx membership. Please update your payment method to keep your paid member resources.`)}
${details([['Amount due', esc(amount)], ['Next attempt', esc(r.retryDate || '')]])}
${small(`Think this is a mistake? Email ${link('billing@listworx.co', 'mailto:billing@listworx.co')}.`)}`,
          buttons: button('Update payment method', `${BASE_URL}/billing`),
          ironclad: false,
          links: CONTRACTOR_LINKS,
        });
        text = `Your payment didn't go through\n\nHi ${r.contractorName},\n\nWe could not process the payment for your ListWorx membership.${amount ? ` Amount due: ${amount}.` : ''}\n\nUpdate your payment method: ${BASE_URL}/billing\n\nThe ListWorx Team`;
        break;
      }

      case 'subscription_suspended': {
        subject = 'Your ListWorx membership is paused';
        html = shell({
          kicker: 'Membership paused',
          title: 'Your membership is paused',
          preheader: 'Your ListWorx membership has been paused.',
          body: `${p(`Hi ${name}, your ListWorx membership for ${company} has been paused.`)}
${r.reason ? card({ tone: 'warn', eyebrow: 'Reason', inner: esc(r.reason) }) : ''}
${sectionTitle('While paused')}
${checklist(['You will not receive new referrals', 'Your profile is hidden from the contractor directory'])}
${sectionTitle('To reactivate')}
${checklist(['Take care of the reason noted above', `Contact us at ${link('adeyo@listworx.co', 'mailto:adeyo@listworx.co')}`, 'Update your payment method if that applies'])}`,
          buttons: button('Go to billing', `${BASE_URL}/billing`),
          ironclad: false,
          links: CONTRACTOR_LINKS,
        });
        text = `Your membership is paused\n\nHi ${r.contractorName},\n\nYour ListWorx membership has been paused. While paused you will not receive new referrals and your profile is hidden.\n\n${r.reason ? `Reason: ${r.reason}\n\n` : ''}Questions? adeyo@listworx.co\n\nThe ListWorx Team`;
        break;
      }

      case 'addon_purchase_confirmation': {
        const addon = r.addonName || 'Your add-on';
        subject = `Add-on active: ${addon}`;
        html = shell({
          kicker: 'Add-on active',
          title: `${addon} is active`,
          preheader: `${addon} is now active on your account.`,
          body: `${p(`Hi ${name}, your purchase of ${strong(addon)} is confirmed and active.`)}
${r.addonDescription ? card({ eyebrow: 'What it includes', inner: esc(r.addonDescription) }) : ''}
${r.limitations ? card({ tone: 'warn', eyebrow: 'Good to know', inner: esc(r.limitations) }) : ''}
${contactLine()}`,
          buttons: button('Manage add-ons', `${BASE_URL}/billing`),
          ironclad: false,
          links: CONTRACTOR_LINKS,
        });
        text = `${addon} is active\n\nHi ${r.contractorName},\n\nYour purchase of ${addon} is confirmed and active.\n\n${r.addonDescription || ''}\n\nManage add-ons: ${BASE_URL}/billing\n\nThe ListWorx Team`;
        break;
      }

      case 'admin_new_application': {
        const review = `${BASE_URL}/admin/crm/applications`;
        subject = `New contractor application: ${r.companyName || r.contractorName}`;
        html = shell({
          kicker: 'Admin alert',
          title: 'New contractor application',
          preheader: `${r.companyName || r.contractorName} applied to join ListWorx.`,
          body: details([
            ['Company', esc(r.companyName)],
            ['Contact', name],
            ['Email', r.email ? link(r.email, `mailto:${r.email}`) : ''],
            ['Phone', r.phone ? link(r.phone, `tel:${r.phone}`) : ''],
            ['Service area', esc(r.serviceArea || 'Not specified')],
          ]),
          buttons: button('Review application', review),
          ironclad: false,
          links: ADMIN_LINKS,
        });
        text = `New contractor application\n\nCompany: ${r.companyName}\nContact: ${r.contractorName}\nEmail: ${r.email}\nPhone: ${r.phone}\nService area: ${r.serviceArea || 'Not specified'}\n\nReview: ${review}`;
        break;
      }

      case 'invoice': {
        subject = `Payment received: invoice ${r.invoiceNumber || ''}`.trim();
        html = shell({
          kicker: 'Payment received',
          title: 'Thanks, your payment went through',
          preheader: `Invoice ${r.invoiceNumber || ''} is paid.`,
          body: `${p(`Hi ${name}, thank you. Your payment has been processed.`)}
${details([['Invoice', esc(r.invoiceNumber)], ['Amount paid', r.amount ? `$${esc(String(r.amount).replace(/^\$/, ''))}` : ''], ['Date', esc(r.paidAt)], ['Company', esc(r.companyName)]])}`,
          buttons: (r.invoicePdfUrl ? button('Download invoice PDF', r.invoicePdfUrl) : '') + button('View all invoices', `${BASE_URL}/billing`, r.invoicePdfUrl ? 'outline' : 'primary'),
          ironclad: false,
          links: CONTRACTOR_LINKS,
        });
        text = `Payment received\n\nHi ${r.contractorName},\n\nInvoice: ${r.invoiceNumber}\nAmount: $${r.amount}\nDate: ${r.paidAt}\n\n${r.invoicePdfUrl ? `Invoice PDF: ${r.invoicePdfUrl}\n` : ''}All invoices: ${BASE_URL}/billing\n\nThe ListWorx Team`;
        break;
      }

      case 'referral_notification': {
        // Owner rule (2026-11-12): no job, requestor, trade or location details.
        subject = 'ListWorx Has Referred You!';
        html = shell({
          kicker: 'New referral',
          title: 'ListWorx Has Referred You!',
          preheader: 'Be ready for a possible call, text, or email.',
          body: `${p(`Hi ${name},`)}
${p('ListWorx has referred your business to a homeowner or property professional.')}
${p('They have received your contact information and may contact you directly.')}
${card({ tone: 'navy', eyebrow: 'Be ready', inner: 'Please be ready for a possible call, text, or email.' })}
${p('Thank you for being part of ListWorx.')}
${contactLine()}`,
          buttons: button('View your dashboard', dashboard),
          links: CONTRACTOR_LINKS,
        });
        text = `ListWorx Has Referred You!\n\nHi ${r.contractorName},\n\nListWorx has referred your business to a homeowner or property professional.\n\nThey have received your contact information and may contact you directly.\n\nPlease be ready for a possible call, text, or email.\n\nThank you for being part of ListWorx.\n\nDashboard: ${dashboard}\n\nThe ListWorx Team`;
        break;
      }

      default:
        throw new Error(`Unknown email type: ${(r as { type?: string }).type}`);
    }

    return json(await sendEmail(r.to, subject, html, text));
  } catch (error) {
    console.error('send-contractor-email error:', error);
    return json({ error: (error as Error).message }, 500);
  }
});
