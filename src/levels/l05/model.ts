import data from "../../data/customers.json";

export interface Customer {
  income: number;
  ed: number;
  plan: number;
}

export const PLANS: string[] = data.plans;
export const TRAIN: Customer[] = data.train;
export const TEST: Customer[] = data.test;
export const FULL_STRETCH: number = data.fullStretch;
export const LEVER_K: number = data.leverK;
export const BASELINE: number = data.baseline;
export const CURVES = data.curves;
export const LEVER = data.lever;
export const SOURCE: string = data.source;

export const INCOME_MAX = 250;
export const MAX_K = 50;

export const stretchOf = (t: number) => FULL_STRETCH ** t;

export const distance = (a: { income: number; ed: number }, b: { income: number; ed: number }, stretch: number) =>
  Math.hypot(a.income - b.income, (a.ed - b.ed) * stretch);

export interface Vote {
  neighbours: number[];
  counts: number[];
  winner: number;
}

export function vote(point: { income: number; ed: number }, k: number, stretch: number): Vote {
  const order = TRAIN.map((customer, index) => ({ index, d: distance(point, customer, stretch) })).sort((a, b) => a.d - b.d || a.index - b.index);
  const neighbours = order.slice(0, k).map((entry) => entry.index);
  const counts = PLANS.map(() => 0);
  for (const index of neighbours) counts[TRAIN[index].plan - 1] += 1;
  const top = Math.max(...counts);
  return { neighbours, counts, winner: counts.indexOf(top) + 1 };
}

export function leverScore(stretch: number) {
  const xs = LEVER.stretch.map(Math.log);
  const x = Math.log(stretch);
  if (x <= xs[0]) return LEVER.cv[0];
  for (let i = 1; i < xs.length; i += 1) {
    if (x <= xs[i]) {
      const t = (x - xs[i - 1]) / (xs[i] - xs[i - 1]);
      return LEVER.cv[i - 1] * (1 - t) + LEVER.cv[i] * t;
    }
  }
  return LEVER.cv[LEVER.cv.length - 1];
}

export const scoreAt = (k: number) => ({ train: CURVES.train[k - 1], cv: CURVES.cv[k - 1], test: CURVES.test[k - 1] });
export const BEST_CV = Math.max(...CURVES.cv);
export const BEST_CV_K = CURVES.cv.indexOf(BEST_CV) + 1;
export const BEST_TEST = Math.max(...CURVES.test);
export const BEST_TEST_K = CURVES.test.indexOf(BEST_TEST) + 1;
export const GOOD_K = 0.01;
