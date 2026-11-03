import { useState } from "react";
import { Link } from "react-router-dom";
import { InCode, MathBlock, ShowMath } from "../../components/MathBlock";
import { Stars } from "../../components/Stars";
import { useProgress } from "../../store/progress";
import { ChurnGauge } from "./ChurnGauge";
import { COPY } from "./content";
import { HillScene } from "./HillScene";
import { BREAK_EVEN, CLOSE, GOOD_LINE, HILL, MIN_COST, OFFER, RATES, SOURCE, START, STEP_BUDGET, WEIGHTS, bestLine, cost, outcome, probability, step as descend, type Weights } from "./model";

type Step = "intro" | "descent" | "predict" | "line" | "reveal" | "done";
const STEPS: Step[] = ["intro", "descent", "predict", "line", "reveal", "done"];
const STEP_NAMES: Record<Step, string> = { intro: "Question", descent: "Descend", predict: "Predict", line: "Draw the line", reveal: "Reveal", done: "Done" };

const LESSON_CODE = `def sigmoid(z):
    return 1 / (1 + np.exp(-z))

w = np.zeros(X.shape[1]); b = 0.0
for step in range(steps):
    p = sigmoid(X @ w + b)
    w -= alpha * X.T @ (p - y) / m
    b -= alpha * np.mean(p - y)`;

const money = (value: number) => `${value < 0 ? "−" : ""}$${Math.abs(value).toLocaleString("en")}`;

function SigmoidChart({ weights }: { weights: Weights }) {
  const W = 320;
  const H = 150;
  const pad = { left: 30, right: 10, top: 10, bottom: 26 };
  const x = (months: number) => pad.left + (months / 72) * (W - pad.left - pad.right);
  const y = (p: number) => pad.top + (1 - p) * (H - pad.top - pad.bottom);
  const months = HILL.x.map((value) => value * HILL.tenureScale + HILL.tenureMean);
  const curve = Array.from({ length: 73 }, (_, m) => `${m ? "L" : "M"}${x(m).toFixed(1)} ${y(probability(weights, m)).toFixed(1)}`).join("");
  return (
    <figure className="line-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="The model's chance of leaving against months as a customer, with each training customer at 0 (stayed) or 1 (left).">
        {[0, 0.5, 1].map((p) => (
          <g key={p}>
            <line className="chart-grid" x1={pad.left} x2={W - pad.right} y1={y(p)} y2={y(p)} />
            <text className="chart-tick" x={pad.left - 6} y={y(p) + 3.5} textAnchor="end">
              {p}
            </text>
          </g>
        ))}
        {[0, 12, 24, 36, 48, 60, 72].map((m) => (
          <text key={m} className="chart-tick" x={x(m)} y={H - pad.bottom + 13} textAnchor="middle">
            {m}
          </text>
        ))}
        <text className="chart-tick" x={(W + pad.left) / 2} y={H - 2} textAnchor="middle">
          months as a customer
        </text>
        {months.map((m, i) => (
          <circle key={i} className={HILL.y[i] ? "dot-churn" : "dot-stay"} cx={x(m)} cy={y(HILL.y[i]) + (HILL.y[i] ? 4 : -4) + ((i * 7) % 5) - 2} r={1.8} />
        ))}
        <path className="chart-series" data-tone="accent" d={curve} />
      </svg>
      <figcaption className="chart-keys">
        <span>
          <i className="chart-key" data-tone="accent" /> chance of leaving
        </span>
        <span>
          <i className="plan-dot dot-churn-key" /> left
        </span>
        <span>
          <i className="plan-dot dot-stay-key" /> stayed
        </span>
      </figcaption>
    </figure>
  );
}

export function Level07() {
  const dark = useProgress((state) => state.theme) === "dark";
  const award = useProgress((state) => state.award);
  const [step, setStep] = useState<Step>("intro");
  const [rate, setRate] = useState(0.1);
  const [path, setPath] = useState<Weights[]>([START]);
  const [reached, setReached] = useState(false);
  const [guess, setGuess] = useState<number | null>(null);
  const [threshold, setThreshold] = useState(0.5);
  const [locked, setLocked] = useState<number | null>(null);

  const at = path[path.length - 1];
  const steps = path.length - 1;
  const loss = cost(at);
  const close = loss - MIN_COST < CLOSE;
  const rising = steps > 0 && loss > cost(path[path.length - 2]) + 1e-6;
  const out = outcome(locked ?? threshold);
  const best = bestLine();
  const goodLine = locked !== null && Math.abs(locked - BREAK_EVEN) <= GOOD_LINE;
  const earned = 1 + (reached ? 1 : 0) + (goodLine ? 1 : 0);

  const walk = (count: number) => {
    let next = path;
    let hit = reached;
    for (let i = 0; i < count && next.length - 1 < STEP_BUDGET; i += 1) {
      next = [...next, descend(next[next.length - 1], rate)];
      if (cost(next[next.length - 1]) - MIN_COST < CLOSE) hit = true;
    }
    setPath(next);
    setReached(hit);
  };

  const restart = () => setPath([START]);

  const go = (next: Step) => {
    if (next === "done") award("07", earned);
    setStep(next);
  };

  const replay = () => {
    setStep("descent");
    setPath([START]);
    setReached(false);
    setGuess(null);
    setThreshold(0.5);
    setLocked(null);
  };

  const showHill = step === "intro" || step === "descent";
  const readout = showHill ? `step ${steps} · log loss ${loss.toFixed(3)} (floor ${MIN_COST.toFixed(3)})` : `line at ${(locked ?? threshold).toFixed(2)} · ${outcome(locked ?? threshold).flagged} offers`;

  return (
    <div className="level">
      <header className="level-head">
        <Link to="/" className="back" aria-label="Back to the map">
          ← Map
        </Link>
        <div className="level-titles">
          <span className="eyebrow">{COPY.lesson}</span>
          <h1>{COPY.title}</h1>
        </div>
        <ol className="steps" aria-label="Level progress">
          {STEPS.map((name, index) => (
            <li key={name} data-state={name === step ? "now" : STEPS.indexOf(step) > index ? "done" : "todo"}>
              <span>{STEP_NAMES[name]}</span>
            </li>
          ))}
        </ol>
      </header>

      <div className="level-grid">
        <figure className="iso-figure board-figure">
          <div className="iso-plate">
            <div className="iso-plate-corners" aria-hidden="true">
              <span className="iso-plate-corner" data-corner="fig">Fig 07</span>
              <span className="iso-plate-corner" data-corner="title">{showHill ? "Descent hill" : "Churn gauge"}</span>
              <span className="iso-plate-corner" data-corner="hint">{showHill ? "Drag to orbit" : step === "line" ? "Drag the gate" : ""}</span>
              <span className="iso-plate-corner" data-corner="readout">{readout}</span>
            </div>
            {showHill ? (
              <HillScene at={at} path={path} showBest={reached || steps >= STEP_BUDGET} dark={dark} />
            ) : (
              <ChurnGauge
                threshold={locked ?? threshold}
                revealed={step === "reveal" || step === "done"}
                onThreshold={step === "line" ? setThreshold : undefined}
                label={`Forty customers stacked by their chance of leaving, with a gate at ${(locked ?? threshold).toFixed(2)}; everyone to its right gets an offer.`}
              />
            )}
          </div>
          {!showHill && (
            <figcaption className="iso-legend">
              <span className="iso-keys">
                <span className="iso-key">
                  <i className="key-swatch" data-k="lit" />a ring: gets an offer
                </span>
                {step === "reveal" || step === "done" ? (
                  <>
                    <span className="iso-key">
                      <i className="plan-dot dot-churn-key" />
                      left
                    </span>
                    <span className="iso-key">
                      <i className="plan-dot dot-stay-key" />
                      stayed
                    </span>
                  </>
                ) : (
                  <span className="iso-key">
                    <i className="key-swatch" data-k="hi" />a customer (outcome unknown)
                  </span>
                )}
              </span>
            </figcaption>
          )}
        </figure>

        <aside className="panel" aria-live="polite">
          {step === "intro" && (
            <section>
              <h2>{COPY.intro.heading}</h2>
              {COPY.intro.body.map((text) => (
                <p key={text}>{text}</p>
              ))}
              <button className="btn primary" onClick={() => go("descent")}>
                {COPY.intro.start}
              </button>
            </section>
          )}

          {step === "descent" && (
            <section>
              <h2>{COPY.descent.heading}</h2>
              <p>{COPY.descent.body}</p>
              <p className="muted small">{COPY.descent.task}</p>
              <span className="eyebrow">{COPY.descent.rate}</span>
              <div className="dial-steps rate-steps" role="radiogroup" aria-label={COPY.descent.rate}>
                {RATES.map((value) => (
                  <button key={value} role="radio" aria-checked={rate === value} aria-pressed={rate === value} className="dial-step" onClick={() => setRate(value)}>
                    {value}
                  </button>
                ))}
              </div>
              <div className="choice">
                <button className="btn primary" onClick={() => walk(1)} disabled={steps >= STEP_BUDGET}>
                  {COPY.descent.one}
                </button>
                <button className="btn" onClick={() => walk(10)} disabled={steps >= STEP_BUDGET}>
                  {COPY.descent.ten}
                </button>
                <button className="btn" onClick={restart}>
                  {COPY.descent.reset}
                </button>
              </div>
              <div className="meter" data-good={close || undefined}>
                Step {steps} of {STEP_BUDGET} · log loss {loss.toFixed(3)}
              </div>
              {rising && <p className="muted">{COPY.descent.rising}</p>}
              {reached && <p className="good-text">{COPY.descent.reached}</p>}
              {!reached && steps >= STEP_BUDGET && <p className="muted">{COPY.descent.over}</p>}
              <SigmoidChart weights={at} />
              <button className="btn primary" onClick={() => go("predict")} disabled={steps === 0}>
                {COPY.descent.next}
              </button>
              <ShowMath>
                <p>The model squashes a weighted sum into a probability:</p>
                <MathBlock tex="p = \sigma(w x + b) = \frac{1}{1 + e^{-(w x + b)}}" />
                <p>Log loss charges −log of the probability given to what really happened, and each step moves the weights against its slope:</p>
                <MathBlock tex="w \leftarrow w - \alpha \cdot \tfrac{1}{m}\sum (p - y)\,x" />
              </ShowMath>
            </section>
          )}

          {step === "predict" && (
            <section>
              <h2>{COPY.predict.heading}</h2>
              <p>{COPY.predict.body}</p>
              <div className="choice column">
                {COPY.predict.options.map((option, index) => (
                  <button key={option} className="btn" data-picked={guess === index || undefined} onClick={() => setGuess(index)}>
                    {option}
                  </button>
                ))}
              </div>
              <button className="btn primary" disabled={guess === null} onClick={() => go("line")}>
                Continue
              </button>
            </section>
          )}

          {step === "line" && (
            <section>
              <h2>{COPY.line.heading}</h2>
              <p>
                <strong>{guess === COPY.predict.answer ? COPY.line.right : COPY.line.wrong}</strong> {COPY.line.body}
              </p>
              <p>{COPY.line.costs}</p>
              <label className="jack">
                <span className="jack-head">
                  <span>Offer to anyone with a chance of leaving of at least</span>
                  <output>{Math.round(threshold * 100)}%</output>
                </span>
                <input type="range" min={0} max={1} step={0.01} value={threshold} onChange={(event) => setThreshold(Number(event.target.value))} />
              </label>
              <div className="meter">{outcome(threshold).flagged} customers would get an offer, costing {money(outcome(threshold).flagged * OFFER)}.</div>
              <button
                className="btn primary"
                onClick={() => {
                  setLocked(threshold);
                  go("reveal");
                }}
              >
                {COPY.line.lock}
              </button>
              <ShowMath>
                <p>An offer pays for itself, on average, when</p>
                <MathBlock tex="p \times \$500 > \$100 \quad\Longleftrightarrow\quad p > 0.2" />
              </ShowMath>
            </section>
          )}

          {step === "reveal" && locked !== null && (
            <section>
              <h2>{COPY.reveal.heading}</h2>
              <div className="confusion">
                <div data-tone="good">
                  <strong>{out.caught}</strong>
                  <span>leavers kept</span>
                </div>
                <div data-tone="bad">
                  <strong>{out.missed}</strong>
                  <span>leavers missed</span>
                </div>
                <div data-tone="warn">
                  <strong>{out.alarms}</strong>
                  <span>offers to people who'd have stayed</span>
                </div>
                <div>
                  <strong>{out.quiet}</strong>
                  <span>left alone, stayed</span>
                </div>
              </div>
              <div className="compare">
                <div>
                  <span className="muted small">Your line at {Math.round(locked * 100)}%</span>
                  <strong>{money(out.saved)}</strong>
                  <span className="muted small">saved</span>
                </div>
                <div>
                  <span className="muted small">The default 50% line</span>
                  <strong>{money(outcome(0.5).saved)}</strong>
                  <span className="muted small">saved</span>
                </div>
              </div>
              <p className={goodLine ? "good-text" : "muted"}>{goodLine ? COPY.reveal.good : COPY.reveal.hint}</p>
              <p>{COPY.reveal.explain}</p>
              <p className="muted small">
                With hindsight, the best line for these 40 customers was {Math.round(best.threshold * 100)}%, saving {money(best.saved)}. Hindsight isn't available when you decide, which is why the break-even rule matters.
              </p>
              <button className="btn primary" onClick={() => go("done")}>
                {COPY.reveal.finish}
              </button>
            </section>
          )}

          {step === "done" && (
            <section>
              <h2>{COPY.done.heading}</h2>
              <Stars count={earned} size="lg" />
              <ul className="takeaways">
                {COPY.done.lines.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
              <p className="muted small">Data: {SOURCE}. Offer costs and customer values are made up for the game.</p>
              <div className="choice">
                <Link className="btn primary" to="/">
                  {COPY.done.map}
                </Link>
                <button className="btn" onClick={replay}>
                  {COPY.done.replay}
                </button>
              </div>
              <InCode code={LESSON_CODE}>
                <p className="muted small">
                  The course writes gradient descent in ten lines of NumPy and gets the same weights as scikit-learn. Its model (C = 0.3, seven scaled features) scores 0.725 on the 40 test customers. Read as odds multipliers per standard deviation, tenure ×{WEIGHTS.tenure} matters most; income ×{WEIGHTS.income} barely matters.
                </p>
              </InCode>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

