/** Opens the Deal Analyzer with numbers already in it: /tools/deal-analyzer#price=459900&rent=2700&address=... Self-contained for tests. */
export function dealFromHash(hash: string, known: string[]): { f: Record<string, string>; address: string; rentEstimated: boolean } | null {
  const q = new URLSearchParams(hash.replace(/^#/, ''));
  const f: Record<string, string> = {};
  for (const k of known) {
    const v = q.get(k);
    if (v && /^\d{1,10}(\.\d{1,4})?$/.test(v)) f[k] = v;
  }
  if (!Object.keys(f).length) return null;
  return { f, address: (q.get('address') || '').slice(0, 160), rentEstimated: q.get('rentEstimated') === '1' };
}
