import { useLayoutEffect, useRef } from "react";
import { HEIGHT, WIDTH, type Pegboard, type Pt } from "../../machines/pegboard";

interface Props {
  board: Pegboard;
  line: (x: number) => number;
  curve: (x: number) => number;
  points: Pt[];
  fresh: Pt[];
  marks: string;
  energy: number;
  label: string;
}

export function TwinBoard({ board, line, curve, points, fresh, marks, energy, label }: Props) {
  const pegs = useRef<SVGGElement>(null);
  const springs = useRef<SVGGElement>(null);
  const strips = useRef<SVGGElement>(null);
  const marksLayer = useRef<SVGGElement>(null);
  const needle = useRef<SVGGElement>(null);

  useLayoutEffect(() => {
    const straight = board.stripSvg(line, [...points, ...fresh]);
    const bent = board.stripSvg(curve, []);
    springs.current!.innerHTML = straight.springs;
    strips.current!.innerHTML = `<g class="twin-line">${straight.strip}</g><g class="twin-curve">${bent.strip}</g>`;
    marksLayer.current!.innerHTML = marks;
    needle.current!.innerHTML = board.needleSvg(energy);
  });

  useLayoutEffect(() => {
    pegs.current!.innerHTML = points.map((p) => board.pegSvg(p, "train")).join("") + fresh.map((p) => board.pegSvg(p, "held")).join("");
  }, [board, points, fresh]);

  return (
    <svg className="iso-svg sb-svg" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={label}>
      <defs>
        <clipPath id="twin-face">
          <path d={board.FACE_CLIP} />
        </clipPath>
      </defs>
      <g dangerouslySetInnerHTML={{ __html: board.STATIC_BACK }} />
      <g clipPath="url(#twin-face)" dangerouslySetInnerHTML={{ __html: board.bandSvg(board.spec.y.min, 0, "impossible") + board.bandSvg(1, board.spec.y.max, "impossible") }} />
      <g ref={pegs} />
      <g ref={springs} clipPath="url(#twin-face)" />
      <g ref={strips} clipPath="url(#twin-face)" />
      <g ref={marksLayer} />
      <g dangerouslySetInnerHTML={{ __html: board.STATIC_FRONT }} />
      <g ref={needle} />
    </svg>
  );
}
