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

export type JobInputs = {
  price: number;
  materials: number;
  laborHours: number;
  /** What an hour of labor costs you (use the Labor Rate Calculator). */
  laborCostPerHour: number;
  subcontractors: number;
  equipment: number;
  otherCosts: number;
  /** Share of the job price set aside for overhead (rent, truck, insurance, office). */
  overheadPct: number;
  targetMarginPct: number;
};

export type JobResult = {
  laborCost: number;
  directCosts: number;
  overhead: number;
  totalCost: number;
  grossProfit: number;
  grossMarginPct: number;
  netProfit: number;
  netMarginPct: number;
  /** null when no labor hours were entered. */
  profitPerLaborHour: number | null;
  belowTarget: boolean;
};

export function jobProfitability(i: JobInputs): CalcResult<JobResult> {
  const v = [i.price, i.materials, i.laborHours, i.laborCostPerHour, i.subcontractors, i.equipment, i.otherCosts, i.overheadPct, i.targetMarginPct].map(num);
  if (!allFinite(...v) || !nonNegative(...v)) return bad('Fill in every field with 0 or more.');
  const [price, materials, hours, rate, subs, equipment, other, overheadPct, target] = v;
  if (price <= 0) return bad('Enter the job price.');
  const laborCost = hours * rate;
  const directCosts = materials + laborCost + subs + equipment + other;
  const overhead = price * (overheadPct / 100);
  const totalCost = directCosts + overhead;
  const grossProfit = price - directCosts;
  const netProfit = price - totalCost;
  const netMarginPct = (netProfit / price) * 100;
  return {
    ok: true,
    value: {
      laborCost,
      directCosts,
      overhead,
      totalCost,
      grossProfit,
      grossMarginPct: (grossProfit / price) * 100,
      netProfit,
      netMarginPct,
      profitPerLaborHour: hours > 0 ? netProfit / hours : null,
      belowTarget: netMarginPct < target,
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
