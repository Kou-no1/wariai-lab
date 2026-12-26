import { RatioEngine as R, q } from "./RatioEngine";
export type Kid = { display: string; tts: string };
export type Predict = { options: Kid[]; correct: number };
export type Round = {
  instruction: Kid;
  predict?: Predict;
  bubble?: Kid[];
  bubbleOn?: string;
  naiveAnswer?: number | number[];
  target: {
    kind: string;
    value: number | number[] | number[][];
    tolerance?: number;
    closeBand?: number;
  };
  setup: {
    baseTape?: number;
    tapeStart?: number;
    compareTape?: number;
    tickValue?: number;
    mode?: string;
    unknownBase?: boolean;
    label?: Kid;
    scales: string[];
    pourUnit?: string;
    knob?: { step: string; times: number };
    cups?: {
      tag?: string;
      role: string;
      capacity?: number;
      juice?: number;
      water?: number;
      concentration?: number;
    }[];
  };
};
export const rat = (n: number | string) => R.parse(String(n));
export function actual(r: Round, t: number) {
  const k = r.setup.knob;
  if (k) {
    let result = q(1);
    const factor = q(1).sub(q(t).mul(rat(k.step)));
    for (let j = 0; j < k.times; j++) result = result.mul(factor);
    return result;
  }
  if (r.target.kind === "length") return q(t);
  const part = q(t, 1000);
  return mixed(r) ? q(3, 10).sub(q(1, 5).mul(part)) : part;
}
export const mixed = (r: Round) =>
  r.setup.cups?.filter((c) => c.role === "source").length === 2;
export const goals = (r: Round) => [r.target.value].flat(2) as number[];
export function evaluate(
  r: Round,
  ticks: number[],
  checkpoint: number,
  fallback: string | number,
) {
  const cups = r.setup.pourUnit === "cup",
    g = goals(r);
  const targets = cups ? g : [g[checkpoint]];
  if (targets.length !== ticks.length) throw Error("incomplete answer");
  const a = ticks.map((t) => (cups ? q(t) : actual(r, t)));
  const tolerance = rat(r.target.tolerance ?? fallback);
  const band = rat(r.target.closeBand ?? "0.12");
  const diffs = targets.map((n, j) => a[j].sub(rat(n)));
  const wrong = diffs.findIndex((d) => !R.judge(d, q(0), tolerance));
  const near = diffs.every((d, j) =>
    R.judge(
      d,
      q(0),
      band.mul(cups || r.target.kind === "length" ? rat(targets[j]) : q(1)),
    ),
  );
  const naive = [r.naiveAnswer].flat();
  const matches =
    naive.length === ticks.length &&
    naive.every(
      (n, j) =>
        n !== undefined && R.judge(r.setup.knob ? q(ticks[j]) : a[j], rat(n)),
    );
  return {
    wrong,
    near,
    low: wrong >= 0 && diffs[wrong].n < 0n,
    bubble:
      r.bubbleOn === "perfect"
        ? wrong < 0
        : r.bubbleOn === "naive" && matches && wrong >= 0,
    more: !cups && checkpoint + 1 < g.length,
  };
}

// Resolve accepted estimates to the exact point on the input scale.
export function correctTicks(r: Round, checkpoint: number, max: number) {
  const g = goals(r);
  if (r.setup.pourUnit === "cup") return g;
  if (r.target.kind === "length") return [g[checkpoint]];
  const goal = rat(g[0]);
  if (r.setup.knob) {
    for (let i = 0; i <= max; i++) if (R.judge(actual(r, i), goal)) return [i];
  } else {
    const t = (mixed(r) ? q(3, 10).sub(goal).mul(q(5)) : goal).mul(q(1000));
    if (t.d === 1n) return [Number(t.n)];
  }
  throw Error("Target is outside the input grid");
}

// Number of intervals in one reference length, shared by play and results.
export function divisions(id: string, r: Round) {
  const s = r.setup;
  if (s.pourUnit === "cup")
    return s.cups!.find((c) => c.role === "mine")!.capacity!;
  if (id === "2-1" || id === "2-4") return s.baseTape!;
  if (id.startsWith("1-")) return s.baseTape ?? 2;
  if (s.mode === "cut")
    return s.label!.display.split(":").reduce((n, v) => n + Number(v), 0);
  return 10;
}
