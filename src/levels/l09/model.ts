import data from "../../data/forest.json";

/** 0 = malignant, 1 = benign, as in the lesson. */
export type Verdict = 0 | 1;

export interface Tree {
  depth: number;
  leaves: number;
  test: number;
  /** One vote per test patient. */
  votes: Verdict[];
  /** Indices into MEASURES; empty when the tree may use all 30. */
  measures: number[];
  /** Distinct training patients in the tree's bag (455 when there is no bag). */
  seen: number;
  /** How many of the 30 measurements the tree's questions actually use (lone tree only). */
  used?: number;
}

export type JuryName = "both" | "rows" | "measures" | "none";

export interface Jury {
  trees: Tree[];
  test: number;
  agreement: number;
}

const toVotes = (text: string): Verdict[] => [...text].map((c) => (c === "0" ? 0 : 1));

export const MEASURES: string[] = data.measures;
export const TRAIN = data.train;
export const TRUTH = toVotes(data.truth);
export const TEST = TRUTH.length;
export const MALIGNANT = TRUTH.filter((v) => v === 0).length;
export const BASELINE = data.baseline;
export const PATIENTS = data.patients;

export const LONE: Tree = { depth: data.lone.depth, leaves: data.lone.leaves, test: data.lone.test, votes: toVotes(data.lone.votes), measures: [], seen: TRAIN };
export const LONE_TRAIN = data.lone.train;
export const SEEDS: Tree[] = data.lone.seeds.map((s) => ({ depth: s.depth, leaves: s.leaves, test: s.test, votes: toVotes(s.votes), measures: [], seen: TRAIN, used: s.used }));

export const JURIES: Record<JuryName, Jury> = Object.fromEntries(
  Object.entries(data.juries).map(([name, jury]) => [
    name,
    {
      test: jury.test,
      agreement: jury.agreement,
      trees: jury.trees.map((t) => ({ depth: t.depth, leaves: t.leaves, test: t.test, votes: toVotes(t.votes), measures: t.measures, seen: t.seen })),
    },
  ]),
) as Record<JuryName, Jury>;

export const juryOf = (bag: boolean, pick: boolean): JuryName => (bag ? (pick ? "both" : "rows") : pick ? "measures" : "none");

const FOREST_VOTES = data.forest.votes.map(toVotes);
export const FOREST = {
  trees: FOREST_VOTES.map((votes, i): Tree => ({ depth: data.forest.shapes[i][0], leaves: data.forest.shapes[i][1], test: accuracyOf(votes), votes, measures: [], seen: 0 })),
  test: data.forest.test,
  oob: data.forest.oob,
  sizes: data.forest.sizes,
  curve: data.forest.curve,
  seeds: data.forest.seeds,
  importance: data.forest.importance as [string, number][],
};

export function accuracyOf(votes: Verdict[]) {
  let right = 0;
  for (let i = 0; i < votes.length; i += 1) if (votes[i] === TRUTH[i]) right += 1;
  return right / votes.length;
}

/** How many trees say "malignant" for each test patient. */
export function malignantVotes(trees: Tree[]) {
  const counts = new Array<number>(TEST).fill(0);
  for (const tree of trees) for (let i = 0; i < TEST; i += 1) if (tree.votes[i] === 0) counts[i] += 1;
  return counts;
}

/**
 * The lesson's majority vote: average the 0/1 votes and call it benign when
 * the average is at least 0.5, so a tie goes to benign.
 */
export function majority(trees: Tree[]): Verdict[] {
  const counts = malignantVotes(trees);
  return counts.map((m) => (trees.length - m >= trees.length / 2 ? 1 : 0));
}

export const juryAccuracy = (trees: Tree[]) => (trees.length ? accuracyOf(majority(trees)) : 0);

/** Accuracy of the first n trees voting, for n = 1..trees.length. */
export const growth = (trees: Tree[]) => trees.map((_, n) => juryAccuracy(trees.slice(0, n + 1)));

export function agreement(trees: Tree[]) {
  if (trees.length < 2) return 1;
  let same = 0;
  let pairs = 0;
  for (let a = 0; a < trees.length; a += 1) {
    for (let b = a + 1; b < trees.length; b += 1) {
      for (let i = 0; i < TEST; i += 1) if (trees[a].votes[i] === trees[b].votes[i]) same += 1;
      pairs += 1;
    }
  }
  return same / (pairs * TEST);
}

export const meanTree = (trees: Tree[]) => trees.reduce((sum, t) => sum + t.test, 0) / Math.max(1, trees.length);

/** The forest's rule: flag a biopsy as malignant when at least `needed` of the 100 trees say so. */
export function verdictAt(needed: number) {
  const counts = malignantVotes(FOREST.trees);
  let missed = 0;
  let alarms = 0;
  let caught = 0;
  for (let i = 0; i < TEST; i += 1) {
    const flagged = counts[i] >= needed;
    if (TRUTH[i] === 0 && !flagged) missed += 1;
    if (TRUTH[i] === 0 && flagged) caught += 1;
    if (TRUTH[i] === 1 && flagged) alarms += 1;
  }
  return { missed, alarms, caught, accuracy: (TEST - missed - alarms) / TEST };
}

/** The strictest rule that still misses no cancer, and its false alarms. */
export const SAFEST = (() => {
  let best = 1;
  for (let needed = 1; needed <= FOREST.trees.length; needed += 1) if (verdictAt(needed).missed === 0) best = needed;
  return { needed: best, ...verdictAt(best) };
})();

/** Test patients in display order: the malignant ones first, each group by the forest's malignant votes. */
export const ORDER = (() => {
  const counts = malignantVotes(FOREST.trees);
  return TRUTH.map((_, i) => i).sort((a, b) => TRUTH[a] - TRUTH[b] || counts[b] - counts[a] || a - b);
})();

/** A patient the lone tree gets wrong and the hand-built jury gets right: a good first witness. */
export const FIRST_PATIENT = (() => {
  const jury = majority(JURIES.both.trees);
  const found = ORDER.find((i) => LONE.votes[i] !== TRUTH[i] && jury[i] === TRUTH[i]);
  return found ?? ORDER[0];
})();
