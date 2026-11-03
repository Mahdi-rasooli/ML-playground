import { useLayoutEffect, useMemo, useRef, type KeyboardEvent, type MouseEvent } from "react";
import * as G from "./grove";

export interface GroveProps {
  layout: G.Layout;
  shapes: G.Shape[];
  capacity: number;
  /** Each planted tree's vote on the patient in the witness box (0 malignant, 1 benign). */
  votes: Array<0 | 1>;
  picked: number | null;
  sprout: number;
  tally: { malignant: number; total: number; needed: number } | null;
  onPick?: (tree: number) => void;
  label: string;
}

export function Grove({ layout, shapes, capacity, votes, picked, sprout, tally, onPick, label }: GroveProps) {
  const trees = useRef<SVGGElement>(null);
  const tallyLayer = useRef<SVGGElement>(null);
  const drawing = useMemo(() => G.groveSvg(layout, shapes, capacity, sprout), [layout, shapes, capacity, sprout]);

  useLayoutEffect(() => {
    trees.current!.innerHTML = drawing;
  }, [drawing]);

  useLayoutEffect(() => {
    trees.current!.querySelectorAll<SVGGElement>("[data-tree]").forEach((node) => {
      const i = Number(node.dataset.tree);
      node.dataset.vote = String(votes[i] ?? "");
      if (i === picked) node.dataset.picked = "";
      else delete node.dataset.picked;
    });
  }, [drawing, votes, picked]);

  useLayoutEffect(() => {
    tallyLayer.current!.innerHTML = tally ? G.tallySvg(tally.malignant, tally.total, tally.needed) : "";
  }, [tally]);

  const pick = (event: MouseEvent<SVGSVGElement>) => {
    const node = (event.target as Element).closest("[data-tree]");
    if (node && onPick) onPick(Number((node as SVGGElement).dataset.tree));
  };

  const keys = (event: KeyboardEvent<SVGSVGElement>) => {
    if (!onPick || !shapes.length) return;
    const delta = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!delta) return;
    event.preventDefault();
    onPick(((picked ?? -1) + delta + shapes.length) % shapes.length);
  };

  return (
    <svg
      className="iso-svg sb-svg grove"
      viewBox={`0 0 ${G.WIDTH} ${G.HEIGHT}`}
      role="img"
      aria-label={label}
      tabIndex={onPick ? 0 : undefined}
      onClick={pick}
      onKeyDown={keys}
    >
      <g dangerouslySetInnerHTML={{ __html: G.STATIC }} />
      <g ref={trees} />
      <g ref={tallyLayer} />
    </svg>
  );
}
