import { useLayoutEffect, useRef } from "react";
import { HEIGHT, WIDTH, type Pegboard, type PegStyle, type Pt } from "./pegboard";

interface Props {
  board: Pegboard;
  shape: (x: number) => number;
  points: Pt[];
  tests?: Pt[];
  ghosts?: Pt[];
  energy: number;
  label: string;
  front?: string;
  id: string;
  until?: number;
}

export function CurveBoard({ board, shape, points, tests = [], ghosts = [], energy, label, front = "", id, until }: Props) {
  const pegs = useRef<SVGGElement>(null);
  const springs = useRef<SVGGElement>(null);
  const strip = useRef<SVGGElement>(null);
  const ends = useRef<SVGGElement>(null);
  const needle = useRef<SVGGElement>(null);

  useLayoutEffect(() => {
    const parts = board.stripSvg(shape, points, until);
    springs.current!.innerHTML = parts.springs;
    strip.current!.innerHTML = board.barsSvg(shape, tests) + parts.strip;
    ends.current!.innerHTML = parts.ends;
    needle.current!.innerHTML = board.needleSvg(energy);
  });

  useLayoutEffect(() => {
    const draw = (list: Pt[], style: PegStyle) => [...list].sort((a, b) => a.x - b.x).map((point) => board.pegSvg(point, style)).join("");
    pegs.current!.innerHTML = draw(ghosts, "ghost") + draw(points, "train") + draw(tests, "test");
  }, [board, points, tests, ghosts]);

  return (
    <svg className="iso-svg sb-svg" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={label}>
      <defs>
        <clipPath id={`${id}-face`}>
          <path d={board.FACE_CLIP} />
        </clipPath>
      </defs>
      <g dangerouslySetInnerHTML={{ __html: board.STATIC_BACK }} />
      <g ref={pegs} />
      <g ref={springs} clipPath={`url(#${id}-face)`} />
      <g ref={strip} clipPath={`url(#${id}-face)`} />
      <g ref={ends} />
      <g dangerouslySetInnerHTML={{ __html: board.STATIC_FRONT + front }} />
      <g ref={needle} />
    </svg>
  );
}
