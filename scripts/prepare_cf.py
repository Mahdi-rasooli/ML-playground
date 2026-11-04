"""Build src/data/cf.json for level 16.

Usage:
    python scripts/prepare_cf.py path/to/lesson-15/data

User-user collaborative filtering as in lesson 16, for the lesson's input
user. It stores every user who rated at least 3 of the 5 input movies, with
their ratings on those 5 and their average rating over all their ratings
(enough for the level to compute every similarity itself), the 50 neighbours
the lesson chooses, and the top 10 recommendations with each neighbour's
rating of them. The neighbours' full rating histories run to hundreds of
thousands of ratings, so recommendations are not recomputed in the browser.
"""

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd

DATA = Path(sys.argv[1])
CONTENT = json.loads((Path(__file__).resolve().parent.parent / "src" / "data" / "movies.json").read_text())
movies = pd.read_csv(DATA / "movies.csv")
ratings = pd.read_csv(DATA / "ratings_sample.csv.gz").drop(columns="timestamp")
movies["year"] = pd.to_numeric(movies["title"].str.extract(r"\((\d{4})\)", expand=False), errors="coerce").astype("Int64")
movies["title"] = movies["title"].str.replace(r"\(\d{4}\)", "", regex=True).str.strip()
lookup = movies[["movieId", "title"]].assign(key=movies["title"].str.lower()).drop_duplicates(subset="key").set_index("key")
user = [("Breakfast Club, The", 5), ("Toy Story", 3.5), ("Jumanji", 2), ("Pulp Fiction", 5), ("Akira", 4.5)]
input_ids = [int(lookup.loc[t.lower(), "movieId"]) for t, _ in user]
input_ratings = pd.Series([r for _, r in user], index=input_ids)

subset = ratings[ratings["movieId"].isin(input_ids)]
common = subset.groupby("userId").size().sort_values(ascending=False, kind="stable")
candidates = common[common >= 3].index
subset = subset[subset["userId"].isin(candidates)]
matrix = subset.pivot(index="userId", columns="movieId", values="rating").reindex(columns=input_ids)
with np.errstate(divide="ignore", invalid="ignore"):
    pearson = matrix.corrwith(input_ratings, axis=1).dropna()
n_common = matrix.notna().sum(axis=1).loc[pearson.index]
GAMMA = len(input_ids)
similarity = pearson * np.minimum(n_common, GAMMA) / GAMMA
top = similarity[similarity > 0].nlargest(50)

means = ratings.groupby("userId")["rating"].mean()
neighbour_ratings = ratings[ratings["userId"].isin(top.index)].merge(means.rename("mean"), left_on="userId", right_index=True)
neighbour_ratings["weighted"] = top.reindex(neighbour_ratings["userId"]).values * (neighbour_ratings["rating"] - neighbour_ratings["mean"])
agg = neighbour_ratings.groupby("movieId").agg(w=("weighted", "sum"), n=("userId", "count"))
agg["s"] = neighbour_ratings.assign(a=top.reindex(neighbour_ratings["userId"]).values).groupby("movieId")["a"].sum()
agg["score"] = input_ratings.mean() + agg["w"] / agg["s"]
agg = agg[(agg["n"] >= 10) & (~agg.index.isin(input_ids))].sort_values(["score", "n"], ascending=False)
top10 = agg.head(10)

users = matrix.loc[candidates]
row_of = {u: i for i, u in enumerate(users.index)}

# Three rounds of the twin game, each four real users, chosen by rule so the
# choice is reproducible. Round 1: the closest match rates everything lower
# than the input user but in the same order. Round 2: a user who shares only
# three movies and correlates perfectly, against one who shares all five.
# Round 3: four users who share all five, spread across the range.
full = similarity[n_common == 5]
five = users.loc[full.index]
offset = (input_ratings.values - five.values).mean(axis=1)
harsh = full[(full > 0.95) & (offset >= 0.75)].sort_values(ascending=False).index[0]
gap = pd.Series(np.abs(five.values - input_ratings.values).mean(axis=1), index=full.index)
close_numbers = gap[full < 0.5].idxmin()
middling = full[(full > 0.4) & (full < 0.7)].index[:2]
three_perfect = similarity[(n_common == 3) & (pearson > 0.9999)].index[0]
strong = full[(full > 0.8) & (full < 0.9)].index[0]
others = full[(full > 0.2) & (full < 0.5)].index[:2]
spread = [full[(full > lo) & (full < hi)].index[3] for lo, hi in ((0.9, 0.97), (0.6, 0.75), (0.1, 0.3), (-0.6, -0.2))]
rounds = [
    [harsh, close_numbers, *middling],
    [three_perfect, strong, *others],
    spread,
]
order = np.random.default_rng(16)
rounds = [[row_of[u] for u in order.permutation(r)] for r in rounds]
out = {
    "input": [{"title": t, "rating": r, "movieId": mid} for (t, r), mid in zip(user, input_ids)],
    "users": {
        "id": [int(u) for u in users.index],
        "ratings": [[None if pd.isna(v) else float(v) for v in row] for row in users.values],
        "mean": [round(float(means[u]), 4) for u in users.index],
    },
    "rounds": rounds,
    "neighbours": [int(u) for u in top.index],
    "similarities": [round(float(v), 5) for v in top.values],
    "recommendations": [
        {
            "title": movies.set_index("movieId").loc[mid, "title"],
            "year": int(movies.set_index("movieId").loc[mid, "year"]),
            "score": round(float(row["score"]), 3),
            "neighbours": int(row["n"]),
            "ratings": [[int(u), float(r)] for u, r in neighbour_ratings[neighbour_ratings["movieId"] == mid][["userId", "rating"]].values],
        }
        for mid, row in top10.iterrows()
    ],
    # Lesson 15's content-based top 20 for the same user, from movies.json (run prepare_movies.py first).
    "contentTop20": [CONTENT["titles"].split("\n")[i] for i in CONTENT["lessonTop20"]],
    "counts": {"anyShared": int(len(common)), "candidates": int(len(candidates)), "defined": int(len(pearson)), "allFive": int((common == 5).sum()), "extremes": int((pearson.abs() > 0.9999).sum())},
}
target = Path(__file__).resolve().parent.parent / "src" / "data" / "cf.json"
target.write_text(json.dumps(out, separators=(",", ":"), ensure_ascii=False) + "\n")
print(f"wrote {target}")
print(out["counts"], "neighbours sharing all five:", int((n_common.loc[top.index] == 5).sum()))
print([(r["title"], r["score"], r["neighbours"]) for r in out["recommendations"]])
