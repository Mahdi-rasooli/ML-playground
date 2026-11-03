import { useEffect, useMemo } from "react";
import * as THREE from "three";

export function Label({ text, position, color, size = 0.62 }: { text: string; position: [number, number, number]; color: string; size?: number }) {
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
  const height = size;
  return <sprite material={material.material} position={position} scale={[height * material.aspect, height, 1]} />;
}
