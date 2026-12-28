/**
 * Kevin Craig (Oakridge Visuals), ListWorx featured media partner.
 * Prices here are the ListWorx prices customers pay. Booking and payment go
 * through ListWorx, so do not add Kevin's website, email or phone number here.
 */
const img = (f: string) => `/images/partners/oakridge/${f}`;

export const KEVIN_PATH = '/media-partners/kevin-craig';
export const KEVIN_LOGO = img('logo.png');
export const KEVIN_LOGO_LIGHT = img('logo-light.png');

export const PHOTOS = {
  dusk: { src: img('mansion-pool-dusk.webp'), alt: 'Pool terrace at dusk at the Motivational Mansion in Franklin, Tennessee' },
  front: { src: img('mansion-front.webp'), alt: 'Front of the Motivational Mansion, a white estate home in Franklin' },
  greatRoom: { src: img('mansion-great-room.webp'), alt: 'Great room with a glass wall opening to the pool terrace' },
  kitchen: { src: img('mansion-kitchen.webp'), alt: 'White kitchen and dining area with tall windows' },
  cabana: { src: img('mansion-cabana.webp'), alt: 'Pool and cabana in daylight' },
  hill: { src: img('mansion-hill.webp'), alt: 'The estate on its wooded hillside, photographed by drone' },
  kevin: { src: img('kevin-craig.webp'), alt: 'Kevin Craig, owner and director of Oakridge Visuals' },
  brentwood: { src: img('brentwood-great-room.webp'), alt: 'Vaulted great room in a new Brentwood home' },
  lakeshore: { src: img('lakeshore-front.webp'), alt: 'Stone and brick lakefront home in Old Hickory' },
  frenchModern: { src: img('french-modern.webp'), alt: 'Finished living room with lit built-in shelves in Brentwood' },
};

export const FILMS = [
  { vimeoId: '1220746903', title: 'Motivational Mansion', place: 'Franklin, Tennessee', poster: PHOTOS.hill },
  { vimeoId: '1179993372', title: 'Brentwood Estate at Anna', place: 'Brentwood, Tennessee', poster: PHOTOS.brentwood },
];

export type Pkg = { name: string; price: string; bestFor: string; body: string; hosting?: string };
type Group = { title: string; items: Pkg[]; note?: string };

export const CONTRACTOR_GROUPS: Group[] = [
  { title: 'Photography', items: [
    { name: 'Job Photos', price: '$474', bestFor: 'One finished job, like a deck, bath or roof', body: 'One visit of up to 1 hour and 12 to 15 edited images, sized for your website, Google and social.' },
    { name: 'Before and After', price: '$900', bestFor: 'Remodels and exterior makeovers', body: 'Two visits, one before work starts and one when it’s done, with 25 edited images including matched before and after pairs.' },
    { name: 'Completed Project Photography', price: '$1,500 to $3,000', bestFor: 'Whole homes and large remodels', body: 'Styled images of the finished work, material and millwork details, exteriors, and aerials where they help. Sized for print, web and award submissions.' },
  ] },
  { title: 'Film', items: [
    { name: 'Job Reels', price: '$810', bestFor: 'Trades that want steady social content', body: 'One visit of up to 2 hours at one job and three vertical clips with captions.' },
    { name: 'Promo Video', price: 'From $1,200', bestFor: 'Your website header, ads and social', body: 'A short promo video, vertical cuts, drone footage when it helps, licensed music and color grading.' },
    { name: 'Architectural Project Film', price: '$3,000 to $6,000', bestFor: 'Custom homes and showcase remodels', body: 'A directed film of 2 to 4 minutes, three vertical cuts, drone footage for a whole house, and you or your team on camera if you like.' },
  ], note: 'A Brand Film about your whole company is $4,200 to $9,000. The Content Retainer, for fresh footage every month, starts at $2,400 a month.' },
  { title: 'Websites', items: [
    { name: 'Contractor Starter', price: 'From $480', hosting: 'Hosting from $48 a month', bestFor: 'A clean first website', body: 'One page with your services, service area, job photos, reviews, tap-to-call button and a quote request form.' },
    { name: 'Contractor Growth Site', price: 'From $1,440', hosting: 'Hosting from $90 a month', bestFor: 'Showing off your work', body: 'Up to 6 pages: home, about, project gallery, contact, and a page for each of your top two services.' },
    { name: 'Contractor Pro', price: 'From $3,000', hosting: 'Hosting from $150 a month', bestFor: 'Covering more services and towns', body: 'Up to 12 pages, adding more service pages, pages for the towns you serve and full project write-ups.' },
  ] },
];

export const REALTOR_GROUPS: Group[] = [
  { title: 'Photography', items: [
    { name: 'Listing Essentials', price: '$594', bestFor: 'Homes up to 2,500 sq ft', body: '20 to 25 edited interior and exterior images, sized for print and web.' },
    { name: 'Editorial Photography', price: '$954', bestFor: 'Homes up to about 4,000 sq ft', body: '35 to 50 edited images, aerial stills where the lot calls for them, and a prep guide for the homeowner.' },
    { name: 'Editorial + Twilight', price: 'From $1,674', bestFor: 'Homes that look their best at dusk', body: 'Everything in Editorial Photography, a return visit at twilight and a measured floor plan.' },
  ], note: 'Photos arrive within 36 hours of the shoot. Homes over 7,500 sq ft are quoted individually.' },
  { title: 'Film', items: [
    { name: 'Walkthrough Film', price: '$960 to $1,440', bestFor: 'Listings that need a clean, quick film', body: 'A short edit of the house, with a quick intro and outro from you if you want one.' },
    { name: 'Agent Film', price: 'From $1,800', bestFor: 'Agents building a personal brand', body: 'A 60-second film about you, shot at your listings, office and neighborhoods, with cuts for your website, Instagram and listing presentations. One round of revisions.' },
    { name: 'Signature Property Film', price: 'From $3,000', bestFor: 'Luxury listings up to about 5,000 sq ft', body: 'A directed film of 90 seconds to 3 minutes, drone footage, three vertical cuts, licensed music, branded and unbranded versions. One round of revisions.' },
  ], note: 'Film add-ons: agent on camera $420 to $900, extra vertical reel $270 to $420, neighborhood footage $720 to $1,440.' },
  { title: 'Websites', items: [
    { name: 'Agent Starter', price: 'From $480', hosting: 'Hosting from $48 a month', bestFor: 'A clean first website', body: 'One page with your bio, featured listings, reviews, social links and a contact form.' },
    { name: 'Agent Growth', price: 'From $1,440', hosting: 'Hosting from $90 a month', bestFor: 'Listings and neighborhoods', body: 'Up to 5 pages: home, about, listings, neighborhoods and contact, with your film built in.' },
    { name: 'Agent Signature', price: 'From $3,000', hosting: 'Hosting from $150 a month', bestFor: 'A full personal brand site', body: 'Up to 10 pages, with neighborhood guides, a blog and a home valuation request form.' },
  ], note: 'A page for a single property is $300 to $720. A live MLS search feed is quoted separately.' },
];

export const BUNDLES: Pkg[] = [
  { name: 'Contractor Kickoff', price: '$1,590', bestFor: 'Contractors. $1,764 bought separately', body: 'Job Photos, Job Reels and a Contractor Starter site.', hosting: 'Hosting $48 a month' },
  { name: 'Contractor Growth Bundle', price: '$3,180', bestFor: 'Contractors. $3,540 bought separately', body: 'Before and After photos, a Promo Video and a Contractor Growth site.', hosting: 'Hosting $90 a month' },
  { name: 'Listing Launch', price: '$2,154', bestFor: 'Realtors. $2,394 bought separately', body: 'Walkthrough Film, Editorial Photography and an Agent Starter site.', hosting: 'Hosting $48 a month' },
  { name: 'Luxury Agent', price: '$5,580', bestFor: 'Realtors. $6,180 bought separately', body: 'Signature Listing Campaign (film, 40 to 60 photos, floor plan and property page) and an Agent Growth site.', hosting: 'Hosting $90 a month' },
];

export const HOSTING = [
  ['$48 a month', 'Hosting, security certificate, software updates and backups.'],
  ['$90 a month', 'All of that, plus up to 1 hour of edits each month.'],
  ['$150 a month', 'All of that, plus up to 2 hours of edits and a monthly traffic report.'],
] as const;

export const JOURNAL = [
  { title: 'What a Listing Film Adds to Photos', tag: 'For realtors', body: 'Some houses sell fine on photos, and Kevin will tell you so on the first call. A film earns its price when a buyer needs to feel how the rooms connect.', book: 'Signature Property Film', photo: PHOTOS.lakeshore },
  { title: 'How We Filmed French Modern Estate', tag: 'Behind the lens', body: 'A Brentwood spec house, a design team working with the builder’s own finishes, and a slow walkthrough that has passed 14,000 views with no ad money behind it.', book: 'Architectural Project Film', photo: PHOTOS.frenchModern },
  { title: 'Five Questions to Ask Before Hiring a Videographer', tag: 'For builders and designers', body: 'Ask if they’ve filmed finished rooms before. Get the deliverables in writing. Then walk them through the choices you made before anyone picks up a camera.', book: 'Completed Project Photography', photo: PHOTOS.brentwood },
];

export const ALL_PACKAGE_NAMES = Array.from(
  new Set([...CONTRACTOR_GROUPS, ...REALTOR_GROUPS].flatMap((g) => g.items.map((i) => i.name)).concat(BUNDLES.map((b) => b.name), ['Brand Film', 'Content Retainer', 'Property landing page', 'Not sure yet'])),
);
