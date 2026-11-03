import { OrbitControls } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { Label } from "../../components/three/Label";
import { RINGS, lifted } from "./model";

const SPREAD = 1.7;
const RISE = 0.55;
const CAMERA = new THREE.Vector3(7.5, 6.5, 8.5);

function FitCamera() {
  const camera = useThree((state) => state.camera);
  const aspect = useThree((state) => state.size.width / Math.max(1, state.size.height));
  useEffect(() => {
    camera.position.copy(CAMERA).multiplyScalar(Math.min(1.9, Math.max(1, 1.25 / aspect)));
    camera.lookAt(0, 1, 0);
  }, [camera, aspect]);
  return null;
}

function Bowl({ lift, dark }: { lift: number; dark: boolean }) {
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const points: number[] = [];
    const rings = 12;
    const spokes = 32;
    const reach = 2.4;
    for (let r = 1; r <= rings; r += 1) {
      const radius = (r / rings) * reach;
      for (let s = 0; s < spokes; s += 1) {
        const a0 = (s / spokes) * Math.PI * 2;
        const a1 = ((s + 1) / spokes) * Math.PI * 2;
        points.push(Math.cos(a0) * radius * SPREAD, lift * radius * radius * RISE, Math.sin(a0) * radius * SPREAD, Math.cos(a1) * radius * SPREAD, lift * radius * radius * RISE, Math.sin(a1) * radius * SPREAD);
      }
    }
    for (let s = 0; s < spokes; s += 2) {
      const a = (s / spokes) * Math.PI * 2;
      for (let r = 0; r < rings; r += 1) {
        const r0 = (r / rings) * reach;
        const r1 = ((r + 1) / rings) * reach;
        points.push(Math.cos(a) * r0 * SPREAD, lift * r0 * r0 * RISE, Math.sin(a) * r0 * SPREAD, Math.cos(a) * r1 * SPREAD, lift * r1 * r1 * RISE, Math.sin(a) * r1 * SPREAD);
      }
    }
    g.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    return g;
  }, [lift]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <lineSegments geometry={geometry}>
      <lineBasicMaterial color={dark ? "#3a3a3a" : "#c4c4c0"} />
    </lineSegments>
  );
}

export function RingLift({ lift, sheet, dark }: { lift: number; sheet: number; dark: boolean }) {
  const inner = dark ? "#6b9bff" : "#3e63dd";
  const outer = dark ? "#f5b942" : "#c98a0b";
  const text = dark ? "#a3a3a3" : "#57575a";
  const cut = Math.sqrt(Math.max(0, sheet)) * SPREAD;
  return (
    <div className="bowl hill" aria-label="Two rings of points on a table, lifted onto a bowl so that a flat sheet can separate them.">
      <Canvas camera={{ position: CAMERA.toArray(), fov: 38 }} dpr={[1, 1.5]}>
        <FitCamera />
        <ambientLight intensity={dark ? 0.6 : 0.9} />
        <directionalLight position={[6, 12, 8]} intensity={dark ? 1.3 : 1.1} />
        <mesh position={[0, -0.06, 0]}>
          <boxGeometry args={[9, 0.12, 9]} />
          <meshStandardMaterial color={dark ? "#161616" : "#e9e9e5"} roughness={0.9} />
        </mesh>
        <Bowl lift={lift} dark={dark} />
        {RINGS.map((dot, i) => (
          <mesh key={i} position={[dot.x * SPREAD, lift * lifted(dot) * RISE + 0.09, dot.y * SPREAD]}>
            <sphereGeometry args={[0.09, 16, 10]} />
            <meshStandardMaterial color={dot.ring ? outer : inner} roughness={0.4} />
          </mesh>
        ))}
        {lift > 0.02 && (
          <mesh position={[0, sheet * RISE * lift, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[8.4, 8.4]} />
            <meshStandardMaterial color={dark ? "#ffffff" : "#18181a"} transparent opacity={0.12} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
        )}
        {lift > 0.98 && (
          <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[Math.max(0.001, cut - 0.03), cut + 0.03, 96]} />
            <meshBasicMaterial color={dark ? "#ffffff" : "#000000"} />
          </mesh>
        )}
        <Label text={lift > 0.5 ? "lifted: height = x² + y²" : "the table: x and y"} position={[0, 3.6, -4.2]} color={text} size={0.42} />
        <OrbitControls enablePan={false} minDistance={7} maxDistance={24} maxPolarAngle={Math.PI / 2.05} target={[0, 1, 0]} />
      </Canvas>
    </div>
  );
}
