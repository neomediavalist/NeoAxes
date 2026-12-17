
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

/** A match score with the conflicts in `shared` (see weighStances in filters.js) added to the axes: no distance where both agree, the full distance where they don't. */
export function weighed(score, shared) {
  if (!shared) return score;
  const d = 1 - clamp(score) / 100;
  return Math.round(100 * (1 - Math.sqrt((d * d + shared.disagree) / (1 + shared.agree + shared.disagree))));
}

/** `bonus(religion)` nudges same-faith entities up and other faiths down (see religionBonus in data.js). */
export function rankProfiles(user, profiles, bonus = () => 0) {
  return profiles
    .map((p) => ({ ...p, score: clamp(similarity(user, p.vector) + bonus(p.religion)) }))
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
}

/**
 * Several people's rankings of the same items as one: each item gets `scores` (one per ranking) and `score`, the lowest
 * of them, so only items close to everyone come first. Items missing from someone's ranking (see filters.js) are left out.
 */
export function together(first, ...rest) {
  const others = rest.map((list) => new Map(list.map((x) => [x.slug, x.score]))), sum = (x) => x.scores.reduce((a, b) => a + b);
  return first.filter((x) => others.every((o) => o.has(x.slug))).map((x) => { const scores = [x.score, ...others.map((o) => o.get(x.slug))]; return { ...x, scores, score: Math.min(...scores) }; })
    .sort((a, b) => b.score - a.score || sum(b) - sum(a) || a.name.localeCompare(b.name));
}

export function intensity(value) {
  const d = Math.abs(value - 50);
  return d < 8 ? 'Balanced' : d < 23 ? 'Leaning' : d < 38 ? 'Strong' : 'Very strong';
}

/** What the compass says in words, from its own numbers and not a single axis: [['Economically', 'Strong · Market'], ['Socially', 'Balanced']]. */
export const compassWords = (v, issues) => [['Economically', rightness(v), 'Collective', 'Market'], ['Socially', conservatism(v, issues), 'Progressive', 'Conservative']]
  .map(([title, n, left, right]) => [title, intensity(n) === 'Balanced' ? 'Balanced' : `${intensity(n)} · ${n > 50 ? right : left}`]);

export const DIMENSIONS = [
  ['Politically', ['state', 'auth', 'rule', 'force', 'praxis', 'regime', 'method']],
  ['Economically', ['econ', 'equality', 'eco', 'tech', 'land', 'trade']],
  ['Socially', ['social', 'faith', 'piety', 'world', 'identity', 'diversity', 'community']],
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
      const score = weighed(similarity(u, item.vector) + bonus(item.religion), item.shared);
      if (!best || score > best.score) best = { dim, item, score };
    }
    if (best) picked.add(best.item);
    return best && { ...best, score: clamp(best.score) };
  }).filter(Boolean);
}

// The compass and the three bars beside it, each 0–100 and the mean of its axes.
const mean = (...values) => Math.round(values.reduce((a, b) => a + b) / values.length);
/** Left ↔ Right: Economy and Trade; protection is regulation, so it counts as left. Economy weighs triple, or protectionists like Trump would land on the left. */
export const rightness = (v) => mean(v.econ, v.econ, v.econ, 100 - v.trade);
/** Liberty ↔ Authority: Freedom and Regime. */
export const authority = (v) => mean(v.auth, v.regime);
/** Progressive ↔ Conservative: Culture and Technology, where caution is conservative, and at half their weight the `issues` with a side (issuesOf in guesses.js). */
export const conservatism = (v, issues = []) => mean(v.social, v.social, 100 - v.tech, 100 - v.tech, ...issues);
/** Collective ↔ Individual: Community and Equality, where egalitarian is collective. */
export const individualism = (v) => mean(100 - v.community, v.equality);
/** Secular ↔ Religious: Piety (personal) and Theocracy (the state). */
export const religiosity = (v) => mean(v.piety, v.faith);

/**
 * For one profile: the axis where it is most extreme compared with the others (`unusual`),
 * and the axis where it sits closest to the median of all profiles (`typical`).
 * unusual.pct = share of other profiles that lean less far toward the same pole.
 */
export function distinction(p, profiles, axes) {
  const others = profiles.filter((x) => x !== p);
  let unusual = null, typical = null;
  for (const a of axes) {
    const v = p.vector[a.id];
    const side = v >= 50 ? 1 : -1;
    const lean = side * (v - 50);
    const pct = Math.round((100 * others.filter((x) => side * (x.vector[a.id] - 50) < lean).length) / others.length);
    if (!unusual || pct > unusual.pct) unusual = { axis: a.id, pct, pole: side > 0 ? a.right : a.left };

    const sorted = profiles.map((x) => x.vector[a.id]).sort((m, n) => m - n);
    const median = sorted[Math.floor(sorted.length / 2)];
    const gap = Math.abs(v - median);
    if (!typical || gap < typical.gap) typical = { axis: a.id, gap };
  }
  return { unusual, typical };
}

/**
 * Pairs of clear positions in `vector` (20+ points from the middle) that `profiles` combine less than half as often
 * as chance would give, rarest first. Each axis is used once. Returns [{ poles: [{ axis, pole }, …], shared }],
 * where `shared` are the profiles leaning the same way on both axes, in the order given.
 */
export function contradictions(vector, profiles, axes, max = 3) {
  const clear = axes.filter((a) => Math.abs(vector[a.id] - 50) >= 20).map((axis) => {
    const right = vector[axis.id] > 50;
    return { axis, pole: right ? axis.right : axis.left, set: new Set(profiles.filter((p) => (right ? p.vector[axis.id] >= 60 : p.vector[axis.id] <= 40))) };
  });
  const pairs = clear.flatMap((a, i) => clear.slice(i + 1).map((b) => {
    const shared = [...a.set].filter((p) => b.set.has(p));
    return { poles: [a, b], shared, ratio: (shared.length * profiles.length) / (a.set.size * b.set.size) }; // 1 = as often as chance
  })).filter((p) => p.ratio < 0.5).sort((x, y) => x.ratio - y.ratio);
  const picked = [], used = new Set();
  for (const p of pairs) {
    if (picked.length === max || p.poles.some((x) => used.has(x.axis))) continue;
    p.poles.forEach((x) => used.add(x.axis));
    picked.push(p);
  }
  return picked;
}
