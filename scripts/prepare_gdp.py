"""Build src/data/gdp.json for level 04 from the course's china_gdp.csv.

Usage:
    python scripts/prepare_gdp.py path/to/china_gdp.csv

Keeps all 55 years (1960-2014) and stores GDP in trillions of US dollars, so
the level can show real amounts. The lesson fits a curve to GDP divided by
its 2014 value; the level does the same where it says so.
"""

import json
import sys
from pathlib import Path

import pandas as pd

source = Path(sys.argv[1])
frame = pd.read_csv(source)

out = {
    "source": "China GDP 1960-2014, World Bank world development indicators",
    "years": [int(year) for year in frame.Year],
    "gdp": [round(float(value) / 1e12, 5) for value in frame.Value],
}
target = Path(__file__).resolve().parent.parent / "src" / "data" / "gdp.json"
target.write_text(json.dumps(out) + "\n")
print(f"wrote {target}: {len(out['years'])} years, last {out['gdp'][-1]} trillion")
