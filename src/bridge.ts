import { Bridge, feedback, names, solve, tokens, type Problem } from "./word";
import { q, RatioEngine as R, exact } from "./RatioEngine";
const colors = ["#2E7D32", "#7B1FA2", "#E65100"];
const plain = (s: string) => s.replace(/\{([^|]+)\|[^}]+\}/gu, "$1");
const button = (act: string, v: string | number, label: string, opts = "") =>
  `<button data-act="${act}" data-value="${v}" ${opts}>${label}</button>`;
const parse = R.parse.bind(R);
const unit = (p: Problem) => (p.id === "4-4" ? "" : p.units[0]);
const line = (
  x: number,
  y: number,
  w: number,
  col: string,
  n = 1,
  fill = false,
) => {
  const ticks = Array.from(
    { length: n + 1 },
    (_, i) => `M${x + (w * i) / n} ${y - 6}v12`,
  ).join("");
  return `<g stroke="${col}" stroke-width="2"><rect class="strip" x="${x}" y="${y - 6}" width="${w}" height="12" rx="2" fill="${col}" stroke="none" opacity="${fill ? ".4" : "0"}"/><path d="M${x} ${y}h${w} ${ticks}"/></g>`;
};
const text = (x: number, y: number, v: string, c: string, anchor = "middle") =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="13" fill="${c}">${v}</text>`;
const guides: Record<string, string> = {
  "1-1": "1つぶん → 2つぶん",
  "1-2": "2つに 等分",
  "1-3": "ジュースと 水",
  "1-4": "ジュースを 2つに",
  "2-1": "回数 と ばい",
  "2-2": "量 と 割合",
  "2-3": "ヒット数 と 割合",
  "2-4": "去年を 1 とみる",
  "3-1": "もと ＋ ふえた分",
  "3-2": "もと − 引いた分",
  "3-3": "全体を 1 とみる",
  "3-4": "①の残りが ②のもと",
  "4-1": "ジュース②：水③",
  "4-2": "4人分 → 6人分",
  "4-3": "兄② ＋ 弟③",
  "4-4": "ジュース③：水②",
  "5-1": "定価 x → 売り値",
  "5-2": "2：3 と x：12",
  "5-3": "10%の x と 30%の (300−x)",
  "5-4": "同じ x%ずつ 2回引く",
};
function drawing(b: Bridge) {
  const p = b.p,
    id = p.id,
    [green, purple, orange] = colors,
    done = b.stage === 5,
    err = b.error >= 0 ? feedback(p, b.error) : null;
  const ans = solve(p.formula),
    base = parse(p.base),
    inverse = ["3-3", "5-1"].includes(id);
  const price = id === "5-4",
    first = price ? q(1000) : base,
    last = price ? q(810) : ans;
  const max = first.sub(last).n > 0n ? first : last;
  const w = (v: R) => v.div(max).mul(q(272)).svg(),
    x = 24,
    A = w(first),
    B = w(last);
  const full = done || b.stage === 1;
  const token = tokens(p),
    show = (role: number) => b.stage >= 3 || b.placed.includes(role);
  const clue = (n: number) =>
    show(n) ? plain(token[p.roles.indexOf(n)]) : "？";
  const given = show(0) ? (id === "4-4" ? "水 2" : clue(0)) : "？";
  const target = done
    ? exact(ans) + unit(p)
    : p.type === "equationLine"
      ? "x"
      : "？";
  const detail = p.conversion.slice(0, b.converted).join(" → ");
  let art = "";
  const bar = (y: number, size: number, color: string, n = 1) =>
    line(x, y, size, color, n, full);
  const label = (y: number, size: number, v: string, c: string) =>
    text(
      x + size,
      y,
      v,
      c,
      size > 238 && v.length > 3 ? "end" : size < 42 ? "start" : "middle",
    );
  if (p.type === "tape") {
    art =
      bar(36, A, green, id === "1-1" ? 1 : 2) +
      bar(85, B, orange, id === "1-1" ? 2 : 1) +
      label(23, A, given, green) +
      label(73, B, target, orange);
    if (id === "1-3" || id === "1-4") {
      const level = ans
        .div(q(id === "1-3" ? 400 : 200))
        .mul(q(36))
        .svg();
      art += `<rect x="217" y="54" width="38" height="36" fill="#c1ebfb"/><rect x="217" y="${90 - level}" width="38" height="${level}" fill="${orange}"/><path d="M216 53V91H256V53" stroke="${green}" fill="none" stroke-width="2"/>`;
    }
  } else if (p.type === "ratioSplit" || id === "5-2" || id === "5-3") {
    const [n, k] = (
      {
        "4-1": [2, 3],
        "4-2": [4, 6],
        "4-3": [5, 2],
        "4-4": [2, 3],
        "5-2": [3, 2],
        "5-3": [4, 1],
      } as Record<string, number[]>
    )[id];
    art =
      bar(36, A, green, n) +
      bar(85, B, orange, k) +
      label(22, A, given, green) +
      label(72, B, id === "4-4" && show(1) ? "ジュース 3" : target, orange);
    if (id === "5-3")
      art +=
        line(x + B, 85, A - B, purple, 1, full) +
        text(
          x + (A + B) / 2,
          72,
          done ? exact(base.sub(ans)) + "mL" : "300−x",
          purple,
        );
  } else if (price || id === "3-4") {
    const mid = price ? q(900) : q(800);
    art =
      bar(22, A, green) +
      bar(53, w(mid), purple) +
      bar(84, B, orange) +
      text(28, 17, given, green, "start") +
      text(28, 48, "① " + (done ? exact(mid) + "円" : "？"), purple, "start") +
      text(28, 79, "② " + (price ? "810円" : target), orange, "start");
  } else {
    const end = Math.max(A, B),
      one = inverse ? B : A,
      part = inverse ? A : B;
    const rate = first.div(last);
    art =
      bar(34, end, green) +
      bar(85, end, purple) +
      text(12, 27, "0", green) +
      text(12, 81, "0", purple) +
      `<path d="M${x + A} 29V92 M${x + B} 29V92" stroke="${orange}" stroke-width="1.8" stroke-dasharray="4 3"/>` +
      label(20, A, given, green) +
      label(55, B, id === "2-1" ? clue(1) : target, orange) +
      label(102, one, "1", purple) +
      label(
        76,
        part,
        id === "2-1"
          ? target
          : price
            ? "x"
            : show(1)
              ? p.conversion.length && !b.converted
                ? "？"
                : inverse
                  ? exact(rate)
                  : exact(last.div(first))
              : "？",
        purple,
      );
  }
  if (err) {
    const beyond = err.position.sub(max).n > 0n;
    const length = w(beyond ? max : err.position);
    const end = beyond
      ? `<path class="overflow-arrow" d="M296 117l13 7-13 7Z" fill="#b32631"/>`
      : `<circle cx="${x + length}" cy="124" r="4" fill="#b32631"/>`;
    art +=
      `<g class="mistake"><path d="M24 124h${length}" stroke="#b32631" stroke-width="4" stroke-dasharray="5 3"/>${end}</g>` +
      text(
        160,
        145,
        err.extra || "いまの式 → " + exact(err.value) + unit(p),
        "#b32631",
      );
  }
  const desc =
    (b.stage === 1 ? "" : guides[id]) + (detail ? "　" + detail : "");
  if (
    b.stage === 2 &&
    show(1) &&
    !detail &&
    id !== "2-1" &&
    clue(1).length < 12
  )
    art += text(69, 102, clue(1), purple);

  if (done && price) art += text(230, 48, exact(ans) + "%引き", purple);
  if (done && id === "3-4") art += text(217, 48, "①の金額", purple);

  return `<div class="model ${done ? "lit" : ""}" data-kind="${p.type}"><div class="guide">${desc}</div><svg role="img" aria-label="${desc} ${art.replace(/<[^>]+>/g, " ")}" viewBox="0 0 320 ${err ? 152 : 108}">${art}</svg></div>`;
}
function shuffled<T>(v: T[], seed: number) {
  const a = [...v];
  for (let i = a.length - 1; i > 0; i--) {
    seed = (seed * 48271) % 2147483647;
    const j = seed % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const steps = [
  "",
  "ことばを 3つに わけよう",
  "線分図を うめよう",
  "式を たてよう",
  "こたえと 単位を えらぼう",
  "ぴったり！",
];
export function wordView(b: Bridge, ruby: boolean) {
  const { p, stage: s } = b,
    items = tokens(p),
    titles = names(p),
    seed = Number(p.id.replace("-", "")) + 11;
  const read = (v: string) =>
    v.replace(
      /\{([^|]+)\|([^}]+)\}/gu,
      ruby ? "<ruby>$1<rt>$2</rt></ruby>" : "$1",
    );
  const token = (i: number) => {
    const role = p.roles[i],
      v = read(items[i]);
    if (b.placed.includes(role) || s > 2)
      return `<strong class="ink${role}">${v}</strong>`;
    return button("token", i, v, `aria-pressed="${i === b.chosen}"`);
  };
  let index = 0;
  const question = read(
    p.question.replace(/\[([^\]]+)\]/g, () => token(index++)),
  );
  const slot = (n: number) => {
    const filled = b.placed.includes(n);
    return button(
      "slot",
      n,
      (s === 2
        ? [titles[0] + "の線", titles[1] + "の札", "？の位置"][n]
        : titles[n]) +
        "<br>" +
        (filled ? plain(items[p.roles.indexOf(n)]) : "［ ？ ］"),
      `class="ink${n}" ${filled ? "disabled" : ""}`,
    );
  };
  let body = "";
  if (s <= 2) {
    const ready = b.placed.length === 3;
    const graph = drawing(b);
    body =
      s === 1
        ? graph +
          '<div class="slots">' +
          [0, 1, 2].map(slot).join("") +
          "</div>"
        : '<div class="fill-model"><div class="slots">' +
          slot(0) +
          slot(2) +
          "</div>" +
          graph +
          slot(1) +
          "</div>";
    if (ready)
      body += `<div class="conversion">タップして たしかめよう<br>${button("convert", "", p.conversion[b.converted])}</div>`;
  } else if (s === 3) {
    const cards = shuffled(
      [
        ...new Set(
          [
            p.formula,
            ...p.equivalentFormulas,
            ...p.wrong.map((e) => e.formula),
          ].flatMap((f) => f.split(" ")),
        ),
      ],
      seed,
    );
    const sizes = [
      p.formula,
      ...p.equivalentFormulas,
      ...p.wrong.map((w) => w.formula),
    ].map((v) => v.split(" ").length);
    const remaining = Math.max(0, Math.min(...sizes) - b.cards.length);
    body =
      drawing(b) +
      `<div class="rack" aria-live="polite">${b.cards.map((t) => "<span>" + t + "</span>").join("")}${'<span class="empty">　</span>'.repeat(remaining)}</div><div class="pad">${cards.map((t) => button("card", t, t)).join("")}</div><div class="pad">${button("back", "", "1つもどす") + button("clear", "", "けす") + button("test", "", "たしかめる", 'class="go"')}</div>`;
  } else if (s === 4) {
    body =
      drawing(b) +
      `<div class="rack">${b.cards.join(" ")}</div><output>${b.value || "？"} ${b.unit}</output><div class="keys">${[..."123456789.0/", "⌫"].map((v) => button("key", v, v, v === "⌫" ? 'aria-label="1けた けす"' : "")).join("")}</div><div class="pad">${shuffled(
        p.units,
        seed,
      )
        .map((u) => button("unit", u, u, `aria-pressed="${b.unit === u}"`))
        .join("")}</div>${button("finish", "", "けってい", 'class="go"')}`;
  } else {
    body =
      drawing(b) +
      `<h2>${exact(solve(p.formula))} ${p.units[0]}</h2><p>${p.check}</p><details><summary>くわしく</summary>${p.conversion.join(" → ")}<div>${b.cards.join(" ")}</div>${p.steps.map((v) => "<div>" + v + "</div>").join("")}${[
        p.formula,
        ...p.equivalentFormulas,
      ]
        .filter((f) => f !== b.cards.join(" "))
        .map((f) => "<div>別の式　" + f + "</div>")
        .join(
          "",
        )}</details><button id="map">たねの ひろば</button> <button id="go${Number(p.id[2]) - 1 + 4 * (Number(p.id[0]) - 1)}">あそぶ</button>`;
  }
  return `<article class="bridge step${s}"><div class="track">${[1, 2, 3, 4].map((n) => `<i class="${n <= s ? "active" : ""}"></i>`).join("")}</div><h2>${s < 5 ? s + " / 4　" : ""}${steps[s]}</h2><div class="prompt">${question}</div>${body}<div class="feedback" role="status">${b.message || (s <= 2 && b.placed.length < 3 ? (b.chosen < 0 ? "文の ことばを タップ" : "入れる わくを タップ") : "")}</div></article>`;
}
