import { useLayoutEffect, useRef } from "react";
import * as B from "../l01/board";
import type { Car } from "../l01/model";
import { DIAL_SVG, dialPointerSvg, stripSvg, testBarsSvg } from "./strip";

interface Props {
  shape: (engine: number) => number;
  degree: number;
  cars: Car[];
  tests: Car[];
  energy: number;
  label: string;
}

export function StripBoard({ shape, degree, cars, tests, energy, label }: Props) {
  const pegs = useRef<SVGGElement>(null);
  const springs = useRef<SVGGElement>(null);
  const strip = useRef<SVGGElement>(null);
  const ends = useRef<SVGGElement>(null);
  const needle = useRef<SVGGElement>(null);
  const pointer = useRef<SVGGElement>(null);

  useLayoutEffect(() => {
    const parts = stripSvg(shape, cars);
    springs.current!.innerHTML = parts.springs;
    strip.current!.innerHTML = testBarsSvg(shape, tests) + parts.strip;
    ends.current!.innerHTML = parts.ends;
    needle.current!.innerHTML = B.needleSvg(energy);
    pointer.current!.innerHTML = dialPointerSvg(degree);
  });

  useLayoutEffect(() => {
    const order = [...cars].sort((a, b) => a.engine - b.engine);
    pegs.current!.innerHTML = order.map((car) => B.pegSvg(car, "train")).join("") + tests.map((car) => B.pegSvg(car, "test")).join("");
  }, [cars, tests]);

  return (
    <svg className="iso-svg sb-svg" viewBox={`0 0 ${B.WIDTH} ${B.HEIGHT}`} role="img" aria-label={label}>
      <defs>
        <clipPath id="strip-face">
          <path d={B.FACE_CLIP} />
        </clipPath>
      </defs>
      <g dangerouslySetInnerHTML={{ __html: B.STATIC_BACK }} />
      <g ref={pegs} />
      <g ref={springs} clipPath="url(#strip-face)" />
      <g ref={strip} clipPath="url(#strip-face)" />
      <g ref={ends} />
      <g dangerouslySetInnerHTML={{ __html: B.STATIC_FRONT + DIAL_SVG }} />
      <g ref={needle} />
      <g ref={pointer} />
    </svg>
  );
}
