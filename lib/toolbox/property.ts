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
};
export function rentalProperty(i: RentalInputs) {
  if (!valid(i)) return bad(NUMBERS);
  if (i.price <= 0 || i.rent <= 0) return bad('Enter the purchase price and the monthly rent.');
  if (i.downPct > 100) return bad('The down payment can not be more than 100%.');
  if (i.vacancyPct >= 100) return bad('Vacancy has to be under 100%.');
  const down = i.price * (i.downPct / 100);
  const loan = i.price - down;
  if (loan > 0 && i.years <= 0) return bad('Enter the loan length in years, or 100% down for a cash purchase.');
  const gross = i.rent + i.otherIncome;
  const collected = gross * (1 - i.vacancyPct / 100);
  const expenses = i.taxes / 12 + i.insurance / 12 + i.hoa + i.utilities + collected * ((i.maintenancePct + i.replacePct + i.managementPct) / 100);
  const noiMonthly = collected - expenses;
  const payment = monthlyPayment(loan, i.ratePct, i.years) + (loan > 0 ? i.mortgageInsurance || 0 : 0);
  const pctCosts = (i.maintenancePct + i.replacePct + i.managementPct) / 100;
  const fixedCosts = i.taxes / 12 + i.insurance / 12 + i.hoa + i.utilities;
  const cashFlow = noiMonthly - payment;
  const cashIn = down + i.closing + i.repairs;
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
