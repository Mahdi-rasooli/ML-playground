import { OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { BEST, TRAIN, mse, type Car, type Line } from "./model";

const MEAN_X = TRAIN.reduce((sum, car) => sum + car.engine, 0) / TRAIN.length;
const heightOf = (line: Line) => line.w * MEAN_X + line.b;
const BEST_C = heightOf(BEST);

const W_RANGE: [number, number] = [BEST.w - 66, BEST.w + 66];
const C_RANGE: [number, number] = [BEST_C - 96, BEST_C + 96];
const SIZE = 8;
const RISE = 3;
const GRID = 48;

interface Props {
  line: Line;
  cars: Car[];
  trail: Line[];
  showBest: boolean;
  dark: boolean;
}

const toX = (w: number) => ((w - W_RANGE[0]) / (W_RANGE[1] - W_RANGE[0]) - 0.5) * SIZE;
const toZ = (c: number) => -((c - C_RANGE[0]) / (C_RANGE[1] - C_RANGE[0]) - 0.5) * SIZE;
const fromWC = (w: number, c: number): Line => ({ w, b: c - w * MEAN_X });
const onDish = (line: Line) => {
  const u = ((line.w - W_RANGE[0]) / (W_RANGE[1] - W_RANGE[0])) * 2 - 1;
  const v = ((heightOf(line) - C_RANGE[0]) / (C_RANGE[1] - C_RANGE[0])) * 2 - 1;
  const r = Math.max(1, Math.hypot(u, v) / 0.985);
  const w = ((u / r + 1) / 2) * (W_RANGE[1] - W_RANGE[0]) + W_RANGE[0];
  const c = ((v / r + 1) / 2) * (C_RANGE[1] - C_RANGE[0]) + C_RANGE[0];
  return { w, c };
};

function useHeight(cars: Car[]) {
  return useMemo(() => {
    const floor = mse(BEST, cars);
    const rims = [fromWC(W_RANGE[0], BEST_C), fromWC(W_RANGE[1], BEST_C), fromWC(BEST.w, C_RANGE[0]), fromWC(BEST.w, C_RANGE[1])].map((line) => mse(line, cars));
    const top = Math.max(...rims);
    return (line: Line) => ((mse(line, cars) - floor) / (top - floor)) * RISE;
  }, [cars]);
}

function Surface({ cars, dark }: { cars: Car[]; dark: boolean }) {
  const height = useHeight(cars);
  const build = useMemo(
    () => (rings: number, spokes: number) => {
      const positions: number[] = [];
      const colors: number[] = [];
      const indices: number[] = [];
      const low = new THREE.Color(dark ? "#2fbf8f" : "#1f9e74");
      const mid = new THREE.Color(dark ? "#d9c25a" : "#c9a227");
      const high = new THREE.Color(dark ? "#e0605a" : "#d4483f");
      const color = new THREE.Color();
      for (let ring = 0; ring <= rings; ring += 1) {
        const r = ring / rings;
        for (let spoke = 0; spoke < spokes; spoke += 1) {
          const angle = (spoke / spokes) * Math.PI * 2;
          const x = Math.cos(angle) * r * (SIZE / 2);
          const z = Math.sin(angle) * r * (SIZE / 2);
          const w = (x / SIZE + 0.5) * (W_RANGE[1] - W_RANGE[0]) + W_RANGE[0];
          const c = (-z / SIZE + 0.5) * (C_RANGE[1] - C_RANGE[0]) + C_RANGE[0];
          const y = height(fromWC(w, c));
          positions.push(x, y, z);
          const t = Math.sqrt(Math.min(1, y / RISE));
          if (t < 0.45) color.copy(low).lerp(mid, t / 0.45);
          else color.copy(mid).lerp(high, (t - 0.45) / 0.55);
          colors.push(color.r, color.g, color.b);
          if (ring > 0) {
            const a = (ring - 1) * spokes + spoke;
            const b = (ring - 1) * spokes + ((spoke + 1) % spokes);
            const c2 = ring * spokes + spoke;
            const d = ring * spokes + ((spoke + 1) % spokes);
            indices.push(a, c2, b, b, c2, d);
          }
        }
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      return geometry;
    },
    [height, dark],
  );
  const geometry = useMemo(() => build(GRID, 128), [build]);
  const mesh = useMemo(() => build(12, 32), [build]);

  return (
    <group>
      <mesh geometry={geometry}>
        <meshStandardMaterial vertexColors roughness={0.75} metalness={0.05} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={mesh} position={[0, 0.01, 0]}>
        <meshBasicMaterial color={dark ? "#000000" : "#ffffff"} wireframe transparent opacity={dark ? 0.18 : 0.28} />
      </mesh>
    </group>
  );
}

function Marker({ line, cars, color, size }: { line: Line; cars: Car[]; color: string; size: number }) {
  const height = useHeight(cars);
  const { w, c } = onDish(line);
  const y = height(fromWC(w, c));
  const x = toX(w);
  const z = toZ(c);
  return (
    <group position={[x, y, z]}>
      <mesh position={[0, size, 0]} castShadow>
        <sphereGeometry args={[size, 32, 16]} />
        <meshStandardMaterial color={color} roughness={0.3} metalness={0.4} />
      </mesh>
    </group>
  );
}

function Trail({ trail, cars, color }: { trail: Line[]; cars: Car[]; color: string }) {
  const height = useHeight(cars);
  const object = useMemo(() => {
    const points = trail.map((line) => {
      const { w, c } = onDish(line);
      return new THREE.Vector3(toX(w), height(fromWC(w, c)) + 0.06, toZ(c));
    });
    return new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color }));
  }, [trail, height, color]);
  if (trail.length < 2) return null;
  return <primitive object={object} />;
}

function Flag({ cars, dark }: { cars: Car[]; dark: boolean }) {
  const height = useHeight(cars);
  const x = toX(BEST.w);
  const z = toZ(BEST_C);
  const y = height(BEST);
  return (
    <group position={[x, y, z]}>
      <mesh position={[0, 0.6, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 1.2, 8]} />
        <meshStandardMaterial color={dark ? "#e6e6e6" : "#26262a"} />
      </mesh>
      <mesh position={[0.22, 1.08, 0]}>
        <boxGeometry args={[0.44, 0.24, 0.02]} />
        <meshStandardMaterial color="#f5b942" />
      </mesh>
    </group>
  );
}

function Label({ text, position, color }: { text: string; position: [number, number, number]; color: string }) {
  const material = useMemo(() => {
    const canvas = document.createElement("canvas");
    const scale = 4;
    const context = canvas.getContext("2d")!;
    const font = `${11 * scale}px ui-monospace, Menlo, Consolas, monospace`;
    context.font = font;
    canvas.width = Math.ceil(context.measureText(text).width) + 8 * scale;
    canvas.height = 18 * scale;
    context.font = font;
    context.fillStyle = color;
    context.textBaseline = "middle";
    context.fillText(text, 4 * scale, canvas.height / 2);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return { material: new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }), aspect: canvas.width / canvas.height };
  }, [text, color]);
  useEffect(() => () => {
    material.material.map?.dispose();
    material.material.dispose();
  }, [material]);
  const height = 0.62;
  return <sprite material={material.material} position={position} scale={[height * material.aspect, height, 1]} />;
}

function Labels({ dark }: { dark: boolean }) {
  const color = dark ? "#a3a3a3" : "#57575a";
  return (
    <>
      <Label text="rod tilt (slope w) →" position={[0, 0, -SIZE / 2 - 0.8]} color={color} />
      <Label text="← rod height" position={[SIZE / 2 + 1.2, 0, 0]} color={color} />
      <Label text="↑ how wrong" position={[-SIZE / 2 + 0.6, RISE + 0.6, SIZE / 2 - 0.6]} color={color} />
    </>
  );
}

export function CostBowl({ line, cars, trail, showBest, dark }: Props) {
  return (
    <div className="bowl" aria-label="A 3D landscape of the error for every possible line. Your rod is the ball; the lowest point is the best line.">
      <Canvas camera={{ position: [8, 9.5, -8], fov: 40 }} dpr={[1, 1.5]}>
        <ambientLight intensity={dark ? 0.55 : 0.8} />
        <directionalLight position={[6, 12, 8]} intensity={dark ? 1.4 : 1.2} />
        <group position={[0, -1.6, 0]}>
          <Surface cars={cars} dark={dark} />
          <Trail trail={trail} cars={cars} color={dark ? "#ffffff" : "#000000"} />
          <Marker line={line} cars={cars} color={dark ? "#ffffff" : "#18181a"} size={0.3} />
          {showBest && <Flag cars={cars} dark={dark} />}
          <Labels dark={dark} />
        </group>
        <OrbitControls enablePan={false} minDistance={8} maxDistance={22} maxPolarAngle={Math.PI / 2.05} autoRotate={false} />
      </Canvas>
    </div>
  );
}
