/**
 * Content for every Toolbox checklist and form. One source for the on-screen
 * checklist (tick boxes on a phone) and the print-and-fill PDF (lines and boxes
 * for a pen). Self-contained so it can be unit tested.
 *
 * Writing rules: plain words, things a person can actually check, no invented
 * statistics, no legal or tax promises. Where a rule depends on the state or
 * the trade, say so and point to the right person.
 */

export type ChecklistField = { label: string; wide?: boolean };
export type ChecklistSection = { title: string; items: string[] };
/** A table the person fills in by hand: column headings and how many blank rows to print. */
export type ChecklistTable = { title: string; columns: string[]; rows: number; widths?: number[] };

export type Checklist = {
  slug: string;
  title: string;
  /** Shown under the title. */
  subtitle: string;
  /** How to use it, one or two sentences. */
  instructions: string;
  /** Header boxes: job, customer, date and so on. */
  fields: ChecklistField[];
  sections: ChecklistSection[];
  tables?: ChecklistTable[];
  /** Sign-off lines at the bottom. */
  signoff?: string[];
  /** A sentence printed above the sign-off lines. */
  signoffNote?: string;
  /** Small print at the bottom. */
  note?: string;
  /** IronClad self-assessment style: each item is scored Yes / Partly / Not yet. */
  scored?: boolean;
  /** Customer-facing documents lead with the contractor's name, not "Toolbox". */
  customerFacing?: boolean;
  /** For homeowners, sellers or investors: swaps the contractor wording and membership pitch for a contractor request. */
  forClients?: 'investor' | 'seller' | 'homeowner';
  /** Questions and answers shown under free tools (also help people find them in search). */
  faqs?: Array<[string, string]>;
  version: string;
};

export const SCORE_CHOICES = [
  { label: 'Yes', points: 2 },
  { label: 'Partly', points: 1 },
  { label: 'Not yet', points: 0 },
] as const;

const V = 'v1.0 · Nov 2026';

export const CHECKLISTS: Checklist[] = [
  {
    slug: 'final-walkthrough',
    title: 'Final Walkthrough Checklist',
    subtitle: 'Walk the finished job with your customer and get it signed off',
    instructions:
      'Do the first section on your own before the customer arrives. Walk the rest together, write anything that needs another look on the punch list, and both sign at the bottom.',
    fields: [{ label: 'Customer' }, { label: 'Walkthrough date' }, { label: 'Job address', wide: true }, { label: 'Job / scope', wide: true }, { label: 'Company' }, { label: 'Crew lead' }],
    sections: [
      {
        title: 'Before the customer arrives',
        items: [
          'Every item on the estimate and any approved change orders is finished',
          'Tools, extra materials and debris are out of the work area',
          'Floors, surfaces and fixtures in the work area are cleaned',
          'Everything installed or touched has been tested and works',
          'Estimate and change orders are on hand to walk through',
        ],
      },
      {
        title: 'Walk it together',
        items: [
          'Go area by area in the same order as the estimate',
          'Look closely at finish work: paint lines, caulk, grout, trim and seams',
          'Open, close and switch on everything you worked on',
          'Check rooms next to the work area for dust, scuffs or damage',
          'Explain care instructions for new finishes, products or equipment',
          'Ask the customer: "Is there anything you want me to look at again?"',
        ],
      },
      {
        title: 'Hand over',
        items: [
          'Warranty details and product manuals given to the customer',
          'Paint colors, product names and leftover materials labeled and left',
          'Permit final inspection passed, if a permit was pulled',
          'Final invoice matches the estimate plus approved change orders',
          'Customer knows how to reach you with questions later',
        ],
      },
    ],
    tables: [{ title: 'Punch list', columns: ['#', 'What needs attention', 'Where', 'Fix by', 'Done'], rows: 8, widths: [0.06, 0.46, 0.2, 0.16, 0.12] }],
    signoffNote: 'We walked the finished work together. Items on the punch list will be completed by the dates shown.',
    signoff: ['Customer signature', 'Date', 'Contractor signature', 'Date'],
    customerFacing: true,
    faqs: [
      ["When should I do the final walkthrough?", "When the work is finished and the site is clean, before the final invoice. Doing it with the customer present means questions get answered on the spot instead of by phone a week later."],
      ["What goes on the punch list?", "Anything either of you wants another look at: a touch-up, an adjustment, a missing piece of trim. Write down where it is and the date you will fix it, then check it off when it is done."],
      ["Why get a signature?", "It is a clear, shared record that the work was reviewed together and what is left to finish. That protects you and the customer if there is a question later."],
    ],
    version: V,
  },
  {
    slug: 'before-after-photos',
    title: 'Before and After Photography Checklist',
    subtitle: 'Jobsite photos that protect you and win the next job',
    instructions:
      'Take the "before" shots before anything is moved. Mark where you stood so the "after" shots match. Use the shot log to make sure every area has both.',
    fields: [{ label: 'Job / customer', wide: true }, { label: 'Address', wide: true }, { label: 'Photos taken by' }, { label: 'Date' }],
    sections: [
      {
        title: 'Before work starts',
        items: [
          "Customer's OK to take photos and to use them in your marketing",
          'Every area in the scope shot from the doorway or a corner',
          'Where you stood is noted so the after shot can match',
          'Close-ups of the problem areas you were hired to fix',
          'Existing damage outside your scope photographed, to protect you',
        ],
      },
      {
        title: 'Set up a good shot',
        items: [
          'Lens wiped clean',
          'All lights on and blinds open',
          'Phone held level at chest height, not tilted up or down',
          'Step closer instead of zooming',
          'Horizontal for your website, vertical for social media',
          'Clutter, tools and trash cans moved out of the frame',
        ],
      },
      {
        title: 'During the job',
        items: [
          'Progress shots at each stage: demo, rough-in and before anything is covered up',
          'What is behind walls, under floors or above ceilings before it is closed',
          'Hidden problems you found, before you fix them',
        ],
      },
      {
        title: 'After the job',
        items: [
          'Site fully cleaned before the after shots',
          'Same spots and angles as the before shots',
          'Similar time of day so the light matches',
          'Detail shots of your best craftsmanship',
        ],
      },
      {
        title: 'Never show',
        items: [
          "People's faces without their permission",
          'House numbers, license plates or street signs',
          'Mail, documents, family photos or personal items',
          'Valuables, safes, alarm panels or security cameras',
        ],
      },
    ],
    tables: [{ title: 'Shot log', columns: ['#', 'Area', 'Before', 'During', 'After', 'Notes'], rows: 8, widths: [0.06, 0.3, 0.1, 0.1, 0.1, 0.34] }],
    faqs: [
      ["Do I need the customer's permission to post photos?", "Ask before you take them and before you post them. It is the respectful thing to do, and it avoids problems later. Leave out anything that shows who they are or where they live."],
      ["Why take photos during the job?", "Progress shots show work that gets covered up, like framing, plumbing and wiring. They prove the job was done right and they make strong before-and-after posts."],
      ["What makes a before and after look professional?", "Matching angles, good light and a clean site. Stand in the same spot, at the same height, with the lights on, for both shots."],
    ],
    version: V,
  },
  {
    slug: 'ironclad-self-assessment',
    title: 'IronClad Standards Self-Assessment',
    subtitle: 'See how your business measures up to the IronClad Standards',
    instructions:
      'Answer each line honestly: Yes, Partly or Not yet. Anything that is not a Yes is a place to tighten up. This is a private self-check for your own use.',
    fields: [{ label: 'Company', wide: true }, { label: 'Completed by' }, { label: 'Date' }],
    sections: [
      {
        title: 'Licensing',
        items: [
          'Every license my trade requires is active and in my business name',
          'I hold the right license for each trade I take work in',
          'I would tell ListWorx in writing within 48 hours if my license status changed',
        ],
      },
      {
        title: 'Insurance',
        items: [
          'My general liability insurance is active and meets the IronClad minimum',
          "I carry workers' comp where my state requires it",
          'I track my policy expiration dates and renew before they lapse',
        ],
      },
      {
        title: 'Communication',
        items: [
          'I respond to every new inquiry within 24 hours',
          'I send written estimates within 48 hours of the site visit',
          'I return calls, texts and emails within one business day',
          'I tell customers ahead of time about delays or schedule changes',
        ],
      },
      {
        title: 'Pricing and transparency',
        items: [
          'Every job gets a written, itemized estimate before work starts',
          'Added work gets a written change order the customer approves first',
          'I never add hidden fees or charges that are not on the estimate',
          'Customers get a detailed final invoice',
        ],
      },
      {
        title: 'Jobsite conduct',
        items: [
          'My crew shows up on time or calls ahead',
          "We protect the customer's home with floor coverings and drop cloths",
          'We leave the site clean and safe at the end of every day',
          'All of our debris and waste is hauled away at the end of the job',
        ],
      },
      {
        title: 'Workmanship',
        items: [
          'Our work meets code, trade standards and manufacturer instructions',
          'We never substitute materials without the customer approving it first',
          'We fix problems that come up after the job promptly and without a fight',
          'We give written warranties where they are standard for our trade',
        ],
      },
      {
        title: 'Handling problems',
        items: [
          'I respond to a complaint within 48 hours',
          'I make a real effort to work things out directly with the customer',
          'I never retaliate against or bad-mouth a customer who complains',
        ],
      },
    ],
    note: 'This self-check is for your own use. It is not IronClad Certification and does not change your standing with ListWorx. Read the full IronClad Standards at listworx.co/ironclad.',
    scored: true,
    faqs: [
      ["Is this the same as IronClad Certification?", "No. This is a private self-check to help you see where your business stands against the IronClad Standards. It does not change your standing with ListWorx."],
      ["What should I work on first?", "Your lowest section. Each line that is not a Yes is a specific habit to tighten up, like sending estimates in writing or tracking insurance expiration dates."],
      ["Where can I read the full standards?", "The complete IronClad Standards are at listworx.co/ironclad."],
    ],
    version: V,
  },
  {
    slug: 'hiring-helper-or-sub',
    title: 'Hiring a Helper or Sub Checklist',
    subtitle: 'What to check before someone works on your jobs',
    instructions:
      'Use one sheet per person. Keep it with their paperwork. Rules on employees, 1099 subs and insurance vary by state: check the hiring setup with your accountant or attorney.',
    fields: [{ label: 'Name', wide: true }, { label: 'Company (if a sub)' }, { label: 'Trade' }, { label: 'Phone / email' }, { label: 'Start date' }],
    sections: [
      {
        title: 'Credentials',
        items: [
          'License for their trade, if one is required, checked with the state',
          'Certificate of insurance sent by their agent, naming your business as certificate holder',
          "Workers' comp coverage or exemption, as your state requires",
          'Subs: W-9 on file. Employees: I-9 and W-4 completed',
          'How they will be classified (employee or 1099) checked with your accountant',
        ],
      },
      {
        title: 'Background',
        items: [
          'Two recent references called and asked about quality and reliability',
          'Photos of past work reviewed',
          'Online reviews and complaints looked up',
          "Valid driver's license, if they will drive for you",
        ],
      },
      {
        title: 'Written agreement',
        items: [
          'Scope, pay rate and payment schedule in writing',
          'Who supplies materials, tools and equipment',
          'How changes and extra work get approved',
          'They will not solicit or work directly for your customers',
          'Safety rules and what happens if they are not followed',
        ],
      },
      {
        title: 'Trial job',
        items: ['Small paid trial job completed', 'Quality of work checked', 'On time and communicated well', 'Left the site clean'],
      },
      {
        title: 'First day',
        items: [
          'IronClad Standards reviewed with them',
          'How to talk to customers and who answers their questions',
          'How to protect the home and clean up each day',
          'Who to call when something goes wrong',
        ],
      },
    ],
    signoff: ['Reviewed by', 'Date'],
    note: 'General business guidance only, not legal, tax or employment advice.',
    version: V,
  },
  {
    slug: 'jobsite-quality-control',
    title: 'Jobsite Quality Control Checklist',
    subtitle: 'Phase-by-phase checks for workmanship, safety and the customer’s home',
    instructions: 'The crew lead works through each phase as the job moves along and fills in the daily log at the end of each day.',
    fields: [{ label: 'Job / customer', wide: true }, { label: 'Address', wide: true }, { label: 'Crew lead' }, { label: 'Start date' }],
    sections: [
      {
        title: 'Before starting',
        items: [
          'Scope and materials checked against the estimate',
          'Floors, furniture and fixtures in the path protected',
          'Before photos taken',
          'Safety set up: protective gear, ladders, cords, and power or water shut off where needed',
          'Customer knows the start time, work hours and who is on site',
        ],
      },
      {
        title: 'During the work',
        items: [
          'Measurements checked twice before cutting or ordering',
          'Materials match the estimate. No substitutions without the customer’s OK',
          'Work follows code and the manufacturer’s instructions',
          'Work area cleaned up at the end of each day',
          'Customer updated on progress at the end of each day',
        ],
      },
      {
        title: 'Before covering up or inspection',
        items: [
          'Rough work photographed before it is covered',
          'Required inspections passed before closing up',
          'Hidden problems reported to the customer in writing, with a change order',
        ],
      },
      {
        title: 'Finish',
        items: [
          'Finish quality checked up close and from across the room',
          'Touch-ups done',
          'Everything installed has been tested',
          'Debris hauled away and the site cleaned',
          'Tools and extra materials removed',
          'Ready for the final walkthrough',
        ],
      },
    ],
    tables: [{ title: 'Daily log', columns: ['Date', 'Work done', 'Issues or changes', 'Initials'], rows: 7, widths: [0.14, 0.4, 0.34, 0.12] }],
    version: V,
  },
  {
    slug: 'hiring-a-contractor',
    title: 'Hiring a Contractor Checklist',
    subtitle: 'What to check before you hire anyone to work on your home',
    instructions:
      'Talk to two or three contractors and compare them side by side in the table at the bottom. Get everything that matters in writing before work starts.',
    fields: [{ label: 'Project', wide: true }, { label: 'Address', wide: true }, { label: 'Budget range' }, { label: 'Hoped-for start date' }],
    sections: [
      {
        title: 'Before you call anyone',
        items: ['Describe the job in writing so every contractor bids the same work', 'Know your budget range', 'Know your deadline, if you have one'],
      },
      {
        title: 'Check them out',
        items: [
          'License verified with your state, if the trade requires one',
          'Proof of insurance sent to you directly by their insurance agent',
          'Online reviews and complaint history checked',
          'At least two recent references called',
        ],
      },
      {
        title: 'The estimate',
        items: [
          'Written and itemized, not just one number',
          'Scope, materials and brands spelled out',
          'Start and finish dates',
          'Who pulls the permits, if any are needed',
          'A payment schedule tied to finished work',
          'Warranty on labor and materials, in writing',
        ],
      },
      {
        title: 'Warning signs',
        items: [
          'Cash only, or a large payment up front before any work',
          'Pressure to sign today',
          'No written estimate or contract',
          'Asks you to pull the permits yourself',
          'Will not show proof of insurance',
        ],
      },
      {
        title: 'Before you sign',
        items: [
          'How changes and extra costs will be handled, in writing',
          'Cleanup and debris removal included',
          'Who will be working in your home',
          'How to reach the contractor during the job',
        ],
      },
    ],
    tables: [
      {
        title: 'Compare contractors',
        columns: ['', 'Contractor A', 'Contractor B', 'Contractor C'],
        rows: 0,
      },
    ],
    note: 'Want contractors who have already been checked? ListWorx verifies licensing and insurance where the trade requires it. Request a contractor free at listworx.co/request.',
    customerFacing: true,
    forClients: 'homeowner',
    faqs: [
      ["How many contractors should I talk to?", "Two or three is usually enough to compare. Give each one the same written description of the job so the estimates line up."],
      ["How do I check a contractor's license and insurance?", "Look up the license on your state licensing board's website, if the trade requires one. For insurance, ask the contractor's insurance agent to send you the certificate directly."],
      ["Can ListWorx find a contractor for me?", "Yes, free. Tell us about the job at listworx.co/request and we will match you with contractors from our network who have agreed to the IronClad Standards."],
    ],
    version: V,
  },
  {
    slug: 'home-sale-prep',
    title: 'Home Sale Prep Checklist',
    subtitle: 'Get your home ready before the photos and the first showing',
    instructions: 'Start with your realtor, then work from the outside in. Use the repair table for anything you need to hire out, and finish the last section the day before photos.',
    fields: [{ label: 'Home address', wide: true }, { label: 'Realtor' }, { label: 'Photo day' }, { label: 'Date we want to list' }, { label: 'Budget for repairs' }],
    sections: [
      { title: 'Before you spend anything', items: [
        'Walk the house with your realtor and ask what is worth fixing and what is not',
        'Ask your realtor what you have to disclose in your state, and start a list',
        'Find the records: permits, warranties, roof and HVAC age, past repairs, survey',
        'Ask your lender for a mortgage payoff amount',
        'Decide whether to get an inspection before you list',
      ] },
      { title: 'Outside', items: [
        'Lawn mowed, beds weeded, shrubs trimmed back from the house',
        'Gutters cleaned and downspouts pointing away from the foundation',
        'Front door cleaned or painted, with hardware that works',
        'Siding, walkways and driveway washed',
        'Loose railings, steps and deck boards fixed',
        'House number easy to read and porch lights working',
      ] },
      { title: 'Repairs buyers notice', items: [
        'Leaks fixed under every sink and around toilets',
        'Doors and windows open, close and lock',
        'Holes patched and scuffed walls touched up',
        'Every light, outlet cover and switch works',
        'Heating and cooling serviced, with a new filter',
        'Smoke and carbon monoxide alarms tested',
      ] },
      { title: 'Kitchen and baths', items: [
        'Counters cleared except for one or two things',
        'Oven, refrigerator and microwave cleaned inside and out',
        'Grout and caulk cleaned or replaced',
        'Under-sink cabinets emptied out and wiped down',
        'Faucets, showers and drains run the way they should',
      ] },
      { title: 'Every room', items: [
        'Closets and shelves about half full',
        'Extra furniture moved out so rooms are easy to walk through',
        'Family photos, medicine, mail and valuables put away',
        'Floors and carpets cleaned, windows washed inside and out',
        'Pet beds, bowls and litter boxes moved, and smells dealt with',
      ] },
      { title: 'The day before photos', items: [
        'Cars out of the driveway and trash cans out of sight',
        'Beds made, towels straight, toilet lids down',
        'Blinds open and every bulb working',
        'Hoses, toys and tools put away',
        'A plan for pets and kids during photos and showings',
      ] },
    ],
    tables: [{ title: 'Repairs to hire out', columns: ['#', 'What needs fixing', 'Who is doing it', 'Cost', 'Done'], rows: 7, widths: [0.06, 0.42, 0.26, 0.14, 0.12] }],
    note: 'What you have to disclose depends on your state, and homes built before 1978 have federal lead paint rules. Ask your realtor or an attorney. Need a repair done? Request a contractor free at listworx.co/request.',
    customerFacing: true,
    forClients: 'seller',
    faqs: [
      ['How early should I start?', 'Give yourself four to six weeks if you can. Repairs that need a contractor take the longest to schedule, so make those calls first.'],
      ['Do I need to remodel before I sell?', "Usually not without asking first. Your realtor knows what buyers expect in your price range and which projects aren't likely to pay you back."],
      ['What matters most for photos?', 'Clean, bright and clear. Open the blinds, turn on the lights and take things off the counters. Photos show clutter more than your eye does.'],
    ],
    version: 'v1.0 · Dec 2026',
  },
  {
    slug: 'new-homeowner',
    title: 'New Homeowner Checklist',
    subtitle: 'What to do before you move in and in your first month',
    instructions: 'Try to finish the first section before the furniture arrives. Fill in the table at the bottom and keep it where everyone in the house can find it.',
    fields: [{ label: 'Home address', wide: true }, { label: 'Closing date' }, { label: 'Move-in date' }],
    sections: [
      { title: 'Before the furniture arrives', items: [
        'Locks changed or rekeyed, and garage and keypad codes reset',
        'Utilities, internet and trash service in your name',
        'Homeowners insurance active and a copy saved',
        'Painting and floor work done while the rooms are empty',
        'Deep clean, including inside cabinets and appliances',
      ] },
      { title: 'Find these on day one', items: [
        'Main water shutoff, and everyone at home knows how to turn it',
        'Electrical panel, with the breakers labeled',
        'Gas shutoff, if you have gas, and the gas company emergency number',
        'Water heater, furnace filter and its size',
        'Fire extinguisher on each floor',
      ] },
      { title: 'First week', items: [
        'Smoke and carbon monoxide alarms tested, with new batteries if they use them',
        'Furnace filter replaced',
        'Dryer vent checked and cleaned',
        'Toilets, faucets and under-sink pipes checked for leaks',
        'Address changed with the post office, bank, employer and DMV',
      ] },
      { title: 'First month', items: [
        'Inspection report read again and repairs listed in order',
        'Photos taken of every room for your insurance',
        'Appliances registered and warranties saved',
        'Closing papers stored somewhere safe',
        'Asked the county about a homestead or other property tax exemption',
        'Money set aside each month for repairs',
      ] },
    ],
    tables: [{ title: 'Keep this handy', columns: ['What', 'Where it is or who to call', 'Notes'], rows: 8, widths: [0.28, 0.44, 0.28] }],
    note: 'If you smell gas, leave the house first, then call the gas company or 911. Need a contractor? Request one free at listworx.co/request.',
    customerFacing: true,
    forClients: 'homeowner',
    faqs: [
      ['What should I do first in a new home?', "Change the locks and find the main water shutoff. You don't know who has a key, and a burst pipe is a bad time to go looking for the valve."],
      ['Which repairs should I do first?', 'Safety first, then anything letting water in, then the things that bother you. Your inspection report is a good place to start.'],
    ],
    version: 'v1.0 · Dec 2026',
  },
  {
    slug: 'home-maintenance',
    title: 'Seasonal Home Maintenance Checklist',
    subtitle: 'Small jobs through the year that help you avoid the big ones',
    instructions: 'Pick one weekend each season. Use the log to write down what you did and what needs a pro.',
    fields: [{ label: 'Home address', wide: true }, { label: 'Year' }, { label: 'Furnace filter size' }],
    sections: [
      { title: 'Every month', items: ['Furnace filter checked and replaced when dirty', 'Smoke and carbon monoxide alarms tested', 'Looked under every sink for leaks', 'Rarely used drains run for a minute'] },
      { title: 'Spring', items: ['Gutters cleaned and downspouts clear', 'Roof looked over from the ground for missing shingles', 'Air conditioning serviced and outside unit cleared', 'Foundation, siding and caulk checked for cracks', 'Outdoor faucets checked for leaks'] },
      { title: 'Summer', items: ['Deck, railings and steps checked for loose or soft boards', 'Trees and shrubs trimmed away from the house', 'Attic checked for leaks and signs of pests', 'Dryer vent cleaned all the way to the outside'] },
      { title: 'Fall', items: ['Heating serviced', 'Chimney inspected if you burn wood or gas', 'Gutters cleaned after the leaves drop', 'Hoses unhooked and outdoor faucets shut off or covered', 'Gaps around doors and windows sealed'] },
      { title: 'Winter', items: ['Cabinet doors opened and faucets dripped in a hard freeze', 'Attic and crawl space checked for moisture', 'Water heater looked over for rust or leaks', 'Generator only run outside, well away from doors and windows'] },
    ],
    tables: [{ title: 'Maintenance log', columns: ['Date', 'What was done', 'By', 'Cost', 'Do again'], rows: 9, widths: [0.13, 0.41, 0.2, 0.12, 0.14] }],
    note: 'Stay off the roof and out of the electrical panel unless you know what you are doing. Need a pro? Request one free at listworx.co/request.',
    customerFacing: true,
    forClients: 'homeowner',
    faqs: [
      ['How often should I change my furnace filter?', "Check it every month and follow the timing printed on the filter. Pets, dust and heavy use mean more often."],
      ['Why keep a log?', "It tells you what's due, and it helps when you sell. Buyers like seeing that a home was looked after."],
    ],
    version: 'v1.0 · Dec 2026',
  },
  {
    slug: 'rental-property-walkthrough',
    title: 'Rental Property Walkthrough',
    subtitle: 'What to look at and ask before you make an offer',
    instructions: 'Take one copy per property. Write a rough cost next to anything that needs work, then put your numbers in the free calculator at listworx.co/tools/rental-property.',
    fields: [{ label: 'Property address', wide: true }, { label: 'Asking price' }, { label: 'Number of units' }, { label: 'Current rent, total' }, { label: 'Date walked' }],
    sections: [
      { title: 'Ask for these papers', items: [
        'Leases and a list of what each tenant pays now',
        'Income and expenses for at least the last 12 months',
        'Security deposits held, and where they are kept',
        'Property tax and insurance bills',
        'Who pays each utility',
        'Repairs done in the last few years, with permits',
      ] },
      { title: 'Big-ticket items', items: [
        'Roof: age, missing shingles, stains on ceilings',
        'Heating and cooling: age and last service, for each unit',
        'Water heaters: age, rust and leaks',
        'Electrical panel: age, condition and room for more',
        'Plumbing: pipe material, water pressure and slow drains',
        'Foundation: cracks, sloping floors and doors that stick',
        'Sewer or septic: last inspection or pumping',
      ] },
      { title: 'Each unit', items: [
        'Kitchen and bath work and have no soft floors',
        'Windows open, close and lock, with a safe way out of each bedroom',
        'Smoke and carbon monoxide alarms in place',
        'Signs of water, mold or pests',
        'What it would take to rent it again if the tenant left',
      ] },
      { title: 'Outside and the area', items: [
        'Drainage runs away from the building',
        'Parking, lighting, stairs and railings are safe',
        'Visited again at night or on a weekend',
        'Rents for similar places nearby checked',
      ] },
      { title: 'Before you offer', items: [
        'Zoning and rental rules checked with the city or county',
        'Property taxes after the sale checked with the county',
        'Insurance quote in hand',
        'Repair costs priced by a contractor',
        'Offer gives you time for an inspection',
      ] },
    ],
    tables: [{ title: 'Work it needs', columns: ['#', 'What needs work', 'Unit', 'Rough cost', 'Now or later'], rows: 8, widths: [0.06, 0.44, 0.12, 0.18, 0.2] }],
    note: 'This is not a home inspection. Hire a licensed inspector, and ask an attorney about landlord and tenant rules in your state.',
    customerFacing: true,
    forClients: 'investor',
    faqs: [
      ['Does this replace a home inspection?', 'No. It helps you decide whether a property is worth an offer. Hire a licensed inspector before you buy.'],
      ['Why ask for leases and actual expenses?', "Listings sometimes show what a property could rent for. The leases and bills show what it really brings in."],
    ],
    version: 'v1.0 · Dec 2026',
  },
  {
    slug: 'cleaning-checklist',
    title: 'Room-by-Room Cleaning Checklist',
    subtitle: 'Standard, deep, move-in and move-out cleaning',
    instructions:
      'Circle the service type. Do every section for a standard clean, and add the deep and move-out section when it applies. The inspector initials the final check.',
    fields: [{ label: 'Customer', wide: true }, { label: 'Address', wide: true }, { label: 'Service: Standard / Deep / Move-in / Move-out', wide: true }, { label: 'Cleaner(s)' }, { label: 'Date' }],
    sections: [
      {
        title: 'Kitchen',
        items: [
          'Countertops and backsplash wiped',
          'Sink and faucet scrubbed and shined',
          'Outside of appliances wiped, including handles',
          'Stovetop and knobs degreased',
          'Microwave inside and out',
          'Cabinet fronts spot-cleaned',
          'Trash emptied and liner replaced',
        ],
      },
      {
        title: 'Bathrooms',
        items: [
          'Toilet cleaned inside, outside and behind the base',
          'Tub, shower and glass scrubbed',
          'Sink, counter and faucet cleaned',
          'Mirror streak-free',
          'Towel bars, light switches and door handles wiped',
          'Trash emptied',
        ],
      },
      {
        title: 'Bedrooms and living areas',
        items: [
          'Surfaces dusted, top to bottom',
          'Beds made or linens changed, if requested',
          'Light switches, door handles and remotes wiped',
          'Mirrors and glass tables cleaned',
          'Trash emptied',
        ],
      },
      {
        title: 'Floors and whole home',
        items: ['Carpets and rugs vacuumed', 'Hard floors swept and mopped', 'Ceiling fans and vents dusted where reachable', 'Cobwebs removed'],
      },
      {
        title: 'Deep, move-in and move-out extras',
        items: [
          'Inside the oven',
          'Inside the refrigerator',
          'Inside cabinets and drawers',
          'Baseboards wiped',
          'Window sills and tracks',
          'Light fixtures',
          'Walls and doors spot-cleaned',
          'Behind and under appliances that can be moved',
        ],
      },
      {
        title: 'Final check',
        items: [
          'Every room walked one last time',
          "Customer's special requests done",
          'Lights, doors and alarm left the way the customer asked',
          'Supplies and equipment packed out',
        ],
      },
    ],
    tables: [{ title: 'Notes for the customer or next visit', columns: ['Room', 'Note'], rows: 4, widths: [0.25, 0.75] }],
    signoff: ['Cleaned by', 'Inspected by', 'Date'],
    version: V,
  },
  {
    slug: 'commercial-cleaning-checklist',
    title: 'Commercial Cleaning Checklist',
    subtitle: 'Offices, restrooms, break rooms and closing up',
    instructions: "Use one sheet per visit. Follow the client's site instructions where they differ, and report any problems you find in the issue log.",
    fields: [{ label: 'Business', wide: true }, { label: 'Address', wide: true }, { label: 'Area / floor' }, { label: 'Date and shift' }, { label: 'Crew' }, { label: 'Supervisor' }],
    sections: [
      {
        title: 'Entry and reception',
        items: ['Entry glass and door handles cleaned', 'Floor mats vacuumed or shaken out', 'Reception desk and seating wiped', 'Trash emptied'],
      },
      {
        title: 'Offices and workstations',
        items: [
          'Trash and recycling emptied, liners replaced',
          'Clear desk surfaces dusted (papers left alone)',
          'High-touch points wiped: handles, switches, rails, elevator buttons',
          'Glass and partitions spot-cleaned',
        ],
      },
      {
        title: 'Restrooms',
        items: [
          'Toilets and urinals cleaned and disinfected',
          'Sinks, counters and mirrors cleaned',
          'Soap, paper towels and toilet paper restocked',
          'Dispensers checked and working',
          'Floors mopped and drains checked',
        ],
      },
      {
        title: 'Break room and kitchen',
        items: ['Counters, tables and sink cleaned', 'Microwave and outside of appliances wiped', 'Trash and recycling emptied'],
      },
      {
        title: 'Floors',
        items: ['Carpets vacuumed', 'Hard floors swept and mopped', 'Spills and spots treated'],
      },
      {
        title: 'Closing up',
        items: [
          'Trash taken to the dumpster',
          'Equipment cleaned and stored',
          'Lights, doors and alarm set per client instructions',
          'Problems reported to the client',
        ],
      },
    ],
    tables: [{ title: 'Issue log', columns: ['Area', 'What you found', 'Reported to', 'Time'], rows: 4, widths: [0.2, 0.46, 0.2, 0.14] }],
    signoff: ['Crew lead', 'Supervisor', 'Date'],
    version: V,
  },
];

/** Rows of the homeowner comparison table. */
export const COMPARE_ROWS = ['License verified', 'Insurance received', 'Price', 'Start date', 'Finish date', 'Warranty', 'References checked'];

export const getChecklist = (slug: string) => CHECKLISTS.find((c) => c.slug === slug);

export function scoreAssessment(c: Checklist, answers: Record<string, number | undefined>) {
  const items = c.sections.flatMap((s, si) => s.items.map((_, ii) => `${si}.${ii}`));
  const answered = items.filter((k) => answers[k] !== undefined);
  const points = answered.reduce((sum, k) => sum + (answers[k] || 0), 0);
  const max = items.length * 2;
  const bySection = c.sections.map((s, si) => {
    const keys = s.items.map((_, ii) => `${si}.${ii}`);
    const p = keys.reduce((sum, k) => sum + (answers[k] || 0), 0);
    return { title: s.title, points: p, max: keys.length * 2, pct: (p / (keys.length * 2)) * 100 };
  });
  return { points, max, pct: max ? (points / max) * 100 : 0, answered: answered.length, total: items.length, bySection };
}
