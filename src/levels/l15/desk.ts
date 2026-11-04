import * as k from "../../iso/iso-kit";
import type { Plan, Point3 } from "../../iso/iso-kit";

export const WIDTH = 760;
export const HEIGHT = 470;

export const CHANNELS = 19;
const PITCH = 34;
const W = CHANNELS * PITCH + 24;
const D = 230;
const DESK: Plan = { x: 0, y: 0, w: W, d: D, r: 10 };
const DESK_H = 22;
const TRAVEL = 120;
const ZERO_Y = 105;
const POT_Y = 30;
const LED_Y = 176;
/** Fader travel per unit of weight, in plan units. */
const PER_UNIT = 18;

export const P = k.fitProjection([...k.boxCorners(DESK, -DESK_H, 0), [W / 2, 0, 40]], WIDTH, HEIGHT, { pad: 14, azimuth: 90, elevation: 58 });

const S = k.solidSvg;
const L = k.lineSvg;
const at = (p: Point3) => k.iso(p, P);
const cx = (c: number) => 12 + PITCH * (c + 0.5);
const fmt = (v: number) => v.toFixed(1);

function desk() {
  const out = [`<path class="iso-halo" d="${k.haloOf(DESK, -DESK_H, DESK_H, P)}"/>`];
  out.push(S(k.slabOf(DESK, -DESK_H, DESK_H, P, 10, 2), { tone: "mid", inner: L(k.sideSeam(DESK, -DESK_H / 2, P, 10), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(DESK, 6), 0, P, 10), { tone: "lo" }));
  // The zero line across every channel, and the travel slots.
  out.push(L(k.lineOnTop([10, ZERO_Y], [W - 10, ZERO_Y], 0, P), { tone: "lo", dashed: true }));
  for (let c = 0; c < CHANNELS; c += 1) {
    const slot: Plan = { x: cx(c) - 2.5, y: ZERO_Y - TRAVEL / 2, w: 5, d: TRAVEL, r: 2.5 };
    out.push(S(k.slabOf(slot, -0.6, 0.6, P, 4), { tone: "lo", className: "slot", crease: "none" }));
    for (const dy of [-TRAVEL / 2, -TRAVEL / 4, TRAVEL / 4, TRAVEL / 2]) out.push(L(k.lineOnTop([cx(c) - 9, ZERO_Y + dy], [cx(c) - 5, ZERO_Y + dy], 0, P), { tone: "faint" }));
  }
  out.push(k.faceTextSvg(k.topMatrix([14, 12], 0, P), "FIG 15 · TASTE MIXING DESK", { size: 6, tone: "lo" }));
  return out.join("");
}

export const STATIC = desk();

/** Genre names along the front of the desk, turned to run front to back. */
export function labelsSvg(names: string[], lit: Set<number>) {
  return names
    .map((name, c) => {
      const [x, y] = at([cx(c), LED_Y + 12, 0]);
      return `<text class="desk-label"${lit.has(c) ? " data-lit" : ""} transform="translate(${fmt(x)} ${fmt(y)}) rotate(58)">${name}</text>`;
    })
    .join("");
}

/**
 * Each channel: a fader cap at its weight (pushed away from you when the genre
 * counts for a movie, pulled toward you when it counts against), a rarity pot
 * behind it as tall as the genre's IDF weight when rarity is on, and an LED
 * that lights for the genres of the movie just played.
 */
export function channelsSvg(weights: number[], idf: number[] | null, lit: Set<number>) {
  const out: string[] = [];
  for (let c = 0; c < CHANNELS; c += 1) {
    if (idf) {
      const h = idf[c] * 3.2;
      out.push(S(k.cylinder(cx(c), POT_Y, 8, 0, h, P, 20, 1), { tone: "lo", className: "pot" }));
      out.push(k.faceTextSvg(k.topMatrix([cx(c) - 6, POT_Y + 2.6], h, P), idf[c].toFixed(1), { size: 5.4, tone: "hi" }));
    } else {
      out.push(L(k.ring(cx(c), POT_Y, 6, 0.2, P, 16), { tone: "faint" }));
    }
  }
  for (let c = 0; c < CHANNELS; c += 1) {
    const offset = Math.max(-TRAVEL / 2, Math.min(TRAVEL / 2, weights[c] * PER_UNIT));
    const y = ZERO_Y - offset;
    const cap: Plan = { x: cx(c) - 11, y: y - 6, w: 22, d: 12, r: 2 };
    const tone = weights[c] > 1e-9 ? "up" : weights[c] < -1e-9 ? "down" : "zero";
    out.push(S(k.slabOf(cap, 0, 9, P, 4, 1), { tone: "hi", className: `cap ${tone}`, inner: L(k.lineOnTop([cap.x + 3, y], [cap.x + cap.w - 3, y], 9, P), { tone: "lo" }) }));
    const [lx, ly] = at([cx(c), LED_Y, 0.6]);
    out.push(`<circle class="led"${lit.has(c) ? " data-lit" : ""} cx="${fmt(lx)}" cy="${fmt(ly)}" r="3"/>`);
  }
  return out.join("");
}
