import { useLayoutEffect, useRef } from "react";
import type { Measured, Road } from "./model";
import * as T from "./townTable";

export function TownTable({ road, measured, label }: { road: Road; measured: Measured; label: string }) {
  const roadLayer = useRef<SVGGElement>(null);
  const houses = useRef<SVGGElement>(null);
  useLayoutEffect(() => {
    roadLayer.current!.innerHTML = T.roadSvg(road, measured);
    houses.current!.innerHTML = T.housesSvg(measured);
  }, [road, measured]);
  return (
    <svg className="iso-svg sb-svg" viewBox={`0 0 ${T.WIDTH} ${T.HEIGHT}`} role="img" aria-label={label}>
      <g dangerouslySetInnerHTML={{ __html: T.STATIC }} />
      <g ref={roadLayer} />
      <g ref={houses} />
    </svg>
  );
}
