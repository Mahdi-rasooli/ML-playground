import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { InCode, MathBlock, ShowMath } from "../../components/MathBlock";
import { Stars } from "../../components/Stars";
import { useProgress } from "../../store/progress";
import { SOURCE } from "../l01/model";
import { COPY } from "./content";
import { ErrorChart } from "./ErrorChart";
import { BEST_TEST, CURVES, DEGREES, GOOD_BET, MAX_DEGREE, SCORES, TEST, TRAIN, blend } from "./model";
import { StripBoard } from "./StripBoard";

type Step = "intro" | "bend" | "predict" | "bet" | "test" | "done";
const STEPS: Step[] = ["intro", "bend", "predict", "bet", "test", "done"];
const STEP_NAMES: Record<Step, string> = { intro: "Question", bend: "You bend", predict: "Predict", bet: "Bet", test: "Test", done: "Done" };

const LESSON_CODE = `from sklearn.preprocessing import PolynomialFeatures
from sklearn import linear_model

poly = PolynomialFeatures(degree=2)
train_x_poly = poly.fit_transform(train_x)
test_x_poly = poly.transform(test_x)

reg = linear_model.LinearRegression()
reg.fit(train_x_poly, train_y)`;

const fmt = (value: number, digits = 0) => value.toLocaleString("en", { maximumFractionDigits: digits, minimumFractionDigits: digits });

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function useMorph(degree: number) {
  const [shape, setShape] = useState(() => blend(CURVES[degree - 1], CURVES[degree - 1], 1));
  const from = useRef(degree);
  useEffect(() => {
    const start = CURVES[from.current - 1];
    const end = CURVES[degree - 1];
    from.current = degree;
    if (reduced()) {
      setShape(() => blend(start, end, 1));
      return;
    }
    const began = performance.now();
    let id = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - began) / 650);
      const eased = 1 - (1 - t) ** 3;
      setShape(() => blend(start, end, eased));
      if (t < 1) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [degree]);
  return shape;
}

export function Level03() {
  const award = useProgress((state) => state.award);
  const [step, setStep] = useState<Step>("intro");
  const [degree, setDegree] = useState(1);
  const [visited, setVisited] = useState<Set<number>>(new Set([1]));
  const [guess, setGuess] = useState<"better" | "worse" | null>(null);
  const [bet, setBet] = useState<number | null>(null);
  const shape = useMorph(degree);

  const score = SCORES[degree - 1];
  const betScore = bet ? SCORES[bet - 1] : null;
  const betGood = betScore !== null && betScore.test <= BEST_TEST * GOOD_BET;
  const earned = 1 + (guess === "worse" ? 1 : 0) + (betGood ? 1 : 0);
  const tests = step === "test" || step === "done" ? TEST : [];
  const energy = Math.min(1, score.train / (SCORES[0].train * 1.1));

  const turn = (next: number) => {
    const value = Math.min(MAX_DEGREE, Math.max(1, next));
    setDegree(value);
    setVisited((current) => new Set(current).add(value));
  };

  const go = (next: Step) => {
    if (next === "done") award("03", earned);
    if (next === "test" && bet) turn(bet);
    setStep(next);
  };

  const replay = () => {
    setStep("bend");
    setDegree(1);
    setVisited(new Set([1]));
    setGuess(null);
    setBet(null);
  };

  const dialControls = (
    <div className="dial-controls" role="group" aria-label="Degree dial">
      <button className="btn" onClick={() => turn(degree - 1)} disabled={degree === 1} aria-label="Lower the degree">
        −
      </button>
      <div className="dial-steps">
        {DEGREES.map((value) => (
          <button key={value} className="dial-step" aria-pressed={value === degree} data-visited={visited.has(value) || undefined} onClick={() => turn(value)}>
            {value}
          </button>
        ))}
      </div>
      <button className="btn" onClick={() => turn(degree + 1)} disabled={degree === MAX_DEGREE} aria-label="Raise the degree">
        +
      </button>
    </div>
  );

  const readout = useMemo(() => {
    const train = `train miss ${fmt(score.train, 1)}`;
    return tests.length ? `degree ${degree} · ${train} · test miss ${fmt(score.test, 1)} g/km` : `degree ${degree} · ${train} g/km`;
  }, [degree, score, tests.length]);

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
              <span className="iso-plate-corner" data-corner="fig">Fig 03</span>
              <span className="iso-plate-corner" data-corner="title">Flexible strip</span>
              <span className="iso-plate-corner" data-corner="hint">{step === "bend" || step === "test" ? "Turn the dial" : ""}</span>
              <span className="iso-plate-corner" data-corner="readout">{readout}</span>
            </div>
            <StripBoard
              shape={shape}
              degree={degree}
              cars={TRAIN}
              tests={tests}
              energy={energy}
              label={`A pegboard of 9 cars with a flexible strip held by springs, bent to degree ${degree}, and a degree dial on the base.`}
            />
          </div>
          <figcaption className="iso-legend">
            <span className="iso-keys">
              <span className="iso-key"><i className="key-swatch" data-k="lit" />the strip: your model</span>
              <span className="iso-key"><i className="key-swatch" data-k="hi" />a car it was fitted to</span>
              {tests.length > 0 && <span className="iso-key"><i className="key-swatch" data-k="blue" />test cars and their misses</span>}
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
              <button className="btn primary" onClick={() => go("bend")}>
                {COPY.intro.start}
              </button>
            </section>
          )}

          {step === "bend" && (
            <section>
              <h2>{COPY.bend.heading}</h2>
              <p>{COPY.bend.body}</p>
              {dialControls}
              <div className="meter" data-good={degree === MAX_DEGREE || undefined}>
                Training miss at degree {degree}: {fmt(score.train, 1)} g/km
              </div>
              <ErrorChart degree={degree} showTest={false} bet={null} />
              <p className={visited.has(MAX_DEGREE) ? undefined : "muted"}>{visited.has(MAX_DEGREE) ? COPY.bend.reached : COPY.bend.goal}</p>
              <button className="btn primary" disabled={!visited.has(MAX_DEGREE)} onClick={() => go("predict")}>
                {COPY.bend.next}
              </button>
              <ShowMath>
                <p>A bendy strip is still linear regression. Degree 2 just adds a new feature, engine size squared:</p>
                <MathBlock tex="\hat{y} = b + \theta_1 x + \theta_2 x^2" />
                <p>The springs still minimise the sum of squared misses. "Linear" means the model is a weighted sum of its features, however those features were made.</p>
              </ShowMath>
            </section>
          )}

          {step === "predict" && (
            <section>
              <h2>{COPY.predict.heading}</h2>
              <p>{COPY.predict.body}</p>
              <div className="choice">
                <button className="btn" data-picked={guess === "better" || undefined} onClick={() => setGuess("better")}>
                  {COPY.predict.better}
                </button>
                <button className="btn" data-picked={guess === "worse" || undefined} onClick={() => setGuess("worse")}>
                  {COPY.predict.worse}
                </button>
              </div>
              <button className="btn primary" disabled={!guess} onClick={() => go("bet")}>
                Continue
              </button>
            </section>
          )}

          {step === "bet" && (
            <section>
              <h2>{COPY.bet.heading}</h2>
              <p>{COPY.bet.body}</p>
              <div className="dial-steps bet-steps" role="radiogroup" aria-label="Your bet">
                {DEGREES.map((value) => (
                  <button key={value} className="dial-step" role="radio" aria-checked={bet === value} aria-pressed={bet === value} onClick={() => setBet(value)}>
                    {value}
                  </button>
                ))}
              </div>
              <button className="btn primary" disabled={bet === null} onClick={() => go("test")}>
                {COPY.bet.place}
              </button>
            </section>
          )}

          {step === "test" && betScore && (
            <section>
              <h2>{COPY.test.heading}</h2>
              <p>{COPY.test.body}</p>
              {dialControls}
              <ErrorChart degree={degree} showTest bet={bet} />
              <div className="compare">
                <div>
                  <span className="muted small">Your bet: degree {bet}</span>
                  <strong>{fmt(betScore.test, 1)} g/km</strong>
                  <span className="muted small">test miss</span>
                </div>
                <div>
                  <span className="muted small">Degree 8 (perfect on the board)</span>
                  <strong>{fmt(SCORES[MAX_DEGREE - 1].test)} g/km</strong>
                  <span className="muted small">test miss</span>
                </div>
              </div>
              <p className="muted">
                {guess === "worse" ? "You predicted the trap: a strip that touches every peg did far worse. " : "The degree-8 strip did far worse, even though it touched every peg. "}
                {betGood ? "Your bet was as good as any degree gets. That's a star." : `The best test miss was ${fmt(BEST_TEST, 1)} g/km, at degree 1.`}
              </p>
              <p>{COPY.test.explain}</p>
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
              <p className="muted small">Data: 24 cars from {SOURCE}.</p>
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
                  On all 1,067 cars the course found the same story: test R² 0.7568 for a straight line, 0.7597 for degree 2 and 0.7623 for degree 4. Training R² never went down as the degree rose. With 859 training cars instead of 9, overfitting needs a far higher degree to show, but the rule is the same: choose the degree on data the model hasn't seen.
                </p>
              </InCode>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
