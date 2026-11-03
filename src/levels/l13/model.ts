import data from "../../data/hier.json";

export type Linkage = "single" | "complete" | "average" | "ward";
export const LINKAGES: Linkage[] = ["single", "complete", "average", "ward"];

export interface Merge {
  /** Cluster ids as SciPy numbers them: 0..n-1 are points, n+i is the cluster made by merge i. */
  a: number;
  b: number;
  height: number;
  size: number;
}

export const BLOBS = {
  points: data.blobs.points as [number, number][],
  groups: data.blobs.groups,
  heights: data.blobs.heights as Record<Linkage, number[]>,
  matchedAtFour: data.blobs.matchedAtFour,
};

export const CARS = data.cars;

const euclid = (a: number[], b: number[]) => Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0));

/**
 * Agglomerative clustering: start with every point alone, merge the two
 * closest clusters, repeat. Distances between clusters are updated with the
 * Lance-Williams formula for the chosen linkage.
 */
export function agglomerate(points: number[][], linkage: Linkage): Merge[] {
  const n = points.length;
  const d: number[][] = points.map((p) => points.map((q) => euclid(p, q)));
  const id = points.map((_, i) => i);
  const size = points.map(() => 1);
  const alive = points.map(() => true);
  const merges: Merge[] = [];
  for (let step = 0; step < n - 1; step += 1) {
    let best = Infinity;
    let bi = -1;
    let bj = -1;
    for (let i = 0; i < n; i += 1) {
      if (!alive[i]) continue;
      for (let j = i + 1; j < n; j += 1) {
        if (alive[j] && d[i][j] < best) {
          best = d[i][j];
          bi = i;
          bj = j;
        }
      }
    }
    const na = size[bi];
    const nb = size[bj];
    for (let k = 0; k < n; k += 1) {
      if (!alive[k] || k === bi || k === bj) continue;
      const nk = size[k];
      const da = d[bi][k];
      const db = d[bj][k];
      let value: number;
      if (linkage === "single") value = Math.min(da, db);
      else if (linkage === "complete") value = Math.max(da, db);
      else if (linkage === "average") value = (na * da + nb * db) / (na + nb);
      else value = Math.sqrt(((na + nk) * da * da + (nb + nk) * db * db - nk * best * best) / (na + nb + nk));
      d[bi][k] = value;
      d[k][bi] = value;
    }
    const a = Math.min(id[bi], id[bj]);
    const b = Math.max(id[bi], id[bj]);
    merges.push({ a, b, height: best, size: na + nb });
    alive[bj] = false;
    size[bi] = na + nb;
    id[bi] = n + step;
  }
  return merges;
}

/** Applies the first `count` merges and returns each point's cluster as a root id. */
export function clustersAfter(n: number, merges: Merge[], count: number) {
  const parent = Array.from({ length: n + merges.length }, (_, i) => i);
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  for (let i = 0; i < count; i += 1) {
    parent[find(merges[i].a)] = n + i;
    parent[find(merges[i].b)] = n + i;
  }
  return Array.from({ length: n }, (_, i) => find(i));
}

/** How many merges lie below a saw cut at this height. */
export const mergesBelow = (merges: Merge[], height: number) => merges.filter((m) => m.height <= height).length;

/** The leaves in dendrogram order, and each node's position: x in leaf slots, y as merge height. */
export function layout(n: number, merges: Merge[]) {
  const children = (node: number) => (node < n ? null : merges[node - n]);
  const order: number[] = [];
  const walk = (node: number) => {
    const m = children(node);
    if (!m) order.push(node);
    else {
      walk(m.a);
      walk(m.b);
    }
  };
  walk(n + merges.length - 1);
  const x = new Array<number>(n + merges.length).fill(0);
  const y = new Array<number>(n + merges.length).fill(0);
  order.forEach((leaf, slot) => (x[leaf] = slot));
  merges.forEach((m, i) => {
    x[n + i] = (x[m.a] + x[m.b]) / 2;
    y[n + i] = m.height;
  });
  return { order, x, y };
}

/** Complete-linkage distance between two current clusters, for checking the player's merges. */
export function completeDistance(points: number[][], members: number[][], a: number, b: number) {
  let worst = 0;
  for (const i of members[a]) for (const j of members[b]) worst = Math.max(worst, euclid(points[i], points[j]));
  return worst;
}

export const HAND_MERGES = 6;
export const GOOD_HAND = 4;
