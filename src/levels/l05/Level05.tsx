import { useState } from "react";
import { Link } from "react-router-dom";
import { LineChart } from "../../components/LineChart";
import { InCode, MathBlock, ShowMath } from "../../components/MathBlock";
import { Stars } from "../../components/Stars";
import { useProgress } from "../../store/progress";
import { COPY } from "./content";
import { BASELINE, BEST_CV, BEST_CV_K, BEST_TEST, BEST_TEST_K, CURVES, FULL_STRETCH, GOOD_K, LEVER_K, MAX_K, PLANS, SOURCE, leverScore, scoreAt, stretchOf } from "./model";
import { NeighbourTable } from "./NeighbourTable";
import { useVote } from "./useVote";

type Step = "intro" | "stretch" | "choose" | "predict" | "test" | "done";
const STEPS: Step[] = ["intro", "stretch", "choose", "predict", "test", "done"];
const STEP_NAMES: Record<Step, string> = { intro: "Question", stretch: "Scale", choose: "Choose K", predict: "Predict", test: "Test", done: "Done" };

const LESSON_CODE = `from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import cross_val_score

for k in range(1, 51):
    pipe = Pipeline([
        ("scale", StandardScaler()),
        ("knn", KNeighborsClassifier(n_neighbors=k)),
    ])
    scores = cross_val_score(pipe, X_train, y_train, cv=5)`;

const pct = (value: number) => `${(value * 100).toFixed(1)}%`;

export function Level05() {
  const award = useProgress((state) => state.award);
  const [step, setStep] = useState<Step>("intro");
  const [point, setPoint] = useState({ income: 60, ed: 3 });
  const [lever, setLever] = useState(0);
  const [k, setK] = useState(LEVER_K);
  const [locked, setLocked] = useState<number | null>(null);
  const [guess, setGuess] = useState<number | null>(null);

  const stretch = step === "intro" || step === "stretch" ? stretchOf(lever) : FULL_STRETCH;
  const activeK = step === "stretch" || step === "intro" ? LEVER_K : k;
  const result = useVote(point, activeK, stretch);
  const now = scoreAt(k);
  const lockedScore = locked ? scoreAt(locked) : null;
  const goodK = lockedScore !== null && lockedScore.cv >= BEST_CV - GOOD_K;
  const earned = 1 + (goodK ? 1 : 0) + (guess === COPY.predict.answer ? 1 : 0);

  const go = (next: Step) => {
    if (next === "done") award("05", earned);
    setStep(next);
  };

  const replay = () => {
    setStep("stretch");
    setLever(0);
    setK(LEVER_K);
    setLocked(null);
    setGuess(null);
  };

  const readout = `K = ${activeK} · education ×${stretch.toFixed(stretch < 10 ? 1 : 0)} · vote: ${PLANS[result.winner - 1]}`;
  const ks = CURVES.k;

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
              <span className="iso-plate-corner" data-corner="fig">Fig 05</span>
              <span className="iso-plate-corner" data-corner="title">Neighbourhood table</span>
              <span className="iso-plate-corner" data-corner="hint">Drag the puck</span>
              <span className="iso-plate-corner" data-corner="readout">{readout}</span>
            </div>
            <NeighbourTable
              point={point}
              k={activeK}
              stretch={stretch}
              onPoint={setPoint}
              label={`A table of 800 customers placed by income and education. A new customer earning $${point.income}k with education level ${point.ed} is joined by strings to their ${activeK} nearest neighbours, who vote ${PLANS[result.winner - 1]}.`}
            />
          </div>
          <figcaption className="iso-legend">
            <span className="iso-keys">
              {PLANS.map((plan, index) => (
                <span key={plan} className="iso-key">
                  <i className={`plan-dot plan-${index + 1}`} />
                  {plan}: {result.counts[index]} {result.counts[index] === 1 ? "vote" : "votes"}
                </span>
              ))}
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
              <button className="btn primary" onClick={() => go("stretch")}>
                {COPY.intro.start}
              </button>
            </section>
          )}

          {step === "stretch" && (
            <section>
              <h2>{COPY.stretch.heading}</h2>
              <p>{COPY.stretch.body}</p>
              <p>{COPY.stretch.task}</p>
              <label className="jack">
                <span className="jack-head">
                  <span>{COPY.stretch.lever}</span>
                  <output>×{stretch.toFixed(stretch < 10 ? 1 : 0)}</output>
                </span>
                <input type="range" min={0} max={1} step={0.01} value={lever} onChange={(event) => setLever(Number(event.target.value))} />
              </label>
              <div className="score-rows">
                <div className="score-row" data-tone="accent">
                  <span>{COPY.stretch.score}</span>
                  <strong>{pct(leverScore(stretch))}</strong>
                </div>
                <div className="score-row" data-tone="muted">
                  <span>{COPY.stretch.baseline}</span>
                  <strong>{pct(BASELINE)}</strong>
                </div>
              </div>
              {lever >= 0.999 && <p className="good-text">{COPY.stretch.done}</p>}
              <button className="btn primary" disabled={lever < 0.999} onClick={() => go("choose")}>
                {COPY.stretch.next}
              </button>
              <ShowMath>
                <p>Distance on the table is the model's distance:</p>
                <MathBlock tex="d = \sqrt{(\Delta\,\text{income})^2 + (s \cdot \Delta\,\text{education})^2}" />
                <p>Standardising both features, z = (x − μ)/σ, is the same as setting s = σ_income / σ_education ≈ {FULL_STRETCH.toFixed(0)}.</p>
              </ShowMath>
            </section>
          )}

          {step === "choose" && (
            <section>
              <h2>{COPY.choose.heading}</h2>
              <p>{COPY.choose.body}</p>
              <label className="jack">
                <span className="jack-head">
                  <span>Neighbours who vote (K)</span>
                  <output>{k}</output>
                </span>
                <input type="range" min={1} max={MAX_K} step={1} value={k} onChange={(event) => setK(Number(event.target.value))} />
              </label>
              <div className="score-rows">
                <div className="score-row" data-tone="hi">
                  <span>{COPY.choose.memory}</span>
                  <strong>{pct(now.train)}</strong>
                </div>
                <div className="score-row" data-tone="accent">
                  <span>{COPY.choose.practice}</span>
                  <strong>{pct(now.cv)}</strong>
                </div>
                <div className="score-row" data-tone="muted">
                  <span>{COPY.choose.baseline}</span>
                  <strong>{pct(BASELINE)}</strong>
                </div>
              </div>
              <LineChart
                xs={ks}
                series={[
                  { name: "memory", values: CURVES.train, tone: "hi" },
                  { name: "practice", values: CURVES.cv, tone: "accent" },
                ]}
                yMin={0.2}
                yMax={0.7}
                yTicks={[0.2, 0.3, 0.4, 0.5, 0.6, 0.7]}
                xTicks={[1, 10, 20, 30, 40, 50]}
                formatY={(value) => `${Math.round(value * 100)}%`}
                xLabel="K"
                marks={[{ x: k, tone: "accent" }]}
                rule={{ y: BASELINE, label: "guess" }}
                label="Memory and practice scores for each K."
              />
              <button
                className="btn primary"
                onClick={() => {
                  setLocked(k);
                  go("predict");
                }}
              >
                {COPY.choose.lock} ({k})
              </button>
              <ShowMath>
                <p>The vote among the K nearest customers:</p>
                <MathBlock tex="\hat{y} = \arg\max_{c} \sum_{i \in N_K(x)} \mathbb{1}\!\left(y^{(i)} = c\right)" />
                <p>Nothing is fitted: all the work happens when a new customer arrives. That's why KNN is called a lazy learner.</p>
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
              <button className="btn primary" disabled={guess === null} onClick={() => go("test")}>
                Reveal the test
              </button>
            </section>
          )}

          {step === "test" && lockedScore && (
            <section>
              <h2>{COPY.test.heading}</h2>
              <p>
                <strong>{guess === COPY.predict.answer ? COPY.test.right : COPY.test.wrong}</strong> {COPY.test.body}
              </p>
              <LineChart
                xs={ks}
                series={[
                  { name: "memory", values: CURVES.train, tone: "hi" },
                  { name: "practice", values: CURVES.cv, tone: "accent" },
                  { name: "test (200 new)", values: CURVES.test, tone: "blue" },
                ]}
                yMin={0.2}
                yMax={0.7}
                yTicks={[0.2, 0.3, 0.4, 0.5, 0.6, 0.7]}
                xTicks={[1, 10, 20, 30, 40, 50]}
                formatY={(value) => `${Math.round(value * 100)}%`}
                xLabel="K"
                marks={[
                  { x: locked!, tone: "accent", label: `your K` },
                  { x: BEST_TEST_K, tone: "blue", label: "peek" },
                ]}
                rule={{ y: BASELINE, label: "guess" }}
                label="Memory, practice and test scores for each K."
              />
              <div className="compare">
                <div>
                  <span className="muted small">Your K = {locked}</span>
                  <strong>{pct(lockedScore.test)}</strong>
                  <span className="muted small">on new customers</span>
                </div>
                <div>
                  <span className="muted small">Best practice K = {BEST_CV_K}</span>
                  <strong>{pct(scoreAt(BEST_CV_K).test)}</strong>
                  <span className="muted small">on new customers</span>
                </div>
              </div>
              <p className="muted">{goodK ? "You chose K by the practice score, as well as it can be done. That's a star." : `The practice score peaks at K = ${BEST_CV_K} (${pct(BEST_CV)}). Choose within a point of it on a replay for a star.`}</p>
              <p>{COPY.test.peek.replace("43.5%", pct(BEST_TEST)).replace("K = 21", `K = ${BEST_TEST_K}`)}</p>
              <button className="btn primary" onClick={() => go("done")}>
                {COPY.test.finish}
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
              <p className="muted small">Data: {SOURCE}. This level uses two of the lesson's eleven features, income and education, which on their own reach the same practice score.</p>
              <div className="choice">
                <Link className="btn primary" to="/">
                  {COPY.done.map}
                </Link>
                <button className="btn" onClick={replay}>
                  {COPY.done.replay}
                </button>
              </div>
              <InCode code={LESSON_CODE}>
                <p className="muted small">With all eleven features the course chose K = 30 by cross-validation and scored 0.385 on the test set; peeking would have reported 0.41 at K = 38. The same lesson, the same trap.</p>
              </InCode>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
