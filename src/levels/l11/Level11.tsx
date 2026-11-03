import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { InCode, MathBlock, ShowMath } from "../../components/MathBlock";
import { Stars } from "../../components/Stars";
import { useProgress } from "../../store/progress";
import { COPY } from "./content";
import { BEST_ROAD, CELLS, GOOD_ROAD, RINGS, measure, sheetErrors, type Road } from "./model";
import { RingLift } from "./RingLift";
import { TownTable } from "./TownTable";

type Step = "intro" | "road" | "kernel" | "predict" | "reveal" | "done";
const STEPS: Step[] = ["intro", "road", "kernel", "predict", "reveal", "done"];
const STEP_NAMES: Record<Step, string> = { intro: "Question", road: "Build", kernel: "Lift", predict: "Predict", reveal: "Biopsies", done: "Done" };

const LESSON_CODE = `from sklearn import svm

clf = svm.SVC(kernel="rbf")
clf.fit(X_train, y_train)
yhat = clf.predict(X_test)

clf_linear = svm.SVC(kernel="linear")
clf_linear.fit(X_train, y_train)`;

const START: Road = { angle: 0.2, offset: 4.2 };
const toDegrees = (radians: number) => (radians * 180) / Math.PI;

export function Level11() {
  const dark = useProgress((state) => state.theme) === "dark";
  const award = useProgress((state) => state.award);
  const [step, setStep] = useState<Step>("intro");
  const [road, setRoad] = useState<Road>(START);
  const [bestWidth, setBestWidth] = useState(0);
  const [shownMachine, setShownMachine] = useState(false);
  const [lift, setLift] = useState(0);
  const [sheet, setSheet] = useState(0.4);
  const [guess, setGuess] = useState<number | null>(null);
  const timer = useRef(0);

  const measured = useMemo(() => measure(road), [road]);
  const errors = lift > 0.98 ? sheetErrors(sheet) : RINGS.length / 2;
  const goodRoad = bestWidth >= BEST_ROAD.width * GOOD_ROAD;
  const earned = 1 + (goodRoad ? 1 : 0) + (guess === COPY.predict.answer ? 1 : 0);

  useEffect(() => () => cancelAnimationFrame(timer.current), []);

  const setRoadByHand = (next: Road) => {
    setRoad(next);
    const width = measure(next).width;
    if (!shownMachine) setBestWidth((current) => Math.max(current, width));
  };

  const showMachine = () => {
    setShownMachine(true);
    const from = road;
    let began = -1;
    const tick = (now: number) => {
      if (began < 0) began = now;
      const t = Math.min(1, (now - began) / 900);
      const e = 1 - (1 - t) ** 3;
      setRoad({ angle: from.angle + (BEST_ROAD.angle - from.angle) * e, offset: from.offset + (BEST_ROAD.offset - from.offset) * e });
      if (t < 1) timer.current = requestAnimationFrame(tick);
    };
    timer.current = requestAnimationFrame(tick);
  };

  const go = (next: Step) => {
    if (next === "done") award("11", earned);
    setStep(next);
  };

  const replay = () => {
    setStep("road");
    setRoad(START);
    setBestWidth(0);
    setShownMachine(false);
    setLift(0);
    setSheet(0.4);
    setGuess(null);
  };

  const onTable = step === "intro" || step === "road";
  const rbf = CELLS.rbf;
  const linear = CELLS.linear;
  const readout = onTable
    ? measured.crossed.length
      ? "the road runs through a house"
      : `road width ${measured.width.toFixed(2)} · ${measured.touching.length} support vectors`
    : step === "kernel"
      ? lift > 0.98
        ? `${errors} ${COPY.kernel.errors}`
        : `lift ${Math.round(lift * 100)}%`
      : `${Math.round(rbf.accuracy * CELLS.test)} of ${CELLS.test} right`;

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
              <span className="iso-plate-corner" data-corner="fig">Fig 11</span>
              <span className="iso-plate-corner" data-corner="title">{onTable ? "Road builder" : "Kernel lift"}</span>
              <span className="iso-plate-corner" data-corner="hint">{onTable ? "Turn and slide" : "Drag to orbit"}</span>
              <span className="iso-plate-corner" data-corner="readout">{readout}</span>
            </div>
            {onTable ? (
              <TownTable road={road} measured={measured} label={`Two made-up towns of houses on a table, with a road ${measured.crossed.length ? "running through a house" : `${measured.width.toFixed(2)} wide`} between them.`} />
            ) : (
              <RingLift lift={step === "kernel" ? lift : 1} sheet={step === "kernel" ? sheet : 1.8} dark={dark} />
            )}
          </div>
          <figcaption className="iso-legend">
            <span className="iso-keys">
              {onTable ? (
                <>
                  <span className="iso-key"><i className="plan-dot town-dot-0" />Town A</span>
                  <span className="iso-key"><i className="plan-dot town-dot-1" />Town B</span>
                  <span className="iso-key"><i className="key-swatch" data-k="lit" />support vectors (touching a kerb)</span>
                </>
              ) : (
                <>
                  <span className="iso-key"><i className="plan-dot plan-1" />inner town</span>
                  <span className="iso-key"><i className="plan-dot plan-3" />outer town</span>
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
              <button className="btn primary" onClick={() => go("road")}>
                {COPY.intro.start}
              </button>
            </section>
          )}

          {step === "road" && (
            <section>
              <h2>{COPY.road.heading}</h2>
              <p>{COPY.road.body}</p>
              <label className="jack">
                <span className="jack-head">
                  <span>{COPY.road.turn}</span>
                  <output>{Math.round(toDegrees(road.angle))}°</output>
                </span>
                <input type="range" min={0} max={Math.PI * 2} step={0.002} value={road.angle} onChange={(event) => setRoadByHand({ ...road, angle: Number(event.target.value) })} />
              </label>
              <label className="jack">
                <span className="jack-head">
                  <span>{COPY.road.slide}</span>
                  <output>{road.offset.toFixed(2)}</output>
                </span>
                <input type="range" min={-14} max={14} step={0.01} value={road.offset} onChange={(event) => setRoadByHand({ ...road, offset: Number(event.target.value) })} />
              </label>
              <div className="score-rows">
                <div className="score-row" data-tone="accent">
                  <span>{COPY.road.width}</span>
                  <strong>{measured.crossed.length ? "—" : measured.width.toFixed(2)}</strong>
                </div>
                <div className="score-row" data-tone="muted">
                  <span>Your widest so far</span>
                  <strong>{bestWidth.toFixed(2)}</strong>
                </div>
              </div>
              {measured.crossed.length > 0 && <p className="muted">{COPY.road.blocked}</p>}
              {goodRoad && <p className="good-text">{COPY.road.good}</p>}
              <div className="choice">
                <button className="btn" onClick={showMachine}>
                  {COPY.road.machine}
                </button>
                <button className="btn primary" onClick={() => go("kernel")}>
                  {COPY.road.next}
                </button>
              </div>
              {shownMachine && <p className="muted small">The machine's road is {BEST_ROAD.width.toFixed(2)} wide, held in place by just three houses.</p>}
              <ShowMath>
                <p>The road is the band between w·x + b = −1 and +1. Its width is</p>
                <MathBlock tex="\text{width} = \frac{2}{\lVert w \rVert}" />
                <p>so the widest road is the one with the smallest ‖w‖ that still keeps every house on its own side.</p>
              </ShowMath>
            </section>
          )}

          {step === "kernel" && (
            <section>
              <h2>{COPY.kernel.heading}</h2>
              <p>{COPY.kernel.body}</p>
              <p>{COPY.kernel.task}</p>
              <label className="jack">
                <span className="jack-head">
                  <span>{COPY.kernel.lift}</span>
                  <output>{Math.round(lift * 100)}%</output>
                </span>
                <input type="range" min={0} max={1} step={0.01} value={lift} onChange={(event) => setLift(Number(event.target.value))} />
              </label>
              <label className="jack" data-disabled={lift < 0.98 || undefined}>
                <span className="jack-head">
                  <span>{COPY.kernel.sheet}</span>
                  <output>{sheet.toFixed(2)}</output>
                </span>
                <input type="range" min={0} max={5} step={0.01} value={sheet} disabled={lift < 0.98} onChange={(event) => setSheet(Number(event.target.value))} />
              </label>
              <div className="meter" data-good={(lift > 0.98 && errors === 0) || undefined}>
                {lift > 0.98 ? `${errors} ${COPY.kernel.errors}` : "Lift the table all the way first."}
              </div>
              {lift > 0.98 && errors === 0 && <p className="good-text">{COPY.kernel.done}</p>}
              <button className="btn primary" disabled={!(lift > 0.98 && errors === 0)} onClick={() => go("predict")}>
                {COPY.kernel.next}
              </button>
              <ShowMath>
                <p>The lift adds a feature, x² + y². An RBF kernel goes further, measuring similarity as</p>
                <MathBlock tex="K(x, x') = \exp\!\left(-\gamma \lVert x - x' \rVert^2\right)" />
                <p>which corresponds to a flat cut in a space with infinitely many such features, without ever building them.</p>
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
              <button className="btn primary" disabled={guess === null} onClick={() => go("reveal")}>
                Reveal the biopsies
              </button>
            </section>
          )}

          {step === "reveal" && (
            <section>
              <h2>{COPY.reveal.heading}</h2>
              <p>
                <strong>{guess === COPY.predict.answer ? COPY.reveal.right : COPY.reveal.wrong}</strong> {COPY.reveal.body}
              </p>
              <div className="compare">
                <div>
                  <span className="muted small">Bendy (RBF)</span>
                  <strong>{(rbf.accuracy * 100).toFixed(1)}%</strong>
                  <span className="muted small">{rbf.supportVectors} support vectors</span>
                </div>
                <div>
                  <span className="muted small">Straight (linear)</span>
                  <strong>{(linear.accuracy * 100).toFixed(1)}%</strong>
                  <span className="muted small">{linear.supportVectors} support vectors</span>
                </div>
              </div>
              <div className="confusion">
                <div data-tone="good">
                  <strong>{rbf.matrix[1][1]}</strong>
                  <span>malignant, caught</span>
                </div>
                <div data-tone="bad">
                  <strong>{rbf.matrix[1][0]}</strong>
                  <span>malignant, missed</span>
                </div>
                <div data-tone="warn">
                  <strong>{rbf.matrix[0][1]}</strong>
                  <span>benign, flagged for another look</span>
                </div>
                <div>
                  <strong>{rbf.matrix[0][0]}</strong>
                  <span>benign, cleared</span>
                </div>
              </div>
              <p>{COPY.reveal.choose}</p>
              <p className="muted small">
                Always answering "benign" would score {(CELLS.baseline * 100).toFixed(1)}%. {COPY.reveal.warning}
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
              <p className="muted small">The towns and rings are made up. The biopsies are the Breast Cancer Wisconsin (Original) data from UCI, as used in the course.</p>
              <div className="choice">
                <Link className="btn primary" to="/">
                  {COPY.done.map}
                </Link>
                <button className="btn" onClick={replay}>
                  {COPY.done.replay}
                </button>
              </div>
              <InCode code={LESSON_CODE}>
                <p className="muted small">Both kernels reach a weighted F1 of 0.964 on the course's 137 test biopsies, and catch all 47 malignant samples.</p>
              </InCode>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
