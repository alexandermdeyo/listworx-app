import { brandedEmail, emailButton, emailCard, esc, BASE_URL } from '@/lib/server/notify';

// Onboarding Step 4: the three contractor onboarding emails. Copy approved by the owner
// before any of them is switched on. Rules: no task lists in the welcome; the reminder
// lists only his own missing items; no email ever offers or implies emailing documents
// (license and insurance only ever come in through the dashboard Documents upload).

const DASHBOARD = () => `${BASE_URL.replace(/\/$/, '')}/contractor-dashboard`;

export const SIGN_OFF_TEXT = 'Alex Deyo\nFounder and Owner, ListWorx';

function signOff() {
  return `<p style="margin:26px 0 0;">Alex Deyo<br><span style="color:#5A6575;">Founder and Owner, ListWorx</span></p>`;
}

function firstNameOf(name?: string | null) {
  return String(name || '').trim().split(/\s+/)[0] || '';
}

function hello(name?: string | null) {
  const first = firstNameOf(name);
  return first ? `Hi ${esc(first)},` : 'Hi there,';
}

/** Email 1: sent once when a contractor joins (submits his application). */
export function welcomeEmail(input: { ownerName?: string | null; companyName?: string | null }) {
  const company = String(input.companyName || '').trim();
  const first = firstNameOf(input.ownerName);
  const subject = first ? `Welcome to ListWorx, ${first}` : 'Welcome to ListWorx';
  const body =
    `<p style="margin:0 0 14px;">${hello(input.ownerName)}</p>` +
    `<p style="margin:0 0 14px;">Thank you for joining ListWorx. I'm glad ${company ? `<strong>${esc(company)}</strong>` : 'your business'} is here. We're reviewing your application now, and you'll hear from us within 2 to 3 business days.</p>` +
    `<p style="margin:0 0 14px;">Your next step is finishing your profile setup in your dashboard. The setup checklist at the top of your dashboard shows what's left, and a short tour walks you through everything the first time you sign in.</p>` +
    `<div style="margin:22px 0 4px;">${emailButton('Open my dashboard', DASHBOARD())}</div>` +
    `<p style="margin:18px 0 0;">Questions? Just reply. Your reply comes straight to me.</p>` +
    signOff();
  const html = brandedEmail({ kicker: 'Welcome', title: 'Welcome to ListWorx', preheader: 'Your next step is finishing your profile setup in your dashboard.', body });
  const text =
    `${first ? `Hi ${first},` : 'Hi there,'}\n\n` +
    `Thank you for joining ListWorx. I'm glad ${company || 'your business'} is here. We're reviewing your application now, and you'll hear from us within 2 to 3 business days.\n\n` +
    `Your next step is finishing your profile setup in your dashboard. The setup checklist at the top of your dashboard shows what's left, and a short tour walks you through everything the first time you sign in.\n\n` +
    `Open my dashboard: ${DASHBOARD()}\n\nQuestions? Just reply. Your reply comes straight to me.\n\n${SIGN_OFF_TEXT}`;
  return { subject, html, text };
}

/** Email 2: sent once, 7 days after joining, only while the checklist is incomplete. */
export function setupReminderEmail(input: { ownerName?: string | null; missing: string[] }) {
  const items = input.missing.map((m) => `<li style="margin:0 0 6px;">${esc(m)}</li>`).join('');
  const body =
    `<p style="margin:0 0 14px;">${hello(input.ownerName)}</p>` +
    `<p style="margin:0 0 10px;">Your ListWorx profile still needs:</p>` +
    `<ul style="margin:0 0 18px;padding-left:20px;">${items}</ul>` +
    `<div style="margin:22px 0 4px;">${emailButton('Finish my profile', DASHBOARD())}</div>` +
    signOff();
  const html = brandedEmail({ kicker: 'Profile setup', title: 'A few things left on your profile', preheader: `Still needed: ${input.missing.join(', ')}`, body, ironclad: false });
  const text =
    `${firstNameOf(input.ownerName) ? `Hi ${firstNameOf(input.ownerName)},` : 'Hi there,'}\n\nYour ListWorx profile still needs:\n` +
    input.missing.map((m) => `- ${m}`).join('\n') +
    `\n\nFinish my profile: ${DASHBOARD()}\n\n${SIGN_OFF_TEXT}`;
  return { subject: 'A few things left on your ListWorx profile', html, text };
}

/** Sent once, about a day after someone makes a contractor login but doesn't submit the application. */
export function finishApplicationEmail(input: { ownerName?: string | null; hasSavedAnswers: boolean }) {
  const first = firstNameOf(input.ownerName);
  const link = `${BASE_URL.replace(/\/$/, '')}/apply`;
  const where = input.hasSavedAnswers
    ? "Your answers are saved, so you can pick up right where you left off."
    : 'It takes about 10 minutes, and your answers save as you go.';
  const body =
    `<p style="margin:0 0 14px;">${hello(input.ownerName)}</p>` +
    `<p style="margin:0 0 14px;">You started joining ListWorx, but I don't have your application yet. ${where}</p>` +
    `<p style="margin:0 0 14px;">Network membership is free. No credit card, no per-lead fees.</p>` +
    `<div style="margin:22px 0 4px;">${emailButton('Finish my application', link)}</div>` +
    `<p style="margin:18px 0 0;">Did something on the page trip you up? Just reply and tell me. It comes straight to me.</p>` +
    signOff();
  const html = brandedEmail({ kicker: 'Your application', title: 'Finish your ListWorx application', preheader: where, body, ironclad: false });
  const text =
    `${first ? `Hi ${first},` : 'Hi there,'}\n\nYou started joining ListWorx, but I don't have your application yet. ${where}\n\n` +
    `Network membership is free. No credit card, no per-lead fees.\n\nFinish my application: ${link}\n\n` +
    `Did something on the page trip you up? Just reply and tell me. It comes straight to me.\n\n${SIGN_OFF_TEXT}`;
  return { subject: 'Finish your ListWorx application', html, text };
}

/** Email 3: sent once when the owner approves him and he becomes an active member. */
export function verifiedEmail(input: { ownerName?: string | null; companyName?: string | null; logoMissing: boolean }) {
  const company = String(input.companyName || '').trim();
  const steps = [
    'Sign in to your dashboard and open <strong>My Profile</strong>.',
    'Find the <strong>Website Badge</strong> section and tap <strong>Copy snippet</strong>.',
    'On your website, add an "HTML" or "Embed" block to your footer or About page and paste the code in. Wix, Squarespace, GoDaddy and WordPress all have one.',
    'Check the badge box on your setup checklist once it\'s up.',
  ];
  const body =
    `<p style="margin:0 0 14px;">${hello(input.ownerName)}</p>` +
    `<p style="margin:0 0 14px;">Good news: I've reviewed ${company ? `<strong>${esc(company)}</strong>` : 'your business'} and you're approved. You're now a verified member of the ListWorx network.</p>` +
    emailCard({
      eyebrow: 'How referrals reach you',
      inner:
        `<p style="margin:0 0 10px;">When a homeowner or realtor needs your trade in your area, ListWorx matches their request with no more than 3 contractors and gives them your contact info. You'll get an email that you were referred, so watch for their call.</p>` +
        `<p style="margin:0;"><strong>The IronClad Standards ask you to respond within 24 hours.</strong></p>`,
    }) +
    `<p style="margin:22px 0 8px;font-weight:800;color:#152235;">Add your Website Badge</p>` +
    `<p style="margin:0 0 10px;">The Website Badge section in your dashboard has a code you copy and paste onto your own website. It shows the IronClad Standards shield and links straight to your ListWorx profile page, so customers can see you've been vetted.</p>` +
    `<ol style="margin:0 0 18px;padding-left:20px;">${steps.map((s) => `<li style="margin:0 0 6px;">${s}</li>`).join('')}</ol>` +
    `<div style="margin:22px 0 4px;">${emailButton('Get my badge code', DASHBOARD())}</div>` +
    (input.logoMissing
      ? `<p style="margin:22px 0 0;"><strong>One more thing:</strong> your logo isn't uploaded yet. It shows on your profile page and on the referral card homeowners and realtors get, so upload it from My Profile.</p>`
      : '') +
    signOff();
  const html = brandedEmail({ kicker: 'You\'re verified', title: 'You\'re verified on ListWorx', preheader: 'You\'re approved. Here\'s how referrals reach you and how to add your Website Badge.', body });
  const text =
    `${firstNameOf(input.ownerName) ? `Hi ${firstNameOf(input.ownerName)},` : 'Hi there,'}\n\n` +
    `Good news: I've reviewed ${company || 'your business'} and you're approved. You're now a verified member of the ListWorx network.\n\n` +
    `HOW REFERRALS REACH YOU\nWhen a homeowner or realtor needs your trade in your area, ListWorx matches their request with no more than 3 contractors and gives them your contact info. You'll get an email that you were referred, so watch for their call. The IronClad Standards ask you to respond within 24 hours.\n\n` +
    `ADD YOUR WEBSITE BADGE\nThe Website Badge section in your dashboard has a code you copy and paste onto your own website. It shows the IronClad Standards shield and links straight to your ListWorx profile page.\n` +
    `1. Sign in to your dashboard and open My Profile.\n2. Find the Website Badge section and tap Copy snippet.\n3. On your website, add an "HTML" or "Embed" block to your footer or About page and paste the code in. Wix, Squarespace, GoDaddy and WordPress all have one.\n4. Check the badge box on your setup checklist once it's up.\n\n` +
    `Get my badge code: ${DASHBOARD()}\n\n` +
    (input.logoMissing ? `One more thing: your logo isn't uploaded yet. It shows on your profile page and on the referral card homeowners and realtors get, so upload it from My Profile.\n\n` : '') +
    SIGN_OFF_TEXT;
  return { subject: "You're verified on ListWorx", html, text };
}
