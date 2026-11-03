import * as k from "../../iso/iso-kit";
import { frameAlong, solidOf } from "../../iso/lathe.mjs";
import type { Plan, Point3 } from "../../iso/iso-kit";

export const WIDTH = 760;
export const HEIGHT = 540;

export type Layout = "lone" | "jury" | "forest";

const SIDE = 320;
const GROUND: Plan = { x: -18, y: -18, w: SIDE + 36, d: SIDE + 36, r: 14 };
const GROUND_H = 12;
const PLINTH: Plan = { x: 150, y: SIDE + 34, w: 132, d: 60, r: 6 };
const PLINTH_H = 10;
const COLUMN = 24;
const COLUMN_MAX = 110;
const TALLEST = 200;

export const P = k.fitProjection(
  [...k.boxCorners(GROUND, -GROUND_H, 0), ...k.boxCorners(PLINTH, -PLINTH_H, COLUMN_MAX + 6), [SIDE / 2, SIDE / 2, TALLEST]],
  WIDTH,
  HEIGHT,
  { pad: 14, azimuth: 45, elevation: 30 },
);

const S = k.solidSvg;
const L = k.lineSvg;
const at = (point: Point3) => k.iso(point, P);

export interface Site {
  x: number;
  y: number;
  /** Spacing between neighbouring trees: the tree is drawn to fit it. */
  unit: number;
}

/** Tree sites, in planting order: back row first. */
export function sitesOf(layout: Layout): Site[] {
  if (layout === "lone") return [{ x: SIDE / 2, y: SIDE / 2, unit: 112 }];
  const rows = layout === "jury" ? 5 : 10;
  const across = SIDE / 10;
  const down = SIDE / rows;
  const out: Site[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < 10; col += 1) {
      const stagger = layout === "jury" && row % 2 ? across / 2 : 0;
      out.push({ x: across * (col + 0.5) + stagger - (layout === "jury" ? across / 4 : 0), y: down * (row + 0.5), unit: across * 1.02 });
    }
  }
  return out;
}

function ground() {
  const out = [`<path class="iso-halo" d="${k.haloOf(GROUND, -GROUND_H, GROUND_H, P)}"/>`];
  out.push(S(k.slabOf(GROUND, -GROUND_H, GROUND_H, P, 10, 2), { tone: "mid", className: "soil", inner: L(k.sideSeam(GROUND, -GROUND_H / 2, P, 10), { tone: "faint" }) }));
  out.push(S(k.slabOf(k.insetPlan(GROUND, 8), 0, 0.8, P, 10), { tone: "lo", className: "grass", crease: "none" }));
  out.push(k.faceTextSvg(k.topMatrix([GROUND.x + 12, GROUND.y + GROUND.d - 4], 0.8, P), "FIG 09 · JURY OF TREES", { size: 4.2, tone: "lo" }));
  out.push(`<path class="iso-halo" d="${k.haloOf(PLINTH, -PLINTH_H, PLINTH_H, P)}"/>`);
  out.push(S(k.slabOf(PLINTH, -PLINTH_H, PLINTH_H, P, 8, 1.4), { tone: "mid" }));
  out.push(k.faceTextSvg(k.topMatrix([PLINTH.x + 8, PLINTH.y + PLINTH.d - 6], 0.2, P), "TALLY", { size: 4.4, tone: "lo" }));
  return out.join("");
}

export const STATIC = ground();

const clamp = (value: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, value));

const drawn = new Map<string, string>();

/**
 * A conifer turned on a lathe: three skirts of foliage on a trunk. Its height
 * is the tree's depth (how many questions it asks); its spread grows with its
 * number of leaves.
 */
export function treeSvg(site: Site, depth: number, leaves: number, steps = 28) {
  const key = `${site.x},${site.y},${site.unit},${depth},${leaves},${steps}`;
  const cached = drawn.get(key);
  if (cached) return cached;
  const u = site.unit;
  const trunkH = u * 0.26;
  const crownH = u * (0.45 + 0.11 * depth);
  const radius = u * 0.42 * clamp(Math.sqrt(leaves / 20), 0.78, 1.22);
  const tier = crownH / 3;
  const profile: Array<[number, number]> = [
    [0, radius],
    [tier * 1.05, radius * 0.5],
    [tier * 1.05, radius * 0.78],
    [tier * 2.05, radius * 0.36],
    [tier * 2.05, radius * 0.56],
    [crownH, radius * 0.04],
  ];
  const out = S(k.cylinder(site.x, site.y, u * 0.07, 0.8, trunkH, P, 10), { tone: "lo", className: "trunk" }) + S(solidOf(profile, frameAlong([site.x, site.y, trunkH], [0, 0, 1]), P, { steps }), { tone: "lo", className: "crown" });
  drawn.set(key, out);
  return out;
}

export interface Shape {
  depth: number;
  leaves: number;
}

/**
 * The grove for one layout. Every tree is a <g data-tree="i"> whose crown
 * colour comes from its data-vote attribute, so a new patient only changes
 * attributes, never the drawing.
 */
export function groveSvg(layout: Layout, shapes: Shape[], capacity: number, sprout: number) {
  const sites = sitesOf(layout).slice(0, capacity);
  const order = sites.map((site, i) => ({ site, i })).sort((a, b) => k.depthOf([a.site.x, a.site.y, 0], P) - k.depthOf([b.site.x, b.site.y, 0], P));
  const out: string[] = [];
  for (const { site, i } of order) {
    if (i >= shapes.length) {
      out.push(L(k.ring(site.x, site.y, site.unit * 0.16, 0.9, P, 16), { tone: "faint" }));
      continue;
    }
    const { depth, leaves } = shapes[i];
    out.push(`<g class="grove-tree${i === sprout ? " sprout" : ""}" data-tree="${i}"><path class="tree-hit" d="${k.cylinder(site.x, site.y, site.unit * 0.42, 0, site.unit * (0.71 + 0.11 * depth), P, 10).fill}"/><path class="tree-pick" d="${k.ring(site.x, site.y, site.unit * 0.5, 0.9, P, 28)}"/>${treeSvg(site, depth, leaves, layout === "forest" ? 18 : layout === "jury" ? 24 : 48)}</g>`);
  }
  return out.join("");
}

/** Two columns on the plinth: votes for malignant and for benign, with a line at the votes needed to flag. */
export function tallySvg(malignant: number, total: number, needed: number) {
  if (!total) return "";
  const cy = PLINTH.y + PLINTH.d / 2 - 4;
  const columns: Array<{ x: number; count: number; vote: 0 | 1 }> = [
    { x: PLINTH.x + 44, count: malignant, vote: 0 },
    { x: PLINTH.x + 96, count: total - malignant, vote: 1 },
  ];
  const out: string[] = [];
  for (const column of columns) {
    const plan: Plan = { x: column.x - COLUMN / 2, y: cy - COLUMN / 2, w: COLUMN, d: COLUMN, r: 3 };
    out.push(L(k.planOutline(plan, 0.2, P, 4), { tone: "faint" }));
    const height = (column.count / total) * COLUMN_MAX;
    if (height > 0.5) out.push(S(k.slabOf(plan, 0, height, P, 4, 1), { tone: "lo", className: `tally vote-${column.vote}` }));
  }
  const lineZ = (needed / total) * COLUMN_MAX;
  const x0 = columns[0].x;
  const mark: Plan = { x: x0 - COLUMN / 2 - 5, y: cy - COLUMN / 2 - 5, w: COLUMN + 10, d: COLUMN + 10, r: 4 };
  out.push(L(k.planOutline(mark, lineZ, P, 4), { tone: "hi", dashed: true }));
  const [tx, ty] = at([mark.x, mark.y + mark.d, lineZ]);
  out.push(`<text class="tally-label" x="${(tx - 6).toFixed(1)}" y="${(ty + 4).toFixed(1)}" text-anchor="end">${needed} of ${total} to flag</text>`);
  return out.join("");
}
