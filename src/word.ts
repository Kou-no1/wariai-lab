import data from "./content/word-problems.json";
import { q, RatioEngine as R, exact } from "./RatioEngine";
export const problems = data;
export type Problem = (typeof data)[number];
const parse = R.parse.bind(R);
export const same = (a: R, b: R) => R.judge(a, b);
export function solve(formula: string): R {
  const f = formula.replaceAll("＋", "+");
  const [a, op, b, op2, c, op3, d] = f.split(" ");
  // Some equations use an unknown on both sides of a group. Solve
  // linear forms by evaluating the intercept and the change per unit.
  if (op === ":" && op2 === "＝" && c === "x" && op3 === ":")
    return parse(a).mul(parse(d)).div(parse(b));
  if (op === "＝" && a.endsWith("x"))
    return parse(b).div(parse(a.slice(0, -1)));
  if (a.endsWith("x") && op === "+" && b.endsWith(")") && op2 === "＝") {
    const [, rate, total] = b.match(/^([\d.]+)\((\d+)−x\)$/)!;
    return parse(c)
      .sub(parse(rate).mul(parse(total)))
      .div(parse(a.slice(0, -1)).sub(parse(rate)));
  }
  if (op === "×" && op2 === "＝" && b.startsWith("(")) {
    const price = parse(a),
      target = parse(c);
    if (b === "(1−2x/100)") return q(1).sub(target.div(price)).mul(q(50));
    if (b === "(1−x/100)²")
      for (let t = 0; t <= 100; t++) {
        const factor = q(100 - t, 100);
        if (same(price.mul(factor).mul(factor), target)) return q(t);
      }
    throw Error(f);
  }
  const apply = (n: R, o: string, z: R) => {
    switch (o) {
      case "+":
        return n.add(z);
      case "−":
        return n.sub(z);
      case "×":
        return n.mul(z);
      case "÷":
        return n.div(z);
      default:
        throw Error(o);
    }
  };
  const value = apply(parse(a), op, parse(b));
  if (op2 === "＝") {
    if (!same(value, parse(c))) throw Error(f);
    return value.div(parse(a)).mul(q(100));
  }
  return op2 ? apply(value, op2, parse(c)) : value;
}
export function judgeFormula(p: Problem, s: string) {
  if ([p.formula, ...p.equivalentFormulas].includes(s)) return -1;
  const i = p.wrong.findIndex((w) => w.formula === s);
  return i < 0 ? -2 : i;
}
export function correct(p: Problem, v: string, unit: string) {
  try {
    return (
      unit === p.units[0] &&
      /^(?:\d+(?:\.\d+)?|\d+\/\d+)$/.test(v) &&
      same(parse(v), solve(p.formula))
    );
  } catch {
    return false;
  }
}
export function mark(done: string[], id: string) {
  return [...new Set([...done, id])];
}
export const tokens = (p: Problem) =>
  Array.from(p.question.matchAll(/\[([^\]]+)\]/g), (m) => m[1]);
export function names(p: Problem) {
  if (["3-3", "5-1"].includes(p.id))
    return ["わかった量", "わりあい", "もとの量？"];
  if (p.id === "5-4") return ["もとの値段", "値下げの割合", "何％？"];
  if (p.id === "4-2") return ["もとの量", "何人分", "もとめる量？"];
  if (p.id === "2-1" || p.id === "4-4")
    return ["もと", "くらべる量", "わりあい？"];
  return [
    "もと・全体",
    p.type === "ratioSplit" ? "比・人数" : "わりあい・比",
    "もとめる量？",
  ];
}
export class Bridge {
  stage = 1;
  chosen = -1;
  placed: number[] = [];
  converted = 0;
  cards: string[] = [];
  error = -1;
  message = "";
  value = "";
  unit = "";
  constructor(public p: Problem) {}
  act(action: string, value = "") {
    const p = this.p,
      n = Number(value);
    this.message = "";
    switch (action) {
      case "token":
        this.chosen = n;
        break;
      case "slot": {
        if (this.chosen < 0) {
          this.message = "先に ことばを えらぼう";
          break;
        }
        const role = p.roles[this.chosen];
        if (role !== n) {
          this.message = "もういちど。" + names(p)[n] + "は どれかな？";
          this.chosen = -1;
          break;
        }
        if (!this.placed.includes(n)) this.placed.push(n);
        this.chosen = -1;
        if (this.placed.length === 3) {
          if (this.stage === 1) {
            this.stage = 2;
            this.placed = [];
          } else if (!p.conversion.length) this.stage = 3;
        }
        break;
      }
      case "convert":
        if (
          this.stage === 2 &&
          this.placed.length === 3 &&
          ++this.converted === p.conversion.length
        )
          this.stage = 3;
        break;
      case "card":
        this.error = -1;
        if (this.cards.length < 9) this.cards.push(value);
        break;
      case "back":
        this.cards.pop();
        this.error = -1;
        break;
      case "clear":
        this.cards = [];
        this.error = -1;
        break;
      case "test": {
        this.error = judgeFormula(p, this.cards.join(" "));
        if (this.error === -1) this.stage = 4;
        else
          this.message =
            p.wrong[this.error]?.hint ?? "図と 式の じゅんばんを 見なおそう";
        break;
      }
      case "key":
        if (value === "⌫") this.value = this.value.slice(0, -1);
        else if (this.value.length < 12) this.value += value;
        break;
      case "unit":
        this.unit = value;
        break;
      case "finish":
        if (correct(p, this.value, this.unit)) this.stage = 5;
        else
          this.message =
            this.unit !== p.units[0]
              ? "単位を たしかめよう"
              : "式の 計算を たしかめよう";
    }
  }
}
export function feedback(p: Problem, index: number) {
  const value = solve(p.wrong[index].formula);
  // The subtraction counts misses, whereas the lower axis is measured in multiples.
  if (p.id === "2-1" && p.wrong[index].formula.includes("−")) {
    const total = parse(p.formula.split(" ÷ ")[1]);
    return {
      value,
      position: value.div(total),
      extra:
        "はずれた " +
        exact(value) +
        "回（" +
        exact(value.div(total)) +
        "ばい）",
    };
  }
  if (p.id !== "5-4") return { value, position: value, extra: "" };
  const k = q(1).sub(value.div(q(100)));
  return {
    value,
    position: q(1000).mul(k).mul(k),
    extra:
      (index === 1 ? "190円は 19%。" : "") +
      exact(value) +
      "%ずつ → " +
      exact(q(1000).mul(k).mul(k)) +
      "円",
  };
}
