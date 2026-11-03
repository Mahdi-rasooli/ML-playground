import data from "../../data/boost.json";

/**
 * Every district, training rows first, then test rows. Latitude and longitude
 * are stored x100 as integers, which keeps their order (all a tree needs) and
 * makes the midpoints between neighbours exact.
 */
export const LAT = Int32Array.from([...data.train.lat, ...data.test.lat]);
export const LON = Int32Array.from([...data.train.lon, ...data.test.lon]);
export const VALUE = Float64Array.from([...data.train.value, ...data.test.value].map((v) => v / 1000));
export const N_TRAIN = data.train.lat.length;
export const N_ALL = LAT.length;
export const TEST_ROWS = Array.from({ length: N_ALL - N_TRAIN }, (_, i) => N_TRAIN + i);
export const TRAIN_ROWS = Array.from({ length: N_TRAIN }, (_, i) => i);
/** The lesson's small set: the first 500 training districts, with the next 500 kept aside for validation. */
export const SMALL_ROWS = TRAIN_ROWS.slice(0, 500);
export const VALID_ROWS = TRAIN_ROWS.slice(500, 1000);

export const REFERENCE = data.reference;
export const LESSON = data.lesson;

/** XGBoost results with all eight features, as published in the lesson. */
export const LESSON_SWEEP: Array<[number, number]> = [
  [0.01, 0.771],
  [0.05, 0.834],
  [0.1, 0.841],
  [0.3, 0.831],
  [1.0, 0.726],
];
export const LESSON_EARLY = { trees: 937, r2: 0.846, mae: 29345 };

const FEATURES = [LAT, LON];

export interface Node {
  feature: number;
  /** Go left when x <= threshold (in x100 units). -1 marks a leaf. */
  threshold: number;
  left: number;
  right: number;
  value: number;
  /** [latMin, latMax, lonMin, lonMax] in x100 units, open-ended at the edges. */
  box: [number, number, number, number];
}

export type Tree = Node[];

const INF = 1e9;

/**
 * One regression tree on latitude and longitude, grown level by level with
 * scikit-learn's rule: at every node take the split with the largest
 * sumL²/nL + sumR²/nR (the same as the largest drop in squared error),
 * threshold halfway between neighbouring values, until max depth.
 */
export function fitTree(rows: number[], target: Float64Array, depth: number, sorted: Int32Array[]): { tree: Tree; leafOf: Int32Array } {
  const most = 2 ** (depth + 1);
  const member = new Int32Array(N_ALL).fill(-1);
  const count = new Float64Array(most);
  const total = new Float64Array(most);
  for (const i of rows) {
    member[i] = 0;
    total[0] += target[i];
  }
  count[0] = rows.length;
  const tree: Tree = [{ feature: -1, threshold: 0, left: -1, right: -1, value: total[0] / rows.length, box: [-INF, INF, -INF, INF] }];
  const bestScore = new Float64Array(most);
  const bestFeature = new Int32Array(most);
  const bestThreshold = new Float64Array(most);
  const leftSum = new Float64Array(most);
  const leftCount = new Float64Array(most);
  const last = new Float64Array(most);
  const childOf = new Int32Array(most).fill(-1);
  const isActive = new Uint8Array(most);
  let active = [0];
  for (let level = 0; level < depth && active.length; level += 1) {
    isActive.fill(0);
    for (const node of active) {
      if (count[node] >= 2) isActive[node] = 1;
      bestScore[node] = -Infinity;
      bestFeature[node] = -1;
    }
    for (let f = 0; f < 2; f += 1) {
      const x = FEATURES[f];
      const order = sorted[f];
      for (const node of active) {
        leftSum[node] = 0;
        leftCount[node] = 0;
      }
      for (let k = 0; k < order.length; k += 1) {
        const i = order[k];
        const node = member[i];
        if (!isActive[node]) continue;
        const xi = x[i];
        const nl = leftCount[node];
        if (nl > 0 && xi !== last[node]) {
          const nr = count[node] - nl;
          const sl = leftSum[node];
          const sr = total[node] - sl;
          const score = (sl * sl) / nl + (sr * sr) / nr;
          if (score > bestScore[node]) {
            bestScore[node] = score;
            bestFeature[node] = f;
            bestThreshold[node] = (last[node] + xi) / 2;
          }
        }
        leftSum[node] += target[i];
        leftCount[node] = nl + 1;
        last[node] = xi;
      }
    }
    const next: number[] = [];
    for (const node of active) {
      childOf[node] = -1;
      if (!isActive[node] || bestFeature[node] < 0) continue;
      const parent = tree[node];
      parent.feature = bestFeature[node];
      parent.threshold = bestThreshold[node];
      const lo = parent.feature === 0 ? 0 : 2;
      const leftBox = [...parent.box] as Node["box"];
      const rightBox = [...parent.box] as Node["box"];
      leftBox[lo + 1] = parent.threshold;
      rightBox[lo] = parent.threshold;
      const left = tree.length;
      tree.push({ feature: -1, threshold: 0, left: -1, right: -1, value: 0, box: leftBox }, { feature: -1, threshold: 0, left: -1, right: -1, value: 0, box: rightBox });
      count[left] = 0;
      count[left + 1] = 0;
      total[left] = 0;
      total[left + 1] = 0;
      parent.left = left;
      parent.right = left + 1;
      childOf[node] = left;
      next.push(left, left + 1);
    }
    for (const i of rows) {
      const node = member[i];
      const left = childOf[node];
      if (left < 0) continue;
      const parent = tree[node];
      const child = FEATURES[parent.feature][i] <= parent.threshold ? left : left + 1;
      member[i] = child;
      count[child] += 1;
      total[child] += target[i];
    }
    for (const node of next) tree[node].value = total[node] / count[node];
    active = next;
  }
  const leafOf = new Int32Array(N_ALL).fill(-1);
  for (const i of rows) leafOf[i] = member[i];
  return { tree, leafOf };
}

export function predictTree(tree: Tree, i: number) {
  let node = 0;
  while (tree[node].feature >= 0) node = FEATURES[tree[node].feature][i] <= tree[node].threshold ? tree[node].left : tree[node].right;
  return tree[node].value;
}

export const leavesOf = (tree: Tree) => tree.filter((node) => node.feature < 0);

export function r2(rows: number[], pred: Float64Array) {
  let mean = 0;
  for (const i of rows) mean += VALUE[i];
  mean /= rows.length;
  let res = 0;
  let tot = 0;
  for (const i of rows) {
    res += (VALUE[i] - pred[i]) ** 2;
    tot += (VALUE[i] - mean) ** 2;
  }
  return 1 - res / tot;
}

export interface BoostSpec {
  rows: number[];
  eta: number;
  depth: number;
}

/** The lesson's loop: start at the mean, then fit each small tree to what is still wrong and add eta times it. */
export class Booster {
  readonly spec: BoostSpec;
  readonly pred: Float64Array;
  readonly start: number;
  trees: Tree[] = [];
  private readonly sorted: Int32Array[];

  constructor(spec: BoostSpec) {
    this.spec = spec;
    this.start = spec.rows.reduce((s, i) => s + VALUE[i], 0) / spec.rows.length;
    this.pred = new Float64Array(N_ALL).fill(this.start);
    const inSet = new Uint8Array(N_ALL);
    for (const i of spec.rows) inSet[i] = 1;
    this.sorted = FEATURES.map((x) => Int32Array.from(spec.rows.filter((i) => inSet[i]).sort((a, b) => x[a] - x[b] || a - b)));
  }

  step() {
    const residual = new Float64Array(N_ALL);
    for (const i of this.spec.rows) residual[i] = VALUE[i] - this.pred[i];
    const { tree, leafOf } = fitTree(this.spec.rows, residual, this.spec.depth, this.sorted);
    const eta = this.spec.eta;
    for (let i = 0; i < N_ALL; i += 1) this.pred[i] += eta * (leafOf[i] >= 0 ? tree[leafOf[i]].value : predictTree(tree, i));
    this.trees.push(tree);
    return tree;
  }
}

/** Map squares of 0.2 degrees; each shows the average over the districts inside it. */
export const CELL = 20;
export interface Cell {
  lat: number;
  lon: number;
  rows: number[];
  target: number;
}
export const CELLS: Cell[] = (() => {
  const map = new Map<string, number[]>();
  for (let i = 0; i < N_ALL; i += 1) {
    const key = `${Math.floor(LAT[i] / CELL)},${Math.floor(LON[i] / CELL)}`;
    const list = map.get(key);
    if (list) list.push(i);
    else map.set(key, [i]);
  }
  return [...map.entries()].map(([key, rows]) => {
    const [a, b] = key.split(",").map(Number);
    return { lat: (a + 0.5) * CELL, lon: (b + 0.5) * CELL, rows, target: rows.reduce((s, i) => s + VALUE[i], 0) / rows.length };
  });
})();

export const cellHeights = (pred: Float64Array) => CELLS.map((cell) => cell.rows.reduce((s, i) => s + pred[i], 0) / cell.rows.length);

export const BOUNDS = { latMin: 3254, latMax: 4195, lonMin: -12435, lonMax: -11431 };
export const MEAN_PRICE = TRAIN_ROWS.reduce((s, i) => s + VALUE[i], 0) / N_TRAIN;

export const CHISELS = [0.01, 0.03, 0.1, 0.3, 1.0];
export const DEEP_STROKES = 300;
export const SMALL_STROKES = 600;

/** The small-set boss: the stroke where validation peaks, and the best the test set ever reaches. */
export const SMALL_CURVES = {
  train: REFERENCE.small.map((row) => row[0]),
  valid: REFERENCE.small.map((row) => row[1]),
  test: REFERENCE.small.map((row) => row[2]),
};
export const BEST_TEST = Math.max(...SMALL_CURVES.test);
export const GOOD_STOP = BEST_TEST - 0.01;

export const dollars = (value: number) => `$${Math.round(value * 100).toLocaleString()}k`;
