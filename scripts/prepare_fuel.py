"""Build src/data/fuel.json for level 01 from the course's FuelConsumption.csv.

Usage:
    python scripts/prepare_fuel.py path/to/FuelConsumption.csv

The source file is lesson 01 of github.com/Mahdi-rasooli/Machine_Learning.
A board with 1,067 pegs would be unreadable, so 24 cars are picked across the
range of engine sizes (one per size band; seed 32 gives a sample whose own best line, 38.0x + 124.8, sits close to the full-data fit) and every fourth one is held
out as a test car the player never sees while fitting.
"""

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd

SEED = 32
CARS = 24

source = Path(sys.argv[1])
frame = pd.read_csv(source)
frame = frame[["MAKE", "MODEL", "ENGINESIZE", "CO2EMISSIONS"]].dropna()

slope, intercept = np.polyfit(frame.ENGINESIZE, frame.CO2EMISSIONS, 1)

rng = np.random.default_rng(SEED)
frame = frame.sort_values("ENGINESIZE").reset_index(drop=True)
bands = np.array_split(frame.index.to_numpy(), CARS)
picked = frame.loc[[int(rng.choice(band)) for band in bands]].reset_index(drop=True)

cars = []
for at, row in picked.iterrows():
    cars.append(
        {
            "name": f"{row.MAKE.title()} {row.MODEL.title()}",
            "engine": float(row.ENGINESIZE),
            "co2": int(row.CO2EMISSIONS),
            "test": at % 4 == 2,
        }
    )

out = {
    "source": "Fuel consumption ratings 2014, Government of Canada open data",
    "rows": int(len(frame)),
    "fullFit": {"slope": round(float(slope), 2), "intercept": round(float(intercept), 2)},
    "cars": cars,
}
target = Path(__file__).resolve().parent.parent / "src" / "data" / "fuel.json"
target.write_text(json.dumps(out, indent=2) + "\n")
print(f"wrote {target}: {len(cars)} cars, full fit {slope:.2f}x + {intercept:.2f}")
