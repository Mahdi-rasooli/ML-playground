"""Build src/data/customers.json for level 05 from the course's teleCust1000t.csv.

Usage:
    python scripts/prepare_customers.py path/to/teleCust1000t.csv

Uses the lesson's split (80/20, random_state=4) and two of its features,
income and education level, which on their own reach the same
cross-validated accuracy as the lesson's eleven. Scores are computed here
with scikit-learn so the level shows exactly what the library gives:

- for K = 1..50, scaled: accuracy on the training rows themselves, 5-fold
  cross-validated accuracy, and test accuracy;
- at K = 15, cross-validated accuracy as education is stretched from raw
  units (1x) to fully standardised, which is the level's stretch lever.
"""

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.model_selection import cross_val_score, train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.preprocessing import StandardScaler

FEATURES = ["region", "tenure", "age", "marital", "address", "income", "ed", "employ", "retire", "gender", "reside"]
PAIR = ["income", "ed"]
LEVER_K = 15

frame = pd.read_csv(Path(sys.argv[1]))
x_train, x_test, y_train, y_test = train_test_split(frame[FEATURES], frame.custcat, test_size=0.2, random_state=4)
x_train, x_test = x_train[PAIR], x_test[PAIR]

scaler = StandardScaler().fit(x_train)
s_train, s_test = scaler.transform(x_train), scaler.transform(x_test)
full_stretch = float(scaler.scale_[0] / scaler.scale_[1])

curves = {"k": [], "train": [], "cv": [], "test": []}
for k in range(1, 51):
    model = KNeighborsClassifier(n_neighbors=k)
    curves["k"].append(k)
    curves["cv"].append(round(float(cross_val_score(model, s_train, y_train, cv=5).mean()), 4))
    model.fit(s_train, y_train)
    curves["train"].append(round(float(model.score(s_train, y_train)), 4))
    curves["test"].append(round(float(model.score(s_test, y_test)), 4))

lever = {"stretch": [], "cv": []}
for stretch in np.geomspace(1, full_stretch, 13):
    stretched = x_train.to_numpy(dtype=float) * np.array([1.0, stretch])
    score = cross_val_score(KNeighborsClassifier(n_neighbors=LEVER_K), stretched, y_train, cv=5).mean()
    lever["stretch"].append(round(float(stretch), 3))
    lever["cv"].append(round(float(score), 4))

largest = y_train.value_counts().idxmax()
rows = lambda xs, ys: [{"income": int(i), "ed": int(e), "plan": int(p)} for (i, e), p in zip(xs.to_numpy(), ys)]
out = {
    "source": "Telecommunications customer records (teleCust1000t.csv), as supplied with the course",
    "plans": ["Basic", "E-Service", "Plus", "Total Service"],
    "train": rows(x_train, y_train),
    "test": rows(x_test, y_test),
    "fullStretch": round(full_stretch, 3),
    "leverK": LEVER_K,
    "baseline": round(float((y_test == largest).mean()), 4),
    "curves": curves,
    "lever": lever,
}
target = Path(__file__).resolve().parent.parent / "src" / "data" / "customers.json"
target.write_text(json.dumps(out) + "\n")
best = int(np.argmax(curves["cv"]))
print(f"wrote {target}: stretch {full_stretch:.1f}, baseline {out['baseline']}, best cv K={best + 1} cv={curves['cv'][best]} test={curves['test'][best]}")
print("K=1", curves["train"][0], curves["cv"][0], curves["test"][0], "max test", max(curves["test"]), "at K", int(np.argmax(curves["test"])) + 1)
print("lever", list(zip(lever["stretch"], lever["cv"])))
