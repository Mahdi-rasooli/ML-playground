"""Build src/data/churn.json for level 07 from the course's ChurnData.csv.

Usage:
    python scripts/prepare_churn.py path/to/ChurnData.csv

Same features, split (80/20, random_state=4), scaling and model as the
lesson: LogisticRegression(C=0.3) on seven standardised features. Stores
the 40 test customers' predicted probabilities for the threshold game, and
the 160 training customers' standardised tenure with their churn label for
the gradient-descent hill, which fits one feature by hand.
"""

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import log_loss
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler

FEATURES = ["tenure", "age", "address", "income", "ed", "employ", "equip"]

frame = pd.read_csv(Path(sys.argv[1]))
x = frame[FEATURES].to_numpy(dtype=float)
y = frame.churn.astype(int).to_numpy()
x_train, x_test, y_train, y_test = train_test_split(x, y, test_size=0.2, random_state=4)

scaler = StandardScaler().fit(x_train)
model = LogisticRegression(C=0.3).fit(scaler.transform(x_train), y_train)
p_test = model.predict_proba(scaler.transform(x_test))[:, 1]

for t in (0.5, 0.3, 0.2):
    flagged = p_test >= t
    print(f"threshold {t}: caught {int((flagged & (y_test == 1)).sum())} of {int(y_test.sum())}, false alarms {int((flagged & (y_test == 0)).sum())}")
print("test accuracy", round(model.score(scaler.transform(x_test), y_test), 3), "log loss", round(log_loss(y_test, p_test), 3))

tenure = (x_train[:, 0] - scaler.mean_[0]) / scaler.scale_[0]
one = LogisticRegression(C=1e6).fit(tenure.reshape(-1, 1), y_train)
print("one-feature optimum w, b:", one.coef_[0][0].round(4), one.intercept_[0].round(4))

out = {
    "source": "Telecom customer churn records (ChurnData.csv), as supplied with the course",
    "test": [{"p": round(float(p), 4), "churn": int(c)} for p, c in zip(p_test, y_test)],
    "hill": {
        "x": [round(float(v), 4) for v in tenure],
        "y": [int(v) for v in y_train],
        "tenureMean": round(float(scaler.mean_[0]), 3),
        "tenureScale": round(float(scaler.scale_[0]), 3),
        "best": {"w": round(float(one.coef_[0][0]), 4), "b": round(float(one.intercept_[0]), 4)},
    },
    "weights": {name: round(float(np.exp(w)), 3) for name, w in zip(FEATURES, model.coef_[0])},
}
target = Path(__file__).resolve().parent.parent / "src" / "data" / "churn.json"
target.write_text(json.dumps(out) + "\n")
print("odds multipliers", out["weights"])
