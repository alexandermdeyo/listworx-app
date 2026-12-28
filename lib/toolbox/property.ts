/**
 * Math for the free investor and home seller calculators. Framework-free and
 * tested. Same owner rule as the other tools: every number comes from what the
 * person types. No built-in market rates, averages or pass/fail cutoffs.
 */
export type PropertyResult<T> = { ok: true; value: T } | { ok: false; error: string };
const bad = (error: string): { ok: false; error: string } => ({ ok: false, error });
const valid = (o: Record<string, number>) => Object.values(o).every((v) => Number.isFinite(v) && v >= 0);
const NUMBERS = 'Use numbers of 0 or more. Leave a box blank if it does not apply.';

/** Principal and interest on a fixed-rate loan. */
export function monthlyPayment(loan: number, ratePct: number, years: number) {
  if (loan <= 0 || years <= 0) return 0;
  const r = ratePct / 100 / 12;
  const n = years * 12;
  return r === 0 ? loan / n : (loan * r) / (1 - Math.pow(1 + r, -n));
}

export type RentalInputs = {
  price: number; closing: number; repairs: number; downPct: number; ratePct: number; years: number;
  rent: number; otherIncome: number; vacancyPct: number; taxes: number; insurance: number; hoa: number;
  utilities: number; maintenancePct: number; replacePct: number; managementPct: number;
  /** Mortgage insurance a month, added to the loan payment. */
  mortgageInsurance?: number;
  units?: number;
  secondLoan?: number; secondRatePct?: number; secondYears?: number;
  /** Interest-only loan from a private lender or the seller. */
  noteLoan?: number; noteRatePct?: number;
  /** Money the seller gives you at closing. */
  sellerCredit?: number;
  /** Cap rate buyers want in that area, to estimate what the property is worth. */
  marketCapPct?: number;
};
export function rentalProperty(i: RentalInputs) {
  if (!valid(i)) return bad(NUMBERS);
  if (i.price <= 0 || i.rent <= 0) return bad('Enter the purchase price and the monthly rent.');
  if (i.downPct > 100) return bad('The down payment can not be more than 100%.');
  if (i.vacancyPct >= 100) return bad('Vacancy has to be under 100%.');
  const down = i.price * (i.downPct / 100);
  const loan = i.price - down;
  if (loan > 0 && i.years <= 0) return bad('Enter the loan length in years, or 100% down for a cash purchase.');
  const second = i.secondLoan || 0;
  const note = i.noteLoan || 0;
  if (second > 0 && !i.secondYears) return bad('Enter how many years you have to pay back the second loan.');
  const units = i.units || 1;
  if (units < 1) return bad('Enter at least 1 unit.');
  const gross = i.rent + i.otherIncome;
  const collected = gross * (1 - i.vacancyPct / 100);
  const expenses = i.taxes / 12 + i.insurance / 12 + i.hoa + i.utilities + collected * ((i.maintenancePct + i.replacePct + i.managementPct) / 100);
  const noiMonthly = collected - expenses;
  const payment = monthlyPayment(loan, i.ratePct, i.years) + (loan > 0 ? i.mortgageInsurance || 0 : 0)
    + monthlyPayment(second, i.secondRatePct || 0, i.secondYears || 0) + (note * (i.noteRatePct || 0)) / 100 / 12;
  const pctCosts = (i.maintenancePct + i.replacePct + i.managementPct) / 100;
  const fixedCosts = i.taxes / 12 + i.insurance / 12 + i.hoa + i.utilities;
  const cashFlow = noiMonthly - payment;
  const cashIn = down + i.closing + i.repairs - second - note - (i.sellerCredit || 0);
  const borrowed = loan + second + note;
  return {
    ok: true as const,
    value: {
      collected, expenses, noiYear: noiMonthly * 12, loan, payment, cashFlow, cashIn,
      capRate: ((noiMonthly * 12) / i.price) * 100,
      /** Total rent and other income needed each month, before vacancy, for cash flow of zero. Null when percentage costs use up all the rent. */
      breakEvenIncome: pctCosts < 1 ? (fixedCosts + payment) / (1 - pctCosts) / (1 - i.vacancyPct / 100) : null,
      /** Asking or purchase price ÷ a year of scheduled rent. */
      grm: i.price / (i.rent * 12),
      cashOnCash: cashIn > 0 ? ((cashFlow * 12) / cashIn) * 100 : null,
      dscr: payment > 0 ? noiMonthly / payment : null,
      borrowed,
      loanToPrice: (borrowed / i.price) * 100,
      expenseRatio: collected > 0 ? (expenses / collected) * 100 : 0,
      perUnit: cashFlow / units,
      pricePerUnit: i.price / units,
      worth: i.marketCapPct ? (noiMonthly * 12) / (i.marketCapPct / 100) : null,
    },
  };
}

export type FlipInputs = {
  arv: number; repairs: number; cushionPct: number; buying: number; months: number; monthly: number;
  loanCosts: number; sellingPct: number; profit: number; fee: number; price: number;
};
export function fixAndFlip(i: FlipInputs) {
  if (!valid(i)) return bad(NUMBERS);
  if (i.arv <= 0) return bad('Enter what the house should sell for once it is fixed up.');
  if (i.sellingPct >= 100) return bad('Selling costs have to be under 100%.');
  const repairs = i.repairs * (1 + i.cushionPct / 100);
  const holding = i.monthly * i.months;
  const selling = i.arv * (i.sellingPct / 100);
  const costs = repairs + i.buying + holding + i.loanCosts + selling + i.fee;
  const maxOffer = i.arv - costs - i.profit;
  return {
    ok: true as const,
    value: { repairs, holding, selling, costs, maxOffer, breakEvenPrice: i.arv - costs, profitAtPrice: i.price > 0 ? i.arv - costs - i.price : null, returnAtPrice: i.price > 0 ? ((i.arv - costs - i.price) / (i.price + costs - selling)) * 100 : null },
  };
}

export type SellerInputs = {
  price: number; payoff: number; otherLiens: number; commissionPct: number; closingPct: number; repairs: number; credits: number; taxes: number; moving: number;
};
export function sellerNet(i: SellerInputs) {
  if (!valid(i)) return bad(NUMBERS);
  if (i.price <= 0) return bad('Enter the price you think the home will sell for.');
  if (i.commissionPct + i.closingPct >= 100) return bad('Commission and closing costs have to be under 100% of the price.');
  const commission = i.price * (i.commissionPct / 100);
  const closing = i.price * (i.closingPct / 100);
  const costs = commission + closing + i.repairs + i.credits + i.taxes + i.moving;
  const owed = i.payoff + i.otherLiens;
  return { ok: true as const, value: { commission, closing, costs, owed, net: i.price - costs - owed } };
}

/** Checks a result against a goal the person typed in. Null when they left the goal blank. */
export function meetsGoal(value: number | null, goal: number, want: 'at least' | 'at most'): boolean | null {
  if (!(goal > 0)) return null;
  if (value === null) return want === 'at least';
  return want === 'at least' ? value >= goal - 1e-9 : value <= goal + 1e-9;
}

export type MaxOfferInputs = {
  arv: number; rulePct: number; sqft: number; repairPerSqft: number; repairTotal: number; cushionPct: number;
  months: number; monthly: number; buyPct: number; sellPct: number;
  borrowPct: number; ratePct: number; points: number;
  /** Asking price, or the price you plan to offer: works out the deal at that number too. */
  list?: number;
};
export type OfferAt = {
  pct: number; offer: number; buying: number; allIn: number; profitCash: number; returnCash: number;
  loan: number; interest: number; pointsCost: number; profitLoan: number; ownCash: number; returnOwnCash: number | null;
  /** Everything put in before it sells, interest and points included, and profit as a share of it. */
  totalIn: number; roi: number;
};
/**
 * Percent-of-value offer rule: value after repairs x a percent, less repairs,
 * cushion and holding costs. Also works out the same deal paying 5, 10 and 15
 * points more, so the person can see what a smaller margin does to the profit.
 */
export function maxOffer(i: MaxOfferInputs) {
  if (!valid(i)) return bad(NUMBERS);
  if (i.arv <= 0) return bad('Enter what the house should sell for once it is fixed up.');
  if (i.rulePct <= 0 || i.rulePct >= 100) return bad('The percent of value has to be between 1 and 99.');
  if (i.sellPct >= 100) return bad('Selling costs have to be under 100%.');
  if (i.borrowPct > 100) return bad('You can not borrow more than 100%.');
  const base = i.repairTotal > 0 ? i.repairTotal : i.sqft * i.repairPerSqft;
  const cushion = base * (i.cushionPct / 100);
  const holding = i.monthly * i.months;
  const project = base + cushion + holding;
  const kept = i.arv * (1 - i.sellPct / 100);
  const atPrice = (pct: number, offer: number): OfferAt => {
    const buying = Math.max(0, offer) * (i.buyPct / 100);
    const allIn = offer + buying + project;
    const loan = Math.max(0, offer + project) * (i.borrowPct / 100);
    const interest = (loan * (i.ratePct / 100) * i.months) / 12;
    const pointsCost = loan * (i.points / 100);
    const profitCash = kept - allIn;
    const profitLoan = profitCash - interest - pointsCost;
    const ownCash = allIn + interest + pointsCost - loan;
    const totalIn = allIn + interest + pointsCost;
    return { totalIn, roi: totalIn > 0 ? (profitLoan / totalIn) * 100 : 0, pct, offer, buying, allIn, profitCash, returnCash: allIn > 0 ? (profitCash / allIn) * 100 : 0, loan, interest, pointsCost, profitLoan, ownCash, returnOwnCash: ownCash > 0 ? (profitLoan / ownCash) * 100 : null };
  };
  const at = (pct: number) => atPrice(pct, i.arv * (pct / 100) - project);
  return { ok: true as const, value: { base, cushion, holding, project, kept, atList: i.list ? atPrice(0, i.list) : null, main: at(i.rulePct), higher: [5, 10, 15].map((x) => i.rulePct + x).filter((p) => p < 100).map(at) } };
}

export type NoiInputs = { rent: number; vacancyPct: number; costPct: number; fixedMonthly: number };
/** A year of rent after vacancy and operating costs, before any loan payment. */
export function yearlyNoi(i: NoiInputs) {
  const collected = i.rent * 12 * (1 - Math.min(i.vacancyPct, 100) / 100);
  return collected * (1 - i.costPct / 100) - i.fixedMonthly * 12;
}
