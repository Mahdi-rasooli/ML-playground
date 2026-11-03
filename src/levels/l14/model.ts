import data from "../../data/dbscan.json";

export const MOONS = {
  points: data.moons.points as [number, number][],
  truth: data.moons.truth,
  sklearn: data.moons.dbscan,
  kmeans: data.moons.kmeans,
};

export const STATIONS = data.stations;
export const EARTH_RADIUS_KM = 6371;
export const N_STATIONS = STATIONS.lat.length;

export type Kind = "core" | "border" | "noise";

export interface Result {
  labels: number[];
  kinds: Kind[];
  clusters: number;
  noise: number;
}

/**
 * DBSCAN as scikit-learn runs it. A point's neighbourhood is every point within
 * eps, itself included; it is a core point with at least minSamples
 * neighbours. Clusters grow from core points in index order, chaining through
 * core points; a border point joins the first cluster that reaches it.
 */
export function dbscan(n: number, distance: (i: number, j: number) => number, eps: number, minSamples: number): Result {
  const neighbours: number[][] = [];
  for (let i = 0; i < n; i += 1) {
    const list: number[] = [];
    for (let j = 0; j < n; j += 1) if (distance(i, j) <= eps) list.push(j);
    neighbours.push(list);
  }
  const core = neighbours.map((list) => list.length >= minSamples);
  const labels = new Array<number>(n).fill(-1);
  let label = 0;
  for (let start = 0; start < n; start += 1) {
    if (labels[start] !== -1 || !core[start]) continue;
    const stack = [start];
    while (stack.length) {
      const v = stack.pop()!;
      if (labels[v] !== -1) continue;
      labels[v] = label;
      if (core[v]) for (const u of neighbours[v]) if (labels[u] === -1) stack.push(u);
    }
    label += 1;
  }
  const kinds = labels.map((l, i): Kind => (l === -1 ? "noise" : core[i] ? "core" : "border"));
  return { labels, kinds, clusters: label, noise: labels.filter((l) => l === -1).length };
}

const MOON_D = (() => {
  const n = MOONS.points.length;
  const d = new Float32Array(n * n);
  for (let i = 0; i < n; i += 1)
    for (let j = 0; j < n; j += 1) {
      const [a, b] = MOONS.points[i];
      const [c, e] = MOONS.points[j];
      d[i * n + j] = Math.hypot(a - c, b - e);
    }
  return d;
})();
export const moonDistance = (i: number, j: number) => MOON_D[i * MOONS.points.length + j];

const toRad = (deg: number) => (deg * Math.PI) / 180;
const STATION_D = (() => {
  const n = N_STATIONS;
  const d = new Float32Array(n * n);
  const lat = STATIONS.lat.map(toRad);
  const lon = STATIONS.long.map(toRad);
  for (let i = 0; i < n; i += 1)
    for (let j = i + 1; j < n; j += 1) {
      const h = Math.sin((lat[j] - lat[i]) / 2) ** 2 + Math.cos(lat[i]) * Math.cos(lat[j]) * Math.sin((lon[j] - lon[i]) / 2) ** 2;
      const km = 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
      d[i * n + j] = km;
      d[j * n + i] = km;
    }
  return d;
})();
/** Great-circle distance in km (the haversine formula). */
export const stationDistance = (i: number, j: number) => STATION_D[i * N_STATIONS + j];

/** Every point's distance to its k-th nearest neighbour, counting itself as the first, sorted: the k-distance plot. */
export function kDistances(n: number, distance: (i: number, j: number) => number, k: number) {
  const out: number[] = [];
  const row = new Float64Array(n);
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) row[j] = distance(i, j);
    row.sort();
    out.push(row[Math.min(n - 1, k - 1)]);
  }
  return out.sort((a, b) => a - b);
}

/** How many points sit in a cluster that is mostly their own true moon, counting noise as wrong. */
export function moonScore(labels: number[]) {
  const tally = new Map<number, [number, number]>();
  labels.forEach((l, i) => {
    if (l < 0) return;
    const t = tally.get(l) ?? [0, 0];
    t[MOONS.truth[i]] += 1;
    tally.set(l, t);
  });
  const used = new Set<number>();
  let right = 0;
  const ranked = [...tally.entries()].sort((a, b) => Math.max(...b[1]) - Math.max(...a[1]));
  for (const [, t] of ranked) {
    const moon = t[0] >= t[1] ? 0 : 1;
    if (used.has(moon)) continue;
    used.add(moon);
    right += t[moon];
  }
  return right;
}

export function stationCounts(labels: number[]) {
  let newfoundland = 0;
  let north = 0;
  labels.forEach((l, i) => {
    if (l < 0) return;
    if (STATIONS.prov[i] === "NL") newfoundland += 1;
    if (STATIONS.lat[i] > 55) north += 1;
  });
  return { newfoundland, north };
}

export const PROVINCES = ["BC", "AB", "SK", "MB", "ON", "QC", "NB", "NS", "PE", "NL", "YT", "NT", "NU"];
