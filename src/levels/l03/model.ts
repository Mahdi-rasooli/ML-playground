import { CARS, TRAIN as LEVEL01_TRAIN, type Car } from "../l01/model";

export type { Car };

const sorted = [...LEVEL01_TRAIN].sort((a, b) => a.engine - b.engine);
export const TRAIN = sorted.filter((_, at) => at % 2 === 1);
export const TEST = CARS.filter((car) => !TRAIN.includes(car));

export const MAX_DEGREE = 8;
export const DEGREES = Array.from({ length: MAX_DEGREE }, (_, at) => at + 1);

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const CENTRE = mean(TRAIN.map((car) => car.engine));
const SPREAD = Math.sqrt(mean(TRAIN.map((car) => (car.engine - CENTRE) ** 2)));
const scaled = (engine: number) => (engine - CENTRE) / SPREAD;

export interface Curve {
  degree: number;
  coef: number[];
}

function leastSquares(rows: number[][], y: number[]) {
  const n = rows.length;
  const m = rows[0].length;
  const q = rows.map((row) => [...row]);
  const r = Array.from({ length: m }, () => new Array(m).fill(0));
  for (let j = 0; j < m; j += 1) {
    for (let i = 0; i < j; i += 1) {
      let dot = 0;
      for (let k = 0; k < n; k += 1) dot += q[k][i] * q[k][j];
      r[i][j] = dot;
      for (let k = 0; k < n; k += 1) q[k][j] -= dot * q[k][i];
    }
    let norm = 0;
    for (let k = 0; k < n; k += 1) norm += q[k][j] ** 2;
    norm = Math.sqrt(norm);
    r[j][j] = norm;
    for (let k = 0; k < n; k += 1) q[k][j] /= norm || 1;
  }
  const qty = Array.from({ length: m }, (_, j) => q.reduce((sum, row, k) => sum + row[j] * y[k], 0));
  const coef = new Array(m).fill(0);
  for (let j = m - 1; j >= 0; j -= 1) {
    let value = qty[j];
    for (let i = j + 1; i < m; i += 1) value -= r[j][i] * coef[i];
    coef[j] = value / (r[j][j] || 1);
  }
  return coef;
}

export function fitCurve(degree: number, cars: Car[] = TRAIN): Curve {
  const rows = cars.map((car) => Array.from({ length: degree + 1 }, (_, power) => scaled(car.engine) ** power));
  return { degree, coef: leastSquares(rows, cars.map((car) => car.co2)) };
}

export const predict = ({ coef }: Curve, engine: number) => {
  const x = scaled(engine);
  return coef.reduceRight((sum, c) => sum * x + c, 0);
};

export const rmse = (curve: Curve, cars: Car[]) => Math.sqrt(mean(cars.map((car) => (predict(curve, car.engine) - car.co2) ** 2)));

export const CURVES = DEGREES.map((degree) => fitCurve(degree));
export const SCORES = CURVES.map((curve) => ({ degree: curve.degree, train: rmse(curve, TRAIN), test: rmse(curve, TEST) }));
export const BEST_TEST = Math.min(...SCORES.map((score) => score.test));
export const BEST_DEGREE = SCORES.find((score) => score.test === BEST_TEST)!.degree;
export const GOOD_BET = 1.05;

export const blend = (from: Curve, to: Curve, t: number): ((engine: number) => number) => (engine) => predict(from, engine) * (1 - t) + predict(to, engine) * t;
