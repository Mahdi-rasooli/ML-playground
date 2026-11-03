import * as k from "../../iso/iso-kit";
import type { Flat, Plan, Point3 } from "../../iso/iso-kit";
import { DRUGS, FEATURE_TEXT, entropy, leaves, pathTo, reach, type Patient, type Tree } from "./model";

export const WIDTH = 760;
export const HEIGHT = 600;

const SPAN = 440;
const BOARD: Plan = { x: -SPAN / 2 - 24, y: -10, w: SPAN + 48, d: 10, r: 2 };
const BOARD_TOP = 330;
const BASE: Plan = { x: BOARD.x - 22, y: -32, w: BOARD.w + 44, d: 96, r: 9 };
const BASE_H = 12;
const FOOT_H = 6;
const FACE = 0;
const OUT = 9;
const TREE_TOP = 290;
const BIN_TOP_MIN = 30;
const MARBLE = 4.2;

export const P = k.fitProjection(
  [...k.boxCorners(BASE, -BASE_H - FOOT_H, 0), ...k.boxCorners(BOARD, 0, BOARD_TOP + 22)],
  WIDTH,
  HEIGHT,
  { pad: 14, azimuth: 76, elevation: 18 },
);

const at = (point: Point3) => k.iso(point, P);
const S = k.solidSvg;
const L = k.lineSvg;
const D = k.dotsSvg;

function frame() {
  const out = [`<path class="iso-halo" d="${k.haloOf(BASE, -BASE_H - FOOT_H, BASE_H, P)}"/>`];
  const feet = k.corners(BASE, 26).sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
  for (const [x, y] of feet) {
    out.push(S(k.cylinder(x, y, 8, -BASE_H - FOOT_H, 1.8, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 6.2, -BASE_H - FOOT_H + 1.8, FOOT_H - 1.8, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(BASE, -BASE_H, BASE_H, P, 9, 1.6), { tone: "mid", inner: L(k.sideSeam(BASE, -BASE_H / 2, P, 9), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(BASE, 5), 0, P, 9), { tone: "lo" }));
  out.push(D(k.corners(BASE, 11).map(([x, y]) => at([x, y, 0])), { size: 0.55 }));
  out.push(S(k.slabOf(BOARD, 0, BOARD_TOP, P, 3, 0.8), { tone: "mid" }));
  const face = (x: number, z: number): Point3 => [x, FACE, z];
  out.push(D([face(BOARD.x + 6, 6), face(BOARD.x + BOARD.w - 6, 6), face(BOARD.x + 6, BOARD_TOP - 6), face(BOARD.x + BOARD.w - 6, BOARD_TOP - 6)].map(at), { size: 0.6, tone: "mid" }));
  const hopper: Plan = { x: -26, y: FACE, w: 52, d: 14, r: 2 };
  out.push(S(k.slabOf(hopper, BOARD_TOP - 8, 22, P, 3, 0.6), { tone: "mid", inner: L(k.sideSeam(hopper, BOARD_TOP + 4, P, 3), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(hopper, 3), BOARD_TOP + 14, P, 3), { tone: "lo" }));
  out.push(k.faceTextSvg(k.sideMatrix([0, FACE + 14], BOARD_TOP + 2, P, "left"), "PATIENTS", { size: 5, tone: "mid", anchor: "middle" }));
  out.push(k.faceTextSvg(k.sideMatrix([BOARD.x + 8, FACE], 16, P, "left"), "FIG 06 · SORTING MACHINE", { size: 3.4, tone: "lo" }));
  return out.join("");
}

export const STATIC = frame();

export interface Layout {
  nodes: Record<number, { x: number; z: number; depth: number }>;
  bins: Record<number, { x: number; width: number }>;
  binTop: number;
  maxDepth: number;
}

export function layout(tree: Tree, patients: Patient[]): Layout {
  const order: number[] = [];
  const depthOf: Record<number, number> = {};
  const walk = (id: number, depth: number) => {
    depthOf[id] = depth;
    const node = tree[id];
    if (!node.question) {
      order.push(id);
      return;
    }
    walk(node.yes!, depth + 1);
    walk(node.no!, depth + 1);
  };
  walk(0, 0);
  const slot = SPAN / order.length;
  const binWidth = Math.min(96, slot - 8);
  const cols = Math.max(2, Math.floor((binWidth - 4) / MARBLE));
  const tallest = Math.max(...order.map((id) => Math.ceil(reach(tree, id, patients).length / cols)));
  const binTop = Math.max(BIN_TOP_MIN, tallest * MARBLE + 8);
  const maxDepth = Math.max(...Object.values(depthOf));
  const gap = Math.min(54, (TREE_TOP - binTop - 34) / Math.max(1, maxDepth));
  const nodes: Layout["nodes"] = {};
  const bins: Layout["bins"] = {};
  order.forEach((id, at) => {
    const x = -SPAN / 2 + slot * (at + 0.5);
    nodes[id] = { x, z: TREE_TOP - depthOf[id] * gap, depth: depthOf[id] };
    bins[id] = { x, width: binWidth };
  });
  const place = (id: number): number => {
    const node = tree[id];
    if (!node.question) return nodes[id].x;
    const x = (place(node.yes!) + place(node.no!)) / 2;
    nodes[id] = { x, z: TREE_TOP - depthOf[id] * gap, depth: depthOf[id] };
    return x;
  };
  place(0);
  return { nodes, bins, binTop, maxDepth };
}

const GATE_H = 18;

function gateSvg(x: number, z: number, text: string, selected: boolean) {
  const width = Math.max(52, text.length * 3.5 + 12);
  const plan: Plan = { x: x - width / 2, y: FACE, w: width, d: OUT, r: 1.6 };
  return [
    S(k.slabOf(plan, z - GATE_H / 2, GATE_H, P, 3, 0.6), { tone: selected ? "hi" : "mid", lit: selected }),
    k.faceTextSvg(k.sideMatrix([x, FACE + OUT], z - 2.2, P, "left"), text, { size: 6.4, tone: "hi", anchor: "middle" }),
    D([at([x - width / 2 + 3, FACE + OUT, z + GATE_H / 2 - 3]), at([x + width / 2 - 3, FACE + OUT, z + GATE_H / 2 - 3])], { size: 0.45 }),
  ].join("");
}

function socketSvg(x: number, z: number, selected: boolean) {
  const ring = k.sideRing([x, FACE + 0.4, z], 7, "y", P, 28);
  return L(ring, { tone: selected ? "lit" : "mid", dotted: !selected }) + D([at([x, FACE + 0.4, z])], { size: selected ? 1.2 : 0.7, tone: selected ? "hi" : "mid" });
}

const chute = (points: Point3[]) => {
  const d = k.pathOf(points.map(at));
  return `<path class="strip-outer" d="${d}"/><path class="strip-inner" d="${d}"/>`;
};

export function treeSvg(tree: Tree, lay: Layout, selected: number | null) {
  const chutes: string[] = [];
  const parts: string[] = [];
  const top = lay.nodes[0];
  chutes.push(chute([[0, FACE + 4, BOARD_TOP - 8], [top.x, FACE + 4, top.z + GATE_H / 2]]));
  for (const node of Object.values(tree)) {
    const here = lay.nodes[node.id];
    if (node.question) {
      for (const [child, side] of [[node.yes!, -1], [node.no!, 1]] as const) {
        const there = lay.nodes[child];
        chutes.push(chute([[here.x + side * 8, FACE + 4, here.z - GATE_H / 2], [there.x, FACE + 4, there.z + (tree[child].question ? GATE_H / 2 : 7)]]));
        const mid: Point3 = [(here.x + there.x) / 2 + side * 6, FACE, (here.z + there.z) / 2 + 2];
        parts.push(k.faceTextSvg(k.sideMatrix([mid[0], FACE], mid[2], P, "left"), side < 0 ? "yes" : "no", { size: 5, tone: "mid", anchor: "middle" }));
      }
      parts.push(gateSvg(here.x, here.z, FEATURE_TEXT[node.question.feature].ask(node.question.threshold), node.id === selected));
    } else {
      chutes.push(chute([[here.x, FACE + 4, here.z - 7], [here.x, FACE + 4, lay.binTop + 2]]));
      parts.push(socketSvg(here.x, here.z, node.id === selected));
    }
  }
  return chutes.join("") + parts.join("");
}

export function binSlots(lay: Layout, id: number, count: number) {
  const bin = lay.bins[id];
  const cols = Math.max(2, Math.floor((bin.width - 4) / MARBLE));
  const slots: Point3[] = [];
  for (let i = 0; i < count; i += 1) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    slots.push([bin.x - ((cols - 1) * MARBLE) / 2 + col * MARBLE, FACE + 18, 4 + MARBLE / 2 + row * MARBLE]);
  }
  return slots;
}

export function binsSvg(tree: Tree, lay: Layout, patients: Patient[], hidden = false, flagged: Set<Patient> = new Set()) {
  const out: string[] = [];
  const marbles: string[] = [];
  for (const leaf of leaves(tree)) {
    const bin = lay.bins[leaf.id];
    const group = reach(tree, leaf.id, patients).sort((a, b) => DRUGS.indexOf(a.drug) - DRUGS.indexOf(b.drug));
    const pure = group.length > 0 && entropy(group) === 0;
    const plan: Plan = { x: bin.x - bin.width / 2, y: FACE + 2, w: bin.width, d: 20, r: 2 };
    out.push(S(k.slabOf(plan, 0, 3, P, 3, 0.5), { tone: "mid" }));
    out.push(L(k.planOutline(k.insetPlan(plan, 1.6), 3, P, 3), { tone: pure ? "green" : "lo" }));
    const front: Point3[] = [
      [plan.x, plan.y + plan.d, 3],
      [plan.x, plan.y + plan.d, lay.binTop],
      [plan.x + plan.w, plan.y + plan.d, lay.binTop],
      [plan.x + plan.w, plan.y + plan.d, 3],
    ];
    out.push(`<path class="bin-glass" d="${k.pathOf(front.map(at), true)}"/>`);
    out.push(L(k.segment([plan.x, plan.y, 3], [plan.x, plan.y, lay.binTop], P) + k.segment([plan.x + plan.w, plan.y, 3], [plan.x + plan.w, plan.y, lay.binTop], P), { tone: "lo" }));
    out.push(L(k.segment(front[1], front[2], P), { tone: pure ? "green" : "mid" }));
    out.push(L(k.segment(front[0], front[1], P) + k.segment(front[2], front[3], P), { tone: "mid" }));
    if (!hidden) {
      binSlots(lay, leaf.id, group.length).forEach((slot, i) => {
        const [x, y] = at(slot);
        marbles.push(`<circle class="marble drug-${DRUGS.indexOf(group[i].drug)}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.1"${flagged.has(group[i]) ? " data-flag" : ""}/>`);
      });
    }
    out.push(k.faceTextSvg(k.sideMatrix([bin.x, plan.y + plan.d], -7.5, P, "left"), group.length ? `${group.length} · H ${entropy(group).toFixed(2)}` : "empty", { size: 5.2, tone: pure ? "hi" : "mid", anchor: "middle" }));
  }
  return out.join("") + marbles.join("");
}

export function hitsSvg(tree: Tree, lay: Layout) {
  const out: string[] = [];
  for (const node of Object.values(tree)) {
    const here = lay.nodes[node.id];
    const [x, y] = at([here.x, FACE + 4, here.z]);
    out.push(`<circle class="hit" data-node="${node.id}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="20"/>`);
    if (!node.question) {
      const bin = lay.bins[node.id];
      const [bx, by] = at([bin.x, FACE + 12, lay.binTop / 2]);
      out.push(`<circle class="hit" data-node="${node.id}" cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="${Math.max(18, bin.width * 0.5).toFixed(1)}"/>`);
    }
  }
  return out.join("");
}

export function routeOf(tree: Tree, lay: Layout, leaf: number, slot: Point3): Flat[] {
  const points: Point3[] = [[0, FACE + 12, BOARD_TOP + 6], [0, FACE + 6, BOARD_TOP - 8]];
  for (const step of pathTo(tree, leaf)) {
    const node = lay.nodes[step.node];
    points.push([node.x, FACE + 12, node.z + GATE_H / 2 + 2], [node.x, FACE + 12, node.z - GATE_H / 2 - 2]);
  }
  const end = lay.nodes[leaf];
  points.push([end.x, FACE + 12, end.z], [end.x, FACE + 12, lay.binTop + 4], slot);
  return points.map(at);
}
