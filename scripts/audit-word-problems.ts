import schema from "../src/content/word-problem.schema.json";
import { problems, solve, tokens, feedback, same } from "../src/word";
import { RatioEngine as R } from "../src/RatioEngine";
import assert from "node:assert/strict";
// Draft 7 keywords used by this fixed schema. Reject unsupported constraints.
function validate(s: any, x: any) {
  for (const k of Object.keys(s))
    assert(
      [
        "$schema",
        "type",
        "properties",
        "additionalProperties",
        "required",
        "enum",
        "items",
        "minItems",
        "maxItems",
        "pattern",
        "minLength",
      ].includes(k),
      k,
    );
  if (s.enum) return assert(s.enum.includes(x));
  if (s.type === "array") {
    assert(
      Array.isArray(x) && x.length >= s.minItems && x.length <= s.maxItems,
    );
    for (const v of x) validate(s.items, v);
  } else if (s.type === "object") {
    assert(x && typeof x === "object" && !Array.isArray(x));
    for (const k of s.required) assert(Object.hasOwn(x, k));
    for (const k of Object.keys(x)) {
      assert(Object.hasOwn(s.properties, k));
      validate(s.properties[k], x[k]);
    }
  } else {
    assert(typeof x === "string" && x.length >= (s.minLength ?? 0));
    if (s.pattern) assert(new RegExp(s.pattern).test(x));
  }
}
validate(schema, problems);
const seg = new Intl.Segmenter("ja", { granularity: "grapheme" });
function budget(s: string, n: number) {
  const t = s
    .normalize("NFC")
    .replace(/\{([^{}|]+)\|[ぁ-んー]+\}/gu, "$1")
    .replace(/[\s\[\]]/g, "");
  assert(!/[{}|]/.test(t) && [...seg.segment(t)].length <= n, s);
}
problems.forEach((p, j) => {
  assert.equal(p.id, Math.floor(j / 4) + 1 + "-" + ((j % 4) + 1));
  assert.equal(
    p.type,
    ["tape", "doubleLine", "adjustLine", "ratioSplit", "equationLine"][
      Math.floor(j / 4)
    ],
  );
  assert.equal(tokens(p).length, 3);
  assert.equal(new Set(p.roles).size, 3);
  assert.equal(new Set(p.units).size, 3);
  for (const f of [
    p.formula,
    ...p.equivalentFormulas,
    ...p.wrong.map((w) => w.formula),
  ]) {
    for (const card of f.split(" ")) {
      let depth = 0;
      for (const c of card) {
        if (c === "(") depth++;
        if (c === ")") depth--;
        assert(depth >= 0, p.id + " " + card);
      }
      assert.equal(depth, 0, p.id + " " + card);
    }
  }
  budget(p.question, 100);
  budget(p.check, 32);
  p.steps.forEach((s) => budget(s, 32));
  p.conversion.forEach((s) => budget(s, 20));
  for (const f of [p.formula, ...p.equivalentFormulas]) {
    budget(f, 32);
    assert(same(solve(f), R.parse(p.answer)), p.id + f);
  }
  p.wrong.forEach((w, k) => {
    budget(w.hint, 25);
    assert(same(feedback(p, k).value, R.parse(w.value)), w.formula);
    assert(!same(solve(w.formula), R.parse(p.answer)));
  });
});
console.log(
  "Word problems: schema, ruby, budgets, all 20 answers, alternatives and 40 errors OK",
);
