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
