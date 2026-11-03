import * as k from "../../iso/iso-kit";
import type { Flat, Plan, Point3 } from "../../iso/iso-kit";
import * as G from "../../iso/lathe.mjs";
import { CO2_MAX, CO2_MIN, ENGINE_MAX, ENGINE_MIN, ROD_LEFT, ROD_RIGHT, type Car, type Line, type Rod } from "./model";

export const WIDTH = 760;
export const HEIGHT = 540;

const PER_LITRE = 48;
const PER_GRAM = 0.55;
const BOARD_Z0 = 14;

export const X = (engine: number) => (engine - ENGINE_MIN) * PER_LITRE;
export const Z = (co2: number) => BOARD_Z0 + (co2 - CO2_MIN) * PER_GRAM;
export const gramsPerUnit = 1 / PER_GRAM;

export const FACE_Y = -2;
export const PLANE_Y = 5;
const PEG_TIP = 6.4;
const BOARD: Plan = { x: X(ENGINE_MIN) - 40, y: -10, w: X(ENGINE_MAX) - X(ENGINE_MIN) + 66, d: 8, r: 2 };
const BOARD_TOP = Z(CO2_MAX) + 10;
const BASE: Plan = { x: BOARD.x - 26, y: -30, w: BOARD.w + 52, d: 112, r: 9 };
const BASE_H = 12;
const FOOT_H = 6;
const POST_R = 3.2;
const POSTS = [X(ROD_LEFT), X(ROD_RIGHT)];
const SLIDER = 6.5;
const ROD_R = 2.1;
const GAUGE: [number, number] = [X(5.1), 44];
const GAUGE_R = 28;
export const GAUGE_Z = 2;
const GAUGE_H = 9;
const GAUGE_TOP = GAUGE_Z + GAUGE_H;
const RULER = { x: X(0.8), y: 66, w: X(7) - X(0.8) + 8, d: 9, r: 1 };

export const P = k.fitProjection(
  [...k.boxCorners(BASE, -BASE_H - FOOT_H, 0), ...k.boxCorners(BOARD, 0, BOARD_TOP), [POSTS[1], PLANE_Y, BOARD_TOP + 4]],
  WIDTH,
  HEIGHT,
  { pad: 14, azimuth: 74, elevation: 20 },
);

const at = (point: Point3) => k.iso(point, P);
const S = k.solidSvg;
const L = k.lineSvg;
const D = k.dotsSvg;
const byDepth = <T extends [number, number]>(points: T[]) => [...points].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));

function base() {
  const out = [`<path class="iso-halo" d="${k.haloOf(BASE, -BASE_H - FOOT_H, BASE_H, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(BASE, 26))) {
    out.push(S(k.cylinder(x, y, 8, -BASE_H - FOOT_H, 1.8, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 6.2, -BASE_H - FOOT_H + 1.8, FOOT_H - 1.8, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(BASE, -BASE_H, BASE_H, P, 9, 1.6), { tone: "mid", inner: L(k.sideSeam(BASE, -BASE_H / 2, P, 9), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(BASE, 5), 0, P, 9), { tone: "lo" }));
  const screws = k.corners(BASE, 11);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.4, 0, P, 18)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => at([x, y, 0])), { size: 0.55 }));
  const slot: Plan = { x: BOARD.x - 4, y: BOARD.y - 4, w: BOARD.w + 8, d: BOARD.d + 8, r: 2 };
  out.push(L(k.planOutline(slot, 0, P, 3), { tone: "lo" }));
  return out.join("");
}

function labelPlate() {
  const plate: Plan = { x: BASE.x + 22, y: 30, w: 78, d: 30, r: 2 };
  const out = [S(k.slabOf(plate, 0, 1, P, 3, 0.4), { tone: "lo" })];
  for (const [index, w] of [52, 40, 46].entries()) {
    out.push(L(k.lineOnTop([plate.x + 8, plate.y + 9 + index * 6], [plate.x + 8 + w, plate.y + 9 + index * 6], 1, P), { tone: index ? "faint" : "lo", free: true }));
  }
  out.push(D(k.corners(plate, 3).map(([x, y]) => at([x, y, 1])), { size: 0.45 }));
  out.push(k.faceTextSvg(k.topMatrix([plate.x + 8, plate.y + 29], 1, P), "FIG 01 · LEAST SQUARES", { size: 3.4, tone: "lo" }));
  return out.join("");
}

function ruler() {
  const out = [S(k.slabOf(RULER, 0, 1.2, P, 3, 0.4), { tone: "lo" })];
  const ticks = k.topTicks(X(1), X(7), PER_LITRE / 10, 10, RULER.y + 0.6, 1.2, [2.2, 4.4], P);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  for (let litre = 1; litre <= 7; litre += 1) {
    out.push(k.faceTextSvg(k.topMatrix([X(litre) - 1.6, RULER.y + 8.4], 1.2, P), String(litre), { size: 5.6, tone: "mid" }));
  }
  out.push(D([at([RULER.x + 3, RULER.y + 4.5, 1.2]), at([RULER.x + RULER.w - 3, RULER.y + 4.5, 1.2])], { size: 0.45 }));
  return out.join("");
}

function board() {
  const out = [S(k.slabOf(BOARD, 0, BOARD_TOP, P, 3, 0.8), { tone: "mid" })];
  const face = (x: number, z: number): Point3 => [x, FACE_Y, z];
  const left = BOARD.x + 4;
  const right = BOARD.x + BOARD.w - 4;
  for (let co2 = 100; co2 <= 400; co2 += 50) {
    out.push(L(k.segment(face(left + 18, Z(co2)), face(right, Z(co2)), P), { tone: "faint" }));
  }
  for (let litre = 1; litre <= 7; litre += 1) {
    out.push(L(k.segment(face(X(litre), BOARD_Z0 - 8), face(X(litre), BOARD_TOP - 4), P), { tone: "faint" }));
  }
  const ticks: string[] = [];
  const majors: string[] = [];
  for (let co2 = 100; co2 <= 400; co2 += 10) {
    const major = co2 % 50 === 0;
    (major ? majors : ticks).push(k.segment(face(left, Z(co2)), face(left + (major ? 7 : 3.6), Z(co2)), P));
  }
  out.push(L(k.segment(face(left, Z(100)), face(left, Z(400)), P), { tone: "lo" }));
  out.push(L(ticks.join(""), { tone: "lo" }), L(majors.join(""), { tone: "mid" }));
  for (let co2 = 100; co2 <= 400; co2 += 50) {
    out.push(k.faceTextSvg(k.sideMatrix([left + 8.5, FACE_Y], Z(co2) - 1.4, P, "left"), String(co2), { size: 5.4, tone: "mid" }));
  }
  const corners: Point3[] = [face(BOARD.x + 6, 6), face(BOARD.x + BOARD.w - 6, 6), face(BOARD.x + 6, BOARD_TOP - 6), face(BOARD.x + BOARD.w - 6, BOARD_TOP - 6)];
  out.push(D(corners.map(at), { size: 0.6, tone: "mid" }));
  out.push(k.faceTextSvg(k.sideMatrix([left + 1, FACE_Y], BOARD_TOP - 3, P, "left"), "CO₂ g/km", { size: 3.6, tone: "lo" }));
  out.push(k.faceTextSvg(k.sideMatrix([right - 1, FACE_Y], BOARD_Z0 - 4, P, "left"), "ENGINE L", { size: 3.6, tone: "lo", anchor: "end" }));
  return out.join("");
}

function posts() {
  const out: string[] = [];
  for (const x of POSTS) {
    out.push(S(k.cylinder(x, PLANE_Y, 6, 0, 3, P, 28), { tone: "mid" }));
    out.push(S(k.cylinder(x, PLANE_Y, POST_R, 3, BOARD_TOP - 3, P, 24), { tone: "mid", crease: "none" }));
    out.push(S(k.cylinder(x, PLANE_Y, POST_R + 0.8, BOARD_TOP, 2.4, P, 24), { tone: "mid" }));
    out.push(D([at([x, PLANE_Y, BOARD_TOP + 2.4])], { size: 0.5 }));
  }
  return out.join("");
}

function gauge() {
  const [x, y] = GAUGE;
  const out = [`<path class="iso-halo" d="${k.haloOf({ x: x - GAUGE_R, y: y - GAUGE_R, w: GAUGE_R * 2, d: GAUGE_R * 2, r: GAUGE_R }, GAUGE_Z, 0.1, P)}" style="filter:blur(4px)"/>`];
  out.push(S(k.cylinder(x, y, GAUGE_R + 2, 0, GAUGE_Z, P, 64), { tone: "lo" }));
  out.push(S(k.cylinder(x, y, GAUGE_R, GAUGE_Z, GAUGE_H, P, 72, 0.8), { tone: "hi", crease: "lo" }));
  out.push(L(k.knurl(x, y, GAUGE_R, GAUGE_TOP - 3.2, GAUGE_TOP, 90, P, 0.3), { tone: "lo" }));
  out.push(L(k.sideArc(x, y, GAUGE_R, GAUGE_TOP - 3.2, P, 40), { tone: "faint" }));
  out.push(L(k.ring(x, y, GAUGE_R - 2.4, GAUGE_TOP, P, 72), { tone: "lo" }));
  const ticks = k.radialTicks(x, y, GAUGE_R - 3, 40, 5, GAUGE_TOP, [1.8, 3.4], P, -GAUGE_SPAN / 2, GAUGE_SPAN);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  const zone = k.radialTicks(x, y, GAUGE_R - 7.4, 10, 100, GAUGE_TOP, [1.4, 1.4], P, -GAUGE_SPAN / 2, GAUGE_SPAN * 0.25);
  out.push(L(zone.minor, { tone: "green" }));
  out.push(k.faceTextSvg(k.topMatrix([x - 7, y + 9], GAUGE_TOP, P), "ENERGY", { size: 2.8, tone: "lo" }));
  out.push(S(k.slabOf({ x: x - 4, y: y - GAUGE_R - 9, w: 8, d: 8, r: 1.5 }, 0, 4, P, 3, 0.4), { tone: "mid" }));
  out.push(D([at([x, y - GAUGE_R - 5, 4])], { size: 0.5 }));
  return out.join("");
}

export const GAUGE_SPAN = Math.PI * 1.5;

export const FACE_CLIP = k.pathOf(
  ([
    [BOARD.x + 1, FACE_Y, 1],
    [BOARD.x + BOARD.w - 1, FACE_Y, 1],
    [BOARD.x + BOARD.w - 1, FACE_Y, BOARD_TOP - 1],
    [BOARD.x + 1, FACE_Y, BOARD_TOP - 1],
  ] as Point3[]).map(at),
  true,
);

export const STATIC_BACK = [base(), labelPlate(), ruler(), board(), posts()].join("");
export const STATIC_FRONT = gauge();

export const clampCo2 = (value: number) => Math.min(CO2_MAX - 6, Math.max(CO2_MIN + 6, value));

export function pegSvg(car: Car, style: "train" | "test" | "ghost" | "held") {
  const F = G.frameAlong([X(car.engine), FACE_Y, Z(car.co2)], [0, 1, 0]);
  if (style === "ghost") {
    return L(G.circleOf(F, 0, 3.2, P, 24), { tone: "lo", dotted: true });
  }
  const tone = style === "test" ? "mid" : "hi";
  const out = [
    S(G.ringBand(0, 1.2, 0, 4.2, F, P, { steps: 28 }), { tone: "lo" }),
    S(G.disc(1.2, PEG_TIP, 1.7, F, P, { steps: 24 }), { tone, crease: "none" }),
    S(G.disc(PEG_TIP, PEG_TIP + 1.4, 2.8, F, P, { steps: 28 }), { tone, lit: style === "held" }),
  ];
  if (style === "test") out.push(L(G.circleOf(F, PEG_TIP + 1.4, 1.4, P, 16) + G.circleOf(F, 0, 5.6, P, 32), { tone: "blue" }));
  return out.join("");
}

export function springSvg(x: number, from: number, to: number, stretch: number) {
  const turns = 9;
  const radius = 1.9;
  const lead = Math.min(3, Math.abs(to - from) / 4);
  const dir = Math.sign(to - from) || 1;
  const a = from + lead * dir;
  const b = to - lead * dir;
  const back: Flat[][] = [];
  const front: Flat[][] = [];
  let run: Flat[] = [];
  let facing: boolean | null = null;
  const view = k.towardViewer(P);
  const count = turns * 18;
  for (let i = 0; i <= count; i += 1) {
    const t = i / count;
    const angle = t * turns * Math.PI * 2;
    const dx = Math.cos(angle) * radius;
    const dy = Math.sin(angle) * radius;
    const near = dx * view[0] + dy * view[1] > 0;
    const point = at([x + dx, PLANE_Y + dy, a + (b - a) * t]);
    if (facing !== null && near !== facing) {
      run.push(point);
      (facing ? front : back).push(run);
      run = [];
    }
    run.push(point);
    facing = near;
  }
  if (run.length > 1 && facing !== null) (facing ? front : back).push(run);
  const tone = Math.abs(stretch) > 45 ? "red" : "hi";
  const leads = k.segment([x, PLANE_Y, from], [x, PLANE_Y, a], P) + k.segment([x, PLANE_Y, b], [x, PLANE_Y, to], P);
  return {
    back: L(back.map((points) => k.pathOf(points)).join(""), { tone: "lo" }),
    front: L(front.map((points) => k.pathOf(points)).join("") + leads, { tone }),
  };
}

export function rodZ(rod: Rod, engine: number) {
  const t = (engine - ROD_LEFT) / (ROD_RIGHT - ROD_LEFT);
  return Z(clampCo2(rod.left) * (1 - t) + clampCo2(rod.right) * t);
}

export function squaresSvg(rod: Rod, cars: Car[]) {
  const out: string[] = [];
  for (const car of cars) {
    const z0 = Z(car.co2);
    const z1 = rodZ(rod, car.engine);
    const side = Math.abs(z1 - z0);
    if (side < 0.5) continue;
    const x0 = X(car.engine);
    const corners: Point3[] = [
      [x0, FACE_Y, z0],
      [x0 + side, FACE_Y, z0],
      [x0 + side, FACE_Y, z1],
      [x0, FACE_Y, z1],
    ];
    out.push(`<path class="sb-square" d="${k.pathOf(corners.map(at), true)}"/>`);
  }
  return out.join("");
}

export function chalkSvg(line: Line) {
  const from: Point3 = [X(ROD_LEFT) + 8, FACE_Y, Z(clampCo2(line.w * ROD_LEFT + line.b))];
  const to: Point3 = [X(ROD_RIGHT) - 8, FACE_Y, Z(clampCo2(line.w * ROD_RIGHT + line.b))];
  return L(k.segment(from, to, P), { tone: "blue", dashed: true });
}

export function errorBarsSvg(rod: Rod, cars: Car[]) {
  return cars
    .map((car) => {
      const x = X(car.engine);
      return L(k.segment([x, PLANE_Y, Z(car.co2)], [x, PLANE_Y, rodZ(rod, car.engine)], P), { tone: "blue", dashed: true });
    })
    .join("");
}

export function machineSvg(rod: Rod, cars: Car[], held: { left: boolean; right: boolean }) {
  const springs = cars.map((car) => springSvg(X(car.engine), Z(car.co2) + (rodZ(rod, car.engine) > Z(car.co2) ? 2.8 : -2.8), rodZ(rod, car.engine), rodZ(rod, car.engine) - Z(car.co2)));
  const zl = rodZ(rod, ROD_LEFT);
  const zr = rodZ(rod, ROD_RIGHT);
  const from: Point3 = [POSTS[0] + SLIDER, PLANE_Y, zl + ((zr - zl) * SLIDER) / (POSTS[1] - POSTS[0])];
  const to: Point3 = [POSTS[1] - SLIDER, PLANE_Y, zr - ((zr - zl) * SLIDER) / (POSTS[1] - POSTS[0])];
  const axis: Point3 = [to[0] - from[0], 0, to[2] - from[2]];
  const length = Math.hypot(axis[0], axis[2]);
  const F = G.frameAlong(from, axis);
  const rod3 = S(G.solidOf([[0, ROD_R], [length, ROD_R]], F, P, { steps: 24 }), { tone: "hi", lit: true });
  const sleeves = cars
    .map((car) => {
      const s = ((X(car.engine) - from[0]) / axis[0]) * length;
      return S(G.ringBand(s - 1.6, s + 1.6, ROD_R, ROD_R + 1, F, P, { steps: 20 }), { tone: "mid" });
    })
    .join("");
  const slider = (x: number, z: number, active: boolean) => {
    const plan: Plan = { x: x - SLIDER, y: PLANE_Y - SLIDER, w: SLIDER * 2, d: SLIDER * 2, r: 1.6 };
    const knobF = G.frameAlong([x, PLANE_Y + SLIDER, z], [0, 1, 0]);
    return [
      S(k.slabOf(plan, z - 6, 12, P, 3, 0.6), { tone: active ? "hi" : "mid", lit: active, inner: L(k.sideSeam(plan, z, P, 3), { tone: "faint" }) }),
      S(G.disc(0, 2, 2, knobF, P, { steps: 20 }), { tone: "mid", crease: "none" }),
      S(G.disc(2, 5, 3.6, knobF, P, { steps: 28 }), { tone: active ? "hi" : "mid" }),
      D([at([x - SLIDER + 2, PLANE_Y + SLIDER - 2, z + 6]), at([x + SLIDER - 2, PLANE_Y + SLIDER - 2, z + 6])], { size: 0.45 }),
    ].join("");
  };
  return [springs.map((s) => s.back).join(""), springs.map((s) => s.front).join(""), rod3, sleeves, slider(POSTS[0], zl, held.left), slider(POSTS[1], zr, held.right)].join("");
}

export function needleSvg(fraction: number) {
  const [x, y] = GAUGE;
  const clamped = Math.min(1, Math.max(0, fraction));
  const angle = -GAUGE_SPAN / 2 + clamped * GAUGE_SPAN;
  const tip: [number, number] = [x + Math.sin(angle) * (GAUGE_R - 4), y - Math.cos(angle) * (GAUGE_R - 4)];
  const tail: [number, number] = [x - Math.sin(angle) * 4, y + Math.cos(angle) * 4];
  return [
    L(k.lineOnTop(tail, tip, GAUGE_TOP + 0.4, P), { tone: "lit", free: true }),
    S(k.cylinder(x, y, 1.6, GAUGE_TOP, 1, P, 16), { tone: "hi" }),
  ].join("");
}

export interface Pick {
  part: "left" | "right" | "both" | "peg";
  index?: number;
}

export function screenToRodX(sx: number) {
  const { sinA, cosA, k: scale } = k.cameraOf(P);
  return ((sx - P.origin[0]) / scale + PLANE_Y * cosA) / sinA;
}

export function screenDzToGrams(dsy: number) {
  const { cosE, k: scale } = k.cameraOf(P);
  return -dsy / (cosE * scale) / PER_GRAM;
}

export function pegScreen(car: Car) {
  return at([X(car.engine), PLANE_Y, Z(car.co2)]);
}

export const ROD_SPAN: [number, number] = [POSTS[0], POSTS[1]];
