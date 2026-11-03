import type { Point3, Projection, SolidPaths } from "./iso-kit";

export interface Frame {
  o: Point3;
  a: Point3;
  u: Point3;
  v: Point3;
}

export interface LatheOptions {
  steps?: number;
  bevel?: number;
  rims?: "all" | "none" | "first" | "last" | "ends";
  smooth?: boolean | "auto";
}

export function frameAlong(o: Point3, a: Point3): Frame;
export function disc(s0: number, s1: number, r: number, F: Frame, P: Projection, options?: LatheOptions): SolidPaths;
export function ringBand(s0: number, s1: number, rIn: number, rOut: number, F: Frame, P: Projection, options?: LatheOptions): SolidPaths;
export function solidOf(profile: Array<[number, number] | [number, number, number]>, F: Frame, P: Projection, options?: LatheOptions): SolidPaths;
export function sphereOf(centre: Point3, r: number, P: Projection, options?: { steps?: number }): SolidPaths;
export function arcOf(F: Frame, s: number, r: number, P: Projection, options?: { slope?: number; least?: number; trim?: number }): string;
export function circleOf(F: Frame, s: number, r: number, P: Projection, steps?: number): string;
