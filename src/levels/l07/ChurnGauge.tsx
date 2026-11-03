import { useLayoutEffect, useRef } from "react";
import * as G from "./gauge";

const toViewBox = (svg: SVGSVGElement, clientX: number, clientY: number) => {
  const matrix = svg.getScreenCTM();
  if (!matrix) return { x: 0, y: 0 };
  const p = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
  return { x: p.x, y: p.y };
};

export function ChurnGauge({ threshold, revealed, onThreshold, label }: { threshold: number; revealed: boolean; onThreshold?: (t: number) => void; label: string }) {
  const svg = useRef<SVGSVGElement>(null);
  const behind = useRef<SVGGElement>(null);
  const front = useRef<SVGGElement>(null);
  const gate = useRef<SVGGElement>(null);
  const dragging = useRef(false);

  useLayoutEffect(() => {
    behind.current!.innerHTML = G.tokensSvg(threshold, revealed, "behind");
    front.current!.innerHTML = G.tokensSvg(threshold, revealed, "front");
    gate.current!.innerHTML = G.gateSvg(threshold);
  }, [threshold, revealed]);

  const move = (clientX: number, clientY: number) => {
    if (!svg.current || !onThreshold) return;
    const p = toViewBox(svg.current, clientX, clientY);
    onThreshold(Math.round(G.screenToThreshold(p.x, p.y) * 100) / 100);
  };

  return (
    <svg
      ref={svg}
      className="iso-svg sb-svg gauge-svg"
      data-live={onThreshold ? "" : undefined}
      viewBox={`0 0 ${G.WIDTH} ${G.HEIGHT}`}
      role="img"
      aria-label={label}
      onPointerDown={(event) => {
        if (!onThreshold) return;
        dragging.current = true;
        event.currentTarget.setPointerCapture(event.pointerId);
        move(event.clientX, event.clientY);
      }}
      onPointerMove={(event) => dragging.current && move(event.clientX, event.clientY)}
      onPointerUp={() => (dragging.current = false)}
      onPointerCancel={() => (dragging.current = false)}
    >
      <g dangerouslySetInnerHTML={{ __html: G.STATIC }} />
      <g ref={behind} />
      <g ref={gate} />
      <g ref={front} />
    </svg>
  );
}
