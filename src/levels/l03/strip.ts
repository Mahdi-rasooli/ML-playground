import * as k from "../../iso/iso-kit";
import type { Point3 } from "../../iso/iso-kit";
import { FUEL_BOARD, P, X } from "../l01/board";
import type { Car } from "../l01/model";
import { MAX_DEGREE } from "./model";

const at = (point: Point3) => k.iso(point, P);
const S = k.solidSvg;
const L = k.lineSvg;

const DIAL: [number, number] = [X(2.7), 44];
const DIAL_R = 17;
const DIAL_H = 7;
const DIAL_SPAN = Math.PI * 1.5;
const angleOf = (degree: number) => -DIAL_SPAN / 2 + ((degree - 1) / (MAX_DEGREE - 1)) * DIAL_SPAN;

function dial() {
  const [x, y] = DIAL;
  const out = [`<path class="iso-halo" d="${k.haloOf({ x: x - DIAL_R, y: y - DIAL_R, w: DIAL_R * 2, d: DIAL_R * 2, r: DIAL_R }, 1, 0.1, P)}" style="filter:blur(4px)"/>`];
  out.push(S(k.cylinder(x, y, DIAL_R + 6, 0, 1.4, P, 64), { tone: "lo" }));
  const ticks = k.radialTicks(x, y, DIAL_R + 5, MAX_DEGREE, 1, 1.4, [2.4, 2.4], P, -DIAL_SPAN / 2, DIAL_SPAN * (1 + 1 / (MAX_DEGREE - 1)));
  out.push(L(ticks.major, { tone: "mid" }));
  for (let degree = 1; degree <= MAX_DEGREE; degree += 1) {
    const angle = angleOf(degree);
    const spot: [number, number] = [x + Math.sin(angle) * (DIAL_R + 9.5) - 1.3, y - Math.cos(angle) * (DIAL_R + 9.5) + 1.6];
    out.push(k.faceTextSvg(k.topMatrix(spot, 1.4, P), String(degree), { size: 4.2, tone: "mid" }));
  }
  out.push(S(k.cylinder(x, y, DIAL_R, 1.4, DIAL_H, P, 64, 0.7), { tone: "hi", crease: "lo" }));
  out.push(L(k.knurl(x, y, DIAL_R, 1.4, 1.4 + DIAL_H, 72, P, 0.3), { tone: "lo" }));
  out.push(L(k.ring(x, y, DIAL_R - 3, 1.4 + DIAL_H, P, 56), { tone: "faint" }));
  out.push(k.faceTextSvg(k.topMatrix([x - 7.5, y + DIAL_R + 15], 1.4, P), "DEGREE", { size: 3, tone: "lo" }));
  return out.join("");
}

export const DIAL_SVG = dial();

export function dialPointerSvg(degree: number) {
  const [x, y] = DIAL;
  const angle = angleOf(degree);
  const top = 1.4 + DIAL_H;
  const tip: [number, number] = [x + Math.sin(angle) * (DIAL_R - 2), y - Math.cos(angle) * (DIAL_R - 2)];
  const grip: [number, number] = [x - Math.sin(angle) * (DIAL_R - 6), y + Math.cos(angle) * (DIAL_R - 6)];
  return [L(k.lineOnTop(grip, tip, top, P), { tone: "lit", free: true }), k.dotsSvg([at([tip[0], tip[1], top])], { size: 1.2, tone: "hi" })].join("");
}

export function stripSvg(shape: (engine: number) => number, cars: Car[]) {
  return FUEL_BOARD.stripSvg(shape, cars.map((car) => ({ x: car.engine, y: car.co2 })));
}

export function testBarsSvg(shape: (engine: number) => number, tests: Car[]) {
  return FUEL_BOARD.barsSvg(shape, tests.map((car) => ({ x: car.engine, y: car.co2 })));
}
