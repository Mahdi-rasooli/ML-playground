import data from "../../data/svm.json";

export interface House {
  x: number;
  y: number;
  town: number;
}

export interface Dot {
  x: number;
  y: number;
  ring: number;
}

export const TOWNS: House[] = data.towns;
export const REFERENCE_WIDTH: number = data.townsWidth;
export const RINGS: Dot[] = data.rings;
export const CELLS = data.cells;

export interface Road {
  angle: number;
  offset: number;
}

export interface Measured {
  width: number;
  crossed: number[];
  touching: number[];
  side: number;
}

const normalOf = (angle: number) => [Math.cos(angle), Math.sin(angle)];

export function measure({ angle, offset }: Road): Measured {
  const [nx, ny] = normalOf(angle);
  const d = TOWNS.map((h) => h.x * nx + h.y * ny - offset);
  const meanA = TOWNS.reduce((s, h, i) => s + (h.town === 0 ? d[i] : 0), 0);
  const side = meanA < 0 ? 1 : -1;
  const crossed = TOWNS.map((h, i) => ((h.town === 0 ? -1 : 1) * side * d[i] <= 0 ? i : -1)).filter((i) => i >= 0);
  if (crossed.length) return { width: 0, crossed, touching: [], side };
  const half = Math.min(...d.map(Math.abs));
  const touching = d.map((value, i) => (Math.abs(Math.abs(value) - half) < 0.02 ? i : -1)).filter((i) => i >= 0);
  return { width: 2 * half, crossed, touching, side };
}

export function widest(): Road & { width: number } {
  let best = { angle: 0, offset: 0, width: 0 };
  for (let step = 0; step < 7200; step += 1) {
    const angle = (step / 7200) * Math.PI * 2;
    const [nx, ny] = normalOf(angle);
    const a = TOWNS.filter((h) => h.town === 0).map((h) => h.x * nx + h.y * ny);
    const b = TOWNS.filter((h) => h.town === 1).map((h) => h.x * nx + h.y * ny);
    const gap = Math.min(...b) - Math.max(...a);
    if (gap > best.width) best = { angle, offset: (Math.min(...b) + Math.max(...a)) / 2, width: gap };
  }
  return best;
}

export const BEST_ROAD = widest();
export const GOOD_ROAD = 0.95;

export const lifted = (dot: Dot) => dot.x * dot.x + dot.y * dot.y;
export const RING_GAP = [Math.max(...RINGS.filter((d) => !d.ring).map(lifted)), Math.min(...RINGS.filter((d) => d.ring).map(lifted))];

export function sheetErrors(height: number) {
  return RINGS.filter((dot) => (lifted(dot) > height ? 1 : 0) !== dot.ring).length;
}
