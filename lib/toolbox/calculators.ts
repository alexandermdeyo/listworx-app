/**
 * ListWorx Toolbox calculator math. Framework-free so the pages, the PDFs and
 * the tests all use the same formulas.
 *
 * Owner rule: every number comes from the contractor's own inputs. No industry
 * averages or "typical" rates are built in. Percentages are entered as whole
 * numbers (25 means 25%).
 */

export type CalcResult<T> = { ok: true; value: T } | { ok: false; error: string };

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : NaN);
const bad = (msg: string): { ok: false; error: string } => ({ ok: false, error: msg });
const allFinite = (...vals: number[]) => vals.every((v) => Number.isFinite(v));
const nonNegative = (...vals: number[]) => vals.every((v) => v >= 0);

/* ---------- Markup vs Margin ---------- */

/** Markup % on cost → margin % of price. */
export function markupToMargin(markupPct: number): CalcResult<number> {
  const m = num(markupPct);
  if (!Number.isFinite(m) || m < 0) return bad('Enter a markup of 0% or more.');
  return { ok: true, value: (m / (100 + m)) * 100 };
}

/** Margin % of price → markup % on cost. A margin must be under 100%. */
export function marginToMarkup(marginPct: number): CalcResult<number> {
  const g = num(marginPct);
  if (!Number.isFinite(g) || g < 0 || g >= 100) return bad('Enter a margin from 0% up to (but not including) 100%.');
  return { ok: true, value: (g / (100 - g)) * 100 };
}

/** The price that leaves the target margin after cost. */
export function priceForMargin(cost: number, marginPct: number): CalcResult<number> {
  const c = num(cost);
  const g = num(marginPct);
  if (!Number.isFinite(c) || c < 0) return bad('Enter your cost.');
  if (!Number.isFinite(g) || g < 0 || g >= 100) return bad('Enter a margin from 0% up to (but not including) 100%.');
  return { ok: true, value: c / (1 - g / 100) };
}

/** The price after adding a markup to cost. */
export function priceForMarkup(cost: number, markupPct: number): CalcResult<number> {
  const c = num(cost);
  const m = num(markupPct);
  if (!Number.isFinite(c) || c < 0) return bad('Enter your cost.');
  if (!Number.isFinite(m) || m < 0) return bad('Enter a markup of 0% or more.');
  return { ok: true, value: c * (1 + m / 100) };
}

/* ---------- Job Profitability ---------- */

/**
 * Two modes:
 *  - 'price':  "What should I charge?" The price comes from the job's costs, overhead and the target margin.
 *  - 'profit': "What will I actually make?" The contractor enters an agreed price and sees the profit.
 *
 * Nothing is counted twice: payroll burden is a percent of the labor wages entered (enter 0 if your labor
 * figure already includes it), contingency is a percent of direct costs, and overhead is either a dollar
 * share for this job or a percent of the price, never both. The target margin is the operating margin,
 * the profit left after job costs AND overhead.
 */
export type JobMode = 'price' | 'profit';
export type OverheadMode = 'amount' | 'percent';

export type JobInputs = {
  mode: JobMode;
  materials: number;
  /** Wages paid for the labor on this job, before payroll burden. */
  laborWages: number;
  /** Payroll taxes, workers' comp and benefits as a % of the wages above. */
  payrollBurdenPct: number;
  subcontractors: number;
  equipment: number;
  travelFuel: number;
  permits: number;
  disposal: number;
  otherDirect: number;
  /** Cushion for surprises, as a % of direct costs. */
  contingencyPct: number;
  overheadMode: OverheadMode;
  /** Dollars for this job ('amount') or a % of the price ('percent'). */
  overhead: number;
  /** Operating profit margin wanted, after job costs and overhead. */
  targetMarginPct: number;
  /** The agreed or quoted price. Needed in 'profit' mode; ignored in 'price' mode. */
  price: number;
  /** Optional. Crew hours on the job, for profit per labor hour. 0 = not shown. */
  laborHours: number;
};

export type MarginRow = { marginPct: number; price: number; operatingProfit: number; markupPct: number };

export type JobResult = {
  payrollBurden: number;
  laborCost: number;
  /** Every direct job cost, before contingency. */
  directCosts: number;
  contingency: number;
  /** Direct costs plus contingency: what the job itself costs you. */
  jobCost: number;
  /** The price the analysis is for: the recommended price in 'price' mode, the entered price in 'profit' mode. */
  price: number;
  grossProfit: number;
  grossMarginPct: number;
  overhead: number;
  /** Job cost plus overhead. */
  totalBusinessCost: number;
  operatingProfit: number;
  operatingMarginPct: number;
  /** Markup on job cost: (price - job cost) / job cost. */
  markupPct: number;
  /** The price that hits the target operating margin. */
  recommendedPrice: number;
  /** The price where operating profit is zero. */
  breakEvenPrice: number;
  losesMoney: boolean;
  belowTarget: boolean;
  /** 'profit' mode: how much more the price would need to be to hit the target (0 when it already does). */
  shortOfTarget: number;
  /** null when no labor hours were entered. */
  profitPerLaborHour: number | null;
  /** Prices at other margins, for the comparison table. */
  marginTable: MarginRow[];
};

const MARGIN_STEPS = [10, 15, 20, 25, 30, 35, 40];

export function jobProfitability(i: JobInputs): CalcResult<JobResult> {
  const v = [
    i.materials, i.laborWages, i.payrollBurdenPct, i.subcontractors, i.equipment, i.travelFuel, i.permits,
    i.disposal, i.otherDirect, i.contingencyPct, i.overhead, i.targetMarginPct, i.price, i.laborHours,
  ].map(num);
  if (!allFinite(...v)) return bad('Use numbers only. Leave a box blank or enter 0 if it does not apply.');
  if (!nonNegative(...v)) return bad('Costs and percentages can not be negative.');
  const [materials, wages, burdenPct, subs, equipment, travel, permits, disposal, other, contPct, overheadIn, target, priceIn, hours] = v;
  const pctOverhead = i.overheadMode === 'percent';
  if (target >= 100) return bad('The target margin has to be under 100%.');
  if (pctOverhead && overheadIn >= 100) return bad('Overhead as a percent of the price has to be under 100%.');
  if (pctOverhead && overheadIn + target >= 100) return bad('Overhead and the target margin together have to be under 100% of the price.');

  const cents = (x: number) => Math.round(x * 100) / 100;
  const payrollBurden = cents(wages * (burdenPct / 100));
  const laborCost = cents(wages + payrollBurden);
  const directCosts = cents(materials + laborCost + subs + equipment + travel + permits + disposal + other);
  if (directCosts <= 0) return bad('Enter at least one job cost.');
  const contingency = cents(directCosts * (contPct / 100));
  const jobCost = cents(directCosts + contingency);

  const priceFor = (marginPct: number) =>
    cents(pctOverhead ? jobCost / (1 - (overheadIn + marginPct) / 100) : (jobCost + overheadIn) / (1 - marginPct / 100));
  const overheadFor = (price: number) => cents(pctOverhead ? price * (overheadIn / 100) : overheadIn);

  const recommendedPrice = priceFor(target);
  const breakEvenPrice = priceFor(0);
  let price: number;
  if (i.mode === 'profit') {
    if (priceIn <= 0) return bad('Enter the price you quoted or agreed on.');
    price = cents(priceIn);
  } else {
    price = recommendedPrice;
  }

  const overhead = overheadFor(price);
  const grossProfit = cents(price - jobCost);
  const operatingProfit = cents(price - jobCost - overhead);
  const operatingMarginPct = (operatingProfit / price) * 100;
  const marginTable = Array.from(new Set([...MARGIN_STEPS, target]))
    .filter((m) => m < 100 && (!pctOverhead || overheadIn + m < 100))
    .sort((a, b) => a - b)
    .map((m) => {
      const p = priceFor(m);
      return { marginPct: m, price: p, operatingProfit: cents(p - jobCost - overheadFor(p)), markupPct: ((p - jobCost) / jobCost) * 100 };
    });

  return {
    ok: true,
    value: {
      payrollBurden,
      laborCost,
      directCosts,
      contingency,
      jobCost,
      price,
      grossProfit,
      grossMarginPct: (grossProfit / price) * 100,
      overhead,
      totalBusinessCost: cents(jobCost + overhead),
      operatingProfit,
      operatingMarginPct,
      markupPct: ((price - jobCost) / jobCost) * 100,
      recommendedPrice,
      breakEvenPrice,
      losesMoney: operatingProfit < 0,
      // A cent of rounding on the recommended price is not "below target".
      belowTarget: operatingMarginPct < target - 0.01,
      shortOfTarget: i.mode === 'profit' ? Math.max(0, cents(recommendedPrice - price)) : 0,
      profitPerLaborHour: hours > 0 ? operatingProfit / hours : null,
      marginTable,
    },
  };
}

/* ---------- Labor Rate ---------- */

export type LaborInputs = {
  hourlyWage: number;
  /** Paid hours per year for this person (for example 40 hours x 52 weeks). */
  paidHoursPerYear: number;
  /** Employer payroll taxes as a % of wages. */
  payrollTaxPct: number;
  /** Workers' comp as a % of wages. */
  workersCompPct: number;
  /** Health insurance, retirement and other benefits per year. */
  benefitsPerYear: number;
  /** Other yearly costs tied to this person: tools, phone, uniforms, training. */
  otherCostsPerYear: number;
  /** Share of paid hours actually billed to customers. */
  billablePct: number;
  /** Margin you want on top of the labor cost. */
  targetMarginPct: number;
};

export type LaborResult = {
  annualWages: number;
  payrollTaxes: number;
  workersComp: number;
  totalAnnualCost: number;
  costPerPaidHour: number;
  billableHours: number;
  costPerBillableHour: number;
  /** Hourly rate to bill to cover cost and hit the target margin. */
  billRate: number;
};

export function laborRate(i: LaborInputs): CalcResult<LaborResult> {
  const v = [i.hourlyWage, i.paidHoursPerYear, i.payrollTaxPct, i.workersCompPct, i.benefitsPerYear, i.otherCostsPerYear, i.billablePct, i.targetMarginPct].map(num);
  if (!allFinite(...v) || !nonNegative(...v)) return bad('Fill in every field with 0 or more.');
  const [wage, hours, payrollPct, compPct, benefits, other, billablePct, margin] = v;
  if (wage <= 0) return bad('Enter the hourly wage.');
  if (hours <= 0) return bad('Enter the paid hours per year.');
  if (billablePct <= 0 || billablePct > 100) return bad('Billable hours must be more than 0% and no more than 100%.');
  if (margin >= 100) return bad('Enter a margin under 100%.');
  const annualWages = wage * hours;
  const payrollTaxes = annualWages * (payrollPct / 100);
  const workersComp = annualWages * (compPct / 100);
  const totalAnnualCost = annualWages + payrollTaxes + workersComp + benefits + other;
  const billableHours = hours * (billablePct / 100);
  const costPerBillableHour = totalAnnualCost / billableHours;
  return {
    ok: true,
    value: {
      annualWages,
      payrollTaxes,
      workersComp,
      totalAnnualCost,
      costPerPaidHour: totalAnnualCost / hours,
      billableHours,
      costPerBillableHour,
      billRate: costPerBillableHour / (1 - margin / 100),
    },
  };
}

/* ---------- Break-Even ---------- */

export type BreakEvenInputs = {
  /** Rent, truck payments, insurance, phone, software, your own pay: costs that come every month. */
  fixedMonthly: number;
  averageJobPrice: number;
  /** Gross margin on an average job: what's left after that job's own materials and labor. */
  averageMarginPct: number;
};

export type BreakEvenResult = {
  contributionPerJob: number;
  /** Whole jobs needed (rounded up). */
  jobsNeeded: number;
  revenueNeeded: number;
};

export function breakEven(i: BreakEvenInputs): CalcResult<BreakEvenResult> {
  const v = [i.fixedMonthly, i.averageJobPrice, i.averageMarginPct].map(num);
  if (!allFinite(...v) || !nonNegative(...v)) return bad('Fill in every field with 0 or more.');
  const [fixed, price, margin] = v;
  if (price <= 0) return bad('Enter your average job price.');
  if (margin <= 0 || margin >= 100) return bad('Enter a margin above 0% and under 100%.');
  const contributionPerJob = price * (margin / 100);
  return {
    ok: true,
    value: { contributionPerJob, jobsNeeded: Math.ceil(fixed / contributionPerJob), revenueNeeded: fixed / (margin / 100) },
  };
}

/* ---------- Cleaning Job Estimator ---------- */

/**
 * Prices a cleaning visit from the cleaner's OWN numbers: their production rate or their
 * own hour estimate, their labor cost, supplies, travel, overhead and target margin.
 * No industry prices are built in.
 */
export type CleaningFrequency = 'one-time' | 'weekly' | 'biweekly' | 'monthly';
export const VISITS_PER_YEAR: Record<CleaningFrequency, number> = { 'one-time': 1, weekly: 52, biweekly: 26, monthly: 12 };

export type CleaningInputs = {
  frequency: CleaningFrequency;
  /** 'rate': hours come from square feet and your production rate. 'hours': you enter the labor hours. */
  hoursMode: 'rate' | 'hours';
  squareFeet: number;
  /** Square feet one cleaner finishes in an hour, from your own jobs. */
  sqftPerHour: number;
  /** Labor hours for the visit (all cleaners combined), when hoursMode is 'hours'. */
  laborHours: number;
  /** Extra time for deep, move-in or move-out cleans, as a %. */
  extraTimePct: number;
  crewSize: number;
  /** What an hour of a cleaner's time costs you, with payroll taxes and insurance. */
  laborCostPerHour: number;
  suppliesPerVisit: number;
  travelPerVisit: number;
  /** Overhead as a % of the price. */
  overheadPct: number;
  targetMarginPct: number;
};

export type CleaningResult = {
  laborHours: number;
  onSiteHours: number;
  laborCost: number;
  visitCost: number;
  pricePerVisit: number;
  overhead: number;
  profitPerVisit: number;
  marginPct: number;
  pricePerLaborHour: number;
  /** null when square feet were not entered. */
  pricePerSqft: number | null;
  visitsPerYear: number;
  monthlyRevenue: number;
  monthlyProfit: number;
  yearlyRevenue: number;
  yearlyProfit: number;
};

export function cleaningEstimate(i: CleaningInputs): CalcResult<CleaningResult> {
  const v = [i.squareFeet, i.sqftPerHour, i.laborHours, i.extraTimePct, i.crewSize, i.laborCostPerHour, i.suppliesPerVisit, i.travelPerVisit, i.overheadPct, i.targetMarginPct].map(num);
  if (!allFinite(...v)) return bad('Use numbers only. Leave a box blank or enter 0 if it does not apply.');
  if (!nonNegative(...v)) return bad('Numbers can not be negative.');
  const [sqft, rate, hoursIn, extraPct, crewIn, costHr, supplies, travel, ohPct, target] = v;
  if (target >= 100 || ohPct >= 100 || ohPct + target >= 100) return bad('Overhead and the target margin together have to be under 100% of the price.');
  if (costHr <= 0) return bad("Enter what an hour of a cleaner's time costs you.");
  let baseHours: number;
  if (i.hoursMode === 'rate') {
    if (sqft <= 0) return bad('Enter the square footage.');
    if (rate <= 0) return bad('Enter how many square feet a cleaner finishes in an hour.');
    baseHours = sqft / rate;
  } else {
    if (hoursIn <= 0) return bad('Enter the labor hours for the visit.');
    baseHours = hoursIn;
  }
  const crew = crewIn >= 1 ? Math.floor(crewIn) : 1;
  const cents = (x: number) => Math.round(x * 100) / 100;
  const laborHours = Math.round(baseHours * (1 + extraPct / 100) * 100) / 100;
  const laborCost = cents(laborHours * costHr);
  const visitCost = cents(laborCost + supplies + travel);
  const pricePerVisit = cents(visitCost / (1 - (ohPct + target) / 100));
  const overhead = cents(pricePerVisit * (ohPct / 100));
  const profitPerVisit = cents(pricePerVisit - visitCost - overhead);
  const visitsPerYear = VISITS_PER_YEAR[i.frequency];
  return {
    ok: true,
    value: {
      laborHours,
      onSiteHours: laborHours / crew,
      laborCost,
      visitCost,
      pricePerVisit,
      overhead,
      profitPerVisit,
      marginPct: (profitPerVisit / pricePerVisit) * 100,
      pricePerLaborHour: pricePerVisit / laborHours,
      pricePerSqft: sqft > 0 ? pricePerVisit / sqft : null,
      visitsPerYear,
      monthlyRevenue: cents((pricePerVisit * visitsPerYear) / 12),
      monthlyProfit: cents((profitPerVisit * visitsPerYear) / 12),
      yearlyRevenue: cents(pricePerVisit * visitsPerYear),
      yearlyProfit: cents(profitPerVisit * visitsPerYear),
    },
  };
}

/* ---------- Project Estimating ---------- */

export type EstimateCategory = 'materials' | 'labor' | 'subcontractor' | 'permits' | 'disposal' | 'equipment' | 'other';

export type EstimateLine = { description: string; category: EstimateCategory; quantity: number; unitCost: number };

export type EstimateInputs = {
  lines: EstimateLine[];
  contingencyPct: number;
  markupPct: number;
  /** Sales tax charged on materials, if your state requires it. 0 to leave out. */
  materialsTaxPct: number;
};

export type EstimateResult = {
  lineTotals: number[];
  /** Each line at its selling price (cost plus its share of contingency and markup), before tax. Adds up to the price before tax. */
  linePrices: number[];
  costByCategory: Partial<Record<EstimateCategory, number>>;
  costSubtotal: number;
  contingency: number;
  costWithContingency: number;
  markup: number;
  materialsTax: number;
  /** What the customer pays. */
  price: number;
  /** Margin on the price before tax. */
  marginPct: number;
};

/** Rounds each amount to cents so they add up to exactly `total` (largest remainders get the leftover cents). */
export function splitCents(raw: number[], total: number): number[] {
  const floors = raw.map((v) => Math.floor(Math.round(v * 1e6) / 1e4));
  let left = Math.round(total * 100) - floors.reduce((a, b) => a + b, 0);
  const order = raw.map((v, i) => [v * 100 - floors[i], i] as const).sort((a, b) => b[0] - a[0]);
  for (let k = 0; left > 0 && order.length; k = (k + 1) % order.length, left--) floors[order[k][1]] += 1;
  for (let k = 0; left < 0 && order.length; k = (k + 1) % order.length, left++) floors[order[order.length - 1 - k][1]] -= 1;
  return floors.map((c) => c / 100);
}

export function estimate(i: EstimateInputs): CalcResult<EstimateResult> {
  const pcts = [i.contingencyPct, i.markupPct, i.materialsTaxPct].map(num);
  if (!allFinite(...pcts) || !nonNegative(...pcts)) return bad('Percentages must be 0 or more.');
  const lines = (i.lines || []).filter((l) => l && (l.description?.trim() || l.quantity || l.unitCost));
  if (!lines.length) return bad('Add at least one line item.');
  const lineTotals: number[] = [];
  const costByCategory: Partial<Record<EstimateCategory, number>> = {};
  for (const l of lines) {
    const q = num(l.quantity);
    const u = num(l.unitCost);
    if (!allFinite(q, u) || !nonNegative(q, u)) return bad('Each line needs a quantity and unit cost of 0 or more.');
    const t = q * u;
    lineTotals.push(t);
    costByCategory[l.category] = (costByCategory[l.category] || 0) + t;
  }
  const [contPct, markupPct, taxPct] = pcts;
  // Money amounts are kept in whole cents so every printed column adds up exactly.
  const cents = (v: number) => Math.round(v * 100) / 100;
  const costSubtotal = cents(lineTotals.reduce((a, b) => a + b, 0));
  const contingency = cents(costSubtotal * (contPct / 100));
  const costWithContingency = cents(costSubtotal + contingency);
  const markup = cents(costWithContingency * (markupPct / 100));
  const materialsTax = cents((costByCategory.materials || 0) * (taxPct / 100));
  const beforeTax = cents(costWithContingency + markup);
  const factor = (1 + contPct / 100) * (1 + markupPct / 100);
  return {
    ok: true,
    value: {
      lineTotals,
      linePrices: splitCents(lineTotals.map((t) => t * factor), beforeTax),
      costByCategory,
      costSubtotal,
      contingency,
      costWithContingency,
      markup,
      materialsTax,
      price: cents(beforeTax + materialsTax),
      marginPct: beforeTax > 0 ? (markup / beforeTax) * 100 : 0,
    },
  };
}

/* ---------- Formatting ---------- */

export const money = (n: number) =>
  n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const pct = (n: number, digits = 1) => `${n.toFixed(digits)}%`;
