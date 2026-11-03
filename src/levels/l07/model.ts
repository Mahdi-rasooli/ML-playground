import data from "../../data/churn.json";

export interface Customer {
  p: number;
  churn: number;
}

export const SOURCE: string = data.source;
export const TEST: Customer[] = data.test;
export const HILL = data.hill;
export const WEIGHTS: Record<string, number> = data.weights;

export interface Weights {
  w: number;
  b: number;
}

const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
const EPS = 1e-12;

export function cost({ w, b }: Weights) {
  let sum = 0;
  for (let i = 0; i < HILL.x.length; i += 1) {
    const p = Math.min(1 - EPS, Math.max(EPS, sigmoid(w * HILL.x[i] + b)));
    sum += HILL.y[i] ? -Math.log(p) : -Math.log(1 - p);
  }
  return sum / HILL.x.length;
}

export function step({ w, b }: Weights, rate: number): Weights {
  let gw = 0;
  let gb = 0;
  for (let i = 0; i < HILL.x.length; i += 1) {
    const error = sigmoid(w * HILL.x[i] + b) - HILL.y[i];
    gw += error * HILL.x[i];
    gb += error;
  }
  const n = HILL.x.length;
  return { w: w - (rate * gw) / n, b: b - (rate * gb) / n };
}

export const START: Weights = { w: 0, b: 0 };
export const BEST: Weights = HILL.best;
export const MIN_COST = cost(BEST);
export const CLOSE = 0.005;
export const STEP_BUDGET = 30;
export const RATES = [0.01, 0.1, 1, 10, 20];

export const probability = ({ w, b }: Weights, tenureMonths: number) => sigmoid(w * ((tenureMonths - HILL.tenureMean) / HILL.tenureScale) + b);

export const VALUE = 500;
export const OFFER = 100;
export const BREAK_EVEN = OFFER / VALUE;
export const GOOD_LINE = 0.05;

export function outcome(threshold: number, value = VALUE, offer = OFFER) {
  const flagged = TEST.filter((c) => c.p >= threshold);
  const caught = flagged.filter((c) => c.churn).length;
  const alarms = flagged.length - caught;
  const churners = TEST.filter((c) => c.churn).length;
  return { flagged: flagged.length, caught, alarms, missed: churners - caught, quiet: TEST.length - churners - alarms, saved: caught * value - flagged.length * offer };
}

export function bestLine(value = VALUE, offer = OFFER) {
  let best = { threshold: 0.5, saved: -Infinity };
  for (let t = 0; t <= 100; t += 1) {
    const saved = outcome(t / 100, value, offer).saved;
    if (saved > best.saved) best = { threshold: t / 100, saved };
  }
  return best;
}
