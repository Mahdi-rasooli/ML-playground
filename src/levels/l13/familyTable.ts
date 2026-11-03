import * as k from "../../iso/iso-kit";
import type { Flat, Plan, Point3 } from "../../iso/iso-kit";

export const WIDTH = 760;
export const HEIGHT = 420;

const SCALE = 30;
const SIDE = 10 * SCALE;
const TABLE: Plan = { x: -22, y: -22, w: SIDE + 44, d: SIDE + 44, r: 10 };
const TABLE_H = 10;
const FOOT_H = 6;

export const P = k.fitProjection([...k.boxCorners(TABLE, -TABLE_H - FOOT_H, 0), [SIDE / 2, SIDE / 2, 4]], WIDTH, HEIGHT, { pad: 12, azimuth: 45, elevation: 62 });

const at = (point: Point3) => k.iso(point, P);
const S = k.solidSvg;
const L = k.lineSvg;
const fmt = (v: number) => v.toFixed(1);

function table() {
  const out = [`<path class="iso-halo" d="${k.haloOf(TABLE, -TABLE_H - FOOT_H, TABLE_H, P)}"/>`];
  const feet = k.corners(TABLE, 24).sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
  for (const [x, y] of feet) {
    out.push(S(k.cylinder(x, y, 8, -TABLE_H - FOOT_H, 1.8, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 6.2, -TABLE_H - FOOT_H + 1.8, FOOT_H - 1.8, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(TABLE, -TABLE_H, TABLE_H, P, 10, 1.6), { tone: "mid", inner: L(k.sideSeam(TABLE, -TABLE_H / 2, P, 10), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(TABLE, 8), 0, P, 10), { tone: "lo" }));
  out.push(k.faceTextSvg(k.topMatrix([TABLE.x + 12, TABLE.y + TABLE.d - 8], 0, P), "FIG 13 · FAMILY TREE", { size: 4, tone: "lo" }));
  return out.join("");
}

export const STATIC = table();

/** Unit-square coordinates (x right, y up) to the screen. */
export const screenOf = ([x, y]: [number, number]): Flat => at([x * SIDE, (1 - y) * SIDE, 0.4]);

export function screenToUnit(sx: number, sy: number): [number, number] {
  const { sinA, cosA, sinE, cosE, k: scale } = k.cameraOf(P);
  const u = (sx - P.origin[0]) / scale;
  const v = ((sy - P.origin[1]) / scale + 0.4 * cosE) / sinE;
  const tx = u * sinA + v * cosA;
  const ty = -u * cosA + v * sinA;
  return [tx / SIDE, 1 - ty / SIDE];
}

function hull(points: Flat[]): Flat[] {
  if (points.length < 3) return points;
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: Flat, a: Flat, b: Flat) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: Flat[] = [];
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: Flat[] = [];
  for (const p of sorted.reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}

const cls = (colour: number) => (colour < 0 ? "c-x" : `c-${colour % 8}`);

export interface Group {
  members: number[];
  colour: number;
  /** Highlighted as selected or as a hint. */
  mark?: "picked" | "hint";
}

/** Each cluster of two or more points as a soft bubble around its members; every point as a dot in its cluster's colour. */
export function bubblesSvg(points: [number, number][], groups: Group[], hulls = true) {
  const screen = points.map(screenOf);
  const out: string[] = [];
  for (const g of groups) {
    if (!hulls || (g.members.length < 2 && !g.mark)) continue;
    const shape = hull(g.members.map((i) => screen[i]));
    const d = shape.length === 1 ? `M${fmt(shape[0][0])} ${fmt(shape[0][1])}h0.01` : `M${shape.map(([x, y]) => `${fmt(x)} ${fmt(y)}`).join("L")}Z`;
    out.push(`<path class="bubble ${cls(g.colour)}"${g.mark ? ` data-mark="${g.mark}"` : ""} d="${d}"/>`);
  }
  for (const g of groups) {
    const d = g.members.map((i) => `M${fmt(screen[i][0] - 3.6)} ${fmt(screen[i][1])}a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0`).join("");
    out.push(`<path class="bubble-dot ${cls(g.colour)}" d="${d}"/>`);
  }
  return out.join("");
}

export function axisSvg(xName: string, yName: string) {
  const [x0, y0] = at([SIDE / 2, SIDE + 30, 0]);
  const [x1, y1] = at([SIDE + 30, SIDE / 2, 0]);
  return `<text class="axis-label" x="${fmt(x0)}" y="${fmt(y0 + 12)}" text-anchor="middle">${xName} →</text><text class="axis-label" x="${fmt(x1 + 8)}" y="${fmt(y1 + 12)}" text-anchor="start">${yName} →</text>`;
}
