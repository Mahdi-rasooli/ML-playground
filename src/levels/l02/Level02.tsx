import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { InCode, MathBlock, ShowMath } from "../../components/MathBlock";
import { Stars } from "../../components/Stars";
import { useProgress } from "../../store/progress";
import { COPY } from "./content";
import { BEST, LIMITS, LINE, MEAN_ENGINE, MEAN_FUEL, MISFITS, MYSTERY, SOURCE, TEST, TRAIN, isSettled, mae, miss, rmse, settleStep, type Motion, type Plate } from "./model";
import { PlateScene, type ShownCar, type View } from "./PlateScene";

type Step = "intro" | "side" | "try" | "predict" | "settle" | "test" | "mystery" | "done";
const STEPS: Step[] = ["intro", "side", "try", "predict", "settle", "test", "mystery", "done"];
const STEP_NAMES: Record<Step, string> = { intro: "Question", side: "Side view", try: "You try", predict: "Predict", settle: "Machine", test: "Test", mystery: "Detective", done: "Done" };

const GOOD_FIT = 3;
const LESSON_CODE = `from sklearn import linear_model

reg = linear_model.LinearRegression()

train_x = train[["ENGINESIZE", "CYLINDERS", "FUELCONSUMPTION_COMB"]].to_numpy()
train_y = train["CO2EMISSIONS"].to_numpy()

reg.fit(train_x, train_y)

print("Coefficients: ", reg.coef_)
print("Intercept:    ", reg.intercept_)`;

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
      if (!saved.current(dt)) id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [active]);
}

function Jack({ id, label, unit, value, limits, step, disabled, onChange }: { id: string; label: string; unit: string; value: number; limits: [number, number]; step: number; disabled?: boolean; onChange: (value: number) => void }) {
  return (
    <label className="jack" data-disabled={disabled || undefined}>
      <span className="jack-head">
        <span>{label}</span>
        <output htmlFor={id}>
          {fmt(value, step < 1 ? 1 : 0)} <span className="muted small">{unit}</span>
        </output>
      </span>
      <input id={id} type="range" min={limits[0]} max={limits[1]} step={step} value={value} disabled={disabled} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}

export function Level02() {
  const dark = useProgress((state) => state.theme) === "dark";
  const award = useProgress((state) => state.award);
  const [step, setStep] = useState<Step>("intro");
  const [plate, setPlate] = useState<Plate>(LINE);
  const [locked, setLocked] = useState<Plate | null>(null);
  const [guess, setGuess] = useState<number | null>(null);
  const [releasing, setReleasing] = useState(false);
  const [settled, setSettled] = useState(false);
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [checked, setChecked] = useState(false);
  const [bossWon, setBossWon] = useState(false);
  const motion = useRef<Motion>({ plate: LINE, speed: { height: 0, engine: 0, fuel: 0 } });

  const view: View = step === "intro" || step === "side" ? "side" : "3d";
  const lockedMiss = locked ? rmse(locked, TRAIN) : null;
  const earned = 1 + (lockedMiss !== null && lockedMiss <= GOOD_FIT ? 1 : 0) + (bossWon ? 1 : 0);
  const misfitPicked = checked && flagged.size === MISFITS.size && [...flagged].every((name) => MISFITS.has(name));

  useFrame(step === "settle" && releasing && !settled, (dt) => {
    motion.current = settleStep(motion.current, TRAIN, dt);
    setPlate(motion.current.plate);
    if (isSettled(motion.current)) {
      setSettled(true);
      return true;
    }
  });

  const cars = useMemo<ShownCar[]>(() => {
    const list: ShownCar[] = TRAIN.map((car) => ({ car, kind: "train" }));
    if (step === "test") list.push(...TEST.map((car) => ({ car, kind: "test" as const })));
    if (step === "mystery") list.push(...MYSTERY.map((car) => ({ car, kind: "mystery" as const })));
    return list;
  }, [step]);

  const go = (next: Step) => {
    if (next === "settle") motion.current = { plate, speed: { height: 0, engine: 0, fuel: 0 } };
    if (next === "test" || next === "mystery") setPlate(BEST);
    if (next === "done") {
      award("02", earned);
      setPlate(BEST);
    }
    setStep(next);
  };

  const replay = () => {
    setStep("side");
    setPlate(LINE);
    setLocked(null);
    setGuess(null);
    setReleasing(false);
    setSettled(false);
    setFlagged(new Set());
    setChecked(false);
    setBossWon(false);
  };

  const pick = (name: string) => {
    if (checked) return;
    setFlagged((current) => {
      const next = new Set(current);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const check = () => {
    setChecked(true);
    if (flagged.size === MISFITS.size && [...flagged].every((name) => MISFITS.has(name))) setBossWon(true);
  };

  const fit = rmse(plate, TRAIN);
  const hint = step === "try" ? "Drag to orbit" : step === "mystery" && !checked ? "Click the misfits" : view === "side" ? "Side view" : "Drag to orbit";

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
              <span className="iso-plate-corner" data-corner="fig">Fig 02</span>
              <span className="iso-plate-corner" data-corner="title">Spring plate</span>
              <span className="iso-plate-corner" data-corner="hint">{hint}</span>
              <span className="iso-plate-corner" data-corner="readout">typical miss {fmt(fit, 1)} g/km</span>
            </div>
            <PlateScene plate={plate} cars={cars} view={view} dark={dark} revealed={checked} flagged={flagged} onPick={step === "mystery" ? pick : undefined} />
          </div>
          <figcaption className="iso-legend">
            <span className="iso-keys">
              <span className="iso-key"><i className="key-swatch" data-k="accent" />the plate: your model</span>
              <span className="iso-key"><i className="key-swatch" data-k="hi" />a petrol car</span>
              <span className="iso-key"><i className="key-swatch" data-k="red" />a spring stretched over 30 g/km</span>
              {step === "test" && <span className="iso-key"><i className="key-swatch" data-k="blue" />test cars</span>}
              {step === "mystery" && !checked && <span className="iso-key"><i className="key-swatch" data-k="accent" />mystery cars</span>}
              {step === "mystery" && checked && (
                <>
                  <span className="iso-key"><i className="key-swatch" data-k="green" />ethanol (E85)</span>
                  <span className="iso-key"><i className="key-swatch" data-k="purple" />diesel</span>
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
              <button className="btn primary" onClick={() => go("side")}>
                {COPY.intro.start}
              </button>
            </section>
          )}

          {step === "side" && (
            <section>
              <h2>{COPY.side.heading}</h2>
              <p>{COPY.side.body}</p>
              <div className="meter">Typical miss: {fmt(rmse(LINE, TRAIN), 1)} g/km</div>
              <button className="btn primary" onClick={() => go("try")}>
                {COPY.side.turn}
              </button>
            </section>
          )}

          {step === "try" && (
            <section>
              <h2>{COPY.try.heading}</h2>
              <p>{COPY.try.body}</p>
              <p className="muted small">{COPY.try.orbit}</p>
              <Jack id="j-height" label={COPY.try.sliders.height} unit={COPY.try.units.height} value={plate.height} limits={LIMITS.height} step={0.5} onChange={(height) => setPlate({ ...plate, height })} />
              <Jack id="j-engine" label={COPY.try.sliders.engine} unit={COPY.try.units.engine} value={plate.engine} limits={LIMITS.engine} step={0.5} onChange={(engine) => setPlate({ ...plate, engine })} />
              <Jack id="j-fuel" label={COPY.try.sliders.fuel} unit={COPY.try.units.fuel} value={plate.fuel} limits={LIMITS.fuel} step={0.1} onChange={(fuel) => setPlate({ ...plate, fuel })} />
              <div className="meter" data-good={fit <= GOOD_FIT || undefined}>
                {fit <= GOOD_FIT ? `Springs almost slack: typical miss ${fmt(fit, 1)} g/km` : `Typical miss: ${fmt(fit, 1)} g/km (get it under ${GOOD_FIT})`}
              </div>
              <p className="muted small">{COPY.try.hint}</p>
              <button
                className="btn primary"
                onClick={() => {
                  setLocked(plate);
                  go("predict");
                }}
              >
                {COPY.try.lock}
              </button>
              <ShowMath>
                <p>The plate is a model with one tilt per feature:</p>
                <MathBlock tex="\hat{y} = b + w_1 x_1 + w_2 x_2" />
                <p>Here it is written around the average car, so the height slider is the prediction for a car with an average engine ({fmt(MEAN_ENGINE, 1)} L) and average fuel use ({fmt(MEAN_FUEL, 1)} L/100 km). The springs still store the squared misses, the same cost as level 01.</p>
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
              <button className="btn primary" disabled={guess === null} onClick={() => go("settle")}>
                Continue
              </button>
            </section>
          )}

          {step === "settle" && locked && lockedMiss !== null && (
            <section>
              <h2>{COPY.settle.heading}</h2>
              {!releasing && (
                <button className="btn primary" onClick={() => setReleasing(true)}>
                  {COPY.settle.release}
                </button>
              )}
              {releasing && !settled && <p className="muted">{COPY.settle.pulling}</p>}
              {settled && (
                <>
                  <p>
                    <strong>{guess === COPY.predict.answer ? COPY.settle.right : COPY.settle.wrong}</strong> The tilt with engine size settled at{" "}
                    <strong>{fmt(BEST.engine, 1)}</strong>, and the tilt with fuel use at <strong>{fmt(BEST.fuel, 2)}</strong>.
                  </p>
                  <p>{COPY.settle.explain}</p>
                  <div className="compare">
                    <div>
                      <span className="muted small">Your plate</span>
                      <strong>{fmt(lockedMiss, 1)} g/km</strong>
                      <span className="muted small">typical miss</span>
                    </div>
                    <div>
                      <span className="muted small">Springs' plate</span>
                      <strong>{fmt(rmse(BEST, TRAIN), 1)} g/km</strong>
                      <span className="muted small">typical miss</span>
                    </div>
                  </div>
                  <p className="muted">{lockedMiss <= GOOD_FIT ? "You got the springs almost slack by hand. That's a second star." : `Get the typical miss under ${GOOD_FIT} g/km by hand on a replay for a second star.`}</p>
                  <button className="btn primary" onClick={() => go("test")}>
                    {COPY.settle.next}
                  </button>
                </>
              )}
              <ShowMath>
                <p>Each tilt is how much CO₂ changes when that one feature changes and the other is held still. With engine size alone the tilt had to carry the effect of fuel use too, because the two move together (correlation 0.91 in these cars). Given both, the springs split the credit, and engine size gets almost none.</p>
              </ShowMath>
            </section>
          )}

          {step === "test" && (
            <section>
              <h2>{COPY.test.heading}</h2>
              <p>{COPY.test.body}</p>
              <div className="compare">
                <div>
                  <span className="muted small">{COPY.test.plate}</span>
                  <strong>{fmt(mae(BEST, TEST), 1)} g/km</strong>
                  <span className="muted small">{COPY.test.miss}</span>
                </div>
                <div>
                  <span className="muted small">{COPY.test.line}</span>
                  <strong>{fmt(mae(LINE, TEST), 1)} g/km</strong>
                  <span className="muted small">{COPY.test.miss}</span>
                </div>
              </div>
              <button className="btn primary" onClick={() => go("mystery")}>
                {COPY.test.next}
              </button>
            </section>
          )}

          {step === "mystery" && (
            <section>
              <h2>{COPY.mystery.heading}</h2>
              <p>{COPY.mystery.body}</p>
              <ul className="pick-list">
                {MYSTERY.map((car) => (
                  <li key={car.name}>
                    <label className="toggle">
                      <input type="checkbox" checked={flagged.has(car.name)} disabled={checked} onChange={() => pick(car.name)} />
                      <span>
                        {car.name}
                        <span className="muted small">
                          {" "}
                          · {car.engine} L · {car.fuel} L/100 km · {car.co2} g/km
                          {checked && ` · ${car.fuelType} · ${Math.abs(miss(BEST, car)) < 2 ? "on the plate" : `${fmt(Math.abs(miss(BEST, car)))} g/km ${miss(BEST, car) > 0 ? "below" : "above"} the plate`}`}
                        </span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
              {!checked && (
                <button className="btn primary" onClick={check} disabled={flagged.size === 0}>
                  {COPY.mystery.check}
                </button>
              )}
              {checked && (
                <>
                  <p className={misfitPicked ? "good-text" : undefined}>{misfitPicked ? COPY.mystery.right : COPY.mystery.wrong}</p>
                  <div className="choice">
                    {!misfitPicked && (
                      <button
                        className="btn"
                        onClick={() => {
                          setChecked(false);
                          setFlagged(new Set());
                        }}
                      >
                        {COPY.mystery.retry}
                      </button>
                    )}
                    <button className="btn primary" onClick={() => go("done")}>
                      {COPY.mystery.finish}
                    </button>
                  </div>
                </>
              )}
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
                <p className="muted small">
                  The course lesson keeps every fuel type and uses three features. On its 208 test cars that reaches R² 0.84 and an average miss of 18.47 g/km, against 0.76 and 24.43 for engine size alone. The cars it still misses are mostly the other fuels you found in the detective round.
                </p>
                <p className="muted small">
                  A warning worth keeping: the government calculates these CO₂ ratings from the measured fuel use, which is why the plate fits petrol cars almost perfectly. In a real project, a feature this perfect deserves suspicion. Check it isn't the answer in disguise, or something you won't have when you need to predict.
                </p>
              </InCode>
              <ShowMath>
                <p>The least-squares plate solves the normal equations, the same idea as level 01 with one more unknown:</p>
                <MathBlock tex="\mathbf{w} = (X^{\top}X)^{-1}X^{\top}\mathbf{y}" />
              </ShowMath>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
