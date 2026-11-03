import data from "../../data/twins.json";

export interface Point {
  x: number;
  y: number;
}

export const POINTS: Point[] = data.points;
export const EXTRA: number[] = data.extra;
export const REFERENCE = data.reference;

export interface Fit {
  w: number;
  b: number;
}

export function fitLine(points: Point[]): Fit {
  const n = points.length;
  const mx = points.reduce((s, p) => s + p.x, 0) / n;
  const my = points.reduce((s, p) => s + p.y, 0) / n;
  let sxy = 0;
  let sxx = 0;
  for (const p of points) {
    sxy += (p.x - mx) * (p.y - my);
    sxx += (p.x - mx) ** 2;
  }
  const w = sxy / sxx;
  return { w, b: my - w * mx };
}

const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

export function fitCurve(points: Point[]): Fit {
  let w = 0;
  let b = 0;
  for (let i = 0; i < 100; i += 1) {
    let gw = 0;
    let gb = 0;
    let hww = 0;
    let hwb = 0;
    let hbb = 0;
    for (const p of points) {
      const q = sigmoid(w * p.x + b);
      const r = q * (1 - q);
      gw += (q - p.y) * p.x;
      gb += q - p.y;
      hww += r * p.x * p.x;
      hwb += r * p.x;
      hbb += r;
    }
    const det = hww * hbb - hwb * hwb;
    if (!det) break;
    const dw = (hbb * gw - hwb * gb) / det;
    const db = (hww * gb - hwb * gw) / det;
    w -= dw;
    b -= db;
    if (Math.abs(dw) + Math.abs(db) < 1e-10) break;
  }
  return { w, b };
}

export const lineAt = (fit: Fit, x: number) => fit.w * x + fit.b;
export const curveAt = (fit: Fit, x: number) => sigmoid(fit.w * x + fit.b);
export const lineBoundary = (fit: Fit) => (0.5 - fit.b) / fit.w;
export const curveBoundary = (fit: Fit) => -fit.b / fit.w;

export const accuracyOn = (predict: (x: number) => number, points: Point[] = POINTS) => points.filter((p) => (predict(p.x) >= 0.5 ? 1 : 0) === p.y).length / points.length;

export const withExtra = (count: number): Point[] => [...POINTS, ...EXTRA.slice(0, count).map((x) => ({ x, y: 1 }))];

export const squaredError = (p: number) => (1 - p) ** 2;
export const logLoss = (p: number) => -Math.log(Math.max(1e-12, p));
