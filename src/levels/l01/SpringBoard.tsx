import { useLayoutEffect, useRef, useState } from "react";
import * as B from "./board";
import { ROD_LEFT, ROD_RIGHT, type Car, type Line, type Rod } from "./model";

export type Grab = "rod" | "peg" | "none";

interface Props {
  cars: Car[];
  rod: Rod;
  grab: Grab;
  energy: number;
  squares: boolean;
  chalk?: Line | null;
  tests?: Car[];
  ghosts?: Car[];
  heldPeg?: number | null;
  onRod?: (rod: Rod, held: { left: boolean; right: boolean }) => void;
  onRelease?: () => void;
  onPeg?: (index: number, co2: number) => void;
  label: string;
}

interface Drag {
  part: "left" | "right" | "both" | "peg";
  index: number;
  startY: number;
  startRod: Rod;
  startCo2: number;
}

const toViewBox = (svg: SVGSVGElement, clientX: number, clientY: number) => {
  const matrix = svg.getScreenCTM();
  if (!matrix) return { x: 0, y: 0 };
  const point = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
  return { x: point.x, y: point.y };
};

export function SpringBoard({ cars, rod, grab, energy, squares, chalk, tests = [], ghosts = [], heldPeg = null, onRod, onRelease, onPeg, label }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const squaresLayer = useRef<SVGGElement>(null);
  const pegsLayer = useRef<SVGGElement>(null);
  const machineLayer = useRef<SVGGElement>(null);
  const overLayer = useRef<SVGGElement>(null);
  const needleLayer = useRef<SVGGElement>(null);
  const drag = useRef<Drag | null>(null);
  const [held, setHeld] = useState({ left: false, right: false });
  const [hover, setHover] = useState(false);

  useLayoutEffect(() => {
    squaresLayer.current!.innerHTML = squares ? B.squaresSvg(rod, cars) : "";
    machineLayer.current!.innerHTML = B.machineSvg(rod, cars, held);
    overLayer.current!.innerHTML = (chalk ? B.chalkSvg(chalk) : "") + (tests.length ? B.errorBarsSvg(rod, tests) : "");
    needleLayer.current!.innerHTML = B.needleSvg(energy);
  });

  useLayoutEffect(() => {
    const order = cars.map((car, index) => ({ car, index })).sort((a, b) => a.car.engine - b.car.engine);
    pegsLayer.current!.innerHTML =
      ghosts.map((car) => B.pegSvg(car, "ghost")).join("") +
      order.map(({ car, index }) => B.pegSvg(car, index === heldPeg ? "held" : "train")).join("") +
      tests.map((car) => B.pegSvg(car, "test")).join("");
  }, [cars, tests, ghosts, heldPeg]);

  const pick = (x: number, y: number): Drag | null => {
    if (grab === "peg") {
      const scale = svg.current?.getScreenCTM()?.a ?? 1;
      let best = -1;
      let bestDistance = Math.max(22, 24 / scale);
      cars.forEach((car, index) => {
        const [px, py] = B.pegScreen(car);
        const distance = Math.hypot(px - x, py - y);
        if (distance < bestDistance && (heldPeg === null || heldPeg === index)) {
          best = index;
          bestDistance = distance;
        }
      });
      return best < 0 ? null : { part: "peg", index: best, startY: y, startRod: rod, startCo2: cars[best].co2 };
    }
    if (grab !== "rod") return null;
    const along = (B.screenToEngine(x) - ROD_LEFT) / (ROD_RIGHT - ROD_LEFT);
    const part = along < 0.3 ? "left" : along > 0.7 ? "right" : "both";
    return { part, index: -1, startY: y, startRod: rod, startCo2: 0 };
  };

  const heldOf = (part: Drag["part"]) => ({ left: part === "left" || part === "both", right: part === "right" || part === "both" });

  const down = (event: React.PointerEvent<SVGSVGElement>) => {
    if (grab === "none" || !svg.current) return;
    const { x, y } = toViewBox(svg.current, event.clientX, event.clientY);
    const next = pick(x, y);
    if (!next) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = next;
    if (next.part !== "peg") {
      const h = heldOf(next.part);
      setHeld(h);
      onRod?.(rod, h);
    }
  };

  const move = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!svg.current) return;
    const { x, y } = toViewBox(svg.current, event.clientX, event.clientY);
    const current = drag.current;
    if (!current) {
      setHover(grab !== "none" && pick(x, y) !== null);
      return;
    }
    const grams = B.screenDyToGrams(y - current.startY);
    if (current.part === "peg") {
      onPeg?.(current.index, Math.round(Math.min(410, Math.max(90, current.startCo2 + grams))));
      return;
    }
    const clamp = (value: number) => Math.min(410, Math.max(90, value));
    const { left, right } = current.startRod;
    const next: Rod = {
      left: current.part === "right" ? left : clamp(left + grams),
      right: current.part === "left" ? right : clamp(right + grams),
    };
    onRod?.(next, heldOf(current.part));
  };

  const up = () => {
    if (!drag.current) return;
    drag.current = null;
    setHeld({ left: false, right: false });
    onRelease?.();
  };

  const nudge = (event: React.KeyboardEvent) => {
    if (grab !== "rod") return;
    const step = event.shiftKey ? 10 : 2;
    const map: Record<string, Rod> = {
      ArrowUp: { left: rod.left + step, right: rod.right + step },
      ArrowDown: { left: rod.left - step, right: rod.right - step },
      ArrowLeft: { left: rod.left + step, right: rod.right - step },
      ArrowRight: { left: rod.left - step, right: rod.right + step },
    };
    const next = map[event.key];
    if (!next) return;
    event.preventDefault();
    onRod?.(next, { left: true, right: true });
    onRelease?.();
  };

  return (
    <svg
      ref={svg}
      className="iso-svg sb-svg"
      data-grab={grab}
      data-hover={hover || undefined}
      viewBox={`0 0 ${B.WIDTH} ${B.HEIGHT}`}
      role="application"
      aria-label={label}
      tabIndex={grab === "rod" ? 0 : -1}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onPointerLeave={() => setHover(false)}
      onKeyDown={nudge}
    >
      <defs>
        <clipPath id="sb-face">
          <path d={B.FACE_CLIP} />
        </clipPath>
      </defs>
      <g dangerouslySetInnerHTML={{ __html: B.STATIC_BACK }} />
      <g ref={squaresLayer} clipPath="url(#sb-face)" />
      <g ref={pegsLayer} />
      <g ref={machineLayer} />
      <g ref={overLayer} />
      <g dangerouslySetInnerHTML={{ __html: B.STATIC_FRONT }} />
      <g ref={needleLayer} />
    </svg>
  );
}
