'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { Download, Info, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import SavedCalcs from '@/components/toolbox/SavedCalcs';
import PropertyNextStep from '@/components/toolbox/PropertyNextStep';
import ToolDocument, { DocRows, DocSection, type DocBrand } from '@/components/toolbox/ToolDocument';
import { Card, Faqs, HowFigured, NumberField, Related, ResultPanel, Rows, StickyAnswer, ToolPage, inputClass, num } from '@/components/toolbox/ToolParts';
import { money, pct } from '@/lib/toolbox/calculators';
import { fixAndFlip, maxOffer, meetsGoal, rentalProperty, sellerNet, yearlyNoi, type FlipInputs, type RentalInputs, type SellerInputs } from '@/lib/toolbox/property';

type Unit = '$' | '%' | 'sq ft' | '';
type Field = [key: string, label: string, unit: Unit, help?: string];
type Group = { title: string; sub?: string; fields: Field[] };
/** The numbers investors ask for first: short name, value, what it means. */
type KeyNumber = { name: string; value: string; note: string; warn?: boolean };
type Answer = { keys?: KeyNumber[]; label: string; value: string; line: string; warn?: boolean; rows: Array<[string, string]>; math: Array<[string, string]> };
type Config = {
  title: string; accent: string; intro: string; docTitle: string; empty: string; required: string[];
  groups: Group[];
  solve: (n: Record<string, number>) => { ok: true; answer: Answer } | { ok: false; error: string };
  how: ReactNode; faqs: Array<[string, string]>; related: { text: string; links: Array<[string, string]> };
  next: 'investor' | 'seller';
};

const signed = (n: number) => (n < 0 ? `-${money(-n)}` : money(n));

const RENTAL: Config = {
  title: 'Rental Property', accent: 'Calculator', docTitle: 'Rental Property Worksheet', next: 'investor',
  intro: 'See what a rental puts in your pocket each month after the loans, taxes, insurance and repairs, and check it against your own goals. Works for one unit or many.',
  empty: 'Enter the price and the monthly rent to see your cash flow.', required: ['price', 'rent'],
  groups: [
    { title: 'Buying it', sub: 'Paying cash? Put 100% down and skip the loan boxes.', fields: [
      ['price', 'Purchase price', '$'], ['units', 'Number of units', '', 'Leave blank for a single house.'], ['downPct', 'Down payment', '%'], ['ratePct', 'Loan interest rate', '%'], ['years', 'Loan length in years', ''], ['mortgageInsurance', 'Mortgage insurance a month', '$', 'Lenders often ask for it with less than 20% down.'], ['loanFees', 'Loan fees and points', '$'], ['closing', 'Other closing costs', '$', 'Title, attorney, inspection, appraisal, recording, prepaid taxes and insurance.'], ['repairs', 'Repairs before you can rent it', '$'], ['arv', 'Value after repairs, ARV (optional)', '$', 'Used for your maximum offer. Base it on recent sales nearby.'], ['rulePct', 'Percent of ARV to use (optional)', '%', 'The 70% rule uses 70.'], ['reserves', 'Cash set aside at the start', '$', 'For the first vacancy or surprise repair.'],
    ] },
    { title: 'More financing (optional)', sub: 'For a second loan, money from the seller or a private lender. Skip it if you only have one loan.', fields: [
      ['secondLoan', 'Second loan amount', '$'], ['secondRatePct', 'Second loan interest rate', '%'], ['secondYears', 'Second loan length in years', ''], ['noteLoan', 'Private or seller note', '$', 'Counted as interest-only. You still owe the full amount when it comes due.'], ['noteRatePct', 'Note interest rate', '%'], ['sellerCredit', 'Credit from the seller at closing', '$', 'Enter the full purchase price above. This comes off the cash you bring.'],
    ] },
    { title: 'Money in, each month', fields: [
      ['rent', 'Total rent for every unit', '$', 'Use what it rents for today, not what you hope for.'], ['parking', 'Parking and storage', '$'], ['laundry', 'Laundry', '$'], ['otherIncome', 'Pet rent and other income', '$'], ['vacancyPct', 'Vacancy', '%', 'The share of the year you expect it to sit empty. One month is about 8%.'],
    ] },
    { title: 'Money out', fields: [
      ['taxes', 'Property taxes a year', '$', 'Taxes can go up after a sale. Check with the county.'], ['insurance', 'Insurance a year', '$'], ['hoa', 'HOA a month', '$'], ['water', 'Water, sewer and trash you pay a month', '$'], ['power', 'Electric and gas you pay a month', '$'], ['grounds', 'Lawn, snow and pest control a month', '$'], ['license', 'Rental license and inspections a year', '$'], ['admin', 'Accounting, legal and software a year', '$'],
      ['maintenancePct', 'Repairs and upkeep', '%', 'Percent of the rent you collect.'], ['replacePct', 'Saving for big items', '%', 'Percent of rent set aside for a roof, HVAC or water heater.'], ['managementPct', 'Property manager', '%', 'Percent of rent. Enter it even if you manage it yourself, to see if the deal still works.'],
    ] },
    { title: 'Your goals (optional)', sub: 'Type in your own targets and each result will say if it meets them. Blank ones are skipped.', fields: [
      ['goalUnit', 'Cash flow per unit a month, at least', '$'], ['goalCoc', 'ROI (cash-on-cash), at least', '%'], ['goalCap', 'Cap rate, at least', '%'], ['goalDscr', 'Debt coverage (DSCR), at least', ''], ['goalGrm', 'Gross rent multiplier (GRM), at most', ''], ['goalUnitPrice', 'Price per unit, at most', '$'], ['goalLtv', 'Loans compared to price, at most', '%'], ['marketCapPct', 'Cap rate buyers want in that area', '%', 'Used to estimate what the property is worth from its income. Ask a commercial broker or appraiser.'],
    ] },
  ],
  solve: (n) => {
    const cashSide = n.closing + n.loanFees + n.reserves;
    const r = rentalProperty({
      ...(n as unknown as RentalInputs),
      closing: cashSide,
      otherIncome: n.otherIncome + n.parking + n.laundry,
      utilities: n.water + n.power + n.grounds + (n.license + n.admin) / 12,
    });
    if (!r.ok) return r;
    const v = r.value;
    const units = n.units || 1;
    const goals: Array<boolean | null> = [];
    const check = (text: string, value: number | null, goal: number, want: 'at least' | 'at most') => {
      const met = meetsGoal(value, goal, want);
      goals.push(met);
      return met === null ? text : `${text} · ${met ? 'meets goal' : 'misses goal'}`;
    };
    const rows: Array<[string, string]> = [
      ...((units > 1 || n.goalUnit > 0) ? ([['Cash flow per unit a month', check(signed(v.perUnit), v.perUnit, n.goalUnit, 'at least')]] as Array<[string, string]>) : []),
      ['ROI (cash-on-cash)', check(v.cashOnCash === null ? 'No cash in' : pct(v.cashOnCash), v.cashOnCash === null && v.cashFlow < 0 ? -1 : v.cashOnCash, n.goalCoc, 'at least')],
      ['Cap rate', check(pct(v.capRate), v.capRate, n.goalCap, 'at least')],
      ['Debt coverage (DSCR)', check(v.dscr === null ? 'No loan' : v.dscr.toFixed(2), v.dscr, n.goalDscr, 'at least')],
      ['Gross rent multiplier (GRM)', check(v.grm.toFixed(2), v.grm, n.goalGrm, 'at most')],
      ...((units > 1 || n.goalUnitPrice > 0) ? ([['Price per unit', check(money(v.pricePerUnit), v.pricePerUnit, n.goalUnitPrice, 'at most')]] as Array<[string, string]>) : []),
      ['Loans compared to price', check(pct(v.loanToPrice), v.loanToPrice, n.goalLtv, 'at most')],
      [v.cashIn < 0 ? 'Cash back to you at closing' : 'Cash you need to buy it', money(Math.abs(v.cashIn))],
      ['Total borrowed', money(v.borrowed)],
      ['Income after costs, a year (NOI)', signed(v.noiYear)],
      ['Costs as a share of income', pct(v.expenseRatio)],
      ['Break-even income a month', v.breakEvenIncome === null ? 'Not possible' : money(v.breakEvenIncome)],
      ...(v.worth !== null ? ([['Worth, based on its income', v.worth > 0 ? money(v.worth) : 'No income to value']] as Array<[string, string]>) : []),
    ];
    const mao = n.arv > 0 && n.rulePct > 0 ? n.arv * (n.rulePct / 100) - n.repairs : null;
    const keys: KeyNumber[] = [
      { name: 'ROI', value: v.cashOnCash === null ? 'No cash in' : pct(v.cashOnCash), note: 'A year of cash flow ÷ your cash in', warn: v.cashFlow < 0 },
      { name: 'NOI', value: signed(v.noiYear), note: 'A year, before the loan', warn: v.noiYear < 0 },
      { name: 'MAO', value: mao === null ? 'Add ARV' : mao > 0 ? money(mao) : '$0', note: mao === null ? 'And the percent to use' : n.price > mao ? 'Your price is over this' : 'Your price is within this', warn: mao !== null && n.price > mao },
      { name: 'ARV', value: n.arv > 0 ? money(n.arv) : 'Not entered', note: 'Value after repairs' },
    ];
    const set = goals.filter((g) => g !== null);
    if (set.length) rows.unshift(['Goals met', `${set.filter(Boolean).length} of ${set.length}`]);
    return { ok: true, answer: {
      keys,
      label: 'Cash flow each month', value: signed(v.cashFlow), warn: v.cashFlow < 0,
      line: v.cashFlow >= 0 ? `left over after every cost you entered. That's ${money(v.cashFlow * 12)} a year.` : `You'd be adding ${money(-v.cashFlow)} of your own money every month.`,
      rows,
      math: [['Income after vacancy', money(v.collected)], ['Operating costs', `-${money(v.expenses)}`], ['Loan payments and mortgage insurance', `-${money(v.payment)}`], ['Cash flow each month', signed(v.cashFlow)]],
    } };
  },
  how: (<>
    <p><strong className="text-white">Cash flow</strong> = rent collected, minus operating costs, minus the loan payment.</p>
    <p><strong className="text-white">Cap rate</strong> = a year of income after operating costs, before the loan ÷ purchase price.</p>
    <p><strong className="text-white">ROI</strong> = a year of cash flow ÷ the cash you put in. Investors also call it cash-on-cash return.</p>
    <p><strong className="text-white">NOI</strong> (net operating income) = a year of rent collected minus operating costs, before any loan payment.</p>
    <p><strong className="text-white">MAO</strong> (maximum allowable offer) = ARV × your percent, minus repairs. <strong className="text-white">ARV</strong> is what it should be worth once repairs are done.</p>
    <p><strong className="text-white">GRM</strong> = purchase price ÷ a year of full rent. A quick way to compare listings, since it ignores expenses.</p>
    <p><strong className="text-white">DSCR</strong> = income after operating costs ÷ the loan payment. Under 1.00 means the rent doesn&apos;t cover the loan.</p>
    <p><strong className="text-white">Loans compared to price</strong> = everything you borrow ÷ the purchase price. A lender may use the appraised value instead.</p>
    <p><strong className="text-white">Worth, based on its income</strong> = a year of income after operating costs ÷ the cap rate you entered.</p>
    <p><strong className="text-white">Cash you need</strong> = down payment, closing costs, repairs and reserves, minus a second loan, a note and any seller credit. Your earnest money is part of it, not on top of it.</p>
    <p><strong className="text-white">Break-even income</strong> = the monthly rent and other income it takes, before vacancy, to end up at zero.</p>
    <p>It doesn&apos;t include income tax, depreciation or future changes in value or rent.</p>
  </>),
  faqs: [
    ['What is a good cash flow or cap rate?', "It depends on the area, the condition of the property and what you want from it. Run a few properties the same way and compare them to each other."],
    ['Why count repairs if nothing is broken?', "Because something will be. A roof or a furnace can wipe out a year of cash flow if you never set anything aside."],
    ['Can I use this for a duplex or an apartment building?', 'Yes. Add up the rent for every unit and enter the total.'],
  ],
  related: { text: 'Walking a property soon? Take the checklist with you.', links: [['Rental Property Walkthrough', '/tools/rental-property-walkthrough'], ['Fix and Flip Calculator', '/tools/fix-and-flip']] },
};

const FLIP: Config = {
  title: 'Fix and Flip', accent: 'Calculator', docTitle: 'Fix and Flip Worksheet', next: 'investor',
  intro: "Work backward from what the house will sell for, and find the most you can pay and still make the profit you want.",
  empty: 'Enter what it should sell for once it is fixed up.', required: ['arv'],
  groups: [
    { title: 'The finished house', fields: [
      ['arv', 'Sale price after repairs (ARV)', '$', 'Base it on recent sales of similar, fixed-up homes nearby.'], ['profit', 'Profit you want', '$'], ['commissionPct', 'Realtor commissions', '%'], ['sellClosingPct', 'Your closing costs to sell', '%'], ['staging', 'Photos, staging and cleaning', '$'], ['buyerCredits', 'Credits to the buyer', '$'],
    ] },
    { title: 'Repairs', sub: 'Fill in the lines you have bids for. Have one total? Put it in the last box and leave the rest blank.', fields: [
      ['roof', 'Roof and gutters', '$'], ['exterior', 'Siding, brick and outside paint', '$'], ['windows', 'Windows and doors', '$'], ['foundation', 'Foundation and structure', '$'],
      ['hvac', 'Heating and air', '$'], ['plumbing', 'Plumbing and water heater', '$'], ['electrical', 'Electrical', '$'], ['kitchen', 'Kitchen and appliances', '$'],
      ['baths', 'Bathrooms', '$'], ['flooring', 'Flooring', '$'], ['walls', 'Drywall, trim and inside paint', '$'], ['yard', 'Yard, driveway, fence and deck', '$'],
      ['demo', 'Demo, dumpster and cleanup', '$'], ['permits', 'Permits, plans and inspections', '$'], ['repairs', 'Everything else, or one total', '$'], ['cushionPct', 'Cushion for surprises', '%', 'Extra on top of the repairs.'],
    ] },
    { title: 'Buying and holding', fields: [
      ['buying', 'Your closing costs to buy', '$', 'Title, attorney, inspection, appraisal, back taxes or liens you take on.'], ['loanCosts', 'Loan fees and points', '$'], ['months', 'Months until it sells', '', 'Repairs, time on the market and time to close.'], ['interest', 'Loan interest a month', '$'], ['taxes', 'Property taxes a month', '$'], ['insurance', 'Insurance a month', '$', 'Empty houses usually need a special policy.'], ['utilities', 'Utilities a month', '$'], ['monthly', 'HOA, lawn and security a month', '$'], ['fee', 'Wholesale fee', '$', 'Yours, if you plan to assign the contract, or the one you pay a wholesaler.'],
    ] },
    { title: 'Have a price already?', fields: [['price', 'Asking or offer price (optional)', '$', 'Shows your profit at that price.']] },
  ],
  solve: (n) => {
    const REPAIRS = ['roof', 'exterior', 'windows', 'foundation', 'hvac', 'plumbing', 'electrical', 'kitchen', 'baths', 'flooring', 'walls', 'yard', 'demo', 'permits', 'repairs'];
    const extras = n.staging + n.buyerCredits;
    const r = fixAndFlip({
      ...(n as unknown as FlipInputs),
      repairs: REPAIRS.reduce((t, k) => t + n[k], 0),
      monthly: n.monthly + n.interest + n.taxes + n.insurance + n.utilities,
      sellingPct: n.commissionPct + n.sellClosingPct,
      buying: n.buying + extras,
    });
    if (!r.ok) return r;
    const v = r.value;
    const at = n.price > 0 ? n.price : v.maxOffer;
    const profitAt = v.breakEvenPrice - at;
    const putIn = at + v.costs - v.selling;
    const keys: KeyNumber[] = [
      { name: 'ROI', value: putIn > 0 && at > 0 ? pct((profitAt / putIn) * 100) : 'No deal', note: n.price > 0 ? `If you pay ${money(n.price)}` : 'If you pay your MAO', warn: profitAt < 0 || at <= 0 },
      { name: 'Profit', value: at > 0 ? signed(profitAt) : 'No deal', note: 'Before income tax', warn: profitAt < 0 || at <= 0 },
      { name: 'MAO', value: v.maxOffer > 0 ? money(v.maxOffer) : '$0', note: 'And still make your profit', warn: v.maxOffer <= 0 },
      { name: 'ARV', value: money(n.arv), note: 'Sale price after repairs' },
    ];
    return { ok: true, answer: {
      keys,
      label: 'Most you can pay', value: v.maxOffer > 0 ? money(v.maxOffer) : '$0', warn: v.maxOffer <= 0,
      line: v.maxOffer > 0 ? `and still make ${money(n.profit)} if your numbers hold.` : "The costs and the profit you want add up to more than it will sell for.",
      rows: [
        ...(v.profitAtPrice !== null ? ([[`${v.profitAtPrice < 0 ? 'Loss' : 'Profit'} at ${money(n.price)}`, signed(v.profitAtPrice)], [`Return on what you put in at that price`, pct(v.returnAtPrice || 0)]] as Array<[string, string]>) : []),
        ['Break-even purchase price', signed(v.breakEvenPrice)],
        ['Repairs with cushion', money(v.repairs)],
        ['Cost to hold', money(v.holding)],
        ['Cost to sell', money(v.selling + extras)],
        ['Buying, loan and wholesale fees', money(n.buying + n.loanCosts + n.fee)],
      ],
      math: [['Sale price after repairs', money(n.arv)], ['All costs except the purchase', `-${money(v.costs)}`], ['Profit you want', `-${money(n.profit)}`], ['Most you can pay', signed(v.maxOffer)]],
    } };
  },
  how: (<>
    <p>Most you can pay = sale price after repairs, minus repairs with cushion, closing costs, loan costs, holding costs, selling costs and any wholesale fee, minus the profit you want.</p>
    <p><strong className="text-white">MAO</strong> (maximum allowable offer) is the most you can pay. <strong className="text-white">ARV</strong> (after-repair value) is the sale price once it&apos;s fixed up. <strong className="text-white">ROI</strong> is the return line below.</p>
    <p>Break-even is the same math with no profit. Pay more than that and you lose money.</p>
    <p>Return = profit ÷ everything you pay before it sells: the price, repairs, buying, loan, holding, staging and fees.</p>
    <p>Profit is before income tax.</p>
  </>),
  faqs: [
    ['How do I find the sale price after repairs?', "Look at recent sales of similar homes nearby that are already fixed up. A local realtor can pull those for you."],
    ['How much cushion should I add?', "That depends on the age of the house and how much you can see. The less you know about what's behind the walls, the more you want."],
    ['What if the seller wants more than this price?', "Then something else has to change: the repairs, the timeline or the profit. If none of them can, it's not the right deal at that price."],
  ],
  related: { text: 'Thinking of keeping it instead? See what it makes as a rental.', links: [['Rental Property Calculator', '/tools/rental-property'], ['Hiring a Contractor Checklist', '/tools/hiring-a-contractor']] },
};

const SELLER: Config = {
  title: 'Home Sale', accent: 'Calculator', docTitle: 'Home Sale Worksheet', next: 'seller',
  intro: "Get an idea of what you'd walk away with after you pay off the mortgage and cover the cost of selling.",
  empty: 'Enter the price you think your home will sell for.', required: ['price'],
  groups: [
    { title: 'The sale', fields: [['price', 'Sale price', '$', 'A local realtor can help you with a realistic number.'], ['payoff', 'What you owe on the mortgage', '$', 'Ask your lender for a payoff amount. It is usually a little more than the balance on your statement.'], ['otherLiens', 'Home equity loan or other liens', '$']] },
    { title: 'Cost to sell', fields: [['listingPct', 'Your realtor\'s commission', '%', 'Negotiable. Enter what you have agreed to.'], ['buyerPct', 'Buyer\'s realtor, if you pay it', '%', 'Negotiable. Enter 0 if you are not offering it.'], ['title', 'Title, escrow and attorney fees', '$'], ['transfer', 'Transfer tax and recording', '$', 'Depends on your state and county.'], ['warranty', 'Home warranty for the buyer', '$'], ['hoa', 'HOA dues and transfer fees', '$'], ['credits', 'Money you give the buyer', '$', 'Help with their closing costs or a repair credit.'], ['taxes', 'Property taxes due at closing', '$'], ['otherCosts', 'Other closing costs', '$']] },
    { title: 'Getting ready', fields: [['repairs', 'Repairs', '$'], ['cleaning', 'Deep cleaning and carpets', '$'], ['yard', 'Yard and curb appeal', '$'], ['staging', 'Staging, photos and storage', '$'], ['inspection', 'Pre-listing inspection', '$'], ['moving', 'Moving costs', '$'], ['overlap', 'Paying for two homes at once', '$', 'Extra mortgage, rent or utilities during the move.']] },
  ],
  solve: (n) => {
    const fees = n.title + n.transfer + n.warranty + n.hoa + n.otherCosts;
    const prep = n.repairs + n.cleaning + n.yard + n.staging + n.inspection;
    const input: SellerInputs = { price: n.price, payoff: n.payoff, otherLiens: n.otherLiens, commissionPct: n.listingPct + n.buyerPct, closingPct: 0, repairs: prep, credits: n.credits + fees, taxes: n.taxes, moving: n.moving + n.overlap };
    const r = sellerNet(input);
    const lower = sellerNet({ ...input, price: n.price * 0.95 });
    if (!r.ok) return r;
    const v = r.value;
    return { ok: true, answer: {
      label: v.net < 0 ? 'You would be short' : 'You walk away with about', value: money(Math.abs(v.net)), warn: v.net < 0,
      line: v.net < 0 ? 'What you owe and the cost to sell add up to more than the price. Talk with your lender and a realtor before you list.' : 'after the loan and every cost you entered.',
      rows: [['Paid off at closing', money(v.owed)], ['Commissions', money(v.commission)], ['Closing costs, credits and taxes', money(fees + n.credits + n.taxes)], ['Getting ready and moving', money(prep + n.moving + n.overlap)], ['If it sells for 5% less', lower.ok ? signed(lower.value.net) : '']],
      math: [['Sale price', money(n.price)], ['Loans paid off', `-${money(v.owed)}`], ['All costs of selling', `-${money(v.costs)}`], [v.net < 0 ? 'Short by' : 'What you walk away with', money(Math.abs(v.net))]],
    } };
  },
  how: (<>
    <p>Sale price, minus the loans you pay off, minus commissions, closing costs, credits, taxes, repairs and moving.</p>
    <p>This is an estimate. Your title company or closing attorney gives you the exact figure before you close. It doesn&apos;t include income tax on the sale.</p>
  </>),
  faqs: [
    ['Is this the exact amount I will get?', "No. It's an estimate from the numbers you enter. The final figure comes from your title company or closing attorney."],
    ['Should I fix things before I sell?', 'Some repairs help and some never pay you back. Ask your realtor which ones matter for homes like yours before you spend the money.'],
  ],
  related: { text: 'Getting ready to list? Start with the room-by-room prep list.', links: [['Home Sale Prep Checklist', '/tools/home-sale-prep']] },
};

const OFFER: Config = {
  title: 'Maximum Offer', accent: 'Calculator', docTitle: 'Maximum Offer Worksheet', next: 'investor',
  intro: 'Find your top offer on a house that needs work, using the 70% rule or any percent you choose. Then see what paying more does to your profit.',
  empty: 'Enter what it should sell for once it is fixed up, and the percent you want to use.', required: ['arv', 'rulePct'],
  groups: [
    { title: 'The house', fields: [
      ['arv', 'Sale price after repairs (ARV)', '$', 'The number everything else depends on. Use recent sales nearby that are close in size and already fixed up.'], ['rulePct', 'Percent of that price', '%', 'The 70% rule uses 70. The rest has to cover your profit and the cost to buy, borrow and sell.'], ['list', 'Asking price or your offer (optional)', '$', 'Shows your ROI at that price.'], ['sqft', 'Square feet', 'sq ft'],
    ] },
    { title: 'Repairs', sub: 'No bids yet? Use a cost per square foot. Once you have bids, enter the total and it takes over.', fields: [
      ['repairPerSqft', 'Repair cost per square foot', '$', 'Ask a local contractor what light, average and full remodels run right now.'], ['repairTotal', 'Total from your bids', '$'], ['cushionPct', 'Cushion for surprises', '%', 'Extra on top of the repairs.'],
    ] },
    { title: 'Holding it', fields: [
      ['months', 'Months until it sells', '', 'Repairs, time on the market and time to close.'], ['taxes', 'Property taxes a month', '$'], ['insurance', 'Insurance a month', '$', 'Empty houses usually need a special policy.'], ['utilities', 'Utilities a month', '$'], ['hoa', 'HOA a month', '$'], ['upkeep', 'Lawn, pool, pest and security a month', '$'],
    ] },
    { title: 'Buying and selling', fields: [
      ['buyPct', 'Your closing costs to buy', '%', 'Percent of your offer.'], ['commissionPct', 'Realtor commissions when you sell', '%', 'Percent of the sale price. Negotiable.'], ['sellClosingPct', 'Your closing costs to sell', '%', 'Percent of the sale price.'],
    ] },
    { title: 'Borrowing (optional)', sub: 'Leave it blank if you are paying cash.', fields: [
      ['borrowPct', 'How much you will borrow', '%', 'Percent of the offer, repairs and holding costs together.'], ['ratePct', 'Interest rate', '%'], ['points', 'Points', '%', 'One point is 1% of the loan.'],
    ] },
    { title: 'If you keep it as a rental (optional)', sub: 'Fill this in to see the NOI. It uses the taxes, insurance and HOA you entered above.', fields: [
      ['rent', 'Monthly rent once it is fixed up', '$'], ['vacancyPct', 'Vacancy', '%', 'One empty month a year is about 8%.'], ['costPct', 'Repairs, big items and management', '%', 'Percent of the rent you collect.'], ['landlord', 'Utilities and lawn you would pay a month', '$'],
    ] },
  ],
  solve: (n) => {
    const r = maxOffer({
      arv: n.arv, rulePct: n.rulePct, sqft: n.sqft, repairPerSqft: n.repairPerSqft, repairTotal: n.repairTotal, cushionPct: n.cushionPct,
      months: n.months, monthly: n.taxes + n.insurance + n.utilities + n.hoa + n.upkeep, buyPct: n.buyPct, sellPct: n.commissionPct + n.sellClosingPct,
      borrowPct: n.borrowPct, ratePct: n.ratePct, points: n.points, list: n.list,
    });
    if (!r.ok) return r;
    const v = r.value;
    const m = v.main;
    const loan = n.borrowPct > 0;
    const profit = (o: typeof m) => (loan ? o.profitLoan : o.profitCash);
    const gap = n.list - m.offer;
    const noi = n.rent > 0 ? yearlyNoi({ rent: n.rent, vacancyPct: n.vacancyPct, costPct: n.costPct, fixedMonthly: n.taxes + n.insurance + n.hoa + n.landlord }) : null;
    const keys: KeyNumber[] = [
      { name: 'ROI', value: m.offer > 0 ? pct(m.roi) : 'No deal', note: 'If you pay your MAO', warn: m.offer <= 0 || m.roi < 0 },
      v.atList
        ? { name: 'ROI at your price', value: pct(v.atList.roi), note: `If you pay ${money(n.list)}`, warn: v.atList.roi < 0 }
        : { name: 'Profit', value: m.offer > 0 ? signed(profit(m)) : 'No deal', note: 'If you pay your MAO', warn: m.offer <= 0 || profit(m) < 0 },
      { name: 'MAO', value: m.offer > 0 ? money(m.offer) : '$0', note: 'Your maximum offer', warn: m.offer <= 0 },
      { name: 'ARV', value: money(n.arv), note: 'Sale price after repairs' },
      { name: 'NOI', value: noi === null ? 'Add the rent' : signed(noi), note: noi === null ? 'In the rental boxes' : 'A year as a rental, before a loan', warn: noi !== null && noi < 0 },
      ...(noi !== null && m.offer > 0 ? [{ name: 'Cap rate', value: pct((noi / m.allIn) * 100), note: 'NOI ÷ what you have in it' }] : []),
    ];
    return { ok: true, answer: {
      keys,
      label: 'Your top offer (MAO)', value: m.offer > 0 ? money(m.offer) : '$0', warn: m.offer <= 0,
      line: m.offer > 0 ? `${n.rulePct}% of the sale price, minus repairs and holding costs.` : 'The repairs and holding costs use up the whole budget. This one does not work at any price.',
      rows: m.offer <= 0 ? [['Repairs with cushion', money(v.base + v.cushion)], ['Cost to hold', money(v.holding)]] : [
        ...(n.list > 0 ? ([[gap > 0 ? 'That price is over your top offer by' : 'That price is under your top offer by', money(Math.abs(gap))]] as Array<[string, string]>) : []),
        ...(n.list > 0 && n.sqft > 0 ? ([['Price per square foot', money(n.list / n.sqft)]] as Array<[string, string]>) : []),
        [loan ? 'Profit after the loan, at your top offer' : 'Profit paying cash, at your top offer', signed(profit(m))],
        ...(v.atList ? ([['Profit at the price you entered', signed(profit(v.atList))]] as Array<[string, string]>) : []),
        ...(loan ? ([['Profit if you paid cash', signed(m.profitCash)], ['Interest and points', money(m.interest + m.pointsCost)], ['Your own cash in the deal', m.ownCash > 0 ? money(m.ownCash) : '$0'], ['ROI on just your own cash', m.returnOwnCash === null ? 'No cash in' : pct(m.returnOwnCash)]] as Array<[string, string]>) : []),
        ['Total in it before selling costs', money(m.allIn + m.interest + m.pointsCost)],
        ['Repairs with cushion', money(v.base + v.cushion)],
        ['Cost to hold', money(v.holding)],
        ...v.higher.filter((o) => o.offer > 0).map((o) => [`Offer at ${o.pct}%: ${money(o.offer)}`, `${profit(o) < 0 ? 'Lose' : 'Make'} ${money(Math.abs(profit(o)))} · ROI ${pct(o.roi)}`] as [string, string]),
      ],
      math: [['Sale price after repairs', money(n.arv)], [`${n.rulePct}% of it`, money(n.arv * (n.rulePct / 100))], ['Repairs', `-${money(v.base)}`], ['Cushion', `-${money(v.cushion)}`], ['Holding costs', `-${money(v.holding)}`], ['Your top offer', signed(m.offer)]],
    } };
  },
  how: (<>
    <p>Top offer = sale price after repairs × your percent, minus repairs, cushion and holding costs.</p>
    <p>Profit = sale price, minus selling costs, your offer, your closing costs, repairs, cushion, holding, and any interest and points.</p>
    <p>Interest is figured on the full loan for every month you own it. If your lender pays out repair money in stages, you may pay less.</p>
    <p><strong className="text-white">ROI</strong> = profit ÷ everything that goes into the deal before it sells: your offer, closing, repairs, cushion, holding, interest and points. It covers the whole time you own it, not a year.</p>
    <p><strong className="text-white">ROI on just your own cash</strong> = the same profit ÷ only the money out of your pocket. Borrowing makes this one look much bigger, and a loss hits just as hard.</p>
    <p><strong className="text-white">MAO</strong> is maximum allowable offer. <strong className="text-white">ARV</strong> is after-repair value.</p>
    <p><strong className="text-white">NOI</strong> (net operating income) = a year of rent after vacancy, minus operating costs, before any loan payment.</p>
    <p>Profit is before income tax.</p>
  </>),
  faqs: [
    ['Is 70% always the right number?', "No. It's a quick way to sort houses, not a law. On a cheaper house the fixed costs take a bigger bite, so 70% can still leave you thin. Watch the profit line, not just the percent."],
    ['How is this different from the Fix and Flip Calculator?', 'This one is fast. Use it to decide if a house is worth a closer look. The Fix and Flip Calculator goes line by line once you have real bids.'],
    ['Why show me the higher percents?', "Because sellers push back. It's easier to hold your number when you can see what each step up costs you."],
  ],
  related: { text: 'Got real bids? Run every line before you sign.', links: [['Fix and Flip Calculator', '/tools/fix-and-flip'], ['Rental Property Calculator', '/tools/rental-property']] },
};

const CONFIGS = { rental: RENTAL, flip: FLIP, seller: SELLER, offer: OFFER };
const TOOL = { rental: 'rental-property', flip: 'fix-and-flip', seller: 'home-sale', offer: 'max-offer' } as const;

/** One screen for the free investor and home seller calculators. */
export default function PropertyCalc({ kind, brand }: { kind: keyof typeof CONFIGS; brand: DocBrand }) {
  const c = CONFIGS[kind];
  const keys = c.groups.flatMap((g) => g.fields.map(([k]) => k));
  const blank = () => Object.fromEntries(keys.map((k) => [k, ''])) as Record<string, string>;
  const [f, setF] = useState<Record<string, string>>(blank);
  const [address, setAddress] = useState('');
  const n = useMemo(() => Object.fromEntries(keys.map((k) => [k, num(f[k])])) as Record<string, number>, [f]); // eslint-disable-line react-hooks/exhaustive-deps
  const filled = c.required.every((k) => f[k].trim() !== '');
  const result = filled ? c.solve(n) : null;
  const a = result && result.ok ? result.answer : null;
  const show = (k: string, unit: Unit) => (unit === '$' ? money(n[k]) : unit === '%' ? `${n[k]}%` : unit ? `${n[k].toLocaleString('en-US')} ${unit}` : String(n[k]));

  return (
    <ToolPage free title={c.title} accent={c.accent} intro={c.intro}>
      <div className="container mx-auto mb-6 max-w-6xl px-4">
        <SavedCalcs
          tool={TOOL[kind]}
          value={{ f, address }}
          defaultName={address.trim().slice(0, 80)}
          freeAccount={kind === 'seller' ? 'homeowner' : 'investor'}
          onLoad={(d) => {
            setF({ ...blank(), ...(d.f || {}) });
            setAddress(d.address || '');
          }}
        />
      </div>
      <div className="container mx-auto grid max-w-6xl gap-6 px-4 lg:grid-cols-[1.2fr_1fr]">
        <div className="grid min-w-0 content-start gap-6">
          {c.groups.map((g, gi) => (
            <Card key={g.title} title={g.title} sub={g.sub}>
              <div className="grid gap-5 sm:grid-cols-2">
                {gi === 0 && (
                  <label className="block sm:col-span-2">
                    <span className="mb-1.5 block text-sm font-semibold text-white">Property address (optional)</span>
                    <input className={inputClass} value={address} onChange={(e) => setAddress(e.target.value)} />
                  </label>
                )}
                {g.fields.map(([k, label, unit, help]) => (
                  <NumberField key={k} label={label} unit={unit} value={f[k]} help={help} onChange={(v) => setF((s) => ({ ...s, [k]: v }))} />
                ))}
              </div>
            </Card>
          ))}
        </div>

        <ResultPanel>
          {a ? (
            <>
              {a.keys && (
                <dl className="mb-7 grid grid-cols-2 gap-3">
                  {a.keys.map((k, i) => (
                    <div key={k.name} className={`min-w-0 rounded-xl border p-3 ${i === 0 ? 'border-lw-rust bg-lw-rust/10' : 'border-mailer-border'}`}>
                      <dt className="text-xs font-bold uppercase tracking-[0.14em] text-white/70">{k.name}</dt>
                      <dd>
                        <span className={`block break-words text-xl font-bold tabular-nums sm:text-2xl ${k.warn ? 'text-amber-300' : 'text-white'}`}>{k.value}</span>
                        <span className="block text-xs text-white/60">{k.note}</span>
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-white/60">{a.label}</p>
              <p className={`mt-2 break-words text-4xl font-bold tabular-nums sm:text-5xl ${a.warn ? 'text-amber-300' : 'text-lw-rust'}`}>{a.value}</p>
              <p className="mt-2 text-white/70">{a.line}</p>
              <Rows rows={a.rows} />
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Button onClick={() => window.print()} className="rounded-lg bg-lw-rust px-6 py-5 text-white hover:bg-lw-rust-hover">
                  <Download className="mr-2 h-4 w-4" /> Download PDF
                </Button>
                <Button variant="outline" onClick={() => { setF(blank()); setAddress(''); }} className="rounded-lg border-white/30 bg-transparent px-6 py-5 text-white hover:bg-white/10 hover:text-white">
                  <RotateCcw className="mr-2 h-4 w-4" /> Start over
                </Button>
              </div>
            </>
          ) : (
            <p className="flex gap-2 text-white/60">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-lw-rust" />
              {result && !result.ok ? result.error : c.empty}
            </p>
          )}
        </ResultPanel>
      </div>

      <div className="container mx-auto mt-10 grid max-w-6xl grid-cols-1 gap-6 px-4">
        <HowFigured>{c.how}</HowFigured>
        <Faqs items={c.faqs} />
        <Related text={c.related.text} links={c.related.links} />
        <PropertyNextStep kind={c.next} />
      </div>

      {a && <StickyAnswer label={a.keys ? a.keys[0].name : a.label} value={a.keys ? a.keys[0].value : a.value} />}
      {a && (
        <ToolDocument
          title={c.docTitle}
          subtitle={address.trim() || undefined}
          brand={brand}
          headerNote="Free tool"
          footer={<><strong className="text-brand-ink">Made with the ListWorx Toolbox.</strong> An estimate from the numbers entered here. Not tax, legal, lending or investment advice. <span className="font-bold text-brand-orange">listworx.co/toolbox</span></>}
        >
          <div className="mb-3 flex items-center justify-between gap-4 rounded-lg bg-brand-navy px-4 py-2">
            <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-white/70">{a.label}</div>
            <div className="text-xl font-extrabold tabular-nums text-brand-orange">{a.value}</div>
          </div>
          {a.keys && (
            <div className={`mb-4 grid gap-1.5 ${a.keys.length > 5 ? 'grid-cols-6' : a.keys.length === 5 ? 'grid-cols-5' : 'grid-cols-4'}`}>
              {a.keys.map((k) => (
                <div key={k.name} className="min-w-0 rounded-md border border-brand-line px-2 py-1.5">
                  <div className="text-[8px] font-extrabold uppercase tracking-[0.08em] text-brand-orange">{k.name}</div>
                  <div className="text-[13px] font-extrabold tabular-nums text-brand-ink">{k.value}</div>
                  <div className="text-[9px] text-[#6B7686]">{k.note}</div>
                </div>
              ))}
            </div>
          )}
          <div className="grid grid-cols-2 gap-6">
            <div>
              <DocSection title="The math"><DocRows dense totalLast rows={a.math} /></DocSection>
              <DocSection title="Results" splits><DocRows dense rows={a.rows} /></DocSection>
            </div>
            <DocSection title="Numbers entered" splits>
              <DocRows dense rows={c.groups.flatMap((g) => g.fields).filter(([k]) => f[k].trim() !== '').map(([k, l, u]) => [l.replace(' (optional)', ''), show(k, u)] as [string, string])} />
            </DocSection>
          </div>
        </ToolDocument>
      )}
    </ToolPage>
  );
}
