/**
 * Deal Analyzer math: one property, every way to buy it, checked against goals
 * the person can see and change. Nothing here is hidden: starting assumptions
 * live in DEAL_DEFAULTS and are shown in the form. Self-contained for tests.
 */
export const DEAL_DEFAULTS: Record<string, string> = {
  units: '1', vacancyPct: '5', maintPct: '5', reservePct: '5', mgmtPct: '10', cushionPct: '10', buyPct: '2', months: '6', sellPct: '8', rulePct: '70',
  downPct: '20', ratePct: '8', years: '30', flipBorrowPct: '90', flipRate: '12', flipPoints: '2',
  sfDownPct: '10', sfRate: '5', sfYears: '30', sfBalloon: '5', noteRate: '5', noteYears: '10', plRate: '10', partnerPct: '50', refiPct: '75', refiRate: '8', refiYears: '30',
  goalRoi: '10', goalUnit: '100', goalDscr: '1.2', goalFlipProfit: '30000', goalFlipRoi: '15', goalFee: '10000',
};
export type Deal = Record<string, number>;

/** Principal and interest on a fixed-rate loan (same math as property.ts, kept here so this file stands alone). */
function monthlyPayment(loan: number, ratePct: number, years: number) {
  if (loan <= 0 || years <= 0) return 0;
  const r = ratePct / 1200;
  const n = years * 12;
  return r === 0 ? loan / n : (loan * r) / (1 - Math.pow(1 + r, -n));
}

export type Way = {
  id: string; name: string; kind: 'rent' | 'sell';
  /** Regular bank or cash purchase, or a creative one. */
  creative: boolean;
  ready: boolean; needs?: string;
  pass: boolean;
  cashIn: number; monthly: number | null; profit: number | null;
  /** Null when none of your own cash is in it. */
  roi: number | null;
  dscr: number | null;
  misses: string[];
  detail: string;
};

/** What is still owed on a loan after some years of payments. */
export function balanceAfter(loan: number, ratePct: number, years: number, after: number) {
  if (loan <= 0 || after >= years) return 0;
  const r = ratePct / 1200;
  const n = Math.round(after * 12);
  if (r === 0) return loan * (1 - after / years);
  const p = monthlyPayment(loan, ratePct, years);
  return loan * Math.pow(1 + r, n) - p * ((Math.pow(1 + r, n) - 1) / r);
}

const usd = (n: number) => `${n < 0 ? '-' : ''}$${Math.round(Math.abs(n)).toLocaleString('en-US')}`;

function basics(d: Deal) {
  const collected = (d.rent + d.otherIncome) * (1 - d.vacancyPct / 100);
  const share = (collected * (d.maintPct + d.reservePct + d.mgmtPct)) / 100;
  const owner = d.taxes / 12 + d.insurance / 12 + d.hoa;
  const repairs = d.repairs * (1 + d.cushionPct / 100);
  const hold = (owner + d.utilities) * d.months;
  return { hold, collected, share, owner, noi: collected - share - owner - d.utilities, repairs, units: Math.max(1, d.units) };
}

/** Works out every way to buy at one price. */
export function waysToBuy(d: Deal, price = d.price): Way[] {
  const b = basics(d);
  const closing = (price * d.buyPct) / 100;
  const rentReady = d.rent > 0;

  const rental = (id: string, name: string, creative: boolean, cashIn: number, debt: number, detail: string, opt: { noi?: number; mine?: number; needs?: string } = {}): Way => {
    const noi = opt.noi ?? b.noi;
    const flow = (noi - debt) * (opt.mine ?? 1);
    const dscr = debt > 0 ? noi / debt : null;
    const roi = cashIn > 0 ? ((flow * 12) / cashIn) * 100 : null;
    const misses: string[] = [];
    if (flow / b.units < d.goalUnit) misses.push(`cash flow is ${usd(flow / b.units)} a unit, goal ${usd(d.goalUnit)}`);
    if (roi === null ? flow <= 0 : roi < d.goalRoi) misses.push(roi === null ? 'it loses money every month' : `ROI is ${roi.toFixed(1)}%, goal ${d.goalRoi}%`);
    if (dscr !== null && dscr < d.goalDscr) misses.push(`debt coverage is ${dscr.toFixed(2)}, goal ${d.goalDscr}`);
    const needs = opt.needs || (rentReady ? undefined : 'Add the monthly rent');
    return { id, name, kind: 'rent', creative, ready: !needs, needs, pass: !needs && misses.length === 0, cashIn: Math.max(0, cashIn), monthly: flow, profit: null, roi, dscr, misses, detail };
  };

  const loan = price * (1 - d.downPct / 100);
  const bankPay = monthlyPayment(loan, d.ratePct, d.years);
  const bankCash = price - loan + closing + b.repairs;

  const sfDown = (price * d.sfDownPct) / 100;
  const sfPay = monthlyPayment(price - sfDown, d.sfRate, d.sfYears);
  const sfLeft = balanceAfter(price - sfDown, d.sfRate, d.sfYears, d.sfBalloon);

  const equity = Math.max(0, price - d.stBalance - d.stCash);
  const stPay = d.stPayment + monthlyPayment(equity, d.noteRate, d.noteYears);

  const plLoan = price + b.repairs;
  const refi = (d.arv * d.refiPct) / 100;
  const allCash = price + closing + b.repairs;

  const flipLoan = ((price + b.repairs) * d.flipBorrowPct) / 100;
  const flipCost = (flipLoan * d.flipRate * d.months) / 1200 + (flipLoan * d.flipPoints) / 100;
  const flipIn = price + closing + b.repairs + b.hold + flipCost;
  const flipProfit = d.arv * (1 - d.sellPct / 100) - flipIn;
  const flipRoi = flipIn > 0 ? (flipProfit / flipIn) * 100 : 0;
  const mao = (d.arv * d.rulePct) / 100 - b.repairs - b.hold;
  const fee = mao - price;
  const needArv = d.arv > 0 ? undefined : 'Add what it is worth fixed up (ARV)';

  const flipMiss: string[] = [];
  if (flipProfit < d.goalFlipProfit) flipMiss.push(`profit is ${usd(flipProfit)}, goal ${usd(d.goalFlipProfit)}`);
  if (flipRoi < d.goalFlipRoi) flipMiss.push(`ROI is ${flipRoi.toFixed(1)}%, goal ${d.goalFlipRoi}%`);

  const partnerFlow = b.noi - bankPay;
  const partnerRoi = bankCash > 0 ? ((partnerFlow * (d.partnerPct / 100) * 12) / bankCash) * 100 : 0;

  return [
    rental('bank', 'Rent it, bank loan', false, bankCash, bankPay, `${d.downPct}% down at ${d.ratePct}% for ${d.years} years. Payment ${usd(bankPay)} a month.`),
    rental('cash', 'Rent it, pay cash', false, allCash, 0, 'No loan at all.'),
    { id: 'flip', name: 'Fix and sell', kind: 'sell', creative: false, ready: !needArv, needs: needArv, pass: !needArv && flipMiss.length === 0, cashIn: Math.max(0, flipIn - flipLoan), monthly: null, profit: flipProfit, roi: flipRoi, dscr: null, misses: flipMiss, detail: `Sell for ${usd(d.arv)} after ${d.months} months, borrowing ${d.flipBorrowPct}% at ${d.flipRate}% and ${d.flipPoints} points.` },
    rental('seller', 'Seller financing', true, sfDown + closing + b.repairs, sfPay, `Seller takes ${usd(sfDown)} down and payments of ${usd(sfPay)} a month at ${d.sfRate}%.${d.sfBalloon > 0 && sfLeft > 0 ? ` You owe them ${usd(sfLeft)} in ${d.sfBalloon} years.` : ''}`),
    rental('subject', 'Take over the seller’s loan (subject-to)', true, d.stCash + closing + b.repairs, stPay,
      d.stBalance > price ? 'The seller owes more than this price, so the price would have to go up or the seller would have to pay the difference.' : `Keep their ${usd(d.stBalance)} loan in place, pay them ${usd(d.stCash)} at closing${equity > 0 ? ` and carry ${usd(equity)} over ${d.noteYears} years` : ''}.`,
      { needs: !rentReady ? undefined : d.stBalance > 0 && d.stPayment > 0 ? undefined : 'Ask the seller for their loan balance and payment' }),
    rental('private', 'Private lender pays for it', true, closing, (plLoan * d.plRate) / 1200, `Someone lends ${usd(plLoan)} for the house and repairs, interest-only at ${d.plRate}%. You bring closing costs and still owe it all when it comes due.`),
    rental('partner', 'Partner brings the cash', true, 0, bankPay, `Partner puts in ${usd(bankCash)} and gets ${d.partnerPct}% of the cash flow, a ${partnerRoi.toFixed(1)}% return for them. You find it and run it.`, { mine: 1 - d.partnerPct / 100 }),
    rental('lease', 'Lease it from the owner and sublease', true, d.leaseFee + b.repairs, d.leasePay, `Pay the owner ${usd(d.leasePay)} a month. They keep paying the taxes, insurance and HOA.`, { noi: b.collected - b.share - d.utilities, needs: !rentReady ? undefined : d.leasePay > 0 ? undefined : 'Add what you would pay the owner each month' }),
    rental('refi', 'Fix, rent, then refinance', true, allCash - refi, monthlyPayment(refi, d.refiRate, d.refiYears), `Refinance at ${d.refiPct}% of its fixed-up value and pull out ${usd(refi)}. ${allCash - refi > 0 ? `${usd(allCash - refi)} stays in.` : 'You get all your cash back.'}`, { needs: !rentReady ? undefined : needArv }),
    { id: 'assign', name: 'Assign the contract (wholesale)', kind: 'sell', creative: true, ready: !needArv, needs: needArv, pass: !needArv && fee >= d.goalFee, cashIn: 0, monthly: null, profit: fee, roi: null, dscr: null, misses: fee >= d.goalFee ? [] : [fee > 0 ? `room for a fee is ${usd(fee)}, goal ${usd(d.goalFee)}` : `the price is ${usd(-fee)} over what another investor would pay`], detail: `An investor using the ${d.rulePct}% rule would pay about ${usd(mao)}.` },
  ];
}

/** Highest price where one way still meets every goal. Zero when none does. */
export function priceThatWorks(d: Deal, id: string) {
  const ok = (p: number) => !!waysToBuy(d, p).find((w) => w.id === id)?.pass;
  if (!ok(1)) return 0;
  let lo = 1;
  let hi = Math.max(d.price * 2, d.arv * 2, 100000);
  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2;
    if (ok(mid)) lo = mid;
    else hi = mid;
  }
  return Math.floor(lo / 100) * 100;
}

export type Call = 'good' | 'creative' | 'lower' | 'pass';
export type Verdict = {
  call: Call; title: string; line: string; best: Way | null; ways: Way[]; confirm: string[];
  noiYear: number | null; mao: number | null; arv: number; bankRoi: number | null; flipRoi: number | null;
  /** Highest total loan payment a month that still meets the goals: the number to negotiate with. */
  maxPayment: number | null;
  target: number; targetWay: string;
};

export function analyzeDeal(d: Deal, flags: { rentEstimated?: boolean } = {}): { ok: true; value: Verdict } | { ok: false; error: string } {
  if (Object.values(d).some((v) => !Number.isFinite(v) || v < 0)) return { ok: false, error: 'Use numbers of 0 or more. Leave a box blank if it does not apply.' };
  if (d.price <= 0) return { ok: false, error: 'Enter the asking price.' };
  if (d.rent <= 0 && d.arv <= 0) return { ok: false, error: 'Add the monthly rent, what it is worth fixed up (ARV), or both. It can’t judge a deal on the price alone.' };
  for (const k of ['vacancyPct', 'downPct', 'sfDownPct', 'partnerPct', 'sellPct', 'flipBorrowPct', 'refiPct', 'rulePct']) if (d[k] > 100) return { ok: false, error: 'Percentages can not be more than 100.' };
  if ((d.downPct < 100 && d.years <= 0) || (d.sfDownPct < 100 && d.sfYears <= 0) || d.refiYears <= 0 || d.noteYears <= 0) return { ok: false, error: 'Every loan needs a length in years.' };

  const b = basics(d);
  const ways = waysToBuy(d);
  const get = (id: string) => ways.find((w) => w.id === id)!;
  const ready = ways.filter((w) => w.ready);
  // Best = passing first, then regular before creative, then the biggest yearly gain.
  const gain = (w: Way) => (w.kind === 'rent' ? (w.monthly || 0) * 12 : w.profit || 0);
  const standard = ready.filter((w) => !w.creative && w.id !== 'cash');
  const good = standard.filter((w) => w.pass).sort((a, z) => gain(z) - gain(a));
  const creative = ready.filter((w) => w.creative && w.pass).sort((a, z) => gain(z) - gain(a));

  const targets = (['bank', 'flip'] as const).filter((id) => get(id).ready).map((id) => [priceThatWorks(d, id), id] as const).sort((a, z) => z[0] - a[0]);
  const [target, targetId] = targets[0] || [0, 'bank'];
  const targetWay = targetId === 'flip' ? 'flip' : 'rental with a bank loan';
  const drop = target > 0 ? Math.round((1 - target / d.price) * 100) : 100;

  const confirm: string[] = [];
  if (d.rent > 0 && flags.rentEstimated) confirm.push('The rent is an estimate. Get the leases or check nearby rentals.');
  if (d.taxes <= 0) confirm.push('Property taxes are missing, so the numbers look better than they are.');
  if (d.insurance <= 0) confirm.push('Insurance is missing. Get a quote.');
  if (d.repairs <= 0) confirm.push('Repairs are at $0. Walk it with a contractor.');
  if (d.arv <= 0) confirm.push('ARV is missing, so it can’t check fix and sell, refinance or wholesale.');
  else confirm.push('Check the ARV against recent sales of fixed-up homes nearby.');
  if (d.rent <= 0) confirm.push('Rent is missing, so it can’t check any way of renting it.');

  let call: Call;
  let title: string;
  let line: string;
  let best: Way | null;
  if (good.length) {
    call = 'good'; best = good[0]; title = 'Good buy at this price';
    line = `${best.name} meets every goal you set.`;
  } else if (creative.length) {
    call = 'creative'; best = creative[0]; title = 'Works with creative financing';
    line = `A regular loan or flip misses your goals at ${usd(d.price)}, but this does it: ${best.name.toLowerCase()}.`;
  } else if (target > 0 && drop <= 35) {
    call = 'lower'; best = null; title = `Good buy at ${usd(target)}, not ${usd(d.price)}`;
    line = `You need about ${drop}% off for it to work as a ${targetWay}.`;
  } else {
    call = 'pass'; best = null; title = 'Pass on this one';
    line = target > 0 ? `It would take ${usd(target)}, about ${drop}% off, to meet your goals.` : 'It misses your goals at any price with these numbers.';
  }
  const noi = d.rent > 0 ? b.noi : null;
  return { ok: true, value: {
    call, title, line, best, ways, confirm,
    noiYear: noi === null ? null : noi * 12,
    mao: d.arv > 0 ? (d.arv * d.rulePct) / 100 - b.repairs - b.hold : null,
    arv: d.arv, bankRoi: get('bank').ready ? get('bank').roi : null, flipRoi: get('flip').ready ? get('flip').roi : null,
    maxPayment: noi === null ? null : Math.max(0, Math.min(d.goalDscr > 0 ? noi / d.goalDscr : noi, noi - d.goalUnit * b.units)),
    target, targetWay,
  } };
}

/** What to say, who it helps and what can go wrong, for each creative option. */
export const CREATIVE_NOTES: Record<string, { helps: string; risk: string }> = {
  seller: { helps: 'An owner with no mortgage who wants steady monthly income, or who doesn’t want the whole tax bill in one year.', risk: 'You have to refinance or sell before the balloon comes due. If the seller still has a mortgage, their lender has to be dealt with.' },
  subject: { helps: 'An owner who is behind, moving, or has little equity and needs the payment off their back.', risk: 'Most mortgages let the lender call the whole loan due when the property changes hands. The loan stays in the seller’s name, so a missed payment hurts them.' },
  private: { helps: 'Someone with savings who wants a return backed by a property.', risk: 'They could lose money, and you owe the full amount when it comes due. Lending and securities rules apply.' },
  partner: { helps: 'Someone with money and no time to find or run a deal.', risk: 'Put the split, the decisions and the way out in writing. Raising money from partners can fall under securities rules.' },
  lease: { helps: 'A tired landlord who wants steady rent without the calls.', risk: 'You owe the lease payment even when it’s empty. The owner has to agree in writing to subleasing, and their mortgage, insurance, HOA or city may not allow it.' },
  refi: { helps: 'A seller with a house a bank won’t lend on.', risk: 'It only works if the appraisal comes in. If it comes in low, more of your cash stays stuck.' },
  assign: { helps: 'A seller who needs a fast close, and an investor who needs a deal.', risk: 'Some states license or limit wholesaling. Tell the seller up front that you plan to assign the contract.' },
};
