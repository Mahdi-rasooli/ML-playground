import { useMemo, useRef, type KeyboardEvent, type PointerEvent } from "react";
import type { Merge } from "./model";

const W = 760;
const H = 210;
const PAD = { left: 40, right: 14, top: 14, bottom: 14 };

interface Props {
  n: number;
  /** The full tree, used for the leaf order. */
  merges: Merge[];
  /** How many merges have happened so far. */
  shown: number;
  /** Colour index for each node below the cut, -1 above it. */
  colourOf: (node: number) => number;
  cut: number | null;
  maxHeight: number;
  onCut?: (height: number) => void;
  layout: { x: number[]; y: number[] };
  label: string;
}

export function Dendrogram({ n, merges, shown, colourOf, cut, maxHeight, onCut, layout, label }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  const sx = (slot: number) => PAD.left + ((slot + 0.5) / n) * (W - PAD.left - PAD.right);
  const sy = (h: number) => H - PAD.bottom - (h / maxHeight) * (H - PAD.top - PAD.bottom);
  const ticks = useMemo(() => {
    const step = maxHeight > 2 ? 0.5 : maxHeight > 1 ? 0.25 : 0.1;
    const out: number[] = [];
    for (let v = 0; v <= maxHeight + 1e-9; v += step) out.push(Math.round(v * 100) / 100);
    return out;
  }, [maxHeight]);

  const links = merges.slice(0, shown).map((m, i) => {
    const node = n + i;
    const h = layout.y[node];
    const d = `M${sx(layout.x[m.a]).toFixed(1)} ${sy(layout.y[m.a]).toFixed(1)}V${sy(h).toFixed(1)}H${sx(layout.x[m.b]).toFixed(1)}V${sy(layout.y[m.b]).toFixed(1)}`;
    const colour = colourOf(node);
    return <path key={node} className="dendro-link" data-c={colour >= 0 ? colour % 8 : undefined} d={d} />;
  });

  const heightAt = (clientY: number) => {
    const box = svg.current!.getBoundingClientRect();
    const y = ((clientY - box.top) / box.height) * H;
    return Math.max(0, Math.min(maxHeight, ((H - PAD.bottom - y) / (H - PAD.top - PAD.bottom)) * maxHeight));
  };

  const down = (event: PointerEvent<SVGSVGElement>) => {
    if (!onCut) return;
    dragging.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    onCut(heightAt(event.clientY));
  };

  const keys = (event: KeyboardEvent<SVGSVGElement>) => {
    if (!onCut || cut === null) return;
    const step = maxHeight / 100;
    if (event.key === "ArrowUp") onCut(Math.min(maxHeight, cut + step));
    else if (event.key === "ArrowDown") onCut(Math.max(0, cut - step));
    else return;
    event.preventDefault();
  };

  return (
    <svg
      ref={svg}
      className="dendrogram"
      viewBox={`0 0 ${W} ${H}`}
      role={onCut ? "slider" : "img"}
      aria-label={label}
      aria-valuenow={cut !== null ? Math.round(cut * 1000) / 1000 : undefined}
      aria-valuemin={onCut ? 0 : undefined}
      aria-valuemax={onCut ? Math.round(maxHeight * 1000) / 1000 : undefined}
      tabIndex={onCut ? 0 : undefined}
      onPointerDown={down}
      onPointerMove={(event) => dragging.current && onCut?.(heightAt(event.clientY))}
      onPointerUp={() => (dragging.current = false)}
      onPointerCancel={() => (dragging.current = false)}
      onKeyDown={keys}
      data-cuttable={onCut ? "" : undefined}
    >
      {ticks.map((v) => (
        <g key={v}>
          <line className="chart-grid" x1={PAD.left} x2={W - PAD.right} y1={sy(v)} y2={sy(v)} />
          <text className="chart-tick" x={PAD.left - 6} y={sy(v) + 3.5} textAnchor="end">
            {v}
          </text>
        </g>
      ))}
      {Array.from({ length: n }, (_, leaf) => (
        <circle key={leaf} className="dendro-leaf" data-c={colourOf(leaf) >= 0 ? colourOf(leaf) % 8 : undefined} cx={sx(layout.x[leaf])} cy={sy(0)} r={n > 80 ? 1.4 : 2.2} />
      ))}
      {links}
      {cut !== null && (
        <g className="saw">
          <line x1={PAD.left - 4} x2={W - PAD.right} y1={sy(cut)} y2={sy(cut)} />
          <path d={`M${W - PAD.right - 46} ${sy(cut) - 12}h46v8${"l-2.875 5l-2.875 -5".repeat(8)}Z`} />
        </g>
      )}
    </svg>
  );
}
