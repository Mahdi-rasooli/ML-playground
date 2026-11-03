import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { InCode, MathBlock, ShowMath } from "../../components/MathBlock";
import { Stars } from "../../components/Stars";
import { useProgress } from "../../store/progress";
import { COPY } from "./content";
import {
  BASELINE,
  DRUGS,
  FEATURES,
  FEATURE_TEXT,
  MACHINE,
  MACHINE_QUESTIONS,
  MACHINE_STEPS,
  NEW_TREE,
  SOURCE,
  TEST,
  TRAIN,
  accuracy,
  bestFor,
  classify,
  counts,
  entropy,
  gain,
  isPure,
  questionCount,
  reach,
  split,
  thresholds,
  unsplit,
  type Feature,
  type Question,
  type Tree,
} from "./model";
import { SortingBoard } from "./SortingBoard";

type Step = "intro" | "build" | "machine" | "predict" | "test" | "done";
const STEPS: Step[] = ["intro", "build", "machine", "predict", "test", "done"];
const STEP_NAMES: Record<Step, string> = { intro: "Question", build: "You build", machine: "Machine", predict: "Predict", test: "Test", done: "Done" };

const CHOICES: Record<Feature, number[]> = {
  Age: thresholds(TRAIN, "Age"),
  Sex: [0.5],
  BP: [0.5, 1.5],
  Cholesterol: [0.5],
  Na_to_K: thresholds(TRAIN, "Na_to_K"),
};

const LESSON_CODE = `from sklearn.tree import DecisionTreeClassifier

drug_tree = DecisionTreeClassifier(criterion="entropy", max_depth=4)
drug_tree.fit(X_train, y_train)

print(drug_tree.score(X_test, y_test))`;

const MAX_QUESTIONS = 12;

function Mix({ group }: { group: typeof TRAIN }) {
  const c = counts(group);
  const n = group.length || 1;
  return (
    <span className="mix" role="img" aria-label={DRUGS.map((drug, i) => `${c[i]} ${drug}`).join(", ")}>
      {c.map((value, i) => (value ? <span key={DRUGS[i]} className={`mix-part drug-${i}`} style={{ flexGrow: value / n }} /> : null))}
    </span>
  );
}

export function Level06() {
  const award = useProgress((state) => state.award);
  const [step, setStep] = useState<Step>("intro");
  const [tree, setTree] = useState<Tree>(NEW_TREE);
  const [selected, setSelected] = useState<number | null>(0);
  const [feature, setFeature] = useState<Feature>("Na_to_K");
  const [choice, setChoice] = useState(() => Math.floor(CHOICES.Na_to_K.length / 2));
  const [run, setRun] = useState(0);
  const [machineAt, setMachineAt] = useState(0);
  const [guess, setGuess] = useState<number | null>(null);
  const [mine, setMine] = useState<Tree | null>(null);

  const pure = isPure(tree);
  const used = questionCount(tree);
  const myPure = mine ? isPure(mine) : false;
  const earned = 1 + (mine && myPure && questionCount(mine) <= MACHINE_QUESTIONS ? 1 : 0) + (guess === COPY.predict.answer ? 1 : 0);

  useEffect(() => {
    if (step !== "machine" || machineAt >= MACHINE_STEPS.length - 1) return;
    const id = window.setTimeout(() => setMachineAt((at) => at + 1), 1000);
    return () => window.clearTimeout(id);
  }, [step, machineAt]);

  const shownTree = step === "machine" ? MACHINE_STEPS[machineAt] : step === "predict" || step === "test" || step === "done" ? MACHINE : tree;
  const shownPatients = step === "test" ? TEST : TRAIN;
  const misses = useMemo(() => new Set(TEST.filter((p) => classify(MACHINE, p).drug !== p.drug)), []);

  const node = selected !== null ? tree[selected] : null;
  const group = node ? reach(tree, node.id, TRAIN) : [];
  const threshold = CHOICES[feature][Math.min(choice, CHOICES[feature].length - 1)];
  const question: Question = { feature, threshold };
  const yes = group.filter((p) => p[feature] <= threshold);
  const no = group.filter((p) => p[feature] > threshold);
  const g = gain(group, question);

  const pickFeature = (next: Feature) => {
    setFeature(next);
    setChoice(Math.floor(CHOICES[next].length / 2));
  };

  const place = () => {
    if (!node || node.question || !yes.length || !no.length) return;
    const next = split(tree, node.id, question);
    setTree(next);
    setSelected(next[node.id].yes);
  };

  const go = (next: Step) => {
    if (next === "machine") {
      setMine(tree);
      setMachineAt(0);
    }
    if (next === "test") setRun((value) => value + 1);
    if (next === "done") award("06", earned);
    setStep(next);
  };

  const replay = () => {
    setStep("build");
    setTree(NEW_TREE);
    setSelected(0);
    setMine(null);
    setGuess(null);
  };

  const rootRanking = FEATURES.map((f) => ({ f, found: bestFor(TRAIN, f) })).sort((a, b) => (b.found?.gain ?? 0) - (a.found?.gain ?? 0));
  const testScore = accuracy(MACHINE, TEST);
  const readout =
    step === "test"
      ? `${Math.round(testScore * 60)} of 60 test patients sorted correctly`
      : `${questionCount(shownTree)} questions · ${isPure(shownTree) ? "every bin pure" : `messiest bin H ${Math.max(...Object.values(shownTree).filter((n) => !n.question).map((n) => entropy(reach(shownTree, n.id, TRAIN)))).toFixed(2)}`}`;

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
              <span className="iso-plate-corner" data-corner="fig">Fig 06</span>
              <span className="iso-plate-corner" data-corner="title">Sorting machine</span>
              <span className="iso-plate-corner" data-corner="hint">{step === "build" ? "Click a bin" : ""}</span>
              <span className="iso-plate-corner" data-corner="readout">{readout}</span>
            </div>
            <SortingBoard
              tree={shownTree}
              patients={shownPatients}
              selected={step === "build" ? selected : null}
              onSelect={step === "build" ? setSelected : undefined}
              run={run}
              flagged={step === "test" ? misses : undefined}
              label={`A sorting machine with ${questionCount(shownTree)} question gates sending ${shownPatients.length} patients into bins by drug.`}
            />
          </div>
          <figcaption className="iso-legend">
            <span className="iso-keys">
              {DRUGS.map((drug, i) => (
                <span key={drug} className="iso-key">
                  <i className={`plan-dot drug-${i}`} />
                  {drug.replace("drug", "drug ")}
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
              <button className="btn primary" onClick={() => go("build")}>
                {COPY.intro.start}
              </button>
            </section>
          )}

          {step === "build" && (
            <section>
              <h2>{COPY.build.heading}</h2>
              <p>{COPY.build.body}</p>
              <p className="muted small">{COPY.build.target}</p>
              <div className="bin-picks" role="radiogroup" aria-label="Choose a bin">
                {Object.values(tree)
                  .filter((leaf) => !leaf.question)
                  .map((leaf, index) => {
                    const members = reach(tree, leaf.id, TRAIN);
                    return (
                      <button key={leaf.id} role="radio" aria-checked={leaf.id === selected} className="bin-pick" onClick={() => setSelected(leaf.id)}>
                        <span>
                          Bin {index + 1} · {members.length}
                        </span>
                        <Mix group={members} />
                      </button>
                    );
                  })}
              </div>
              {!node && <p className="muted">{COPY.build.pickBin}</p>}
              {node && !node.question && (
                <div className="builder">
                  <div className="builder-head">
                    <span>
                      This bin: {group.length} patients · H {entropy(group).toFixed(2)}
                    </span>
                    <Mix group={group} />
                  </div>
                  {entropy(group) === 0 ? (
                    <p className="good-text">This bin is already pure. Pick another bin.</p>
                  ) : (
                    <>
                      <div className="feature-picks" role="radiogroup" aria-label="Feature to ask about">
                        {FEATURES.map((f) => (
                          <button key={f} role="radio" aria-checked={f === feature} className="dial-step" onClick={() => pickFeature(f)}>
                            {FEATURE_TEXT[f].name}
                          </button>
                        ))}
                      </div>
                      {CHOICES[feature].length > 2 ? (
                        <label className="jack">
                          <span className="jack-head">
                            <span>Threshold</span>
                            <output>{FEATURE_TEXT[feature].ask(threshold)}</output>
                          </span>
                          <input type="range" min={0} max={CHOICES[feature].length - 1} step={1} value={Math.min(choice, CHOICES[feature].length - 1)} onChange={(event) => setChoice(Number(event.target.value))} />
                        </label>
                      ) : (
                        <div className="choice">
                          {CHOICES[feature].map((value, i) => (
                            <button key={value} className="btn" data-picked={Math.min(choice, CHOICES[feature].length - 1) === i || undefined} onClick={() => setChoice(i)}>
                              {FEATURE_TEXT[feature].ask(value)}
                            </button>
                          ))}
                        </div>
                      )}
                      <div className="split-preview">
                        <div>
                          <span className="muted small">
                            {COPY.build.yes}: {yes.length} · H {entropy(yes).toFixed(2)}
                          </span>
                          <Mix group={yes} />
                        </div>
                        <div>
                          <span className="muted small">
                            {COPY.build.no}: {no.length} · H {entropy(no).toFixed(2)}
                          </span>
                          <Mix group={no} />
                        </div>
                      </div>
                      <div className="meter" data-good={g > 0.5 || undefined}>
                        {COPY.build.gain}: {g.toFixed(3)} bits
                      </div>
                      <button className="btn primary" onClick={place} disabled={!yes.length || !no.length || used >= MAX_QUESTIONS}>
                        {COPY.build.place}
                      </button>
                    </>
                  )}
                </div>
              )}
              {node && node.question && (
                <div className="builder">
                  <p>
                    Gate: <strong>{FEATURE_TEXT[node.question.feature].ask(node.question.threshold)}</strong>
                  </p>
                  <button
                    className="btn"
                    onClick={() => {
                      setTree(unsplit(tree, node.id));
                    }}
                  >
                    {COPY.build.remove}
                  </button>
                </div>
              )}
              <div className="choice">
                <button className="btn" onClick={() => setRun((value) => value + 1)}>
                  {COPY.build.roll}
                </button>
              </div>
              <div className="meter" data-good={pure || undefined}>
                {pure ? `${COPY.build.pure} ${used} questions.` : `Questions used: ${used}`}
              </div>
              <button className="btn primary" disabled={used === 0} onClick={() => go("machine")}>
                {COPY.build.next}
              </button>
              <ShowMath>
                <p>Entropy of a bin, where p is each drug's share:</p>
                <MathBlock tex="H = -\sum_c p_c \log_2 p_c" />
                <p>Information gain of a question that sends n_yes patients one way and n_no the other:</p>
                <MathBlock tex="\text{IG} = H_{\text{bin}} - \tfrac{n_{yes}}{n} H_{yes} - \tfrac{n_{no}}{n} H_{no}" />
              </ShowMath>
            </section>
          )}

          {step === "machine" && (
            <section>
              <h2>{COPY.machine.heading}</h2>
              <p>{COPY.machine.body}</p>
              <ul className="gain-bars">
                {rootRanking.map(({ f, found }) => (
                  <li key={f}>
                    <span>{FEATURE_TEXT[f].name}</span>
                    <span className="gain-bar">
                      <i style={{ width: `${((found?.gain ?? 0) / 1) * 100}%` }} />
                    </span>
                    <span>{(found?.gain ?? 0).toFixed(3)}</span>
                  </li>
                ))}
              </ul>
              <p>{COPY.machine.after}</p>
              <div className="compare">
                <div>
                  <span className="muted small">Your tree</span>
                  <strong>{mine ? questionCount(mine) : 0} questions</strong>
                  <span className="muted small">{myPure ? "every bin pure" : "some bins still mixed"}</span>
                </div>
                <div>
                  <span className="muted small">The machine's tree</span>
                  <strong>{MACHINE_QUESTIONS} questions</strong>
                  <span className="muted small">every bin pure</span>
                </div>
              </div>
              {mine && myPure && questionCount(mine) <= MACHINE_QUESTIONS && <p className="good-text">You sorted everyone in as few questions as the machine. That's a star.</p>}
              <button className="btn primary" disabled={machineAt < MACHINE_STEPS.length - 1} onClick={() => go("predict")}>
                {COPY.machine.next}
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
              <button className="btn primary" disabled={guess === null} onClick={() => go("test")}>
                Roll the new patients
              </button>
            </section>
          )}

          {step === "test" && (
            <section>
              <h2>{COPY.test.heading}</h2>
              <p>
                <strong>{guess === COPY.predict.answer ? COPY.test.right : COPY.test.wrong}</strong> {COPY.test.body}
              </p>
              <div className="compare">
                <div>
                  <span className="muted small">The machine's tree</span>
                  <strong>{Math.round(testScore * 60)} / 60</strong>
                </div>
                <div>
                  <span className="muted small">Always say drug Y</span>
                  <strong>{Math.round(BASELINE * 60)} / 60</strong>
                </div>
              </div>
              {mine && <p className="muted small">Your own tree sorts {Math.round(accuracy(mine, TEST) * 60)} of the 60.</p>}
              <p>{COPY.test.miss}</p>
              <p className="muted">{COPY.test.warning}</p>
              <div className="choice">
                <button className="btn" onClick={() => setRun((value) => value + 1)}>
                  Roll them again
                </button>
                <button className="btn primary" onClick={() => go("done")}>
                  {COPY.test.finish}
                </button>
              </div>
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
              <p className="muted small">Data: {SOURCE}.</p>
              <div className="choice">
                <Link className="btn primary" to="/">
                  {COPY.done.map}
                </Link>
                <button className="btn" onClick={replay}>
                  {COPY.done.replay}
                </button>
              </div>
              <InCode code={LESSON_CODE}>
                <p className="muted small">The course's tree is this machine's tree: Na/K ≤ 14.6155 at the root, then blood pressure, age and cholesterol, 59 of 60 on the test set. Five-fold cross-validation chose max_depth = 4, which the tree never needed: with no limit it still stops at depth 4.</p>
              </InCode>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
