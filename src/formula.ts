import { RatioEngine as R, q, exact as f } from "./RatioEngine";
import { type Round, rat, goals, actual } from "./round";
export type Mission = { id: string; max: number };
export type Bar = { name: string; amount: R };
export type Glass = {
  name: string;
  capacity: R;
  juice: R;
  water: R;
  parts: number;
  caption: string;
};
const fraction = (v: R) => (v.d === 1n ? f(v) : v.n + "/" + v.d);
export function buildFormula(m: Mission, r: Round) {
  const s = r.setup,
    one = q(1),
    pct = (v: R) => f(v.mul(q(100))) + "%",
    tenth = (v: R) => f(v.mul(q(10))) + "わり";
  const unit = s.scales.includes("gram")
    ? "g"
    : s.scales.includes("yen")
      ? "円"
      : m.id === "3-3"
        ? "ページ"
        : m.id === "4-3"
          ? "cm"
          : "";
  const factor = q(s.tickValue ?? 1),
    base = q(s.baseTape ?? 1).mul(factor);
  const values = goals(r).map(rat),
    [v, w, c, d] = values;
  const result = v.mul(factor);
  const bars: Bar[] = [],
    glasses: Glass[] = [];
  let ref = base,
    parts = 10,
    change = "",
    cut = false;
  const bar = (name: string, amount: R) => bars.push({ name, amount });
  function glass(
    name: string,
    cap: R,
    juice: R,
    water: R,
    parts: number,
    caption: string,
  ) {
    glasses.push({ name, capacity: cap, juice, water, parts, caption });
  }
  function done(formula: string, why: string, ...steps: string[]) {
    return {
      formula,
      why,
      steps,
      unit,
      ref,
      parts,
      change,
      bars,
      glasses,
      cut,
    };
  }
  const cups = s.cups ?? [];
  if (s.pourUnit === "cup") {
    const mine = cups.filter((x) => x.role === "mine"),
      samples = cups.filter((x) => x.role === "sample");
    mine.forEach((cup, i) => {
      const a = values[2 * i],
        b = values[2 * i + 1];
      glass(
        cup.tag ?? "きみ",
        q(cup.capacity!),
        a,
        b,
        cup.capacity!,
        f(a) + "：" + f(b) + " 杯",
      );
    });
    const a = q(samples[0].juice!),
      b = q(samples[0].water!),
      k = v.div(a);
    if (mine.length === 1)
      glasses.unshift({
        name: "みほん",
        capacity: q(mine[0].capacity!),
        juice: a,
        water: b,
        parts: mine[0].capacity!,
        caption: f(a) + "：" + f(b) + " 杯",
      });
    if (m.id === "4-4") {
      const left = v.div(w),
        right = c.div(d);
      return done(
        "あ " +
          fraction(left) +
          (left.sub(right).n > 0 ? " ＞ " : " ＜ ") +
          "い " +
          fraction(right),
        (left.sub(right).n > 0 ? "あ" : "い") + " のほうが こい",
        "あの ジュースは 全体の " + fraction(v.div(v.add(w))),
        "いの ジュースは 全体の " + fraction(c.div(c.add(d))),
      );
    }
    if (m.id === "5-2")
      return done(
        "x ＝ " + f(a) + " × " + f(w) + " ÷ " + f(b) + " ＝ " + f(v),
        "水と同じ " + f(k) + "倍にする",
        f(a) + "：" + f(b) + " ＝ x：" + f(w),
        f(b) + " × x ＝ " + f(a.mul(w)),
        "x ＝ " + f(a.mul(w)) + " ÷ " + f(b) + " ＝ " + f(v),
      );
    if (m.id === "4-1")
      return done(
        f(v) + "：" + f(w) + " ＝ " + f(a) + "：" + f(b),
        "ジュースと水の順にくらべる",
        "合わせて " + f(v) + " ＋ " + f(w) + " ＝ " + f(v.add(w)) + " 杯",
        "ジュースは全体の " + f(v.div(v.add(w))),
      );
    return done(
      f(a) + "：" + f(b) + " ＝ " + f(v) + "：" + f(w),
      "どちらも " + f(k) + "倍でこさは同じ",
      f(a) + " × " + f(k) + " ＝ " + f(v) + " 杯",
      f(b) + " × " + f(k) + " ＝ " + f(w) + " 杯",
    );
  }
  if (m.id === "5-3") {
    const [lo, hi] = cups.slice(0, 2).map((x) => rat(x.concentration!)),
      total = q(cups[2].capacity!);
    const x = total.mul(hi.sub(v)).div(hi.sub(lo)),
      y = total.sub(x),
      a = x.mul(lo),
      b = y.mul(hi),
      sum = a.add(b);
    [x, y, total].forEach((z, i) =>
      glass(
        [pct(lo), pct(hi), "まぜたあと"][i],
        total,
        z,
        q(0),
        10,
        f(z) + "mL",
      ),
    );
    return done(
      f(lo) + " × " + f(x) + " ＋ " + f(hi) + " × " + f(y) + " ＝ " + f(sum),
      "ジュースの量を合わせてからわる",
      pct(lo) + " 液の中に " + f(a) + "mL",
      pct(hi) + " 液の中に " + f(b) + "mL",
      f(sum) + " ÷ " + f(total) + " ＝ " + pct(sum.div(total)),
    );
  }
  if (cups.length) {
    const total = q(cups[0].capacity!),
      other = q(cups.at(-1)!.capacity!);
    cups.forEach((cup, j) => {
      const cap = q(cup.capacity!),
        a = cap.mul(v);
      glass(
        cups.length === 1
          ? "きみ"
          : !j
            ? "みほん"
            : cups.length === 2
              ? "きみ"
              : ["", "あ", "い", "う"][j],
        cap,
        a,
        cap.sub(a),
        m.id.startsWith("1") ? 2 : 10,
        f(a) + "mL",
      );
    });
    const divide = (n: R) => f(n.mul(v)) + " ÷ " + f(n) + " ＝ " + f(v);
    if (cups.length > 1)
      return done(
        f(other.mul(v)) + " ÷ " + f(other) + " ＝ " + v.n + "/" + v.d,
        m.id === "1-3"
          ? "どちらも全体のはんぶんで同じこさ"
          : "分けてもこさは変わらない",
        "みほんは " + f(total) + "mL のうち " + f(total.mul(v)) + "mL",
        "１杯は " + f(other) + "mL のうち " + f(other.mul(v)) + "mL",
      );
    return done(
      divide(total) + " ＝ " + pct(v),
      m.id === "2-2"
        ? "100をもとにした数が百分率"
        : "10をもとにすると " + tenth(v),
      f(v) + " × 100 ＝ " + f(v.mul(q(100))),
      pct(v) + " は " + tenth(v) + (v.mul(q(10)).d !== 1n ? " にあたる" : ""),
    );
  }
  if (s.knob) {
    const t = Array.from({ length: m.max + 1 }, (_, j) => j).find((j) =>
      R.judge(actual(r, j), v),
    );
    if (t === undefined) throw Error("unreachable rate");
    const rate = q(t).mul(rat(s.knob.step)),
      mult = one.sub(rate),
      final = base.mul(v);
    bar("もと", base);
    bar("①", base.mul(mult));
    bar("②", final);
    return done(
      f(base) +
        " × (1 − " +
        f(rate) +
        ")²\n＝ " +
        f(base) +
        " × " +
        f(v) +
        " ＝ " +
        f(final),
      pct(rate) + "引きを２回くり返す",
      f(base) + " × " + f(mult) + " ＝ " + f(base.mul(mult)) + "円",
      f(base.mul(mult)) + " × " + f(mult) + " ＝ " + f(final) + "円",
    );
  }
  if (s.compareTape) {
    const n = q(s.compareTape),
      rate = n.div(base);
    bar("もと", base);
    bar("くらべる", n);
    return done(
      f(n) +
        " ÷ " +
        f(base) +
        " ＝ " +
        (rate.d > 4n && rate.d !== 5n ? fraction(rate) : f(rate)) +
        " ＝ " +
        pct(rate),
      "もとを１にそろえてくらべる",
      f(base) + " ÷ " + f(base) + " ＝ 1",
      f(rate) + " × 100 ＝ " + f(rate.mul(q(100))),
    );
  }
  if (s.mode === "cut") {
    const ratio = result.div(base.sub(result)),
      a = q(ratio.n),
      b = q(ratio.d),
      n = a.add(b),
      piece = base.div(n);
    parts = Number(n.n);
    cut = true;
    bar("全体", base);
    bar("分ける", result);
    return done(
      f(base) +
        " ÷ (" +
        f(a) +
        " ＋ " +
        f(b) +
        ") ＝ " +
        f(piece) +
        "\n→ " +
        f(result) +
        " と " +
        f(base.sub(result)),
      "１つぶんを出して分ける",
      f(piece) + " × " + f(a) + " ＝ " + f(result),
      f(piece) + " × " + f(b) + " ＝ " + f(base.sub(result)),
    );
  }
  if (s.unknownBase) {
    ref = result;
    bar("もと", result);
    bar("部分", base);
    const rate = base.div(result);
    return done(
      (m.id === "5-1" ? f(rate) + "x ＝ " + f(base) + " → x ＝ " : "") +
        f(base) +
        " ÷ " +
        f(rate) +
        " ＝ " +
        f(result),
      "もとに戻すときは割合でわる",
      f(base) + " は もとの " + pct(rate),
      f(result) + " × " + f(rate) + " ＝ " + f(base) + unit,
    );
  }
  bar("もと", base);
  bar(w ? "①" : "結果", result);
  const rate = result.div(base);
  if (w) {
    const final = w.mul(factor),
      second = final.div(result);
    bar("②", final);
    return done(
      f(base) + " × " + f(rate) + " × " + f(second) + " ＝ " + f(final),
      "２回目のもとは１回目のねだん",
      f(base) + " × " + f(rate) + " ＝ " + f(result) + "円",
      f(result) + " × " + f(second) + " ＝ " + f(final) + "円",
    );
  }
  const eq = f(base) + " × " + f(rate) + " ＝ " + f(result);
  if (m.id === "3-1") {
    const diff = rate.sub(one),
      add = result.sub(base);
    change = "+" + f(diff) + "ぶん（+" + f(add) + unit + "）";
    return done(
      eq,
      "もとに " + f(diff) + "ぶん（" + f(add) + unit + "）をたした",
      f(base) + " × " + f(diff) + " ＝ " + f(add),
      f(base) + " ＋ " + f(add) + " ＝ " + f(result),
    );
  }
  if (m.id === "3-2") {
    const diff = one.sub(rate),
      loss = base.sub(result);
    change = "−" + tenth(diff) + "（−" + f(loss) + unit + "）";
    return done(
      eq,
      tenth(diff) + "引くと残りは" + tenth(rate) + "（" + f(rate) + "倍）",
      "1 − " + f(diff) + " ＝ " + f(rate),
      f(base) + " × " + f(diff) + " ＝ " + f(loss),
      f(base) + " − " + f(loss) + " ＝ " + f(result),
    );
  }
  parts = Number(base.n);
  const multiple = fraction(rate);
  return done(
    "1 × " + multiple + " ＝ " + multiple,
    rate.n > rate.d ? "もとの長さが２つぶん" : "もとの長さのはんぶん",
    eq,
    rate.n > rate.d
      ? "もとを 1 とみると " + f(rate) + "ばい"
      : "はんぶんは 1/2 ばい",
  );
}
