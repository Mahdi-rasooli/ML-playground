import { useLayoutEffect, useMemo, useRef } from "react";
import { INCOME_MAX } from "./model";
import { useVote } from "./useVote";
import * as T from "./table";

interface Props {
  point: { income: number; ed: number };
  k: number;
  stretch: number;
  onPoint: (point: { income: number; ed: number }) => void;
  label: string;
}

const toViewBox = (svg: SVGSVGElement, clientX: number, clientY: number) => {
  const matrix = svg.getScreenCTM();
  if (!matrix) return { x: 0, y: 0 };
  const p = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
  return { x: p.x, y: p.y };
};

export function NeighbourTable({ point, k, stretch, onPoint, label }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const streets = useRef<SVGGElement>(null);
  const pins = useRef<SVGGElement>(null);
  const puck = useRef<SVGGElement>(null);
  const tally = useRef<SVGGElement>(null);
  const lever = useRef<SVGGElement>(null);
  const dragging = useRef(false);
  const result = useVote(point, k, stretch);
  const near = useMemo(() => new Set(result.neighbours), [result]);

  useLayoutEffect(() => {
    streets.current!.innerHTML = T.streetsSvg(stretch);
    lever.current!.innerHTML = T.leverSvg(T.leverT(stretch));
  }, [stretch]);

  useLayoutEffect(() => {
    pins.current!.innerHTML = T.pinsSvg(stretch, near);
  }, [stretch, near]);

  useLayoutEffect(() => {
    puck.current!.innerHTML = T.puckSvg(point, stretch, result);
    tally.current!.innerHTML = T.tallySvg(result.counts, result.winner);
  }, [point, stretch, result]);

  const place = (clientX: number, clientY: number) => {
    if (!svg.current) return;
    const p = toViewBox(svg.current, clientX, clientY);
    const at = T.screenToTable(p.x, p.y, 3);
    const income = Math.round(Math.min(INCOME_MAX, Math.max(0, at.x)));
    const ed = Math.round(Math.min(5, Math.max(1, at.y / stretch + 3)));
    if (income !== point.income || ed !== point.ed) onPoint({ income, ed });
  };

  const keys = (event: React.KeyboardEvent) => {
    const moves: Record<string, [number, number]> = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    onPoint({ income: Math.min(INCOME_MAX, Math.max(0, point.income + move[0])), ed: Math.min(5, Math.max(1, point.ed + move[1])) });
  };

  return (
    <svg
      ref={svg}
      className="iso-svg sb-svg nb-svg"
      viewBox={`0 0 ${T.WIDTH} ${T.HEIGHT}`}
      role="application"
      aria-label={label}
      tabIndex={0}
      onPointerDown={(event) => {
        dragging.current = true;
        event.currentTarget.setPointerCapture(event.pointerId);
        place(event.clientX, event.clientY);
      }}
      onPointerMove={(event) => dragging.current && place(event.clientX, event.clientY)}
      onPointerUp={() => (dragging.current = false)}
      onPointerCancel={() => (dragging.current = false)}
      onKeyDown={keys}
    >
      <g dangerouslySetInnerHTML={{ __html: T.STATIC }} />
      <g ref={streets} />
      <g ref={lever} />
      <g ref={pins} />
      <g ref={puck} />
      <g ref={tally} />
    </svg>
  );
}
