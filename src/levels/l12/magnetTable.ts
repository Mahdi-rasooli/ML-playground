import * as k from "../../iso/iso-kit";
import type { Plan, Point3 } from "../../iso/iso-kit";
import type { Point } from "./model";

export const WIDTH = 760;
export const HEIGHT = 540;

const SCALE = 30;
const SIDE = 10 * SCALE;
const TABLE: Plan = { x: -26, y: -26, w: SIDE + 52, d: SIDE + 52, r: 10 };
const TABLE_H = 10;
const FOOT_H = 6;
const MAGNET_R = 9;
const MAGNET_H = 14;

export const P = k.fitProjection([...k.boxCorners(TABLE, -TABLE_H - FOOT_H, 0), [SIDE / 2, SIDE / 2, 24]], WIDTH, HEIGHT, { pad: 16, azimuth: 45, elevation: 34 });

const at = (point: Point3) => k.iso(point, P);
const S = k.solidSvg;
const L = k.lineSvg;

function table() {
  const out = [`<path class="iso-halo" d="${k.haloOf(TABLE, -TABLE_H - FOOT_H, TABLE_H, P)}"/>`];
  const feet = k.corners(TABLE, 24).sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
  for (const [x, y] of feet) {
    out.push(S(k.cylinder(x, y, 8, -TABLE_H - FOOT_H, 1.8, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 6.2, -TABLE_H - FOOT_H + 1.8, FOOT_H - 1.8, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(TABLE, -TABLE_H, TABLE_H, P, 10, 1.6), { tone: "mid", inner: L(k.sideSeam(TABLE, -TABLE_H / 2, P, 10), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(TABLE, 8), 0, P, 10), { tone: "lo" }));
  for (let v = 0; v <= 10; v += 2) {
    out.push(L(k.lineOnTop([v * SCALE, 0], [v * SCALE, SIDE], 0, P) + k.lineOnTop([0, v * SCALE], [SIDE, v * SCALE], 0, P), { tone: "faint" }));
  }
  out.push(k.faceTextSvg(k.topMatrix([TABLE.x + 12, TABLE.y + TABLE.d - 9], 0, P), "FIG 12 · MAGNET TABLE", { size: 4, tone: "lo" }));
  return out.join("");
}

export const STATIC = table();

/** Maps a value range onto the table's 0..SIDE. */
export interface Axes {
  x: [number, number];
  y: [number, number];
}

export const toTable = ([x, y]: Point, axes: Axes): [number, number] => [((x - axes.x[0]) / (axes.x[1] - axes.x[0])) * SIDE, ((axes.y[1] - y) / (axes.y[1] - axes.y[0])) * SIDE];

export function fromTable(tx: number, ty: number, axes: Axes): Point {
  return [axes.x[0] + (tx / SIDE) * (axes.x[1] - axes.x[0]), axes.y[1] - (ty / SIDE) * (axes.y[1] - axes.y[0])];
}

export function screenToTable(sx: number, sy: number, z: number) {
  const { sinA, cosA, sinE, cosE, k: scale } = k.cameraOf(P);
  const u = (sx - P.origin[0]) / scale;
  const v = ((sy - P.origin[1]) / scale + z * cosE) / sinE;
  return { x: u * sinA + v * cosA, y: -u * cosA + v * sinA };
}

const fmt = (v: number) => v.toFixed(1);

/** Points as iron filings: grey dots before any magnet pulls, then short strokes pointing at their magnet, in its colour. */
export function filingsSvg(points: Point[], axes: Axes, labels: number[] | null, centres: Point[] | null) {
  if (!labels || !centres) {
    const d = points.map((p) => {
      const [x, y] = at([...toTable(p, axes), 0.4]);
      return `M${fmt(x)} ${fmt(y)}h0.01`;
    });
    return `<path class="filing" d="${d.join("")}"/>`;
  }
  const paths = centres.map(() => [] as string[]);
  const magnets = centres.map((c) => toTable(c, axes));
  points.forEach((p, i) => {
    const j = labels[i];
    const [tx, ty] = toTable(p, axes);
    const [mx, my] = magnets[j];
    const len = Math.hypot(mx - tx, my - ty) || 1;
    const half = 2.6;
    const dx = ((mx - tx) / len) * half;
    const dy = ((my - ty) / len) * half;
    const [ax, ay] = at([tx - dx, ty - dy, 0.4]);
    const [bx, by] = at([tx + dx, ty + dy, 0.4]);
    paths[j].push(`M${fmt(ax)} ${fmt(ay)}L${fmt(bx)} ${fmt(by)}`);
  });
  return paths.map((d, j) => `<path class="filing plan-${(j % 4) + 1}" d="${d.join("")}"/>`).join("");
}

/** Customers as dots coloured by their cluster; customers whose default status was blank get a ring. */
export function dotsSvg(points: Point[], axes: Axes, labels: number[], ringed: Set<number>) {
  const paths: string[][] = [[], [], [], []];
  const rings: string[] = [];
  points.forEach((p, i) => {
    const [x, y] = at([...toTable(p, axes), 0.4]);
    paths[labels[i] % 4].push(`M${fmt(x - 2.2)} ${fmt(y)}a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0`);
    if (ringed.has(i)) rings.push(`M${fmt(x - 4)} ${fmt(y)}a4 4 0 1 0 8 0a4 4 0 1 0 -8 0`);
  });
  return paths.map((d, j) => (d.length ? `<path class="dot plan-${j + 1}" d="${d.join("")}"/>` : "")).join("") + (rings.length ? `<path class="dot-ring" d="${rings.join("")}"/>` : "");
}

/** The magnets: short cylinders standing on the table, numbered on top. */
export function magnetsSvg(centres: Point[], axes: Axes, held: number | null) {
  const placed = centres.map((c, j) => ({ j, t: toTable(c, axes) })).sort((a, b) => k.depthOf([a.t[0], a.t[1], 0], P) - k.depthOf([b.t[0], b.t[1], 0], P));
  return placed
    .map(({ j, t: [x, y] }) => {
      const lift = held === j ? 6 : 0;
      const shadow = `<path class="magnet-shadow" d="${k.cylinder(x, y, MAGNET_R + 2, 0, 0.3, P, 24).fill}"/>`;
      const body = S(k.cylinder(x, y, MAGNET_R, lift, MAGNET_H, P, 28, 1.6), { tone: "hi", className: `puck plan-${(j % 4) + 1}` });
      const label = k.faceTextSvg(k.topMatrix([x - 2.4, y + 3.2], MAGNET_H + lift, P), String(j + 1), { size: 7, tone: "hi" });
      return `<g class="magnet" data-magnet="${j}">${shadow}${body}${label}</g>`;
    })
    .join("");
}

/** Faint rings where the best grouping's centres are, for comparison. */
export function targetsSvg(centres: Point[], axes: Axes) {
  return centres.map((c) => L(k.ring(...toTable(c, axes), 13, 0.5, P, 28), { tone: "hi", dashed: true })).join("");
}

export function axisLabelsSvg(xName: string, yName: string, axes: Axes, xr: [number, number], yr: [number, number]) {
  const [x0, y0] = at([SIDE / 2, SIDE + 34, 0]);
  const [x1, y1] = at([SIDE + 34, SIDE / 2, 0]);
  const nice = (v: number) => (Math.abs(v) >= 10 ? Math.round(v) : Math.round(v * 10) / 10);
  const tx = (v: number) => toTable([v, axes.y[0]], axes)[0];
  const ty = (v: number) => toTable([axes.x[0], v], axes)[1];
  const tick = (point: Point3, text: number, anchor: string, dx: number) => {
    const [x, y] = at(point);
    return `<text class="axis-tick" x="${fmt(x + dx)}" y="${fmt(y + 10)}" text-anchor="${anchor}">${nice(text)}</text>`;
  };
  return [
    `<text class="axis-label" x="${fmt(x0)}" y="${fmt(y0 + 12)}" text-anchor="middle">${xName} →</text>`,
    `<text class="axis-label" x="${fmt(x1 + 8)}" y="${fmt(y1 + 12)}" text-anchor="start">${yName} →</text>`,
    tick([tx(xr[0]), SIDE + 18, 0], xr[0], "middle", 0),
    tick([tx(xr[1]), SIDE + 18, 0], xr[1], "middle", 0),
    tick([SIDE + 18, ty(yr[0]), 0], yr[0], "start", 4),
    tick([SIDE + 18, ty(yr[1]), 0], yr[1], "start", 4),
  ].join("");
}

export const MAGNET_TOP = MAGNET_H;
export const SIDE_UNITS = SIDE;
