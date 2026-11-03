"""Build src/data/kmeans.json for level 12.

Usage:
    python scripts/prepare_kmeans.py path/to/Cust_Segmentation.csv

Replays the lesson's notebook in order from np.random.seed(0), so every
number matches it: make_blobs with 5,000 points around four centres, k-means
with k = 4 and k = 3, then the 850 customers (Address dropped, missing values
filled with 0, standardised) with k = 3.

The level's table shows the first 1,000 of the generated points. For those it
stores scikit-learn's best clustering for every k from 1 to 8 (k-means++, 12
restarts), and one starting position, found by searching random starts, from
which plain k-means gets stuck in a worse grouping.
"""

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.datasets import make_blobs
from sklearn.preprocessing import StandardScaler

TRUE_CENTRES = [[4, 4], [-2, -1], [2, -3], [1, 1]]
np.random.seed(0)
X, y = make_blobs(n_samples=5000, centers=TRUE_CENTRES, cluster_std=0.9)
k4 = KMeans(init="k-means++", n_clusters=4, n_init=12).fit(X)
k3 = KMeans(init="k-means++", n_clusters=3, n_init=12).fit(X)

frame = pd.read_csv(Path(sys.argv[1]))
df = frame.drop("Address", axis=1)
missing = df["Defaulted"].isna().to_numpy()
values = np.nan_to_num(df.values[:, 1:].astype(float))
scaled = StandardScaler().fit_transform(values)
customers = KMeans(init="k-means++", n_clusters=3, n_init=12).fit(scaled)
features = list(df.columns[1:])

table = X[:1000]
best = []
for k in range(1, 9):
    fit = KMeans(n_clusters=k, n_init=12, random_state=0).fit(table)
    best.append({"k": k, "inertia": round(float(fit.inertia_), 2), "centres": np.round(fit.cluster_centers_, 4).tolist()})

stuck_start = [[1.5, -4.1], [5.3, 4.0], [-0.5, 1.2], [2.5, -3.5]]
stuck = KMeans(n_clusters=4, init=np.array(stuck_start), n_init=1, algorithm="lloyd").fit(table)

# Profiled the lesson's way: means in the original units, skipping the blanks.
profile = df[features].assign(cluster=customers.labels_).groupby("cluster").mean()
out = {
    "points": [[round(float(a), 3), round(float(b), 3), int(g)] for (a, b), g in zip(table, y[:1000])],
    "trueCentres": TRUE_CENTRES,
    "lesson": {
        "k4": np.round(k4.cluster_centers_, 3).tolist(),
        "k3": np.round(k3.cluster_centers_, 3).tolist(),
        "worstMiss": round(float(max(min(np.linalg.norm(c - t) for c in k4.cluster_centers_) for t in np.array(TRUE_CENTRES))), 3),
    },
    "best": best,
    "stuck": {"start": stuck_start, "inertia": round(float(stuck.inertia_), 2), "centres": np.round(stuck.cluster_centers_, 3).tolist()},
    "customers": {
        "features": features,
        "rows": [[round(float(v), 3) for v in row] for row in values],
        "missing": [i for i, m in enumerate(missing) if m],
        "labels": customers.labels_.tolist(),
        "profile": {str(c): {f: round(float(profile.loc[c, f]), 2) for f in features} for c in profile.index},
    },
}
target = Path(__file__).resolve().parent.parent / "src" / "data" / "kmeans.json"
target.write_text(json.dumps(out, separators=(",", ":")) + "\n")
print(f"wrote {target}")
print("k=4 centres:", out["lesson"]["k4"], "worst miss", out["lesson"]["worstMiss"])
print("k=3 centres:", out["lesson"]["k3"])
print("customers per cluster:", np.bincount(customers.labels_).tolist())
print(profile[["Age", "Income", "Years Employed", "DebtIncomeRatio", "Defaulted"]].round(2))
print("best inertia by k:", [b["inertia"] for b in best], "stuck:", out["stuck"]["inertia"])
