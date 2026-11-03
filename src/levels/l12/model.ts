import data from "../../data/kmeans.json";

export type Point = [number, number];

export const POINTS: Point[] = data.points.map(([x, y]) => [x, y]);
export const TRUE_GROUP = data.points.map(([, , g]) => g);
export const TRUE_CENTRES = data.trueCentres as Point[];
export const LESSON = data.lesson;
export const BEST = data.best.map((b) => ({ k: b.k, inertia: b.inertia, centres: b.centres as Point[] }));
export const BEST_OF = (k: number) => BEST[k - 1];
export const STUCK = { start: data.stuck.start as Point[], inertia: data.stuck.inertia };
/** A run counts as stuck when it settles at least this much worse than the best grouping. */
export const STUCK_FACTOR = 1.25;

const dist2 = (a: Point, b: Point) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;

/** Assign: every point joins its nearest magnet. */
export function assign(points: Point[], centres: Point[]) {
  return points.map((p) => {
    let best = 0;
    let bestD = Infinity;
    centres.forEach((c, j) => {
      const d = dist2(p, c);
      if (d < bestD) {
        bestD = d;
        best = j;
      }
    });
    return best;
  });
}

/** Update: every magnet moves to the mean of its points. A magnet with no points stays where it is. */
export function update(points: Point[], labels: number[], centres: Point[]): Point[] {
  const sums = centres.map(() => [0, 0, 0]);
  labels.forEach((j, i) => {
    sums[j][0] += points[i][0];
    sums[j][1] += points[i][1];
    sums[j][2] += 1;
  });
  return centres.map((c, j) => (sums[j][2] ? [sums[j][0] / sums[j][2], sums[j][1] / sums[j][2]] : c));
}

/** Inertia J: total squared distance from each point to its own magnet. */
export const inertia = (points: Point[], labels: number[], centres: Point[]) => labels.reduce((s, j, i) => s + dist2(points[i], centres[j]), 0);

export function settle(points: Point[], start: Point[], limit = 100) {
  let centres = start;
  let labels = assign(points, centres);
  for (let i = 0; i < limit; i += 1) {
    const moved = update(points, labels, centres);
    const next = assign(points, moved);
    const same = next.every((j, n) => j === labels[n]) && moved.every((c, j) => dist2(c, centres[j]) < 1e-12);
    centres = moved;
    labels = next;
    if (same) break;
  }
  return { centres, labels, inertia: inertia(points, labels, centres) };
}

export const DEFAULT_START: Point[] = [
  [-4, 5],
  [-3, -5],
  [6, -4],
  [5.5, 6],
];

export const RANGE = { min: -6, max: 7.5 };

export const CUSTOMERS = {
  features: data.customers.features,
  rows: data.customers.rows,
  missing: new Set(data.customers.missing),
  labels: data.customers.labels,
  profile: data.customers.profile as Record<string, Record<string, number>>,
};
export const DEFAULTED = CUSTOMERS.features.indexOf("Defaulted");
export const FEATURE_TEXT: Record<string, string> = {
  Age: "Age",
  Edu: "Education (1–5)",
  "Years Employed": "Years employed",
  Income: "Income ($k)",
  "Card Debt": "Card debt ($k)",
  "Other Debt": "Other debt ($k)",
  Defaulted: "Defaulted (0 or 1)",
  DebtIncomeRatio: "Debt to income (%)",
};
