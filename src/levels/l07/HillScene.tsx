import { OrbitControls } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { Label } from "../../components/three/Label";
import { BEST, MIN_COST, cost, type Weights } from "./model";

const W_RANGE: [number, number] = [-3.2, 1.2];
const B_RANGE: [number, number] = [-3, 1.2];
const SIZE = 8;
const RISE = 3.2;
const CAP = 1.1;
const GRID = 56;

const toX = (w: number) => ((w - W_RANGE[0]) / (W_RANGE[1] - W_RANGE[0]) - 0.5) * SIZE;
const toZ = (b: number) => -((b - B_RANGE[0]) / (B_RANGE[1] - B_RANGE[0]) - 0.5) * SIZE;
const height = (c: number) => (Math.min(CAP, c) - MIN_COST) / (CAP - MIN_COST) * RISE;
const clamp = (value: number, [lo, hi]: [number, number]) => Math.min(hi, Math.max(lo, value));
const place = (p: Weights): [number, number, number] => {
  const w = clamp(p.w, W_RANGE);
  const b = clamp(p.b, B_RANGE);
  return [toX(w), height(cost({ w, b })), toZ(b)];
};

function Surface({ dark }: { dark: boolean }) {
  const geometry = useMemo(() => {
    const plane = new THREE.PlaneGeometry(SIZE, SIZE, GRID, GRID);
    plane.rotateX(-Math.PI / 2);
    const position = plane.attributes.position;
    const colors: number[] = [];
    const low = new THREE.Color(dark ? "#2fbf8f" : "#1f9e74");
    const mid = new THREE.Color(dark ? "#d9c25a" : "#c9a227");
    const high = new THREE.Color(dark ? "#e0605a" : "#d4483f");
    const color = new THREE.Color();
    for (let i = 0; i < position.count; i += 1) {
      const w = (position.getX(i) / SIZE + 0.5) * (W_RANGE[1] - W_RANGE[0]) + W_RANGE[0];
      const b = (-position.getZ(i) / SIZE + 0.5) * (B_RANGE[1] - B_RANGE[0]) + B_RANGE[0];
      const y = height(cost({ w, b }));
      position.setY(i, y);
      const t = Math.sqrt(y / RISE);
      if (t < 0.45) color.copy(low).lerp(mid, t / 0.45);
      else color.copy(mid).lerp(high, (t - 0.45) / 0.55);
      colors.push(color.r, color.g, color.b);
    }
    plane.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    plane.computeVertexNormals();
    return plane;
  }, [dark]);
  const wire = useMemo(() => new THREE.WireframeGeometry(geometry), [geometry]);
  useEffect(() => () => {
    geometry.dispose();
    wire.dispose();
  }, [geometry, wire]);
  return (
    <group>
      <mesh geometry={geometry}>
        <meshStandardMaterial vertexColors roughness={0.75} metalness={0.05} side={THREE.DoubleSide} />
      </mesh>
      <lineSegments geometry={wire} position={[0, 0.006, 0]}>
        <lineBasicMaterial color={dark ? "#000000" : "#ffffff"} transparent opacity={dark ? 0.12 : 0.22} />
      </lineSegments>
    </group>
  );
}

function Trail({ path, dark }: { path: Weights[]; dark: boolean }) {
  const object = useMemo(() => {
    const points = path.map((p) => {
      const [x, y, z] = place(p);
      return new THREE.Vector3(x, y + 0.08, z);
    });
    return new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: dark ? "#ffffff" : "#000000" }));
  }, [path, dark]);
  useEffect(() => () => {
    object.geometry.dispose();
    (object.material as THREE.Material).dispose();
  }, [object]);
  if (path.length < 2) return null;
  return (
    <group>
      <primitive object={object} />
      {path.map((p, i) => {
        const [x, y, z] = place(p);
        return (
          <mesh key={i} position={[x, y + 0.08, z]}>
            <sphereGeometry args={[0.06, 8, 6]} />
            <meshBasicMaterial color={dark ? "#ffffff" : "#000000"} />
          </mesh>
        );
      })}
    </group>
  );
}

const CAMERA = new THREE.Vector3(8.5, 7.5, 9.5);

function FitCamera() {
  const camera = useThree((state) => state.camera);
  const aspect = useThree((state) => state.size.width / Math.max(1, state.size.height));
  useEffect(() => {
    const reach = Math.min(1.9, Math.max(1, 1.25 / aspect));
    camera.position.copy(CAMERA).multiplyScalar(reach);
    camera.lookAt(0, 0, 0);
  }, [camera, aspect]);
  return null;
}

export function HillScene({ at, path, showBest, dark }: { at: Weights; path: Weights[]; showBest: boolean; dark: boolean }) {
  const ball = place(at);
  const flag = place(BEST);
  const text = dark ? "#a3a3a3" : "#57575a";
  return (
    <div className="bowl hill" aria-label="A 3D landscape of log loss for every weight and bias. The ball is the current model; each step of gradient descent moves it downhill.">
      <Canvas camera={{ position: CAMERA.toArray(), fov: 38 }} dpr={[1, 1.5]}>
        <FitCamera />
        <ambientLight intensity={dark ? 0.55 : 0.85} />
        <directionalLight position={[6, 12, 8]} intensity={dark ? 1.4 : 1.1} />
        <group position={[0, -1.4, 0]}>
          <Surface dark={dark} />
          <Trail path={path} dark={dark} />
          <mesh position={[ball[0], ball[1] + 0.26, ball[2]]}>
            <sphereGeometry args={[0.26, 32, 16]} />
            <meshStandardMaterial color={dark ? "#ffffff" : "#18181a"} roughness={0.3} metalness={0.4} />
          </mesh>
          {showBest && (
            <group position={flag}>
              <mesh position={[0, 0.6, 0]}>
                <cylinderGeometry args={[0.025, 0.025, 1.2, 8]} />
                <meshStandardMaterial color={dark ? "#e6e6e6" : "#26262a"} />
              </mesh>
              <mesh position={[0.22, 1.08, 0]}>
                <boxGeometry args={[0.44, 0.24, 0.02]} />
                <meshStandardMaterial color="#f5b942" />
              </mesh>
            </group>
          )}
          <Label text="weight on tenure →" position={[0, 0, SIZE / 2 + 0.8]} color={text} />
          <Label text="bias →" position={[-SIZE / 2 - 0.9, 0, 0]} color={text} />
          <Label text="↑ log loss" position={[-SIZE / 2, RISE + 0.5, -SIZE / 2]} color={text} />
        </group>
        <OrbitControls enablePan={false} minDistance={8} maxDistance={30} maxPolarAngle={Math.PI / 2.05} />
      </Canvas>
    </div>
  );
}
