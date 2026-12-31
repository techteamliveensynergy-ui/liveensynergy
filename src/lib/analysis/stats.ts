/**
 * The tests behind "likely a real difference" in survey reports. A report
 * compares many questions across many groups and shows the biggest gaps, so a
 * plain 95% test on each finds "real" differences in random answers. These
 * give exact / small-sample p-values, and `benjaminiHochberg` corrects for how
 * many comparisons were made. Pure.
 */

const LOG_FACT: number[] = [0];
function logFact(n: number): number {
  for (let i = LOG_FACT.length; i <= n; i++) LOG_FACT[i] = LOG_FACT[i - 1] + Math.log(i);
  return LOG_FACT[n];
}

/** Fisher's exact test, two-sided: a of n against b of m. */
export function fisherP(a: number, n: number, b: number, m: number): number {
  const k = a + b;
  const log = (x: number) =>
    logFact(n) - logFact(x) - logFact(n - x) + logFact(m) - logFact(k - x) - logFact(m - k + x) -
    (logFact(n + m) - logFact(k) - logFact(n + m - k));
  const seen = log(a);
  let p = 0;
  for (let x = Math.max(0, k - m); x <= Math.min(k, n); x++) if (log(x) <= seen + 1e-9) p += Math.exp(log(x));
  return Math.min(1, p);
}

function logGamma(x: number): number {
  const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let y = x;
  const tmp = x + 5.5 - (x + 0.5) * Math.log(x + 5.5);
  let ser = 1.000000000190015;
  for (const v of c) ser += v / ++y;
  return -tmp + Math.log((2.5066282746310005 * ser) / x);
}

/** Regularised incomplete beta function (continued fraction). */
function betaInc(a: number, b: number, x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const front = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  if (x > (a + 1) / (a + b + 2)) return 1 - betaInc(b, a, 1 - x);
  const tiny = 1e-300;
  let c = 1;
  let d = 1 / (1 - ((a + b) * x) / (a + 1) || tiny);
  let h = d;
  for (let m = 1; m <= 300; m++) {
    const even = (m * (b - m) * x) / ((a + 2 * m - 1) * (a + 2 * m));
    d = 1 / (1 + even * d || tiny);
    c = 1 + even / c || tiny;
    h *= d * c;
    const odd = (-(a + m) * (a + b + m) * x) / ((a + 2 * m) * (a + 2 * m + 1));
    d = 1 / (1 + odd * d || tiny);
    c = 1 + odd / c || tiny;
    const step = d * c;
    h *= step;
    if (Math.abs(step - 1) < 1e-10) break;
  }
  return (front * h) / a;
}

/** Two-sided p-value of a t statistic. */
export function tP(t: number, df: number): number {
  return df > 0 ? betaInc(df / 2, 0.5, df / (df + t * t)) : 1;
}

export interface Spread {
  n: number;
  mean: number;
  /** Sample variance. */
  variance: number;
}

/** Welch's t-test on two averages. */
export function welchP(a: Spread, b: Spread): number {
  if (a.n < 2 || b.n < 2) return 1;
  const x = a.variance / a.n;
  const y = b.variance / b.n;
  // Everyone in both groups gave one answer: no spread to test against.
  if (x + y === 0) return 1;
  return tP((a.mean - b.mean) / Math.sqrt(x + y), (x + y) ** 2 / (x ** 2 / (a.n - 1) + y ** 2 / (b.n - 1)));
}

/** Two-sided p-value of a correlation over n pairs. */
export function correlationP(r: number, n: number): number {
  if (n < 4) return 1;
  if (Math.abs(r) >= 1) return 0;
  return tP(r * Math.sqrt((n - 2) / (1 - r * r)), n - 2);
}

/** Which results hold up once all of them are considered together (5% false discovery rate). */
export function benjaminiHochberg(ps: number[], rate = 0.05): boolean[] {
  const order = ps.map((p, i) => ({ p, i })).sort((a, b) => a.p - b.p);
  let last = -1;
  order.forEach(({ p }, rank) => {
    if (p <= ((rank + 1) / ps.length) * rate) last = rank;
  });
  const out = ps.map(() => false);
  for (let k = 0; k <= last; k++) out[order[k].i] = true;
  return out;
}
