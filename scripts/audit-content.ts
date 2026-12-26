import c from "../src/content/copy.json";
import ms from "../src/content/missions.json";
import { RatioEngine as R, q } from "../src/RatioEngine";
import assert from "node:assert/strict";
const seg = new Intl.Segmenter("ja", { granularity: "grapheme" });
const count = (s: string) =>
  [
    ...seg.segment(
      s
        .replace(/\{([^|]+)\|[^}]+\}/g, "$1")
        .normalize("NFC")
        .replace(/\s/g, ""),
    ),
  ].length;
let top = 0;
for (const [k, v] of Object.entries(c)) {
  const limit = k.startsWith("bubble")
    ? 16
    : k.startsWith("tip")
      ? 25
      : k === "catch"
        ? 40
        : ["close", "perfect", "near"].includes(k)
          ? 10
          : ms.some((m) => m.name === k)
            ? 50
            : ms.some((m) => [m.hint, m.real].includes(k)) ||
                ["more", "less"].includes(k)
              ? 25
              : 12;
  const n = count(v.display);
  console.log(k, n, limit, v.tts);
  assert(n > 0 && n <= limit && /^[ぁ-ゖー 、。！？]+$/.test(v.tts), k);
  if (["brand", "catch", "pour", "stretch", "adult"].includes(k)) top += n;
}
console.log("top", top);
assert.equal(top, 33);
// The new directory entrance has its own six-character budget.
assert.equal(count(c.map.display), 6);
console.log("top with garden navigation", top + count(c.map.display));
assert.equal(new Set(ms.map((m) => m.id)).size, ms.length);
for (const m of ms) {
  for (const k of [m.titleKey, m.name, m.hint, m.real])
    assert(Object.hasOwn(c, k));
  assert(
    /^\d+-\d+$/.test(m.id) &&
      Number.isSafeInteger(m.base) &&
      Number.isSafeInteger(m.max) &&
      m.max >= m.base &&
      m.base > 0,
  );
  const t = R.parse(m.goal).mul(q(m.base));
  assert(t.n >= 0 && t.sub(q(m.max)).n <= 0);
  assert(
    m.kind === "pour"
      ? m.base === m.max && m.tolerance === "0.03"
      : m.kind === "stretch" && t.d === 1n && m.tolerance === "0",
  );
}
import { buildFormula } from "../src/formula";
for (const m of ms)
  for (const r of m.rounds) {
    const z = buildFormula(m, r);
    assert(
      count(z.why) > 0 && count(z.why) <= 25,
      m.id + " result explanation " + z.why,
    );
    assert(
      z.formula
        .split("\n")
        .every((line) => count(line) > 0 && count(line) <= 32),
      m.id + " formula",
    );
  }
console.log("formula and result budgets OK");
