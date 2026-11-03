import * as k from "../iso/iso-kit";
import type { Flat, Plan, Point3 } from "../iso/iso-kit";
import * as G from "../iso/lathe.mjs";

export interface Axis {
  min: number;
  max: number;
  majors: number[];
  minor: number;
  label: string;
  format?: (value: number) => string;
}

export interface PegboardSpec {
  x: Axis;
  y: Axis;
  plate: string;
  gauge: string;
  gaugeAt?: number;
  hot: number;
  peg?: number;
}

export interface Pt {
  x: number;
  y: number;
}

export interface Rod {
  left: number;
  right: number;
}

export type PegStyle = "train" | "test" | "ghost" | "held" | "mystery";

export const WIDTH = 760;
export const HEIGHT = 540;
export const FACE_Y = -2;
export const PLANE_Y = 5;
export const GAUGE_Z = 2;
export const GAUGE_SPAN = Math.PI * 1.5;

const SPAN_X = 312;
const SPAN_Z = 187;
const BOARD_Z0 = 14;
const PEG_TIP = 6.4;
const BASE_H = 12;
const FOOT_H = 6;
const POST_R = 3.2;
const SLIDER = 6.5;
const ROD_R = 2.1;
const GAUGE_R = 28;
const GAUGE_H = 9;
const GAUGE_TOP = GAUGE_Z + GAUGE_H;

export type Pegboard = ReturnType<typeof makePegboard>;

export function makePegboard(spec: PegboardSpec) {
  const { x: ax, y: ay } = spec;
  const perX = SPAN_X / (ax.max - ax.min);
  const perY = SPAN_Z / (ay.max - ay.min);
  const X = (value: number) => (value - ax.min) * perX;
  const Z = (value: number) => BOARD_Z0 + (value - ay.min) * perY;
  const margin = (ay.max - ay.min) * 0.0176;
  const clampY = (value: number) => Math.min(ay.max - margin, Math.max(ay.min + margin, value));
  const formatX = ax.format ?? String;
  const formatY = ay.format ?? String;
  const PEG = spec.peg ?? 1;

  const BOARD: Plan = { x: -40, y: -10, w: SPAN_X + 66, d: 8, r: 2 };
  const BOARD_TOP = Z(ay.max) + 10;
  const BASE: Plan = { x: BOARD.x - 26, y: -30, w: BOARD.w + 52, d: 112, r: 9 };
  const POSTS = [X(ax.min), X(ax.max)];
  const GAUGE: [number, number] = [SPAN_X * (spec.gaugeAt ?? 0.708), 44];
  const firstMajor = ax.majors[0];
  const lastMajor = ax.majors[ax.majors.length - 1];
  const RULER: Plan = { x: X(firstMajor) - 9.6, y: 66, w: X(lastMajor) - X(firstMajor) + 17.6, d: 9, r: 1 };

  const P = k.fitProjection(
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
    out.push(k.faceTextSvg(k.topMatrix([plate.x + 8, plate.y + 29], 1, P), spec.plate, { size: 3.4, tone: "lo" }));
    return out.join("");
  }

  function ruler() {
    const out = [S(k.slabOf(RULER, 0, 1.2, P, 3, 0.4), { tone: "lo" })];
    const every = Math.round((ax.majors[1] - ax.majors[0]) / ax.minor);
    const ticks = k.topTicks(X(firstMajor), X(lastMajor), ax.minor * perX, every, RULER.y + 0.6, 1.2, [2.2, 4.4], P);
    out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
    for (const value of ax.majors) {
      out.push(k.faceTextSvg(k.topMatrix([X(value), RULER.y + 8.4], 1.2, P), formatX(value), { size: 5.6, tone: "mid", anchor: "middle" }));
    }
    out.push(D([at([RULER.x + 3, RULER.y + 4.5, 1.2]), at([RULER.x + RULER.w - 3, RULER.y + 4.5, 1.2])], { size: 0.45 }));
    return out.join("");
  }

  function board() {
    const out = [S(k.slabOf(BOARD, 0, BOARD_TOP, P, 3, 0.8), { tone: "mid" })];
    const face = (x: number, z: number): Point3 => [x, FACE_Y, z];
    const left = BOARD.x + 4;
    const right = BOARD.x + BOARD.w - 4;
    for (const value of ay.majors) out.push(L(k.segment(face(left + 18, Z(value)), face(right, Z(value)), P), { tone: "faint" }));
    for (const value of ax.majors) out.push(L(k.segment(face(X(value), BOARD_Z0 - 8), face(X(value), BOARD_TOP - 4), P), { tone: "faint" }));
    const ticks: string[] = [];
    const majors: string[] = [];
    const first = ay.majors[0];
    const last = ay.majors[ay.majors.length - 1];
    const count = Math.round((last - first) / ay.minor);
    for (let i = 0; i <= count; i += 1) {
      const value = first + i * ay.minor;
      const major = ay.majors.some((m) => Math.abs(m - value) < ay.minor / 100);
      (major ? majors : ticks).push(k.segment(face(left, Z(value)), face(left + (major ? 7 : 3.6), Z(value)), P));
    }
    out.push(L(k.segment(face(left, Z(first)), face(left, Z(last)), P), { tone: "lo" }));
    out.push(L(ticks.join(""), { tone: "lo" }), L(majors.join(""), { tone: "mid" }));
    for (const value of ay.majors) out.push(k.faceTextSvg(k.sideMatrix([left + 8.5, FACE_Y], Z(value) - 1.4, P, "left"), formatY(value), { size: 5.4, tone: "mid" }));
    const corners: Point3[] = [face(BOARD.x + 6, 6), face(BOARD.x + BOARD.w - 6, 6), face(BOARD.x + 6, BOARD_TOP - 6), face(BOARD.x + BOARD.w - 6, BOARD_TOP - 6)];
    out.push(D(corners.map(at), { size: 0.6, tone: "mid" }));
    out.push(k.faceTextSvg(k.sideMatrix([left + 1, FACE_Y], BOARD_TOP - 3, P, "left"), ay.label, { size: 3.6, tone: "lo" }));
    out.push(k.faceTextSvg(k.sideMatrix([right - 1, FACE_Y], BOARD_Z0 - 4, P, "left"), ax.label, { size: 3.6, tone: "lo", anchor: "end" }));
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
    out.push(k.faceTextSvg(k.topMatrix([x, y + 9], GAUGE_TOP, P), spec.gauge, { size: 2.8, tone: "lo", anchor: "middle" }));
    out.push(S(k.slabOf({ x: x - 4, y: y - GAUGE_R - 9, w: 8, d: 8, r: 1.5 }, 0, 4, P, 3, 0.4), { tone: "mid" }));
    out.push(D([at([x, y - GAUGE_R - 5, 4])], { size: 0.5 }));
    return out.join("");
  }

  const FACE_CLIP = k.pathOf(
    ([
      [BOARD.x + 1, FACE_Y, 1],
      [BOARD.x + BOARD.w - 1, FACE_Y, 1],
      [BOARD.x + BOARD.w - 1, FACE_Y, BOARD_TOP - 1],
      [BOARD.x + 1, FACE_Y, BOARD_TOP - 1],
    ] as Point3[]).map(at),
    true,
  );

  function pegSvg(point: Pt, style: PegStyle) {
    const F = G.frameAlong([X(point.x), FACE_Y, Z(point.y)], [0, 1, 0]);
    const r = PEG;
    if (style === "ghost") return L(G.circleOf(F, 0, 3.2 * r, P, 24), { tone: "lo", dotted: true });
    const tone = style === "test" || style === "mystery" ? "mid" : "hi";
    const out = [
      S(G.ringBand(0, 1.2, 0, 4.2 * r, F, P, { steps: 28 }), { tone: "lo" }),
      S(G.disc(1.2, PEG_TIP, 1.7 * r, F, P, { steps: 24 }), { tone, crease: "none" }),
      S(G.disc(PEG_TIP, PEG_TIP + 1.4, 2.8 * r, F, P, { steps: 28 }), { tone, lit: style === "held" }),
    ];
    if (style === "test") out.push(L(G.circleOf(F, PEG_TIP + 1.4, 1.4 * r, P, 16) + G.circleOf(F, 0, 5.6 * r, P, 32), { tone: "blue" }));
    if (style === "mystery") out.push(L(G.circleOf(F, PEG_TIP + 1.4, 1.4 * r, P, 16) + G.circleOf(F, 0, 5.6 * r, P, 32), { tone: "red" }));
    return out.join("");
  }

  function springSvg(x: number, from: number, to: number, stretch: number) {
    const turns = 9;
    const radius = 1.9 * PEG;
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
    const tone = Math.abs(stretch) > spec.hot ? "red" : "hi";
    const leads = k.segment([x, PLANE_Y, from], [x, PLANE_Y, a], P) + k.segment([x, PLANE_Y, b], [x, PLANE_Y, to], P);
    return {
      back: L(back.map((points) => k.pathOf(points)).join(""), { tone: "lo" }),
      front: L(front.map((points) => k.pathOf(points)).join("") + leads, { tone }),
    };
  }

  const springTo = (point: Pt, value: number) => {
    const top = Z(clampY(value));
    const peg = Z(point.y);
    return springSvg(X(point.x), peg + (top > peg ? 2.8 : -2.8), top, value - point.y);
  };

  const rodAt = (rod: Rod, x: number) => {
    const t = (x - ax.min) / (ax.max - ax.min);
    return clampY(rod.left) * (1 - t) + clampY(rod.right) * t;
  };

  function squaresSvg(rod: Rod, points: Pt[]) {
    const out: string[] = [];
    for (const point of points) {
      const z0 = Z(point.y);
      const z1 = Z(rodAt(rod, point.x));
      const side = Math.abs(z1 - z0);
      if (side < 0.5) continue;
      const x0 = X(point.x);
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

  function chalkSvg(rod: Rod) {
    const from: Point3 = [X(ax.min) + 8, FACE_Y, Z(rodAt(rod, ax.min + 8 / perX))];
    const to: Point3 = [X(ax.max) - 8, FACE_Y, Z(rodAt(rod, ax.max - 8 / perX))];
    return L(k.segment(from, to, P), { tone: "blue", dashed: true });
  }

  function barsSvg(value: (x: number) => number, points: Pt[]) {
    const reach = (ay.max - ay.min) * 1.2;
    return points
      .map((point) => {
        const x = X(point.x);
        const top = Z(Math.min(ay.max + reach, Math.max(ay.min - reach, value(point.x))));
        return L(k.segment([x, PLANE_Y, Z(point.y)], [x, PLANE_Y, top], P), { tone: "blue", dashed: true });
      })
      .join("");
  }

  function sliderSvg(x: number, z: number, active: boolean) {
    const plan: Plan = { x: x - SLIDER, y: PLANE_Y - SLIDER, w: SLIDER * 2, d: SLIDER * 2, r: 1.6 };
    const knobF = G.frameAlong([x, PLANE_Y + SLIDER, z], [0, 1, 0]);
    return [
      S(k.slabOf(plan, z - 6, 12, P, 3, 0.6), { tone: active ? "hi" : "mid", lit: active, inner: L(k.sideSeam(plan, z, P, 3), { tone: "faint" }) }),
      S(G.disc(0, 2, 2, knobF, P, { steps: 20 }), { tone: "mid", crease: "none" }),
      S(G.disc(2, 5, 3.6, knobF, P, { steps: 28 }), { tone: active ? "hi" : "mid" }),
      D([at([x - SLIDER + 2, PLANE_Y + SLIDER - 2, z + 6]), at([x + SLIDER - 2, PLANE_Y + SLIDER - 2, z + 6])], { size: 0.45 }),
    ].join("");
  }

  function machineSvg(rod: Rod, points: Pt[], held: { left: boolean; right: boolean }) {
    const springs = points.map((point) => springTo(point, rodAt(rod, point.x)));
    const zl = Z(clampY(rod.left));
    const zr = Z(clampY(rod.right));
    const from: Point3 = [POSTS[0] + SLIDER, PLANE_Y, zl + ((zr - zl) * SLIDER) / (POSTS[1] - POSTS[0])];
    const to: Point3 = [POSTS[1] - SLIDER, PLANE_Y, zr - ((zr - zl) * SLIDER) / (POSTS[1] - POSTS[0])];
    const axis: Point3 = [to[0] - from[0], 0, to[2] - from[2]];
    const length = Math.hypot(axis[0], axis[2]);
    const F = G.frameAlong(from, axis);
    const rod3 = S(G.solidOf([[0, ROD_R], [length, ROD_R]], F, P, { steps: 24 }), { tone: "hi", lit: true });
    const sleeves = points
      .map((point) => {
        const s = ((X(point.x) - from[0]) / axis[0]) * length;
        return S(G.ringBand(s - 1.6, s + 1.6, ROD_R, ROD_R + 1, F, P, { steps: 20 }), { tone: "mid" });
      })
      .join("");
    return [springs.map((s) => s.back).join(""), springs.map((s) => s.front).join(""), rod3, sleeves, sliderSvg(POSTS[0], zl, held.left), sliderSvg(POSTS[1], zr, held.right)].join("");
  }

  function stripSvg(shape: (x: number) => number, points: Pt[], until = ax.max) {
    const reach = (ay.max - ay.min) * 1.2;
    const samples: Flat[] = [];
    const count = 180;
    for (let i = 0; i <= count; i += 1) {
      const x = ax.min + ((until - ax.min) * i) / count;
      samples.push(at([X(x), PLANE_Y, Z(Math.min(ay.max + reach, Math.max(ay.min - reach, shape(x))))]));
    }
    const d = k.pathOf(samples);
    const springs = points.map((point) => springTo(point, shape(point.x)));
    const ends = (until < ax.max ? [ax.min] : [ax.min, ax.max]).map((x) => {
      const z = Z(clampY(shape(x)));
      const plan = { x: X(x) - 6.5, y: PLANE_Y - 6.5, w: 13, d: 13, r: 1.6 };
      return S(k.slabOf(plan, z - 6, 12, P, 3, 0.6), { tone: "mid", inner: L(k.sideSeam(plan, z, P, 3), { tone: "faint" }) });
    });
    return {
      springs: springs.map((s) => s.back).join("") + springs.map((s) => s.front).join(""),
      strip: `<path class="strip-outer" d="${d}"/><path class="strip-inner" d="${d}"/>`,
      ends: ends.join(""),
    };
  }

  function needleSvg(fraction: number) {
    const [x, y] = GAUGE;
    const clamped = Math.min(1, Math.max(0, fraction));
    const angle = -GAUGE_SPAN / 2 + clamped * GAUGE_SPAN;
    const tip: [number, number] = [x + Math.sin(angle) * (GAUGE_R - 4), y - Math.cos(angle) * (GAUGE_R - 4)];
    const tail: [number, number] = [x - Math.sin(angle) * 4, y + Math.cos(angle) * 4];
    return [L(k.lineOnTop(tail, tip, GAUGE_TOP + 0.4, P), { tone: "lit", free: true }), S(k.cylinder(x, y, 1.6, GAUGE_TOP, 1, P, 16), { tone: "hi" })].join("");
  }

  const screenToX = (sx: number) => {
    const { sinA, cosA, k: scale } = k.cameraOf(P);
    return (((sx - P.origin[0]) / scale + PLANE_Y * cosA) / sinA) / perX + ax.min;
  };

  const screenDyToY = (dsy: number) => {
    const { cosE, k: scale } = k.cameraOf(P);
    return -dsy / (cosE * scale) / perY;
  };

  const pegScreen = (point: Pt) => at([X(point.x), PLANE_Y, Z(point.y)]);

  function markSvg(x: number, tone: "lit" | "blue" | "red" | "green", label?: string, drop = 0) {
    const top = Z(ay.max) + 4;
    const out = [L(k.segment([X(x), FACE_Y, Z(ay.min) - 4], [X(x), FACE_Y, top], P), { tone, dashed: true })];
    if (label) out.push(k.faceTextSvg(k.sideMatrix([X(x) + 3, FACE_Y], top - 6 - drop, P, "left"), label, { size: 5, tone: "hi" }));
    return out.join("");
  }

  function bandSvg(from: number, to: number, className: string) {
    const corners: Point3[] = [
      [X(ax.min), FACE_Y, Z(from)],
      [X(ax.max), FACE_Y, Z(from)],
      [X(ax.max), FACE_Y, Z(to)],
      [X(ax.min), FACE_Y, Z(to)],
    ];
    return `<path class="${className}" d="${k.pathOf(corners.map(at), true)}"/>`;
  }

  return {
    spec,
    P,
    X,
    Z,
    clampY,
    STATIC_BACK: [base(), labelPlate(), ruler(), board(), posts()].join(""),
    STATIC_FRONT: gauge(),
    FACE_CLIP,
    pegSvg,
    springSvg,
    rodAt,
    squaresSvg,
    chalkSvg,
    barsSvg,
    machineSvg,
    stripSvg,
    needleSvg,
    screenToX,
    screenDyToY,
    pegScreen,
    markSvg,
    bandSvg,
  };
}
