import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { InCode, MathBlock, ShowMath } from "../../components/MathBlock";
import { Stars } from "../../components/Stars";
import { useProgress } from "../../store/progress";
import { COPY } from "./content";
import { Dendrogram } from "./Dendrogram";
import { FamilyTable } from "./FamilyTable";
import type { Group } from "./familyTable";
import { BLOBS, CARS, GOOD_HAND, HAND_MERGES, LINKAGES, agglomerate, clustersAfter, completeDistance, layout, mergesBelow, type Linkage, type Merge } from "./model";

type Step = "intro" | "merge" | "predict" | "saw" | "linkage" | "cars" | "done";
const STEPS: Step[] = ["intro", "merge", "predict", "saw", "linkage", "cars", "done"];
const STEP_NAMES: Record<Step, string> = { intro: "Question", merge: "Merge", predict: "Predict", saw: "Saw", linkage: "Linkage", cars: "Vehicles", done: "Done" };

const LESSON_CODE = `dist_matrix = euclidean_distances(feature_mtx, feature_mtx)
Z = hierarchy.linkage(squareform(dist_matrix, checks=False), "complete")
dendro = hierarchy.dendrogram(Z, orientation="right")

agglom = AgglomerativeClustering(n_clusters=6, linkage="complete",
                                 metric="precomputed")
agglom.fit(dist_matrix)`;

const N = BLOBS.points.length;
const TREES = Object.fromEntries(LINKAGES.map((l) => [l, agglomerate(BLOBS.points, l)])) as Record<Linkage, Merge[]>;
const LAYOUTS = Object.fromEntries(LINKAGES.map((l) => [l, layout(N, TREES[l])])) as Record<Linkage, ReturnType<typeof layout>>;
const TREE = TREES.complete;
const CAR_POINTS = CARS.scaled;
const CN = CAR_POINTS.length;
const CAR_TREE = agglomerate(CAR_POINTS, "complete");
const CAR_LAYOUT = layout(CN, CAR_TREE);
const HP = [Math.min(...CARS.horsepower), Math.max(...CARS.horsepower)];
const MPG = [Math.min(...CARS.mpg), Math.max(...CARS.mpg)];
const CAR_XY: [number, number][] = CARS.horsepower.map((hp, i) => [0.04 + (0.92 * (hp - HP[0])) / (HP[1] - HP[0]), 0.04 + (0.92 * (CARS.mpg[i] - MPG[0])) / (MPG[1] - MPG[0])]);

/** The height halfway between the merges that leave k and k-1 groups. */
const cutFor = (merges: Merge[], k: number) => {
  const n = merges.length + 1;
  const below = merges[n - k - 1]?.height ?? 0;
  const above = merges[n - k]?.height ?? below * 1.2;
  return (below + above) / 2;
};

/** Groups after a number of merges, coloured by their order along the tree's leaves. */
function grouping(n: number, merges: Merge[], count: number, order: number[], colourSingles: boolean) {
  const roots = clustersAfter(n, merges, count);
  const members = new Map<number, number[]>();
  order.forEach((leaf) => {
    const r = roots[leaf];
    const list = members.get(r);
    if (list) list.push(leaf);
    else members.set(r, [leaf]);
  });
  const colour = new Map<number, number>();
  let next = 0;
  for (const [root, list] of members) colour.set(root, list.length > 1 || colourSingles ? next++ : -1);
  return { roots, members, colour };
}

/** Each node's colour in the dendrogram: its group's colour if it sits below the cut, otherwise -1. */
function nodeColours(n: number, merges: Merge[], count: number, roots: number[], colour: Map<number, number>) {
  const leafOf: number[] = [];
  const find = (node: number): number => (node < n ? node : (leafOf[node] ??= find(merges[node - n].a)));
  return (node: number) => (node < n + count ? (colour.get(roots[find(node)]) ?? -1) : -1);
}

/** The vehicle nearest the middle of its group, on the eight scaled specifications. */
const typical = (members: number[]) => {
  const mean = CAR_POINTS[0].map((_, f) => members.reduce((s, i) => s + CAR_POINTS[i][f], 0) / members.length);
  let best = members[0];
  let bestD = Infinity;
  for (const i of members) {
    const d = CAR_POINTS[i].reduce((s, v, f) => s + (v - mean[f]) ** 2, 0);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
};

const matchedTruth = (roots: number[]) => {
  const tally = new Map<number, Map<number, number>>();
  roots.forEach((r, i) => {
    const row = tally.get(r) ?? new Map<number, number>();
    row.set(BLOBS.groups[i], (row.get(BLOBS.groups[i]) ?? 0) + 1);
    tally.set(r, row);
  });
  let total = 0;
  for (const row of tally.values()) total += Math.max(...row.values());
  return total;
};

export function Level13() {
  const award = useProgress((state) => state.award);
  const [step, setStep] = useState<Step>("intro");
  const [done, setDone] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [handMerges, setHandMerges] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [hint, setHint] = useState<[number, number] | null>(null);
  const [guess, setGuess] = useState<number | null>(null);
  const [cut, setCut] = useState(cutFor(TREE, 2));
  const [linkage, setLinkage] = useState<Linkage>("complete");
  const [carCut, setCarCut] = useState(cutFor(CAR_TREE, 3));
  const timer = useRef(0);
  useEffect(() => () => window.clearInterval(timer.current), []);

  const handGood = handMerges >= HAND_MERGES && mistakes <= HAND_MERGES - GOOD_HAND;
  const earned = 1 + (handGood ? 1 : 0) + (guess === COPY.predict.answer ? 1 : 0);

  const view = useMemo(() => {
    if (step === "cars") {
      const count = mergesBelow(CAR_TREE, carCut);
      const g = grouping(CN, CAR_TREE, count, CAR_LAYOUT.order, true);
      return { kind: "cars" as const, count, ...g, merges: CAR_TREE, lay: CAR_LAYOUT, n: CN };
    }
    if (step === "linkage") {
      const tree = TREES[linkage];
      const count = mergesBelow(tree, cutFor(tree, 4));
      return { kind: "blobs" as const, count, ...grouping(N, tree, count, LAYOUTS[linkage].order, true), merges: tree, lay: LAYOUTS[linkage], n: N };
    }
    const count = step === "saw" || step === "done" ? mergesBelow(TREE, cut) : step === "predict" ? N - 1 : done;
    return { kind: "blobs" as const, count, ...grouping(N, TREE, count, LAYOUTS.complete.order, step === "saw"), merges: TREE, lay: LAYOUTS.complete, n: N };
  }, [step, done, cut, linkage, carCut]);

  const groups: Group[] = useMemo(() => {
    const out: Group[] = [];
    for (const [root, members] of view.members) {
      const mark = picked !== null && view.roots[picked] === root ? "picked" : hint && (view.roots[hint[0]] === root || view.roots[hint[1]] === root) ? "hint" : undefined;
      out.push({ members, colour: view.colour.get(root) ?? -1, mark });
    }
    return out;
  }, [view, picked, hint]);

  const colourOf = useMemo(() => nodeColours(view.n, view.merges, view.count, view.roots, view.colour), [view]);
  const k = view.n - view.count;
  const maxHeight = view.merges[view.merges.length - 1].height * 1.06;

  const go = (next: Step) => {
    if (next === "done") award("13", earned);
    window.clearInterval(timer.current);
    setPicked(null);
    setHint(null);
    setStep(next);
  };

  const mergeNext = () => {
    setDone((d) => d + 1);
    setPicked(null);
    setHint(null);
  };

  const pick = (point: number, touching: number[] = []) => {
    if (step !== "merge" || done >= N - 1) return;
    const roots = view.roots;
    const partner = touching.find((i) => roots[i] !== roots[point]);
    if (picked === null && partner !== undefined) {
      attempt(point, partner);
      return;
    }
    if (picked === null || roots[picked] === roots[point]) {
      setPicked(point);
      setMessage(COPY.merge.picked);
      return;
    }
    attempt(picked, point);
  };

  const attempt = (first: number, second: number) => {
    const roots = view.roots;
    const next = TREE[done];
    const truePair = new Set([next.a, next.b]);
    const chosen = [roots[first], roots[second]];
    if (truePair.has(chosen[0]) && truePair.has(chosen[1])) {
      if (done < HAND_MERGES) setHandMerges((h) => h + 1);
      setMessage(COPY.merge.right);
      mergeNext();
      return;
    }
    const members = [view.members.get(chosen[0])!, view.members.get(chosen[1])!];
    const yours = completeDistance(BLOBS.points, members, 0, 1);
    setMistakes((m) => m + 1);
    const memberA = view.members.get(next.a)![0];
    const memberB = view.members.get(next.b)![0];
    setHint([memberA, memberB]);
    setPicked(null);
    setMessage(COPY.merge.wrong(yours.toFixed(3), next.height.toFixed(3)));
  };

  const machineOne = () => {
    setMessage(null);
    mergeNext();
  };

  const finish = () => {
    window.clearInterval(timer.current);
    setPicked(null);
    setHint(null);
    setMessage(null);
    timer.current = window.setInterval(() => {
      setDone((d) => {
        if (d >= N - 2) window.clearInterval(timer.current);
        return Math.min(N - 1, d + 1);
      });
    }, 55);
  };

  const replay = () => {
    window.clearInterval(timer.current);
    setStep("merge");
    setDone(0);
    setPicked(null);
    setMistakes(0);
    setHandMerges(0);
    setMessage(null);
    setHint(null);
    setGuess(null);
    setCut(cutFor(TREE, 2));
    setLinkage("complete");
    setCarCut(cutFor(CAR_TREE, 3));
  };

  const carProfile = useMemo(() => {
    if (view.kind !== "cars") return [];
    return [...view.members.entries()]
      .map(([root, members]) => {
        const cars = members.filter((i) => !CARS.truck[i]);
        const pool = cars.length ? cars : members;
        const mean = (values: number[]) => pool.reduce((s, i) => s + values[i], 0) / pool.length;
        return { root, colour: view.colour.get(root)!, cars: cars.length, trucks: members.length - cars.length, hp: mean(CARS.horsepower), mpg: mean(CARS.mpg), price: mean(CARS.price), example: CARS.name[typical(members)] };
      })
      .sort((a, b) => a.price - b.price);
  }, [view]);

  const readout =
    view.kind === "cars"
      ? `${k} groups of vehicles`
      : step === "merge" || step === "intro"
        ? `${N - done} groups · ${done} merges`
        : step === "predict"
          ? "the finished tree"
          : `${k} groups${k === 4 ? ` · ${matchedTruth(view.roots)} of 50 with their true group` : ""}`;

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
          <div className="iso-plate family-plate">
            <div className="iso-plate-corners" aria-hidden="true">
              <span className="iso-plate-corner" data-corner="fig">Fig 13</span>
              <span className="iso-plate-corner" data-corner="title">{view.kind === "cars" ? "Vehicles" : step === "linkage" ? `${linkage} linkage` : "Complete linkage"}</span>
              <span className="iso-plate-corner" data-corner="hint">{step === "merge" ? "Click two points" : step === "saw" || step === "cars" ? "Drag the saw" : ""}</span>
              <span className="iso-plate-corner" data-corner="readout">{readout}</span>
            </div>
            <FamilyTable
              points={view.kind === "cars" ? CAR_XY : BLOBS.points}
              groups={groups}
              axes={view.kind === "cars" ? { x: "Horsepower", y: "Miles per gallon" } : undefined}
              onPick={step === "merge" ? pick : undefined}
              label={`${view.kind === "cars" ? "117 vehicles by horsepower and fuel economy" : "50 points"} on a table, ${readout}.`}
            />
            <Dendrogram
              n={view.n}
              merges={view.merges}
              shown={step === "merge" || step === "intro" ? done : view.merges.length}
              colourOf={colourOf}
              cut={step === "saw" ? cut : step === "cars" ? carCut : null}
              maxHeight={maxHeight}
              layout={view.lay}
              onCut={step === "saw" ? setCut : step === "cars" ? setCarCut : undefined}
              label={step === "saw" || step === "cars" ? `The dendrogram with a saw at height ${(step === "saw" ? cut : carCut).toFixed(2)}, giving ${k} groups. Use the arrow keys to move the saw.` : "The dendrogram so far."}
            />
          </div>
        </figure>

        <aside className="panel" aria-live="polite">
          {step === "intro" && (
            <section>
              <h2>{COPY.intro.heading}</h2>
              {COPY.intro.body.map((text) => (
                <p key={text}>{text}</p>
              ))}
              <p className="muted small">{COPY.intro.note}</p>
              <button className="btn primary" onClick={() => go("merge")}>
                {COPY.intro.start}
              </button>
            </section>
          )}

          {step === "merge" && (
            <section>
              <h2>{COPY.merge.heading}</h2>
              <p>{COPY.merge.body}</p>
              <div className="score-rows">
                <div className="score-row" data-tone="accent">
                  <span>Your merges</span>
                  <strong>
                    {Math.min(handMerges, HAND_MERGES)} of {HAND_MERGES}
                  </strong>
                </div>
                <div className="score-row" data-tone="muted">
                  <span>Misses</span>
                  <strong>{mistakes}</strong>
                </div>
              </div>
              {message && <p className={message === COPY.merge.right ? "good-text" : undefined}>{message}</p>}
              {done < N - 1 ? (
                <div className="choice">
                  <button className="btn" onClick={machineOne}>
                    {COPY.merge.machine}
                  </button>
                  <button className="btn" disabled={done < HAND_MERGES} onClick={finish}>
                    {COPY.merge.finish}
                  </button>
                </div>
              ) : (
                <>
                  <p>{COPY.merge.built}</p>
                  {handGood && <p className="good-text">{COPY.merge.good}</p>}
                </>
              )}
              <button className="btn primary" disabled={done < N - 1} onClick={() => go("predict")}>
                {COPY.merge.next}
              </button>
              <ShowMath>
                <p>Complete linkage measures two groups by their farthest pair:</p>
                <MathBlock tex="d(A, B) = \max_{a \in A,\; b \in B} \lVert a - b \rVert" />
                <p>Every merge decision comes from the n × n table of distances between points, so this suits thousands of rows, not millions.</p>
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
              <button className="btn primary" disabled={guess === null} onClick={() => go("saw")}>
                {COPY.predict.go}
              </button>
            </section>
          )}

          {step === "saw" && (
            <section>
              <h2>{COPY.saw.heading}</h2>
              <p>
                <strong>{guess === COPY.predict.answer ? COPY.saw.right : COPY.saw.wrong}</strong> {COPY.saw.body}
              </p>
              <div className="score-rows">
                <div className="score-row" data-tone="accent">
                  <span>{COPY.saw.groups}</span>
                  <strong>{k}</strong>
                </div>
                <div className="score-row" data-tone="muted">
                  <span>Saw height</span>
                  <strong>{cut.toFixed(2)}</strong>
                </div>
              </div>
              <div className="choice">
                {[2, 4, 6].map((g) => (
                  <button key={g} className="btn small" onClick={() => setCut(cutFor(TREE, g))}>
                    Cut into {g}
                  </button>
                ))}
              </div>
              {k === 4 && <p>{COPY.saw.four}</p>}
              <p className="muted">{COPY.saw.lesson}</p>
              <button className="btn primary" onClick={() => go("linkage")}>
                {COPY.saw.next}
              </button>
            </section>
          )}

          {step === "linkage" && (
            <section>
              <h2>{COPY.linkage.heading}</h2>
              <p>{COPY.linkage.body}</p>
              <div className="dial-steps chisel-steps four" role="group" aria-label="Linkage">
                {LINKAGES.map((l) => (
                  <button key={l} className="dial-step" aria-pressed={linkage === l} onClick={() => setLinkage(l)}>
                    {l}
                  </button>
                ))}
              </div>
              <p>{COPY.linkage.notes[linkage]}</p>
              <p className="muted small">At four groups: {matchedTruth(view.roots)} of 50 points with their true group.</p>
              <button className="btn primary" onClick={() => go("cars")}>
                {COPY.linkage.next}
              </button>
              <ShowMath>
                <MathBlock tex="d_{\text{single}} = \min_{a,b} \lVert a-b \rVert \quad d_{\text{average}} = \frac{1}{|A||B|}\sum_{a,b} \lVert a-b \rVert" />
                <p>Ward merges the pair whose union raises the within-group sum of squares the least.</p>
              </ShowMath>
            </section>
          )}

          {step === "cars" && (
            <section>
              <h2>{COPY.cars.heading}</h2>
              <p>{COPY.cars.body}</p>
              <p>
                <strong>{COPY.cars.task}</strong>
              </p>
              <div className="score-rows">
                <div className="score-row" data-tone="accent">
                  <span>{COPY.saw.groups}</span>
                  <strong>{k}</strong>
                </div>
              </div>
              <div className="choice">
                <button className="btn small" disabled={k <= 1} onClick={() => setCarCut(cutFor(CAR_TREE, k - 1))}>
                  Saw up: {Math.max(1, k - 1)} groups
                </button>
                <button className="btn small" disabled={k >= 20} onClick={() => setCarCut(cutFor(CAR_TREE, k + 1))}>
                  Saw down: {k + 1} groups
                </button>
              </div>
              {k === 6 && (
                <>
                  <p className="good-text">{COPY.cars.six}</p>
                  <table className="mini-table">
                    <thead>
                      <tr>
                        <th>Group</th>
                        <th>Cars · trucks</th>
                        <th>hp</th>
                        <th>mpg</th>
                        <th>Price</th>
                      </tr>
                    </thead>
                    <tbody>
                      {carProfile.map((row) => (
                        <tr key={row.root} title={row.example}>
                          <td>
                            <i className={`plan-dot c-${row.colour % 8}`} /> {row.example}
                          </td>
                          <td>
                            {row.cars} · {row.trucks}
                          </td>
                          <td>{Math.round(row.hp)}</td>
                          <td>{row.mpg.toFixed(1)}</td>
                          <td>${row.price.toFixed(1)}k</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="muted small">Averages are for the cars in each group, or its trucks when it has no cars, as in the lesson.</p>
                  <p>{COPY.cars.porsche}</p>
                </>
              )}
              <button className="btn primary" disabled={k !== 6} onClick={() => go("done")}>
                {COPY.cars.finish}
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
              <p className="muted small">The points come from the lesson's make_blobs call; the vehicles are the course's cars_clus.csv. The trees are built in your browser and match SciPy's merge heights.</p>
              <div className="choice">
                <Link className="btn primary" to="/">
                  {COPY.done.map}
                </Link>
                <button className="btn" onClick={replay}>
                  {COPY.done.replay}
                </button>
              </div>
              <InCode code={LESSON_CODE}>
                <p className="muted small">The lesson corrects the original lab here: the square distance matrix must go to SciPy through squareform, and to scikit-learn with metric=&quot;precomputed&quot;. Passed raw, each vehicle is described by its distances to all the others, a distance of distances.</p>
              </InCode>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
