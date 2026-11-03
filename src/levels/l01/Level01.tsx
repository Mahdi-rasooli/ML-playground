import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { InCode, MathBlock, ShowMath } from "../../components/MathBlock";
import { Stars } from "../../components/Stars";
import { useProgress } from "../../store/progress";
import { COPY } from "./content";
import { CostBowl } from "./CostBowl";
import { BEST, FULL_FIT, ROWS, SOURCE, START_ROD, TEST, TRAIN, fit, isSettled, mae, mse, settleStep, toLine, toRod, type Car, type Line, type Rod, type Springs } from "./model";
import { SpringBoard } from "./SpringBoard";

type Step = "intro" | "try" | "predict" | "settle" | "test" | "break" | "done";
const STEPS: Step[] = ["intro", "try", "predict", "settle", "test", "break", "done"];
const STEP_NAMES: Record<Step, string> = { intro: "Question", try: "You try", predict: "Predict", settle: "Machine", test: "Test", break: "Break it", done: "Done" };

const GREEN_ZONE = 1.05;
const LESSON_CODE = `from sklearn import linear_model

train_x = train[["ENGINESIZE"]].to_numpy()
train_y = train["CO2EMISSIONS"].to_numpy()

reg = linear_model.LinearRegression()
reg.fit(train_x, train_y)

print("Coefficients: ", reg.coef_)
print("Intercept:    ", reg.intercept_)`;
const BOSS_SHIFT = 15;

const fractionOf = (ratio: number) => {
  const c = 1 / 3 / (GREEN_ZONE - 1);
  const over = Math.max(0, ratio - 1);
  return (c * over) / (1 + c * over);
};

const fmt = (value: number, digits = 0) => value.toLocaleString("en", { maximumFractionDigits: digits, minimumFractionDigits: digits });

function useFrame(active: boolean, tick: (dt: number) => boolean | void) {
  const saved = useRef(tick);
  useLayoutEffect(() => {
    saved.current = tick;
  });
  useEffect(() => {
    if (!active) return;
    let last = performance.now();
    let id = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const stop = saved.current(dt);
      if (!stop) id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [active]);
}

export function Level01() {
  const dark = useProgress((state) => state.theme) === "dark";
  const award = useProgress((state) => state.award);
  const [step, setStep] = useState<Step>("intro");
  const [rod, setRod] = useState<Rod>(START_ROD);
  const [locked, setLocked] = useState<Rod | null>(null);
  const [guess, setGuess] = useState<"steeper" | "flatter" | null>(null);
  const [releasing, setReleasing] = useState(false);
  const [settled, setSettled] = useState(false);
  const [trail, setTrail] = useState<Line[]>([]);
  const [cars, setCars] = useState<Car[]>(TRAIN);
  const [heldPeg, setHeldPeg] = useState<number | null>(null);
  const [squares, setSquares] = useState(false);
  const [bossWon, setBossWon] = useState(false);
  const springs = useRef<Springs>({ rod: START_ROD, speed: { left: 0, right: 0 } });
  const held = useRef({ left: false, right: false });
  const frames = useRef(0);

  const line = toLine(rod);
  const best = useMemo(() => fit(cars), [cars]);
  const energy = mse(line, cars);
  const ratio = energy / mse(best, cars);
  const lockedLine = locked ? toLine(locked) : null;
  const lockedRatio = lockedLine ? mse(lockedLine, TRAIN) / mse(BEST, TRAIN) : null;
  const earned = 1 + (lockedRatio !== null && lockedRatio <= GREEN_ZONE ? 1 : 0) + (bossWon ? 1 : 0);

  useFrame(step === "settle" && releasing && !settled, (dt) => {
    springs.current = settleStep(springs.current, TRAIN, dt);
    setRod(springs.current.rod);
    frames.current += 1;
    if (frames.current % 3 === 0) setTrail((list) => [...list, toLine(springs.current.rod)]);
    if (isSettled(springs.current, TRAIN)) {
      setSettled(true);
      return true;
    }
  });

  useFrame(step === "break", (dt) => {
    springs.current = settleStep(springs.current, cars, dt, held.current);
    setRod(springs.current.rod);
  });

  const go = (next: Step) => {
    if (next === "settle") {
      springs.current = { rod, speed: { left: 0, right: 0 } };
      setTrail([toLine(rod)]);
      frames.current = 0;
    }
    if (next === "break") {
      springs.current = { rod: toRod(BEST), speed: { left: 0, right: 0 } };
      setRod(toRod(BEST));
    }
    if (next === "done") {
      award("01", earned);
      setCars(TRAIN);
      setHeldPeg(null);
      setRod(toRod(BEST));
    }
    setStep(next);
  };

  const replay = () => {
    setStep("try");
    setRod(START_ROD);
    setLocked(null);
    setGuess(null);
    setReleasing(false);
    setSettled(false);
    setTrail([]);
    setCars(TRAIN);
    setHeldPeg(null);
    setBossWon(false);
  };

  const onRod = (next: Rod, h: { left: boolean; right: boolean }) => {
    held.current = h;
    if (step === "try") setRod(next);
  };

  const onPeg = (index: number, co2: number) => {
    setHeldPeg(index);
    const next = cars.map((car, at) => (at === index ? { ...car, co2 } : car));
    setCars(next);
    if (Math.abs(fit(next).w - BEST.w) >= BOSS_SHIFT) setBossWon(true);
  };

  const resetPeg = () => {
    setCars(TRAIN);
    setHeldPeg(null);
  };

  const grab = step === "try" ? "rod" : step === "break" ? "peg" : "none";
  const showBowl = step === "try" || step === "predict" || step === "settle";
  const readout = `CO₂ = ${fmt(line.w, 1)} × L + ${fmt(line.b)}  ·  ${COPY.readoutEnergy} ${fmt(energy)}`;
  const hint = step === "try" ? "Drag the rod" : step === "break" ? "Drag one peg" : step === "settle" && !releasing ? "Sliders locked" : "";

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
              <span className="iso-plate-corner" data-corner="fig">Fig 01</span>
              <span className="iso-plate-corner" data-corner="title">Spring board</span>
              <span className="iso-plate-corner" data-corner="hint">{hint}</span>
              <span className="iso-plate-corner" data-corner="readout">{readout}</span>
            </div>
            <SpringBoard
              cars={cars}
              rod={rod}
              grab={grab}
              energy={fractionOf(ratio)}
              squares={squares}
              chalk={step === "test" ? lockedLine : null}
              tests={step === "test" ? TEST : []}
              ghosts={step === "break" && heldPeg !== null ? [TRAIN[heldPeg]] : []}
              heldPeg={heldPeg}
              onRod={onRod}
              onRelease={() => (held.current = { left: false, right: false })}
              onPeg={onPeg}
              label="A pegboard of 18 cars, engine size across and CO2 up, with a rod hung from every peg by a vertical spring, and an energy gauge on the base."
            />
          </div>
          <figcaption className="iso-legend">
            <span className="iso-keys">
              <span className="iso-key"><i className="key-swatch" data-k="lit" />the rod: your model</span>
              <span className="iso-key"><i className="key-swatch" data-k="hi" />a peg: one real car</span>
              <span className="iso-key"><i className="key-swatch" data-k="red" />a spring stretched over 45 g/km</span>
              {step === "test" && <span className="iso-key"><i className="key-swatch" data-k="blue" />test cars and your chalk line</span>}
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
              <button className="btn primary" onClick={() => go("try")}>
                {COPY.intro.start}
              </button>
              <ShowMath>
                <p>The rod is the model</p>
                <MathBlock tex="\hat{y} = w\,x + b" />
                <p>where x is engine size, ŷ the predicted CO₂, w the slope and b the intercept.</p>
              </ShowMath>
            </section>
          )}

          {step === "try" && (
            <section>
              <h2>{COPY.try.heading}</h2>
              <p>{COPY.try.body}</p>
              <p className="muted small">{COPY.try.keys}</p>
              <label className="toggle">
                <input type="checkbox" checked={squares} onChange={(event) => setSquares(event.target.checked)} />
                <span>{COPY.try.squares}</span>
              </label>
              {squares && <p className="muted small">{COPY.try.squaresNote}</p>}
              <div className="meter" data-good={ratio <= GREEN_ZONE || undefined}>
                <span>{ratio <= GREEN_ZONE ? "In the green zone" : `${fmt(ratio, 2)}× the lowest possible energy`}</span>
              </div>
              <button
                className="btn primary"
                onClick={() => {
                  setLocked(rod);
                  go("predict");
                }}
              >
                {COPY.try.lock}
              </button>
              <ShowMath>
                <p>A spring stretched by r stores energy ½kr². Every spring has the same k, so the total energy is a constant times the sum of squared misses:</p>
                <MathBlock tex="J(w,b) = \frac{1}{m}\sum_{i=1}^{m}\left(w\,x^{(i)} + b - y^{(i)}\right)^2" />
                <p>That is the lesson's cost function. The rod with the least energy is the least-squares line.</p>
                <p>The 3D landscape plots J for every rod. Its two floor axes are the rod's tilt w and its height above the average engine size (the same line as w and b, measured from the middle of the data so the bowl comes out round).</p>
              </ShowMath>
            </section>
          )}

          {step === "predict" && (
            <section>
              <h2>{COPY.predict.heading}</h2>
              <p>{COPY.predict.body}</p>
              <div className="choice">
                <button className="btn" data-picked={guess === "steeper" || undefined} onClick={() => setGuess("steeper")}>
                  {COPY.predict.steeper}
                </button>
                <button className="btn" data-picked={guess === "flatter" || undefined} onClick={() => setGuess("flatter")}>
                  {COPY.predict.flatter}
                </button>
              </div>
              <button className="btn primary" disabled={!guess} onClick={() => go("settle")}>
                Continue
              </button>
            </section>
          )}

          {step === "settle" && lockedLine && lockedRatio !== null && (
            <section>
              <h2>{COPY.settle.heading}</h2>
              <p>{COPY.settle.watching}</p>
              {!releasing && (
                <button className="btn primary" onClick={() => setReleasing(true)}>
                  {COPY.settle.release}
                </button>
              )}
              {releasing && !settled && <p className="muted">The springs are pulling…</p>}
              {settled && (
                <>
                  <p>
                    <strong>{(BEST.w > lockedLine.w) === (guess === "steeper") ? COPY.settle.right : COPY.settle.wrong}</strong> The rod settled at{" "}
                    <strong>{fmt(BEST.w, 1)} g/km per litre</strong>; yours was {fmt(lockedLine.w, 1)}.
                  </p>
                  <div className="compare">
                    <div>
                      <span className="muted small">Your energy</span>
                      <strong>{fmt(mse(lockedLine, TRAIN))}</strong>
                    </div>
                    <div>
                      <span className="muted small">Springs' energy</span>
                      <strong>{fmt(mse(BEST, TRAIN))}</strong>
                    </div>
                  </div>
                  <p className="muted">
                    {lockedRatio <= GREEN_ZONE
                      ? `Within ${fmt((lockedRatio - 1) * 100, 1)}% of the springs. That's a second star.`
                      : `Yours stored ${fmt(lockedRatio, 2)}× as much energy. Get within 5% on a replay for a second star.`}
                  </p>
                  <button className="btn primary" onClick={() => go("test")}>
                    {COPY.settle.next}
                  </button>
                </>
              )}
              <ShowMath>
                <p>The springs pull each end of the rod with a force equal to minus the slope of the energy landscape. With friction they roll downhill and stop at the only low point:</p>
                <MathBlock tex="\frac{\partial J}{\partial w} = 0,\quad \frac{\partial J}{\partial b} = 0" />
                <p>J is a quadratic bowl with one minimum and no traps, so scikit-learn solves these two equations directly instead of rolling there.</p>
              </ShowMath>
            </section>
          )}

          {step === "test" && lockedLine && (
            <section>
              <h2>{COPY.test.heading}</h2>
              <p>{COPY.test.body}</p>
              <div className="compare">
                <div>
                  <span className="muted small">{COPY.test.yours}</span>
                  <strong>{fmt(mae(lockedLine, TEST), 1)} g/km</strong>
                  <span className="muted small">{COPY.test.miss}</span>
                </div>
                <div>
                  <span className="muted small">{COPY.test.machine}</span>
                  <strong>{fmt(mae(BEST, TEST), 1)} g/km</strong>
                  <span className="muted small">{COPY.test.miss}</span>
                </div>
              </div>
              <p className="muted">
                {Math.abs(mae(lockedLine, TEST) - mae(BEST, TEST)) < 0.5
                  ? "Almost exactly the same on cars neither of you saw. Your hand found nearly the springs' answer, and both lines carried over to new cars."
                  : mae(lockedLine, TEST) < mae(BEST, TEST)
                  ? "Your line did better on these six. Lowest energy on the training cars doesn't guarantee the best result on new ones; with only six test cars, luck plays a part."
                  : "The springs' rod predicts the unseen cars better, and it was never shown them. The lowest training energy carried over to new cars."}
              </p>
              <ul className="test-list">
                {TEST.map((car) => (
                  <li key={car.name}>
                    <span>{car.name}</span>
                    <span className="muted">
                      {car.engine} L · {car.co2} g/km · rod says {fmt(BEST.w * car.engine + BEST.b)}
                    </span>
                  </li>
                ))}
              </ul>
              <button className="btn primary" onClick={() => go("break")}>
                {COPY.test.next}
              </button>
            </section>
          )}

          {step === "break" && (
            <section>
              <h2>{COPY.break.heading}</h2>
              <p>{COPY.break.body}</p>
              <div className="meter" data-good={bossWon || undefined}>
                <span>
                  Slope now {fmt(best.w, 1)} (was {fmt(BEST.w, 1)}): {bossWon ? "broken!" : `shift ${fmt(Math.abs(best.w - BEST.w), 1)} of ${BOSS_SHIFT}`}
                </span>
              </div>
              {bossWon && <p>{COPY.break.won}</p>}
              <div className="choice">
                <button className="btn" onClick={resetPeg} disabled={heldPeg === null}>
                  {COPY.break.reset}
                </button>
                <button className="btn primary" onClick={() => go("done")}>
                  {COPY.break.finish}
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
              <p className="muted small">
                With all {fmt(ROWS)} cars in the dataset, the same method finds CO₂ = {FULL_FIT.w} × L + {FULL_FIT.b}. Your 18 cars gave {fmt(BEST.w, 1)} × L + {fmt(BEST.b, 1)}, very close. Data: {SOURCE}.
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
                  On the lesson's 859 training cars this prints a slope of 39.29 and an intercept of 124.94. On the 208 test cars:
                  MAE 24.43 g/km, R² 0.76.
                </p>
              </InCode>
              <ShowMath>
                <p>The closed-form answer the springs found:</p>
                <MathBlock tex="w = \frac{\sum (x_i-\bar{x})(y_i-\bar{y})}{\sum (x_i-\bar{x})^2},\qquad b = \bar{y} - w\,\bar{x}" />
              </ShowMath>
            </section>
          )}

          {showBowl && (
            <div className="bowl-wrap">
              <div className="bowl-head">
                <span className="eyebrow">3D · the energy landscape</span>
                <span className="muted small">drag to orbit</span>
              </div>
              <CostBowl line={line} cars={TRAIN} trail={trail} showBest={settled} dark={dark} />
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
