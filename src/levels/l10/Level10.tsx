import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { LineChart, type Series } from "../../components/LineChart";
import { InCode, MathBlock, ShowMath } from "../../components/MathBlock";
import { Stars } from "../../components/Stars";
import { useProgress } from "../../store/progress";
import { COPY } from "./content";
import {
  Booster,
  CELLS,
  CHISELS,
  DEEP_STROKES,
  LESSON,
  LESSON_EARLY,
  LESSON_SWEEP,
  MEAN_PRICE,
  SMALL_ROWS,
  SMALL_STROKES,
  TEST_ROWS,
  TRAIN_ROWS,
  VALID_ROWS,
  cellHeights,
  dollars,
  r2,
  type BoostSpec,
  type Tree,
} from "./model";
import { StatueScene, type Palette } from "./StatueScene";

type Step = "intro" | "carve" | "predict" | "chisel" | "small" | "done";
const STEPS: Step[] = ["intro", "carve", "predict", "chisel", "small", "done"];
const STEP_NAMES: Record<Step, string> = { intro: "Question", carve: "Carve", predict: "Predict", chisel: "Chisel", small: "Stop", done: "Done" };

const LESSON_CODE = `learning_rate = 0.1
train_pred = np.full(len(y_train), y_train.mean())
for round_i in range(200):
    residuals = y_train - train_pred
    corrector = DecisionTreeRegressor(max_depth=3, random_state=42)
    corrector.fit(X_train, residuals)
    train_pred = train_pred + learning_rate * corrector.predict(X_train)

early = xgb.XGBRegressor(n_estimators=3000, learning_rate=0.05, max_depth=6,
                         early_stopping_rounds=50, random_state=42)
early.fit(X_fit, y_fit, eval_set=[(X_val, y_val)])`;

const PALETTES: Record<"dark" | "light", Palette> = {
  dark: { clay: "#d9d3c7", high: "#ff6a55", low: "#5b8cff", ghost: "#ffffff", floor: "#1c1c1f", text: "#b8b8bd" },
  light: { clay: "#cbc2b0", high: "#d2452f", low: "#3e63dd", ghost: "#5d5d63", floor: "#e6e3dc", text: "#45454a" },
};

const START_HEIGHTS = CELLS.map(() => MEAN_PRICE);
const CARVE: BoostSpec = { rows: TRAIN_ROWS, eta: 0.1, depth: 3 };
const SMALL: BoostSpec = { rows: SMALL_ROWS, eta: 0.1, depth: 3 };
const DEEP: BoostSpec = { rows: TRAIN_ROWS, eta: 0.1, depth: 6 };
const WILD: BoostSpec = { rows: SMALL_ROWS, eta: 1, depth: 8 };
const TONES: Series["tone"][] = ["muted", "green", "blue", "accent", "hi"];

interface Snapshot {
  strokes: number;
  heights: number[];
  tree: Tree | null;
  train: number[];
  test: number[];
  valid: number[];
}

const EMPTY: Snapshot = { strokes: 0, heights: START_HEIGHTS, tree: null, train: [], test: [], valid: [] };
const fmt = (v: number) => v.toFixed(3);

/** A booster that strikes in batches across animation frames, so the statue visibly carves. */
function useCarver(spec: BoostSpec, scoreRows: { train: number[]; test: number[]; valid?: number[] }) {
  const booster = useRef<Booster | null>(null);
  const frame = useRef(0);
  const [snap, setSnap] = useState<Snapshot>(EMPTY);
  const [busy, setBusy] = useState(false);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const strike = (count: number, perFrame: number, done?: (snap: Snapshot) => void, fresh?: BoostSpec) => {
    cancelAnimationFrame(frame.current);
    if (fresh || !booster.current) booster.current = new Booster(fresh ?? spec);
    const b = booster.current;
    let left = count;
    setBusy(true);
    const from = fresh ? EMPTY : snap;
    const train = [...from.train];
    const test = [...from.test];
    const valid = [...from.valid];
    const tick = () => {
      let tree: Tree | null = null;
      for (let k = 0; k < perFrame && left > 0; k += 1, left -= 1) {
        tree = b.step();
        train.push(r2(scoreRows.train, b.pred));
        test.push(r2(scoreRows.test, b.pred));
        if (scoreRows.valid) valid.push(r2(scoreRows.valid, b.pred));
      }
      const next: Snapshot = { strokes: b.trees.length, heights: cellHeights(b.pred), tree, train: [...train], test: [...test], valid: [...valid] };
      setSnap(next);
      if (left > 0) frame.current = requestAnimationFrame(tick);
      else {
        setBusy(false);
        done?.(next);
      }
    };
    frame.current = requestAnimationFrame(tick);
  };

  const reset = () => {
    cancelAnimationFrame(frame.current);
    booster.current = null;
    setSnap(EMPTY);
    setBusy(false);
  };

  return { snap, busy, strike, reset };
}

export function Level10() {
  const dark = useProgress((state) => state.theme) === "dark";
  const award = useProgress((state) => state.award);
  const [step, setStep] = useState<Step>("intro");
  const [guess, setGuess] = useState<number | null>(null);
  const [ghosts, setGhosts] = useState(true);
  const [eta, setEta] = useState<number | null>(null);
  const [runs, setRuns] = useState<Record<string, { train: number[]; test: number[]; heights: number[] }>>({});
  const [stop, setStop] = useState<number | null>(null);
  const [stopHeights, setStopHeights] = useState<number[] | null>(null);
  const [wildOn, setWildOn] = useState(false);

  const carve = useCarver(CARVE, { train: TRAIN_ROWS, test: TEST_ROWS });
  const deep = useCarver(DEEP, { train: TRAIN_ROWS, test: TEST_ROWS });
  const small = useCarver(SMALL, { train: SMALL_ROWS, test: TEST_ROWS, valid: VALID_ROWS });
  const wild = useCarver(WILD, { train: SMALL_ROWS, test: TEST_ROWS, valid: VALID_ROWS });

  const palette = PALETTES[dark ? "dark" : "light"];
  const bestTest = small.snap.test.length >= SMALL_STROKES ? Math.max(...small.snap.test) : null;
  const stoppedWell = stop !== null && bestTest !== null && small.snap.test[stop - 1] >= bestTest - 0.01;
  const earned = 1 + (guess === COPY.predict.answer ? 1 : 0) + (stoppedWell ? 1 : 0);
  const tried = Object.keys(runs).length;

  const go = (next: Step) => {
    if (next === "done") award("10", earned);
    setStep(next);
  };

  const runChisel = (value: number) => {
    if (deep.busy) return;
    setEta(value);
    if (runs[String(value)]) return;
    deep.strike(DEEP_STROKES, 6, (snap) => setRuns((all) => ({ ...all, [String(value)]: { train: snap.train, test: snap.test, heights: snap.heights } })), { rows: TRAIN_ROWS, eta: value, depth: 6 });
  };

  const stopHere = () => {
    const at = small.snap.strokes;
    setStop(at);
    setStopHeights(small.snap.heights);
    small.strike(SMALL_STROKES - at, 40);
  };

  const replay = () => {
    carve.reset();
    deep.reset();
    small.reset();
    wild.reset();
    setStep("carve");
    setGuess(null);
    setEta(null);
    setRuns({});
    setStop(null);
    setStopHeights(null);
    setWildOn(false);
  };

  const view = (() => {
    if (step === "intro") return { heights: START_HEIGHTS, tree: null, readout: `the block: ${dollars(MEAN_PRICE)} everywhere` };
    if (step === "carve") return { heights: carve.snap.heights, tree: carve.snap.tree, readout: carve.snap.strokes ? `${carve.snap.strokes} strokes · test R² ${fmt(carve.snap.test.at(-1)!)}` : "the block · R² 0" };
    if (step === "predict") return { heights: carve.snap.heights, tree: null, readout: `${carve.snap.strokes} strokes · test R² ${fmt(carve.snap.test.at(-1) ?? 0)}` };
    if (step === "chisel") {
      const run = eta !== null ? runs[String(eta)] : undefined;
      if (run) return { heights: run.heights, tree: null, readout: `η ${eta} · 300 strokes · test R² ${fmt(run.test.at(-1)!)}` };
      return { heights: deep.snap.strokes ? deep.snap.heights : START_HEIGHTS, tree: null, readout: deep.snap.strokes ? `η ${eta} · ${deep.snap.strokes} strokes` : "pick a chisel" };
    }
    if (step === "small" && wildOn) return { heights: wild.snap.heights, tree: wild.snap.tree, readout: `η 1, 8 deep · ${wild.snap.strokes} strokes · train R² ${fmt(wild.snap.train.at(-1) ?? 0)}` };
    if (step === "small" || step === "done") {
      const heights = stopHeights ?? small.snap.heights;
      const at = stop ?? small.snap.strokes;
      return { heights, tree: stop === null ? small.snap.tree : null, readout: at ? `500 districts · ${at} strokes · validation R² ${fmt(small.snap.valid[at - 1])}` : "500 districts · the block" };
    }
    return { heights: START_HEIGHTS, tree: null, readout: "" };
  })();

  const smallSeries: Series[] = [
    { name: "training", values: small.snap.train.slice(0, stop ?? undefined), tone: "hi" },
    { name: "validation", values: small.snap.valid.slice(0, stop ?? undefined), tone: "accent" },
  ];
  if (stop !== null && bestTest !== null) {
    smallSeries.splice(0, 2, { name: "training", values: small.snap.train, tone: "hi" }, { name: "validation", values: small.snap.valid, tone: "accent" }, { name: "test", values: small.snap.test, tone: "blue" });
  }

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
              <span className="iso-plate-corner" data-corner="fig">Fig 10</span>
              <span className="iso-plate-corner" data-corner="title">The statue</span>
              <span className="iso-plate-corner" data-corner="hint">Drag to orbit</span>
              <span className="iso-plate-corner" data-corner="readout">{view.readout}</span>
            </div>
            <StatueScene heights={view.heights} tree={view.tree} ghosts={ghosts} palette={palette} label={`A 3D map of California made of clay columns, one per 0.2 degree square, as tall as the model's predicted house value. ${view.readout}.`} />
          </div>
          <figcaption className="iso-legend">
            <span className="iso-keys">
              <span className="iso-key">
                <i className="plan-dot clay-high" />
                clay too high
              </span>
              <span className="iso-key">
                <i className="plan-dot clay-low" />
                clay too low
              </span>
              <label className="iso-key switch inline">
                <input type="checkbox" checked={ghosts} onChange={(event) => setGhosts(event.target.checked)} />
                true prices (pale plates)
              </label>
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
              <p className="muted">{COPY.intro.how}</p>
              <p className="muted small">{COPY.intro.note}</p>
              <button className="btn primary" onClick={() => go("carve")}>
                {COPY.intro.start}
              </button>
            </section>
          )}

          {step === "carve" && (
            <section>
              <h2>{COPY.carve.heading}</h2>
              <p>{COPY.carve.body}</p>
              <div className="choice">
                <button className="btn primary" disabled={carve.busy} onClick={() => carve.strike(1, 1)}>
                  {COPY.carve.one}
                </button>
                <button className="btn" disabled={carve.busy} onClick={() => carve.strike(10, 1)}>
                  {COPY.carve.ten}
                </button>
              </div>
              <div className="score-rows">
                <div className="score-row" data-tone="accent">
                  <span>Test R² after {carve.snap.strokes} strokes</span>
                  <strong>{fmt(carve.snap.test.at(-1) ?? 0)}</strong>
                </div>
                <div className="score-row" data-tone="muted">
                  <span>Latest stroke's biggest cut</span>
                  <strong>{carve.snap.tree ? dollars(0.1 * Math.max(...carve.snap.tree.filter((n) => n.feature < 0).map((n) => Math.abs(n.value)))) : "—"}</strong>
                </div>
              </div>
              {carve.snap.strokes > 0 && (
                <LineChart
                  xs={Array.from({ length: Math.max(60, carve.snap.strokes) }, (_, i) => i + 1)}
                  series={[{ name: "test R²", values: carve.snap.test, tone: "accent" }]}
                  yMin={0}
                  yMax={1}
                  yTicks={[0, 0.25, 0.5, 0.75, 1]}
                  xTicks={[1, 20, 40, Math.max(60, carve.snap.strokes)]}
                  xLabel="strokes"
                  dots={carve.snap.strokes <= 12}
                  label={`Test R² after each stroke, now ${fmt(carve.snap.test.at(-1)!)}.`}
                />
              )}
              {carve.snap.strokes >= 1 && carve.snap.strokes < 5 && <p>{COPY.carve.first}</p>}
              {carve.snap.strokes >= 5 && <p className="muted">{COPY.carve.keep}</p>}
              {carve.snap.strokes >= 30 && <p className="muted small">{COPY.carve.lesson}</p>}
              <button className="btn primary" disabled={carve.snap.strokes < 30 || carve.busy} onClick={() => go("predict")}>
                {COPY.carve.next}
              </button>
              {carve.snap.strokes < 30 && <p className="muted small">{COPY.carve.needs}</p>}
              <ShowMath>
                <p>After M strokes the statue is a sum:</p>
                <MathBlock tex="\hat y(x) = F_0 + \eta \sum_{m=1}^{M} h_m(x)" />
                <p>With squared error, the slope of the loss at each district is minus its residual:</p>
                <MathBlock tex="\frac{\partial}{\partial \hat y_i}\tfrac12 (y_i - \hat y_i)^2 = -(y_i - \hat y_i)" />
                <p>So fitting a tree to the residuals and adding η times it is one step of gradient descent, taken over functions instead of weights.</p>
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
              <button className="btn primary" disabled={guess === null} onClick={() => go("chisel")}>
                {COPY.predict.go}
              </button>
            </section>
          )}

          {step === "chisel" && (
            <section>
              <h2>{COPY.chisel.heading}</h2>
              <p>
                <strong>{guess === COPY.predict.answer ? COPY.chisel.right : COPY.chisel.wrong}</strong> {COPY.chisel.body}
              </p>
              <div className="dial-steps chisel-steps" role="group" aria-label={COPY.chisel.pick}>
                {CHISELS.map((value) => (
                  <button key={value} className="dial-step" aria-pressed={eta === value} data-visited={runs[String(value)] ? "" : undefined} disabled={deep.busy} onClick={() => runChisel(value)}>
                    η {value}
                  </button>
                ))}
              </div>
              {deep.busy && <p className="muted small">{COPY.chisel.running} {deep.snap.strokes} of 300</p>}
              <LineChart
                xs={Array.from({ length: DEEP_STROKES }, (_, i) => i + 1)}
                series={CHISELS.map((value, i): Series => ({
                  name: `η ${value}`,
                  values: runs[String(value)]?.test ?? (eta === value && deep.busy ? deep.snap.test : []),
                  tone: TONES[i],
                }))}
                yMin={0}
                yMax={0.9}
                yTicks={[0, 0.3, 0.6, 0.9]}
                xTicks={[1, 100, 200, 300]}
                xLabel="strokes"
                label="Test R² after each stroke for every chisel tried."
              />
              <table className="mini-table">
                <thead>
                  <tr>
                    <th>η</th>
                    <th>train R²</th>
                    <th>test R²</th>
                  </tr>
                </thead>
                <tbody>
                  {CHISELS.filter((value) => runs[String(value)]).map((value) => (
                    <tr key={value} data-on={eta === value || undefined}>
                      <td>{value}</td>
                      <td>{fmt(runs[String(value)].train.at(-1)!)}</td>
                      <td>{fmt(runs[String(value)].test.at(-1)!)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {tried >= 3 && (
                <>
                  <p className="muted small">
                    {COPY.chisel.lesson} {LESSON_SWEEP.map(([e, score]) => `η ${e}: ${score.toFixed(3)}`).join(", ")}.
                  </p>
                  <p className="muted small">{COPY.chisel.trade}</p>
                </>
              )}
              <button className="btn primary" disabled={tried < 3 || deep.busy} onClick={() => go("small")}>
                {COPY.chisel.next}
              </button>
              {tried < 3 && <p className="muted small">{COPY.chisel.needs}</p>}
              <ShowMath>
                <p>XGBoost picks each tree using the slope gᵢ and the curvature hᵢ of the loss, and charges for complexity:</p>
                <MathBlock tex="\sum_i \left( g_i f(x_i) + \tfrac12 h_i f(x_i)^2 \right) + \gamma T + \tfrac12 \lambda \sum_j w_j^2" />
                <p>T is the number of leaves and wⱼ their values: γ discourages big trees, λ discourages overconfident leaves.</p>
              </ShowMath>
            </section>
          )}

          {step === "small" && (
            <section>
              <h2>{COPY.small.heading}</h2>
              <p>{COPY.small.body}</p>
              <p>
                <strong>{COPY.small.task}</strong>
              </p>
              {stop === null && (
                <div className="choice">
                  <button className="btn" disabled={small.busy} onClick={() => small.strike(1, 1)}>
                    {COPY.small.one}
                  </button>
                  <button className="btn" disabled={small.busy} onClick={() => small.strike(10, 2)}>
                    {COPY.small.ten}
                  </button>
                  <button className="btn" disabled={small.busy || small.snap.strokes + 50 > SMALL_STROKES} onClick={() => small.strike(50, 5)}>
                    {COPY.small.fifty}
                  </button>
                </div>
              )}
              <div className="score-rows">
                <div className="score-row" data-tone="muted">
                  <span>Training R² ({small.snap.strokes ? (stop ?? small.snap.strokes) : 0} strokes)</span>
                  <strong>{fmt(small.snap.train[(stop ?? small.snap.strokes) - 1] ?? 0)}</strong>
                </div>
                <div className="score-row" data-tone="accent">
                  <span>Validation R²</span>
                  <strong>{fmt(small.snap.valid[(stop ?? small.snap.strokes) - 1] ?? 0)}</strong>
                </div>
                {stop !== null && bestTest !== null && (
                  <div className="score-row" data-tone="blue">
                    <span>Test R² where you stopped</span>
                    <strong>{fmt(small.snap.test[stop - 1])}</strong>
                  </div>
                )}
              </div>
              {small.snap.strokes > 0 && (
                <LineChart
                  xs={Array.from({ length: SMALL_STROKES }, (_, i) => i + 1)}
                  series={smallSeries}
                  yMin={0}
                  yMax={1}
                  yTicks={[0, 0.25, 0.5, 0.75, 1]}
                  xTicks={[1, 200, 400, 600]}
                  xLabel="strokes"
                  marks={stop !== null ? [{ x: stop, tone: "accent", label: "you stopped" }] : []}
                  label="Training and validation R² after each stroke on 500 districts."
                />
              )}
              {stop === null ? (
                <button className="btn primary" disabled={small.busy || small.snap.strokes === 0} onClick={stopHere}>
                  {COPY.small.stop}
                </button>
              ) : bestTest === null ? (
                <p className="muted small">Carving on to 600 strokes to see what would have happened…</p>
              ) : (
                <>
                  <p className={stoppedWell ? "good-text" : undefined}>{stoppedWell ? COPY.small.good : COPY.small.late}</p>
                  <p className="muted small">
                    The test score peaks at {fmt(bestTest)} after {small.snap.test.indexOf(bestTest) + 1} strokes and ends at {fmt(small.snap.test.at(-1)!)} after 600, while training reaches {fmt(small.snap.train.at(-1)!)}.
                  </p>
                  <p>{COPY.small.after}</p>
                  {!wildOn ? (
                    <button
                      className="btn"
                      onClick={() => {
                        setWildOn(true);
                        wild.strike(30, 1);
                      }}
                    >
                      {COPY.small.aggressive}
                    </button>
                  ) : (
                    <>
                      <p className="muted">{COPY.small.aggressiveBody}</p>
                      <div className="compare">
                        <div>
                          <span className="muted small">Training R²</span>
                          <strong>{fmt(wild.snap.train.at(-1) ?? 0)}</strong>
                        </div>
                        <div>
                          <span className="muted small">Test R²</span>
                          <strong>{fmt(wild.snap.test.at(-1) ?? 0)}</strong>
                        </div>
                      </div>
                    </>
                  )}
                  <button className="btn primary" disabled={wild.busy} onClick={() => go("done")}>
                    {COPY.small.finish}
                  </button>
                </>
              )}
              <ShowMath>
                <p>Early stopping keeps the model from the stroke where the validation score peaked:</p>
                <MathBlock tex="M^\star = \arg\max_M \; R^2_{\text{validation}}(M)" />
                <p>The test set stays untouched until the very end, so its score is still an honest estimate.</p>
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
              <p className="muted small">
                The districts are the California housing data from the 1990 US census, split the lesson's way. The statue's trees run in your browser on location only, built the way scikit-learn builds them; when two cuts are exactly as good, the browser may pick a different one, so its scores can differ slightly from scikit-learn's. With all eight measurements the lesson's XGBoost reaches R² {LESSON_EARLY.r2} (error ${LESSON_EARLY.mae.toLocaleString()}, against ${LESSON.baselineMae.toLocaleString()} for always guessing the average), stopping early at {LESSON_EARLY.trees} trees.
              </p>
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
                  The hand-built loop: test R² {LESSON.hand[0]} after one tree, {LESSON.hand[199]} after 200. One depth-3 tree alone scores {LESSON.stump}.
                </p>
              </InCode>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
