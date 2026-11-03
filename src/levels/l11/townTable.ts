import * as k from "../../iso/iso-kit";
import type { Flat, Plan, Point3 } from "../../iso/iso-kit";
import { TOWNS, type Measured, type Road } from "./model";

export const WIDTH = 760;
export const HEIGHT = 520;

const SCALE = 30;
const SIDE = 10 * SCALE;
const TABLE: Plan = { x: -24, y: -24, w: SIDE + 48, d: SIDE + 48, r: 10 };
const TABLE_H = 10;
const FOOT_H = 6;
const HOUSE = 7;

export const P = k.fitProjection([...k.boxCorners(TABLE, -TABLE_H - FOOT_H, 0), [SIDE / 2, SIDE / 2, 20]], WIDTH, HEIGHT, { pad: 16, azimuth: 45, elevation: 34 });

const at = (point: Point3) => k.iso(point, P);
const S = k.solidSvg;
const L = k.lineSvg;
const D = k.dotsSvg;
const W = (v: number) => v * SCALE;

function table() {
  const out = [`<path class="iso-halo" d="${k.haloOf(TABLE, -TABLE_H - FOOT_H, TABLE_H, P)}"/>`];
  const feet = k.corners(TABLE, 24).sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
  for (const [x, y] of feet) {
    out.push(S(k.cylinder(x, y, 8, -TABLE_H - FOOT_H, 1.8, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 6.2, -TABLE_H - FOOT_H + 1.8, FOOT_H - 1.8, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(TABLE, -TABLE_H, TABLE_H, P, 10, 1.6), { tone: "mid", inner: L(k.sideSeam(TABLE, -TABLE_H / 2, P, 10), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(TABLE, 6), 0, P, 10), { tone: "lo" }));
  for (let v = 0; v <= 10; v += 2) {
    out.push(L(k.lineOnTop([W(v), 0], [W(v), SIDE], 0, P) + k.lineOnTop([0, W(v)], [SIDE, W(v)], 0, P), { tone: "faint" }));
  }
  out.push(D(k.corners(TABLE, 11).map(([x, y]) => at([x, y, 0])), { size: 0.55 }));
  out.push(k.faceTextSvg(k.topMatrix([TABLE.x + 10, TABLE.y + TABLE.d - 8], 0, P), "FIG 11 · WIDEST ROAD", { size: 4, tone: "lo" }));
  return out.join("");
}

export const STATIC = table();

function clip(polygon: [number, number][], nx: number, ny: number, limit: number, keepBelow: boolean) {
  const inside = (p: [number, number]) => (keepBelow ? p[0] * nx + p[1] * ny <= limit : p[0] * nx + p[1] * ny >= limit);
  const out: [number, number][] = [];
  for (let i = 0; i < polygon.length; i += 1) {
    const a = polygon[i];
    const b = polygon[(i + 1) % polygon.length];
    const ia = inside(a);
    const ib = inside(b);
    if (ia) out.push(a);
    if (ia !== ib) {
      const da = a[0] * nx + a[1] * ny - limit;
      const db = b[0] * nx + b[1] * ny - limit;
      const t = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}

const square: [number, number][] = [
  [0, 0],
  [10, 0],
  [10, 10],
  [0, 10],
];

const band = (nx: number, ny: number, from: number, to: number) => clip(clip(square, nx, ny, from, false), nx, ny, to, true);

const top = (points: [number, number][], z = 0.3): Flat[] => points.map(([x, y]) => at([W(x), W(y), z]));

function lineAcross(nx: number, ny: number, offset: number): [number, number][] {
  const thin = band(nx, ny, offset - 1e-6, offset + 1e-6);
  if (thin.length < 2) return [];
  const sorted = [...thin].sort((a, b) => a[0] * -ny + a[1] * nx - (b[0] * -ny + b[1] * nx));
  return [sorted[0], sorted[sorted.length - 1]];
}

export function roadSvg(road: Road, measured: Measured) {
  const nx = Math.cos(road.angle);
  const ny = Math.sin(road.angle);
  const half = measured.width / 2;
  const out: string[] = [];
  const blocked = measured.crossed.length > 0;
  const shown = blocked ? 0.25 : half;
  const area = band(nx, ny, road.offset - shown, road.offset + shown);
  if (area.length > 2) out.push(`<path class="road${blocked ? " road-blocked" : ""}" d="${k.pathOf(top(area, 0.2), true)}"/>`);
  if (!blocked) {
    for (const edge of [road.offset - half, road.offset + half]) {
      const kerb = lineAcross(nx, ny, edge);
      if (kerb.length) out.push(`<path class="kerb" d="${k.pathOf(top(kerb, 0.4))}"/>`);
    }
  }
  const middle = lineAcross(nx, ny, road.offset);
  if (middle.length) out.push(`<path class="road-centre${blocked ? " road-blocked" : ""}" d="${k.pathOf(top(middle, 0.5))}"/>`);
  return out.join("");
}

export function housesSvg(measured: Measured) {
  const order = TOWNS.map((house, index) => ({ house, index })).sort((a, b) => k.depthOf([W(a.house.x), W(a.house.y), 0], P) - k.depthOf([W(b.house.x), W(b.house.y), 0], P));
  const out: string[] = [];
  for (const { house, index } of order) {
    const x = W(house.x);
    const y = W(house.y);
    const plan: Plan = { x: x - HOUSE / 2, y: y - HOUSE / 2, w: HOUSE, d: HOUSE, r: 0.8 };
    const touching = measured.touching.includes(index);
    const crossed = measured.crossed.includes(index);
    if (touching) out.push(L(k.ring(x, y, HOUSE + 3, 0.3, P, 32), { tone: "lit" }));
    out.push(S(k.slabOf(plan, 0, 6, P, 2, 0.4), { tone: "hi", lit: touching, className: `house town-${house.town}${crossed ? " house-crossed" : ""}` }));
    out.push(S(k.slabOf(k.insetPlan(plan, 1.4), 6, 2.4, P, 2, 0.3), { tone: "mid", className: `house-roof town-${house.town}` }));
  }
  return out.join("");
}
