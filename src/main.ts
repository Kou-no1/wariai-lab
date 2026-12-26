import { plain } from "./speech";
import { Bridge, problems, mark } from "./word";
import { wordView } from "./bridge";
import "./bridge.css";
import {
  Practice,
  practiceFor,
  practiceProgress,
  practiceView,
} from "./practice";
import "./practice.css";
let practice: Practice | undefined;
let practiced: string[] = [];
let bridge: Bridge | undefined;
let solved: string[] = [];
import { increment, quantize, initial, step, scene } from "./play";
import { resultView } from "./result";
import "./style.css";
import { q, RatioEngine as R, offset, surface } from "./RatioEngine";
import list from "./content/missions.json";
import copy from "./content/copy.json";
const root = document.querySelector("main")!;
const params = new URLSearchParams(location.search);
const teacher = params.get("mode") === "teacher";
const key = "manabitane:wariai-lab:v1";
let cleared: string[] = [],
  ruby = true,
  sound = true,
  failed = false;
try {
  const p = JSON.parse(localStorage.getItem(key) || "{}");
  if (Array.isArray(p.done))
    cleared = list.filter((x) => p.done.includes(x.id)).map((x) => x.id);
  if (Array.isArray(p.words))
    solved = problems.filter((x) => p.words.includes(x.id)).map((x) => x.id);
  practiced = practiceProgress(p.practice);
  ruby = p.ruby !== false;
  sound = p.sound !== false;
} catch {
  failed = true;
}
function save() {
  if (!teacher)
    try {
      localStorage.setItem(
        key,
        JSON.stringify({
          done: cleared,
          words: solved,
          ruby,
          sound,
          ...(practiced.length ? { practice: practiced } : {}),
        }),
      );
    } catch {
      failed = true;
    }
}
const word = (k: string) => copy[k as keyof typeof copy];
const label = (k: string) =>
  word(k).display.replace(
    /\{(.+?)\|(.+?)\}/g,
    ruby ? "<ruby>$1<rt>$2</rt></ruby>" : "$1",
  );
const btn = (id: string, k = id, extra = "", art = "") =>
  `<button id="${id}" aria-label="${word(k).tts}" ${extra}>${art}${label(k)}</button>`;
const svg = (body: string, h = 210) =>
  `<svg aria-hidden="true" viewBox="0 0 320 ${h}">${body}</svg>`;
const seed = svg(
  '<path fill="#56bd83" d="M160 88Q76 94 82 23Q154 15 160 88Q162 8 242 17Q239 83 160 88"/><path class="wave" d="M220 154Q267 154 263 90" fill="none" stroke="#315c60" stroke-width="17" stroke-linecap="round"/><ellipse cx="160" cy="140" rx="78" ry="65" fill="#ffe198" stroke="#264654" stroke-width="6"/><g fill="#fff" stroke="#264654" stroke-width="3"><circle cx="146" cy="134" r="15"/><circle cx="201" cy="134" r="15"/></g><g fill="#163e50"><circle cx="153" cy="141" r="7"/><circle cx="208" cy="141" r="7"/></g><path d="M164 165q13 14 25-3" stroke="#264654" stroke-width="8" stroke-linecap="round" fill="none"/>',
);
function cup(r: R, x: number, w: number, h: number, total = q(1)) {
  const y = surface(r, 185, h).svg();
  return `<g transform="translate(${x} 0)"><rect y="${surface(total, 185, h).svg()}" width="${w}" height="${offset(total, h).svg()}" fill="#a5e6fa"/><rect class="liquid" y="${y}" width="${w}" height="${offset(r, h).svg()}" fill="#ff9166"/><path d="M0 ${178 - h}V185H${w}V${178 - h}" stroke="#25495b" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M0 ${y}h${w}" stroke="#b84928" stroke-width="3"/></g>`;
}
function tape(n: number, y: number, max: number, color: string) {
  const w = offset(q(n, max), 288).svg();
  return (
    `<rect x="16" y="${y}" width="288" height="44" rx="9" fill="#e7edf0"/><rect class="bar" x="16" y="${y}" width="${w}" height="44" rx="6" fill="${color}"/>` +
    Array.from(
      { length: max + 1 },
      (_, i) =>
        `<path d="M${16 + offset(q(i, max), 288).svg()} ${y + 45}v12" stroke="#365768" stroke-width="2"/>`,
    ).join("")
  );
}
let prediction = "";
let i = list.findIndex((x) => x.id === params.get("m")),
  tick = 0;
type State =
  | "IDLE"
  | "PREDICT"
  | "DRAGGING"
  | "JUDGE"
  | "CLOSE"
  | "PERFECT"
  | "NAMING"
  | "REAL"
  | "NEXT";
let state: State = "IDLE",
  adult = false,
  confirming = false;
let round = 0,
  misses = 0,
  bubbles = 0;
let ctx: AudioContext | undefined;
function warmAudio() {
  if (!sound || !window.AudioContext) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
    return ctx;
  } catch {}
}
function beep(win = false) {
  const audio = warmAudio();
  if (!audio) return;
  try {
    const o = audio.createOscillator(),
      g = audio.createGain();
    o.frequency.value = win ? 880 : 410;
    g.gain.value = 0.045;
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.09);
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + 0.1);
  } catch {}
}
const controls = () =>
  btn("mute", "mute", `aria-pressed="${sound}"`) +
  (window.speechSynthesis ? btn("read") : "");
function top() {
  return `<div class="mascot">${seed}</div><h1>${label("brand")}</h1><p>${label("catch")}</p><section>${btn("pour", "pour", "", svg(cup(q(3, 5), 99, 122, 162)))}${btn("stretch", "stretch", cleared.length ? "" : 'class="glow"', svg(tape(4, 34, 10, "#45bba9") + tape(8, 130, 10, "#ffad52")))}</section><nav class="home-nav" aria-label="たねの ひろば">${btn("map")}</nav><footer>${btn("adult", "adult", 'aria-description="' + word("gate").tts + '"')}</footer>`;
}
import {
  actual,
  evaluate,
  divisions,
  correctTicks,
  goals,
  mixed,
  rat,
  type Round,
  type Kid,
  type Predict,
} from "./round";
import { cards } from "./cards";
import { notice } from "./notice";
const m = () => list[i],
  data = (): Round => m().rounds[round],
  setup = () => data().setup;
const pour = () => m().play === "pour",
  discrete = () => setup().pourUnit === "cup";
const base = () => setup().baseTape ?? 1000;
const max = () => (setup().mode === "cut" ? base() : m().max);
const ask = () =>
  data().predict ??
  (round === 0 &&
  typeof (m() as { predict?: boolean | Predict }).predict === "object"
    ? (m() as unknown as { predict: Predict }).predict
    : undefined);
const kid = (k: Kid) =>
  k.display.replace(
    /\{(.+?)\|(.+?)\}/g,
    ruby ? "<ruby>$1<rt>$2</rt></ruby>" : "$1",
  );
let checkpoint = 0,
  amounts: number[] = [],
  assisted = teacher,
  story = false;
const score = () =>
  evaluate(data(), discrete() ? amounts : [tick], checkpoint, m().tolerance);
function resetRound() {
  misses = 0;
  prediction = "";
  checkpoint = 0;
  story = false;
  tick = quantize(data(), setup().tapeStart ?? 0);
  amounts = initial(data());
  state = ask() ? "PREDICT" : "IDLE";
}
function start(j: number, asWord = false, asPractice = false) {
  const gardenReturn = j === -2 && i >= 0 ? i : -1;
  bridge = asWord && j >= 0 ? new Bridge(problems[j]) : undefined;
  practice =
    asPractice && j >= 0 ? new Practice(list[j].id, practiced) : undefined;
  i = j;
  round = bubbles = 0;
  adult = confirming = false;
  state = "IDLE";
  if (i >= 0) resetRound();
  render();
  if (gardenReturn >= 0) {
    const row = root.querySelector<HTMLElement>("#mission-" + gardenReturn);
    row?.scrollIntoView({ block: "center", behavior: "instant" });
    row?.querySelector("button")?.focus({ preventScroll: true });
  }
}
function back() {
  if (adult || i < 0) start(-1);
  else start(-2);
}
const hand = (x: number, y: number, size: number) =>
  `<g aria-hidden="true" transform="translate(${x} ${y - 10}) scale(${size / 32})"><path d="M-6 14 -15 3Q-18-3-12-3L-7 1V-15Q-7-21-1-18L0-6Q4-9 6-5Q10-7 12-3Q17-4 16 3L13 14Z" fill="#ffda78" stroke="#193e4a" stroke-width="2" stroke-linejoin="round"/><path d="M0-5v5m6-4v5m6-3v5" stroke="#824932" stroke-width="1.5"/></g>`;
const txt = (x: number, y: number, s: string | number, size = 15) =>
  `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" fill="#163e50">${s}</text>`;
const line = (x: number, y: number, X: number, Y: number) =>
  `<path d="M${x} ${y}L${X} ${Y}" stroke="#533784" stroke-width="2.5" stroke-dasharray="5 3"/>`;
const rect = (x: number, y: number, w: number, h: number, color: string) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${color}"/>`;
const orange = "#ffad52",
  green = "#45bba9",
  blue = "#99d9fa";
const num = (v: R) => {
  const n = (v.n * 10000n) / v.d;
  return (
    String(n / 10000n) +
    (n % 10000n
      ? "." +
        String(n % 10000n)
          .padStart(4, "0")
          .replace(/0+$/, "")
      : "")
  );
};
function capacity(j: number) {
  const c = setup().cups!.filter((c) => c.role === "mine")[j];
  return c.capacity!;
}
function spanForInput() {
  const s = setup();
  return s.compareTape
    ? Math.max(max(), Math.ceil((max() * s.compareTape) / base()))
    : max();
}
const measured = () => pour() && !discrete() && !mixed(data());
function filled() {
  return amounts[0] + amounts[1] === 1000;
}
function controlsForCup() {
  const r = data(),
    continuous = measured();
  const buttons = amounts
    .map((n, j) => {
      const c = setup().cups!.filter((c) => c.role === "mine")[
        continuous ? 0 : Math.floor(j / 2)
      ];
      const name = j % 2 ? "みず" : "ジュース",
        tag = c.tag ?? "";
      const value = continuous
        ? num(q(n, 1000).mul(q(c.capacity!))) + "mL"
        : n + "杯";
      const button = (dir: number) =>
        `<button data-${dir > 0 ? "cup" : "less"}="${j}" aria-label="${tag ? tag + "の" : ""}${name}を ${continuous ? "ひとめもり" : "いっぱい"} ${dir > 0 ? "ふやす" : "へらす"}、いま${value}" ${step(r, amounts, j, dir)[j] === n ? "disabled" : ""}>${dir > 0 ? "+" : "−"}1</button>`;
      return `<div class="dose">${button(-1)}<span>${tag}${name}<br>${value}</span>${button(1)}</div>`;
    })
    .join("");
  return `<div class="cups">${buttons}</div>${continuous ? "<small>1めもり " + capacity(0) / 20 + "mL・水も入れて満杯に</small>" : ""}<div class="actions"><button id="clear" aria-label="やりなおす">やりなおす</button>${btn("check", "check", continuous && !filled() ? "disabled" : "")}</div>`;
}
function figure() {
  const s = setup(),
    r = data(),
    g = goals(r),
    v = actual(r, tick),
    bad = state === "CLOSE",
    idle = state === "IDLE",
    a = score(),
    arrow = a.low ? "▲" : "▼";
  let art = "";
  const count = divisions(m().id, r);
  const marks = (
    x: number,
    y: number,
    w: number | R,
    h: number,
    vertical = false,
    parts = count,
  ) =>
    '<g class="marks" data-parts="' +
    parts +
    '">' +
    Array.from({ length: parts - 1 }, (_, k) => {
      const pos = q(k + 1, parts)
        .mul(vertical ? q(h) : typeof w === "number" ? q(w) : w)
        .svg();
      return vertical
        ? rect(x, y + pos, 8, 1.2, "#29536a")
        : rect(x + pos - 0.6, y, 1.2, h, "#29536a");
    }).join("") +
    "</g>";
  if (discrete()) {
    const samples = s.cups!.filter((c) => c.role === "sample");
    samples.forEach((c, j) => {
      const x = samples.length === 1 ? 160 : 80 + j * 160,
        cap = capacity(j),
        u = amounts[j * 2],
        w = amounts[j * 2 + 1];
      const height = (n: number) => offset(q(n, cap), 114).svg();
      art +=
        txt(x, 22, (c.tag ?? "") + " " + c.juice + " : " + c.water) +
        rect(x - 38, 42, 76, 114, "#e1ebef") +
        rect(x - 38, 156 - height(u + w), 76, height(w), blue) +
        rect(x - 38, 156 - height(u), 76, height(u), orange) +
        marks(x - 38, 42, 76, 114, true) +
        txt(x, 181, u + " : " + w, 18);
      if (bad && Math.floor(a.wrong / 2) === j) {
        const y = 156 - height(g[j * 2] + (a.wrong % 2 ? g[j * 2 + 1] : 0));
        art += line(x - 43, y, x + 43, y) + txt(x + 56, y + 4, arrow);
      }
    });
    return svg(art, 190);
  }
  if (pour()) {
    const h = m().id === "1-4" ? 120 : 160;
    const f = q(tick, 1000);
    const mine = (x: number, w: number) =>
      cup(f, x, w, h, q(amounts[0] + amounts[1], 1000));
    if (m().stage === 1)
      art =
        m().id === "1-4"
          ? cup(q(1, 2), 10, 120, 150) +
            [150, 205, 260].map((x) => mine(x, 50)).join("")
          : cup(q(1, 2), 30, 80, 120) + mine(170, 120);
    else if (mixed(r)) {
      const n = f.mul(q(300));
      // The mixture stays at 300 mL. The adjacent gauge measures concentration.
      const level = (c: R) => surface(c.div(q(2, 5)), 170, 90).svg();
      const y = level(v),
        target = level(rat(g[0]));
      const shade = offset(f, 55).svg();

      art =
        txt(67, 22, "10%") +
        txt(250, 22, "30%") +
        cup(f, 30, 74, 120)
          .replace("#a5e6fa", "#eff4f7")
          .replace("#ff9166", "#ffce99") +
        cup(q(1).sub(f), 213, 74, 120).replace("#a5e6fa", "#eff4f7") +
        txt(67, 53, num(n) + "mL") +
        txt(250, 53, num(q(300).sub(n)) + "mL") +
        txt(158, 22, "◎ " + num(rat(g[0]).mul(q(100))) + "%", 16) +
        txt(158, 53, "いま " + num(v.mul(q(100))) + "%", 16) +
        rect(119, 80, 48, 90, "rgb(255," + (126 + shade) + ",94)") +
        '<path d="M119 74v96h48V74" stroke="#24455a" fill="none" stroke-width="3"/>' +
        rect(177, 80, 15, 90, "#e4ecef") +
        rect(177, y, 15, 170 - y, green) +
        line(115, target, 199, target) +
        `<path d="M203 ${target - 5}l-9 5 9 5Z" fill="#533784"/>` +
        txt(157, 201, "300 mL", 14);
    } else {
      art = mine(107, 106);
      for (let j = 0; j <= 10; j++) {
        let y = 185 - 16 * j;
        art +=
          (j % 5 === 0 ? txt(70, y + 5, num(q(j, 10)), 17) : "") +
          txt(
            255,
            y + 4,
            s.scales.includes("tenths") ? j + "わり" : j * 10 + "%",
            j % 5 === 0 ? 16 : 14,
          ) +
          line(98, y, 110, y) +
          line(210, y, 222, y);
      }
    }
    if (mixed(r))
      art += marks(30, 65, 0, 120, true) + marks(213, 65, 0, 120, true);
    else if (m().stage === 1)
      art +=
        m().id === "1-4"
          ? marks(10, 35, 0, 150, true) +
            [150, 205, 260].map((x) => marks(x, 65, 0, h, true)).join("")
          : marks(30, 65, 0, 120, true) + marks(170, 25, 0, h, true);
    else art += marks(107, 25, 0, h, true);
    if (bad) {
      const y = surface(
        mixed(r) ? q(3, 10).sub(rat(g[0])).mul(q(5)) : rat(g[0]),
        185,
        mixed(r) ? 120 : h,
      ).svg();
      const x = mixed(r) ? 26 : m().stage === 1 ? 150 : 103;
      art +=
        line(x, y, x + (mixed(r) ? 84 : m().stage === 1 ? 155 : 115), y) +
        txt(x - 14, y + 5, mixed(r) ? (a.low ? "▼" : "▲") : arrow);
    }
    if (idle)
      art += hand(
        mixed(r) ? 68 : pour() && m().stage === 1 ? 220 : 160,
        124,
        32,
      );
    return svg(art);
  }
  if (s.knob) {
    const price = q(base()),
      factor = q(1).sub(q(tick).mul(rat(s.knob.step)));
    [q(1), factor, v].forEach((z, j) => {
      art +=
        rect(16, 10 + 44 * j, offset(z, 193).svg(), 31, j ? orange : green) +
        (j ? txt(32, 32 + 44 * j, j === 1 ? "①" : "②", 21) : "") +
        txt(263, 31 + 44 * j, num(price.mul(z)) + "円", 14);
    });
    art +=
      marks(16, 10, 193, 31) +
      rect(16, 166, 288, 9, "#cedee4") +
      `<circle cx="${16 + offset(q(tick, max()), 288).svg()}" cy="170" r="14" fill="#10645a"/>` +
      txt(160, 206, num(q(tick).mul(rat(s.knob.step)).mul(q(100))) + "%");
    if (idle) art += hand(37, 204, 24);
    if (bad) {
      const x = 16 + offset(rat(g[0]), 193).svg();
      art += line(x, 88, x, 135) + txt(160, 156, a.low ? "◀" : "▶");
    }
    return svg(art);
  }
  const unit = s.scales.includes("yen")
    ? "円"
    : s.scales.includes("gram")
      ? "g"
      : "";
  const scaled = (n: number) => num(q(n).mul(q(s.tickValue ?? 1))) + unit;
  const b = checkpoint ? g[checkpoint - 1] : base();
  const span = s.compareTape
    ? Math.max(max(), Math.ceil((max() * s.compareTape) / b))
    : max();
  const width = (n: number) => offset(q(n, span), 288).svg();
  const x = 16 + width(tick),
    gx = 16 + width(g[checkpoint]);
  if (m().stage === 1) {
    art =
      tape(b, 32, max(), green) +
      marks(16, 32, width(b), 44) +
      `<g class="${idle && i === 0 && !round && !cleared.length ? "pulse" : ""}">` +
      tape(tick, 127, max(), orange) +
      Array.from({ length: Math.max(0, tick - 1) }, (_, j) =>
        rect(15.4 + width(j + 1), 127, 1.2, 44, "#29536a"),
      ).join("") +
      "</g>" +
      txt(160, 22, i === 0 ? "×2" : round === 1 ? "0.5ばい" : "½", 21);
    const piece = i === 0 ? b : b / 2;
    for (let j = 0; j < (i === 0 ? 2 : round === 1 ? 0 : 1); j++)
      art += `<rect x="${19 + j * width(piece)}" y="119" width="${width(piece) - 6}" height="50" rx="7" fill="#24887b" fill-opacity=".13" stroke="#317c79" stroke-dasharray="5 4"/>`;
  } else if (s.compareTape) {
    const cell = offset(q(tick, span * b), 288);
    const lower = cell.mul(q(s.compareTape));
    const shots = m().id === "2-1";
    const dots = shots
      ? Array.from(
          { length: b },
          (_, j) =>
            `<circle class="shot" cx="${160 + (j - (b - 1) / 2) * 26}" cy="17" r="9" stroke="#ae5313" stroke-width="2" fill="${j < s.compareTape! ? orange : "white"}"/>`,
        ).join("")
      : "";
    const tomatoes = (n: number, top: number) =>
      shots
        ? ""
        : Array.from(
            { length: n },
            (_, j) =>
              `<g class="tomato" transform="translate(${143 + 17 * j} ${top})"><ellipse rx="7.5" ry="7" fill="#e54832"/><path d="M0 0L-6-6H-1L1-10L2-6H6Z" fill="#286c3a"/></g>`,
          ).join("");
    art =
      dots +
      txt(
        72,
        53,
        (shots ? "うった " : "きょねん ") + b + (shots ? "かい" : "こ"),
        16,
      ) +
      tomatoes(b, 16) +
      txt(
        72,
        151,
        (shots ? "はいった " : "ことし ") +
          s.compareTape +
          (shots ? "かい" : "こ"),
        16,
      ) +
      tomatoes(s.compareTape, 145) +
      `<rect class="goal-shadow" x="16" y="64" width="${gx - 16}" height="23" rx="6" fill="#e1f6ef" stroke="#23775f" stroke-width="2" stroke-dasharray="5 4"/>` +
      rect(16, 64, width(tick), 23, green) +
      marks(16, 64, cell.mul(q(b)), 23) +
      rect(16, 162, lower.svg(), 23, orange) +
      marks(16, 162, lower, 23, false, s.compareTape) +
      line(gx, 57, gx, 128) +
      txt(gx, 48, "1", 19) +
      `<g transform="translate(${x} 103)"><circle r="14" fill="white" stroke="#136754" stroke-width="4"/><path d="M-3 -6l6 6-6 6" stroke="#136754" stroke-width="3" stroke-linecap="round"/><circle class="grip" r="26" fill="transparent"/></g>`;
    if (bad) art += txt(160, 121, a.low ? "▶" : "◀", 19);
    else if (tick !== g[checkpoint])
      art += `<g class="pull-guide" style="--travel:${gx - x}px"><path class="still-arrow" transform="translate(${x} 114) scale(${gx > x ? 1 : -1} 1)" d="M12 0H28M22 -6L28 0L22 6" fill="none" stroke="#533784" stroke-width="3"/><g class="pull-hand">${hand(x + 2, 131, 24)}</g></g>`;
    return svg(art);
  } else if (s.mode === "cut") {
    art =
      rect(16, 88, 288, 48, green) +
      rect(16, 88, width(tick), 48, orange) +
      marks(16, 88, 288, 48) +
      txt(160, 35, tick + " : " + (b - tick), 23) +
      line(x, 66, x, 158) +
      txt(x, 79, "✂", 28);
  } else if (s.unknownBase) {
    return guide(tick, b, span, false);
  } else {
    art =
      rect(16, 36, width(b), 33, green) +
      rect(16, 124, width(tick), 33, orange) +
      marks(16, 36, offset(q(b, span), 288), 33) +
      txt(160, 25, scaled(b)) +
      txt(160, 105, scaled(tick), 19);
  }
  if (bad) art += line(gx, 75, gx, 178) + txt(160, 198, a.low ? "▶" : "◀", 20);
  else if (idle)
    art += hand(Math.min(298, Math.max(x, 25)), s.unknownBase ? 157 : 181, 28);
  return svg(art);
}
function guide(t: number, b: number, span: number, hit: boolean) {
  const rate = q(b, goals(data())[0]),
    unit = setup().tickValue ? "円" : "ページ",
    factor = q(setup().tickValue ?? 1);
  const width = (v: R) => offset(v.div(q(span)), 288).svg();
  const x = 16 + width(q(t)),
    a = 16 + width(q(b)),
    now = q(t).mul(rate),
    p = 16 + width(now);
  const aligned = now.sub(q(b)).n === 0n;
  const parts = divisions(m().id, data());
  const ticks = Array.from({ length: parts + 1 }, (_, j) =>
    rect(15.4 + width(q(t * j, parts)), 118, 1.2, 32, "#8b5024"),
  ).join("");
  return svg(
    rect(16, 37, a - 16, 32, green) +
      rect(16, 118, x - 16, 32, orange) +
      ticks +
      txt(a, 26, num(q(b).mul(factor)) + unit, 17) +
      (aligned
        ? `<path class="reference joined" d="M${a} 32V158" stroke="#60369b" stroke-width="3" stroke-dasharray="5 3"/>`
        : line(a, 32, a, 77) +
          line(p, 113, p, 158) +
          txt((p + a) / 2, 89, p < a ? "▶" : "◀")) +
      txt(Math.max(24, p), 175, num(rate), 17) +
      txt(
        Math.min(261, Math.max(50, x)),
        201,
        hit ? "1・" + num(q(t).mul(factor)) + unit : "1（ぜんぶ）",
        17,
      ) +
      (hit
        ? ""
        : txt(
            p > 160 ? 78 : 242,
            108,
            "いま " + num(now.mul(factor)) + unit,
            15,
          ) + hand(Math.min(302, Math.max(22, x)), 143, 23)),
  );
}
function real() {
  const drawings = [
    [1, 2]
      .map(
        (k, j) =>
          `<g transform="translate(${160 - 64 * k},${25 + j * 76}) scale(${k})"><path d="M0 0Q64 72 128 0" stroke="#25856b" stroke-width="4" fill="none"/><path d="M0 0l-6 -10M128 0l6 -10" stroke="#dd7226" stroke-linecap="round" stroke-width="7"/></g>`,
      )
      .join("") +
      txt(160, 24, "1") +
      txt(160, 116, "2ばい"),
    '<circle cx="160" cy="100" r="76" fill="#ffd276" stroke="#db9047" stroke-width="7"/>' +
      [120, 200]
        .map((x) =>
          [72, 129]
            .map((y) => `<circle cx="${x}" cy="${y}" r="14" fill="tomato"/>`)
            .join(""),
        )
        .join("") +
      line(160, 18, 160, 182),
    cup(q(1, 2), 45, 74, 95) + cup(q(1, 2), 165, 104, 155),
    [55, 160, 265]
      .map(
        (x) =>
          `<path d="M${x - 45} 90a45 45 0 0 0 90 0" fill="#af5740"/><ellipse cx="${x}" cy="90" rx="45" ry="12" fill="#edbe7b"/>`,
      )
      .join(""),
  ];
  return svg(
    drawings[i] ??
      '<g text-anchor="middle" font-size="29" stroke-width="3" fill="#244555">' +
        cards[i - 4] +
        "</g>",
  );
}
function game() {
  const r = data(),
    s = setup(),
    miss = state === "CLOSE",
    hit = state === "PERFECT",
    play = state === "IDLE" || state === "DRAGGING",
    a = score();
  const title = miss
    ? label(a.near ? "close" : "far")
    : hit
      ? label("perfect")
      : state === "NAMING"
        ? label("found")
        : state === "REAL"
          ? label("real")
          : state === "PREDICT"
            ? kid(r.instruction)
            : scene(m().id, r, checkpoint)[1];
  const choices = ask();
  const answer =
    hit && choices
      ? '<p class="answer">' +
        (Number(prediction) === choices.correct ? "✓ " : "→ ") +
        kid(choices.options[choices.correct]) +
        "</p>"
      : "";
  const bubble = story
    ? r.bubble?.map((k) => '<span class="line">' + kid(k) + "</span>").join("")
    : "";
  const tag =
    m().id === "1-2" && round === 1
      ? ""
      : discrete() && s.cups?.some((c) => c.role === "mine" && c.juice)
        ? "×2"
        : s.label
          ? kid(s.label)
          : m().stage === 1
            ? pour()
              ? label("sample") + "　" + label("mine")
              : label("sample") + " ↓ " + label("mine")
            : "";
  const help =
    assisted && !discrete() && play
      ? `<div class="slider">${btn("minus")}<input aria-label="${word(m().kind).tts}" type="range" step="${increment(r)}" max="${max()}" value="${tick}">${btn("plus")}</div>`
      : "";
  const action = play
    ? discrete() || measured()
      ? '<div id="doses">' + controlsForCup() + "</div>" + help
      : help + btn("check")
    : miss
      ? `<aside>${seed}<strong>${discrete() ? (a.wrong % 2 ? "💧" : "🍊") : label(a.low ? (pour() ? "pale" : "shorter") : pour() ? "dark" : "longer")}${bubble || ""}</strong></aside>${misses >= 3 ? "<p>" + kid(m().hints[1].text!) + "</p>" : ""}${btn("retry")}`
      : hit
        ? answer + (bubble || "") + btn("next", round === 2 ? "found" : "next")
        : choices?.options
            .map(
              (o, j) =>
                `<button id="pick${j}" aria-label="${o.tts}"><i style="background:${["#cf6132", "#faac55", "#ffe1a4"][j]}"></i>${kid(o)}</button>`,
            )
            .join("");
  const badge = scene(m().id, r, checkpoint)[0];
  const icon = pour()
    ? "M5 4H19L17 21H7Z M6 11H18"
    : s.scales.includes("yen")
      ? "M3 3H13L22 12L12 22L3 13Z M8 8h1"
      : m().id === "3-3"
        ? "M2 4L12 6L22 4V19L12 21L2 19Z M12 6V21"
        : "M2 6H22V18H2Z M7 6V12M12 6V10M17 6V12";
  const header = `<header>${btn("home")}<b>${m().id}　${s.mode === "cut" || (m().id === "3-1" && !play) || m().id === "3-2" || m().id === "2-3" || (m().id === "1-2" && round === 1) ? "" : label(m().titleKey)}</b>${controls()}</header>`;
  if (hit || state === "NAMING") {
    const naming = state === "NAMING";

    return (
      header +
      `<article class="${state}"><h2 role="status">${title}</h2>${resultView(m(), r, naming, s.unknownBase ? guide(goals(r)[0], base(), max(), true) : "")}${naming ? '<p class="naming">' + kid(m().naming.text).replace("「〜ばい」と", '<span style="white-space:nowrap">「〜ばい」と</span>') + "</p>" + btn("next", "real") : action}</article>`
    );
  }
  return (
    header +
    `<article class="${state}"><h2 role="status">${title}</h2>${state === "REAL" ? `<div class="mini">${real()}</div><p>${label(m().real)}</p><button class="challenge" id="word-${i}">もんだいに ちょうせん</button>${btn("next")}${btn("map")}` : `<div class="legend">${play ? `<span class="badge"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icon}" fill="#ffcf74" stroke="#20485a" stroke-width="2"/></svg>${badge}</span>` : tag}${goals(r).length > 1 && !discrete() ? "　" + (checkpoint + 1) + "/2" : ""}</div><div id="figure" ${play && !discrete() ? 'role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="' + max() + '"' : 'role="img"'} aria-label="${m().title.tts}">${figure()}</div>${action}`}</article>`
  );
}
function garden() {
  const pots = Array.from({ length: 5 }, (_, j) => {
    const leaves = list
      .slice(4 * j, 4 * j + 4)
      .map(
        (x, n) =>
          '<ellipse cx="' +
          (n % 2 ? 202 : 118) +
          '" cy="' +
          (n < 2 ? 101 : 52) +
          '" rx="48" ry="23" fill="' +
          (cleared.includes(x.id) ? "#35a172" : "#dae7de") +
          '"/>',
      )
      .join("");
    return (
      "<div>" +
      svg(
        '<path d="M160 155V41" stroke="#418b6b" stroke-width="9"/>' +
          leaves +
          '<path d="M81 135h158l-19 70H100z" fill="#ffca84"/>' +
          txt(160, 187, j + 1, 42),
      ) +
      "</div>"
    );
  }).join("");
  return (
    btn("home") +
    "<h2>" +
    label("map") +
    '</h2><div class="pots">' +
    pots +
    '</div><div class="directory">' +
    list
      .map(
        (x, j) =>
          `<div class="pair" id="mission-${j}"><button id="go${j}">${x.id} ${label(x.titleKey)}<br>あそぶ ${cleared.includes(x.id) ? "✓" : ""}</button><button class="challenge" aria-label="${x.id} もんだい ${solved.includes(x.id) ? "クリア" : ""}" id="word-${j}">もんだい ${solved.includes(x.id) ? "✓" : ""}</button><button class="practice-entry" id="practice-${j}" aria-label="${x.id} れんしゅう ${practiceFor(x.id).filter((p) => practiced.includes(p.id)).length}/10">れんしゅう ${practiceFor(x.id).filter((p) => practiced.includes(p.id)).length}/10</button></div>`,
      )
      .join("") +
    "</div>"
  );
}
function guidance() {
  return (
    "<details><summary>学習指導要領との対応</summary><p>" +
    notice +
    "</p>" +
    list
      .map(
        (x, j) =>
          "<p>" +
          x.id +
          "　" +
          label(x.titleKey) +
          "　" +
          (x.adult?.courseRef ?? (j < 2 ? "小4 C(2)" : "小5 C(3)")) +
          "</p>",
      )
      .join("") +
    "</details><details><summary>小5・45分の授業例</summary><p>0〜5分　2-1で10回中6回と8回中5回の記録を見せ、どちらが上手か予想します。</p><p>5〜15分　各自でテープを1まで伸ばします。</p><p>15〜22分　Bが上回った理由を隣同士で話します。</p><p>22〜30分　別の記録を紙に描いて比べます。</p><p>30〜37分　命名カードを読み、気づきを一行書きます。</p><p>37〜45分　学級の記録に置き換えて考えます。</p></details><details><summary>家庭での声かけ</summary><p>「どっちが濃いと思う？」「さっきと何が違った？」「家のジュースでも同じかな？」と聞いてみてください。速さを競わず、基準をそろえた手の動きをほめましょう。</p></details>"
  );
}
let guideTimer = 0;
function pauseGuide() {
  const el = root.querySelector("#figure");
  if (!el) return;
  el.classList.add("guiding-paused");
  clearTimeout(guideTimer);
  guideTimer = window.setTimeout(
    () => el.classList.remove("guiding-paused"),
    5000,
  );
}
function render() {
  clearTimeout(guideTimer);
  stop();
  root.innerHTML =
    (teacher ? label("teacher") : "") +
    (failed ? label("off") : "") +
    (adult
      ? btn("home") +
        btn("ruby", "ruby", `aria-pressed="${ruby}"`) +
        (teacher ? "" : btn(confirming ? "confirm" : "reset")) +
        guidance() +
        '<div class="directory">' +
        list
          .map((x, j) =>
            btn("go" + j, x.titleKey, "", "<small>" + x.id + " </small>"),
          )
          .join("") +
        "</div>"
      : i === -2
        ? garden()
        : i < 0
          ? top()
          : practice
            ? `<header>${btn("home")}<b>${m().id}　れんしゅう</b>${controls()}</header>` +
              practiceView(practice, ruby)
            : bridge
              ? `<header>${btn("home")}<b>${m().id}　もんだい</b>${controls()}</header>` +
                wordView(bridge, ruby)
              : game());
  root
    .querySelectorAll<HTMLButtonElement>("button:not([aria-label])")
    .forEach((el) => el.setAttribute("aria-label", plain(el) || ""));
  root.dataset.state = state;
  describe();
  if (!adult && i >= 0 && !bridge && !practice) {
    const r = data();
    const say = (selector: string, k?: Kid) => {
      if (k) root.querySelector(selector)?.setAttribute("aria-label", k.tts);
    };
    if (
      state === "PREDICT" ||
      (r.setup.compareTape && (state === "IDLE" || state === "DRAGGING"))
    )
      say("h2", r.instruction);
    if (state === "NAMING") say(".naming", m().naming.text);
    r.bubble?.forEach((k, j) => say(".line:nth-of-type(" + (j + 1) + ")", k));
  }
  root.tabIndex = -1;
  root.focus({ preventScroll: true });
  if (!adult && !bridge && state !== "DRAGGING") window.scrollTo(0, 0);
}
function describe() {
  const el = root.querySelector("[role=slider]");
  if (!el) return;
  el.setAttribute("aria-valuenow", String(tick));
  const s = setup(),
    val = actual(data(), tick);
  let spoken = pour() ? num(val.mul(q(100))) + "%" : String(tick);
  if (s.knob)
    spoken =
      num(q(tick).mul(rat(s.knob.step)).mul(q(100))) +
      "% 、" +
      num(q(base()).mul(val)) +
      "えん";
  else if (s.tickValue)
    spoken =
      num(q(tick).mul(q(s.tickValue))) +
      (s.scales.includes("yen") ? "えん" : "ぐらむ");
  else if (s.compareTape)
    spoken =
      (m().id === "2-1"
        ? "うった " + base() + "かい、はいった " + s.compareTape + "かい"
        : "きょねん " + base() + "こ、ことし " + s.compareTape + "こ") +
      "、みどりは " +
      (tick === goals(data())[0]
        ? "いちの せん"
        : tick < goals(data())[0]
          ? "せんの ひだり"
          : "せんの みぎ");
  else if (s.mode === "cut") spoken = tick + "たい" + (base() - tick);
  else if (mixed(data()))
    spoken = num(q(tick, 1000).mul(q(300))) + "みりりっとる、" + spoken;
  if (measured() && m().stage === 1)
    spoken = num(q(tick, 1000).mul(q(capacity(0)))) + "みりりっとる";
  if (s.unknownBase)
    spoken =
      "いま " +
      num(q(tick * base(), goals(data())[0]).mul(q(s.tickValue ?? 1))) +
      (s.tickValue ? "えん" : "ページ");
  el.setAttribute("aria-valuetext", spoken);
}
function update(n: number) {
  if (setup().compareTape) pauseGuide();
  state = "DRAGGING";
  tick = Math.min(max(), Math.max(0, quantize(data(), n)));
  root.dataset.state = state;
  const input = root.querySelector("input");
  if (measured()) {
    amounts = [tick, 1000 - tick];
    root.querySelector("#doses")!.innerHTML = controlsForCup();
  }
  if (input) input.value = String(tick);
  root.querySelector("#figure")!.innerHTML = figure();
  describe();
  beep();
}
root.oninput = (e) => update(+(e.target as HTMLInputElement).value);
function ghost() {
  const r = data(),
    goal = goals(r)[checkpoint];
  let x = 16 + offset(rat(goal).div(q(max())), 288).svg(),
    y = 140,
    X = 16 + offset(q(tick, max()), 288).svg(),
    Y = 140;
  if (discrete()) {
    x = amounts.length === 2 ? 160 : score().wrong >= 2 ? 240 : 80;
    y = 75;
    X = x;
    Y = 170;
  } else if (pour()) {
    x = X = mixed(r) ? 69 : 160;
    const level = (n: R) =>
      surface(n, 185, mixed(r) || m().id === "1-4" ? 120 : 160).svg();
    y = level(mixed(r) ? q(3, 10).sub(rat(goal)).mul(q(5)) : rat(goal));
    Y = level(q(tick, 1000));
  } else if (setup().knob) {
    const ideal = Array.from({ length: max() + 1 }, (_, v) => v).find((v) =>
      R.judge(actual(r, v), rat(goal)),
    )!;
    x = 16 + offset(q(ideal, max()), 288).svg();
    y = Y = 165;
  } else {
    x = 16 + offset(q(goal, spanForInput()), 288).svg();
    if (r.setup.compareTape) {
      X = 16 + offset(q(tick, spanForInput()), 288).svg();
      y = Y = 122;
    }
  }
  return (
    '<g class="ghost" style="--dx:' +
    (X - x) +
    "px;--dy:" +
    (Y - y) +
    'px">' +
    hand(x, y, 28) +
    "</g>"
  );
}
function judge() {
  if (measured() && !filled()) return;
  state = "JUDGE";
  const a = score(),
    ok = a.wrong < 0;
  if (ok) {
    const exact = correctTicks(data(), checkpoint, max());
    if (discrete()) amounts = exact;
    else {
      tick = exact[0];
      if (measured()) amounts = [tick, 1000 - tick];
    }
  }
  if (ok && a.more) {
    checkpoint++;
    state = "IDLE";
    beep(true);
    render();
    return;
  }
  state = ok ? "PERFECT" : "CLOSE";
  story = a.bubble && bubbles < 3;
  if (story) bubbles++;
  if (!ok) misses++;
  if (ok && round === 2 && !teacher && !cleared.includes(m().id)) {
    cleared.push(m().id);
    save();
  }
  beep(ok);
  render();
  if (!ok && misses >= 4)
    root.querySelector("#figure svg")?.insertAdjacentHTML("beforeend", ghost());
  if (ok && !pour() && !matchMedia("(prefers-reduced-motion: reduce)").matches)
    root
      .querySelector(".solution svg")
      ?.animate([{ transform: "scale(.98)" }, { transform: "scale(1)" }], 150);
}
let active = -1,
  stream = 0,
  timer = 0,
  ox = 0,
  oy = 0,
  held = false;
function stop() {
  clearTimeout(timer);
  clearInterval(stream);
  stream = 0;
  active = -1;
}
function drag(e: PointerEvent) {
  const b = root.querySelector("#figure")!.getBoundingClientRect();
  const x = ((e.clientX - b.left) * 320) / b.width,
    y = ((e.clientY - b.top) * 320) / b.width;
  const pos = pour()
    ? (185 - y) / (mixed(data()) || m().id === "1-4" ? 120 : 160)
    : (x - 16) / 288;
  update(
    Math.round((mixed(data()) && x > 200 ? 1 - pos : pos) * spanForInput()),
  );
}
root.onpointerdown = (e) => {
  if ((e.target as Element).closest("#adult")) {
    hold();
    return;
  }
  if (!(e.target as Element).closest("[role=slider]")) return;
  active = e.pointerId;
  ox = e.clientX;
  oy = e.clientY;
  held = false;
  if (e.isTrusted) root.setPointerCapture(active);
  if (setup().compareTape && (e.target as Element).closest(".grip"))
    pauseGuide();
  else if (!pour()) drag(e);
  else {
    beep();
    root.querySelector("#figure")!.classList.add("press");
    const box = root.querySelector("#figure")!.getBoundingClientRect();
    const inc =
      mixed(data()) && ((ox - box.left) * 320) / box.width > 200
        ? -increment(data())
        : increment(data());
    timer = window.setTimeout(() => {
      held = true;
      update(tick + inc);
      stream = window.setInterval(() => {
        if (tick + inc >= 0 && tick + inc <= 1000) update(tick + inc);
      }, 40);
    }, 220);
  }
};
root.onpointermove = (e) => {
  if (
    active === e.pointerId &&
    Math.hypot(e.clientX - ox, e.clientY - oy) > 4
  ) {
    held = true;
    clearInterval(stream);
    clearTimeout(timer);
    drag(e);
  }
};
root.onpointerup = (e) => {
  if (e.pointerId === active) {
    if (setup().compareTape) pauseGuide();
    if (!held && pour()) drag(e);
    root.querySelector("#figure")?.classList.remove("press");
    stop();
  }
};
function hold() {
  clearTimeout(timer);
  timer = window.setTimeout(() => {
    adult = true;
    assisted = true;
    render();
  }, 2000);
}
root.onkeydown = (e) => {
  const id = (e.target as Element).id;
  if (id === "figure" && (state === "IDLE" || state === "DRAGGING")) {
    const key = e.key;
    if (key === "Enter" || key === " ") {
      e.preventDefault();
      judge();
      return;
    }
    const next: Record<string, number> = {
      ArrowLeft: tick - increment(data()),
      ArrowRight: tick + increment(data()),
      ArrowUp: tick + increment(data()),
      ArrowDown: tick - increment(data()),
      Home: 0,
      End: max(),
      PageUp: tick + 10 * increment(data()),
      PageDown: tick - 10 * increment(data()),
    };
    if (Object.hasOwn(next, key)) {
      e.preventDefault();
      update(next[key]);
    }
  }
  if (id === "adult" && ["Enter", " "].includes(e.key) && !e.repeat) hold();
  if (e.key === "Escape") back();
};
for (const event of ["pointercancel", "blur", "pointerup", "keyup"])
  window.addEventListener(event, stop);
root.onclick = (e) => {
  const b = (e.target as Element).closest("button");
  if (!b) return;
  const id = b.id;
  if (
    id === "stretch" ||
    id === "pour" ||
    /^go\d+$/.test(id) ||
    id.startsWith("word-") ||
    /^practice-\d+$/.test(id)
  )
    warmAudio();
  if (/^practice-\d+$/.test(id)) {
    start(Number(id.slice(9)), false, true);
    return;
  }
  if (practice && id === "practice-reveal") {
    practiced = mark(practiced, practice.reveal());
    save();
    render();
    root
      .querySelector(".practice-answer")
      ?.scrollIntoView({ block: "nearest" });
    root
      .querySelector<HTMLElement>(".practice-answer h3")
      ?.setAttribute("tabindex", "-1");
    root
      .querySelector<HTMLElement>(".practice-answer h3")
      ?.focus({ preventScroll: true });
    return;
  }
  if (practice && id === "practice-next") {
    if (!practice.next()) return start(-2);
    render();
    return;
  }
  if (id.startsWith("word-")) {
    start(Number(id.slice(5)), true);
    window.scrollTo(0, 0);
    return;
  }
  if (bridge && b.dataset.act) {
    const old = bridge.stage,
      act = b.dataset.act;
    bridge.act(act, b.dataset.value);
    if (bridge.stage === 5 && old !== 5) {
      solved = mark(solved, m().id);
      save();
    }
    beep(bridge.stage > old);
    render();
    if (old !== bridge.stage) window.scrollTo(0, 0);
    else if (bridge.message)
      root.querySelector(".feedback")?.scrollIntoView({ block: "nearest" });
    else if (act === "slot" && bridge.placed.length === 3)
      root.querySelector(".conversion")?.scrollIntoView({ block: "nearest" });
    else
      Array.from(root.querySelectorAll<HTMLButtonElement>("[data-act]"))
        .find(
          (el) =>
            el.dataset.act === act && el.dataset.value === b.dataset.value,
        )
        ?.focus({ preventScroll: true });
    return;
  }
  if (id.startsWith("pick")) {
    prediction = id.slice(4);
    state = "IDLE";
    render();
    return;
  }
  if (b.dataset.cup || b.dataset.less) {
    const j = Number(b.dataset.cup ?? b.dataset.less);
    amounts = step(data(), amounts, j, b.dataset.cup ? 1 : -1);
    if (measured()) tick = amounts[0];
    state = "DRAGGING";
    render();
    const key = b.dataset.cup ? "cup" : "less";
    const active = root.querySelector<HTMLButtonElement>(
      "[data-" + key + '="' + j + '"]',
    );
    if (active && !active.disabled) active.focus({ preventScroll: true });
    else
      root
        .querySelector<HTMLButtonElement>(
          "[data-" + (key === "cup" ? "less" : "cup") + '="' + j + '"]',
        )
        ?.focus({ preventScroll: true });
    beep();
    return;
  }
  if (id === "clear") {
    const previous = prediction;
    resetRound();
    prediction = previous;
    state = "IDLE";
    render();
    return;
  }
  if (id.startsWith("go")) return start(+id.slice(2));
  switch (id) {
    case "map":
      return start(-2);
    case "stretch":
    case "pour": {
      const found = list.findIndex(
        (x) => x.play === id && !cleared.includes(x.id),
      );
      return start(found < 0 ? list.findIndex((x) => x.play === id) : found);
    }
    case "home":
      return back();
    case "end":
      return start(-1);
    case "mute":
      sound = !sound;
      save();
      b.setAttribute("aria-pressed", String(sound));
      beep();
      return;
    case "read": {
      const voice = window.speechSynthesis
        ?.getVoices()
        .find((v) => v.localService && v.lang.startsWith("ja"));
      if (voice) {
        const u = new SpeechSynthesisUtterance(
          [
            ...root.querySelectorAll(
              practice
                ? ".practice h2,.practice-question,.practice-row-head,.practice-labels,.practice-answer h3,.practice-answer .formula,.practice-answer li,.practice-check,.practice-wrong[open] p,.practice button"
                : "h1,h2,.prompt,.feedback,.guide,.rack,output,.legend,.formula,.why,details[open] div,p,strong:not(:has(.line),.prompt strong),.line,button:not(#read,#mute,#adult,.prompt button)",
            ),
          ]
            .map(
              (el) =>
                el.getAttribute("aria-label") ||
                Object.values(copy).find(
                  (c) =>
                    c.display.replace(/\{(.+?)\|(.+?)\}/g, "$1") === plain(el),
                )?.tts ||
                plain(el),
            )
            .join("。"),
        );
        u.voice = voice;
        speechSynthesis.cancel();
        speechSynthesis.speak(u);
      } else {
        b.textContent = label("silent");
        b.setAttribute("aria-label", word("silent").tts);
      }
      return;
    }
    case "ruby":
      ruby = !ruby;
      save();
      break;
    case "reset":
      confirming = true;
      break;
    case "confirm":
      if (!teacher) {
        try {
          localStorage.removeItem(key);
        } catch {
          failed = true;
        }
        cleared = [];
        solved = [];
        practiced = [];
        ruby = sound = true;
        start(-1);
      }
      return;
    case "plus":
    case "minus":
      return update(tick + (id === "plus" ? 1 : -1) * increment(data()));
    case "check":
      return judge();
    case "retry":
      story = false;
      state = "IDLE";
      break;
    case "next":
      if (state === "PERFECT" && round < 2) {
        round++;
        resetRound();
        break;
      }
      if (state === "REAL") {
        state = "NEXT";
        return start(i + 1 < list.length ? i + 1 : -1);
      }
      state = state === "PERFECT" ? "NAMING" : "REAL";
      break;
    default:
      return;
  }
  render();
};
start(i, params.get("mode") === "word");
