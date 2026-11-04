import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { InCode, MathBlock, ShowMath } from "../../components/MathBlock";
import { Stars } from "../../components/Stars";
import { useProgress } from "../../store/progress";
import { COPY } from "./content";
import { Desk } from "./Desk";
import { CRATE, GENRES, IDF, LESSON_USER, RATINGS, genresOf, label, profileOf, recommend, search, type Rated } from "./model";

type Step = "intro" | "listen" | "rarity" | "predict" | "reveal" | "yours" | "done";
const STEPS: Step[] = ["intro", "listen", "rarity", "predict", "reveal", "yours", "done"];
const STEP_NAMES: Record<Step, string> = { intro: "Question", listen: "Listen", rarity: "Rarity", predict: "Predict", reveal: "Top 20", yours: "Your mix", done: "Done" };

const LESSON_CODE = `userRatings = userMovies["rating"] - userMovies["rating"].mean()
userProfile = userGenreTable.T.dot(userRatings)

idf = np.log((1 + N) / (1 + df)) + 1
scores = cosine_similarity((genreTable * idf).values,
                           (userProfile * idf).values.reshape(1, -1))`;

const LESSON_MEAN = LESSON_USER.reduce((s, r) => s + r.rating, 0) / LESSON_USER.length;
const LESSON_SEEN = new Set(LESSON_USER.map((r) => r.movie));
const LESSON_PROFILE = profileOf(LESSON_USER).weights;
const LESSON_RECS = recommend(LESSON_PROFILE, LESSON_SEEN);
const SHORT_NAMES: Record<string, string> = { Documentary: "Documentary", "Film-Noir": "Film-Noir" };
const NAMES = GENRES.map((g) => SHORT_NAMES[g] ?? g);
const ANIMATION = GENRES.indexOf("Animation");
const CRATE_SHOWN = CRATE.filter((m) => !LESSON_SEEN.has(m)).slice(0, 16);
const stars = (r: number) => `${r}★`;

/** Faders in desk units: the largest weight reaches three-quarters of the travel. */
const toFaders = (weights: number[], useIdf: boolean) => {
  const w = weights.map((v, g) => (useIdf ? v * IDF[g] : v));
  const most = Math.max(2.5, ...w.map(Math.abs));
  return w.map((v) => (v / most) * 2.6);
};

export function Level15() {
  const award = useProgress((state) => state.award);
  const [step, setStep] = useState<Step>("intro");
  const [played, setPlayed] = useState<number[]>([]);
  const [animGuess, setAnimGuess] = useState<number | null>(null);
  const [centred, setCentred] = useState(true);
  const [rarity, setRarity] = useState(true);
  const [guess, setGuess] = useState<number | null>(null);
  const [mine, setMine] = useState<Rated[]>([]);
  const [query, setQuery] = useState("");

  const earned = 1 + (animGuess === COPY.listen.answer ? 1 : 0) + (guess === COPY.predict.answer ? 1 : 0);
  const lastPlayed = played.length ? LESSON_USER[played[played.length - 1]].movie : null;
  const myRecs = useMemo(() => (mine.length >= 3 ? recommend(profileOf(mine).weights, new Set(mine.map((r) => r.movie)), true, 10) : []), [mine]);
  const hits = useMemo(() => search(query), [query]);

  const view = (() => {
    if (step === "intro" || step === "listen") {
      const rated = played.map((i) => LESSON_USER[i]);
      const w = profileOf(rated, centred, LESSON_MEAN).weights;
      return { faders: toFaders(w, false), idf: null, lit: new Set(lastPlayed !== null ? genresOf(lastPlayed).map((g) => GENRES.indexOf(g)) : []) };
    }
    if (step === "yours" || step === "done") {
      const w = mine.length ? profileOf(mine).weights : GENRES.map(() => 0);
      return { faders: toFaders(w, true), idf: IDF, lit: new Set<number>() };
    }
    const useIdf = step !== "rarity" || rarity;
    return { faders: toFaders(LESSON_PROFILE, useIdf), idf: useIdf ? IDF : null, lit: new Set<number>() };
  })();

  const go = (next: Step) => {
    if (next === "done") award("15", earned);
    setStep(next);
  };

  const rate = (movie: number, rating: number) => {
    setMine((list) => [...list.filter((r) => r.movie !== movie), { movie, rating }]);
    setQuery("");
  };

  const replay = () => {
    setStep("listen");
    setPlayed([]);
    setAnimGuess(null);
    setCentred(true);
    setRarity(true);
    setGuess(null);
    setMine([]);
    setQuery("");
  };

  const readout =
    step === "intro" || step === "listen"
      ? `${played.length} of 5 played${centred ? "" : " · no centring"}`
      : step === "yours" || step === "done"
        ? `${mine.length} rated`
        : step === "rarity" && !rarity
          ? "rarity weights off"
          : "rarity weights on";

  const ratingRow = (movie: number) => {
    const current = mine.find((r) => r.movie === movie)?.rating;
    return (
      <div key={movie} className="rate-row">
        <span>
          {label(movie)}
          <span className="muted small"> · {genresOf(movie).join(", ")}</span>
        </span>
        <span className="rate-stars" role="group" aria-label={`Rate ${label(movie)}`}>
          {[1, 2, 3, 4, 5].map((r) => (
            <button key={r} className="star-btn" aria-pressed={current === r} onClick={() => rate(movie, r)}>
              {r}
            </button>
          ))}
        </span>
      </div>
    );
  };

  const recList = (recs: ReturnType<typeof recommend>, show: number) => (
    <ol className="rec-list">
      {recs.slice(0, show).map((r, i) => {
        const tied = recs.filter((o) => o.score === r.score).length > 1;
        return (
          <li key={r.movie} data-tied={tied || undefined}>
            <span className="rec-rank">{i + 1}</span>
            <span className="rec-title">
              {label(r.movie)}
              <span className="muted small"> · {genresOf(r.movie).join(", ") || "no genres"}</span>
            </span>
            <span className="rec-score">
              {r.score.toFixed(3)}
              <span className="muted small"> · {RATINGS[r.movie].toLocaleString()} ratings</span>
            </span>
          </li>
        );
      })}
    </ol>
  );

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
              <span className="iso-plate-corner" data-corner="fig">Fig 15</span>
              <span className="iso-plate-corner" data-corner="title">Mixing desk</span>
              <span className="iso-plate-corner" data-corner="hint">Up: counts for · down: counts against</span>
              <span className="iso-plate-corner" data-corner="readout">{readout}</span>
            </div>
            <Desk
              faders={view.faders}
              idf={view.idf}
              lit={view.lit}
              names={NAMES}
              label={`A mixing desk with one fader per genre. ${GENRES.map((g, i) => `${g} ${view.faders[i] > 0.01 ? "up" : view.faders[i] < -0.01 ? "down" : "at zero"}`).join(", ")}.`}
            />
          </div>
          <figcaption className="iso-legend">
            <span className="iso-keys">
              <span className="iso-key"><i className="plan-dot cap-up" />pushed up: counts for a movie</span>
              <span className="iso-key"><i className="plan-dot cap-down" />pulled down: counts against</span>
              {view.idf && <span className="iso-key"><i className="plan-dot cap-pot" />rarity pots: the IDF weight</span>}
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
              <button className="btn primary" onClick={() => go("listen")}>
                {COPY.intro.start}
              </button>
            </section>
          )}

          {step === "listen" && (
            <section>
              <h2>{COPY.listen.heading}</h2>
              <p>{COPY.listen.body}</p>
              <p>
                <strong>{COPY.listen.ask}</strong>
              </p>
              <div className="choice">
                {COPY.listen.options.map((option, index) => (
                  <button key={option} className="btn small" data-picked={animGuess === index || undefined} disabled={animGuess !== null} onClick={() => setAnimGuess(index)}>
                    {option}
                  </button>
                ))}
              </div>
              <ul className="record-list">
                {LESSON_USER.map((r, i) => (
                  <li key={r.movie}>
                    <span>
                      {label(r.movie)} · <strong>{stars(r.rating)}</strong>
                      <span className="muted small"> · {genresOf(r.movie).join(", ")}</span>
                    </span>
                    <button className="btn small" disabled={animGuess === null || played.includes(i)} onClick={() => setPlayed((p) => [...p, i])}>
                      {played.includes(i) ? COPY.listen.played : `${COPY.listen.play} ${r.rating - LESSON_MEAN >= 0 ? "+" : ""}${(r.rating - LESSON_MEAN).toFixed(1)}`}
                    </button>
                  </li>
                ))}
              </ul>
              {played.length === 5 && (
                <>
                  <p className={animGuess === COPY.listen.answer ? "good-text" : undefined}>{animGuess === COPY.listen.answer ? COPY.listen.right : COPY.listen.wrong}</p>
                  <p className="muted small">Animation: {profileOf(LESSON_USER).weights[ANIMATION].toFixed(1)}.</p>
                  <button className="btn" onClick={() => setCentred((c) => !c)}>
                    {centred ? COPY.listen.centre : COPY.listen.centreOn}
                  </button>
                  {!centred && <p className="muted">{COPY.listen.centreNote}</p>}
                </>
              )}
              <button className="btn primary" disabled={played.length < 5} onClick={() => go("rarity")}>
                {COPY.listen.next}
              </button>
              <ShowMath>
                <p>The profile sums each rated movie's genre vector, weighted by its centred rating:</p>
                <MathBlock tex="\mathbf{p} = \sum_{j \in \text{rated}} (r_j - \bar r)\, \mathbf{m}_j" />
              </ShowMath>
            </section>
          )}

          {step === "rarity" && (
            <section>
              <h2>{COPY.rarity.heading}</h2>
              <p>{COPY.rarity.body}</p>
              <button className="btn" onClick={() => setRarity((r) => !r)}>
                {rarity ? COPY.rarity.off : COPY.rarity.on}
              </button>
              <button className="btn primary" onClick={() => go("predict")}>
                {COPY.rarity.next}
              </button>
              <ShowMath>
                <p>Smoothed inverse document frequency, as scikit-learn's TfidfTransformer computes it, with N movies and dfᵍ of them in genre g:</p>
                <MathBlock tex="\text{idf}_g = \ln\frac{1 + N}{1 + \text{df}_g} + 1" />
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
                {COPY.predict.go}
              </button>
              <ShowMath>
                <MathBlock tex="\text{score}_j = \frac{\mathbf{m}_j \cdot \mathbf{p}}{\lVert \mathbf{m}_j \rVert\, \lVert \mathbf{p} \rVert}" />
                <p>The cosine of the angle: 1 points the same way as your mix, −1 the opposite way. Listing many genres doesn't earn a movie a higher score.</p>
              </ShowMath>
            </section>
          )}

          {step === "reveal" && (
            <section>
              <h2>{COPY.reveal.heading}</h2>
              <p>
                <strong>{guess === COPY.predict.answer ? COPY.reveal.right : COPY.reveal.wrong}</strong> {COPY.reveal.body}
              </p>
              {recList(LESSON_RECS, 20)}
              <p className="muted small">Shaded rows share their score with another movie in the list.</p>
              <button className="btn primary" onClick={() => go("yours")}>
                {COPY.reveal.next}
              </button>
            </section>
          )}

          {step === "yours" && (
            <section>
              <h2>{COPY.yours.heading}</h2>
              <p>{COPY.yours.body}</p>
              <label className="search">
                <span>{COPY.yours.search}</span>
                <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Title, e.g. Matrix" />
              </label>
              {hits.length > 0 && <div className="rate-list">{hits.map(ratingRow)}</div>}
              {mine.length > 0 && (
                <>
                  <h3 className="mini-head">{COPY.yours.yourRatings}</h3>
                  <div className="rate-list">{mine.map((r) => ratingRow(r.movie))}</div>
                </>
              )}
              <details className="importance" open>
                <summary>{COPY.yours.crate}</summary>
                <div className="rate-list">{CRATE_SHOWN.filter((m) => !mine.some((r) => r.movie === m)).map(ratingRow)}</div>
              </details>
              {mine.length < 3 ? (
                <p className="muted small">{COPY.yours.need}</p>
              ) : (
                <>
                  <h3 className="mini-head">{COPY.yours.top}</h3>
                  {recList(myRecs, 10)}
                  <p className="muted small">{COPY.yours.note}</p>
                </>
              )}
              <button className="btn primary" onClick={() => go("done")}>
                {COPY.yours.finish}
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
              <p className="muted small">Movies and ratings are the MovieLens data supplied with the course (GroupLens Research). The desk scores all 34,208 movies in your browser and matches the lesson's top 20 exactly.</p>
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
