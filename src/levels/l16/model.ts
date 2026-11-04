import data from "../../data/cf.json";

export const INPUT = data.input;
export const INPUT_RATINGS = INPUT.map((m) => m.rating);
export const USERS = data.users;
export const N_USERS = USERS.id.length;
export const ROUNDS: number[][] = data.rounds;
export const LESSON_NEIGHBOURS: number[] = data.neighbours;
export const RECOMMENDATIONS = data.recommendations;
export const CONTENT_TOP20: string[] = data.contentTop20;
export const COUNTS = data.counts;
export const GAMMA = INPUT.length;
export const K_NEIGHBOURS = 50;
export const MIN_COMMON = 3;

export const SHORT = ["Breakfast Club", "Toy Story", "Jumanji", "Pulp Fiction", "Akira"];

/** Pearson correlation over the movies both have rated; null when either side doesn't vary. */
export function pearson(a: Array<number | null>, b: Array<number | null>, use: boolean[] = a.map(() => true)) {
  const pairs: [number, number][] = [];
  a.forEach((x, i) => {
    const y = b[i];
    if (use[i] && x !== null && y !== null) pairs.push([x, y]);
  });
  const n = pairs.length;
  if (n < 2) return { r: null, n };
  const mx = pairs.reduce((s, p) => s + p[0], 0) / n;
  const my = pairs.reduce((s, p) => s + p[1], 0) / n;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (const [x, y] of pairs) {
    sxy += (x - mx) * (y - my);
    sxx += (x - mx) ** 2;
    syy += (y - my) ** 2;
  }
  if (sxx === 0 || syy === 0) return { r: null, n };
  return { r: sxy / Math.sqrt(sxx * syy), n };
}

/** The lesson's similarity: Pearson, scaled down when it rests on fewer than all five movies. */
export function similarity(user: number, use: boolean[] = INPUT.map(() => true)) {
  const known = use.filter(Boolean).length;
  const { r, n } = pearson(INPUT_RATINGS, USERS.ratings[user], use);
  if (r === null || n < MIN_COMMON) return null;
  // Rounded so that users with the same rating pattern tie exactly, whatever the last bit of the arithmetic.
  return Math.round(((r * Math.min(n, known)) / known) * 1e10) / 1e10;
}

/** Every candidate's similarity, and the 50 most similar with a positive one; ties go to the lower user id, as in pandas. */
export function neighbours(use: boolean[] = INPUT.map(() => true)) {
  const scored: { user: number; sim: number }[] = [];
  for (let u = 0; u < N_USERS; u += 1) {
    const sim = similarity(u, use);
    if (sim !== null) scored.push({ user: u, sim });
  }
  const top = scored
    .filter((s) => s.sim > 0)
    .sort((a, b) => b.sim - a.sim || USERS.id[a.user] - USERS.id[b.user])
    .slice(0, K_NEIGHBOURS);
  return { scored, top };
}

export const shared = (user: number) => USERS.ratings[user].filter((v) => v !== null).length;
