
/** A random set in random order, with `perPole` statements for each pole of each axis so the scoring stays balanced. */
export function drawQuestions(questions, perPole) {
  const all = [...questions], taken = {};
  for (let k = all.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [all[k], all[j]] = [all[j], all[k]]; }
  return all.filter((q) => (taken[q.axis + q.toward] = (taken[q.axis + q.toward] ?? 0) + 1) <= perPole);
}

/** answers[i] = 0..1 agreement for questions[i] (undefined = skipped). Returns {axisId: 0..100 toward right pole}. */
export function scoreAxes(axes, questions, answers) {
  const sum = {}, n = {};
  questions.forEach((q, i) => {
    const a = answers[i];
    if (a === undefined) return;
    sum[q.axis] = (sum[q.axis] ?? 0) + (q.toward === 'right' ? a : 1 - a);
    n[q.axis] = (n[q.axis] ?? 0) + 1;
  });
  return Object.fromEntries(axes.map(({ id }) => [id, n[id] ? Math.round((100 * sum[id]) / n[id]) : 50]));
}

/** 100 = identical, 0 = every axis at opposite extremes. Based on root-mean-square distance. */
export function similarity(u, t) {
  const keys = Object.keys(u);
  const ms = keys.reduce((s, k) => s + ((u[k] - t[k]) / 100) ** 2, 0) / keys.length;
  return Math.round(100 * (1 - Math.sqrt(ms)));
}

const clamp = (v) => Math.max(0, Math.min(100, v)); // a religion bonus can push a score past either end

/** `bonus(religion)` nudges same-faith entities up and other faiths down (see religionBonus in data.js). */
export function rankProfiles(user, profiles, bonus = () => 0) {
  return profiles
    .map((p) => ({ ...p, score: clamp(similarity(user, p.vector) + bonus(p.religion)) }))
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
}

/**
 * Several people's rankings of the same items as one: each item gets `scores` (one per ranking) and `score`, the lowest
 * of them, so only items close to everyone come first.
 */
export function together(first, ...rest) {
  const others = rest.map((list) => new Map(list.map((x) => [x.slug, x.score]))), sum = (x) => x.scores.reduce((a, b) => a + b);
  return first.map((x) => { const scores = [x.score, ...others.map((o) => o.get(x.slug))]; return { ...x, scores, score: Math.min(...scores) }; })
    .sort((a, b) => b.score - a.score || sum(b) - sum(a) || a.name.localeCompare(b.name));
}

export function intensity(value) {
  const d = Math.abs(value - 50);
  return d < 8 ? 'Balanced' : d < 23 ? 'Leaning' : d < 38 ? 'Strong' : 'Very strong';
}

export const DIMENSIONS = [
  ['Politically', ['state', 'auth', 'rule', 'force', 'praxis']],
  ['Economically', ['econ', 'equality', 'eco', 'tech']],
  ['Socially', ['social', 'faith', 'piety', 'world', 'identity']],
];

/**
 * For each dimension, the item closest to the user on just those axes, skipping `exclude` (the overall
 * top match) and items already picked, so the three cards differ. Returns [{ dim, item, score }].
 */
export function alsoClose(user, items, exclude, bonus = () => 0) {
  const picked = new Set([exclude]);
  return DIMENSIONS.map(([dim, keys]) => {
    const u = Object.fromEntries(keys.map((k) => [k, user[k]]));
    let best = null;
    for (const item of items) {
      if (picked.has(item)) continue;
      const score = similarity(u, item.vector) + bonus(item.religion);
      if (!best || score > best.score) best = { dim, item, score };
    }
    if (best) picked.add(best.item);
    return best && { ...best, score: clamp(best.score) };
  }).filter(Boolean);
}

/**
 * Collective ↔ Individual, computed from existing axes (0 = collective, 100 = individual):
 * liberty over order, civic over ethnic identity, global over national, local over central power.
 */
/** Secular ↔ Religious, 0 = secular: the mean of Piety (personal) and Theocracy (the state). */
export const religiosity = (v) => Math.round((v.piety + v.faith) / 2);

export const individualism = (v) => Math.round(100 - (v.auth + v.identity + v.world + v.state) / 4);
