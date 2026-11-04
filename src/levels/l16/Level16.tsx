import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { InCode, MathBlock, ShowMath } from "../../components/MathBlock";
import { Stars } from "../../components/Stars";
import { useProgress } from "../../store/progress";
import { COPY } from "./content";
import { CONTENT_TOP20, COUNTS, INPUT, INPUT_RATINGS, RECOMMENDATIONS, ROUNDS, SHORT, USERS, neighbours, shared, similarity } from "./model";
import * as T from "./twinTable";

type Step = "intro" | "twins" | "crowd" | "predict" | "reveal" | "cold" | "done";
const STEPS: Step[] = ["intro", "twins", "crowd", "predict", "reveal", "cold", "done"];
const STEP_NAMES: Record<Step, string> = { intro: "Question", twins: "Twins", crowd: "Crowd", predict: "Predict", reveal: "Top 10", cold: "Cold start", done: "Done" };

const LESSON_CODE = `pearsonSeries = userMovieMatrix.corrwith(inputRatings, axis=1)
similarity = pearsonSeries * np.minimum(nCommon, GAMMA) / GAMMA
topUsers = pearsonDF[pearsonDF["similarityIndex"] > 0].nlargest(50, "similarityIndex")

score = inputMean + sum_weightedRating / sum_similarityIndex   # per movie`;

const ALL = neighbours();
const LETTERS = ["A", "B", "C", "D"];
const shortTitle = (t: string) => t.replace(/ \(.*\)$/, "").replace(/^(.*), (The|A|An)$/, "$2 $1");

function Histogram({ values, marks }: { values: number[]; marks: number[] }) {
  const bins = 40;
  const counts = new Array<number>(bins).fill(0);
  for (const v of values) counts[Math.min(bins - 1, Math.floor(((v + 1) / 2) * bins))] += 1;
  const most = Math.max(...counts);
  const W = 320;
  const H = 150;
  const x = (v: number) => 30 + ((v + 1) / 2) * (W - 40);
  return (
    <svg className="histogram" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`How similar the ${values.length} comparable users are to the listener, from −1 to +1. The tallest bar holds ${most} users.`}>
      {counts.map((c, i) => {
        const h = (c / most) * (H - 40);
        const lo = -1 + (2 * i) / bins;
        const inTop = marks.some((m) => m >= lo && m < lo + 2 / bins);
        return <rect key={i} className="hist-bar" data-top={inTop || undefined} x={x(lo) + 0.5} y={H - 24 - h} width={(W - 40) / bins - 1} height={h} />;
      })}
      {[-1, -0.5, 0, 0.5, 1].map((v) => (
        <text key={v} className="chart-tick" x={x(v)} y={H - 8} textAnchor="middle">
          {v}
        </text>
      ))}
    </svg>
  );
}

export function Level16() {
  const award = useProgress((state) => state.award);
  const [step, setStep] = useState<Step>("intro");
  const [round, setRound] = useState(0);
  const [preview, setPreview] = useState(0);
  const [picks, setPicks] = useState<(number | null)[]>([null, null, null]);
  const [guess, setGuess] = useState<number | null>(null);
  const [why, setWhy] = useState<number | null>(null);
  const [known, setKnown] = useState(5);
  const layer = useRef<SVGGElement>(null);

  const cards = ROUNDS[round];
  const sims = cards.map((u) => similarity(u));
  const bestCard = sims.indexOf(Math.max(...sims.map((s) => s ?? -2)));
  const picked = picks[round];
  const right = picks.filter((p, r) => p !== null && p === ROUNDS[r].map((u) => similarity(u) ?? -2).indexOf(Math.max(...ROUNDS[r].map((u) => similarity(u) ?? -2)))).length;
  const earned = 1 + (right >= 2 ? 1 : 0) + (guess === COPY.predict.answer ? 1 : 0);
  const cold = useMemo(() => neighbours(INPUT.map((_, i) => i < known)), [known]);
  const overlap = RECOMMENDATIONS.filter((r) => CONTENT_TOP20.includes(r.title)).length;

  const shownUser = step === "twins" ? cards[preview] : step === "intro" ? null : step === "cold" ? (cold.top[0]?.user ?? null) : ALL.top[0].user;
  const yourCard = INPUT_RATINGS.map((r, i) => (step === "cold" && i >= known ? null : r));
  const shownSim = step === "twins" ? (picked !== null ? sims[preview] : null) : step === "cold" ? (cold.top[0]?.sim ?? null) : shownUser !== null ? similarity(shownUser) : null;

  useLayoutEffect(() => {
    layer.current!.innerHTML = T.sceneSvg(yourCard, shownUser !== null ? USERS.ratings[shownUser] : null, shownUser !== null ? `User ${USERS.id[shownUser]}` : "", shownSim);
  }, [shownUser, shownSim, yourCard]);

  const go = (next: Step) => {
    if (next === "done") award("16", earned);
    setStep(next);
  };

  const pick = () => setPicks((p) => p.map((v, r) => (r === round ? preview : v)));

  const replay = () => {
    setStep("twins");
    setRound(0);
    setPreview(0);
    setPicks([null, null, null]);
    setGuess(null);
    setWhy(null);
    setKnown(5);
  };

  const readout =
    step === "twins"
      ? picked !== null
        ? `similarity ${sims[preview]?.toFixed(2)}`
        : "similarity hidden until you pick"
      : step !== "intro" && step !== "cold"
        ? `closest neighbour · ${similarity(ALL.top[0].user)?.toFixed(2)}`
        : step === "cold"
          ? `${known} of 5 ratings known`
          : "the listener's card";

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
              <span className="iso-plate-corner" data-corner="fig">Fig 16</span>
              <span className="iso-plate-corner" data-corner="title">Match meter</span>
              <span className="iso-plate-corner" data-corner="hint">Dashed outlines: your ratings</span>
              <span className="iso-plate-corner" data-corner="readout">{readout}</span>
            </div>
            <svg
              className="iso-svg sb-svg"
              viewBox={`0 0 ${T.WIDTH} ${T.HEIGHT}`}
              role="img"
              aria-label={`Your ratings: ${SHORT.map((s, i) => `${s} ${INPUT_RATINGS[i]}`).join(", ")}.${shownUser !== null ? ` User ${USERS.id[shownUser]}: ${SHORT.map((s, i) => `${s} ${USERS.ratings[shownUser][i] ?? "not rated"}`).join(", ")}.` : ""}`}
            >
              <g dangerouslySetInnerHTML={{ __html: T.STATIC }} />
              <g ref={layer} />
            </svg>
          </div>
        </figure>

        <aside className="panel" aria-live="polite">
          {step === "intro" && (
            <section>
              <h2>{COPY.intro.heading}</h2>
              {COPY.intro.body.map((text) => (
                <p key={text}>{text}</p>
              ))}
              <button className="btn primary" onClick={() => go("twins")}>
                {COPY.intro.start}
              </button>
            </section>
          )}

          {step === "twins" && (
            <section>
              <span className="eyebrow">{COPY.twins.round(round + 1)}</span>
              <h2>{COPY.twins.heading}</h2>
              <p>{COPY.twins.body}</p>
              <div className="stranger-picks" role="group" aria-label="Strangers">
                {cards.map((u, i) => (
                  <button key={u} className="stranger" aria-pressed={preview === i} data-best={picked !== null && i === bestCard ? "" : undefined} onClick={() => setPreview(i)}>
                    <strong>{LETTERS[i]}</strong>
                    <span className="stranger-ratings">{USERS.ratings[u].map((r) => (r === null ? "–" : r)).join(" · ")}</span>
                    {picked !== null && <span className="stranger-sim">{sims[i]?.toFixed(2)}</span>}
                  </button>
                ))}
              </div>
              <p className="muted small">In order: {SHORT.join(", ")}. Yours: {INPUT_RATINGS.join(" · ")}.</p>
              {picked === null ? (
                <button className="btn primary" onClick={pick}>
                  {COPY.twins.pick} ({LETTERS[preview]})
                </button>
              ) : (
                <>
                  <p className={picked === bestCard ? "good-text" : undefined}>{picked === bestCard ? COPY.twins.right : COPY.twins.wrong}</p>
                  <p>{COPY.twins.lessons[round]}</p>
                  <p className="muted small">
                    {LETTERS[bestCard]} shares {shared(cards[bestCard])} of the 5 movies with you.
                  </p>
                  {round < 2 ? (
                    <button
                      className="btn primary"
                      onClick={() => {
                        setRound((r) => r + 1);
                        setPreview(0);
                      }}
                    >
                      {COPY.twins.next}
                    </button>
                  ) : (
                    <>
                      {right >= 2 && <p className="good-text">{COPY.twins.good}</p>}
                      <button className="btn primary" onClick={() => go("crowd")}>
                        {COPY.twins.done}
                      </button>
                    </>
                  )}
                </>
              )}
              <ShowMath>
                <MathBlock tex="r_{uv} = \frac{\sum_i (x_i-\bar x)(y_i-\bar y)}{\sqrt{\sum_i (x_i-\bar x)^2}\,\sqrt{\sum_i (y_i-\bar y)^2}}" />
                <p>scaled by the evidence, with n shared movies and γ = 5:</p>
                <MathBlock tex="\text{sim}(u, v) = r_{uv} \cdot \frac{\min(n, \gamma)}{\gamma}" />
              </ShowMath>
            </section>
          )}

          {step === "crowd" && (
            <section>
              <h2>{COPY.crowd.heading}</h2>
              <p>{COPY.crowd.body}</p>
              <Histogram values={ALL.scored.map((s) => s.sim)} marks={ALL.top.map((t) => t.sim)} />
              <p className="muted small">
                Highlighted bars hold the 50 neighbours, similarities {ALL.top[ALL.top.length - 1].sim.toFixed(2)} to {ALL.top[0].sim.toFixed(2)}. The card on the table is the closest one.
              </p>
              <p>{COPY.crowd.spikes}</p>
              <div className="score-rows">
                <div className="score-row" data-tone="muted">
                  <span>Rated any of the five</span>
                  <strong>{COUNTS.anyShared.toLocaleString()}</strong>
                </div>
                <div className="score-row" data-tone="muted">
                  <span>Share at least three</span>
                  <strong>{COUNTS.candidates.toLocaleString()}</strong>
                </div>
                <div className="score-row" data-tone="muted">
                  <span>Similarity defined</span>
                  <strong>{ALL.scored.length.toLocaleString()}</strong>
                </div>
                <div className="score-row" data-tone="accent">
                  <span>Neighbours kept</span>
                  <strong>{ALL.top.length}</strong>
                </div>
              </div>
              <button className="btn primary" onClick={() => go("predict")}>
                {COPY.crowd.next}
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
              <button className="btn primary" disabled={guess === null} onClick={() => go("reveal")}>
                {COPY.predict.go}
              </button>
              <ShowMath>
                <MathBlock tex="\text{score}(m) = \bar r_u + \frac{\sum_v \text{sim}(u,v)\,(r_{v,m} - \bar r_v)}{\sum_v |\text{sim}(u,v)|}" />
                <p>Deviations from each neighbour's own average, so a 4 from a generous rater and a 4 from a harsh one aren't the same signal.</p>
              </ShowMath>
            </section>
          )}

          {step === "reveal" && (
            <section>
              <h2>{COPY.reveal.heading}</h2>
              <p>
                <strong>{guess === COPY.predict.answer ? COPY.reveal.right : COPY.reveal.wrong}</strong> {overlap === 0 ? COPY.reveal.body : `${overlap} in common.`}
              </p>
              <ol className="rec-list">
                {RECOMMENDATIONS.map((r, i) => (
                  <li key={r.title}>
                    <span className="rec-rank">{i + 1}</span>
                    <button className="rec-title link-like" aria-expanded={why === i} onClick={() => setWhy(why === i ? null : i)}>
                      {shortTitle(r.title)} ({r.year})
                    </button>
                    <span className="rec-score">
                      {r.score.toFixed(2)}
                      <span className="muted small"> · {r.neighbours} neighbours</span>
                    </span>
                    {why === i && (
                      <span className="rec-why">
                        {COPY.reveal.why}: {r.ratings.map(([, rating]) => rating).join(", ")} (average {(r.ratings.reduce((s, [, v]) => s + v, 0) / r.ratings.length).toFixed(2)})
                      </span>
                    )}
                  </li>
                ))}
              </ol>
              <p className="muted small">{COPY.reveal.score}</p>
              <div className="compare">
                <div>
                  <span className="muted small">{COPY.reveal.content}</span>
                  <span className="small">{CONTENT_TOP20.slice(0, 5).map(shortTitle).join(", ")}…</span>
                </div>
                <div>
                  <span className="muted small">{COPY.reveal.collab}</span>
                  <span className="small">{RECOMMENDATIONS.slice(0, 5).map((r) => shortTitle(r.title)).join(", ")}…</span>
                </div>
              </div>
              <button className="btn primary" onClick={() => go("cold")}>
                {COPY.reveal.next}
              </button>
            </section>
          )}

          {step === "cold" && (
            <section>
              <h2>{COPY.cold.heading}</h2>
              <p>{COPY.cold.body}</p>
              <label className="jack">
                <span className="jack-head">
                  <span>{COPY.cold.slider}</span>
                  <output>{known} of 5</output>
                </span>
                <input type="range" min={0} max={5} step={1} value={known} onChange={(event) => setKnown(Number(event.target.value))} />
              </label>
              <p className="muted small">Known: {INPUT.slice(0, known).map((m) => `${SHORT[INPUT.indexOf(m)]} ${m.rating}`).join(", ") || "nothing"}.</p>
              <div className="score-rows">
                <div className="score-row" data-tone="accent">
                  <span>{COPY.cold.comparable}</span>
                  <strong>{cold.scored.length.toLocaleString()}</strong>
                </div>
                <div className="score-row" data-tone="muted">
                  <span>Neighbours</span>
                  <strong>{cold.top.length}</strong>
                </div>
              </div>
              {known < 3 && <p>{COPY.cold.none}</p>}
              <p className="muted">{COPY.cold.newMovie}</p>
              <button className="btn primary" onClick={() => go("done")}>
                {COPY.cold.finish}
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
              <p className="muted small">
                The ratings are the MovieLens data supplied with the course (GroupLens Research). Similarities and the 50 neighbours are computed in your browser and match the lesson; the neighbours' full histories (hundreds of thousands of ratings) are too large to ship, so the top 10 is the lesson's own result.
              </p>
              <div className="choice">
                <Link className="btn primary" to="/">
                  {COPY.done.map}
                </Link>
                <button className="btn" onClick={replay}>
                  {COPY.done.replay}
                </button>
              </div>
              <InCode code={LESSON_CODE} />
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
