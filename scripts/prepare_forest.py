"""Build src/data/forest.json for level 09.

Usage:
    python scripts/prepare_forest.py path/to/breast_cancer.csv

Follows the lesson exactly: an 80/20 stratified split with random_state=42,
no scaling. It records
- the lone tree (random_state=42), and the same tree replanted with seeds
  0 to 14: its votes, its test score and how many measurements it used;
- the lesson's hand-built jury of 50 trees, drawn with
  numpy.random.default_rng(42): each tree sees a bootstrap sample of the rows
  and 5 of the 30 measurements. The same draws are repeated with each kind of
  randomness switched off (all rows, all measurements, or both), so the level
  can compare four juries;
- scikit-learn's RandomForestClassifier(100 trees, max_features="sqrt"):
  every tree's vote on every test patient, the n_estimators curve, the
  out-of-bag score, 15 seeds, and the feature importances.
Each tree's votes are stored as a string of 0s and 1s over the 114 test
patients (0 = malignant, 1 = benign).
"""

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier

SEED = 42
frame = pd.read_csv(Path(sys.argv[1]))
X = frame.drop(columns="diagnosis")
y = frame["diagnosis"]
columns = list(X.columns)
x_train, x_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=SEED, stratify=y)
truth = y_test.to_numpy()


def votes(pred):
    return "".join(str(int(v)) for v in pred)


def score(pred):
    return round(float(accuracy_score(truth, pred)), 4)


lone = DecisionTreeClassifier(random_state=SEED).fit(x_train, y_train)
lone_pred = lone.predict(x_test)
lone_out = {
    "depth": int(lone.get_depth()),
    "leaves": int(lone.get_n_leaves()),
    "train": round(float(accuracy_score(y_train, lone.predict(x_train))), 4),
    "test": score(lone_pred),
    "votes": votes(lone_pred),
    "seeds": [],
}
for s in range(15):
    replanted = DecisionTreeClassifier(random_state=s).fit(x_train, y_train)
    pred = replanted.predict(x_test)
    used = {int(f) for f in replanted.tree_.feature if f >= 0}
    lone_out["seeds"].append({"test": score(pred), "depth": int(replanted.get_depth()), "leaves": int(replanted.get_n_leaves()), "used": len(used), "votes": votes(pred)})

juries = {}
for name, bag, pick in (("both", True, True), ("rows", True, False), ("measures", False, True), ("none", False, False)):
    rng = np.random.default_rng(SEED)
    trees = []
    for _ in range(50):
        rows = rng.integers(0, len(x_train), len(x_train))
        cols = list(rng.choice(X.columns, size=5, replace=False))
        if not bag:
            rows = np.arange(len(x_train))
        if not pick:
            cols = columns
        tree = DecisionTreeClassifier(random_state=SEED).fit(x_train.iloc[rows][cols], y_train.iloc[rows])
        pred = tree.predict(x_test[cols])
        trees.append({
            "measures": [columns.index(c) for c in cols] if pick else [],
            "seen": int(len(np.unique(rows))),
            "depth": int(tree.get_depth()),
            "leaves": int(tree.get_n_leaves()),
            "test": score(pred),
            "votes": votes(pred),
        })
    stack = np.array([[int(v) for v in t["votes"]] for t in trees])
    jury = (stack.mean(axis=0) >= 0.5).astype(int)
    agree = np.mean([(stack[i] == stack[j]).mean() for i in range(50) for j in range(i + 1, 50)])
    juries[name] = {"trees": trees, "test": score(jury), "agreement": round(float(agree), 4)}

forest = RandomForestClassifier(n_estimators=100, max_features="sqrt", oob_score=True, random_state=SEED).fit(x_train, y_train)
forest_pred = forest.predict(x_test)
tree_votes = [votes(t.predict(x_test.to_numpy())) for t in forest.estimators_]
stack = np.array([[int(v) for v in t] for t in tree_votes])
malignant_share = forest.predict_proba(x_test)[:, 0]
assert np.allclose(1 - stack.mean(axis=0), malignant_share), "votes and probabilities disagree"
sizes = [1, 2, 5, 10, 25, 50, 100, 200, 400]
curve = [score(RandomForestClassifier(n_estimators=n, max_features="sqrt", random_state=SEED).fit(x_train, y_train).predict(x_test)) for n in sizes]
seeds = [score(RandomForestClassifier(n_estimators=100, max_features="sqrt", random_state=s).fit(x_train, y_train).predict(x_test)) for s in range(15)]
importance = sorted(zip(columns, forest.feature_importances_), key=lambda pair: -pair[1])

patients = [
    {
        "area": float(row["worst area"]),
        "points": round(float(row["worst concave points"]), 4),
        "radius": round(float(row["mean radius"]), 2),
    }
    for _, row in x_test.iterrows()
]

out = {
    "measures": columns,
    "train": int(len(x_train)),
    "truth": votes(truth),
    "baseline": round(float(truth.mean()), 4),
    "patients": patients,
    "lone": lone_out,
    "juries": juries,
    "forest": {
        "votes": tree_votes,
        "shapes": [[int(t.get_depth()), int(t.get_n_leaves())] for t in forest.estimators_],
        "test": score(forest_pred),
        "oob": round(float(forest.oob_score_), 4),
        "sizes": sizes,
        "curve": curve,
        "seeds": seeds,
        "importance": [[name, round(float(value), 4)] for name, value in importance],
    },
}
target = Path(__file__).resolve().parent.parent / "src" / "data" / "forest.json"
target.write_text(json.dumps(out, separators=(",", ":")) + "\n")
print(f"wrote {target}")
print(f"lone tree: depth {lone_out['depth']}, train {lone_out['train']}, test {lone_out['test']}, seeds {[t['test'] for t in lone_out['seeds']]}")
for name, jury in juries.items():
    print(f"jury {name}: test {jury['test']}, agreement {jury['agreement']}, first tree {jury['trees'][0]['test']}")
print(f"forest: test {out['forest']['test']}, oob {out['forest']['oob']}, curve {curve}, seeds {min(seeds)}-{max(seeds)}")
print("importance:", importance[:4])
