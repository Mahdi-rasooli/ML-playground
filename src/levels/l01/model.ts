import fuel from "../../data/fuel.json";

export interface Car {
  name: string;
  engine: number;
  co2: number;
  test: boolean;
}

export interface Line {
  w: number;
  b: number;
}

export interface Rod {
  left: number;
  right: number;
}

export const CARS: Car[] = fuel.cars;
export const TRAIN = CARS.filter((car) => !car.test);
export const TEST = CARS.filter((car) => car.test);
export const FULL_FIT: Line = { w: fuel.fullFit.slope, b: fuel.fullFit.intercept };
export const SOURCE = fuel.source;
export const ROWS = fuel.rows;

export const ENGINE_MIN = 0.5;
export const ENGINE_MAX = 7;
export const CO2_MIN = 80;
export const CO2_MAX = 420;

export const ROD_LEFT = 0.5;
export const ROD_RIGHT = 7;

export const toLine = ({ left, right }: Rod): Line => {
  const w = (right - left) / (ROD_RIGHT - ROD_LEFT);
  return { w, b: left - w * ROD_LEFT };
};

export const toRod = ({ w, b }: Line): Rod => ({ left: w * ROD_LEFT + b, right: w * ROD_RIGHT + b });

export const predict = ({ w, b }: Line, engine: number) => w * engine + b;

export function fit(cars: Car[]): Line {
  const n = cars.length;
  const mx = cars.reduce((sum, car) => sum + car.engine, 0) / n;
  const my = cars.reduce((sum, car) => sum + car.co2, 0) / n;
  let sxy = 0;
  let sxx = 0;
  for (const car of cars) {
    sxy += (car.engine - mx) * (car.co2 - my);
    sxx += (car.engine - mx) ** 2;
  }
  const w = sxy / sxx;
  return { w, b: my - w * mx };
}

export const mse = (line: Line, cars: Car[]) => cars.reduce((sum, car) => sum + (predict(line, car.engine) - car.co2) ** 2, 0) / cars.length;

export const mae = (line: Line, cars: Car[]) => cars.reduce((sum, car) => sum + Math.abs(predict(line, car.engine) - car.co2), 0) / cars.length;

export const BEST = fit(TRAIN);
export const BEST_MSE = mse(BEST, TRAIN);

export interface Springs {
  rod: Rod;
  speed: Rod;
}

const STIFFNESS = 120;
const DAMPING = 6;
const SUBSTEP = 1 / 240;

export function settleStep(state: Springs, cars: Car[], dt: number, held: { left: boolean; right: boolean } = { left: false, right: false }): Springs {
  let { left, right } = state.rod;
  let { left: vl, right: vr } = state.speed;
  const n = cars.length;
  for (let elapsed = 0; elapsed < dt; elapsed += SUBSTEP) {
    let fl = 0;
    let fr = 0;
    for (const car of cars) {
      const t = (car.engine - ROD_LEFT) / (ROD_RIGHT - ROD_LEFT);
      const stretch = left * (1 - t) + right * t - car.co2;
      fl -= stretch * (1 - t);
      fr -= stretch * t;
    }
    vl += ((STIFFNESS * fl) / n - DAMPING * vl) * SUBSTEP;
    vr += ((STIFFNESS * fr) / n - DAMPING * vr) * SUBSTEP;
    if (held.left) vl = 0;
    if (held.right) vr = 0;
    left += vl * SUBSTEP;
    right += vr * SUBSTEP;
  }
  return { rod: { left, right }, speed: { left: vl, right: vr } };
}

export const isSettled = (state: Springs, cars: Car[]) => {
  const target = toRod(fit(cars));
  return Math.abs(state.speed.left) + Math.abs(state.speed.right) < 0.6 && Math.abs(state.rod.left - target.left) + Math.abs(state.rod.right - target.right) < 0.8;
};

export function starsFor(ratio: number) {
  if (ratio <= 1.05) return 2;
  return 1;
}

export const START_ROD: Rod = { left: 330, right: 190 };
