import data from "./content/word-practice.json";
import { q, RatioEngine as R } from "./RatioEngine";

export const practiceProblems = data;
export type PracticeProblem = (typeof data)[number];
export type PracticeDiagram = PracticeProblem["diagram"];
export const practiceIds = new Set(data.map((p) => p.id));
export const practiceFor = (mission: string) =>
  data.filter((p) => p.mission === mission);
export function practiceProgress(value: unknown): string[] {
  return Array.isArray(value)
    ? [
        ...new Set(
          value.filter(
            (id): id is string => typeof id === "string" && practiceIds.has(id),
          ),
        ),
      ]
    : [];
}

export class Practice {
  readonly questions: PracticeProblem[];
  index: number;
  revealed = false;
  constructor(mission: string, completed: string[]) {
    this.questions = practiceFor(mission);
    const first = this.questions.findIndex((p) => !completed.includes(p.id));
    this.index = first < 0 ? 0 : first;
  }
  get problem() {
    return this.questions[this.index];
  }
  reveal() {
    this.revealed = true;
    return this.problem.id;
  }
  next() {
    if (!this.revealed || this.index + 1 >= this.questions.length) return false;
    this.index++;
    this.revealed = false;
    return true;
  }
}

const number = (n: number) => R.parse(String(n));
const sum = (row: PracticeDiagram["rows"][number]) =>
  row.segments.reduce((n, s) => n.add(number(s.len)), q(0));
// All geometry is rational until the shared SVG coordinate conversion.
export function practiceGeometry(d: PracticeDiagram) {
  const totals = d.rows.map(sum);
  const max = totals.reduce((a, b) => (a.sub(b).n >= 0n ? a : b));
  const cell = number(d.cell);
  return {
    max,
    base: totals[d.baseRow].div(max),
    cell: cell.div(max),
    rows: d.rows.map((row, i) => {
      const total = totals[i];
      const count = total.div(cell);
      let position = q(0);
      const segments = row.segments.map((s) => {
        const start = position;
        position = position.add(number(s.len));
        return { x: start.div(max), width: number(s.len).div(max) };
      });
      const divisions: R[] = [];
      // The source includes finite decimal encodings of thirds. Suppress only
      // grid lines within 10^-10 of a cell from the endpoint; never alter data
      // or segment geometry (the answer calculation remains exact).
      const edgeTolerance = q(1, 10_000_000_000);
      if (count.sub(q(20)).sub(edgeTolerance).n <= 0n)
        for (
          let n = cell;
          total.sub(n).sub(cell.mul(edgeTolerance)).n > 0n;
          n = n.add(cell)
        )
          divisions.push(n.div(max));
      return { total, segments, divisions };
    }),
  };
}
const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
const markup = (s: string, ruby: boolean) =>
  esc(s).replace(
    /\{([^{}|]+)\|([^{}|]+)\}/gu,
    ruby ? "<ruby>$1<rt>$2</rt></ruby>" : "$1",
  );
const colors: Record<string, string> = {
  known: "#45bba9",
  ask: "#ffad52",
  rest: "#c4ddf0",
  diff: "#e5e8e9",
};
const px = (r: R) => r.mul(q(1000)).svg();
export const shownLabel = (
  s: PracticeDiagram["rows"][number]["segments"][number],
  revealed: boolean,
) => (s.kind === "ask" && !revealed ? "？" : s.label);
export const shownRate = (rate: string, revealed: boolean) =>
  rate.endsWith("|ask") ? (revealed ? rate.slice(0, -4) : "？") : rate;

export function practiceDiagram(
  d: PracticeDiagram,
  revealed: boolean,
  ruby: boolean,
) {
  const g = practiceGeometry(d);
  const base = px(g.base);
  return (
    '<div class="practice-diagram" aria-label="テープ図">' +
    d.rows
      .map((row, i) => {
        const geo = g.rows[i],
          rate = shownRate(row.rate, revealed);
        return `<div class="practice-row">
      <div class="practice-row-head"><span>${markup(row.name, ruby)}</span>${rate ? `<span class="practice-rate">${markup(rate, ruby)}</span>` : ""}</div>
      <svg class="practice-tape" viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden="true">
      ${row.segments.map((s, j) => `<rect data-kind="${s.kind}" x="${px(geo.segments[j].x)}" y="5" width="${px(geo.segments[j].width)}" height="30" fill="${colors[s.kind]}" stroke="#25495b" stroke-width="1" vector-effect="non-scaling-stroke"${s.kind === "diff" || (s.kind === "ask" && !revealed) ? ' stroke-dasharray="4 2"' : ""}/>`).join("")}
      ${geo.divisions.map((x) => `<line class="practice-cell" x1="${px(x)}" x2="${px(x)}" y1="5" y2="35" stroke="#25495b" stroke-opacity=".55" vector-effect="non-scaling-stroke"/>`).join("")}
      <line class="practice-base" x1="${base}" x2="${base}" y1="0" y2="40" stroke="#7b1fa2" stroke-width="2" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"/>
      </svg>
      <div class="practice-labels">${row.segments
        .map((s) => {
          const label = shownLabel(s, revealed);
          return label
            ? `<span class="practice-segment" data-kind="${s.kind}"><i aria-hidden="true" style="background:${colors[s.kind]}"></i>${markup(label, ruby)}</span>`
            : "";
        })
        .join("")}</div></div>`;
      })
      .join("") +
    "</div>"
  );
}

export function practiceView(session: Practice, ruby: boolean) {
  const p = session.problem,
    reveal = session.revealed;
  const read = (s: string) => markup(s, ruby);
  const question = read(p.question.replace(/\[([^\]]+)\]/g, "$1"));
  const answer = read(
    p.answer + (p.units[0] === "（単位なし）" ? " " : "") + p.units[0],
  );
  return `<article class="practice" data-practice-id="${p.id}">
    <h2>れんしゅう <span>${session.index + 1} / ${session.questions.length}</span></h2>
    <p class="practice-question">${question}</p>
    ${practiceDiagram(p.diagram, reveal, ruby)}
    ${
      reveal
        ? `<section class="practice-answer" aria-label="こたえ">
      <h3>こたえ <output>${answer}</output></h3>
      <p class="formula">${read(p.formula)}</p>
      <ol>${p.steps.map((s) => `<li>${read(s)}</li>`).join("")}</ol>
      <p class="practice-check">${read(p.check)}</p>
      </section>
      <details class="practice-wrong"><summary>まちがいやすい式</summary>${p.wrong.map((w) => `<div><p>${read(w.formula)}</p><p>この式の答え：${read(w.value)}</p><p>${read(w.hint)}</p></div>`).join("")}</details>
      <button id="practice-next">つぎへ</button>`
        : '<button id="practice-reveal">こたえを みる</button>'
    }
    </article>`;
}
