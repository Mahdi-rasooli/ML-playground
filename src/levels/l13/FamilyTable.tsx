import { useLayoutEffect, useRef, type MouseEvent } from "react";
import * as T from "./familyTable";

interface Props {
  points: [number, number][];
  groups: T.Group[];
  axes?: { x: string; y: string };
  onPick?: (point: number, touching: number[]) => void;
  label: string;
}

export function FamilyTable({ points, groups, axes, onPick, label }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const layer = useRef<SVGGElement>(null);
  useLayoutEffect(() => {
    layer.current!.innerHTML = T.bubblesSvg(points, groups, !axes) + (axes ? T.axisSvg(axes.x, axes.y) : "");
  }, [points, groups, axes]);

  const click = (event: MouseEvent<SVGSVGElement>) => {
    if (!onPick) return;
    const matrix = svg.current!.getScreenCTM();
    if (!matrix) return;
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    let best = -1;
    let bestD = Infinity;
    const screen = points.map(T.screenOf);
    screen.forEach(([x, y], i) => {
      const d = Math.hypot(x - p.x, y - p.y);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    if (best < 0 || bestD > 18) return;
    const touching = screen.map(([x, y], i) => (i !== best && Math.hypot(x - screen[best][0], y - screen[best][1]) < 4 ? i : -1)).filter((i) => i >= 0);
    onPick(best, touching);
  };

  return (
    <svg ref={svg} className="iso-svg sb-svg family-svg" viewBox={`0 0 ${T.WIDTH} ${T.HEIGHT}`} role="img" aria-label={label} onClick={click} data-pickable={onPick ? "" : undefined}>
      <g dangerouslySetInnerHTML={{ __html: T.STATIC }} />
      <g ref={layer} />
    </svg>
  );
}
