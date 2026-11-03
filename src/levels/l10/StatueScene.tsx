import { OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Label } from "../../components/three/Label";
import { BOUNDS, CELL, CELLS, leavesOf, type Tree } from "./model";

const K = 0.9;
const LAT_C = (BOUNDS.latMin + BOUNDS.latMax) / 2;
const LON_C = (BOUNDS.lonMin + BOUNDS.lonMax) / 2;
const RISE = 0.4;
const SIDE = (CELL / 100) * K * 0.92;

const toX = (lon: number) => ((lon - LON_C) / 100) * K;
const toZ = (lat: number) => (-(lat - LAT_C) / 100) * K;
const clampLat = (v: number) => Math.min(BOUNDS.latMax + 20, Math.max(BOUNDS.latMin - 20, v));
const clampLon = (v: number) => Math.min(BOUNDS.lonMax + 20, Math.max(BOUNDS.lonMin - 20, v));

const CITIES: Array<{ name: string; lat: number; lon: number }> = [
  { name: "San Francisco", lat: 3777, lon: -12242 },
  { name: "Los Angeles", lat: 3405, lon: -11824 },
  { name: "San Diego", lat: 3272, lon: -11716 },
];

export interface Palette {
  clay: string;
  high: string;
  low: string;
  ghost: string;
  floor: string;
  text: string;
}

const tmp = new THREE.Object3D();
const colour = new THREE.Color();

/** The statue: one clay column per map square, as tall as the model's average prediction there, coloured by how far off it is. */
function Columns({ heights, palette }: { heights: number[]; palette: Palette }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const shown = useRef<Float64Array | null>(null);
  const goal = useRef(heights);
  const colours = useMemo(() => ({ clay: new THREE.Color(palette.clay), high: new THREE.Color(palette.high), low: new THREE.Color(palette.low) }), [palette]);

  useLayoutEffect(() => {
    goal.current = heights;
    if (!shown.current) shown.current = Float64Array.from(heights);
  }, [heights]);

  useFrame((_, delta) => {
    const shownNow = shown.current;
    const target = goal.current;
    const instanced = mesh.current;
    if (!shownNow || !instanced) return;
    const t = 1 - Math.exp(-delta * 12);
    for (let c = 0; c < CELLS.length; c += 1) {
      shownNow[c] += (target[c] - shownNow[c]) * t;
      const h = Math.max(0.02, shownNow[c]) * RISE;
      tmp.position.set(toX(CELLS[c].lon), h / 2, toZ(CELLS[c].lat));
      tmp.scale.set(SIDE, h, SIDE);
      tmp.updateMatrix();
      instanced.setMatrixAt(c, tmp.matrix);
      const off = shownNow[c] - CELLS[c].target;
      const amount = Math.min(1, Math.max(0, (Math.abs(off) - 0.15) / 1.2));
      colour.copy(colours.clay).lerp(off > 0 ? colours.high : colours.low, amount);
      instanced.setColorAt(c, colour);
    }
    instanced.instanceMatrix.needsUpdate = true;
    if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, CELLS.length]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial roughness={0.85} metalness={0} />
    </instancedMesh>
  );
}

/** The target statue: a thin plate at the true average price of each square. */
function Ghosts({ color }: { color: string }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const instanced = mesh.current!;
    CELLS.forEach((cell, c) => {
      tmp.position.set(toX(cell.lon), cell.target * RISE, toZ(cell.lat));
      tmp.scale.set(SIDE * 0.86, 0.02, SIDE * 0.86);
      tmp.updateMatrix();
      instanced.setMatrixAt(c, tmp.matrix);
    });
    instanced.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, CELLS.length]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial color={color} transparent opacity={0.55} depthWrite={false} />
    </instancedMesh>
  );
}

/** The latest stroke on the floor: each leaf of the tree is a rectangle, warm where it raised the clay and cool where it cut it down. */
function Stroke({ tree, palette }: { tree: Tree; palette: Palette }) {
  const geometry = useMemo(() => {
    const up: number[] = [];
    const down: number[] = [];
    const lines: number[] = [];
    for (const leaf of leavesOf(tree)) {
      const [la, lb, oa, ob] = leaf.box;
      const x0 = toX(clampLon(oa));
      const x1 = toX(clampLon(ob));
      const z0 = toZ(clampLat(la));
      const z1 = toZ(clampLat(lb));
      const target = leaf.value > 0 ? up : down;
      target.push(x0, 0.01, z0, x1, 0.01, z0, x1, 0.01, z1, x0, 0.01, z0, x1, 0.01, z1, x0, 0.01, z1);
      lines.push(x0, 0.015, z0, x1, 0.015, z0, x1, 0.015, z0, x1, 0.015, z1, x1, 0.015, z1, x0, 0.015, z1, x0, 0.015, z1, x0, 0.015, z0);
    }
    const make = (points: number[]) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
      return g;
    };
    return { up: make(up), down: make(down), lines: make(lines) };
  }, [tree]);
  useEffect(() => () => {
    geometry.up.dispose();
    geometry.down.dispose();
    geometry.lines.dispose();
  }, [geometry]);
  return (
    <group>
      <mesh geometry={geometry.up}>
        <meshBasicMaterial color={palette.high} transparent opacity={0.12} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh geometry={geometry.down}>
        <meshBasicMaterial color={palette.low} transparent opacity={0.12} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <lineSegments geometry={geometry.lines}>
        <lineBasicMaterial color={palette.text} transparent opacity={0.7} />
      </lineSegments>
    </group>
  );
}

const CAMERA = new THREE.Vector3(1.3, 9.2, 8.4);

function FitCamera() {
  const camera = useThree((state) => state.camera);
  const aspect = useThree((state) => state.size.width / Math.max(1, state.size.height));
  useEffect(() => {
    const reach = Math.min(1.9, Math.max(1.05, 1.35 / aspect));
    camera.position.copy(CAMERA).multiplyScalar(reach);
    camera.lookAt(0, 0.4, 0.4);
  }, [camera, aspect]);
  return null;
}

export function StatueScene({ heights, tree, ghosts, palette, label }: { heights: number[]; tree: Tree | null; ghosts: boolean; palette: Palette; label: string }) {
  const floor: [number, number, number] = [toX(BOUNDS.lonMax) - toX(BOUNDS.lonMin) + 1.2, 0.1, toZ(BOUNDS.latMin) - toZ(BOUNDS.latMax) + 1.2];
  return (
    <div className="bowl statue" role="img" aria-label={label}>
      <Canvas camera={{ position: CAMERA.toArray(), fov: 38 }} dpr={[1, 1.5]}>
        <FitCamera />
        <ambientLight intensity={0.75} />
        <directionalLight position={[-6, 12, 7]} intensity={1.3} />
        <directionalLight position={[8, 6, -4]} intensity={0.35} />
        <mesh position={[0, -0.06, 0]}>
          <boxGeometry args={floor} />
          <meshStandardMaterial color={palette.floor} roughness={1} />
        </mesh>
        {tree && <Stroke tree={tree} palette={palette} />}
        <Columns heights={heights} palette={palette} />
        {ghosts && <Ghosts color={palette.ghost} />}
        {CITIES.map((city) => (
          <Label key={city.name} text={city.name} position={[toX(city.lon) - 1.1, 2.3, toZ(city.lat)]} color={palette.text} size={0.36} />
        ))}
        <Label text="N ↑" position={[toX(BOUNDS.lonMin) - 0.3, 0.2, toZ(BOUNDS.latMax) - 0.3]} color={palette.text} size={0.4} />
        <OrbitControls enablePan={false} minDistance={6} maxDistance={30} maxPolarAngle={Math.PI / 2.1} target={[0, 0.4, 0.4]} />
      </Canvas>
    </div>
  );
}
