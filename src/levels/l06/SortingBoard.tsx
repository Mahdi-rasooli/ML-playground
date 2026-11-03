import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Flat } from "../../iso/iso-kit";
import * as M from "./machine";
import { DRUGS, classify, reach, type Patient, type Tree } from "./model";

interface Props {
  tree: Tree;
  patients: Patient[];
  selected: number | null;
  onSelect?: (id: number) => void;
  run: number;
  flagged?: Set<Patient>;
  label: string;
}

const pointOn = (route: Flat[], lengths: number[], t: number): Flat => {
  const total = lengths[lengths.length - 1];
  const target = t * total;
  for (let i = 1; i < lengths.length; i += 1) {
    if (target <= lengths[i]) {
      const f = (target - lengths[i - 1]) / Math.max(1e-6, lengths[i] - lengths[i - 1]);
      return [route[i - 1][0] + (route[i][0] - route[i - 1][0]) * f, route[i - 1][1] + (route[i][1] - route[i - 1][1]) * f];
    }
  }
  return route[route.length - 1];
};

export function SortingBoard({ tree, patients, selected, onSelect, run, flagged, label }: Props) {
  const treeLayer = useRef<SVGGElement>(null);
  const binsLayer = useRef<SVGGElement>(null);
  const hitsLayer = useRef<SVGGElement>(null);
  const flying = useRef<SVGGElement>(null);
  const [rolling, setRolling] = useState(false);
  const lay = useMemo(() => M.layout(tree, patients), [tree, patients]);
  const latest = useRef({ tree, lay, patients });
  useLayoutEffect(() => {
    latest.current = { tree, lay, patients };
  });

  useLayoutEffect(() => {
    treeLayer.current!.innerHTML = M.treeSvg(tree, lay, selected);
    hitsLayer.current!.innerHTML = onSelect ? M.hitsSvg(tree, lay) : "";
  }, [tree, lay, selected, onSelect]);

  useLayoutEffect(() => {
    binsLayer.current!.innerHTML = M.binsSvg(tree, lay, patients, rolling, flagged);
  }, [tree, lay, patients, rolling, flagged]);

  useEffect(() => {
    if (!run) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const { tree, lay, patients } = latest.current;
    const groups = new Map<number, Patient[]>();
    for (const leaf of Object.values(tree).filter((node) => !node.question)) {
      groups.set(leaf.id, reach(tree, leaf.id, patients).sort((a, b) => DRUGS.indexOf(a.drug) - DRUGS.indexOf(b.drug)));
    }
    const trips = patients.map((patient, index) => {
      const leaf = classify(tree, patient).leaf;
      const slot = M.binSlots(lay, leaf, groups.get(leaf)!.length)[groups.get(leaf)!.indexOf(patient)];
      const route = M.routeOf(tree, lay, leaf, slot);
      const lengths = [0];
      for (let i = 1; i < route.length; i += 1) lengths.push(lengths[i - 1] + Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]));
      return { route, lengths, delay: index * (2200 / patients.length), drug: DRUGS.indexOf(patient.drug) };
    });
    const flight = 1100;
    let began = -1;
    let id = 0;
    const tick = (now: number) => {
      if (began < 0) {
        began = now;
        setRolling(true);
      }
      const elapsed = now - began;
      const dots: string[] = [];
      let live = false;
      for (const trip of trips) {
        const t = (elapsed - trip.delay) / flight;
        if (t < 0) {
          live = true;
          continue;
        }
        if (t >= 1) continue;
        live = true;
        const eased = t * t * (3 - 2 * t);
        const [x, y] = pointOn(trip.route, trip.lengths, eased);
        dots.push(`<circle class="marble drug-${trip.drug}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.1"/>`);
      }
      flying.current!.innerHTML = dots.join("");
      if (live) id = requestAnimationFrame(tick);
      else setRolling(false);
    };
    id = requestAnimationFrame(tick);
    const layer = flying.current;
    return () => {
      cancelAnimationFrame(id);
      if (layer) layer.innerHTML = "";
      setRolling(false);
    };
  }, [run]);

  return (
    <svg
      className="iso-svg sb-svg sort-svg"
      viewBox={`0 0 ${M.WIDTH} ${M.HEIGHT}`}
      role="img"
      aria-label={label}
      onClick={(event) => {
        const hit = (event.target as Element).closest("[data-node]");
        if (hit && onSelect) onSelect(Number(hit.getAttribute("data-node")));
      }}
    >
      <g dangerouslySetInnerHTML={{ __html: M.STATIC }} />
      <g ref={binsLayer} />
      <g ref={treeLayer} />
      <g ref={flying} />
      <g ref={hitsLayer} />
    </svg>
  );
}
