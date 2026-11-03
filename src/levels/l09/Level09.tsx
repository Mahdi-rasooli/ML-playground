import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { LineChart } from "../../components/LineChart";
import { InCode, MathBlock, ShowMath } from "../../components/MathBlock";
import { Stars } from "../../components/Stars";
import { useProgress } from "../../store/progress";
import { COPY } from "./content";
import { Grove } from "./Grove";
import type { Layout } from "./grove";
import {
  BASELINE,
  FIRST_PATIENT,
  FOREST,
  JURIES,
  LONE,
  LONE_TRAIN,
  MALIGNANT,
  MEASURES,
  ORDER,
  PATIENTS,
  SAFEST,
  SEEDS,
  TEST,
  TRAIN,
  TRUTH,
  growth,
  juryOf,
  majority,
  malignantVotes,
  meanTree,
  verdictAt,
  type Tree,
  type Verdict,
} from "./model";
import { WitnessStrip } from "./WitnessStrip";

type Step = "intro" | "lone" | "plant" | "predict" | "copies" | "forest" | "verdict" | "done";
const STEPS: Step[] = ["intro", "lone", "plant", "predict", "copies", "forest", "verdict", "done"];
const STEP_NAMES: Record<Step, string> = { intro: "Question", lone: "One tree", plant: "Plant", predict: "Predict", copies: "Copies", forest: "Forest", verdict: "Verdict", done: "Done" };

const LESSON_CODE = `rng = np.random.default_rng(42)
for _ in range(50):
    row_idx = rng.integers(0, len(X_train), len(X_train))
    cols = rng.choice(X.columns, size=5, replace=False)
    stump = DecisionTreeClassifier(random_state=42)
    stump.fit(X_train.iloc[row_idx][cols], y_train.iloc[row_idx])
    predictions.append(stump.predict(X_test[cols]))
majority = (np.mean(predictions, axis=0) >= 0.5).astype(int)

forest = RandomForestClassifier(n_estimators=100, max_features="sqrt",
                                oob_score=True, random_state=42)
forest.fit(X_train, y_train)`;

const pct = (value: number, digits = 1) => `${(value * 100).toFixed(digits)}%`;
const JURY_SIZE = 50;
const HAND = JURIES.both;
const HAND_GROWTH = growth(HAND.trees);
const MAJORITY_OF_100 = FOREST.trees.length / 2 + 1;
const LONE_SEEDS = SEEDS.map((s) => s.test);

function SeedDots() {
  const lo = 0.885;
  const hi = 0.965;
  const x = (v: number) => 48 + ((v - lo) / (hi - lo)) * 262;
  const rows = [
    { name: "lone tree", values: LONE_SEEDS, tone: "muted", base: 52 },
    { name: "forest", values: FOREST.seeds, tone: "accent", base: 144 },
  ];
  return (
    <svg className="seed-dots" viewBox="0 0 320 172" role="img" aria-label={`Fifteen seeds each. Lone tree from ${pct(Math.min(...LONE_SEEDS))} to ${pct(Math.max(...LONE_SEEDS))}; forest from ${pct(Math.min(...FOREST.seeds))} to ${pct(Math.max(...FOREST.seeds))}.`}>
      {[0.9, 0.92, 0.94, 0.96].map((v) => (
        <g key={v}>
          <line className="chart-grid" x1={x(v)} x2={x(v)} y1={4} y2={152} />
          <text className="chart-tick" x={x(v)} y={166} textAnchor="middle">
            {Math.round(v * 100)}%
          </text>
        </g>
      ))}
      {rows.map((row) => {
        const stacks = new Map<number, number>();
        return (
          <g key={row.name}>
            <line className="chart-grid" x1={44} x2={314} y1={row.base + 5} y2={row.base + 5} />
            <text className="chart-tick" x={40} y={row.base + 2} textAnchor="end">
              {row.name === "forest" ? "forest" : "tree"}
            </text>
            {row.values.map((v, i) => {
              const level = stacks.get(v) ?? 0;
              stacks.set(v, level + 1);
              return <circle key={i} className="chart-dot" data-tone={row.tone} cx={x(v)} cy={row.base - level * 6} r={2.7} />;
            })}
          </g>
        );
      })}
    </svg>
  );
}

export function Level09() {
  const award = useProgress((state) => state.award);
  const [step, setStep] = useState<Step>("intro");
  const [patient, setPatient] = useState(FIRST_PATIENT);
  const [tested, setTested] = useState(false);
  const [seed, setSeed] = useState<number | null>(null);
  const [planted, setPlanted] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [guess, setGuess] = useState<number | null>(null);
  const [bag, setBag] = useState(false);
  const [pick, setPick] = useState(false);
  const [needed, setNeeded] = useState(MAJORITY_OF_100);
  const [bossBest, setBossBest] = useState(false);

  const scene = useMemo((): { layout: Layout; trees: Tree[]; capacity: number; sprout: number } => {
    if (step === "intro" || step === "lone") return { layout: "lone", trees: [seed === null ? LONE : SEEDS[seed]], capacity: 1, sprout: -1 };
    if (step === "plant") return { layout: "jury", trees: HAND.trees.slice(0, planted), capacity: JURY_SIZE, sprout: planted - 1 };
    if (step === "predict") return { layout: "jury", trees: HAND.trees, capacity: JURY_SIZE, sprout: -1 };
    if (step === "copies") return { layout: "jury", trees: JURIES[juryOf(bag, pick)].trees, capacity: JURY_SIZE, sprout: -1 };
    return { layout: "forest", trees: FOREST.trees, capacity: FOREST.trees.length, sprout: -1 };
  }, [step, seed, planted, bag, pick]);

  const shapes = useMemo(() => scene.trees.map((t) => ({ depth: t.depth, leaves: t.leaves })), [scene]);
  const counts = useMemo(() => malignantVotes(scene.trees), [scene]);
  const total = scene.trees.length;
  const rule = step === "verdict" ? needed : Math.floor(total / 2) + 1;
  const verdicts = useMemo((): Verdict[] => (step === "verdict" ? counts.map((m) => (m >= needed ? 0 : 1)) : total ? majority(scene.trees) : TRUTH.map(() => 1)), [step, counts, needed, total, scene]);
  const votes = scene.trees.map((t) => t.votes[patient]);
  const accuracy = total ? verdicts.filter((v, i) => v === TRUTH[i]).length / TEST : 0;
  const boss = verdictAt(needed);
  const earned = 1 + (guess === COPY.predict.answer ? 1 : 0) + (bossBest ? 1 : 0);
  const jury = JURIES[juryOf(bag, pick)];
  const showStrip = step !== "intro" && !(step === "lone" && !tested);
  const card = PATIENTS[patient];
  const pickedTree = picked !== null && picked < scene.trees.length ? scene.trees[picked] : null;

  const go = (next: Step) => {
    if (next === "done") award("09", earned);
    setPicked(null);
    setStep(next);
  };

  const plant = (count: number) => {
    setPlanted((n) => Math.min(JURY_SIZE, n + count));
    setPicked(null);
  };

  const replant = () => setSeed((s) => (s === null ? 0 : (s + 1) % SEEDS.length));

  const setRule = (value: number) => {
    setNeeded(value);
    const result = verdictAt(value);
    if (result.missed === 0 && result.alarms === SAFEST.alarms) setBossBest(true);
  };

  const stepPatient = (delta: number) => {
    const slot = ORDER_INDEX[patient];
    setPatient(ORDER[(slot + delta + TEST) % TEST]);
  };

  const replay = () => {
    setStep("lone");
    setPatient(FIRST_PATIENT);
    setTested(false);
    setSeed(null);
    setPlanted(0);
    setPicked(null);
    setGuess(null);
    setBag(false);
    setPick(false);
    setNeeded(MAJORITY_OF_100);
    setBossBest(false);
  };

  const sayMalignant = counts[patient];
  const verdict = verdicts[patient];
  const right = verdict === TRUTH[patient];
  const readout =
    step === "intro" || (step === "lone" && !tested)
      ? `${pct(LONE_TRAIN, 0)} on its 455 patients`
      : total
        ? `${scene.layout === "lone" ? "one tree" : `${total} trees`} · ${pct(accuracy)} on 114 new patients`
        : "no trees yet";

  const plainTitle = scene.layout === "lone" ? "The lone tree" : scene.layout === "jury" ? "Jury of 50" : "Forest of 100";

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
              <span className="iso-plate-corner" data-corner="fig">Fig 09</span>
              <span className="iso-plate-corner" data-corner="title">{plainTitle}</span>
              <span className="iso-plate-corner" data-corner="hint">{scene.layout === "lone" ? "Height is depth" : "Click a tree"}</span>
              <span className="iso-plate-corner" data-corner="readout">{readout}</span>
            </div>
            <Grove
              layout={scene.layout}
              shapes={shapes}
              capacity={scene.capacity}
              votes={votes}
              picked={picked}
              sprout={scene.sprout}
              tally={total ? { malignant: sayMalignant, total, needed: rule } : null}
              onPick={scene.layout === "lone" ? undefined : setPicked}
              label={`${plainTitle}: ${total} ${total === 1 ? "tree" : "trees"}. On the patient in the witness box, ${sayMalignant} say malignant and ${total - sayMalignant} say benign.`}
            />
          </div>
          <figcaption className="iso-legend witness">
            <div className="witness-head">
              <div className="witness-card">
                <span className="eyebrow">Witness box · patient {ORDER_INDEX[patient] + 1} of {TEST}</span>
                <span>
                  <strong>Really {TRUTH[patient] === 0 ? "malignant" : "benign"}</strong> · worst area {Math.round(card.area).toLocaleString()} · worst concave points {card.points.toFixed(3)} · mean radius {card.radius.toFixed(1)}
                </span>
                {total > 0 && (
                  <span>
                    <i className="plan-dot vote-0" /> {sayMalignant} malignant · <i className="plan-dot vote-1" /> {total - sayMalignant} benign →{" "}
                    <strong data-good={right || undefined} data-bad={!right || undefined}>
                      {verdict === 0 ? (step === "verdict" ? "flagged" : "malignant") : step === "verdict" ? "cleared" : "benign"} {right ? "✓" : "✗"}
                    </strong>
                  </span>
                )}
              </div>
              <div className="choice tight">
                <button className="btn small" onClick={() => stepPatient(-1)} aria-label="Previous patient">
                  ←
                </button>
                <button className="btn small" onClick={() => stepPatient(1)} aria-label="Next patient">
                  →
                </button>
              </div>
            </div>
            {showStrip && <WitnessStrip counts={counts} total={total} verdicts={verdicts} needed={rule} patient={patient} onPick={setPatient} />}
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
              <button className="btn primary" onClick={() => go("lone")}>
                {COPY.intro.start}
              </button>
            </section>
          )}

          {step === "lone" && (
            <section>
              <h2>{COPY.lone.heading}</h2>
              <p>{COPY.lone.body}</p>
              {!tested ? (
                <>
                  <p>{COPY.lone.ask}</p>
                  <button className="btn primary" onClick={() => setTested(true)}>
                    {COPY.lone.test}
                  </button>
                </>
              ) : (
                <>
                  <p>
                    {COPY.lone.result} <strong>{pct(LONE.test)}</strong>: {Math.round((1 - LONE.test) * TEST)} of {TEST} wrong. The dots under the strip mark them.
                  </p>
                  <p className="muted">{COPY.lone.reseedBody}</p>
                  <button className="btn" onClick={replant}>
                    {COPY.lone.reseed}
                  </button>
                  <div className="score-rows">
                    <div className="score-row" data-tone="accent">
                      <span>{seed === null ? "Seed 42 (the lesson's)" : `Seed ${seed}`}</span>
                      <strong>{pct(seed === null ? LONE.test : SEEDS[seed].test)}</strong>
                    </div>
                    {seed !== null && (
                      <div className="score-row" data-tone="muted">
                        <span>Verdicts changed vs seed 42</span>
                        <strong>{SEEDS[seed].votes.filter((v, i) => v !== LONE.votes[i]).length}</strong>
                      </div>
                    )}
                    {seed !== null && (
                      <div className="score-row" data-tone="muted">
                        <span>Measurements it uses</span>
                        <strong>{SEEDS[seed].used} of 30</strong>
                      </div>
                    )}
                  </div>
                  {seed !== null && seed >= 2 && <p>{COPY.lone.wobble}</p>}
                  <button className="btn primary" disabled={seed === null || seed < 2} onClick={() => go("plant")}>
                    {COPY.lone.next}
                  </button>
                  <ShowMath>
                    <p>Prediction error splits into three parts:</p>
                    <MathBlock tex="\text{error} = \text{bias}^2 + \text{variance} + \text{noise}" />
                    <p>A tree grown until its leaves are pure has low bias (it can learn almost any rule) and high variance (small changes in the data change it). A forest attacks the variance.</p>
                  </ShowMath>
                </>
              )}
            </section>
          )}

          {step === "plant" && (
            <section>
              <h2>{COPY.plant.heading}</h2>
              <p>{COPY.plant.body}</p>
              <ul className="rules">
                {COPY.plant.rules.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
              <p>{COPY.plant.then}</p>
              <div className="choice">
                <button className="btn primary" disabled={planted >= JURY_SIZE} onClick={() => plant(1)}>
                  {COPY.plant.one}
                </button>
                <button className="btn" disabled={planted >= JURY_SIZE || planted === 0} onClick={() => plant(10)}>
                  {COPY.plant.ten}
                </button>
              </div>
              <div className="score-rows">
                <div className="score-row" data-tone="accent">
                  <span>Jury of {planted}</span>
                  <strong>{planted ? pct(HAND_GROWTH[planted - 1]) : "—"}</strong>
                </div>
                <div className="score-row" data-tone="muted">
                  <span>Newest tree alone</span>
                  <strong>{planted ? pct(HAND.trees[planted - 1].test) : "—"}</strong>
                </div>
                <div className="score-row" data-tone="muted">
                  <span>The lone tree</span>
                  <strong>{pct(LONE.test)}</strong>
                </div>
              </div>
              {planted > 0 && (
                <LineChart
                  xs={Array.from({ length: JURY_SIZE }, (_, i) => i + 1)}
                  series={[{ name: "your jury", values: HAND_GROWTH.slice(0, planted), tone: "accent" }]}
                  yMin={0.86}
                  yMax={0.98}
                  yTicks={[0.86, 0.9, 0.94, 0.98]}
                  xTicks={[1, 10, 20, 30, 40, 50]}
                  formatY={(v) => `${Math.round(v * 100)}%`}
                  xLabel="trees planted"
                  rule={{ y: LONE.test, label: "lone tree" }}
                  dots={planted <= 12}
                  label={`Jury accuracy as trees are planted: ${pct(HAND_GROWTH[planted - 1])} with ${planted} trees.`}
                />
              )}
              {planted === 1 && <p>{COPY.plant.first}</p>}
              {planted > 1 && planted < JURY_SIZE && HAND_GROWTH[planted - 1] > LONE.test && <p className="good-text">{COPY.plant.passed}</p>}
              {planted >= JURY_SIZE && (
                <>
                  <p>
                    {COPY.plant.full} Average tree alone: <strong>{pct(meanTree(HAND.trees))}</strong>. Jury: <strong>{pct(HAND.test)}</strong>.
                  </p>
                  <p className="muted small">{COPY.plant.noisy}</p>
                </>
              )}
              {pickedTree && <TreeCard tree={pickedTree} index={picked!} kind="hand" />}
              <button className="btn primary" disabled={planted < JURY_SIZE} onClick={() => go("predict")}>
                {COPY.plant.next}
              </button>
              <ShowMath>
                <p>Averaging B trees whose errors are correlated by ρ leaves a variance of</p>
                <MathBlock tex="\rho\,\sigma^2 + \frac{1-\rho}{B}\,\sigma^2" />
                <p>More trees shrink the second part to nothing. The first part only shrinks if the trees are less alike, which is what the bags and the random measurements are for. A bag of n draws with repeats leaves out each patient with probability (1 − 1/n)ⁿ ≈ 1/e ≈ 37%.</p>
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
              <button
                className="btn primary"
                disabled={guess === null}
                onClick={() => {
                  setBag(false);
                  setPick(false);
                  go("copies");
                }}
              >
                {COPY.predict.go}
              </button>
            </section>
          )}

          {step === "copies" && (
            <section>
              <h2>{COPY.copies.heading}</h2>
              <p>
                <strong>{guess === COPY.predict.answer ? COPY.copies.right : COPY.copies.wrong}</strong> {COPY.copies.body}
              </p>
              <p>{COPY.copies.switches}</p>
              <label className="switch">
                <input type="checkbox" checked={bag} onChange={(event) => setBag(event.target.checked)} />
                <span>{COPY.copies.bag}</span>
              </label>
              <label className="switch">
                <input type="checkbox" checked={pick} onChange={(event) => setPick(event.target.checked)} />
                <span>{COPY.copies.pick}</span>
              </label>
              <div className="score-rows">
                <div className="score-row" data-tone="accent">
                  <span>{COPY.copies.jury}</span>
                  <strong>{pct(jury.test)}</strong>
                </div>
                <div className="score-row" data-tone="muted">
                  <span>{COPY.copies.agree}</span>
                  <strong>{pct(jury.agreement)}</strong>
                </div>
                <div className="score-row" data-tone="muted">
                  <span>{COPY.copies.alone}</span>
                  <strong>{pct(meanTree(jury.trees))}</strong>
                </div>
              </div>
              <p className="muted">{COPY.copies.note}</p>
              {pickedTree && <TreeCard tree={pickedTree} index={picked!} kind={bag || pick ? "hand" : "copy"} />}
              <button className="btn primary" onClick={() => go("forest")}>
                {COPY.copies.next}
              </button>
            </section>
          )}

          {step === "forest" && (
            <section>
              <h2>{COPY.forest.heading}</h2>
              <p>{COPY.forest.body}</p>
              <div className="compare three">
                <div>
                  <span className="muted small">Lone tree</span>
                  <strong>{pct(LONE.test)}</strong>
                </div>
                <div>
                  <span className="muted small">Your jury of 50</span>
                  <strong>{pct(HAND.test)}</strong>
                </div>
                <div>
                  <span className="muted small">Forest of 100</span>
                  <strong>{pct(FOREST.test)}</strong>
                </div>
              </div>
              <LineChart
                xs={FOREST.sizes.map((n) => Math.log10(n))}
                series={[{ name: "forest", values: FOREST.curve, tone: "accent" }]}
                yMin={0.9}
                yMax={0.97}
                yTicks={[0.9, 0.92, 0.94, 0.96]}
                xTicks={[0, 1, 2, Math.log10(400)]}
                formatX={(v) => String(Math.round(10 ** v))}
                formatY={(v) => `${Math.round(v * 100)}%`}
                xLabel="number of trees (log scale)"
                rule={{ y: LONE.test, label: "lone tree" }}
                dots
                label={`${COPY.forest.curve}: ${FOREST.sizes.map((n, i) => `${n} trees ${pct(FOREST.curve[i])}`).join(", ")}.`}
              />
              <p className="muted small">{COPY.forest.curveNote}</p>
              <h3 className="mini-head">{COPY.forest.seeds}</h3>
              <SeedDots />
              <p className="muted small">{COPY.forest.seedsNote}</p>
              <div className="score-rows">
                <div className="score-row" data-tone="accent">
                  <span>{COPY.forest.oob}</span>
                  <strong>{pct(FOREST.oob)}</strong>
                </div>
                <div className="score-row" data-tone="muted">
                  <span>Test accuracy</span>
                  <strong>{pct(FOREST.test)}</strong>
                </div>
              </div>
              <p className="muted small">{COPY.forest.oobNote}</p>
              <details className="importance">
                <summary>{COPY.forest.importance}</summary>
                {FOREST.importance.slice(0, 6).map(([name, value]) => (
                  <div key={name} className="importance-row">
                    <span>{name}</span>
                    <span className="gain-bar">
                      <i style={{ width: `${(value / FOREST.importance[0][1]) * 100}%` }} />
                    </span>
                    <strong>{value.toFixed(3)}</strong>
                  </div>
                ))}
                <p className="muted small">{COPY.forest.importanceNote}</p>
              </details>
              {pickedTree && <TreeCard tree={pickedTree} index={picked!} kind="forest" />}
              <button className="btn primary" onClick={() => go("verdict")}>
                {COPY.forest.next}
              </button>
            </section>
          )}

          {step === "verdict" && (
            <section>
              <h2>{COPY.verdict.heading}</h2>
              <p>{COPY.verdict.body}</p>
              <p>
                <strong>{COPY.verdict.task}</strong>
              </p>
              <label className="jack">
                <span className="jack-head">
                  <span>{COPY.verdict.slider}</span>
                  <output>{needed} of 100</output>
                </span>
                <input type="range" min={1} max={100} step={1} value={needed} onChange={(event) => setRule(Number(event.target.value))} />
              </label>
              <div className="confusion">
                <div data-tone="good">
                  <strong>{boss.caught}</strong>
                  <span>{COPY.verdict.caught}</span>
                </div>
                <div data-tone="bad">
                  <strong>{boss.missed}</strong>
                  <span>{COPY.verdict.missed}</span>
                </div>
                <div data-tone="warn">
                  <strong>{boss.alarms}</strong>
                  <span>{COPY.verdict.alarms}</span>
                </div>
                <div>
                  <strong>{TEST - MALIGNANT - boss.alarms}</strong>
                  <span>{COPY.verdict.cleared}</span>
                </div>
              </div>
              <p className="muted small">Accuracy {pct(boss.accuracy)}. The line across the strip is your rule: bars above it are flagged.</p>
              {boss.missed === 0 && boss.alarms === SAFEST.alarms && <p className="good-text">{COPY.verdict.best}</p>}
              {boss.missed === 0 && boss.alarms > SAFEST.alarms && <p>{COPY.verdict.close}</p>}
              <p className="muted small">{COPY.verdict.warning}</p>
              <button className="btn primary" onClick={() => go("done")}>
                {COPY.verdict.finish}
              </button>
              <ShowMath>
                <p>The forest's probability of malignant is the share of trees voting for it:</p>
                <MathBlock tex="\hat p(\text{malignant}) = \frac{1}{B}\sum_{b=1}^{B} [\,\text{tree}_b = \text{malignant}\,]" />
                <p>Majority rule flags a biopsy when p̂ &gt; 0.5. Lowering that bar trades false alarms for caught cancers, the same threshold argument as lesson 07.</p>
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
                The biopsies are the Breast Cancer Wisconsin (Diagnostic) data from UCI, as used in the course: {TRAIN} for training, {TEST} for testing, split the lesson's way. Always answering "benign" would score {pct(BASELINE)}.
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
                  The hand-built jury scores {pct(HAND.test)}; the scikit-learn forest {pct(FOREST.test)}, with an out-of-bag score of {pct(FOREST.oob)}. Across 15 seeds the forest spreads over {pct(Math.max(...FOREST.seeds) - Math.min(...FOREST.seeds))}, the lone tree over {pct(Math.max(...LONE_SEEDS) - Math.min(...LONE_SEEDS))}.
                </p>
              </InCode>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

function TreeCard({ tree, index, kind }: { tree: Tree; index: number; kind: "hand" | "copy" | "forest" }) {
  return (
    <div className="tree-card">
      <span className="eyebrow">Tree {index + 1}</span>
      {kind === "forest" ? (
        <p>A fresh 5 of the 30 measurements at every question, and its own bag of patients.</p>
      ) : (
        <p>
          Saw {tree.seen} of {TRAIN} patients{tree.seen < TRAIN ? ` (${TRAIN - tree.seen} never made it into its bag)` : ""}.{" "}
          {tree.measures.length ? `Measurements: ${tree.measures.map((m) => MEASURES[m]).join(", ")}.` : "All 30 measurements."}
        </p>
      )}
      <p className="muted small">
        {tree.depth ? `${tree.depth} questions deep, ${tree.leaves} leaves. ` : ""}Alone it scores {pct(tree.test)}.
      </p>
    </div>
  );
}

const ORDER_INDEX = Object.fromEntries(ORDER.map((patient, slot) => [patient, slot])) as Record<number, number>;
