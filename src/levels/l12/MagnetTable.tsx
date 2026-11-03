import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import * as T from "./magnetTable";
import type { Point } from "./model";

interface Props {
  points: Point[];
  axes: T.Axes;
  labels: number[] | null;
  centres: Point[] | null;
  targets?: Point[] | null;
  customers?: { labels: number[]; ringed: Set<number>; xName: string; yName: string; xr: [number, number]; yr: [number, number] } | null;
  onMove?: (magnet: number, to: Point) => void;
  label: string;
}

const toViewBox = (svg: SVGSVGElement, clientX: number, clientY: number) => {
  const matrix = svg.getScreenCTM();
  if (!matrix) return { x: 0, y: 0 };
  const p = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
  return { x: p.x, y: p.y };
};

export function MagnetTable({ points, axes, labels, centres, targets, customers, onMove, label }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const filings = useRef<SVGGElement>(null);
  const magnets = useRef<SVGGElement>(null);
  const extras = useRef<SVGGElement>(null);
  const [held, setHeld] = useState<number | null>(null);
  const [selected, setSelected] = useState(0);

  useLayoutEffect(() => {
    filings.current!.innerHTML = customers ? T.dotsSvg(points, axes, customers.labels, customers.ringed) : T.filingsSvg(points, axes, labels, centres);
  }, [points, axes, labels, centres, customers]);

  useLayoutEffect(() => {
    magnets.current!.innerHTML = centres && !customers ? T.magnetsSvg(centres, axes, held) : "";
  }, [centres, axes, held, customers]);

  useLayoutEffect(() => {
    extras.current!.innerHTML = (targets ? T.targetsSvg(targets, axes) : "") + (customers ? T.axisLabelsSvg(customers.xName, customers.yName, axes, customers.xr, customers.yr) : "");
  }, [targets, axes, customers]);

  const tableAt = (event: PointerEvent<SVGSVGElement>, z: number) => {
    const p = toViewBox(svg.current!, event.clientX, event.clientY);
    return T.screenToTable(p.x, p.y, z);
  };

  const clampTo = (v: number) => Math.min(T.SIDE_UNITS, Math.max(0, v));

  const down = (event: PointerEvent<SVGSVGElement>) => {
    if (!onMove || !centres) return;
    const node = (event.target as Element).closest("[data-magnet]");
    let pick = node ? Number((node as SVGGElement).dataset.magnet) : -1;
    if (pick < 0) {
      const at = tableAt(event, T.MAGNET_TOP / 2);
      let best = Infinity;
      centres.forEach((c, j) => {
        const [x, y] = T.toTable(c, axes);
        const d = Math.hypot(x - at.x, y - at.y);
        if (d < best && d < 30) {
          best = d;
          pick = j;
        }
      });
    }
    if (pick < 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setHeld(pick);
    setSelected(pick);
  };

  const move = (event: PointerEvent<SVGSVGElement>) => {
    if (held === null || !onMove) return;
    const at = tableAt(event, T.MAGNET_TOP / 2);
    onMove(held, T.fromTable(clampTo(at.x), clampTo(at.y), axes));
  };

  const keys = (event: KeyboardEvent<SVGSVGElement>) => {
    if (!onMove || !centres) return;
    const n = Number(event.key);
    if (n >= 1 && n <= centres.length) {
      setSelected(n - 1);
      return;
    }
    const steps: Record<string, [number, number]> = { ArrowLeft: [-0.25, 0], ArrowRight: [0.25, 0], ArrowUp: [0, 0.25], ArrowDown: [0, -0.25] };
    const step = steps[event.key];
    if (!step) return;
    event.preventDefault();
    const c = centres[selected];
    const next: Point = [c[0] + step[0], c[1] + step[1]];
    const [tx, ty] = T.toTable(next, axes);
    onMove(selected, T.fromTable(clampTo(tx), clampTo(ty), axes));
  };

  return (
    <svg
      ref={svg}
      className="iso-svg sb-svg magnet-svg"
      viewBox={`0 0 ${T.WIDTH} ${T.HEIGHT}`}
      role={onMove ? "application" : "img"}
      aria-label={onMove ? `${label} Drag a magnet, or press 1 to ${centres?.length ?? 4} to pick one and move it with the arrow keys.` : label}
      tabIndex={onMove ? 0 : undefined}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={() => setHeld(null)}
      onPointerCancel={() => setHeld(null)}
      onKeyDown={keys}
      data-holding={held !== null || undefined}
    >
      <g dangerouslySetInnerHTML={{ __html: T.STATIC }} />
      <g ref={filings} />
      <g ref={extras} />
      <g ref={magnets} />
    </svg>
  );
}
