import { makePegboard, type Pt } from "../../machines/pegboard";
import { CO2_MAX, CO2_MIN, ENGINE_MAX, ENGINE_MIN, toRod, type Car, type Line, type Rod } from "./model";

export { FACE_Y, GAUGE_SPAN, GAUGE_Z, HEIGHT, PLANE_Y, WIDTH } from "../../machines/pegboard";

export const FUEL_BOARD = makePegboard({
  x: { min: ENGINE_MIN, max: ENGINE_MAX, majors: [1, 2, 3, 4, 5, 6, 7], minor: 0.1, label: "ENGINE L" },
  y: { min: CO2_MIN, max: CO2_MAX, majors: [100, 150, 200, 250, 300, 350, 400], minor: 10, label: "CO₂ g/km" },
  plate: "FIG 01 · LEAST SQUARES",
  gauge: "ENERGY",
  hot: 45,
});

const B = FUEL_BOARD;
const pt = (car: Car): Pt => ({ x: car.engine, y: car.co2 });

export const { P, X, Z, STATIC_BACK, STATIC_FRONT, FACE_CLIP, needleSvg } = B;
export const clampCo2 = B.clampY;
export const pegSvg = (car: Car, style: "train" | "test" | "ghost" | "held") => B.pegSvg(pt(car), style);
export const squaresSvg = (rod: Rod, cars: Car[]) => B.squaresSvg(rod, cars.map(pt));
export const chalkSvg = (line: Line) => B.chalkSvg(toRod(line));
export const errorBarsSvg = (rod: Rod, cars: Car[]) => B.barsSvg((engine) => B.rodAt(rod, engine), cars.map(pt));
export const machineSvg = (rod: Rod, cars: Car[], held: { left: boolean; right: boolean }) => B.machineSvg(rod, cars.map(pt), held);
export const pegScreen = (car: Car) => B.pegScreen(pt(car));
export const screenToEngine = B.screenToX;
export const screenDyToGrams = B.screenDyToY;
