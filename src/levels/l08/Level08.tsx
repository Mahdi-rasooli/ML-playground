import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { InCode, MathBlock, ShowMath } from "../../components/MathBlock";
import { Stars } from "../../components/Stars";
import { makePegboard } from "../../machines/pegboard";
import { useProgress } from "../../store/progress";
import { COPY } from "./content";
import { EXTRA, POINTS, accuracyOn, curveAt, curveBoundary, fitCurve, fitLine, lineAt, lineBoundary, logLoss, squaredError, withExtra, type Fit } from "./model";
import { TwinBoard } from "./TwinBoard";

type Step = "intro" | "twins" | "predict" | "add" | "rulers" | "done";
const STEPS: Step[] = ["intro", "twins", "predict", "add", "rulers", "done"];
const STEP_NAMES: Record<Step, string> = { intro: "Question", twins: "The twins", predict: "Predict", add: "Easy points", rulers: "Rulers", done: "Done" };

const BOARD = makePegboard({
  x: { min: -1, max: 42, majors: [0, 10, 20, 30, 40], minor: 1, label: "X" },
  y: { min: -0.45, max: 1.45, majors: [0, 0.5, 1], minor: 0.1, label: "PREDICTION", format: (v) => v.toFixed(1) },
  plate: "FIG 08 · TWIN MACHINES",
  gauge: "LINE SCORE",
  hot: 0.6,
  peg: 0.5,
});

const LESSON_CODE = `def gradient_descent(X, y, squash, alpha, steps):
    w = np.zeros(X.shape[1]); b = 0.0
    for _ in range(steps):
        pred = squash(X @ w + b)   # no_squash or sigmoid
        w -= alpha * X.T @ (pred - y) / len(y)
        b -= alpha * np.mean(pred - y)
    return w, b`;

const mix = (a: Fit, b: Fit, t: number): Fit => ({ w: a.w + (b.w - a.w) * t, b: a.b + (b.b - a.b) * t });

function useTween(target: Fit) {
  const [shown, setShown] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = from.current;
    let began = -1;
    let id = 0;
    const tick = (now: number) => {
      if (began < 0) began = now;
      const t = Math.min(1, (now - began) / 700);
      const next = mix(start, target, 1 - (1 - t) ** 3);
      from.current = next;
      setShown(next);
      if (t < 1) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [target]);
  return shown;
}

export function Level08() {
  const award = useProgress((state) => state.award);
  const [step, setStep] = useState<Step>("intro");
  const [added, setAdded] = useState(0);
  const [guess, setGuess] = useState<number | null>(null);
  const [p, setP] = useState(0.3);
  const [found, setFound] = useState(false);

  const points = useMemo(() => withExtra(added), [added]);
  const lineFit = useMemo(() => fitLine(points), [points]);
  const curveFit = useMemo(() => fitCurve(points), [points]);
  const line = useTween(lineFit);
  const curve = useTween(curveFit);
  const lineB = lineBoundary(lineFit);
  const curveB = curveBoundary(curveFit);
  const lineAcc = accuracyOn((x) => lineAt(lineFit, x));
  const curveAcc = accuracyOn((x) => curveAt(curveFit, x));
  const earned = 1 + (guess === COPY.predict.answer ? 1 : 0) + (found ? 1 : 0);

  const se = squaredError(p);
  const ll = logLoss(p);

  const marks = BOARD.markSvg(lineBoundary(line), "lit", `line ${lineBoundary(line).toFixed(2)}`) + BOARD.markSvg(curveBoundary(curve), "blue", `S-curve ${curveBoundary(curve).toFixed(2)}`, 9);

  const go = (next: Step) => {
    if (next === "done") award("08", earned);
    setStep(next);
  };

  const replay = () => {
    setStep("twins");
    setAdded(0);
    setGuess(null);
    setP(0.3);
    setFound(false);
  };

  const original = POINTS.map((point) => ({ x: point.x, y: point.y }));
  const fresh = EXTRA.slice(0, added).map((x) => ({ x, y: 1 }));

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
              <span className="iso-plate-corner" data-corner="fig">Fig 08</span>
              <span className="iso-plate-corner" data-corner="title">Twin machines</span>
              <span className="iso-plate-corner" data-corner="hint">{added ? `${added} easy point${added > 1 ? "s" : ""} added` : ""}</span>
              <span className="iso-plate-corner" data-corner="readout">
                line {lineB.toFixed(2)} · {Math.round(lineAcc * 40)}/40 · S-curve {curveB.toFixed(2)} · {Math.round(curveAcc * 40)}/40
              </span>
            </div>
            <TwinBoard
              board={BOARD}
              line={(x) => lineAt(line, x)}
              curve={(x) => curveAt(curve, x)}
              points={original}
              fresh={fresh}
              marks={marks}
              energy={Math.min(1, Math.max(0, (lineAcc - 0.8) / 0.2))}
              label={`Forty customers as pegs at 0 or 1, with a straight rod on springs and an S-curve. The rod's boundary is at ${lineB.toFixed(2)}, the S-curve's at ${curveB.toFixed(2)}.`}
            />
          </div>
          <figcaption className="iso-legend">
            <span className="iso-keys">
              <span className="iso-key"><i className="key-swatch" data-k="lit" />linear rod (on springs)</span>
              <span className="iso-key"><i className="key-swatch" data-k="blue" />logistic S-curve</span>
              <span className="iso-key"><i className="key-swatch" data-k="red" />impossible as a probability</span>
            </span>
          </figcaption>
        </figure>

        <aside className="panel" aria-live="polite">
          {step === "intro" && (
            <section>
              <h2>{COPY.intro.heading}</h2>
              {COPY.intro.body.map((text) => (
                <p key={text}>{text}</p>
              ))}
              <button className="btn primary" onClick={() => go("twins")}>
                {COPY.intro.start}
              </button>
            </section>
          )}

          {step === "twins" && (
            <section>
              <h2>{COPY.twins.heading}</h2>
              <p>{COPY.twins.body}</p>
              <div className="compare">
                <div>
                  <span className="muted small">Linear rod</span>
                  <strong>{lineB.toFixed(2)}</strong>
                  <span className="muted small">{Math.round(lineAcc * 40)} of 40 right</span>
                </div>
                <div>
                  <span className="muted small">Logistic S-curve</span>
                  <strong>{curveB.toFixed(2)}</strong>
                  <span className="muted small">{Math.round(curveAcc * 40)} of 40 right</span>
                </div>
              </div>
              <button className="btn primary" onClick={() => go("predict")}>
                {COPY.twins.next}
              </button>
              <ShowMath>
                <p>The same score feeds both machines:</p>
                <MathBlock tex="z = b + w x \qquad \hat{y}_{\text{linear}} = z \qquad p_{\text{logistic}} = \sigma(z)" />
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
              <button className="btn primary" disabled={guess === null} onClick={() => go("add")}>
                Continue
              </button>
            </section>
          )}

          {step === "add" && (
            <section>
              <h2>{COPY.add.heading}</h2>
              <p>{COPY.add.body}</p>
              <button className="btn primary" onClick={() => setAdded((n) => Math.min(EXTRA.length, n + 1))} disabled={added >= EXTRA.length}>
                {COPY.add.button} ({added}/{EXTRA.length})
              </button>
              <div className="compare">
                <div>
                  <span className="muted small">Linear rod</span>
                  <strong>{lineB.toFixed(2)}</strong>
                  <span className="muted small">{Math.round(lineAcc * 40)} of the 40 right</span>
                </div>
                <div>
                  <span className="muted small">Logistic S-curve</span>
                  <strong>{curveB.toFixed(2)}</strong>
                  <span className="muted small">{Math.round(curveAcc * 40)} of the 40 right</span>
                </div>
              </div>
              {added >= EXTRA.length && (
                <>
                  <p>
                    <strong>{guess === COPY.predict.answer ? COPY.add.right : COPY.add.wrong}</strong> {COPY.add.after}
                  </p>
                  <button className="btn primary" onClick={() => go("rulers")}>
                    {COPY.add.next}
                  </button>
                </>
              )}
            </section>
          )}

          {step === "rulers" && (
            <section>
              <h2>{COPY.rulers.heading}</h2>
              <p>{COPY.rulers.body}</p>
              <p className="muted small">{COPY.rulers.task}</p>
              <label className="jack">
                <span className="jack-head">
                  <span>Chance the model gave them of leaving</span>
                  <output>{(p * 100).toFixed(p < 0.1 ? 1 : 0)}%</output>
                </span>
                <input type="range" min={0.005} max={0.995} step={0.005} value={p} onChange={(event) => {
                    const next = Number(event.target.value);
                    setP(next);
                    if (squaredError(next) < 1 && logLoss(next) > 4) setFound(true);
                  }}
                />
              </label>
              <div className="ruler-bars">
                <div>
                  <span>Squared error</span>
                  <span className="gain-bar">
                    <i style={{ width: `${Math.min(100, (se / 5.3) * 100)}%` }} />
                  </span>
                  <strong>{se.toFixed(2)}</strong>
                </div>
                <div>
                  <span>Log loss</span>
                  <span className="gain-bar" data-tone="blue">
                    <i style={{ width: `${Math.min(100, (ll / 5.3) * 100)}%` }} />
                  </span>
                  <strong>{ll.toFixed(2)}</strong>
                </div>
              </div>
              {found && <p className="good-text">{COPY.rulers.found}</p>}
              <button className="btn primary" onClick={() => go("done")}>
                {COPY.rulers.next}
              </button>
              <ShowMath>
                <MathBlock tex="\text{squared error} = (1 - p)^2 \le 1 \qquad \text{log loss} = -\log p \to \infty" />
              </ShowMath>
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
              <table className="when-table">
                <thead>
                  <tr>
                    <th>If the target is…</th>
                    <th>Use</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>A number: price, weight, emissions</td>
                    <td>Linear regression</td>
                  </tr>
                  <tr>
                    <td>Yes or no: churn, spam, fraud</td>
                    <td>Logistic regression</td>
                  </tr>
                  <tr>
                    <td>One of several categories</td>
                    <td>Multiclass logistic, a tree, KNN</td>
                  </tr>
                </tbody>
              </table>
              <p className="muted small">The 40 points are made up, recreated exactly from the course's lesson 08.</p>
              <div className="choice">
                <Link className="btn primary" to="/">
                  {COPY.done.map}
                </Link>
                <button className="btn" onClick={replay}>
                  {COPY.done.replay}
                </button>
              </div>
              <InCode code={LESSON_CODE}>
                <p className="muted small">One loop trains both: the only difference is the squash line. On the real churn data the line still reaches the same 0.725 test accuracy, yet predicts below zero for 29 of the 200 customers, and its log loss (0.667) is worse than logistic regression's (0.636).</p>
              </InCode>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
