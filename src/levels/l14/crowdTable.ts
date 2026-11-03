import * as k from "../../iso/iso-kit";
import type { Flat, Plan, Point3, Projection } from "../../iso/iso-kit";
import type { Kind } from "./model";

export const WIDTH = 760;
export const HEIGHT = 480;

const TABLE_H = 10;
const FOOT_H = 6;
const fmt = (v: number) => v.toFixed(1);

export interface Table {
  P: Projection;
  w: number;
  d: number;
  STATIC: string;
  /** Plan coordinates (0..w across, 0..d from back to front) to the screen. */
  at: (x: number, y: number, z?: number) => Flat;
  toPlan: (sx: number, sy: number) => [number, number];
}

export function makeTable(w: number, d: number, label: string, elevation = 40, azimuth = 45): Table {
  const plan: Plan = { x: -20, y: -20, w: w + 40, d: d + 40, r: 10 };
  const P = k.fitProjection([...k.boxCorners(plan, -TABLE_H - FOOT_H, 0), [w / 2, d / 2, 6]], WIDTH, HEIGHT, { pad: 14, azimuth, elevation });
  const S = k.solidSvg;
  const L = k.lineSvg;
  const out = [`<path class="iso-halo" d="${k.haloOf(plan, -TABLE_H - FOOT_H, TABLE_H, P)}"/>`];
  const feet = k.corners(plan, 24).sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
  for (const [x, y] of feet) {
    out.push(S(k.cylinder(x, y, 8, -TABLE_H - FOOT_H, 1.8, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 6.2, -TABLE_H - FOOT_H + 1.8, FOOT_H - 1.8, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(plan, -TABLE_H, TABLE_H, P, 10, 1.6), { tone: "mid", inner: L(k.sideSeam(plan, -TABLE_H / 2, P, 10), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(plan, 8), 0, P, 10), { tone: "lo" }));
  out.push(k.faceTextSvg(k.topMatrix([plan.x + 12, plan.y + plan.d - 8], 0, P), label, { size: 4, tone: "lo" }));
  const at = (x: number, y: number, z = 0.4): Flat => k.iso([x, y, z] as Point3, P);
  const toPlan = (sx: number, sy: number): [number, number] => {
    const { sinA, cosA, sinE, cosE, k: scale } = k.cameraOf(P);
    const u = (sx - P.origin[0]) / scale;
    const v = ((sy - P.origin[1]) / scale + 0.4 * cosE) / sinE;
    return [u * sinA + v * cosA, -u * cosA + v * sinA];
  };
  return { P, w, d, STATIC: out.join(""), at, toPlan };
}

const circle = ([x, y]: Flat, r: number) => `M${fmt(x - r)} ${fmt(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

/** Core points as solid dots, border points as rings, noise as small grey dots. */
export function crowdSvg(screen: Flat[], labels: number[], kinds: Kind[] | null, size = 1) {
  const core = new Map<number, string[]>();
  const border = new Map<number, string[]>();
  const noise: string[] = [];
  screen.forEach((p, i) => {
    const l = labels[i];
    if (l < 0) {
      noise.push(circle(p, 1.5 * size));
      return;
    }
    const kind = kinds ? kinds[i] : "core";
    const map = kind === "border" ? border : core;
    const list = map.get(l) ?? [];
    list.push(circle(p, (kind === "border" ? 2.2 : 3) * size));
    map.set(l, list);
  });
  const out = [`<path class="crowd-noise" d="${noise.join("")}"/>`];
  for (const [l, list] of core) out.push(`<path class="crowd-core c-${l % 8}" d="${list.join("")}"/>`);
  for (const [l, list] of border) out.push(`<path class="crowd-border c-${l % 8}" d="${list.join("")}"/>`);
  return out.join("");
}

/** The detector's lens: a ring of radius eps around one point, given as points on the plan. */
export function lensSvg(ring: Flat[], centre: Flat, count: number, needed: number) {
  const d = `M${ring.map(([x, y]) => `${fmt(x)} ${fmt(y)}`).join("L")}Z`;
  const ok = count >= needed;
  return `<path class="lens"${ok ? ' data-core=""' : ""} d="${d}"/><circle class="lens-dot" cx="${fmt(centre[0])}" cy="${fmt(centre[1])}" r="3.4"/><text class="lens-label" x="${fmt(centre[0] + 8)}" y="${fmt(centre[1] - 8)}">${count} inside${ok ? " · core" : ""}</text>`;
}

export function labelsSvg(labels: Array<{ at: Flat; text: string }>) {
  return labels.map(({ at, text }) => `<text class="map-label" x="${fmt(at[0])}" y="${fmt(at[1])}" text-anchor="middle">${text}</text>`).join("");
}
