import * as k from "../../iso/iso-kit";
import type { Plan, Point3 } from "../../iso/iso-kit";
import { FULL_STRETCH, INCOME_MAX, PLANS, TRAIN, type Vote } from "./model";

export const WIDTH = 760;
export const HEIGHT = 560;

const HALF = 206;
const TABLE: Plan = { x: -30, y: -HALF - 10, w: INCOME_MAX + 60, d: HALF * 2 + 28, r: 8 };
const TABLE_H = 10;
const FOOT_H = 6;
const RULER: Plan = { x: -6, y: HALF + 1, w: INCOME_MAX + 12, d: 10, r: 1 };
const TALLY: Plan = { x: INCOME_MAX + 52, y: 40, w: 54, d: 150, r: 5 };
const LEVER_X = INCOME_MAX + 44;
const PIN_H = 6;
const PUCK_R = 6;
const PUCK_H = 5;
const COLUMN_R = 7;
const COLUMN_MAX = 64;

export const P = k.fitProjection(
  [...k.boxCorners(TABLE, -TABLE_H - FOOT_H, 0), ...k.boxCorners(TALLY, 0, COLUMN_MAX + 8)],
  WIDTH,
  HEIGHT,
  { pad: 16, azimuth: 58, elevation: 32 },
);

const at = (point: Point3) => k.iso(point, P);
const S = k.solidSvg;
const L = k.lineSvg;
const D = k.dotsSvg;

export const Y = (ed: number, stretch: number) => (ed - 3) * stretch;

function table() {
  const out = [`<path class="iso-halo" d="${k.haloOf(TABLE, -TABLE_H - FOOT_H, TABLE_H, P)}"/>`];
  const feet = k.corners(TABLE, 24).sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
  for (const [x, y] of feet) {
    out.push(S(k.cylinder(x, y, 8, -TABLE_H - FOOT_H, 1.8, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 6.2, -TABLE_H - FOOT_H + 1.8, FOOT_H - 1.8, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(TABLE, -TABLE_H, TABLE_H, P, 9, 1.6), { tone: "mid", inner: L(k.sideSeam(TABLE, -TABLE_H / 2, P, 9), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(TABLE, 5), 0, P, 9), { tone: "lo" }));
  const screws = k.corners(TABLE, 11);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.4, 0, P, 18)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => at([x, y, 0])), { size: 0.55 }));
  for (let income = 0; income <= INCOME_MAX; income += 50) {
    out.push(L(k.lineOnTop([income, -HALF], [income, HALF - 2], 0, P), { tone: "faint" }));
  }
  out.push(S(k.slabOf(RULER, 0, 1.2, P, 3, 0.4), { tone: "lo" }));
  const ticks = k.topTicks(0, INCOME_MAX, 10, 5, RULER.y + 0.6, 1.2, [2.2, 4.4], P);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  for (let income = 0; income <= INCOME_MAX; income += 50) {
    out.push(k.faceTextSvg(k.topMatrix([income, RULER.y + 9], 1.2, P), `$${income}k`, { size: 5, tone: "mid", anchor: "middle" }));
  }
  out.push(k.faceTextSvg(k.topMatrix([INCOME_MAX + 4, RULER.y + 9], 1.2, P), "INCOME", { size: 3.4, tone: "lo" }));
  for (const x of [-20, INCOME_MAX + 14]) {
    out.push(S(k.slabOf({ x: x - 3, y: -HALF, w: 6, d: HALF * 2, r: 1 }, 0, 2.4, P, 3, 0.4), { tone: "mid" }));
    out.push(D([at([x, -HALF + 4, 2.4]), at([x, HALF - 4, 2.4])], { size: 0.45 }));
  }
  out.push(S(k.slabOf({ x: LEVER_X - 4, y: -HALF + 10, w: 8, d: HALF * 2 - 20, r: 3 }, 0, 0.6, P, 4), { tone: "lo", crease: "none" }));
  out.push(L(k.planOutline({ x: LEVER_X - 1.4, y: -HALF + 16, w: 2.8, d: HALF * 2 - 32, r: 1.4 }, 0.6, P, 3), { tone: "lo" }));
  return out.join("");
}

function tallyBase() {
  const out = [`<path class="iso-halo" d="${k.haloOf(TALLY, 0, 0.1, P)}" style="filter:blur(4px)"/>`];
  out.push(S(k.slabOf(TALLY, 0, 4, P, 5, 0.6), { tone: "mid" }));
  PLANS.forEach((_, index) => {
    const [x, y] = columnAt(index);
    out.push(S(k.cylinder(x, y, COLUMN_R + 1.6, 4, 1, P, 32), { tone: "lo" }));
  });
  out.push(k.faceTextSvg(k.topMatrix([TALLY.x + 6, TALLY.y + TALLY.d - 4], 4, P), "VOTES", { size: 3.4, tone: "lo" }));
  return out.join("");
}

const columnAt = (index: number): [number, number] => [TALLY.x + TALLY.w / 2, TALLY.y + 20 + index * 34];

export const STATIC = table() + tallyBase();

function jitter(index: number, spacing: number): [number, number] {
  const a = ((index * 37) % 11) / 10 - 0.5;
  const b = ((index * 53) % 13) / 12 - 0.5;
  return [a * 1.6, b * Math.min(14, spacing * 0.32)];
}

export function pinPositions(stretch: number) {
  return TRAIN.map((customer, index) => {
    const [jx, jy] = jitter(index, stretch);
    return { index, x: customer.income + jx, y: Y(customer.ed, stretch) + jy, plan: customer.plan, show: customer.income <= INCOME_MAX };
  });
}

export function streetsSvg(stretch: number) {
  const out: string[] = [];
  for (let ed = 1; ed <= 5; ed += 1) {
    const y = Y(ed, stretch);
    out.push(S(k.slabOf({ x: -24, y: y - 2.5, w: INCOME_MAX + 42, d: 5, r: 1.2 }, 0, 1, P, 3), { tone: "lo", crease: "none" }));
  }
  if (stretch > 18) {
    for (let ed = 1; ed <= 5; ed += 1) {
      out.push(k.faceTextSvg(k.topMatrix([-28, Y(ed, stretch) + 1.6], 1, P), `ED ${ed}`, { size: 4, tone: "mid", anchor: "end" }));
    }
  } else {
    out.push(k.faceTextSvg(k.topMatrix([-28, 1.6], 1, P), "ED 1–5", { size: 4, tone: "mid", anchor: "end" }));
  }
  return out.join("");
}

export function pinsSvg(stretch: number, near: Set<number>) {
  const pins = pinPositions(stretch)
    .filter((pin) => pin.show)
    .sort((a, b) => k.depthOf([a.x, a.y, 0], P) - k.depthOf([b.x, b.y, 0], P));
  const stems: string[] = [];
  const heads: string[] = [];
  for (const pin of pins) {
    const foot = at([pin.x, pin.y, 1]);
    const top = at([pin.x, pin.y, PIN_H]);
    stems.push(`M${foot[0].toFixed(1)} ${foot[1].toFixed(1)}L${top[0].toFixed(1)} ${top[1].toFixed(1)}`);
    heads.push(`<circle class="pin plan-${pin.plan}" cx="${top[0].toFixed(1)}" cy="${top[1].toFixed(1)}" r="${near.has(pin.index) ? 2.6 : 1.9}"${near.has(pin.index) ? " data-near" : ""}/>`);
  }
  return `<path class="pin-stems" d="${stems.join("")}"/>${heads.join("")}`;
}

export function puckSvg(point: { income: number; ed: number }, stretch: number, voteResult: Vote) {
  const x = point.income;
  const y = Y(point.ed, stretch);
  const pins = pinPositions(stretch);
  const top = at([x, y, PUCK_H + 0.5]);
  const strings = voteResult.neighbours
    .map((index) => {
      const pin = pins[index];
      const end = at([pin.x, pin.y, PIN_H]);
      return `M${top[0].toFixed(1)} ${top[1].toFixed(1)}L${end[0].toFixed(1)} ${end[1].toFixed(1)}`;
    })
    .join("");
  const ring = k.ring(x, y, PUCK_R + 3, 0.2, P, 40);
  return [
    `<path class="iso-halo" d="${k.haloOf({ x: x - PUCK_R, y: y - PUCK_R, w: PUCK_R * 2, d: PUCK_R * 2, r: PUCK_R }, 0, 0.1, P)}" style="filter:blur(3px)"/>`,
    L(ring, { tone: "lo" }),
    S(k.cylinder(x, y, PUCK_R, 0, PUCK_H, P, 40, 0.6), { tone: "hi", className: `puck plan-${voteResult.winner}` }),
    L(k.knurl(x, y, PUCK_R, 0.6, PUCK_H - 0.6, 36, P, 0.3), { tone: "lo" }),
    `<path class="strings" d="${strings}"/>`,
  ].join("");
}

export function tallySvg(counts: number[], winner: number) {
  const out: string[] = [];
  const order = counts.map((count, index) => ({ count, index })).sort((a, b) => k.depthOf([...columnAt(a.index), 0], P) - k.depthOf([...columnAt(b.index), 0], P));
  const total = Math.max(1, counts.reduce((sum, count) => sum + count, 0));
  const per = COLUMN_MAX / total;
  for (const { count, index } of order) {
    const [x, y] = columnAt(index);
    const height = Math.max(0.6, count * per);
    out.push(S(k.cylinder(x, y, COLUMN_R, 5, height, P, 36, 0.6), { tone: "hi", lit: index + 1 === winner, className: `column plan-${index + 1}` }));
    if (per >= 3) for (let mark = 1; mark < count; mark += 1) out.push(L(k.sideArc(x, y, COLUMN_R, 5 + mark * per, P, 24), { tone: "faint" }));
  }
  return out.join("");
}

export function leverSvg(t: number) {
  const y = -HALF + 22 + t * (HALF * 2 - 44);
  return [
    S(k.cylinder(LEVER_X, y, 2.2, 0.6, 12, P, 16), { tone: "mid", crease: "none" }),
    S(k.cylinder(LEVER_X, y, 4.4, 12.6, 5, P, 28, 0.5), { tone: "hi" }),
    L(k.knurl(LEVER_X, y, 4.4, 12.6, 17.6, 24, P, 0.3), { tone: "lo" }),
  ].join("");
}

export function screenToTable(sx: number, sy: number, z: number) {
  const { sinA, cosA, sinE, cosE, k: scale } = k.cameraOf(P);
  const u = (sx - P.origin[0]) / scale;
  const v = ((sy - P.origin[1]) / scale + z * cosE) / sinE;
  return { x: u * sinA + v * cosA, y: -u * cosA + v * sinA };
}

export const leverT = (stretch: number) => Math.log(stretch) / Math.log(FULL_STRETCH);
