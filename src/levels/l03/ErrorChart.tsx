import { DEGREES, MAX_DEGREE, SCORES } from "./model";

const W = 320;
const H = 190;
const PAD = { left: 34, right: 12, top: 16, bottom: 30 };
const CAP = 80;

const x = (degree: number) => PAD.left + ((degree - 1) / (MAX_DEGREE - 1)) * (W - PAD.left - PAD.right);
const y = (miss: number) => PAD.top + (1 - Math.min(miss, CAP) / CAP) * (H - PAD.top - PAD.bottom);

export function ErrorChart({ degree, showTest, bet }: { degree: number; showTest: boolean; bet: number | null }) {
  const line = (key: "train" | "test") => SCORES.map((score, at) => `${at ? "L" : "M"}${x(score.degree)} ${y(score[key])}`).join("");
  return (
    <figure className="error-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Typical miss in grams per kilometre for each degree, on the training cars and on the test cars.">
        {[0, 20, 40, 60, 80].map((value) => (
          <g key={value}>
            <line className="chart-grid" x1={PAD.left} x2={W - PAD.right} y1={y(value)} y2={y(value)} />
            <text className="chart-tick" x={PAD.left - 6} y={y(value) + 3.5} textAnchor="end">
              {value}
            </text>
          </g>
        ))}
        {DEGREES.map((value) => (
          <text key={value} className="chart-tick" x={x(value)} y={H - PAD.bottom + 15} textAnchor="middle" data-on={value === degree || undefined}>
            {value}
          </text>
        ))}
        <text className="chart-tick" x={(W + PAD.left) / 2} y={H - 3} textAnchor="middle">
          degree
        </text>
        <line className="chart-now" x1={x(degree)} x2={x(degree)} y1={PAD.top} y2={H - PAD.bottom} />
        {bet !== null && <circle className="chart-bet" cx={x(bet)} cy={H - PAD.bottom} r={4} />}
        <path className="chart-train" d={line("train")} />
        {SCORES.map((score) => (
          <circle key={`t${score.degree}`} className="chart-train-dot" cx={x(score.degree)} cy={y(score.train)} r={2.6} />
        ))}
        {showTest && (
          <>
            <path className="chart-test" d={line("test")} />
            {SCORES.map((score) => (
              <g key={`v${score.degree}`}>
                <circle className="chart-test-dot" cx={x(score.degree)} cy={y(score.test)} r={2.6} />
                {score.test > CAP && (
                  <text className="chart-off" x={x(score.degree)} y={PAD.top - 4} textAnchor="middle">
                    ↑{Math.round(score.test)}
                  </text>
                )}
              </g>
            ))}
          </>
        )}
      </svg>
      <figcaption className="chart-keys">
        <span>
          <i className="key-swatch" data-k="hi" /> training miss (9 cars)
        </span>
        {showTest && (
          <span>
            <i className="key-swatch" data-k="blue" /> test miss (15 new cars)
          </span>
        )}
        {bet !== null && (
          <span>
            <i className="key-dot" /> your bet
          </span>
        )}
      </figcaption>
    </figure>
  );
}
