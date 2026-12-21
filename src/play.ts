import { q, exact, RatioEngine } from "./RatioEngine";
import { actual, rat, correctTicks, goals, type Round, mixed } from "./round";

export function initial(r: Round) {
  if (r.setup.pourUnit === "continuous" && !mixed(r)) return [0, 0];
  return (
    r.setup.cups
      ?.filter((c) => c.role === "mine")
      .flatMap((c) => [c.juice ?? 0, c.water ?? 0]) ?? []
  );
}
export function step(r: Round, amounts: number[], j: number, dir: number) {
  const next = amounts.slice(),
    start = initial(r),
    c = r.setup.cups!.filter((c) => c.role === "mine")[Math.floor(j / 2)];
  const measured = r.setup.pourUnit === "cup";
  if (measured && j % 2 && c.water && !c.juice) return next;
  const cap = measured ? c.capacity! : 1000;
  next[j] = Math.max(
    start[j],
    Math.min(cap - next[j ^ 1], next[j] + dir * (measured ? 1 : 50)),
  );
  return next;
}
export function scene(id: string, r: Round, stage = 0) {
  const s = r.setup,
    b = s.baseTape!,
    n = b * (s.tickValue ?? 1),
    l = s.label?.display ?? "",
    c = s.cups?.[0],
    w = s.cups?.[1]?.water;
  const ratio = () => exact(q(b, goals(r)[0]));
  const recipe = c?.juice + "：" + c?.water;
  switch (id) {
    case "1-1":
      return ["リボン " + b + "めもり", "上のリボンの 2つぶんに のばそう"];
    case "1-2":
      return ["リボン " + b + "めもり", (l || "はんぶん") + "に ちぢめよう"];
    case "1-3":
      return [
        "みほん " + c?.capacity + "mL → " + s.cups?.[1].capacity + "mL",
        "みほんと おなじ こさに しよう",
      ];
    case "1-4":
      return [
        c?.capacity + "mL → " + s.cups?.[1].capacity + "mLずつ",
        "3つに わけても おなじ こさにしよう",
      ];
    case "2-1":
      return [
        l + "　" + b + "回中 " + s.compareTape + "回成功",
        b + "回の テープを 1に そろえよう",
      ];
    case "2-2":
    case "2-3":
      return [
        "コップ " + c?.capacity + "mL",
        "ジュースを " + l + (/^\d+$/.test(l) ? "%" : "") + " まで そそごう",
      ];
    case "2-4":
      return [
        "きょねん " + b + "人・ことし " + s.compareTape + "人",
        "きょねんの " + b + "人を 1に そろえよう",
      ];
    case "3-1":
      return ["おかし " + n + "g", n + "gを " + l.split(" ")[0] + " ふやそう"];
    case "3-2":
      return ["もとの ねだん " + n + "円", n + "円を " + l + "に しよう"];
    case "3-3":
      return [
        "本を " + n + "ページ よんだ",
        ratio() + "の せんを " + n + "ページに かさねよう",
      ];
    case "3-4":
      return [
        n + "円　" + l,
        (stage ? "② さらに " : "① まず ") +
          l.split("→")[stage].replace("びき", "") +
          " ねだんを さげよう",
      ];
    case "4-1":
      return [
        "みほん " + recipe + "（ジュース：水）",
        s.cups?.[1]?.juice
          ? "みほんの 2倍の 量を つくろう"
          : "みほんと 同じ 杯数を いれよう",
      ];
    case "4-2":
      return [
        "みほん " + recipe + "（ジュース：水）",
        l + "ぶんの 量を つくろう",
      ];
    case "4-3":
      return ["リボン " + b + "cm", b + "cmを " + l + " に わけよう"];
    case "4-4":
      return [
        "レシピ 2つ（ジュース：水）",
        "あ・い の 量を みほんに そろえよう",
      ];
    case "5-1":
      return [
        l + "・もとの値段は？",
        ratio() + "の せんを " + n + "円に かさねよう",
      ];
    case "5-2":
      return [
        "みほん " + recipe + "（ジュース：水）",
        "水" + w + "杯に あわせて 同じこさにしよう",
      ];
    case "5-3":
      return ["10％と30％の液・合計300mL", r.instruction.display];
    case "5-4":
      return [l, "同じ割合で 2回下げて " + l.split("→")[1] + "にしよう"];
    default:
      throw Error(id);
  }
}

export function increment(r: Round) {
  if (r.setup.pourUnit === "continuous") return 50;
  if (r.setup.knob) return 20;
  if (r.setup.compareTape) return 4;
  return 1;
}
export function quantize(r: Round, n: number) {
  if (
    n % increment(r) !== 0 &&
    r.setup.pourUnit === "continuous" &&
    r.target.tolerance !== undefined
  ) {
    if (
      RatioEngine.judge(actual(r, n), rat(goals(r)[0]), rat(r.target.tolerance))
    )
      return correctTicks(r, 0, 1000)[0];
  }
  const step = increment(r);
  return Math.round(n / step) * step;
}
