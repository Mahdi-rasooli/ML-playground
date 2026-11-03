import * as k from "../../iso/iso-kit";
import type { Plan, Point3 } from "../../iso/iso-kit";
import { TEST } from "./model";

export const WIDTH = 760;
export const HEIGHT = 330;

const LENGTH = 320;
const BASE: Plan = { x: -34, y: -44, w: LENGTH + 68, d: 104, r: 9 };
const BASE_H = 10;
const FOOT_H = 5;
const RAIL: Plan = { x: -6, y: -10, w: LENGTH + 12, d: 20, r: 2 };
const RAIL_H = 4;
const RULER: Plan = { x: -6, y: 18, w: LENGTH + 12, d: 10, r: 1 };
const TOKEN_R = 4.4;
const TOKEN_H = 3;
const BIN = 0.025;

export const X = (p: number) => p * LENGTH;

export const P = k.fitProjection(
  [...k.boxCorners(BASE, -BASE_H - FOOT_H, 0), [0, 0, 60], [LENGTH, 0, 60]],
  WIDTH,
  HEIGHT,
  { pad: 10, azimuth: 70, elevation: 32 },
);

const at = (point: Point3) => k.iso(point, P);
const S = k.solidSvg;
const L = k.lineSvg;
const D = k.dotsSvg;

function frame() {
  const out = [`<path class="iso-halo" d="${k.haloOf(BASE, -BASE_H - FOOT_H, BASE_H, P)}"/>`];
  const feet = k.corners(BASE, 22).sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
  for (const [x, y] of feet) {
    out.push(S(k.cylinder(x, y, 7, -BASE_H - FOOT_H, 1.6, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 5.4, -BASE_H - FOOT_H + 1.6, FOOT_H - 1.6, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(BASE, -BASE_H, BASE_H, P, 9, 1.4), { tone: "mid", inner: L(k.sideSeam(BASE, -BASE_H / 2, P, 9), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(BASE, 5), 0, P, 9), { tone: "lo" }));
  out.push(D(k.corners(BASE, 10).map(([x, y]) => at([x, y, 0])), { size: 0.55 }));
  out.push(S(k.slabOf(RAIL, 0, RAIL_H, P, 3, 0.6), { tone: "mid" }));
  out.push(L(k.lineOnTop([RAIL.x + 3, 0], [RAIL.x + RAIL.w - 3, 0], RAIL_H, P), { tone: "faint" }));
  out.push(S(k.slabOf(RULER, 0, 1.2, P, 3, 0.4), { tone: "lo" }));
  const ticks = k.topTicks(0, LENGTH, LENGTH / 40, 4, RULER.y + 0.6, 1.2, [2, 4], P);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  for (let i = 0; i <= 10; i += 1) out.push(k.faceTextSvg(k.topMatrix([X(i / 10), RULER.y + 8.6], 1.2, P), (i / 10).toFixed(1), { size: 4.6, tone: "mid", anchor: "middle" }));
  out.push(k.faceTextSvg(k.topMatrix([BASE.x + 10, BASE.y + 14], 0, P), "FIG 07 · CHANCE OF LEAVING", { size: 3.6, tone: "lo" }));
  out.push(k.faceTextSvg(k.topMatrix([LENGTH + 4, RULER.y + 8.6], 1.2, P), "P(CHURN)", { size: 3.4, tone: "lo" }));
  return out.join("");
}

export const STATIC = frame();

export const stacks = (() => {
  const columns = new Map<number, number>();
  return TEST.map((customer, index) => {
    const bin = Math.min(Math.floor(customer.p / BIN), Math.round(1 / BIN) - 1);
    const level = columns.get(bin) ?? 0;
    columns.set(bin, level + 1);
    return { index, x: X((bin + 0.5) * BIN), level };
  });
})();

export function tokensSvg(threshold: number, revealed: boolean, side: "behind" | "front") {
  const gate = X(threshold);
  const order = stacks.filter((token) => (side === "behind" ? token.x < gate : token.x >= gate)).sort((a, b) => k.depthOf([a.x, 0, a.level], P) - k.depthOf([b.x, 0, b.level], P) || a.level - b.level);
  const out: string[] = [];
  for (const token of order) {
    const customer = TEST[token.index];
    const z = RAIL_H + token.level * TOKEN_H;
    const flagged = customer.p >= threshold;
    const kind = revealed ? (customer.churn ? "churn" : "stay") : "unknown";
    out.push(S(k.cylinder(token.x, 0, TOKEN_R, z, TOKEN_H - 0.2, P, 24, 0.4), { tone: "hi", className: `token token-${kind}` }));
    if (flagged) out.push(L(k.ring(token.x, 0, TOKEN_R - 1.4, z + TOKEN_H - 0.2, P, 20), { tone: "lit" }));
  }
  return out.join("");
}

export function gateSvg(threshold: number) {
  const x = X(threshold);
  const plate: Plan = { x: x - 1.2, y: -22, w: 2.4, d: 44, r: 0.6 };
  return [
    S(k.slabOf({ x: x - 5, y: -24, w: 10, d: 48, r: 1.4 }, 0, 2, P, 3, 0.4), { tone: "mid" }),
    S(k.slabOf(plate, 2, 46, P, 2, 0.3), { tone: "hi", lit: true }),
    S(k.cylinder(x, -22, 3.4, 48, 5, P, 24, 0.5), { tone: "hi" }),
    L(k.knurl(x, -22, 3.4, 48, 53, 20, P, 0.3), { tone: "lo" }),
    k.faceTextSvg(k.topMatrix([x + 6, -16], 2, P), "OFFER →", { size: 4.2, tone: "hi" }),
  ].join("");
}

export function screenToThreshold(sx: number, sy: number) {
  const { sinA, cosA, sinE, cosE, k: scale } = k.cameraOf(P);
  const u = (sx - P.origin[0]) / scale;
  const v = ((sy - P.origin[1]) / scale + 20 * cosE) / sinE;
  const x = u * sinA + v * cosA;
  return Math.min(1, Math.max(0, x / LENGTH));
}
