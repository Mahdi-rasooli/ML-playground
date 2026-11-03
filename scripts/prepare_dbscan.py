"""Build src/data/dbscan.json for level 14.

Usage:
    python scripts/prepare_dbscan.py path/to/weather-stations20140101-20141231.csv

As the lesson: 500 moons (make_moons, noise 0.05, random_state=0,
standardised), and the weather stations with a mean temperature, inside the
lesson's map (1,189). The level runs DBSCAN itself; this script stores
scikit-learn's labels for the lesson's settings so the browser can be checked
against them, k-means on the moons, and HDBSCAN's labels for the stations.
"""

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.cluster import DBSCAN, HDBSCAN, KMeans
from sklearn.datasets import make_moons
from sklearn.preprocessing import StandardScaler

EARTH_RADIUS_KM = 6371

X, y = make_moons(n_samples=500, noise=0.05, random_state=0)
X = StandardScaler().fit_transform(X)
db = DBSCAN(eps=0.3, min_samples=5).fit(X)
km = KMeans(n_clusters=2, n_init=12, random_state=0).fit(X)

pdf = pd.read_csv(Path(sys.argv[1]))
pdf = pdf[pd.notnull(pdf["Tm"])].reset_index(drop=True)
pdf = pdf[(pdf["Long"] > -140) & (pdf["Long"] < -50) & (pdf["Lat"] > 40) & (pdf["Lat"] < 65)].reset_index(drop=True)
coords = np.radians(pdf[["Lat", "Long"]].values)
loc = DBSCAN(eps=100 / EARTH_RADIUS_KM, min_samples=10, metric="haversine", algorithm="ball_tree").fit(coords)
hdb = HDBSCAN(min_cluster_size=15, min_samples=5, metric="haversine", copy=True).fit(coords)


def counts(labels):
    labels = np.asarray(labels)
    return {
        "clusters": int(len(set(labels)) - (1 if -1 in labels else 0)),
        "noise": int((labels == -1).sum()),
        "newfoundland": int(((pdf["Prov"] == "NL") & (labels != -1)).sum()),
        "north": int(((pdf["Lat"] > 55) & (labels != -1)).sum()),
    }


out = {
    "moons": {
        "points": np.round(X, 4).tolist(),
        "truth": y.tolist(),
        "dbscan": db.labels_.tolist(),
        "kmeans": km.labels_.tolist(),
    },
    "stations": {
        "lat": pdf["Lat"].round(3).tolist(),
        "long": pdf["Long"].round(3).tolist(),
        "prov": pdf["Prov"].tolist(),
        "temp": pdf["Tm"].round(1).tolist(),
        "dbscan": loc.labels_.tolist(),
        "hdbscan": hdb.labels_.tolist(),
        "counts": {"dbscan": counts(loc.labels_), "hdbscan": counts(hdb.labels_)},
        "newfoundland": int((pdf["Prov"] == "NL").sum()),
        "north": int((pdf["Lat"] > 55).sum()),
    },
}
target = Path(__file__).resolve().parent.parent / "src" / "data" / "dbscan.json"
target.write_text(json.dumps(out, separators=(",", ":")) + "\n")
core = np.zeros(len(X), bool)
core[db.core_sample_indices_] = True
print(f"wrote {target}")
print("moons, DBSCAN eps 0.3 / 5:", len(set(db.labels_)) - (1 if -1 in db.labels_ else 0), "clusters,", int((db.labels_ == -1).sum()), "noise,", int(core.sum()), "core")
print("stations:", len(pdf), out["stations"]["counts"], "NL", out["stations"]["newfoundland"], "north of 55", out["stations"]["north"])
print(pdf.assign(c=loc.labels_).groupby("c").agg(n=("Lat", "size"), t=("Tm", "mean")).round(1).T)
