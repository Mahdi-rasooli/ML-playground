import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { LineChart } from "../../components/LineChart";
import { InCode, MathBlock, ShowMath } from "../../components/MathBlock";
import { Stars } from "../../components/Stars";
import { useProgress } from "../../store/progress";
import { COPY } from "./content";
import { MagnetTable } from "./MagnetTable";
import type { Axes } from "./magnetTable";
import { BEST, BEST_OF, CUSTOMERS, DEFAULTED, DEFAULT_START, FEATURE_TEXT, LESSON, POINTS, RANGE, STUCK, STUCK_FACTOR, assign, inertia, update, type Point } from "./model";

type Step = "intro" | "run" | "trap" | "predict" | "elbow" | "customers" | "done";
const STEPS: Step[] = ["intro", "run", "trap", "predict", "elbow", "customers", "done"];
const STEP_NAMES: Record<Step, string> = { intro: "Question", run: "Run", trap: "Trap", predict: "Predict", elbow: "Choose k", customers: "Customers", done: "Done" };

const LESSON_CODE = `k_means = KMeans(init="k-means++", n_clusters=4, n_init=12)
k_means.fit(X)

X = np.nan_to_num(df.values[:, 1:])
Clus_dataSet = StandardScaler().fit_transform(X)
k_means = KMeans(init="k-means++", n_clusters=3, n_init=12)
k_means.fit(Clus_dataSet)
df.groupby("Clus_km").mean()`;

const BLOB_AXES: Axes = { x: [RANGE.min, RANGE.max], y: [RANGE.min, RANGE.max] };
const BEST4 = BEST_OF(4).inertia;
const fmtJ = (v: number) => Math.round(v).toLocaleString();
const sameLabels = (a: number[] | null, b: number[]) => !!a && a.every((j, i) => j === b[i]);
const DISCRETE = new Set(["Edu", "Defaulted"]);
const jitter = (i: number, f: number) => (((i * 7919 + f * 104729) % 1000) / 1000 - 0.5) * 0.5;

function useTween() {
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  return (from: Point[], to: Point[], onFrame: (c: Point[]) => void, done: () => void, ms = 450) => {
    cancelAnimationFrame(frame.current);
    let began = -1;
    const tick = (now: number) => {
      if (began < 0) began = now;
      const t = Math.min(1, (now - began) / ms);
      const e = 1 - (1 - t) ** 3;
      onFrame(from.map((c, j) => [c[0] + (to[j][0] - c[0]) * e, c[1] + (to[j][1] - c[1]) * e]));
      if (t < 1) frame.current = requestAnimationFrame(tick);
      else done();
    };
    frame.current = requestAnimationFrame(tick);
  };
}

export function Level12() {
  const award = useProgress((state) => state.award);
  const [step, setStep] = useState<Step>("intro");
  const [centres, setCentres] = useState<Point[]>(DEFAULT_START);
  const [labels, setLabels] = useState<number[] | null>(null);
  const [settled, setSettled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [tries, setTries] = useState(0);
  const [trapped, setTrapped] = useState(false);
  const [shown, setShown] = useState(false);
  const [fromShown, setFromShown] = useState(false);
  const [guess, setGuess] = useState<number | null>(null);
  const [k, setK] = useState(4);
  const [xf, setXf] = useState("Age");
  const [yf, setYf] = useState("Income");
  const [found, setFound] = useState(false);
  const [rings, setRings] = useState(false);
  const tween = useTween();
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const spread = labels ? inertia(POINTS, labels, centres) : null;
  const deadMagnet = !!labels && centres.some((_, j) => !labels.includes(j));
  const earned = 1 + (trapped ? 1 : 0) + (guess === COPY.predict.answer ? 1 : 0);

  const elbow = useMemo(() => {
    const best = BEST_OF(k);
    return { centres: best.centres, labels: assign(POINTS, best.centres), inertia: best.inertia };
  }, [k]);

  const customerView = useMemo(() => {
    const xi = CUSTOMERS.features.indexOf(xf);
    const yi = CUSTOMERS.features.indexOf(yf);
    const points: Point[] = CUSTOMERS.rows.map((row, i) => [row[xi] + (DISCRETE.has(xf) ? jitter(i, xi) : 0), row[yi] + (DISCRETE.has(yf) ? jitter(i, yi) : 0)]);
    const span = (values: number[]): [number, number] => {
      const lo = Math.min(...values);
      const hi = Math.max(...values);
      const pad = (hi - lo) * 0.04 || 0.5;
      return [lo - pad, hi + pad];
    };
    const axes: Axes = { x: span(points.map((p) => p[0])), y: span(points.map((p) => p[1])) };
    const raw = (f: number): [number, number] => [Math.min(...CUSTOMERS.rows.map((r) => r[f])), Math.max(...CUSTOMERS.rows.map((r) => r[f]))];
    return { points, axes, xr: raw(xi), yr: raw(yi) };
  }, [xf, yf]);

  const pickAxis = (which: "x" | "y", feature: string) => {
    if (which === "x") setXf(feature);
    else setYf(feature);
    if (feature === "Defaulted") setFound(true);
  };

  const go = (next: Step) => {
    if (next === "done") award("12", earned);
    window.clearTimeout(timer.current);
    setBusy(false);
    if (next === "trap") {
      setLabels(null);
      setSettled(false);
    }
    setStep(next);
  };

  const moveMagnet = (j: number, to: Point) => {
    if (busy) return;
    setCentres((all) => all.map((c, n) => (n === j ? to : c)));
    setFromShown(false);
    setLabels(null);
    setSettled(false);
  };

  const doAssign = () => {
    const next = assign(POINTS, centres);
    if (sameLabels(labels, next) && labels) setSettled(true);
    setLabels(next);
  };

  const doUpdate = () => {
    if (!labels) return;
    const to = update(POINTS, labels, centres);
    setBusy(true);
    tween(centres, to, setCentres, () => {
      setBusy(false);
      if (sameLabels(labels, assign(POINTS, to))) setSettled(true);
    });
  };

  /** Assign, update, and repeat with a pause between, until the filings stop changing. */
  const runToEnd = (onDone?: (j: number) => void) => {
    setBusy(true);
    let current = centres;
    let currentLabels = assign(POINTS, current);
    setLabels(currentLabels);
    const loop = () => {
      const to = update(POINTS, currentLabels, current);
      tween(current, to, setCentres, () => {
        current = to;
        const next = assign(POINTS, current);
        const done = sameLabels(currentLabels, next);
        currentLabels = next;
        setLabels(next);
        if (done) {
          setBusy(false);
          setSettled(true);
          onDone?.(inertia(POINTS, next, current));
        } else timer.current = window.setTimeout(loop, 220);
      }, 380);
    };
    timer.current = window.setTimeout(loop, 300);
  };

  const runTrap = () => {
    setTries((n) => n + 1);
    runToEnd((j) => {
      if (j >= BEST4 * STUCK_FACTOR && !fromShown) setTrapped(true);
    });
  };

  const showStuck = () => {
    setShown(true);
    setFromShown(true);
    setCentres(STUCK.start);
    setLabels(null);
    setSettled(false);
  };

  const replay = () => {
    window.clearTimeout(timer.current);
    setStep("run");
    setCentres(DEFAULT_START);
    setLabels(null);
    setSettled(false);
    setBusy(false);
    setTries(0);
    setTrapped(false);
    setShown(false);
    setFromShown(false);
    setGuess(null);
    setK(4);
    setXf("Age");
    setYf("Income");
    setFound(false);
    setRings(false);
  };

  const onMagnets = step === "intro" || step === "run" || step === "trap";
  const onElbow = step === "predict" || step === "elbow";
  const onCustomers = step === "customers" || step === "done";
  const lastJ = settled && spread !== null ? spread : null;
  const readout = onMagnets
    ? spread !== null
      ? `J = ${fmtJ(spread)}${settled ? " · settled" : ""}`
      : "filings loose"
    : onElbow
      ? step === "predict"
        ? "four groups"
        : `k = ${k} · J = ${fmtJ(elbow.inertia)}`
      : `850 customers · k = 3`;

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
              <span className="iso-plate-corner" data-corner="fig">Fig 12</span>
              <span className="iso-plate-corner" data-corner="title">{onCustomers ? "Customers" : "Magnet table"}</span>
              <span className="iso-plate-corner" data-corner="hint">{onMagnets ? "Drag a magnet" : onCustomers ? "Change the axes" : "Slide k"}</span>
              <span className="iso-plate-corner" data-corner="readout">{readout}</span>
            </div>
            {onMagnets && (
              <MagnetTable
                points={POINTS}
                axes={BLOB_AXES}
                labels={labels}
                centres={centres}
                targets={step === "trap" && settled ? BEST_OF(4).centres : null}
                onMove={busy ? undefined : moveMagnet}
                label={`A table of 1,000 points with four magnets. ${readout}.`}
              />
            )}
            {onElbow && <MagnetTable points={POINTS} axes={BLOB_AXES} labels={step === "predict" ? null : elbow.labels} centres={step === "predict" ? null : elbow.centres} label={`The table with the best grouping for k = ${k}.`} />}
            {onCustomers && (
              <MagnetTable
                points={customerView.points}
                axes={customerView.axes}
                labels={null}
                centres={null}
                customers={{ labels: CUSTOMERS.labels, ringed: rings ? CUSTOMERS.missing : new Set(), xName: FEATURE_TEXT[xf], yName: FEATURE_TEXT[yf], xr: customerView.xr, yr: customerView.yr }}
                label={`850 customers by ${FEATURE_TEXT[xf]} and ${FEATURE_TEXT[yf]}, coloured by the lesson's three clusters.`}
              />
            )}
          </div>
          <figcaption className="iso-legend">
            <span className="iso-keys">
              {onCustomers ? (
                <>
                  <span className="iso-key"><i className="plan-dot plan-1" />cluster 0 · {CUSTOMERS.labels.filter((l) => l === 0).length}</span>
                  <span className="iso-key"><i className="plan-dot plan-2" />cluster 1 · {CUSTOMERS.labels.filter((l) => l === 1).length}</span>
                  <span className="iso-key"><i className="plan-dot plan-3" />cluster 2 · {CUSTOMERS.labels.filter((l) => l === 2).length}</span>
                </>
              ) : (
                <>
                  <span className="iso-key"><i className="key-swatch" data-k="lit" />each filing points at its magnet</span>
                  {step === "trap" && settled && <span className="iso-key">dashed rings: the best grouping's centres</span>}
                </>
              )}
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
              <p className="muted small">{COPY.intro.note}</p>
              <button className="btn primary" onClick={() => go("run")}>
                {COPY.intro.start}
              </button>
            </section>
          )}

          {step === "run" && (
            <section>
              <h2>{COPY.run.heading}</h2>
              <p>{COPY.run.body}</p>
              <div className="choice">
                <button className="btn primary" disabled={busy} onClick={doAssign}>
                  {COPY.run.assign}
                </button>
                <button className="btn primary" disabled={busy || !labels} onClick={doUpdate}>
                  {COPY.run.update}
                </button>
                <button className="btn" disabled={busy || settled} onClick={() => runToEnd()}>
                  {COPY.run.auto}
                </button>
              </div>
              <div className="score-rows">
                <div className="score-row" data-tone="accent">
                  <span>{COPY.run.spread}</span>
                  <strong>{spread !== null ? fmtJ(spread) : "—"}</strong>
                </div>
                <div className="score-row" data-tone="muted">
                  <span>The best grouping</span>
                  <strong>{fmtJ(BEST4)}</strong>
                </div>
              </div>
              <p className="muted small">{COPY.run.spreadNote}</p>
              {lastJ !== null && (
                <p className={lastJ <= BEST4 * 1.001 ? "good-text" : undefined}>
                  {COPY.run.settled} {lastJ <= BEST4 * 1.001 ? COPY.run.match : COPY.run.worse}
                </p>
              )}
              <button className="btn primary" disabled={!settled || busy} onClick={() => go("trap")}>
                {COPY.run.next}
              </button>
              <ShowMath>
                <p>K-means lowers the spread</p>
                <MathBlock tex="J = \sum_{j=1}^{k} \sum_{x \in C_j} \lVert x - \mu_j \rVert^2" />
                <p>With the magnets fixed, joining the nearest one is the best each point can do; with the groups fixed, the mean is the best place for a magnet, μⱼ = (1/|Cⱼ|) Σ x. So J never rises, and since there are finitely many groupings, it always stops.</p>
              </ShowMath>
            </section>
          )}

          {step === "trap" && (
            <section>
              <h2>{COPY.trap.heading}</h2>
              <p>{COPY.trap.body}</p>
              <div className="choice">
                <button className="btn primary" disabled={busy} onClick={runTrap}>
                  {COPY.trap.run}
                </button>
                <button className="btn" disabled={busy} onClick={showStuck}>
                  {COPY.trap.show}
                </button>
              </div>
              <div className="score-rows">
                <div className="score-row" data-tone="accent">
                  <span>Where it settled</span>
                  <strong>{lastJ !== null ? fmtJ(lastJ) : "—"}</strong>
                </div>
                <div className="score-row" data-tone="muted">
                  <span>Stuck means at least</span>
                  <strong>{fmtJ(BEST4 * STUCK_FACTOR)}</strong>
                </div>
              </div>
              {lastJ !== null && !busy && (lastJ >= BEST4 * STUCK_FACTOR ? <p className={fromShown ? undefined : "good-text"}>{fromShown ? COPY.trap.shown : deadMagnet ? COPY.trap.dead : COPY.trap.valley}</p> : <p>{COPY.trap.fine}</p>)}
              {shown && lastJ === null && <p className="muted">{COPY.trap.shown}</p>}
              {tries >= 3 && !trapped && !shown && <p className="muted small">{COPY.trap.hint}</p>}
              {(trapped || shown) && <p className="muted">{COPY.trap.fix}</p>}
              <button className="btn primary" disabled={busy} onClick={() => go("predict")}>
                {COPY.trap.next}
              </button>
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
              <button
                className="btn primary"
                disabled={guess === null}
                onClick={() => {
                  setK(3);
                  go("elbow");
                }}
              >
                {COPY.predict.go}
              </button>
            </section>
          )}

          {step === "elbow" && (
            <section>
              <h2>{COPY.elbow.heading}</h2>
              <p>
                <strong>{guess === COPY.predict.answer ? COPY.elbow.right : COPY.elbow.wrong}</strong> {COPY.elbow.body}
              </p>
              <p>{COPY.elbow.task}</p>
              <label className="jack">
                <span className="jack-head">
                  <span>{COPY.elbow.slider}</span>
                  <output>{k}</output>
                </span>
                <input type="range" min={1} max={8} step={1} value={k} onChange={(event) => setK(Number(event.target.value))} />
              </label>
              <LineChart
                xs={BEST.map((b) => b.k)}
                series={[{ name: "spread J", values: BEST.map((b) => b.inertia), tone: "accent" }]}
                yMin={0}
                yMax={14000}
                yTicks={[0, 4000, 8000, 12000]}
                xTicks={[1, 2, 3, 4, 5, 6, 7, 8]}
                formatY={(v) => (v ? `${v / 1000}k` : "0")}
                xLabel="k"
                marks={[{ x: k, tone: "accent" }]}
                dots
                label={`Spread against k: ${BEST.map((b) => `k ${b.k}: ${fmtJ(b.inertia)}`).join(", ")}.`}
              />
              <p className="muted small">{COPY.elbow.elbowAt}</p>
              <button className="btn primary" onClick={() => go("customers")}>
                {COPY.elbow.next}
              </button>
              <ShowMath>
                <p>k-means++ picks each new starting magnet at a point x with probability proportional to D(x)², its squared distance to the nearest magnet already placed:</p>
                <MathBlock tex="P(x) = \frac{D(x)^2}{\sum_{x'} D(x')^2}" />
              </ShowMath>
            </section>
          )}

          {step === "customers" && (
            <section>
              <h2>{COPY.customers.heading}</h2>
              <p>{COPY.customers.body}</p>
              <p>
                <strong>{COPY.customers.task}</strong>
              </p>
              <div className="axis-picks">
                <label>
                  <span>{COPY.customers.x}</span>
                  <select value={xf} onChange={(event) => pickAxis("x", event.target.value)}>
                    {CUSTOMERS.features.map((f) => (
                      <option key={f} value={f}>
                        {FEATURE_TEXT[f]}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>{COPY.customers.y}</span>
                  <select value={yf} onChange={(event) => pickAxis("y", event.target.value)}>
                    {CUSTOMERS.features.map((f) => (
                      <option key={f} value={f}>
                        {FEATURE_TEXT[f]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {(DISCRETE.has(xf) || DISCRETE.has(yf)) && <p className="muted small">{COPY.customers.jitter}</p>}
              {found && (
                <>
                  <p className="good-text">{COPY.customers.found}</p>
                  <table className="mini-table">
                    <thead>
                      <tr>
                        <th>Cluster</th>
                        <th>Age</th>
                        <th>Income</th>
                        <th>Debt/inc.</th>
                        <th>Defaulted</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(CUSTOMERS.profile).map(([c, row]) => (
                        <tr key={c}>
                          <td>
                            <i className={`plan-dot plan-${Number(c) + 1}`} /> {c}
                          </td>
                          <td>{row.Age.toFixed(1)}</td>
                          <td>${row.Income.toFixed(0)}k</td>
                          <td>{row.DebtIncomeRatio.toFixed(1)}%</td>
                          <td>{row.Defaulted.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <label className="switch">
                    <input type="checkbox" checked={rings} onChange={(event) => setRings(event.target.checked)} />
                    <span>{COPY.customers.blanks}</span>
                  </label>
                  {rings && <p className="muted small">{COPY.customers.blanksNote}</p>}
                  <p>{COPY.customers.meaning}</p>
                </>
              )}
              <button className="btn primary" disabled={!found} onClick={() => go("done")}>
                {COPY.customers.finish}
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
              <p className="muted small">The table's points are the first 1,000 of the lesson's 5,000 generated ones. The customers are the course's Cust_Segmentation.csv.</p>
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
                  On all 5,000 points with k = 4, every centre lands within {LESSON.worstMiss} of a true one. Cluster sizes on the customers: {[0, 1, 2].map((c) => CUSTOMERS.labels.filter((l) => l === c).length).join(", ")}; Defaulted is column {DEFAULTED + 1} of 8.
                </p>
              </InCode>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
