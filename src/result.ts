import { buildFormula, type Mission } from "./formula";
import { q, exact as f, type RatioEngine as R } from "./RatioEngine";
import type { Round } from "./round";
type Model = ReturnType<typeof buildFormula>;
const text = (x: number, y: number, s: string, size = 15, color = "#163e50") =>
  `<text x="${x}" y="${y}" fill="${color}" text-anchor="middle" font-size="${size}">${s}</text>`;
const box = (
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  extra = "",
) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
function vessels({ glasses }: Model) {
  const count = glasses.length,
    W = count === 4 ? 64 : count === 3 ? 82 : 104;
  const step = count === 1 ? 0 : Math.min(164, 352 / count);
  const largest = glasses.reduce(
    (a, g) => (a.sub(g.capacity).n > 0 ? a : g.capacity),
    q(0),
  );
  return glasses
    .map((g, j) => {
      const x = 180 + (j - (count - 1) / 2) * step;
      const h = (v: R) => v.div(largest).mul(q(92)).svg();
      const height = h(g.capacity),
        lower = h(g.juice),
        upper = h(g.water),
        bottom = 124;
      const left = x - W / 2;
      let art =
        text(x, 20, g.name, 16) +
        box(left, bottom - height, W, height, "#e8f0f1") +
        box(left, bottom - lower, W, lower, "#ff995d") +
        box(left, bottom - lower - upper, W, upper, "#9de1f6");
      art += `<path d="M${left} ${bottom - height - 3}v${height + 3}h${W}v-${height + 3}" stroke="#1d4353" stroke-width="3" fill="none"/>`;
      for (let k = 0; k <= g.parts; k++) {
        const y = bottom - h(g.capacity.mul(q(k, g.parts)));
        art += box(
          left,
          y - 0.65,
          k * 2 === g.parts ? W : k % 5 === 0 ? 17 : 9,
          1.3,
          "#204656",
        );
      }
      return (
        '<g class="vessel">' +
        art +
        text(x, 145, g.caption, 14) +
        text(
          x,
          165,
          g.caption.includes("杯")
            ? "ジュース：水"
            : g.water.n === 0n
              ? ""
              : f(g.capacity) + "mL中",
          12,
        ) +
        "</g>"
      );
    })
    .join("");
}
function tapes(z: Model, id: string) {
  const { ref, parts, bars, unit, cut } = z;
  const compare = id === "2-1" || id === "2-4";
  const largest = bars.reduce(
    (v, b) => (b.amount.sub(v).n > 0 ? b.amount : v),
    ref,
  );
  const width = (v: R) => v.div(largest).mul(q(248)).svg();
  const x = 71,
    base = width(ref);
  let art =
    '<defs><pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="#ffdb80"/><path d="M0 7L7 0" stroke="#994824" stroke-width="2"/></pattern></defs>';
  let labels = "";
  bars.forEach(({ name, amount }, j) => {
    const y = compare ? 12 + j * 66 : 31 + j * (bars.length === 3 ? 45 : 60),
      w = width(amount);
    art +=
      text(
        33,
        y + 19,
        id === "2-1"
          ? j
            ? "はいった"
            : "うった"
          : id === "2-4"
            ? j
              ? "ことし"
              : "きょねん"
            : name,
        14,
      ) + box(x, y, w, 28, j ? "#ffad52" : "#57cab9");
    if (w > base) art += box(x + base, y, w - base, 28, "url(#hatch)");
    if (w < base && !compare)
      art += box(
        x + w,
        y,
        base - w,
        28,
        cut ? "#ade3ff" : "#fff7e9",
        'stroke="#ad6325" stroke-dasharray="4 3" stroke-width="1.8"',
      );
    const limit =
      (cut && j) || (!compare && !id.startsWith("1-") && amount.sub(ref).n < 0n)
        ? ref
        : amount;
    for (let k = 0; k <= 2 * parts; k++) {
      const boundary = ref.mul(q(k, parts));
      if (boundary.sub(limit).n > 0n) break;
      const pos = width(boundary);
      art += `<path class="division row${j}" d="M${x + pos} ${y}v28" stroke="#194754" opacity=".7"/>`;
    }
    if (compare) {
      labels += text(x + w, y + 48, f(amount.div(ref)), 18, "#60369b");
      return;
    }
    const val =
      f(amount) + unit + (cut && j ? " と " + f(ref.sub(amount)) : "");
    const stageOne = id.startsWith("1-");
    const caption = stageOne
      ? j
        ? amount.n * ref.d > ref.n * amount.d
          ? f(amount.div(ref)) + "ばい"
          : "はんぶん"
        : "1"
      : val;
    labels += text(
      176,
      y - 9,
      stageOne ? caption + "（" + f(amount) + "めもり）" : caption,
      15,
    );
  });
  art +=
    `<path class="reference" d="M${x + base} ${compare ? 6 : 21}V${compare ? 107 : bars.length === 3 ? 154 : 126}" stroke="#6440a0" stroke-width="2.3" stroke-dasharray="5 3"/>` +
    (compare || id.startsWith("1-")
      ? ""
      : text(
          x + base,
          16,
          id.startsWith("1-") || id === "3-1" ? "もと 1" : "1 (100%)",
          14,
          "#60369b",
        ));
  if (z.change) art += text(180, 149, z.change, 16, "#91411a");
  return (
    art +
    '<g stroke="white" stroke-width="3" paint-order="stroke" stroke-linejoin="round">' +
    labels +
    "</g>"
  );
}
export function resultView(
  m: Mission,
  r: Round,
  naming: boolean,

  override = "",
) {
  const z = buildFormula(m, r);
  const height = z.glasses.length
    ? 169
    : z.change || z.bars.length === 3
      ? 155
      : 130;
  const label =
    z.glasses.map((g) => g.name + " " + g.caption).join("、") ||
    z.bars.map((b) => b.name + " " + f(b.amount) + z.unit).join("、");
  return `<div class="solution">${override ? override.replace('aria-hidden="true"', 'role="img" aria-label="' + label + '"') : `<svg viewBox="0 0 360 ${height}" role="img" aria-label="${label}">${z.glasses.length ? vessels(z) : tapes(z, m.id)}</svg>`}<div class="formula">${z.formula.split("\n").join("<br>")}</div>${m.id === "1-1" || m.id === "1-2" ? '<div class="aux">めもり　' + z.steps[0] + "</div>" : ""}${naming ? "" : `<div class="why">${z.why}</div><details><summary aria-label="くわしく">くわしく</summary>${z.steps.map((s) => "<div>" + s + "</div>").join("")}</details>`}</div>`;
}
