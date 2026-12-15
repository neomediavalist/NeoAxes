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
