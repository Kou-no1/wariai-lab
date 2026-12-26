import assert from "node:assert/strict";
import {
  practiceProblems,
  practiceFor,
  practiceGeometry,
  shownLabel,
  shownRate,
} from "../src/practice";
import { solve, same } from "../src/word";
import { RatioEngine as R } from "../src/RatioEngine";
import missions from "../src/content/missions.json";

const seg = new Intl.Segmenter("ja", { granularity: "grapheme" });
function str(s: unknown, max = 100, empty = false) {
  assert(typeof s === "string" && (empty || s.length > 0));
  const plain = s
    .normalize("NFC")
    .replace(/\{([^{}|]+)\|[ぁ-んー]+\}/gu, "$1")
    .replace(/[\s\[\]]/g, "");
  assert(!/[{}|]/.test(plain) && [...seg.segment(plain)].length <= max, s);
}
function keys(x: object, names: string) {
  assert.deepEqual(Object.keys(x).sort(), names.split(" ").sort());
}
assert.equal(practiceProblems.length, 200);
assert.equal(new Set(practiceProblems.map((p) => p.id)).size, 200);
for (const [n, m] of missions.entries()) {
  const ps = practiceFor(m.id);
  assert.equal(ps.length, 10, m.id);
  ps.forEach((p, i) => {
    assert.equal(p.id, m.id + "-" + String(i + 1).padStart(2, "0"));
    assert.equal(
      p.type,
      ["tape", "doubleLine", "adjustLine", "ratioSplit", "equationLine"][
        Math.floor(n / 4)
      ],
    );
    keys(
      p,
      "id mission type question roles base formula equivalentFormulas answer units wrong conversion check steps diagram",
    );
    str(p.question);
    assert.equal([...p.question.matchAll(/\[([^\]]+)\]/g)].length, 3);
    assert.deepEqual([...p.roles].sort(), [0, 1, 2]);
    assert(R.parse(p.base).n > 0n);
    assert(R.parse(p.answer).n > 0n);
    assert(p.units.length === 3 && new Set(p.units).size === 3);
    p.units.forEach((s) => str(s, 12));
    assert(Array.isArray(p.equivalentFormulas));
    for (const f of [p.formula, ...p.equivalentFormulas]) {
      str(f, 32);
      assert(same(solve(f), R.parse(p.answer)), p.id + " " + f);
    }
    assert.equal(p.wrong.length, 2);
    for (const w of p.wrong) {
      keys(w, "formula value hint");
      str(w.formula, 32);
      str(w.hint, 32);
      assert(same(solve(w.formula), R.parse(w.value)), p.id + " " + w.formula);
      assert(!same(solve(w.formula), R.parse(p.answer)), p.id);
    }
    assert(p.steps.length >= 2 && p.steps.length <= 3);
    p.steps.forEach((s) => str(s, 32));
    assert(p.conversion.length <= 2);
    p.conversion.forEach((s) => str(s, 20));
    str(p.check, 32);
    const d = p.diagram;
    keys(d, "cell baseRow rows");
    assert(Number.isFinite(d.cell) && d.cell > 0);
    assert(
      Number.isInteger(d.baseRow) &&
        d.baseRow >= 0 &&
        d.baseRow < d.rows.length,
    );
    assert(d.rows.length >= 2 && d.rows.length <= 3);
    for (const row of d.rows) {
      keys(row, "name rate segments");
      str(row.name, 20);
      str(shownRate(row.rate, true), 20, true);
      assert(row.segments.length >= 1);
      for (const s of row.segments) {
        keys(s, "len label kind");
        assert(Number.isFinite(s.len) && s.len > 0);
        assert(["known", "ask", "rest", "diff"].includes(s.kind));
        str(s.label, 24, true);
        assert.equal(shownLabel(s, false), s.kind === "ask" ? "？" : s.label);
      }
    }
    const geo = practiceGeometry(d);
    assert(geo.base.n > 0n && geo.base.sub(R.parse("1")).n <= 0n);
  });
}
console.log(
  "Practice: 200 unique IDs, 200 answers, 40 equivalents, 400 wrong values, diagrams and content formats OK",
);
