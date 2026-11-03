"""Build src/data/twins.json for level 08.

Usage:
    python scripts/prepare_twins.py

Recreates the made-up dataset from lesson 08's third experiment exactly:
40 points uniform on 0..10 (NumPy default_rng(0)), labelled 1 above 5, with
three labels flipped, plus five extra points at x = 30..40, all labelled 1.
The reference boundaries from scikit-learn are stored so the level's own
fits can be checked against them.
"""

import json
from pathlib import Path

import numpy as np
from sklearn.linear_model import LinearRegression, LogisticRegression

rng = np.random.default_rng(0)
x_toy = rng.uniform(0, 10, 40)
y_toy = (x_toy > 5).astype(int)
flipped = rng.choice(40, 3, replace=False)
y_toy[flipped] = 1 - y_toy[flipped]
x_extra = np.array([30, 32, 35, 38, 40], dtype=float)


def boundaries(x, y):
    line = LinearRegression().fit(x.reshape(-1, 1), y)
    curve = LogisticRegression(C=1e10).fit(x.reshape(-1, 1), y)
    return float((0.5 - line.intercept_) / line.coef_[0]), float(-curve.intercept_[0] / curve.coef_[0, 0])


before = boundaries(x_toy, y_toy)
after = boundaries(np.concatenate([x_toy, x_extra]), np.concatenate([y_toy, np.ones(5, dtype=int)]))

out = {
    "points": [{"x": round(float(x), 4), "y": int(y)} for x, y in zip(x_toy, y_toy)],
    "extra": [float(x) for x in x_extra],
    "reference": {"before": [round(v, 3) for v in before], "after": [round(v, 3) for v in after]},
}
target = Path(__file__).resolve().parent.parent / "src" / "data" / "twins.json"
target.write_text(json.dumps(out) + "\n")
print(f"wrote {target}: linear {before[0]:.2f} -> {after[0]:.2f}, logistic {before[1]:.2f} -> {after[1]:.2f}")
