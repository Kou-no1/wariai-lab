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
import { buildFormula } from "../src/formula";
import { exact } from "../src/RatioEngine";
const formula = (id: string, j: number) => {
  const m = list.find((x) => x.id === id)!;
  return buildFormula(m, m.rounds[j]).formula.replaceAll("\n", " ");
};
it("formula results and recurring decimals", () => {
  expect(exact(q(1, 3))).toBe("1/3");
  expect(exact(q(29, 100))).toBe("0.29");
  expect(formula("1-3", 0)).toBe("200 ÷ 400 ＝ 1/2");
  expect(formula("3-1", 2)).toBe("150 × 1.2 ＝ 180");
  expect(formula("3-2", 0)).toBe("1000 × 0.7 ＝ 700");
  expect(formula("3-4", 0)).toBe("1000 × 0.8 × 0.9 ＝ 720");
  expect(formula("4-3", 1)).toBe("50 ÷ (2 ＋ 3) ＝ 10 → 20 と 30");
  expect(formula("5-1", 2)).toBe("0.8x ＝ 640 → x ＝ 640 ÷ 0.8 ＝ 800");
  expect(formula("5-3", 1)).toBe("0.1 × 75 ＋ 0.3 × 225 ＝ 75");
  expect(formula("5-4", 1)).toBe("1000 × (1 − 0.1)² ＝ 1000 × 0.81 ＝ 810");
});
for (const m of list)
  it(m.id + " all result diagrams", () => {
    for (const r of m.rounds) {
      const z = buildFormula(m, r);
      expect(z.formula).not.toMatch(/NaN|undefined|Infinity/);
      expect(z.steps.length).toBeGreaterThanOrEqual(2);
      if (m.play === "pour")
        for (const g of z.glasses)
          expect(g.juice.add(g.water).sub(g.capacity).n <= 0n).toBe(true);
      else expect(z.bars.length).toBeGreaterThanOrEqual(2);
    }
  });
import { initial, step, scene } from "../src/play";
import levels from "../src/content/missions.json";
for (const m of levels)
  for (const [i, r] of m.rounds.entries()) {
    it(m.id + " scene " + i, () => {
      const [badge, instruction] = scene(m.id, r);
      expect(badge + instruction).not.toMatch(/[＝=]/);
      expect(instruction.replaceAll(" ", "").length).toBeLessThanOrEqual(25);
    });
    if (
      ("pourUnit" in r.setup && r.setup.pourUnit === "cup") ||
      ["1-3", "1-4", "2-2", "2-3"].includes(m.id)
    ) {
      it(m.id + " cup limits " + i, () => {
        const zero = initial(r);
        for (let j = 0; j < zero.length; j++) {
          expect(step(r, zero, j, -1)).toEqual(zero);
          let full = zero;
          for (let k = 0; k < 25; k++) full = step(r, full, j, 1);
          expect(step(r, full, j, 1)).toEqual(full);
          if (full[j] > zero[j]) {
            const less = step(r, full, j, -1);
            expect(less[j]).toBeLessThan(full[j]);
            expect(step(r, less, j, 1)).toEqual(full);
          }
          expect(initial(r)).toEqual(zero);
        }
      });
    }
  }
import { correctTicks } from "../src/round";
import { quantize } from "../src/play";
import { resultView } from "../src/result";
it("accepted estimates use only the exact model", () => {
  const m = list[2],
    r = m.rounds[0];
  for (const n of [470, 480, 489, 518, 520, 530]) {
    expect(evaluate(r, [n], 0, m.tolerance).wrong).toBe(-1);
    expect(quantize(r, n)).toBe(500);
    expect(correctTicks(r, 0, m.max)).toEqual([500]);
    const view = resultView(m, r, false);
    expect(view).toContain("200 ÷ 400 ＝ 1/2");
    expect(view).toContain("200mL");
    expect(view).not.toMatch(/ぴったりの れい|2\.04|204%/);
  }
  expect(formula("1-1", 0)).toBe("1 × 2 ＝ 2");
  expect(buildFormula(list[15], list[15].rounds[2]).steps.join(" ")).toContain(
    "1/3",
  );
});
it("every target is reachable on its new grid", () => {
  for (const m of list)
    for (const r of m.rounds) {
      if ("pourUnit" in r.setup && r.setup.pourUnit === "cup") continue;
      goals(r).forEach((_, k) => {
        const [t] = correctTicks(r, k, m.max);
        expect(quantize(r, t)).toBe(t);
        expect(evaluate(r, [t], k, m.tolerance).wrong).toBe(-1);
      });
    }
});
import {
  Bridge,
  problems,
  correct,
  mark,
  solve,
  feedback,
  judgeFormula,
} from "../src/word";
it("ribbon lengths and decimal half", () => {
  expect(
    list.slice(0, 2).map((m) => m.rounds.map((r: Round) => r.setup.baseTape)),
  ).toEqual([
    [4, 6, 5],
    [8, 6, 10],
  ]);
  expect(formula("1-2", 1)).toBe("1 × 0.5 ＝ 0.5");
});
for (const m of list)
  it(m.id + " result scale matches play units", () => {
    for (const r of m.rounds as Round[]) {
      const z = buildFormula(m, r);
      const s = r.setup;
      if (s.cups) {
        z.glasses.forEach((g) =>
          expect(g.parts).toBe(
            s.pourUnit === "cup"
              ? s.cups!.find((c) => c.role === "mine")!.capacity
              : m.stage === 1
                ? 2
                : 10,
          ),
        );
      } else {
        expect(z.parts).toBe(
          m.stage === 1 || s.compareTape
            ? s.baseTape
            : s.mode === "cut"
              ? s.label!.display.split(":").reduce((n, v) => n + Number(v), 0)
              : 10,
        );
        if (s.compareTape)
          for (const naming of [true, false]) {
            const html = resultView(m, r, naming);
            expect(html.match(/division row0/g)?.length).toBe(s.baseTape! + 1);
            expect(html.match(/division row1/g)?.length).toBe(
              s.compareTape + 1,
            );
          }
        if (m.stage === 1)
          for (const naming of [true, false]) {
            const html = resultView(m, r, naming);
            expect(html.match(/division row0/g)?.length).toBe(s.baseTape! + 1);
            expect(html.match(/division row1/g)?.length).toBe(goals(r)[0] + 1);
            expect(html).toContain(s.baseTape + "めもり");
          }
      }
    }
  });
for (const p of problems)
  it(p.id + " word states, alternatives, mistakes, progress", () => {
    const b = new Bridge(p);
    for (const stage of [1, 2]) {
      expect(b.stage).toBe(stage);
      b.act("token", "0");
      b.act("slot", String((p.roles[0] + 1) % 3));
      expect(b.placed).toHaveLength(0);
      for (const k of [2, 0, 1]) {
        b.act("token", String(k));
        b.act("slot", String(p.roles[k]));
      }
    }
    for (const _ of p.conversion) b.act("convert");
    expect(b.stage).toBe(3);
    p.wrong.forEach((e, k) => {
      b.act("clear");
      e.formula.split(" ").forEach((t) => b.act("card", t));
      b.act("test");
      expect(b.error).toBe(k);
      expect(b.message).toBe(e.hint);
      expect(feedback(p, k).value).toEqual(R.parse(e.value));
    });
    for (const f of [p.formula, ...p.equivalentFormulas]) {
      expect(judgeFormula(p, f)).toBe(-1);
      expect(solve(f)).toEqual(R.parse(p.answer));
    }
    b.act("clear");
    p.formula.split(" ").forEach((t) => b.act("card", t));
    b.act("test");
    expect(b.stage).toBe(4);
    expect(correct(p, "1/0", p.units[0])).toBe(false);
    for (const k of p.id === "4-4" ? "3/2" : p.answer) b.act("key", k);
    b.act("unit", p.units[1]);
    b.act("finish");
    expect(b.stage).toBe(4);
    b.act("unit", p.units[0]);
    b.act("finish");
    expect(b.stage).toBe(5);
    expect(mark([p.id], p.id)).toEqual([p.id]);
  });
import { wordView } from "../src/bridge";
import { plain } from "../src/speech";
import { chromium } from "@playwright/test";

function diagram(id: string, error = -1) {
  const b = new Bridge(problems.find((p) => p.id === id)!);
  b.stage = 3;
  b.error = error;
  return wordView(b, false)
    .split("<svg")[1]
    .split("</svg>")[0]
    .replace(/^[^>]*>/, "");
}
const widths = (svg: string) =>
  Array.from(svg.matchAll(/class="strip"[^>]* width="([\d.]+)"/g), (m) =>
    Number(m[1]),
  );
it("2-1 places both ends of the 12/20 guide at 0.6; 4-4 has three equal parts to two", () => {
  const svg = diagram("2-1");
  const [, total, part] = svg.match(/M([\d.]+) 29V92 M([\d.]+) 29V92/)!;
  expect((+part - 24) / (+total - 24)).toBeCloseTo(0.6, 12);
  const [green, orange] = widths(diagram("4-4"));
  expect(orange / green).toBeCloseTo(1.5, 12);
});
for (const p of problems)
  it(p.id + " wrong values keep the SVG scale and clip only overflow", () => {
    const normal = diagram(p.id);
    const base = R.parse(p.base),
      end = p.id === "5-4" ? q(810) : R.parse(p.answer);
    const max = p.id === "5-4" ? q(1000) : base.sub(end).n > 0n ? base : end;
    for (const k of [0, 1]) {
      const svg = diagram(p.id, k);
      expect(svg.split('<g class="mistake">')[0]).toBe(normal);
      const size = Number(svg.match(/M24 124h([\d.]+)/)![1]);
      const pos = feedback(p, k).position;
      const overflow = pos.sub(max).n > 0n;
      expect(size).toBeCloseTo(
        overflow ? 272 : pos.mul(q(272)).div(max).svg(),
        10,
      );
      expect(svg.includes("overflow-arrow")).toBe(overflow);
      expect(svg.includes("<circle")).toBe(!overflow);
    }
  });
it("balanced word cards including both discounts", () => {
  for (const p of problems)
    for (const f of [
      p.formula,
      ...p.equivalentFormulas,
      ...p.wrong.map((w) => w.formula),
    ]) {
      for (const card of f.split(" "))
        expect(card.replace(/\([^()]*\)/g, "")).not.toMatch(/[()]/);
    }
  expect(problems[19].formula.split(" ")).toEqual([
    "1000",
    "×",
    "(1−x/100)²",
    "＝",
    "810",
  ]);
  expect(solve(problems[19].wrong[0].formula)).toEqual(q(19, 2));
});
it("ruby speech fallback drops readings and preserves the original DOM", async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME });
  try {
    const page = await browser.newPage();
    await page.setContent(
      "<p>これは<ruby>赤<rt>あか</rt></ruby>い<ruby>本<rt>ほん</rt></ruby></p>",
    );
    expect(await page.locator("p").evaluate(plain)).toBe("これは赤い本");
    expect(await page.locator("rt").count()).toBe(2);
  } finally {
    await browser.close();
  }
}, 15000);

import {
  Practice,
  practiceFor,
  practiceProgress,
  practiceProblems,
  practiceGeometry,
  shownRate,
  shownLabel,
  practiceView,
} from "../src/practice";
import { solve as solvePractice } from "../src/word";
it("practice bank has 20 missions with 10 unique problems, exact answers and wrong calculations", () => {
  expect(practiceProblems).toHaveLength(200);
  expect(new Set(practiceProblems.map((x) => x.id)).size).toBe(200);
  for (let a = 1; a <= 5; a++)
    for (let b = 1; b <= 4; b++) {
      const mission = a + "-" + b,
        questions = practiceFor(mission);
      expect(questions.map((p) => p.id)).toEqual(
        Array.from(
          { length: 10 },
          (_, i) => mission + "-" + String(i + 1).padStart(2, "0"),
        ),
      );
      for (const p of questions) {
        for (const f of [p.formula, ...p.equivalentFormulas])
          expect(solvePractice(f), p.id + " " + f).toEqual(R.parse(p.answer));
        for (const w of p.wrong) {
          expect(solvePractice(w.formula), p.id).toEqual(R.parse(w.value));
          expect(solvePractice(w.formula)).not.toEqual(R.parse(p.answer));
        }
      }
    }
});
it("practice session reveal, next, resume, repeat and sanitize progress", () => {
  const ids = practiceFor("1-1").map((p) => p.id);
  const a = new Practice("1-1", []);
  expect(a.next()).toBe(false);
  for (const id of ids) {
    expect(a.revealed).toBe(false);
    expect(a.reveal()).toBe(id);
    expect(a.next()).toBe(id !== ids[9]);
  }
  expect(new Practice("1-1", ids.slice(0, 3)).index).toBe(3);
  expect(new Practice("1-1", ids).index).toBe(0);
  expect(practiceProgress([ids[0], ids[0], "bogus", 123])).toEqual([ids[0]]);
  expect(practiceProgress(null)).toEqual([]);
});
it("practice geometry uses a shared unit and reference, and hides all ask text", () => {
  for (const p of practiceProblems) {
    const d = p.diagram,
      g = practiceGeometry(d);
    for (const [i, row] of d.rows.entries()) {
      const geo = g.rows[i];
      expect(geo.segments.reduce((s, x) => s.add(x.width), q(0))).toEqual(
        geo.total.div(g.max),
      );
      if (i === d.baseRow) expect(g.base).toEqual(geo.total.div(g.max));
      for (const [j, x] of geo.divisions.entries())
        expect(x).toEqual(g.cell.mul(q(j + 1)));
      for (const s of row.segments) {
        expect(shownLabel(s, false)).toBe(s.kind === "ask" ? "？" : s.label);
        expect(shownLabel(s, true)).toBe(s.label);
      }
      if (row.rate.endsWith("|ask")) {
        expect(shownRate(row.rate, false)).toBe("？");
        expect(shownRate(row.rate, true)).toBe(row.rate.slice(0, -4));
      }
    }
    const session = new Practice(p.mission, []);
    session.index = session.questions.indexOf(p);
    expect(practiceView(session, true)).not.toContain(
      'class="practice-answer"',
    );
    session.reveal();
    expect(practiceView(session, true)).toContain('class="practice-answer"');
  }
  const g = practiceGeometry({
    cell: 1,
    baseRow: 0,
    rows: [
      {
        name: "a",
        rate: "1",
        segments: [{ len: 20, label: "20", kind: "known" }],
      },
      {
        name: "b",
        rate: "2",
        segments: [{ len: 40, label: "40", kind: "ask" }],
      },
    ],
  });
  expect(g.rows[0].divisions).toHaveLength(19);
  expect(g.rows[1].divisions).toHaveLength(0);
  expect(g.base).toEqual(q(1, 2));
});

it("practice thirds do not create a duplicate line at a tape endpoint", () => {
  const g = practiceGeometry(practiceFor("1-4")[2].diagram);
  expect(g.rows[0].divisions).toHaveLength(2);
  expect(g.rows[1].divisions).toHaveLength(0);
});

it("3-4 hides the final rate of all ten practice questions until reveal", () => {
  const questions = practiceFor("3-4");
  expect(questions).toHaveLength(10);
  for (const p of questions) {
    expect(p.diagram.rows).toHaveLength(3);
    const rate = p.diagram.rows[2].rate;
    expect(rate).toMatch(/^\d+(?:\.\d+)?\|ask$/);
    expect(shownRate(rate, false)).toBe("？");
    expect(shownRate(rate, true)).toBe(rate.slice(0, -4));
  }
});
