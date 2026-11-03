"""Build src/data/hier.json for level 13.

Usage:
    python scripts/prepare_hier.py path/to/cars_clus.csv

As the lesson: 50 generated points (make_blobs, random_state=0) scaled to
0-1 the way the notebook does before its dendrograms, and the 117 vehicles
left after dropping rows with missing values, eight specifications scaled
with MinMaxScaler. The level builds the trees itself; this script also
stores SciPy's merge heights for every linkage, and scikit-learn's six
vehicle clusters, so the browser's trees can be checked against them.
"""

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from scipy.cluster import hierarchy
from scipy.spatial.distance import pdist
from sklearn.cluster import AgglomerativeClustering
from sklearn.datasets import make_blobs
from sklearn.metrics.pairwise import euclidean_distances
from sklearn.preprocessing import MinMaxScaler

X1, y1 = make_blobs(n_samples=50, centers=[[4, 4], [-2, -1], [1, 1], [10, 4]], cluster_std=0.9, random_state=0)
scaled = (X1 - X1.min(axis=0)) / (X1.max(axis=0) - X1.min(axis=0))
heights = {}
for method in ("single", "complete", "average", "ward"):
    Z = hierarchy.linkage(scaled if method == "ward" else pdist(scaled), method)
    heights[method] = np.round(Z[:, 2], 5).tolist()
four = hierarchy.fcluster(hierarchy.linkage(pdist(scaled), "complete"), 4, "maxclust")
matched = sum(pd.crosstab(y1, four).max(axis=1))

cars = pd.read_csv(Path(sys.argv[1]))
numeric = ["sales", "resale", "type", "price", "engine_s", "horsepow", "wheelbas", "width", "length", "curb_wgt", "fuel_cap", "mpg", "lnsales"]
cars[numeric] = cars[numeric].apply(pd.to_numeric, errors="coerce")
cars = cars.dropna().reset_index(drop=True)
features = ["engine_s", "horsepow", "wheelbas", "width", "length", "curb_wgt", "fuel_cap", "mpg"]
matrix = MinMaxScaler().fit_transform(cars[features].values)
dist = euclidean_distances(matrix, matrix)
labels = AgglomerativeClustering(n_clusters=6, linkage="complete", metric="precomputed").fit(dist).labels_
car_heights = np.round(hierarchy.linkage(pdist(matrix), "complete")[:, 2], 5).tolist()

out = {
    "blobs": {"points": np.round(scaled, 5).tolist(), "groups": y1.tolist(), "heights": heights, "matchedAtFour": int(matched)},
    "cars": {
        "features": features,
        "scaled": np.round(matrix, 5).tolist(),
        "name": [f"{m} {n}" for m, n in zip(cars["manufact"], cars["model"])],
        "truck": cars["type"].astype(int).tolist(),
        "price": cars["price"].round(2).tolist(),
        "horsepower": cars["horsepow"].round(0).astype(int).tolist(),
        "mpg": cars["mpg"].round(1).tolist(),
        "engine": cars["engine_s"].round(1).tolist(),
        "labels": labels.tolist(),
        "heights": car_heights,
    },
}
target = Path(__file__).resolve().parent.parent / "src" / "data" / "hier.json"
target.write_text(json.dumps(out, separators=(",", ":")) + "\n")
print(f"wrote {target}")
print("complete-linkage, last merges:", heights["complete"][-4:], "points with their true group at 4 clusters:", matched)
cars["cluster"] = labels
print(cars.groupby(["cluster", "type"]).size())
print(cars[cars.type == 0].groupby("cluster")[["horsepow", "engine_s", "mpg", "price"]].mean().round(1))
