import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { LineChart } from "../../components/LineChart";
import { InCode, MathBlock, ShowMath } from "../../components/MathBlock";
import { Stars } from "../../components/Stars";
import type { Flat } from "../../iso/iso-kit";
import { useProgress } from "../../store/progress";
import { COPY } from "./content";
import { CrowdTable } from "./CrowdTable";
import { makeTable } from "./crowdTable";
import { EARTH_RADIUS_KM, MOONS, N_STATIONS, STATIONS, dbscan, kDistances, moonDistance, moonScore, stationCounts, stationDistance } from "./model";

type Step = "intro" | "moons" | "predict" | "stations" | "done";
const STEPS: Step[] = ["intro", "moons", "predict", "stations", "done"];
const STEP_NAMES: Record<Step, string> = { intro: "Question", moons: "Moons", predict: "Predict", stations: "Stations", done: "Done" };

const LESSON_CODE = `coords = np.radians(pdf[["Lat", "Long"]].values)
db_loc = DBSCAN(eps=100 / 6371, min_samples=10,
                metric="haversine", algorithm="ball_tree").fit(coords)

hdb = HDBSCAN(min_cluster_size=15, min_samples=5,
              metric="haversine").fit(coords)`;

/* The moons table: data on an equal scale in both directions. */
const MX = MOONS.points.map((p) => p[0]);
const MY = MOONS.points.map((p) => p[1]);
const M_SCALE = Math.min(300 / (Math.max(...MX) - Math.min(...MX)), 260 / (Math.max(...MY) - Math.min(...MY)));
const M_W = (Math.max(...MX) - Math.min(...MX)) * M_SCALE;
const M_D = (Math.max(...MY) - Math.min(...MY)) * M_SCALE;
const MOON_TABLE = makeTable(M_W, M_D, "FIG 14 · CROWD DETECTOR", 40);
const moonPlan = ([x, y]: [number, number]): [number, number] => [(x - Math.min(...MX)) * M_SCALE, (Math.max(...MY) - y) * M_SCALE];
const MOON_SCREEN = MOONS.points.map((p) => MOON_TABLE.at(...moonPlan(p)));
const moonRing = (i: number, eps: number): Flat[] => {
  const [cx, cy] = moonPlan(MOONS.points[i]);
  return Array.from({ length: 48 }, (_, s) => MOON_TABLE.at(cx + Math.cos((s / 48) * Math.PI * 2) * eps * M_SCALE, cy + Math.sin((s / 48) * Math.PI * 2) * eps * M_SCALE));
};

/* The map: longitude and latitude on an equal-distance scale at 52°N, north at the back. */
const LON0 = Math.min(...STATIONS.long) - 1;
const LAT1 = Math.max(...STATIONS.lat) + 1;
const SHRINK = Math.cos((52 * Math.PI) / 180);
const G = 9.4;
const mapPlan = (lat: number, lon: number): [number, number] => [(lon - LON0) * SHRINK * G, (LAT1 - lat) * G];
const MAP_W = (Math.max(...STATIONS.long) + 1 - LON0) * SHRINK * G;
const MAP_D = (LAT1 - (Math.min(...STATIONS.lat) - 1)) * G;
const MAP_TABLE = makeTable(MAP_W, MAP_D, "FIG 14 · CANADA, WINTER 2014", 50, 90);
const MAP_SCREEN = STATIONS.lat.map((lat, i) => MAP_TABLE.at(...mapPlan(lat, STATIONS.long[i])));
const MAP_LABELS = (() => {
  const byProv = new Map<string, number[]>();
  STATIONS.prov.forEach((p, i) => byProv.set(p, [...(byProv.get(p) ?? []), i]));
  return [...byProv.entries()]
    .filter(([, list]) => list.length >= 12)
    .map(([prov, list]) => {
      const lat = list.reduce((s, i) => s + STATIONS.lat[i], 0) / list.length;
      const lon = list.reduce((s, i) => s + STATIONS.long[i], 0) / list.length;
      const at = MAP_TABLE.at(...mapPlan(lat, lon), 24);
      return { at, text: prov };
    });
})();
const toRad = (d: number) => (d * Math.PI) / 180;
const toDeg = (r: number) => (r * 180) / Math.PI;
/** The points exactly eps km away from a station, in every direction over the Earth's surface. */
const stationRing = (i: number, km: number): Flat[] => {
  const lat = toRad(STATIONS.lat[i]);
  const lon = toRad(STATIONS.long[i]);
  const a = km / EARTH_RADIUS_KM;
  return Array.from({ length: 48 }, (_, s) => {
    const bearing = (s / 48) * Math.PI * 2;
    const lat2 = Math.asin(Math.sin(lat) * Math.cos(a) + Math.cos(lat) * Math.sin(a) * Math.cos(bearing));
    const lon2 = lon + Math.atan2(Math.sin(bearing) * Math.sin(a) * Math.cos(lat), Math.cos(a) - Math.sin(lat) * Math.sin(lat2));
    return MAP_TABLE.at(...mapPlan(toDeg(lat2), toDeg(lon2)));
  });
};
const K_DIST = kDistances(N_STATIONS, stationDistance, 10);
const HDB = { labels: STATIONS.hdbscan, ...STATIONS.counts.hdbscan };
const START_PROBE = STATIONS.prov.indexOf("NL");
const MOON_PROBE = 0;

export function Level14() {
  const award = useProgress((state) => state.award);
  const [step, setStep] = useState<Step>("intro");
  const [eps, setEps] = useState(0.08);
  const [minSamples, setMinSamples] = useState(5);
  const [showKmeans, setShowKmeans] = useState(false);
  const [perfect, setPerfect] = useState(false);
  const [moonProbe, setMoonProbe] = useState(MOON_PROBE);
  const [guess, setGuess] = useState<number | null>(null);
  const [km, setKm] = useState(100);
  const [hdb, setHdb] = useState(false);
  const [probe, setProbe] = useState(START_PROBE);

  const moons = useMemo(() => dbscan(MOONS.points.length, moonDistance, eps, minSamples), [eps, minSamples]);
  const moonRight = moonScore(moons.labels);
  const isPerfect = moons.clusters === 2 && moons.noise === 0 && moonRight === MOONS.points.length;
  const stations = useMemo(() => dbscan(N_STATIONS, stationDistance, km, 10), [km]);
  const counts = stationCounts(stations.labels);
  const earned = 1 + (perfect ? 1 : 0) + (guess === COPY.predict.answer ? 1 : 0);

  const moonCount = (i: number) => {
    let c = 0;
    for (let j = 0; j < MOONS.points.length; j += 1) if (moonDistance(i, j) <= eps) c += 1;
    return c;
  };
  const stationCount = (i: number) => {
    let c = 0;
    for (let j = 0; j < N_STATIONS; j += 1) if (stationDistance(i, j) <= km) c += 1;
    return c;
  };

  const setMoon = (nextEps: number, nextMin: number) => {
    setEps(nextEps);
    setMinSamples(nextMin);
    const r = dbscan(MOONS.points.length, moonDistance, nextEps, nextMin);
    if (r.clusters === 2 && r.noise === 0 && moonScore(r.labels) === MOONS.points.length) setPerfect(true);
  };

  const go = (next: Step) => {
    if (next === "done") award("14", earned);
    setStep(next);
  };

  const replay = () => {
    setStep("moons");
    setEps(0.08);
    setMinSamples(5);
    setShowKmeans(false);
    setPerfect(false);
    setMoonProbe(MOON_PROBE);
    setGuess(null);
    setKm(100);
    setHdb(false);
    setProbe(START_PROBE);
  };

  const onMoons = step === "intro" || step === "moons";
  const shownStations = hdb ? { labels: HDB.labels, kinds: null } : { labels: stations.labels, kinds: stations.kinds };
  const readout = onMoons
    ? showKmeans
      ? "k-means, k = 2"
      : `${moons.clusters} crowds · ${moons.noise} noise`
    : step === "predict"
      ? "1,189 stations"
      : hdb
        ? `HDBSCAN · ${HDB.clusters} clusters · ${HDB.noise} noise`
        : `ε ${km} km · ${stations.clusters} clusters · ${stations.noise} noise`;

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
              <span className="iso-plate-corner" data-corner="fig">Fig 14</span>
              <span className="iso-plate-corner" data-corner="title">{onMoons ? "Two moons" : "Weather stations"}</span>
              <span className="iso-plate-corner" data-corner="hint">{step === "moons" || step === "stations" ? "Click a point for the lens" : ""}</span>
              <span className="iso-plate-corner" data-corner="readout">{readout}</span>
            </div>
            {onMoons ? (
              <CrowdTable
                table={MOON_TABLE}
                screen={MOON_SCREEN}
                labels={step === "intro" ? MOONS.points.map(() => 0) : showKmeans ? MOONS.kmeans : moons.labels}
                kinds={step === "intro" || showKmeans ? null : moons.kinds}
                lens={step === "moons" && !showKmeans ? { ring: moonRing(moonProbe, eps), centre: MOON_SCREEN[moonProbe], count: moonCount(moonProbe), needed: minSamples } : null}
                onProbe={step === "moons" ? setMoonProbe : undefined}
                label={`500 points in two moons. ${readout}.`}
              />
            ) : (
              <CrowdTable
                table={MAP_TABLE}
                screen={MAP_SCREEN}
                labels={step === "predict" ? STATIONS.lat.map(() => 0) : shownStations.labels}
                kinds={step === "predict" ? null : shownStations.kinds}
                lens={step === "stations" && !hdb ? { ring: stationRing(probe, km), centre: MAP_SCREEN[probe], count: stationCount(probe), needed: 10 } : null}
                mapLabels={MAP_LABELS}
                size={0.8}
                onProbe={step === "stations" ? setProbe : undefined}
                label={`1,189 Canadian weather stations on a map. ${readout}.`}
              />
            )}
          </div>
          <figcaption className="iso-legend">
            <span className="iso-keys">
              <span className="iso-key"><i className="crowd-key" data-k="core" />core</span>
              <span className="iso-key"><i className="crowd-key" data-k="border" />border</span>
              <span className="iso-key"><i className="crowd-key" data-k="noise" />noise</span>
              <span className="iso-key"><i className="crowd-key" data-k="lens" />the lens: radius ε</span>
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
              <p className="muted small">{COPY.intro.note}</p>
              <button className="btn primary" onClick={() => go("moons")}>
                {COPY.intro.start}
              </button>
            </section>
          )}

          {step === "moons" && (
            <section>
              <h2>{COPY.moons.heading}</h2>
              <p>{COPY.moons.body}</p>
              <label className="jack">
                <span className="jack-head">
                  <span>{COPY.moons.eps}</span>
                  <output>{eps.toFixed(2)}</output>
                </span>
                <input type="range" min={0.02} max={1} step={0.01} value={eps} disabled={showKmeans} onChange={(event) => setMoon(Number(event.target.value), minSamples)} />
              </label>
              <label className="jack">
                <span className="jack-head">
                  <span>{COPY.moons.min}</span>
                  <output>{minSamples}</output>
                </span>
                <input type="range" min={2} max={20} step={1} value={minSamples} disabled={showKmeans} onChange={(event) => setMoon(eps, Number(event.target.value))} />
              </label>
              <div className="score-rows">
                <div className="score-row" data-tone="accent">
                  <span>{COPY.moons.clusters}</span>
                  <strong>{moons.clusters}</strong>
                </div>
                <div className="score-row" data-tone="muted">
                  <span>{COPY.moons.noise}</span>
                  <strong>{moons.noise}</strong>
                </div>
                <div className="score-row" data-tone="muted">
                  <span>{COPY.moons.right}</span>
                  <strong>{moonRight} of 500</strong>
                </div>
              </div>
              {isPerfect && <p className="good-text">{COPY.moons.perfect}</p>}
              {!isPerfect && moons.clusters === 1 && <p className="muted">{COPY.moons.tooBig}</p>}
              {!isPerfect && (moons.clusters > 2 || moons.noise > 0) && moons.clusters !== 1 && <p className="muted">{COPY.moons.tooSmall}</p>}
              <button className="btn" onClick={() => setShowKmeans((v) => !v)}>
                {showKmeans ? COPY.moons.hideKmeans : COPY.moons.kmeans}
              </button>
              {showKmeans && <p>{COPY.moons.kmeansNote}</p>}
              <button className="btn primary" onClick={() => go("predict")}>
                {COPY.moons.next}
              </button>
              <ShowMath>
                <p>With the neighbourhood N_ε(p) = {"{"} q : d(p, q) ≤ ε {"}"}:</p>
                <MathBlock tex="p \text{ is core} \iff |N_\varepsilon(p)| \ge \text{min\_samples}" />
                <p>A cluster is every point reachable from a core point through a chain of core points, each within ε of the next.</p>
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
              <button className="btn primary" disabled={guess === null} onClick={() => go("stations")}>
                {COPY.predict.go}
              </button>
            </section>
          )}

          {step === "stations" && (
            <section>
              <h2>{COPY.stations.heading}</h2>
              <p>
                <strong>{guess === COPY.predict.answer ? COPY.stations.right : COPY.stations.wrong}</strong> {COPY.stations.body}
              </p>
              <p>
                <strong>{COPY.stations.task}</strong>
              </p>
              <label className="jack" data-disabled={hdb || undefined}>
                <span className="jack-head">
                  <span>{COPY.stations.eps}</span>
                  <output>{km}</output>
                </span>
                <input type="range" min={25} max={400} step={5} value={km} disabled={hdb} onChange={(event) => setKm(Number(event.target.value))} />
              </label>
              <div className="score-rows">
                <div className="score-row" data-tone="accent">
                  <span>{COPY.stations.clusters}</span>
                  <strong>{hdb ? HDB.clusters : stations.clusters}</strong>
                </div>
                <div className="score-row" data-tone="muted">
                  <span>{COPY.stations.noise}</span>
                  <strong>{hdb ? HDB.noise : stations.noise}</strong>
                </div>
                <div className="score-row" data-tone="muted">
                  <span>{COPY.stations.nl}</span>
                  <strong>
                    {hdb ? HDB.newfoundland : counts.newfoundland} of {STATIONS.newfoundland}
                  </strong>
                </div>
                <div className="score-row" data-tone="muted">
                  <span>{COPY.stations.north}</span>
                  <strong>
                    {hdb ? HDB.north : counts.north} of {STATIONS.north}
                  </strong>
                </div>
              </div>
              <LineChart
                xs={K_DIST.map((_, i) => i + 1)}
                series={[{ name: "10th-nearest station (km)", values: K_DIST, tone: "accent" }]}
                yMin={0}
                yMax={600}
                yTicks={[0, 200, 400, 600]}
                xTicks={[1, 400, 800, 1189]}
                formatY={(v) => `${v}`}
                xLabel="stations, sorted"
                rule={{ y: km, label: `ε = ${km} km` }}
                label={`${COPY.stations.kdist}. The median is ${Math.round(K_DIST[Math.floor(K_DIST.length / 2)])} km.`}
              />
              <p className="muted small">{COPY.stations.kdistNote}</p>
              <button className="btn" onClick={() => setHdb((v) => !v)}>
                {hdb ? COPY.stations.dbscan : COPY.stations.hdbscan}
              </button>
              {hdb && (
                <>
                  <p>{COPY.stations.hdbNote}</p>
                  <p className="muted small">{COPY.stations.hdbVersion}</p>
                </>
              )}
              <button className="btn primary" onClick={() => go("done")}>
                {COPY.stations.finish}
              </button>
              <ShowMath>
                <p>A degree of longitude shrinks toward the poles, so distance over the Earth uses the haversine formula:</p>
                <MathBlock tex="d = 2R \arcsin \sqrt{\sin^2\frac{\Delta\varphi}{2} + \cos\varphi_1 \cos\varphi_2 \sin^2\frac{\Delta\lambda}{2}}" />
                <p>scikit-learn works in radians on a unit sphere, so 100 km is passed as 100 / 6371.</p>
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
              <p className="muted small">The moons come from the lesson's make_moons call. The stations are Environment Canada's monthly summaries for a winter month of 2014, as supplied with the course. DBSCAN runs in your browser and gives exactly scikit-learn's labels.</p>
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
