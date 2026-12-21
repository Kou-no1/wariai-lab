import { it, expect } from "vitest";
import { RatioEngine as R, q, surface, offset } from "../src/RatioEngine";
const p = R.parse.bind(R);
it("decimal", () => {
  expect(p("0.1").add(p("0.2"))).toEqual(p("0.3"));
  expect(q(100).mul(p("0.29"))).toEqual(q(29));
});
it("equivalence", () => {
  expect(p("2割9分")).toEqual(p("29%"));
  expect(p("125%")).toEqual(p("5/4"));
  expect(p("1/3").mul(q(3))).toEqual(q(1));
});
it("invalid", () => {
  for (const s of ["1/0", "NaN", "1e5"]) expect(() => p(s)).toThrow();
  expect(() => q(1).div(q(0))).toThrow();
});
it("inclusive bounds", () => {
  for (const n of [369, 370, 400, 430, 431])
    expect(R.judge(q(n, 1000), q(2, 5), p("0.03"))).toBe(n >= 370 && n <= 430);
});
it("roundtrip", () => {
  for (let a = -20; a <= 20; a++)
    for (let b = 1; b <= 30; b++) {
      const r = q(a, -b);
      expect(r.d > 0n).toBe(true);
      expect(r.mul(q(b)).div(q(b))).toEqual(r);
      expect(r.add(q(b)).sub(q(b))).toEqual(r);
    }
});
it("geometry", () => {
  expect(surface(q(2, 5), 185, 112)).toEqual(q(701, 5));
  expect(offset(q(10, 12), 288)).toEqual(q(240));
  for (let i = 0; i <= 1000; i++)
    expect(surface(q(i, 1000), 185, 160)).toEqual(q(4625 - 4 * i, 25));
});
import list from "../src/content/missions.json";
import { actual, evaluate, goals, type Round } from "../src/round";
for (const m of list)
  for (const [k, r] of m.rounds.entries())
    it(m.id + " round " + k, () => {
      const d: Round = r,
        g = goals(d);
      if (d.setup.pourUnit === "cup") {
        expect(evaluate(d, g, 0, m.tolerance).wrong).toBe(-1);
        g.forEach((_, j) =>
          expect(
            evaluate(
              d,
              g.map((n, u) => (u === j ? n + 1 : n)),
              0,
              m.tolerance,
            ).wrong,
          ).toBe(j),
        );
      } else
        g.forEach((n, j) => {
          const hits = Array.from({ length: m.max + 1 }, (_, t) => t).filter(
            (t) => R.judge(actual(d, t), p(String(n))),
          );
          expect(hits).toHaveLength(1);
          const res = evaluate(d, hits, j, m.tolerance);
          expect(res.wrong).toBe(-1);
          expect(res.more).toBe(j + 1 < g.length);
        });
    });
it("mix and tolerance boundaries", () => {
  const r = list[18].rounds[1];
  expect(actual(r, 250)).toEqual(q(1, 4));
  expect(evaluate(r, [300], 0, ".03").wrong).toBe(-1);
  expect(evaluate(r, [301], 0, ".03").wrong).toBe(0);
  expect(evaluate(list[2].rounds[0], [620], 0, "0").near).toBe(true);
  expect(evaluate(list[2].rounds[0], [621], 0, "0").near).toBe(false);
});
it("20 data-driven discovery triggers", () => {
  for (const m of list) {
    const r: Round = m.rounds[1];
    const naive = r.bubbleOn === "naive";
    const target = naive ? r.naiveAnswer : r.target.value;
    const ts = [target].flat(2) as number[];
    if (r.setup.pourUnit === "continuous")
      ts[0] = Number(
        (m.id === "5-3"
          ? q(3, 10)
              .sub(p(String(ts[0])))
              .mul(q(5))
          : p(String(ts[0]))
        ).mul(q(1000)).n,
      );
    expect(evaluate(r, ts, 0, m.tolerance).bubble, m.id).toBe(true);
  }
});
it("all cup recipes, starting amounts and anticipated errors fit each cup", () => {
  for (const m of list)
    for (const r of m.rounds as Round[]) {
      if (r.setup.pourUnit !== "cup") continue;
      const cups = r.setup.cups!.filter((c) => c.role === "mine");
      const target = goals(r);
      expect(target.length).toBe(2 * cups.length);
      cups.forEach((c, j) => {
        if (m.id === "5-2") expect(c.capacity).toBe(24);
        const total = target[j * 2] + target[j * 2 + 1];
        if (m.id === "4-4" && r === m.rounds[1] && c.tag === "い")
          expect(total).toBe(12);
        expect(total).toBeLessThanOrEqual(c.capacity!);
        expect((c.juice ?? 0) + (c.water ?? 0)).toBeLessThanOrEqual(
          c.capacity!,
        );
        if (Array.isArray(r.naiveAnswer))
          expect(r.naiveAnswer[0] + r.naiveAnswer[1]).toBeLessThanOrEqual(
            c.capacity!,
          );
      });
    }
});
