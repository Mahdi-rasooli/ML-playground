import { useLayoutEffect, useRef } from "react";
import * as D from "./desk";

export function Desk({ faders, idf, lit, names, label }: { faders: number[]; idf: number[] | null; lit: Set<number>; names: string[]; label: string }) {
  const channels = useRef<SVGGElement>(null);
  const labels = useRef<SVGGElement>(null);
  useLayoutEffect(() => {
    channels.current!.innerHTML = D.channelsSvg(faders, idf, lit);
    labels.current!.innerHTML = D.labelsSvg(names, lit);
  }, [faders, idf, lit, names]);
  return (
    <svg className="iso-svg sb-svg desk-svg" viewBox={`0 0 ${D.WIDTH} ${D.HEIGHT}`} role="img" aria-label={label}>
      <g dangerouslySetInnerHTML={{ __html: D.STATIC }} />
      <g ref={channels} />
      <g ref={labels} />
    </svg>
  );
}
