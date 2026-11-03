import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { InCode, MathBlock, ShowMath } from "../../components/MathBlock";
import { Stars } from "../../components/Stars";
import { CurveBoard } from "../../machines/CurveBoard";
import { makePegboard } from "../../machines/pegboard";
import { useProgress } from "../../store/progress";
import { COPY } from "./content";
import { BEST_MISS, CARTRIDGES, CUTOFF, EARLY, LAST, LATE, SOURCE, YEARS, bestOf, cartridge, forecastOf, rmse, search, type CartridgeId, type Params } from "./model";

type Step = "intro" | "shapes" | "predict" | "forecast" | "done";
const STEPS: Step[] = ["intro", "shapes", "predict", "forecast", "done"];
const STEP_NAMES: Record<Step, string> = { intro: "Question", shapes: "Cartridges", predict: "Predict", forecast: "Time machine", done: "Done" };

const BOARD = makePegboard({
  x: { min: 1957, max: 2017, majors: [1960, 1970, 1980, 1990, 2000, 2010], minor: 1, label: "YEAR" },
  y: { min: -0.8, max: 12.5, majors: [0, 2, 4, 6, 8, 10, 12], minor: 0.5, label: "GDP $ TRILLION" },
  plate: "FIG 04 · CURVE FITTING",
  gauge: "MISS",
  hot: 1.5,
  peg: 0.55,
});

const LESSON_CODE = `from scipy.optimize import curve_fit

def sigmoid(x, beta_1, beta_2):
    return 1 / (1 + np.exp(-beta_1 * (x - beta_2)))

xdata = x_data / max(x_data)
ydata = y_data / max(y_data)

popt, pcov = curve_fit(sigmoid, xdata, ydata)
print(popt)`;

const fmt = (value: number, digits = 0) => value.toLocaleString("en", { maximumFractionDigits: digits, minimumFractionDigits: digits });
const knobText = (value: number, digits: number, unit: string) => (unit.startsWith("%") ? `${fmt(value * 100, digits)} ${unit}` : unit ? `${fmt(value, digits)} ${unit}` : value.toFixed(digits));
const clampTo = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const LINE_MISS = rmse(cartridge("line"), bestOf("line"));

export function Level04() {
  const award = useProgress((state) => state.award);
  const [step, setStep] = useState<Step>("intro");
  const [id, setId] = useState<CartridgeId>("line");
  const [knobs, setKnobs] = useState<Record<CartridgeId, Params>>(() => Object.fromEntries(CARTRIDGES.map((c) => [c.id, c.start])) as Record<CartridgeId, Params>);
  const [scores, setScores] = useState<Partial<Record<CartridgeId, number>>>({});
  const [status, setStatus] = useState<"idle" | "searching" | "found" | "lost" | "direct">("idle");
  const [guess, setGuess] = useState<number | null>(null);
  const [shown, setShown] = useState<CartridgeId>("exponential");
  const timer = useRef(0);

  const c = cartridge(id);
  const params = knobs[id];
  const miss = rmse(c, params);
  const bestScore = Math.min(...Object.values(scores).map((value) => value ?? Infinity));
  const foundBest = bestScore <= BEST_MISS * 1.02;
  const earned = 1 + (foundBest ? 1 : 0) + (guess === COPY.predict.answer ? 1 : 0);

  const forecasts = useMemo(() => Object.fromEntries(CARTRIDGES.map((one) => [one.id, forecastOf(one.id)])) as Record<CartridgeId, Params>, []);

  useEffect(() => () => cancelAnimationFrame(timer.current), []);

  const record = (which: CartridgeId, value: number) => setScores((current) => ({ ...current, [which]: Math.min(current[which] ?? Infinity, value) }));

  const setKnob = (index: 0 | 1, value: number) => {
    const next: Params = [...params];
    next[index] = value;
    setKnobs((current) => ({ ...current, [id]: next }));
    setStatus("idle");
    record(id, rmse(c, next));
  };

  const runSearch = () => {
    cancelAnimationFrame(timer.current);
    const result = search(c, params);
    const path = result.path;
    const final = path[path.length - 1];
    const shownFinal: Params = [clampTo(final[0], c.knobs[0].min, c.knobs[0].max), clampTo(final[1], c.knobs[1].min, c.knobs[1].max)];
    setStatus("searching");
    let began = -1;
    const duration = Math.min(2600, 500 + path.length * 60);
    const tick = (now: number) => {
      if (began < 0) began = now;
      const t = Math.min(1, (now - began) / duration);
      const at = Math.min(path.length - 1, Math.floor(t * (path.length - 1)));
      const point = path[at];
      setKnobs((current) => ({ ...current, [id]: [clampTo(point[0], c.knobs[0].min, c.knobs[0].max), clampTo(point[1], c.knobs[1].min, c.knobs[1].max)] }));
      if (t < 1) {
        timer.current = requestAnimationFrame(tick);
        return;
      }
      setKnobs((current) => ({ ...current, [id]: shownFinal }));
      record(id, rmse(c, shownFinal));
      setStatus(c.linear ? "direct" : result.ok ? "found" : "lost");
    };
    timer.current = requestAnimationFrame(tick);
  };

  const pick = (next: CartridgeId) => {
    cancelAnimationFrame(timer.current);
    setId(next);
    setStatus("idle");
  };

  const go = (next: Step) => {
    if (next === "done") award("04", earned);
    setStep(next);
  };

  const replay = () => {
    setStep("shapes");
    setId("line");
    setKnobs(Object.fromEntries(CARTRIDGES.map((one) => [one.id, one.start])) as Record<CartridgeId, Params>);
    setScores({});
    setStatus("idle");
    setGuess(null);
    setShown("exponential");
  };

  const inTime = step === "predict" || step === "forecast";
  const viewId = inTime ? shown : id;
  const viewParams = step === "forecast" || step === "predict" ? forecasts[shown] : params;
  const shape = (year: number) => cartridge(viewId).f(viewParams, year);
  const points = inTime ? EARLY : YEARS;
  const viewMiss = inTime ? rmse(cartridge(shown), forecasts[shown], EARLY) : miss;
  const readout = step === "forecast" ? `${cartridge(shown).name} · 2014 predicted $${fmt(cartridge(shown).f(forecasts[shown], 2014), 1)}T, real $${fmt(LAST.y, 1)}T` : `${cartridge(viewId).name} · typical miss $${fmt(viewMiss, 2)} trillion`;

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
              <span className="iso-plate-corner" data-corner="fig">Fig 04</span>
              <span className="iso-plate-corner" data-corner="title">Curve tracer</span>
              <span className="iso-plate-corner" data-corner="hint">{step === "shapes" ? "Turn the knobs" : inTime ? `Fitted to ${EARLY[0].x}–${CUTOFF}` : ""}</span>
              <span className="iso-plate-corner" data-corner="readout">{readout}</span>
            </div>
            <CurveBoard
              id="gdp"
              board={BOARD}
              shape={shape}
              points={points}
              tests={step === "forecast" ? LATE : []}
              ghosts={step === "predict" ? LATE : []}
              until={step === "predict" ? CUTOFF + 0.5 : undefined}
              energy={Math.min(1, viewMiss / (LINE_MISS * 1.1))}
              label={`China's GDP from 1960 to 2014 as pegs on a board, with a ${cartridge(viewId).name.toLowerCase()} curve held to them by springs.`}
            />
          </div>
          <figcaption className="iso-legend">
            <span className="iso-keys">
              <span className="iso-key"><i className="key-swatch" data-k="lit" />the curve: your model</span>
              <span className="iso-key"><i className="key-swatch" data-k="hi" />a year of GDP</span>
              <span className="iso-key"><i className="key-swatch" data-k="red" />a miss over $1.5 trillion</span>
              {step === "predict" && <span className="iso-key"><i className="key-swatch" data-k="dim" />covered years</span>}
              {step === "forecast" && <span className="iso-key"><i className="key-swatch" data-k="blue" />2005–2014, uncovered</span>}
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
              <button className="btn primary" onClick={() => go("shapes")}>
                {COPY.intro.start}
              </button>
            </section>
          )}

          {step === "shapes" && (
            <section>
              <h2>{COPY.shapes.heading}</h2>
              <p>{COPY.shapes.body}</p>
              <div className="cartridges" role="radiogroup" aria-label="Shape cartridge">
                {CARTRIDGES.map((one) => (
                  <button key={one.id} role="radio" aria-checked={one.id === id} className="cartridge" onClick={() => pick(one.id)}>
                    <span className="cartridge-name">{one.name}</span>
                    <span className="cartridge-blurb">{one.blurb}</span>
                  </button>
                ))}
              </div>
              {c.knobs.map((knob, index) => (
                <label key={knob.label} className="jack">
                  <span className="jack-head">
                    <span>{knob.label}</span>
                    <output>{knobText(params[index], knob.digits, knob.unit)}</output>
                  </span>
                  <input type="range" min={knob.min} max={knob.max} step={knob.step} value={params[index]} disabled={status === "searching"} onChange={(event) => setKnob(index as 0 | 1, Number(event.target.value))} />
                </label>
              ))}
              <div className="meter">
                Typical miss: ${fmt(miss, 2)} trillion
              </div>
              <div className="choice">
                <button className="btn primary" onClick={runSearch} disabled={status === "searching"}>
                  {status === "searching" ? COPY.shapes.searching : COPY.shapes.search}
                </button>
                {id === "scurve" && (
                  <button
                    className="btn"
                    disabled={status === "searching"}
                    onClick={() => {
                      setKnobs((current) => ({ ...current, scurve: [0.8, 1965] }));
                      setStatus("idle");
                    }}
                  >
                    {COPY.shapes.badStart}
                  </button>
                )}
              </div>
              {status === "found" && <p className="muted">{COPY.shapes.found}</p>}
              {status === "direct" && <p className="muted">{COPY.shapes.direct}</p>}
              {status === "lost" && <p>{COPY.shapes.lost}</p>}
              <div className="scoreboard">
                <span className="eyebrow">{COPY.shapes.scoreboard}</span>
                <ul>
                  {CARTRIDGES.map((one) => (
                    <li key={one.id} data-best={scores[one.id] !== undefined && scores[one.id]! <= BEST_MISS * 1.02 || undefined}>
                      <span>{one.name}</span>
                      <span>{scores[one.id] === undefined ? "not tried" : `$${fmt(scores[one.id]!, 2)} trillion`}</span>
                    </li>
                  ))}
                </ul>
              </div>
              {foundBest && <p className="good-text">You found the best-fitting shape for these years. That's a star.</p>}
              <button className="btn primary" onClick={() => go("predict")} disabled={Object.keys(scores).length < 2}>
                {COPY.shapes.next}
              </button>
              <ShowMath>
                <p>The current cartridge:</p>
                <MathBlock tex={c.tex} />
                <p>
                  {c.linear
                    ? "The line's knobs enter as a weighted sum, so least squares has a formula, as in levels 01 to 03."
                    : "Here a knob sits inside the exponential, so there is no formula for the best setting. The search, like scipy's curve_fit, repeatedly measures which way the miss slopes and steps downhill (Levenberg–Marquardt)."}
                </p>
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
              <button className="btn primary" disabled={guess === null} onClick={() => go("forecast")}>
                {COPY.predict.reveal}
              </button>
            </section>
          )}

          {step === "forecast" && (
            <section>
              <h2>{COPY.forecast.heading}</h2>
              <p>
                <strong>{guess === COPY.predict.answer ? COPY.forecast.right : COPY.forecast.wrong}</strong> {COPY.forecast.body}
              </p>
              <div className="cartridges" role="radiogroup" aria-label="Show forecast from">
                {CARTRIDGES.map((one) => (
                  <button key={one.id} role="radio" aria-checked={one.id === shown} className="cartridge" onClick={() => setShown(one.id)}>
                    <span className="cartridge-name">{one.name}</span>
                    <span className="cartridge-blurb">
                      Predicted 2014: ${fmt(one.f(forecasts[one.id], 2014), 1)} trillion
                    </span>
                  </button>
                ))}
              </div>
              <p className="muted small">Real 2014 GDP: ${fmt(LAST.y, 1)} trillion.</p>
              <button className="btn primary" onClick={() => go("done")}>
                {COPY.forecast.finish}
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
                  The course fits the S-curve to GDP divided by its 2014 value, and finds β₁ = 690.45 and β₂ = 0.9972 on years divided by 2014. That is this level's S-curve: a steepness of {fmt(bestOf("scurve")[0], 3)} per year, turning in {fmt(bestOf("scurve")[1], 1)}. Because its ceiling is fixed at 2014's value, it misses more than the exponential here; a third knob for the ceiling would lift that limit.
                </p>
              </InCode>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
