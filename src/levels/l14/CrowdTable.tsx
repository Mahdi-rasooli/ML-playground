import { useLayoutEffect, useRef, type MouseEvent } from "react";
import type { Flat } from "../../iso/iso-kit";
import * as T from "./crowdTable";
import type { Kind } from "./model";

interface Props {
  table: T.Table;
  screen: Flat[];
  labels: number[];
  kinds: Kind[] | null;
  lens: { ring: Flat[]; centre: Flat; count: number; needed: number } | null;
  mapLabels?: Array<{ at: Flat; text: string }>;
  size?: number;
  onProbe?: (point: number) => void;
  label: string;
}

export function CrowdTable({ table, screen, labels, kinds, lens, mapLabels, size = 1, onProbe, label }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const dots = useRef<SVGGElement>(null);
  const top = useRef<SVGGElement>(null);
  useLayoutEffect(() => {
    dots.current!.innerHTML = T.crowdSvg(screen, labels, kinds, size);
  }, [screen, labels, kinds, size]);
  useLayoutEffect(() => {
    top.current!.innerHTML = (mapLabels ? T.labelsSvg(mapLabels) : "") + (lens ? T.lensSvg(lens.ring, lens.centre, lens.count, lens.needed) : "");
  }, [lens, mapLabels]);

  const click = (event: MouseEvent<SVGSVGElement>) => {
    if (!onProbe) return;
    const matrix = svg.current!.getScreenCTM();
    if (!matrix) return;
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    let best = -1;
    let bestD = Infinity;
    screen.forEach(([x, y], i) => {
      const d = Math.hypot(x - p.x, y - p.y);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    if (best >= 0 && bestD < 16) onProbe(best);
  };

  return (
    <svg ref={svg} className="iso-svg sb-svg crowd-svg" viewBox={`0 0 ${T.WIDTH} ${T.HEIGHT}`} role="img" aria-label={label} onClick={click} data-probe={onProbe ? "" : undefined}>
      <g dangerouslySetInnerHTML={{ __html: table.STATIC }} />
      <g ref={dots} />
      <g ref={top} />
    </svg>
  );
}
