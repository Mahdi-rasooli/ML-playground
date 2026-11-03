import { OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Label } from "../../components/three/Label";
import { miss, predict, type Car, type Plate } from "./model";

export type View = "side" | "3d";

const X = (engine: number) => (engine - 4) * 1.15;
const Z = (fuel: number) => (16 - fuel) * 0.32;
const Y = (co2: number) => (co2 - 100) * 0.012;

const ENGINE_SPAN: [number, number] = [0.6, 7.4];
const FUEL_SPAN: [number, number] = [4.5, 27.5];
const TARGET = new THREE.Vector3(0, 2.3, 0);
const CAMERAS: Record<View, THREE.Vector3> = {
  side: new THREE.Vector3(0, 1.9, 19),
  "3d": new THREE.Vector3(17.5, 11.5, 19.5),
};

interface Palette {
  floor: string;
  grid: string;
  text: string;
  peg: string;
  test: string;
  mystery: string;
  ethanol: string;
  diesel: string;
  spring: string;
  stretched: string;
  plate: string;
  flag: string;
}

const PALETTES: Record<"dark" | "light", Palette> = {
  dark: { floor: "#161616", grid: "#3a3a3a", text: "#a3a3a3", peg: "#d4d4d4", test: "#6b9bff", mystery: "#f5b942", ethanol: "#6be0a0", diesel: "#c38bff", spring: "#8a8a8a", stretched: "#ff6b6b", plate: "#f5b942", flag: "#ffffff" },
  light: { floor: "#e9e9e5", grid: "#c4c4c0", text: "#57575a", peg: "#3a3a3e", test: "#3e63dd", mystery: "#c98a0b", ethanol: "#1f8a57", diesel: "#8e4ec6", spring: "#8a8a8f", stretched: "#e5484d", plate: "#c98a0b", flag: "#000000" },
};

export interface ShownCar {
  car: Car;
  kind: "train" | "test" | "mystery";
}

interface Props {
  plate: Plate;
  cars: ShownCar[];
  view: View;
  dark: boolean;
  revealed: boolean;
  flagged: Set<string>;
  onPick?: (name: string) => void;
}

function CameraRig({ view }: { view: View }) {
  const controls = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  const moving = useRef(true);
  const camera = useThree((state) => state.camera);
  const aspect = useThree((state) => state.size.width / Math.max(1, state.size.height));
  const goal = useMemo(() => {
    const reach = Math.min(2.3, Math.max(1, (view === "side" ? 1.45 : 1.35) / aspect));
    return CAMERAS[view].clone().sub(TARGET).multiplyScalar(reach).add(TARGET);
  }, [view, aspect]);
  useLayoutEffect(() => {
    moving.current = true;
  }, [goal]);
  useFrame((_, dt) => {
    if (!moving.current) return;
    camera.position.lerp(goal, 1 - Math.exp(-dt * 2.6));
    camera.lookAt(TARGET);
    if (controls.current) controls.current.target.copy(TARGET);
    if (camera.position.distanceTo(goal) < 0.02) {
      camera.position.copy(goal);
      moving.current = false;
    }
  });
  return <OrbitControls ref={controls} enabled={view === "3d"} enablePan={false} minDistance={12} maxDistance={60} maxPolarAngle={Math.PI / 2.05} target={TARGET} />;
}

function Floor({ palette, view }: { palette: Palette; view: View }) {
  const lines = useMemo(() => {
    const points: number[] = [];
    for (let engine = 1; engine <= 7; engine += 1) points.push(X(engine), 0.005, Z(FUEL_SPAN[0]), X(engine), 0.005, Z(FUEL_SPAN[1]));
    for (let fuel = 5; fuel <= 25; fuel += 5) points.push(X(ENGINE_SPAN[0]), 0.005, Z(fuel), X(ENGINE_SPAN[1]), 0.005, Z(fuel));
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    return geometry;
  }, []);
  const axis = useMemo(() => {
    const points: number[] = [];
    const x = X(ENGINE_SPAN[0]);
    const z = Z(FUEL_SPAN[1]);
    points.push(x, 0, z, x, Y(450), z);
    for (let co2 = 100; co2 <= 450; co2 += 50) points.push(x, Y(co2), z, x + 0.25, Y(co2), z);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    return geometry;
  }, []);
  const width = X(ENGINE_SPAN[1]) - X(ENGINE_SPAN[0]);
  const depth = Z(FUEL_SPAN[0]) - Z(FUEL_SPAN[1]);
  return (
    <group>
      <mesh position={[(X(ENGINE_SPAN[0]) + X(ENGINE_SPAN[1])) / 2, -0.16, (Z(FUEL_SPAN[0]) + Z(FUEL_SPAN[1])) / 2]}>
        <boxGeometry args={[width + 0.5, 0.3, depth + 0.5]} />
        <meshStandardMaterial color={palette.floor} roughness={0.9} />
      </mesh>
      <lineSegments geometry={lines}>
        <lineBasicMaterial color={palette.grid} />
      </lineSegments>
      <lineSegments geometry={axis}>
        <lineBasicMaterial color={palette.text} />
      </lineSegments>
      {[1, 2, 3, 4, 5, 6, 7].map((engine) => (
        <Label key={`e${engine}`} text={`${engine} L`} position={[X(engine), 0.02, Z(FUEL_SPAN[0]) + 0.55]} color={palette.text} size={0.36} />
      ))}
      {view === "3d" && [5, 10, 15, 20, 25].map((fuel) => (
        <Label key={`f${fuel}`} text={`${fuel}`} position={[X(ENGINE_SPAN[1]) + 0.5, 0.02, Z(fuel)]} color={palette.text} size={0.36} />
      ))}
      {[100, 200, 300, 400].map((co2) => (
        <Label key={`c${co2}`} text={`${co2}`} position={[X(ENGINE_SPAN[0]) - 0.45, Y(co2), Z(FUEL_SPAN[1])]} color={palette.text} size={0.34} />
      ))}
      <Label text="engine size →" position={[0, -0.62, Z(FUEL_SPAN[0]) + 0.6]} color={palette.text} size={0.42} />
      {view === "3d" && <Label text="fuel use, L/100 km →" position={[X(ENGINE_SPAN[1]) + 1.2, -0.62, Z(16)]} color={palette.text} size={0.42} />}
      <Label text="CO₂ g/km" position={[X(ENGINE_SPAN[0]), Y(450) + 0.35, Z(FUEL_SPAN[1])]} color={palette.text} size={0.4} />
    </group>
  );
}

function Peg({ shown, color, flagged, flagColor, onPick }: { shown: ShownCar; color: string; flagged: boolean; flagColor: string; onPick?: () => void }) {
  const { car } = shown;
  const height = Math.max(0.02, Y(car.co2));
  return (
    <group
      position={[X(car.engine), 0, Z(car.fuel)]}
      onClick={
        onPick
          ? (event) => {
              event.stopPropagation();
              onPick();
            }
          : undefined
      }
      onPointerOver={onPick ? () => (document.body.style.cursor = "pointer") : undefined}
      onPointerOut={onPick ? () => (document.body.style.cursor = "") : undefined}
    >
      <mesh position={[0, height / 2, 0]}>
        <cylinderGeometry args={[0.035, 0.035, height, 10]} />
        <meshStandardMaterial color={color} roughness={0.45} metalness={0.3} />
      </mesh>
      <mesh position={[0, height, 0]}>
        <sphereGeometry args={[shown.kind === "mystery" ? 0.13 : 0.1, 20, 12]} />
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.2} />
      </mesh>
      {onPick && (
        <mesh position={[0, height, 0]} visible={false}>
          <sphereGeometry args={[0.32, 8, 6]} />
        </mesh>
      )}
      {flagged && (
        <mesh position={[0, height, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.24, 0.025, 8, 32]} />
          <meshBasicMaterial color={flagColor} />
        </mesh>
      )}
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.09, 0.11, 0.04, 16]} />
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>
    </group>
  );
}

const TURNS = 9;
const STEPS = 72;

function useDisposable<T extends { dispose: () => void }>(value: T) {
  useEffect(() => () => value.dispose(), [value]);
  return value;
}

function springGeometry(plate: Plate, cars: ShownCar[], palette: Palette) {
  const calm = new THREE.Color(palette.spring);
  const hot = new THREE.Color(palette.stretched);
  const positions: number[] = [];
  const colors: number[] = [];
  for (const { car } of cars) {
    const x = X(car.engine);
    const z = Z(car.fuel);
    const from = Y(car.co2);
    const to = Y(predict(plate, car));
    const tone = Math.abs(miss(plate, car)) > 30 ? hot : calm;
    const radius = 0.07;
    let previous: number[] | null = null;
    for (let i = 0; i <= STEPS; i += 1) {
      const t = i / STEPS;
      const angle = t * TURNS * Math.PI * 2;
      const lead = t < 0.06 || t > 0.94 ? 0 : radius;
      const point = [x + Math.cos(angle) * lead, from + (to - from) * t, z + Math.sin(angle) * lead];
      if (previous) {
        positions.push(...previous, ...point);
        colors.push(tone.r, tone.g, tone.b, tone.r, tone.g, tone.b);
      }
      previous = point;
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

function Springs({ plate, cars, palette }: { plate: Plate; cars: ShownCar[]; palette: Palette }) {
  const geometry = useDisposable(useMemo(() => springGeometry(plate, cars, palette), [plate, cars, palette]));
  return (
    <lineSegments geometry={geometry}>
      <lineBasicMaterial vertexColors />
    </lineSegments>
  );
}

const fromPoints = (points: number[][], index?: number[]) => {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points.flat(), 3));
  if (index) {
    geometry.setIndex(index);
    geometry.computeVertexNormals();
  }
  return geometry;
};

function PlateMesh({ plate, palette }: { plate: Plate; palette: Palette }) {
  const corners = useMemo(
    () =>
      ([
        [ENGINE_SPAN[0], FUEL_SPAN[0]],
        [ENGINE_SPAN[1], FUEL_SPAN[0]],
        [ENGINE_SPAN[1], FUEL_SPAN[1]],
        [ENGINE_SPAN[0], FUEL_SPAN[1]],
      ] as [number, number][]).map(([engine, fuel]) => [X(engine), Y(predict(plate, { engine, fuel })), Z(fuel)]),
    [plate],
  );
  const surface = useDisposable(useMemo(() => fromPoints(corners, [0, 1, 2, 0, 2, 3]), [corners]));
  const edge = useDisposable(useMemo(() => fromPoints([...corners, corners[0]]), [corners]));
  const jacks = useDisposable(
    useMemo(() => fromPoints([corners[0], corners[1], corners[3]].flatMap((point) => [[point[0], 0, point[2]], [point[0], Math.max(0, point[1]), point[2]]])), [corners]),
  );
  const outline = useMemo(() => new THREE.Line(edge, new THREE.LineBasicMaterial({ color: palette.plate })), [edge, palette.plate]);
  useEffect(() => () => (outline.material as THREE.Material).dispose(), [outline]);

  return (
    <group>
      <mesh geometry={surface}>
        <meshStandardMaterial color={palette.plate} transparent opacity={0.22} side={THREE.DoubleSide} depthWrite={false} roughness={0.2} metalness={0.1} />
      </mesh>
      <primitive object={outline} />
      <lineSegments geometry={jacks}>
        <lineBasicMaterial color={palette.text} />
      </lineSegments>
    </group>
  );
}

export function PlateScene({ plate, cars, view, dark, revealed, flagged, onPick }: Props) {
  const palette = PALETTES[dark ? "dark" : "light"];
  const colorOf = ({ car, kind }: ShownCar) => {
    if (kind === "train") return palette.peg;
    if (kind === "test") return palette.test;
    if (!revealed) return palette.mystery;
    if (car.fuelType.startsWith("ethanol")) return palette.ethanol;
    if (car.fuelType === "diesel") return palette.diesel;
    return palette.peg;
  };
  return (
    <div className="plate-scene" data-view={view}>
      <Canvas camera={{ position: CAMERAS.side.toArray(), fov: 22 }} dpr={[1, 1.5]}>
        <ambientLight intensity={dark ? 0.6 : 0.9} />
        <directionalLight position={[8, 14, 10]} intensity={dark ? 1.3 : 1.1} />
        <directionalLight position={[-8, 6, -6]} intensity={0.35} />
        <CameraRig view={view} />
        <Floor palette={palette} view={view} />
        {cars.map((shown) => (
          <Peg
            key={shown.car.name}
            shown={shown}
            color={colorOf(shown)}
            flagged={flagged.has(shown.car.name)}
            flagColor={palette.flag}
            onPick={shown.kind === "mystery" && onPick ? () => onPick(shown.car.name) : undefined}
          />
        ))}
        <Springs plate={plate} cars={cars} palette={palette} />
        <PlateMesh plate={plate} palette={palette} />
      </Canvas>
    </div>
  );
}
