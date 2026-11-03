import * as k from "../../iso/iso-kit";
import type { Flat, Point3 } from "../../iso/iso-kit";
import { P, PLANE_Y, X, Z, clampCo2, springSvg } from "../l01/board";
import { CO2_MAX, CO2_MIN, ROD_LEFT, ROD_RIGHT, type Car } from "../l01/model";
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

const LOW = CO2_MIN + 6;
const HIGH = CO2_MAX - 6;

export function stripSvg(shape: (engine: number) => number, cars: Car[]) {
  const samples: Flat[] = [];
  const count = 180;
  for (let i = 0; i <= count; i += 1) {
    const engine = ROD_LEFT + ((ROD_RIGHT - ROD_LEFT) * i) / count;
    const co2 = Math.min(CO2_MAX + 200, Math.max(CO2_MIN - 200, shape(engine)));
    samples.push(at([X(engine), PLANE_Y, Z(co2)]));
  }
  const d = k.pathOf(samples);
  const springs = cars.map((car) => {
    const top = Z(clampCo2(shape(car.engine)));
    const peg = Z(car.co2);
    return springSvg(X(car.engine), peg + (top > peg ? 2.8 : -2.8), top, top - peg);
  });
  const ends = [ROD_LEFT, ROD_RIGHT].map((engine) => {
    const z = Z(Math.min(HIGH, Math.max(LOW, shape(engine))));
    const plan = { x: X(engine) - 6.5, y: PLANE_Y - 6.5, w: 13, d: 13, r: 1.6 };
    return S(k.slabOf(plan, z - 6, 12, P, 3, 0.6), { tone: "mid", inner: L(k.sideSeam(plan, z, P, 3), { tone: "faint" }) });
  });
  return {
    springs: springs.map((s) => s.back).join("") + springs.map((s) => s.front).join(""),
    strip: `<path class="strip-outer" d="${d}"/><path class="strip-inner" d="${d}"/>`,
    ends: ends.join(""),
  };
}


export function testBarsSvg(shape: (engine: number) => number, tests: Car[]) {
  return tests
    .map((car) => {
      const x = X(car.engine);
      const top = Z(Math.min(CO2_MAX + 200, Math.max(CO2_MIN - 200, shape(car.engine))));
      return L(k.segment([x, PLANE_Y, Z(car.co2)], [x, PLANE_Y, top], P), { tone: "blue", dashed: true });
    })
    .join("");
}
