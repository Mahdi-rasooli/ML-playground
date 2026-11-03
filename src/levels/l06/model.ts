import data from "../../data/drugs.json";

export type Feature = "Age" | "Sex" | "BP" | "Cholesterol" | "Na_to_K";

export interface Patient {
  Age: number;
  Sex: number;
  BP: number;
  Cholesterol: number;
  Na_to_K: number;
  drug: string;
}

export const FEATURES = data.features as Feature[];
export const DRUGS: string[] = data.drugs;
export const TRAIN = data.train as Patient[];
export const TEST = data.test as Patient[];
export const SOURCE: string = data.source;
export const BASELINE: number = data.baseline;
export const SKLEARN_TREE = data.sklearnTree;

export interface Question {
  feature: Feature;
  threshold: number;
}

export interface Node {
  id: number;
  question: Question | null;
  yes: number | null;
  no: number | null;
}

export type Tree = Record<number, Node>;

export const NEW_TREE: Tree = { 0: { id: 0, question: null, yes: null, no: null } };

export const counts = (patients: Patient[]) => DRUGS.map((drug) => patients.filter((p) => p.drug === drug).length);

export function entropy(patients: Patient[]) {
  const n = patients.length;
  if (!n) return 0;
  return counts(patients).reduce((sum, c) => (c ? sum - (c / n) * Math.log2(c / n) : sum), 0);
}

export const asks = (q: Question, p: Patient) => p[q.feature] <= q.threshold;

export function gain(patients: Patient[], q: Question) {
  const yes = patients.filter((p) => asks(q, p));
  const no = patients.filter((p) => !asks(q, p));
  if (!yes.length || !no.length) return 0;
  const n = patients.length;
  return entropy(patients) - (yes.length / n) * entropy(yes) - (no.length / n) * entropy(no);
}

export function thresholds(patients: Patient[], feature: Feature) {
  const values = [...new Set(patients.map((p) => p[feature]))].sort((a, b) => a - b);
  return values.slice(1).map((value, at) => (values[at] + value) / 2);
}

export function bestFor(patients: Patient[], feature: Feature): { question: Question; gain: number } | null {
  let best: { question: Question; gain: number } | null = null;
  for (const threshold of thresholds(patients, feature)) {
    const question = { feature, threshold };
    const g = gain(patients, question);
    if (!best || g > best.gain + 1e-12) best = { question, gain: g };
  }
  return best;
}

export function best(patients: Patient[]) {
  let top: { question: Question; gain: number } | null = null;
  for (const feature of FEATURES) {
    const found = bestFor(patients, feature);
    if (found && (!top || found.gain > top.gain + 1e-12)) top = found;
  }
  return top;
}

export function reach(tree: Tree, id: number, patients: Patient[]): Patient[] {
  const path = pathTo(tree, id);
  return patients.filter((p) => path.every(({ node, yes }) => asks(tree[node].question!, p) === yes));
}

export function pathTo(tree: Tree, id: number) {
  const path: { node: number; yes: boolean }[] = [];
  let current = id;
  while (current !== 0) {
    const parent = Object.values(tree).find((node) => node.yes === current || node.no === current)!;
    path.unshift({ node: parent.id, yes: parent.yes === current });
    current = parent.id;
  }
  return path;
}

export const leaves = (tree: Tree) => Object.values(tree).filter((node) => !node.question);
export const questionCount = (tree: Tree) => Object.values(tree).filter((node) => node.question).length;

export function split(tree: Tree, id: number, question: Question): Tree {
  const next = Math.max(...Object.keys(tree).map(Number)) + 1;
  return {
    ...tree,
    [id]: { ...tree[id], question, yes: next, no: next + 1 },
    [next]: { id: next, question: null, yes: null, no: null },
    [next + 1]: { id: next + 1, question: null, yes: null, no: null },
  };
}

export function unsplit(tree: Tree, id: number): Tree {
  const drop = new Set<number>();
  const walk = (node: number | null) => {
    if (node === null) return;
    drop.add(node);
    walk(tree[node].yes);
    walk(tree[node].no);
  };
  walk(tree[id].yes);
  walk(tree[id].no);
  const next: Tree = {};
  for (const node of Object.values(tree)) if (!drop.has(node.id)) next[node.id] = node;
  next[id] = { ...tree[id], question: null, yes: null, no: null };
  return next;
}

export const isPure = (tree: Tree, patients: Patient[] = TRAIN) => leaves(tree).every((leaf) => entropy(reach(tree, leaf.id, patients)) === 0);

export function label(tree: Tree, id: number, patients: Patient[] = TRAIN) {
  const group = reach(tree, id, patients);
  const c = counts(group);
  return group.length ? DRUGS[c.indexOf(Math.max(...c))] : null;
}

export function classify(tree: Tree, p: Patient) {
  let id = 0;
  while (tree[id].question) id = asks(tree[id].question!, p) ? tree[id].yes! : tree[id].no!;
  return { leaf: id, drug: label(tree, id) };
}

export function greedySteps(patients: Patient[] = TRAIN): Tree[] {
  const steps: Tree[] = [NEW_TREE];
  let tree = NEW_TREE;
  const queue = [0];
  while (queue.length) {
    const id = queue.shift()!;
    const group = reach(tree, id, patients);
    if (entropy(group) === 0) continue;
    const found = best(group);
    if (!found || found.gain <= 0) continue;
    tree = split(tree, id, found.question);
    steps.push(tree);
    queue.push(tree[id].yes!, tree[id].no!);
  }
  return steps;
}

export const MACHINE_STEPS = greedySteps();
export const MACHINE = MACHINE_STEPS[MACHINE_STEPS.length - 1];
export const MACHINE_QUESTIONS = questionCount(MACHINE);

export const accuracy = (tree: Tree, patients: Patient[]) => patients.filter((p) => classify(tree, p).drug === p.drug).length / patients.length;

export const FEATURE_TEXT: Record<Feature, { name: string; ask: (t: number) => string; kind: "number" | "category" }> = {
  Age: { name: "Age", ask: (t) => `Age ≤ ${t}?`, kind: "number" },
  Sex: { name: "Sex", ask: () => "Female?", kind: "category" },
  BP: { name: "Blood pressure", ask: (t) => (t < 1 ? "BP low?" : "BP not high?"), kind: "category" },
  Cholesterol: { name: "Cholesterol", ask: () => "Cholesterol normal?", kind: "category" },
  Na_to_K: { name: "Sodium/potassium", ask: (t) => `Na/K ≤ ${t.toFixed(2)}?`, kind: "number" },
};
