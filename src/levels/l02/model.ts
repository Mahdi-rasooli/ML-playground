import plate from "../../data/plate.json";

export interface Car {
  name: string;
  engine: number;
  fuel: number;
  fuelType: string;
  co2: number;
  role: string;
}

export interface Plate {
  height: number;
  engine: number;
  fuel: number;
}

export const CARS: Car[] = plate.cars;
export const TRAIN = CARS.filter((car) => car.role === "train");
export const TEST = CARS.filter((car) => car.role === "test");
export const MYSTERY = CARS.filter((car) => car.role === "mystery");
export const SOURCE = plate.source;

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

export const MEAN_ENGINE = mean(TRAIN.map((car) => car.engine));
export const MEAN_FUEL = mean(TRAIN.map((car) => car.fuel));

export const predict = (p: Plate, car: { engine: number; fuel: number }) => p.height + p.engine * (car.engine - MEAN_ENGINE) + p.fuel * (car.fuel - MEAN_FUEL);

export const miss = (p: Plate, car: Car) => predict(p, car) - car.co2;

export const rmse = (p: Plate, cars: Car[]) => Math.sqrt(mean(cars.map((car) => miss(p, car) ** 2)));

export const mae = (p: Plate, cars: Car[]) => mean(cars.map((car) => Math.abs(miss(p, car))));

function solve3(a: number[][], b: number[]) {
  const m = a.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < 3; col += 1) {
    let pivot = col;
    for (let row = col + 1; row < 3; row += 1) if (Math.abs(m[row][col]) > Math.abs(m[pivot][col])) pivot = row;
    [m[col], m[pivot]] = [m[pivot], m[col]];
    for (let row = 0; row < 3; row += 1) {
      if (row === col) continue;
      const factor = m[row][col] / m[col][col];
      for (let k = col; k < 4; k += 1) m[row][k] -= factor * m[col][k];
    }
  }
  return m.map((row, i) => row[3] / m[i][i]);
}

export function fitPlate(cars: Car[]): Plate {
  const rows = cars.map((car) => [1, car.engine - MEAN_ENGINE, car.fuel - MEAN_FUEL]);
  const a = [0, 1, 2].map((i) => [0, 1, 2].map((j) => rows.reduce((sum, row) => sum + row[i] * row[j], 0)));
  const b = [0, 1, 2].map((i) => rows.reduce((sum, row, at) => sum + row[i] * cars[at].co2, 0));
  const [height, engine, fuel] = solve3(a, b);
  return { height, engine, fuel };
}

export function fitLine(cars: Car[]): Plate {
  const height = mean(cars.map((car) => car.co2));
  const dx = cars.map((car) => car.engine - MEAN_ENGINE);
  const engine = cars.reduce((sum, car, at) => sum + dx[at] * (car.co2 - height), 0) / dx.reduce((sum, value) => sum + value * value, 0);
  return { height, engine, fuel: 0 };
}

export const BEST = fitPlate(TRAIN);
export const LINE = fitLine(TRAIN);

export const LIMITS = {
  height: [150, 350] as [number, number],
  engine: [-20, 70] as [number, number],
  fuel: [-10, 40] as [number, number],
};

export interface Motion {
  plate: Plate;
  speed: Plate;
}

const STIFFNESS = 400;
const DAMPING = 14;
const SUBSTEP = 1 / 240;

const SPREAD_ENGINE = mean(TRAIN.map((car) => (car.engine - MEAN_ENGINE) ** 2));
const SPREAD_FUEL = mean(TRAIN.map((car) => (car.fuel - MEAN_FUEL) ** 2));

export function settleStep(state: Motion, cars: Car[], dt: number): Motion {
  let { height, engine, fuel } = state.plate;
  let { height: vh, engine: ve, fuel: vf } = state.speed;
  for (let elapsed = 0; elapsed < dt; elapsed += SUBSTEP) {
    let fh = 0;
    let fe = 0;
    let ff = 0;
    for (const car of cars) {
      const stretch = height + engine * (car.engine - MEAN_ENGINE) + fuel * (car.fuel - MEAN_FUEL) - car.co2;
      fh -= stretch;
      fe -= stretch * (car.engine - MEAN_ENGINE);
      ff -= stretch * (car.fuel - MEAN_FUEL);
    }
    const n = cars.length;
    vh += ((STIFFNESS * fh) / n - DAMPING * vh) * SUBSTEP;
    ve += ((STIFFNESS * fe) / n / SPREAD_ENGINE - DAMPING * ve) * SUBSTEP;
    vf += ((STIFFNESS * ff) / n / SPREAD_FUEL - DAMPING * vf) * SUBSTEP;
    height += vh * SUBSTEP;
    engine += ve * SUBSTEP;
    fuel += vf * SUBSTEP;
  }
  return { plate: { height, engine, fuel }, speed: { height: vh, engine: ve, fuel: vf } };
}

export const isSettled = (state: Motion) =>
  Math.abs(state.speed.height) + Math.abs(state.speed.engine) + Math.abs(state.speed.fuel) < 0.05 &&
  Math.abs(state.plate.engine - BEST.engine) < 0.3 &&
  Math.abs(state.plate.fuel - BEST.fuel) < 0.1;

export const MISFIT = 10;
export const MISFITS = new Set(MYSTERY.filter((car) => Math.abs(miss(BEST, car)) > MISFIT).map((car) => car.name));
