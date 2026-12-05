// Onboarding Step 3: the one-time explanation a contractor sees the first time he opens
// each dashboard section, and the short help page behind its "Learn More" button.
// Rules: two sentences max in the pop up; for higher-tier or coming-later sections, one
// neutral sentence says so, with no pricing and no sales pressure.
// Kept import-free so tests can check the copy directly.

export type FirstVisitSection = {
  key: string;
  title: string;
  /** Pop up text: two sentences at most. */
  body: string;
  /** Short help page behind Learn More. */
  help: string[];
};

export const FIRST_VISIT_SECTIONS: FirstVisitSection[] = [
  {
    key: 'profile',
    title: 'My Profile',
    body: 'This is where you edit everything homeowners and realtors see on your public profile. A complete, current profile is what gets you picked when ListWorx sends them your info.',
    help: [
      'My Profile holds your business name, phone, About text, logo, photos, videos and social links. Everything here feeds your public ListWorx profile page.',
      'Homeowners and realtors look at that page before they call. Clear photos of your work, a short About section and a real logo make a strong first impression.',
      'Use Preview my profile to see your page on a phone and on a computer, the same way they do.',
    ],
  },
  {
    key: 'documents',
    title: 'Documents',
    body: 'Your license, insurance and other business documents live here. ListWorx reviews them, and if your trade requires them they must be current for you to get referrals.',
    help: [
      'Upload your license and certificate of insurance with their expiration dates. ListWorx reviews each document before approving it.',
      'You’ll see a warning on your dashboard as a document gets close to expiring. Upload the renewed copy and ListWorx reviews it again.',
      'When a homeowner asks for proof of insurance, you can send these documents to them in two taps without scanning anything.',
    ],
  },
  {
    key: 'toolbox',
    title: 'Toolbox',
    body: 'Calculators, checklists and printable forms that help you price jobs right and run a tighter business. Some tools are part of a higher membership level.',
    help: [
      'The Toolbox has business and trade calculators, job checklists, and forms you can print and fill in by pen on the job.',
      'Each tool says what it’s for and how to use it. Some tools are included with every membership, and some are part of a higher membership level.',
    ],
  },
  {
    key: 'partners',
    title: 'Supplier Partners',
    body: 'Suppliers and service companies that work with ListWorx, along with any member perks they offer. They’re here to save you time and money on materials and services.',
    help: [
      'Supplier Partners are companies ListWorx works with, such as material suppliers and business services.',
      'When a partner offers a member perk, you’ll see it on their card here. Contact the partner directly to use it.',
    ],
  },
  {
    key: 'academy',
    title: 'ListWorx Academy',
    body: 'Training and business manuals written for contractors. They’re here to help you grow from a skilled tradesperson into a strong business owner.',
    help: [
      'The Academy holds ListWorx training and the Contractor Business Playbook, with practical chapters on estimating, hiring, marketing and knowing your numbers.',
      'Read at your own pace. New chapters and manuals are added over time.',
    ],
  },
  {
    key: 'settings',
    title: 'Settings',
    body: 'Your account, login and email notification settings. Change how ListWorx contacts you here.',
    help: [
      'Settings is where you update your login email and password and choose which optional emails you get.',
      'Important account, security, billing and compliance notices are always sent, whatever you choose here.',
    ],
  },
  {
    key: 'social-posts',
    title: 'Social Posts',
    body: 'Ask ListWorx to create branded posts for your Facebook and Instagram. This is part of a higher membership level.',
    help: [
      'Social Posts lets you request custom branded posts for your business, with captions, made by ListWorx.',
      'Posting steadily keeps your business in front of homeowners between jobs. This section is part of a higher membership level.',
    ],
  },
  {
    key: 'flyers',
    title: 'Flyer Builder',
    body: 'Build branded flyers for your business in a few minutes. The full Flyer Builder is part of a higher membership level.',
    help: [
      'The Flyer Builder turns your logo, photos and services into a printable flyer you can hand out or post.',
      'Flyers work well for neighborhoods near a job you just finished. The full Flyer Builder is part of a higher membership level.',
    ],
  },
  {
    key: 'assistant',
    title: 'MIA',
    body: 'MIA, your My IronClad Assistant, helps with emails, customer texts, captions, review replies and business questions. She only writes drafts; you review everything and send it yourself.',
    help: [
      'MIA knows your business name, trades and service area from your profile, and answers business questions, like what to charge and what an employee really costs, using the Contractor Business Playbook.',
      'MIA never sends, posts or publishes anything. Everything she writes is marked "Drafted by MIA." Copy it, change what you want, and send it yourself.',
      'MIA will not make up facts about your business. If she needs something she does not know, like a price or a customer name, she asks or leaves a blank for you to fill in.',
      'For legal, tax or licensing questions MIA gives general information only. Confirm with your own attorney, accountant or licensing board.',
    ],
  },
  {
    key: 'ai-toolkit',
    title: 'AI Toolkit',
    body: 'AI tools that help you write estimates, posts and customer messages faster. This section is part of a higher membership level.',
    help: [
      'The AI Toolkit drafts marketing copy, customer messages and other writing for your business, which you can edit before using.',
      'This section is part of a higher membership level.',
    ],
  },
  {
    key: 'media',
    title: 'Listing Media',
    body: 'Book a ListWorx media partner for photos, video or drone shots, and track your requests here. Good photos of your work make your profile stronger.',
    help: [
      'Listing Media connects you with ListWorx media partners for jobsite photos, video and drone work.',
      'Pick a partner, describe what you need, and track the request here.',
    ],
  },
  {
    key: 'reviews',
    title: 'Reviews',
    body: 'A place to collect and show customer reviews on your ListWorx profile. This section is coming later.',
    help: ['Reviews will let you gather customer reviews and show them on your public profile. This section is coming later.'],
  },
  {
    key: 'promo',
    title: 'Promo Videos',
    body: 'Short promo videos that show off your business. This section is coming later.',
    help: ['Promo Videos will help you get short videos made for your profile and social media. This section is coming later.'],
  },
  {
    key: 'notifications',
    title: 'Notifications',
    body: 'All your ListWorx alerts in one place. This section is coming later.',
    help: ['Notifications will collect your ListWorx alerts, such as new referrals and document reminders, in one list. This section is coming later.'],
  },
];

export function getFirstVisitSection(key: string) {
  return FIRST_VISIT_SECTIONS.find((s) => s.key === key) || null;
}
