import type { MouseEvent } from "react";
import { MALIGNANT, ORDER, TEST, TRUTH, type Verdict } from "./model";

const CELL = 6;
const GAP = 14;
const H = 46;
const W = TEST * CELL + GAP;

const xOf = (slot: number) => slot * CELL + (slot >= MALIGNANT ? GAP : 0);

/**
 * Every test patient as one bar: how much of the jury says malignant, with
 * the malignant patients on the left. A dot under a bar marks a wrong verdict.
 */
export function WitnessStrip({ counts, total, verdicts, needed, patient, onPick }: { counts: number[]; total: number; verdicts: Verdict[]; needed: number; patient: number; onPick: (patient: number) => void }) {
  const pick = (event: MouseEvent<SVGSVGElement>) => {
    const svg = event.currentTarget;
    const box = svg.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * W;
    const slot = x < MALIGNANT * CELL + GAP / 2 ? Math.floor(x / CELL) : Math.floor((x - GAP) / CELL);
    onPick(ORDER[Math.max(0, Math.min(TEST - 1, slot))]);
  };
  const lineY = H - (needed / Math.max(1, total)) * H;
  return (
    <div className="witness-strip">
      <svg viewBox={`-1 -2 ${W + 2} ${H + 12}`} preserveAspectRatio="none" aria-hidden="true" onClick={pick}>
        {ORDER.map((i, slot) => {
          const share = total ? counts[i] / total : 0;
          const x = xOf(slot);
          const wrong = verdicts[i] !== TRUTH[i];
          return (
            <g key={i}>
              <rect className="strip-bg" x={x + 0.5} y={0} width={CELL - 1} height={H} />
              <rect className="strip-vote" x={x + 0.5} y={H - share * H} width={CELL - 1} height={share * H} />
              {wrong && <rect className="strip-wrong" x={x + 0.5} y={H + 3} width={CELL - 1} height={4} />}
              {i === patient && <rect className="strip-picked" x={x - 0.4} y={-1.2} width={CELL + 0.8} height={H + 2.4} />}
            </g>
          );
        })}
        <line className="strip-line" x1={0} x2={W} y1={lineY} y2={lineY} />
      </svg>
      <div className="witness-groups" aria-hidden="true">
        <span style={{ flexBasis: `${(MALIGNANT * CELL * 100) / W}%` }}>really malignant ({MALIGNANT})</span>
        <span>really benign ({TEST - MALIGNANT})</span>
      </div>
    </div>
  );
}
