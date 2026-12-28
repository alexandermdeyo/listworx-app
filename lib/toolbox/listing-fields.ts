/**
 * Turns what the listing reader found into boxes on the Deal Analyzer. Only facts
 * the listing states are used; anything it leaves out stays blank. Tested.
 */
export type ListingRead = {
  is_listing?: boolean;
  address?: string | null; asking_price?: number | null; units?: number | null; beds_baths?: string | null; square_feet?: number | null; year_built?: number | null; days_on_market?: number | null;
  monthly_rent_total?: number | null; rent_is_estimate?: boolean | null; other_income_monthly?: number | null;
  property_tax_yearly?: number | null; insurance_yearly?: number | null; hoa_monthly?: number | null; owner_paid_utilities_monthly?: number | null;
  existing_loan_balance?: number | null; existing_loan_payment_monthly?: number | null;
  condition_notes?: string[] | null; seller_signals?: string[] | null; financing_mentioned?: string[] | null;
};
export type ListingFill = { address: string; fields: Record<string, string>; rentEstimated: boolean; facts: string[]; condition: string[]; signals: string[]; financing: string[]; missing: string[] };

const LIMITS: Record<string, [number, number]> = {
  price: [1000, 100_000_000], units: [1, 2000], rent: [50, 5_000_000], otherIncome: [0, 1_000_000], taxes: [0, 5_000_000], insurance: [0, 2_000_000], hoa: [0, 50_000], utilities: [0, 500_000], stBalance: [0, 100_000_000], stPayment: [0, 1_000_000],
};
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const list = (v: unknown) => (Array.isArray(v) ? v.map((x) => text(x, 160)).filter(Boolean).slice(0, 6) : []);

export function fillFromListing(r: ListingRead): ListingFill {
  const fields: Record<string, string> = {};
  const put = (key: string, v: unknown) => {
    const n = typeof v === 'number' ? v : NaN;
    const [lo, hi] = LIMITS[key];
    if (Number.isFinite(n) && n >= lo && n <= hi && n > 0) fields[key] = String(Math.round(n * 100) / 100);
  };
  put('price', r.asking_price); put('units', r.units); put('rent', r.monthly_rent_total); put('otherIncome', r.other_income_monthly);
  put('taxes', r.property_tax_yearly); put('insurance', r.insurance_yearly); put('hoa', r.hoa_monthly); put('utilities', r.owner_paid_utilities_monthly);
  put('stBalance', r.existing_loan_balance); put('stPayment', r.existing_loan_payment_monthly);
  const facts = [
    text(r.beds_baths, 40),
    typeof r.square_feet === 'number' && r.square_feet > 0 ? `${Math.round(r.square_feet).toLocaleString('en-US')} sq ft` : '',
    typeof r.year_built === 'number' && r.year_built > 1600 && r.year_built < 2100 ? `Built ${Math.round(r.year_built)}` : '',
    typeof r.days_on_market === 'number' && r.days_on_market >= 0 ? `${Math.round(r.days_on_market)} days on the market` : '',
  ].filter(Boolean);
  const missing = [['price', 'asking price'], ['rent', 'rent'], ['taxes', 'property taxes'], ['insurance', 'insurance']].filter(([k]) => !fields[k]).map(([, l]) => l);
  return { address: text(r.address, 160), fields, rentEstimated: !!fields.rent && r.rent_is_estimate !== false, facts, condition: list(r.condition_notes), signals: list(r.seller_signals), financing: list(r.financing_mentioned), missing: [...missing, 'ARV', 'repair costs'] };
}

/** A bare web address: listing sites block tools from opening their pages, so ask for the text instead. */
export const isJustALink = (s: string) => /^\s*(https?:\/\/|www\.)\S+\s*$/i.test(s);
