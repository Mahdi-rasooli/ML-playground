import gdp from "../../data/gdp.json";

export interface Year {
  x: number;
  y: number;
}

export const YEARS: Year[] = gdp.years.map((year, at) => ({ x: year, y: gdp.gdp[at] }));
export const SOURCE = gdp.source;
export const LAST = YEARS[YEARS.length - 1];
export const CUTOFF = 2004;
export const EARLY = YEARS.filter((year) => year.x <= CUTOFF);
export const LATE = YEARS.filter((year) => year.x > CUTOFF);

export type CartridgeId = "line" | "exponential" | "scurve";
export type Params = [number, number];

export interface Knob {
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  digits: number;
  scale: number;
}

export interface Cartridge {
  id: CartridgeId;
  name: string;
  blurb: string;
  tex: string;
  knobs: [Knob, Knob];
  start: Params;
  linear: boolean;
  f: (p: Params, year: number) => number;
}

const CEILING = LAST.y;

export const CARTRIDGES: Cartridge[] = [
  {
    id: "line",
    name: "Straight line",
    blurb: "Grows by the same amount every year.",
    tex: "\\hat{y} = h + s\\,(t - 1987)",
    knobs: [
      { label: "Growth per year", unit: "$ trillion", min: -0.1, max: 0.4, step: 0.005, digits: 3, scale: 0.05 },
      { label: "GDP in 1987", unit: "$ trillion", min: -3, max: 6, step: 0.05, digits: 2, scale: 1 },
    ],
    start: [0.05, 0.5],
    linear: true,
    f: ([s, h], t) => h + s * (t - 1987),
  },
  {
    id: "exponential",
    name: "Exponential",
    blurb: "Grows by the same percentage every year, faster and faster.",
    tex: "\\hat{y} = a\\,e^{\\,r\\,(t - 2014)}",
    knobs: [
      { label: "Growth rate", unit: "% per year", min: 0, max: 0.3, step: 0.001, digits: 1, scale: 0.05 },
      { label: "Size in 2014", unit: "$ trillion", min: 0, max: 25, step: 0.1, digits: 1, scale: 2 },
    ],
    start: [0.08, 4],
    linear: false,
    f: ([r, a], t) => a * Math.exp(r * (t - 2014)),
  },
  {
    id: "scurve",
    name: "S-curve",
    blurb: "Creeps, takes off, then levels out at a ceiling (here, 2014's GDP).",
    tex: "\\hat{y} = \\frac{y_{2014}}{1 + e^{-k\\,(t - t_0)}}",
    knobs: [
      { label: "Steepness", unit: "per year", min: 0.01, max: 1, step: 0.005, digits: 3, scale: 0.1 },
      { label: "Turning year", unit: "", min: 1960, max: 2040, step: 0.5, digits: 1, scale: 5 },
    ],
    start: [0.12, 2020],
    linear: false,
    f: ([k, t0], t) => CEILING / (1 + Math.exp(-k * (t - t0))),
  },
];

export const cartridge = (id: CartridgeId) => CARTRIDGES.find((c) => c.id === id)!;

export const rmse = (c: Cartridge, p: Params, years: Year[] = YEARS) => Math.sqrt(years.reduce((sum, year) => sum + (c.f(p, year.x) - year.y) ** 2, 0) / years.length);

function solveLine(years: Year[]): Params {
  const n = years.length;
  const mx = years.reduce((sum, year) => sum + (year.x - 1987), 0) / n;
  const my = years.reduce((sum, year) => sum + year.y, 0) / n;
  let sxy = 0;
  let sxx = 0;
  for (const year of years) {
    sxy += (year.x - 1987 - mx) * (year.y - my);
    sxx += (year.x - 1987 - mx) ** 2;
  }
  const s = sxy / sxx;
  return [s, my - s * mx];
}

export interface Search {
  path: Params[];
  ok: boolean;
}

export function search(c: Cartridge, start: Params, years: Year[] = YEARS, limit = 80): Search {
  if (c.linear) return { path: [start, solveLine(years)], ok: true };
  const scale = [c.knobs[0].scale, c.knobs[1].scale];
  let p: Params = [...start];
  let cost = rmse(c, p, years) ** 2;
  let lambda = 1e-2;
  const path: Params[] = [[...p]];
  for (let step = 0; step < limit; step += 1) {
    const residual = years.map((year) => c.f(p, year.x) - year.y);
    const jacobian = years.map((year) =>
      [0, 1].map((j) => {
        const h = scale[j] * 1e-4;
        const up: Params = [...p];
        const down: Params = [...p];
        up[j] += h;
        down[j] -= h;
        return ((c.f(up, year.x) - c.f(down, year.x)) / (2 * h)) * scale[j];
      }),
    );
    const a = [0, 1].map((i) => [0, 1].map((j) => jacobian.reduce((sum, row) => sum + row[i] * row[j], 0)));
    const g = [0, 1].map((i) => jacobian.reduce((sum, row, at) => sum + row[i] * residual[at], 0));
    if (Math.hypot(g[0], g[1]) < 1e-10) break;
    let improved = false;
    for (let tries = 0; tries < 12; tries += 1) {
      const m00 = a[0][0] * (1 + lambda);
      const m11 = a[1][1] * (1 + lambda);
      const det = m00 * m11 - a[0][1] * a[1][0];
      if (!Number.isFinite(det) || Math.abs(det) < 1e-300) {
        lambda *= 10;
        continue;
      }
      const d0 = -(m11 * g[0] - a[0][1] * g[1]) / det;
      const d1 = -(m00 * g[1] - a[1][0] * g[0]) / det;
      const next: Params = [p[0] + d0 * scale[0], p[1] + d1 * scale[1]];
      const nextCost = rmse(c, next, years) ** 2;
      if (Number.isFinite(nextCost) && nextCost < cost) {
        const gain = (cost - nextCost) / cost;
        p = next;
        cost = nextCost;
        lambda = Math.max(1e-7, lambda / 3);
        improved = true;
        path.push([...p]);
        if (gain < 1e-10) return { path, ok: true };
        break;
      }
      lambda *= 4;
    }
    if (!improved) break;
  }
  const best = BEST[c.id];
  const ok = !best || rmse(c, p, years) <= rmse(c, best, years) * 1.02 || years !== YEARS;
  return { path, ok };
}

const BEST: Partial<Record<CartridgeId, Params>> = {};
for (const c of CARTRIDGES) {
  const found = search(c, c.id === "scurve" ? [0.3, 2008] : c.id === "exponential" ? [0.15, 10] : c.start);
  BEST[c.id] = found.path[found.path.length - 1];
}

export const bestOf = (id: CartridgeId) => BEST[id]!;
export const BEST_MISS = Math.min(...CARTRIDGES.map((c) => rmse(c, bestOf(c.id))));

export const forecastOf = (id: CartridgeId) => {
  const c = cartridge(id);
  const found = search(c, bestOf(id), EARLY);
  return found.path[found.path.length - 1];
};
