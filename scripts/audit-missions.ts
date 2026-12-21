// scripts/audit-missions.ts — missions.json 内の文（instruction・bubble・label・predict・hints・naming）を監査する。
// 既存の audit-content.ts は copy.json しか見ないため、その穴を埋める。 実行: node --import tsx scripts/audit-missions.ts
import ms from "../src/content/missions.json";
import copy from "../src/content/copy.json";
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
type Kid = { display: string; tts: string };
const hira = /^[ぁ-ゖー 、。！？]+$/;
function kid(where: string, k: Kid, lo: number, hi: number) {
  const n = count(k.display);
  assert(
    !/[{}|]/.test(k.display.replace(/\{[^{}|]+\|[ぁ-ゖー]+\}/gu, "")),
    where + " invalid ruby",
  );
  assert(n >= lo && n <= hi, `${where}: ${n}字 (${lo}-${hi}) ${k.display}`);
  assert(hira.test(k.tts), `${where}: ttsにひらがな以外 ${k.tts}`);
  for (const m of k.display.matchAll(/\{[^|]+\|([^}]+)\}/g))
    assert(/^[ぁ-ゖー]+$/.test(m[1]), `${where}: ルビがひらがなでない ${m[1]}`);
}
for (const m of ms) {
  const id = m.id;
  kid(`${id} title`, m.title as Kid, 1, 10);
  m.rounds.forEach((r, i) => {
    kid(`${id} r${i} instruction`, r.instruction as Kid, 15, 25);
    (r.bubble ?? []).forEach((b, j) =>
      kid(`${id} r${i} bubble${j}`, b as Kid, 1, 16),
    );
    const s = r.setup as { label?: Kid };
    if (s.label) kid(`${id} r${i} label`, s.label, 1, 12);
    const p = (r as { predict?: { options: Kid[] } }).predict;
    if (p) {
      const answer = (p as { correct?: number }).correct;
      assert(
        p.options.length >= 2 &&
          p.options.length <= 3 &&
          Number.isInteger(answer) &&
          answer! >= 0 &&
          answer! < p.options.length,
        id,
      );
    }
    p?.options.forEach((o, j) => kid(`${id} r${i} predict${j}`, o, 1, 12));
    if ("bubble" in r) assert(r.bubble!.length <= 2, `${id}: bubbleは2行まで`);
  });
  const t = m.hints[1] as { text?: Kid };
  kid(`${id} hint2`, t.text!, 1, 25);
  kid(`${id} naming`, m.naming.text as Kid, 1, 50);
  assert.deepEqual(
    m.rounds[0].instruction,
    (copy as Record<string, Kid>)[m.hint],
    `${id}: hintキーとr0のinstructionが不一致`,
  );
}
console.log("audit-missions OK", ms.length);
import { buildFormula } from "../src/formula";
for (const m of ms)
  for (const r of m.rounds) {
    const { steps } = buildFormula(m, r);
    assert(
      steps.length >= 2 &&
        steps.length <= 3 &&
        steps.every((s) => count(s) > 0 && count(s) <= 32),
      m.id + " details",
    );
  }
console.log("optional steps OK");
import { scene } from "../src/play";
for (const m of ms)
  for (const r of m.rounds) {
    for (const k of m.id === "3-4" ? [0, 1] : [0]) {
      const [badge, instruction] = scene(m.id, r, k);
      assert(count(badge) > 0 && count(badge) <= 22, m.id + " badge " + badge);
      assert(
        count(instruction) > 0 && count(instruction) <= 25,
        m.id + " instruction " + instruction,
      );
      assert(!/undefined|NaN|＝/.test(badge + instruction));
    }
  }
console.log("play scenes OK 60");
