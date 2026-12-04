// Contractor dashboard guided walkthrough (onboarding Step 2): the stops and their copy.
// Copy rule for every stop: what this is, why it's there, what to do. Nothing about paid tiers.
// Kept import-free so tests can check the copy directly.

export type TourStop = {
  id: string;
  /** Dashboard tab to show before pointing at the target. */
  tab: 'overview' | 'profile';
  /** Element id on the page (or data-nav-id in the sidebar) the pop up points at. */
  target: string;
  targetKind: 'element' | 'nav';
  title: string;
  body: string;
  /** Optional link shown in the pop up. */
  link?: 'public-profile';
};

export const TOUR_STOPS: TourStop[] = [
  {
    id: 'profile-info',
    tab: 'profile',
    target: 'tour-edit-profile',
    targetKind: 'element',
    title: 'Your profile information',
    body:
      'This is your business name, phone, trades, service area and About text. Homeowners and realtors compare the contractors we send them, and complete profiles get picked more often. Fill in anything that’s missing.',
  },
  {
    id: 'logo',
    tab: 'profile',
    target: 'tour-upload-logo',
    targetKind: 'element',
    title: 'Your logo',
    body:
      'Your logo shows on your public profile page and on the referral card homeowners and realtors get when ListWorx sends them your info. A clear logo makes your business look established. Upload it here.',
  },
  {
    id: 'documents',
    tab: 'profile',
    target: 'compliance-documents',
    targetKind: 'element',
    title: 'Your license and insurance',
    body:
      'Upload your license and certificate of insurance here, with their expiration dates. If your trade requires them, they need to be on file and current for you to get referrals. ListWorx reviews every document before approving you.',
  },
  {
    id: 'public-profile',
    tab: 'profile',
    target: 'tour-public-profile',
    targetKind: 'element',
    title: 'Your public profile',
    body:
      'This is the page homeowners and realtors see when ListWorx refers you: your business, trades, photos and verified credentials. It’s how they decide who to call. Use this button to see it the way they do.',
  },
  {
    id: 'referrals',
    tab: 'overview',
    target: 'referrals',
    targetKind: 'element',
    title: 'How job requests reach you',
    body:
      'When a homeowner or realtor needs your trade in your area, ListWorx matches them with up to three contractors and gives them your contact info. You’ll get an email saying you were referred, so expect their call and respond within 24 hours, as the IronClad Standards require.',
  },
  {
    id: 'social-posts',
    tab: 'overview',
    target: 'social-posts',
    targetKind: 'nav',
    title: 'Social Posts',
    body:
      'Social Posts is where you ask ListWorx to create branded posts for your Facebook and Instagram. Posting steadily keeps your business in front of homeowners between jobs. Open it here in the menu anytime.',
  },
];
