"""Build src/data/movies.json for levels 15 and 16.

Usage:
    python scripts/prepare_movies.py path/to/lesson-15/data

Reads movies.csv and ratings_sample.csv.gz from the lesson's data folder and
stores every one of the 34,208 movies (title, year, genres as a bit mask, and
its number of ratings, used only to break ties), the 19 genres and their
smoothed IDF weights computed over all movies as in the lesson, and the
lesson's five-movie user. It also checks the lesson's content-based top 20,
so the level can be verified against it.
"""

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.preprocessing import MultiLabelBinarizer

DATA = Path(sys.argv[1])
movies = pd.read_csv(DATA / "movies.csv")
ratings = pd.read_csv(DATA / "ratings_sample.csv.gz")
movies["year"] = pd.to_numeric(movies["title"].str.extract(r"\((\d{4})\)", expand=False), errors="coerce").astype("Int64")
movies["title"] = movies["title"].str.replace(r"\(\d{4}\)", "", regex=True).str.strip()
movies["genres"] = movies["genres"].str.split("|")
mlb = MultiLabelBinarizer()
table = pd.DataFrame(mlb.fit_transform(movies["genres"]), columns=mlb.classes_, index=movies["movieId"]).drop(columns="(no genres listed)", errors="ignore")
genres = table.columns.tolist()
idf = np.log((1 + len(table)) / (1 + table.sum(axis=0))) + 1
popularity = ratings.groupby("movieId").size().reindex(movies["movieId"]).fillna(0).astype(int)

masks = (table.values * (1 << np.arange(len(genres)))).sum(axis=1).astype(int)

lookup = movies[["movieId", "title"]].assign(key=movies["title"].str.lower()).drop_duplicates(subset="key").set_index("key")
user = [("Breakfast Club, The", 5), ("Toy Story", 3.5), ("Jumanji", 2), ("Pulp Fiction", 5), ("Akira", 4.5)]
index_of = {mid: i for i, mid in enumerate(movies["movieId"])}
user_rows = [index_of[int(lookup.loc[t.lower(), "movieId"])] for t, _ in user]
rates = np.array([r for _, r in user])
profile = table.iloc[user_rows].T.dot(rates - rates.mean())
scores = pd.Series(cosine_similarity((table * idf).values, (profile * idf).values.reshape(1, -1)).ravel(), index=range(len(table)))
scores = scores.drop(user_rows)
ranked = pd.DataFrame({"score": scores, "n": popularity.values[scores.index]}).sort_values(["score", "n"], ascending=False)
top20 = ranked.head(20).index.tolist()

# The crate of movies a player can rate: the most-rated movies, so most people know them.
crate = popularity.reset_index(drop=True).sort_values(ascending=False, kind="stable").head(48).index.tolist()

out = {
    "genres": genres,
    "idf": [round(float(v), 5) for v in idf],
    "titles": "\n".join(movies["title"]),
    "years": [int(y) if pd.notna(y) else 0 for y in movies["year"]],
    "masks": masks.tolist(),
    "ratings": popularity.tolist(),
    "user": [{"movie": row, "rating": r} for row, (_, r) in zip(user_rows, user)],
    "lessonTop20": top20,
    "lessonTopScore": round(float(ranked.iloc[0]["score"]), 4),
    "crate": crate,
}
target = Path(__file__).resolve().parent.parent / "src" / "data" / "movies.json"
target.write_text(json.dumps(out, separators=(",", ":"), ensure_ascii=False) + "\n")
print(f"wrote {target}: {len(movies)} movies, {len(genres)} genres")
print("profile:", {g: float(v) for g, v in profile.items() if v})
print("idf range:", round(float(idf.min()), 2), round(float(idf.max()), 2))
print("top 20:", [movies["title"][i] for i in top20])
print("tied at the top:", int((ranked["score"] == ranked.iloc[0]["score"]).sum()))
