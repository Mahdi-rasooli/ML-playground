import * as k from "../../iso/iso-kit";
import type { Plan, Point3 } from "../../iso/iso-kit";

export const WIDTH = 760;
export const HEIGHT = 420;

const COL = 26;
const GAP = 6;
const CARD_W = 5 * COL + 6 * GAP;
const CARD_D = 54;
const CARD_H = 6;
const RISE = 13;
const LEFT: Plan = { x: 0, y: 0, w: CARD_W, d: CARD_D, r: 6 };
const RIGHT: Plan = { x: CARD_W + 150, y: 0, w: CARD_W, d: CARD_D, r: 6 };
const DIAL = { x: CARD_W + 75, y: CARD_D / 2 + 6, r: 52 };
const TABLE: Plan = { x: -24, y: -60, w: RIGHT.x + CARD_W + 48, d: CARD_D + 130, r: 12 };

export const P = k.fitProjection([...k.boxCorners(TABLE, -12, 0), [CARD_W / 2, 0, 5 * RISE + CARD_H + 10]], WIDTH, HEIGHT, { pad: 14, azimuth: 90, elevation: 40 });

const S = k.solidSvg;
const L = k.lineSvg;
const at = (p: Point3) => k.iso(p, P);
const fmt = (v: number) => v.toFixed(1);
const SHORT = ["B. Club", "Toy St.", "Jumanji", "Pulp F.", "Akira"];

function table() {
  const out = [`<path class="iso-halo" d="${k.haloOf(TABLE, -12, 12, P)}"/>`];
  out.push(S(k.slabOf(TABLE, -12, 12, P, 10, 1.6), { tone: "mid", inner: L(k.sideSeam(TABLE, -6, P, 10), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(TABLE, 8), 0, P, 10), { tone: "lo" }));
  out.push(k.faceTextSvg(k.topMatrix([TABLE.x + 14, TABLE.y + 16], 0, P), "FIG 16 · TASTE TWINS", { size: 5, tone: "lo" }));
  // The match meter: a dial lying on the table, from -1 on the left to +1 on the right.
  out.push(S(k.cylinder(DIAL.x, DIAL.y, DIAL.r + 6, 0, 4, P, 48, 1), { tone: "mid" }));
  const ticks = k.radialTicks(DIAL.x, DIAL.y, DIAL.r - 2, 20, 5, 4, [4, 9], P, -Math.PI / 2, Math.PI);
  out.push(L(ticks.minor, { tone: "faint" }), L(ticks.major, { tone: "lo" }));
  for (const [v, text] of [[-1, "−1"], [0, "0"], [1, "+1"]] as const) {
    const a = Math.PI + ((v + 1) / 2) * Math.PI;
    const [x, y] = at([DIAL.x + Math.cos(a) * (DIAL.r - 18), DIAL.y + Math.sin(a) * (DIAL.r - 18), 4]);
    out.push(`<text class="dial-label" x="${fmt(x)}" y="${fmt(y + 3)}" text-anchor="middle">${text}</text>`);
  }
  return out.join("");
}

export const STATIC = table();

function card(plan: Plan, ratings: Array<number | null>, kind: "you" | "them", name: string, ghost: Array<number | null> | null) {
  const out = [S(k.slabOf(plan, 0, CARD_H, P, 6, 1), { tone: "mid", className: `card ${kind}` })];
  const cols = ratings.map((r, i) => ({ r, i, x: plan.x + GAP + i * (COL + GAP) }));
  for (const { r, i, x } of cols) {
    const base: Plan = { x, y: plan.y + 14, w: COL, d: COL, r: 3 };
    if (r === null) {
      out.push(L(k.planOutline(base, CARD_H + 0.2, P, 4), { tone: "lo", dashed: true }));
    } else {
      out.push(S(k.slabOf(base, CARD_H, r * RISE, P, 4, 1), { tone: "hi", className: `rating ${kind}` }));
      const [tx, ty] = at([x + COL / 2, base.y, CARD_H + r * RISE]);
      out.push(`<text class="rating-label" x="${fmt(tx)}" y="${fmt(ty - 5)}" text-anchor="middle">${r}</text>`);
    }
    if (ghost && ghost[i] !== null) out.push(L(k.planOutline(base, CARD_H + (ghost[i] as number) * RISE, P, 4), { tone: "hi", dashed: true }));
    const [lx, ly] = at([x + COL / 2, plan.y + plan.d, CARD_H]);
    out.push(`<text class="card-movie" x="${fmt(lx)}" y="${fmt(ly + 14)}" text-anchor="middle">${SHORT[i]}</text>`);
  }
  const [nx, ny] = at([plan.x + plan.w / 2, plan.y + plan.d + 26, 0]);
  out.push(`<text class="card-name" x="${fmt(nx)}" y="${fmt(ny + 12)}" text-anchor="middle">${name}</text>`);
  return out.join("");
}

/** Your card, the stranger's card (with your ratings as dashed outlines on it), and the meter's needle at their similarity. */
export function sceneSvg(you: Array<number | null>, them: Array<number | null> | null, themName: string, sim: number | null) {
  const out = [card(LEFT, you, "you", "You", null), them ? card(RIGHT, them, "them", themName, you) : L(k.planOutline(RIGHT, 0.3, P, 6), { tone: "faint", dashed: true })];
  if (sim !== null) {
    const a = Math.PI + ((Math.max(-1, Math.min(1, sim)) + 1) / 2) * Math.PI;
    const tip: Point3 = [DIAL.x + Math.cos(a) * (DIAL.r - 6), DIAL.y + Math.sin(a) * (DIAL.r - 6), 5];
    out.push(L(k.segment([DIAL.x, DIAL.y, 5], tip, P), { tone: sim > 0.8 ? "green" : sim < 0 ? "red" : "hi", className: "needle" }));
    const [cx, cy] = at([DIAL.x, DIAL.y, 5]);
    out.push(`<circle class="needle-hub" cx="${fmt(cx)}" cy="${fmt(cy)}" r="4"/>`);
    const [vx, vy] = at([DIAL.x, DIAL.y + DIAL.r + 18, 0]);
    out.push(`<text class="dial-value" x="${fmt(vx)}" y="${fmt(vy + 8)}" text-anchor="middle">${sim.toFixed(2)}</text>`);
  }
  return out.join("");
}
