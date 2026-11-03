"""Build src/data/drugs.json for level 06 from the course's drug200.csv.

Usage:
    python scripts/prepare_drugs.py path/to/drug200.csv

Same encoding and split as the lesson: BP coded LOW 0 / NORMAL 1 / HIGH 2,
Sex F 0 / M 1, Cholesterol NORMAL 0 / HIGH 1, split 70/30 with
random_state=3 (140 training patients, 60 test patients). The tree that
scikit-learn grows with criterion="entropy" is stored too, so the level's
own greedy tree can be checked against it.
"""

import json
import sys
from pathlib import Path

import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier

FEATURES = ["Age", "Sex", "BP", "Cholesterol", "Na_to_K"]

frame = pd.read_csv(Path(sys.argv[1]))
frame["Sex"] = frame.Sex.map({"F": 0, "M": 1})
frame["BP"] = frame.BP.map({"LOW": 0, "NORMAL": 1, "HIGH": 2})
frame["Cholesterol"] = frame.Cholesterol.map({"NORMAL": 0, "HIGH": 1})
drugs = sorted(frame.Drug.unique())

x_train, x_test, y_train, y_test = train_test_split(frame[FEATURES], frame.Drug, test_size=0.3, random_state=3)
tree = DecisionTreeClassifier(criterion="entropy", max_depth=4).fit(x_train, y_train)

t = tree.tree_
nodes = []
for i in range(t.node_count):
    leaf = t.children_left[i] == -1
    nodes.append(
        {
            "feature": None if leaf else FEATURES[t.feature[i]],
            "threshold": None if leaf else round(float(t.threshold[i]), 4),
            "left": None if leaf else int(t.children_left[i]),
            "right": None if leaf else int(t.children_right[i]),
            "drug": drugs[int(t.value[i][0].argmax())] if leaf else None,
        }
    )

rows = lambda xs, ys: [dict(zip(FEATURES, map(float, x)), drug=y) for x, y in zip(xs.to_numpy(), ys)]
out = {
    "source": "Patient drug-response records (drug200.csv), as supplied with the course",
    "features": FEATURES,
    "drugs": drugs,
    "train": rows(x_train, y_train),
    "test": rows(x_test, y_test),
    "sklearnTree": nodes,
    "testScore": round(float(tree.score(x_test, y_test)), 4),
    "baseline": round(float((y_test == y_train.value_counts().idxmax()).mean()), 4),
}
target = Path(__file__).resolve().parent.parent / "src" / "data" / "drugs.json"
target.write_text(json.dumps(out) + "\n")
print(f"wrote {target}: test {out['testScore']}, baseline {out['baseline']}, {sum(n['feature'] is not None for n in nodes)} questions")
for i, n in enumerate(nodes):
    print(i, n)
