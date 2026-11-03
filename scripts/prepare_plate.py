"""Build src/data/plate.json for level 02 from the course's FuelConsumption.csv.

Usage:
    python scripts/prepare_plate.py path/to/FuelConsumption.csv

Level 02 fits a plate over two features, engine size and combined fuel use.

The board holds petrol cars only (fuel types X and Z). For them CO2 is almost
exactly 23 g/km per L/100 km, because the ratings are calculated from the
measured fuel use and a litre of petrol makes about 2.3 kg of CO2, so the
plate fits them almost perfectly and engine size stops mattering.

A mystery batch then mixes three petrol cars with three ethanol (E) and two
diesel (D) cars. Those burn fuels with different carbon content, so they sit
far below and above the plate; finding them is the level's last round.
"""

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd

SEED = 5
BOARD = 29

source = Path(sys.argv[1])
frame = pd.read_csv(source)
frame = frame[["MAKE", "MODEL", "ENGINESIZE", "FUELCONSUMPTION_COMB", "FUELTYPE", "CO2EMISSIONS"]].dropna()

rng = np.random.default_rng(SEED)


def spread(rows, count):
    rows = rows.sort_values("ENGINESIZE").reset_index(drop=True)
    bands = np.array_split(rows.index.to_numpy(), count)
    return rows.loc[[int(rng.choice(band)) for band in bands]].reset_index(drop=True)


petrol = frame[frame.FUELTYPE.isin(["X", "Z"])]
board = spread(petrol, BOARD)
ethanol = spread(frame[frame.FUELTYPE == "E"], 3)
diesel = spread(frame[frame.FUELTYPE == "D"], 2)

roles = []
for at, row in board.iterrows():
    group = at % 9
    role = "mystery" if group == 4 else "test" if group in (1, 6) else "train"
    roles.append((row, role))
roles += [(row, "mystery") for _, row in ethanol.iterrows()]
roles += [(row, "mystery") for _, row in diesel.iterrows()]

FUELS = {"X": "petrol", "Z": "premium petrol", "E": "ethanol (E85)", "D": "diesel"}
out = {
    "source": "Fuel consumption ratings 2014, Government of Canada open data",
    "rows": int(len(frame)),
    "cars": [
        {
            "name": f"{row.MAKE.title()} {row.MODEL.title()}",
            "engine": float(row.ENGINESIZE),
            "fuel": float(row.FUELCONSUMPTION_COMB),
            "fuelType": FUELS[row.FUELTYPE],
            "co2": int(row.CO2EMISSIONS),
            "role": role,
        }
        for row, role in roles
    ],
}
target = Path(__file__).resolve().parent.parent / "src" / "data" / "plate.json"
target.write_text(json.dumps(out, indent=2) + "\n")
counts = {role: sum(1 for car in out["cars"] if car["role"] == role) for role in ("train", "test", "mystery")}
print(f"wrote {target}: {counts}")
