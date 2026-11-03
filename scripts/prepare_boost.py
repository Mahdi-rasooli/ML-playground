"""Build src/data/boost.json for level 10.

Usage:
    python scripts/prepare_boost.py path/to/california_housing.csv

The lesson's split (80/20, random_state=42). The level boosts small trees on
location alone (latitude and longitude) in the browser, so every cut is a
rectangle on the map; this script stores
- every district's latitude and longitude (x100, integers) and median house
  value (x1000, integers, in units of $100,000), for the training and test sets;
- reference scores from scikit-learn for the same location-only boosting, which
  scripts check the browser's trees against;
- the lesson's hand-built loop with all eight features (scikit-learn trees),
  whose scores match the lesson exactly. The lesson's XGBoost results are
  quoted in the level from the lesson itself, since they shift a little
  between XGBoost versions.
"""

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeRegressor

SEED = 42
frame = pd.read_csv(Path(sys.argv[1]))
X = frame.drop(columns="MedHouseVal")
y = frame["MedHouseVal"]
x_train, x_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=SEED)
LOC = ["Latitude", "Longitude"]


def pack(xs, ys):
    return {
        "lat": [int(round(v * 100)) for v in xs["Latitude"]],
        "lon": [int(round(v * 100)) for v in xs["Longitude"]],
        "value": [int(round(v * 1000)) for v in ys],
    }


def boost(xa, ya, eta, rounds, depth, others):
    """Location-only boosting by hand, the lesson's loop; scores after every round."""
    xa = xa[LOC]
    pred = np.full(len(ya), ya.mean())
    side = [(np.full(len(yo), ya.mean()), xo[LOC], yo) for xo, yo in others]
    scores = []
    for _ in range(rounds):
        tree = DecisionTreeRegressor(max_depth=depth, random_state=SEED).fit(xa, ya - pred)
        pred = pred + eta * tree.predict(xa)
        row = [round(float(r2_score(ya, pred)), 5)]
        for p, xo, yo in side:
            p += eta * tree.predict(xo)
            row.append(round(float(r2_score(yo, p)), 5))
        scores.append(row)
    return scores


reference = {
    "carve": boost(x_train, y_train, 0.1, 60, 3, [(x_test, y_test)]),
    "deep": {str(eta): boost(x_train, y_train, eta, 300, 6, [(x_test, y_test)])[-1] for eta in (0.01, 0.03, 0.1, 0.3, 1.0)},
    "small": boost(x_train.iloc[:500], y_train.iloc[:500], 0.1, 600, 3, [(x_train.iloc[500:1000], y_train.iloc[500:1000]), (x_test, y_test)]),
}

# The lesson's numbers, all eight features.
pred = np.full(len(y_train), y_train.mean())
test_pred = np.full(len(y_test), y_train.mean())
hand = []
for _ in range(200):
    tree = DecisionTreeRegressor(max_depth=3, random_state=SEED).fit(x_train, y_train - pred)
    pred = pred + 0.1 * tree.predict(x_train)
    test_pred = test_pred + 0.1 * tree.predict(x_test)
    hand.append(round(float(r2_score(y_test, test_pred)), 4))
mean_pred = np.full(len(y_test), y_train.mean())

lesson = {
    "hand": hand,
    "baselineMae": round(float(mean_absolute_error(y_test, mean_pred)) * 100000),
    "stump": round(float(r2_score(y_test, DecisionTreeRegressor(max_depth=3, random_state=SEED).fit(x_train, y_train).predict(x_test))), 4),
}

out = {"train": pack(x_train, y_train), "test": pack(x_test, y_test), "reference": reference, "lesson": lesson}
target = Path(__file__).resolve().parent.parent / "src" / "data" / "boost.json"
target.write_text(json.dumps(out, separators=(",", ":")) + "\n")
print(f"wrote {target}")
print("carve, test R2 after 1, 10, 60:", reference["carve"][0][1], reference["carve"][9][1], reference["carve"][-1][1])
print("deep, 300 rounds (train, test):", reference["deep"])
small = np.array(reference["small"])
best_val = int(small[:, 1].argmax())
print(f"small: validation peaks at {best_val + 1} ({small[best_val, 1]:.3f}), test there {small[best_val, 2]:.3f}; test peak {small[:, 2].argmax() + 1} ({small[:, 2].max():.3f}); test at 600 {small[-1, 2]:.3f}")
print("lesson:", {k: v for k, v in lesson.items() if k != "hand"}, "hand 1/5/25/50/100/200:", [hand[i - 1] for i in (1, 5, 25, 50, 100, 200)])
