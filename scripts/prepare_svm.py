"""Build src/data/svm.json for level 11.

Usage:
    python scripts/prepare_svm.py path/to/cell_samples.csv

Two made-up sets for the machines, seeded so they never change:
- towns: two separable clusters of 14 houses for the road builder, with the
  hard-margin linear SVM's road width for reference;
- rings: an inner ring and an outer ring that no straight line separates,
  for the kernel lift.
And the lesson's real result on the biopsy data (rows with BareNuc "?"
dropped, split 80/20 with random_state=4, no scaling): test accuracy and
confusion matrices for an RBF-kernel and a linear-kernel SVM.
"""

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.metrics import confusion_matrix
from sklearn.model_selection import train_test_split
from sklearn.svm import SVC

rng = np.random.default_rng(11)
a = rng.normal([3.2, 3.4], [0.9, 0.8], (14, 2))
b = rng.normal([6.8, 6.4], [0.9, 0.9], (14, 2))
towns = [{"x": round(float(x), 3), "y": round(float(y), 3), "town": 0} for x, y in a] + [{"x": round(float(x), 3), "y": round(float(y), 3), "town": 1} for x, y in b]
xy = np.array([[t["x"], t["y"]] for t in towns])
labels = np.array([t["town"] for t in towns])
hard = SVC(kernel="linear", C=1e6).fit(xy, labels)
width = 2 / np.linalg.norm(hard.coef_[0])

angle = rng.uniform(0, 2 * np.pi, 60)
radius = np.concatenate([rng.uniform(0.2, 1.0, 30), rng.uniform(1.6, 2.2, 30)])
rings = [{"x": round(float(r * np.cos(t)), 3), "y": round(float(r * np.sin(t)), 3), "ring": int(i >= 30)} for i, (r, t) in enumerate(zip(radius, angle))]

frame = pd.read_csv(Path(sys.argv[1]))
frame = frame[frame.BareNuc != "?"].copy()
frame["BareNuc"] = frame.BareNuc.astype(int)
features = ["Clump", "UnifSize", "UnifShape", "MargAdh", "SingEpiSize", "BareNuc", "BlandChrom", "NormNucl", "Mit"]
x_train, x_test, y_train, y_test = train_test_split(frame[features], frame.Class, test_size=0.2, random_state=4)
cells = {}
for kernel in ("rbf", "linear"):
    model = SVC(kernel=kernel).fit(x_train, y_train)
    pred = model.predict(x_test)
    cm = confusion_matrix(y_test, pred, labels=[2, 4])
    cells[kernel] = {"accuracy": round(float((pred == y_test).mean()), 4), "matrix": cm.tolist(), "supportVectors": int(model.n_support_.sum())}
cells["baseline"] = round(float((y_test == 2).mean()), 4)
cells["test"] = int(len(y_test))

out = {"towns": towns, "townsWidth": round(float(width), 4), "rings": rings, "cells": cells}
target = Path(__file__).resolve().parent.parent / "src" / "data" / "svm.json"
target.write_text(json.dumps(out) + "\n")
print(f"wrote {target}: widest road {width:.3f}, support vectors {hard.n_support_.sum()}")
print(json.dumps(cells))
