export class RatioEngine {
  readonly n: bigint;
  readonly d: bigint;
  constructor(n: bigint, d = 1n) {
    if (!d) throw RangeError("zero denominator");
    if (d < 0) {
      d = -d;
      n = -n;
    }
    let a = n < 0 ? -n : n,
      b = d;
    while (b) [a, b] = [b, a % b];
    this.n = n / a;
    this.d = d / a;
  }
  static parse(s: string): RatioEngine {
    if (s.length > 64) throw SyntaxError();
    if (/^\d+\/\d+$/.test(s)) {
      const [n, d] = s.split("/");
      return q(n, d);
    }
    if (/^\d+%$|^\d+\.\d+%$/.test(s))
      return this.parse(s.slice(0, -1)).div(q(100));
    const m = /^(?:(\d+)割)?(?:(\d)分)?(?:(\d)厘)?$/.exec(s);
    if (m && s)
      return q(
        BigInt(m[1] || 0) * 100n + BigInt(m[2] || 0) * 10n + BigInt(m[3] || 0),
        1000,
      );
    if (!/^-?\d+(\.\d+)?$/.test(s)) throw SyntaxError();
    return q(s.replace(".", ""), 10n ** BigInt(s.split(".")[1]?.length ?? 0));
  }
  add(x: RatioEngine) {
    return q(this.n * x.d + x.n * this.d, this.d * x.d);
  }
  sub(x: RatioEngine) {
    return this.add(q(-x.n, x.d));
  }
  mul(x: RatioEngine) {
    return q(this.n * x.n, this.d * x.d);
  }
  div(x: RatioEngine) {
    return this.mul(q(x.d, x.n));
  }
  static judge(a: RatioEngine, t: RatioEngine, tolerance = q(0)) {
    if (tolerance.n < 0) throw RangeError();
    const diff = a.sub(t);
    return (
      diff.n * tolerance.d <= tolerance.n * diff.d &&
      -diff.n * tolerance.d <= tolerance.n * diff.d
    );
  }
  // Only at the rendering boundary
  svg() {
    return Number(this.n) / Number(this.d);
  }
}
export function q(
  n: string | number | bigint,
  d: string | number | bigint = 1,
): RatioEngine {
  return new RatioEngine(BigInt(n), BigInt(d));
}
export const offset = (r: RatioEngine, length: number) => r.mul(q(length));
export const surface = (r: RatioEngine, bottom: number, height: number) =>
  q(bottom).sub(offset(r, height));

// Exact long division. A non-terminating expansion stays a reduced fraction.
export function exact(x: RatioEngine) {
  let d = x.d;
  for (const f of [2n, 5n]) while (d % f === 0n) d /= f;
  if (d !== 1n) return x.n + "/" + x.d;
  const n = x.n < 0n ? -x.n : x.n;
  let rest = n % x.d,
    out = (x.n < 0n ? "−" : "") + String(n / x.d);
  if (rest) out += ".";
  while (rest) {
    rest *= 10n;
    out += String(rest / x.d);
    rest %= x.d;
  }
  return out;
}
