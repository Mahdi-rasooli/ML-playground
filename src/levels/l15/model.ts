import data from "../../data/movies.json";

export const GENRES: string[] = data.genres;
export const IDF: number[] = data.idf;
export const TITLES = data.titles.split("\n");
export const YEARS = data.years;
export const MASKS = data.masks;
export const RATINGS = data.ratings;
export const N_MOVIES = TITLES.length;
export const LESSON_USER: Rated[] = data.user;
export const LESSON_TOP20: number[] = data.lessonTop20;
export const CRATE: number[] = data.crate;

export interface Rated {
  movie: number;
  rating: number;
}

export const genresOf = (movie: number) => GENRES.filter((_, g) => MASKS[movie] & (1 << g));
export const label = (movie: number) => `${TITLES[movie]}${YEARS[movie] ? ` (${YEARS[movie]})` : ""}`;

/**
 * The user profile: the genre vectors of the rated movies, each weighted by
 * how far its rating sits from the user's average. With `centre` off, the raw
 * ratings are used, so every rated genre gets pushed up.
 */
export function profileOf(rated: Rated[], centre = true, fixedMean?: number) {
  const mean = fixedMean ?? (rated.length ? rated.reduce((s, r) => s + r.rating, 0) / rated.length : 0);
  const weights = GENRES.map(() => 0);
  for (const { movie, rating } of rated) for (let g = 0; g < GENRES.length; g += 1) if (MASKS[movie] & (1 << g)) weights[g] += centre ? rating - mean : rating;
  return { weights, mean };
}

export interface Scored {
  movie: number;
  score: number;
}

/**
 * Cosine similarity between every movie's genre vector and the profile, both
 * multiplied by the IDF weights (or not). Movies with the same genres get the
 * same score, so it is worked out once per genre combination. Ties go to the
 * movie with more ratings, as in the lesson.
 */
export function recommend(weights: number[], exclude: Set<number>, useIdf = true, count = 20): Scored[] {
  const w = weights.map((v, g) => (useIdf ? v * IDF[g] : v));
  const norm = Math.hypot(...w);
  if (norm === 0) return [];
  const byMask = new Map<number, number>();
  const scoreOf = (mask: number) => {
    const known = byMask.get(mask);
    if (known !== undefined) return known;
    let dot = 0;
    let len = 0;
    for (let g = 0; g < GENRES.length; g += 1) {
      if (!(mask & (1 << g))) continue;
      const m = useIdf ? IDF[g] : 1;
      dot += m * w[g];
      len += m * m;
    }
    const score = len ? dot / (Math.sqrt(len) * norm) : 0;
    byMask.set(mask, score);
    return score;
  };
  const all: Scored[] = [];
  for (let i = 0; i < N_MOVIES; i += 1) if (!exclude.has(i)) all.push({ movie: i, score: scoreOf(MASKS[i]) });
  all.sort((a, b) => b.score - a.score || RATINGS[b.movie] - RATINGS[a.movie] || a.movie - b.movie);
  return all.slice(0, count);
}

export function search(query: string, limit = 8) {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const out: number[] = [];
  const hits: number[] = [];
  for (let i = 0; i < N_MOVIES; i += 1) if (TITLES[i].toLowerCase().includes(q)) hits.push(i);
  hits.sort((a, b) => RATINGS[b] - RATINGS[a]);
  for (const i of hits.slice(0, limit)) out.push(i);
  return out;
}
