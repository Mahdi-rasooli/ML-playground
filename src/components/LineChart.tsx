export interface Series {
  name: string;
  values: number[];
  tone: "hi" | "blue" | "accent" | "green" | "muted";
}

interface Props {
  xs: number[];
  series: Series[];
  yMin: number;
  yMax: number;
  yTicks: number[];
  xTicks: number[];
  formatY?: (value: number) => string;
  formatX?: (value: number) => string;
  /** Draw a dot on every point, for short series. */
  dots?: boolean;
  xLabel: string;
  marks?: { x: number; tone: "accent" | "blue" | "muted"; label?: string }[];
  rule?: { y: number; label: string };
  label: string;
}

const W = 320;
const H = 200;
const PAD = { left: 36, right: 12, top: 14, bottom: 30 };

export function LineChart({ xs, series, yMin, yMax, yTicks, xTicks, formatY = String, formatX = String, dots = false, xLabel, marks = [], rule, label }: Props) {
  const x = (value: number) => PAD.left + ((value - xs[0]) / (xs[xs.length - 1] - xs[0])) * (W - PAD.left - PAD.right);
  const y = (value: number) => PAD.top + (1 - (Math.min(yMax, Math.max(yMin, value)) - yMin) / (yMax - yMin)) * (H - PAD.top - PAD.bottom);
  return (
    <figure className="line-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
        {yTicks.map((value) => (
          <g key={value}>
            <line className="chart-grid" x1={PAD.left} x2={W - PAD.right} y1={y(value)} y2={y(value)} />
            <text className="chart-tick" x={PAD.left - 6} y={y(value) + 3.5} textAnchor="end">
              {formatY(value)}
            </text>
          </g>
        ))}
        {xTicks.map((value) => (
          <text key={value} className="chart-tick" x={x(value)} y={H - PAD.bottom + 14} textAnchor="middle">
            {formatX(value)}
          </text>
        ))}
        <text className="chart-tick" x={(W + PAD.left) / 2} y={H - 3} textAnchor="middle">
          {xLabel}
        </text>
        {rule && (
          <g>
            <line className="chart-rule" x1={PAD.left} x2={W - PAD.right} y1={y(rule.y)} y2={y(rule.y)} />
            <text className="chart-rule-label" x={W - PAD.right} y={y(rule.y) - 4} textAnchor="end">
              {rule.label}
            </text>
          </g>
        )}
        {marks.map((mark) => (
          <g key={`${mark.x}-${mark.tone}`}>
            <line className="chart-mark" data-tone={mark.tone} x1={x(mark.x)} x2={x(mark.x)} y1={PAD.top} y2={H - PAD.bottom} />
            {mark.label && (
              <text className="chart-mark-label" data-tone={mark.tone} x={x(mark.x) + 3} y={PAD.top + 8}>
                {mark.label}
              </text>
            )}
          </g>
        ))}
        {series.map((one) => (
          <g key={one.name}>
            <path className="chart-series" data-tone={one.tone} d={one.values.map((value, at) => `${at ? "L" : "M"}${x(xs[at]).toFixed(1)} ${y(value).toFixed(1)}`).join("")} />
            {dots && one.values.map((value, at) => <circle key={at} className="chart-dot" data-tone={one.tone} cx={x(xs[at])} cy={y(value)} r={2.6} />)}
          </g>
        ))}
      </svg>
      <figcaption className="chart-keys">
        {series.map((one) => (
          <span key={one.name}>
            <i className="chart-key" data-tone={one.tone} /> {one.name}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
