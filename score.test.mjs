import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AXES, QUESTIONS, PROFILES } from './data.js';
import { drawQuestions, scoreAxes, similarity, rankProfiles } from './score.js';

test('every axis has the same number of statements per pole, with some left to switch to in the deep quiz', () => {
  for (const { id } of AXES)
    for (const pole of ['left', 'right'])
      assert.equal(QUESTIONS.filter((q) => q.axis === id && q.toward === pole).length, 6, `${id}/${pole}`);
});

test('drawQuestions: balanced, no repeats, and a different set each time', () => {
  for (const n of [1, 2, 4]) {
    const qs = drawQuestions(QUESTIONS, n);
    assert.equal(new Set(qs).size, 2 * n * AXES.length);
    for (const { id } of AXES)
      for (const pole of ['left', 'right']) assert.equal(qs.filter((q) => q.axis === id && q.toward === pole).length, n, `${id}/${pole}`);
  }
  const seen = new Set(Array.from({ length: 200 }, () => drawQuestions(QUESTIONS, 1)).flat());
  assert.equal(seen.size, QUESTIONS.length, 'some statements never come up');
});

test('agreeing with everything lands every axis at 50', () => {
  const s = scoreAxes(AXES, QUESTIONS, QUESTIONS.map(() => 1));
  assert.ok(Object.values(s).every((v) => v === 50));
});

test('agreeing with only right-pole statements gives 100', () => {
  const s = scoreAxes(AXES, QUESTIONS, QUESTIONS.map((q) => (q.toward === 'right' ? 1 : 0)));
  assert.ok(Object.values(s).every((v) => v === 100));
});

test('skipped axis stays neutral', () => {
  assert.equal(scoreAxes(AXES, QUESTIONS, []).econ, 50);
});

test('similarity bounds', () => {
  const lo = Object.fromEntries(AXES.map((a) => [a.id, 0]));
  const hi = Object.fromEntries(AXES.map((a) => [a.id, 100]));
  assert.equal(similarity(lo, lo), 100);
  assert.equal(similarity(lo, hi), 0);
});

test('each profile ranks itself first', () => {
  for (const p of PROFILES) assert.equal(rankProfiles(p.vector, PROFILES)[0].name, p.name);
});

test('every profile has a known family and a unique name', async () => {
  const { FAMILIES } = await import('./data.js');
  for (const p of PROFILES) {
    assert.ok(FAMILIES[p.family], `${p.name}: ${p.family}`);
    assert.ok(AXES.every((a) => p.vector[a.id] >= 0 && p.vector[a.id] <= 100), `${p.name}: bad vector`);
  }
  assert.equal(new Set(PROFILES.map((p) => p.name)).size, PROFILES.length);
});

test('the spectra wheel has a wedge for every family', async () => {
  const { FAMILIES } = await import('./data.js'), { SPOKES } = await import('./detail.js');
  assert.deepEqual([...SPOKES].sort(), Object.keys(FAMILIES).sort());
});

test('every profile has a description and a unique slug', () => {
  for (const p of PROFILES) assert.ok(p.desc, `${p.name} has no description`);
  assert.equal(new Set(PROFILES.map((p) => p.slug)).size, PROFILES.length);
});

test('distinction finds the most extreme and the most median axis', async () => {
  const { distinction } = await import('./score.js');
  const axes = [{ id: 'a', left: 'L', right: 'R' }, { id: 'b', left: 'L', right: 'R' }];
  const mk = (a, b) => ({ vector: { a, b } });
  const me = mk(100, 50), rest = [mk(60, 50), mk(40, 50), mk(70, 50)];
  const d = distinction(me, [me, ...rest], axes);
  assert.deepEqual(d.unusual, { axis: 'a', pct: 100, pole: 'R' });
  assert.equal(d.typical.axis, 'b');
});

test('contradictions: finds the rare pair and who shares it, skips common pairs and mild views', async () => {
  const { contradictions } = await import('./score.js');
  const axes = ['a', 'b', 'c'].map((id) => ({ id, left: `${id}0`, right: `${id}1` }));
  const mk = (a, b, c = 50) => ({ vector: { a, b, c } });
  const rare = mk(90, 10), pool = [...Array(6).fill(0).map(() => mk(90, 90)), ...Array(6).fill(0).map(() => mk(10, 10)), rare];
  const [hit, ...rest] = contradictions({ a: 80, b: 20, c: 50 }, pool, axes);
  assert.deepEqual(hit.poles.map((p) => p.pole), ['a1', 'b0']);
  assert.deepEqual(hit.shared, [rare]);
  assert.equal(rest.length, 0);
  assert.deepEqual(contradictions({ a: 80, b: 80, c: 50 }, pool, axes), [], 'a common pair');
  assert.deepEqual(contradictions({ a: 65, b: 35, c: 50 }, pool, axes), [], 'mild views');
  assert.deepEqual(contradictions({ a: 80, b: 50, c: 90 }, pool, axes), [], 'a pole nobody holds');
  const many = contradictions(Object.fromEntries(AXES.map((x, i) => [x.id, i % 2 ? 90 : 10])), PROFILES, AXES);
  assert.equal(new Set(many.flatMap((x) => x.poles.map((p) => p.axis.id))).size, 2 * many.length, 'an axis is used twice');
});

test('friend links: names and results survive the round trip, bad input is refused', async () => {
  const { friendHash, ownHash, readHash, readLink } = await import('./friend.js');
  const a = AXES.map((_, i) => i * 5), b = AXES.map(() => 50);
  const friend = readLink(` https://x.org/result.html?q=28#${b};catholic `);
  assert.deepEqual(friend, { scores: b, religion: 'catholic', questions: 28 });
  const names = ['Zoë; #1 & <b>', '李 "50%"'];
  for (const religion of ['catholic', undefined]) {
    const hash = friendHash({ scores: a, religion, name: names[0] }, { ...friend, name: names[1] });
    const me = { scores: a, religion, name: names[0] }, first = { ...friend, name: names[1] }, second = { scores: a, religion: undefined, questions: null, name: 'Çem' };
    assert.deepEqual(readHash(hash), { me, friends: [first] });
    assert.deepEqual(readHash(friendHash(me, first, second)), { me, friends: [first, second] });
    assert.deepEqual(readHash(`${hash};1,2;;;Cem`).friends, [first], 'a broken second friend is left out');
    assert.equal(ownHash(hash), `#${a}${religion ? ';catholic' : ''}`);
  }
  assert.equal(readLink(`https://x.org/result.html?q=custom#${b}`).questions, 'custom');
  for (const bad of ['', 'hello', 'https://x.org/result.html', 'x#1,2,3', `x#${b},50`, `x#${b.with(0, 101)}`]) assert.equal(readLink(bad), null, bad);
  assert.equal(readLink(`x#${b};<script>`).religion, undefined);
  assert.deepEqual(readHash(`#${a};;${b};;;%E0%A4%A;Ben`).friends, [], 'broken name');
  assert.deepEqual(readHash(`#${a};catholic`).friends, []);
  assert.equal(readHash('#nonsense').me, null);
});

test('results with fewer than 20 scores do not open, alone or in a comparison', async () => {
  const { readScores, isOldResult } = await import('./data.js');
  const { hasOldResult, friendHash, readHash, readLink } = await import('./friend.js');
  const { regionText } = await import('./filters.js');
  const now = AXES.map(() => 50), old = now.slice(0, 14).join(','), p = { scores: now, name: 'A' };
  for (const n of [1, 14, 19]) {
    const nums = now.slice(0, n).join(',');
    assert.equal(readScores(nums), null);
    assert.ok(isOldResult(nums));
  }
  for (const link of [`#${old}`, `https://x.org/result.html?q=56#${old};catholic~~europe`, `#${old};;${now};;;A;B`, `#${now};;${old};;;A;B`, `#${now};;${now};;;A;B;${old};;;C`]) assert.ok(hasOldResult(link), link);
  for (const link of ['', '#nonsense', `#${now}`, `#${now};catholic`, friendHash(p, p), friendHash(p, p, { ...p, questions: 40 })]) assert.ok(!hasOldResult(link), link);
  assert.equal(readLink(`x#${old}`), null);
  assert.equal(regionText(readHash(`#${now}`).me.regions), '', 'no region in the link');
});

test('together: ranks by the lowest match and keeps them all', async () => {
  const { together } = await import('./score.js');
  const mk = (o) => Object.entries(o).map(([slug, score]) => ({ slug, name: slug, score }));
  const out = together(mk({ mine: 99, even: 70, better: 75 }), mk({ even: 70, better: 70, mine: 20 }));
  assert.deepEqual(out.map((x) => [x.slug, ...x.scores, x.score]), [['better', 75, 70, 70], ['even', 70, 70, 70], ['mine', 99, 20, 20]]);
  assert.deepEqual(together(mk({ a: 90, b: 80 }), mk({ a: 90, b: 80 }), mk({ a: 10, b: 60 })).map((x) => [x.slug, x.score]), [['b', 60], ['a', 10]]);
});

test('states have unique slugs, a regime line and a full vector', async () => {
  const { STATES } = await import('./data.js');
  assert.equal(new Set(STATES.map((s) => s.slug)).size, STATES.length);
  for (const s of STATES) {
    assert.ok(s.regime, s.name);
    assert.ok(!s.code || /^[a-z]{2}(-[a-z]{2,3})?$/.test(s.code), `${s.name}: bad code ${s.code}`);
    assert.ok(AXES.every((a) => s.vector[a.id] >= 0 && s.vector[a.id] <= 100), `${s.name}: bad vector`);
  }
});

test('autonomous regions: complete, apart from the countries, each with its own page, code, country and flag', async () => {
  const { STATES, AUTONOMOUS_REGIONS } = await import('./data.js');
  const count = (of) => AUTONOMOUS_REGIONS.filter((s) => s.of === of).length;
  assert.deepEqual(['United States', 'Canada', 'Brazil', 'Russia', 'Germany', 'Austria', 'Switzerland', 'Belgium', 'Spain', 'Italy', 'United Kingdom'].map(count), [50, 13, 27, 26, 16, 9, 26, 3, 19, 5, 4]);
  assert.equal(new Set(AUTONOMOUS_REGIONS.map((s) => s.code)).size, AUTONOMOUS_REGIONS.length);
  assert.equal(new Set([...STATES, ...AUTONOMOUS_REGIONS].map((s) => s.slug)).size, STATES.length + AUTONOMOUS_REGIONS.length);
  for (const s of AUTONOMOUS_REGIONS) {
    assert.ok(s.kind === 'region' && /^[a-z]{2}-[a-z0-9]{1,3}$/.test(s.code) && /\.svg$/.test(s.flag), s.name);
    assert.ok(AXES.every((a) => s.vector[a.id] >= 0 && s.vector[a.id] <= 100), `${s.name}: bad vector`);
  }
});

test('autonomous regions: guesses follow the country, except in the USA', async () => {
  const { AUTONOMOUS_REGIONS } = await import('./data.js');
  const { stancesOf } = await import('./guesses.js');
  const of = (name) => stancesOf(AUTONOMOUS_REGIONS.find((s) => s.name === name));
  assert.equal(of('Bavaria').scores.marriage, 30);
  assert.equal(of('Chechnya').scores['russia-ukraine'], 30);
  assert.ok(of('Chechnya').guesses.has('russia-ukraine'));
  assert.equal(of('Chechnya').scores.abortion, 70, 'too traditional for its country’s law');
  assert.equal(of('Alabama').scores.marriage, 100);
});

test('every present-day state has a Wikimedia flag file', async () => {
  const { STATES, commonsUrl } = await import('./data.js');
  for (const s of STATES.filter((x) => x.kind === 'present')) assert.match(s.flag ?? '', /\.svg$/, s.name);
  assert.equal(commonsUrl('Flag of Japan.svg', 80), 'https://commons.wikimedia.org/wiki/Special:FilePath/Flag%20of%20Japan.svg?width=80');
});

test('leaders: unique slugs, known era, portrait file, full vector', async () => {
  const { LEADERS, ERAS } = await import('./data.js');
  assert.equal(new Set(LEADERS.map((l) => l.slug)).size, LEADERS.length);
  for (const l of LEADERS) {
    assert.ok(ERAS[l.era], `${l.name}: unknown era`);
    if (l.portrait) assert.match(l.portrait, /\.(jpe?g|png|tiff?|gif|webp)$/i, `${l.name}: portrait`);
    assert.ok(AXES.every((a) => l.vector[a.id] >= 0 && l.vector[a.id] <= 100), `${l.name}: bad vector`);
  }
});

test('values: 5×5 grids, every cell reachable and in one ideology family', async () => {
  const { VALUES, approximateValues } = await import('./values.js');
  const { FAMILIES } = await import('./data.js');
  const names = VALUES.flatMap((d) => d.grid.flat());
  for (const [i, n] of names.entries()) {
    const d = VALUES[Math.floor(i / 25)], [r, c] = [Math.floor((i % 25) / 5), i % 5];
    const v = Object.fromEntries(AXES.map((a) => [a.id, 50]));
    v[d.axes[0]] = 10 + 20 * r; v[d.axes[1]] = 10 + 20 * c; // the middle of each 20-point band
    const x = approximateValues(v).find((y) => y.id === d.id);
    assert.equal(x.value, n);
    assert.ok(FAMILIES[x.family], `${n}: no family`);
  }
});

test('approximate values: 10 values reading every axis once, correct cells at the extremes', async () => {
  const { VALUES, approximateValues } = await import('./values.js');
  assert.equal(VALUES.length, 10);
  assert.deepEqual(VALUES.flatMap((d) => d.axes).sort(), AXES.map((a) => a.id).sort());
  const all = (n) => Object.fromEntries(AXES.map((a) => [a.id, n]));
  const at = (vec) => Object.fromEntries(approximateValues(vec).map((x) => [x.id, x.value]));
  assert.deepEqual(at(all(0)), { economy: 'Cooperative socialism', governance: 'Direct democracy', order: 'Libertarian pacifism',
    society: 'Progressivism', nation: 'Cosmopolitanism', future: 'Deep ecology',
    change: 'Incrementalism', coexistence: 'Minority autonomy', ethics: 'Egoism', livelihood: 'Export farming' });
  assert.deepEqual(at(all(100)), { economy: 'Laissez-faire capitalism', governance: 'Technocracy', order: 'Authoritarian state',
    society: 'Religious traditionalism', nation: 'Ethno-nationalism', future: 'Accelerationism',
    change: 'Revolutionary purism', coexistence: 'Forced assimilation', ethics: 'Religious communalism', livelihood: 'Industrial autarky' });
  assert.equal(at(all(50)).economy, 'Mixed economy');
  assert.equal(at({ ...all(50), econ: 90, equality: 10 }).economy, 'Market egalitarianism'); // rows = first axis
  const { ICONS } = await import('./values.js');
  const names = VALUES.flatMap((d) => d.grid.flat());
  assert.deepEqual(names.filter((n) => !ICONS[n]), [], 'every value has a symbol');
  assert.equal(new Set(names.map((n) => ICONS[n])).size, names.length, 'symbols are distinct');
});

test('parties: unique slugs, known country, colour tile, full vector', async () => {
  const { AUTONOMOUS_REGIONS, PARTIES, STATES } = await import('./data.js');
  assert.ok(PARTIES.length >= 30);
  assert.equal(new Set(PARTIES.map((p) => p.slug)).size, PARTIES.length);
  const states = new Set([...STATES, ...AUTONOMOUS_REGIONS].map((s) => s.name));
  for (const p of PARTIES) {
    assert.ok(states.has(p.country), `${p.name}: country ${p.country} not in STATES or AUTONOMOUS_REGIONS`);
    assert.match(p.color, /^#[0-9a-f]{6}$/i, p.name);
    assert.ok(p.abbr.length >= 1 && p.abbr.length <= 5, p.name);
    assert.ok(AXES.every((a) => p.vector[a.id] >= 0 && p.vector[a.id] <= 100), `${p.name}: bad vector`);
  }
});

test('alsoClose: one distinct pick per dimension, never the excluded top match', async () => {
  const { alsoClose, DIMENSIONS, rankProfiles } = await import('./score.js');
  const { PARTIES } = await import('./data.js');
  assert.deepEqual(new Set(DIMENSIONS.flatMap(([, k]) => k)), new Set(AXES.map((a) => a.id)));
  const user = Object.fromEntries(AXES.map((a) => [a.id, 30]));
  const ranked = rankProfiles(user, PARTIES);
  const picks = alsoClose(user, ranked, ranked[0]);
  assert.equal(picks.length, 3);
  assert.ok(picks.every((p) => p.item !== ranked[0]));
  assert.equal(new Set(picks.map((p) => p.item)).size, 3);
  assert.ok(PARTIES.filter((p) => p.historical).length >= 6, 'enough historical parties for their tab');
});

test('party images: every entry names a real party', async () => {
  const { PARTIES } = await import('./data.js');
  const withImage = PARTIES.filter((p) => p.flag || p.logo);
  assert.equal(withImage.length, 473, 'an image key did not match any party');
  assert.ok(PARTIES.every((p) => !(p.flag && p.logo)));
});

test('axes: two different pole colours and two distinct pole icons each', () => {
  const all = AXES.flatMap((a) => a.icons);
  assert.ok(AXES.every((a) => a.colors.length === 2 && a.colors.every((c) => /^#[0-9a-f]{6}$/i.test(c)) && a.colors[0] !== a.colors[1] && a.icons.length === 2));
  assert.equal(new Set(all).size, all.length, 'two poles share an icon');
});

test('compass: each scale is the mean of its axes, turned the right way', async () => {
  const { rightness, authority, conservatism, individualism } = await import('./score.js');
  const at = (set) => ({ ...Object.fromEntries(AXES.map((a) => [a.id, 50])), ...set });
  for (const [scale, low, high] of [
    [rightness, { econ: 0, trade: 100 }, { econ: 100, trade: 0 }], // protectionist is left
    [authority, { auth: 0, regime: 0 }, { auth: 100, regime: 100 }],
    [conservatism, { social: 0, tech: 100 }, { social: 100, tech: 0 }], // cautious about technology is conservative
    [individualism, { community: 100, equality: 0 }, { community: 0, equality: 100 }], // egalitarian is collective
  ]) assert.deepEqual([scale(at(low)), scale(at({})), scale(at(high))], [0, 50, 100], scale.name);
  assert.equal(rightness(at({ econ: 80, trade: 100 })), 60, 'Economy weighs triple');
});

test('religiosity: the mean of Piety and Theocracy', async () => {
  const { religiosity } = await import('./score.js');
  assert.equal(religiosity({ piety: 100, faith: 0 }), 50);
  assert.equal(religiosity({ piety: 90, faith: 71 }), 81);
});

test('religions: every religion and branch has its own symbol', async () => {
  const { RELIGIONS, AXES } = await import('./data.js');
  const piety = AXES.find((a) => a.id === 'piety');
  const icons = RELIGIONS.flatMap((r) => [r.icon || piety.icons[r.id === 'none' ? 0 : 1], ...(r.branches || []).map((b) => b.icon)]);
  assert.ok(icons.every(Boolean), 'a branch without its own icon');
  assert.equal(new Set(icons).size, icons.length, 'two symbols are the same');
  const { findReligion } = await import('./data.js');
  assert.deepEqual(findReligion('atheist').sets, { piety: 0 });
  assert.deepEqual(findReligion('antitheist').sets, { piety: 0, faith: 0 });
});

test('religion: a religious Muslim gets caliphates before the Vatican, a secular user gets no nudge', async () => {
  const { STATES, religionBonus } = await import('./data.js');
  const { rankProfiles } = await import('./score.js');
  const vat = STATES.find((s) => s.name === 'Vatican City'), cal = STATES.find((s) => s.name === 'Abbasid Caliphate');
  const user = Object.fromEntries(Object.keys(vat.vector).map((k) => [k, (vat.vector[k] + cal.vector[k]) / 2])); // halfway between
  const rank = (b) => rankProfiles(user, [vat, cal], b).map((s) => s.name);
  assert.equal(rank(religionBonus('sunni', user))[0], 'Abbasid Caliphate');
  assert.equal(rank(religionBonus('catholic', user))[0], 'Vatican City');
  assert.equal(religionBonus('sunni', { ...user, piety: 20 })('catholic'), 0);
  assert.equal(religionBonus('none', user)('catholic'), 0);
  const b = (me, them) => religionBonus(me, user)(them);
  assert.equal(b('catholic', 'christian'), 4, 'a general "Christianity" entity is not penalised for a Catholic');
  assert.equal(b('christian', 'catholic'), 4, '"just Christianity" is not penalised by denominations');
  assert.equal(b('sunni', 'shia'), 2, 'another denomination of the same religion still gets a small nudge up');
  assert.equal(b('catholic', 'protestant'), 2);
  assert.equal(b('catholic', 'jw'), 0, 'nontrinitarian Christianity is a separate religion, but not penalised');
  assert.equal(b('christian', 'jw'), 0);
  assert.equal(b('zoroastrian', 'confucian'), -10, '"Another religion" does not make its faiths one religion');
  assert.equal(b('sunni', 'catholic'), -10);
});

test('every value has an icon and a description', async () => {
  const { ICONS, VALUE_DESC, VALUES } = await import('./values.js');
  for (const name of VALUES.flatMap((d) => d.grid.flat())) {
    assert.ok(ICONS[name], `icon for ${name}`);
    assert.ok(VALUE_DESC[name], `description for ${name}`);
  }
});

test('alsoClose: a religion bonus never pushes a match past 0-100%', async () => {
  const { alsoClose } = await import('./score.js');
  const u = PROFILES[0].vector, items = PROFILES.slice(0, 4);
  assert.equal(alsoClose(u, items, null, () => 4)[0].score, 100);
  assert.ok(alsoClose(u, items, null, () => -200).every((x) => x.score === 0));
});

test('catalogue search: plain English letters find accented names', async () => {
  const { fold } = await import('./detail.js');
  assert.equal(fold('Recep Tayyip Erdoğan'), 'recep tayyip erdogan');
  const { PROFILES, STATES, AUTONOMOUS_REGIONS, LEADERS, PARTIES } = await import('./data.js');
  for (const x of [...PROFILES, ...STATES, ...AUTONOMOUS_REGIONS, ...LEADERS, ...PARTIES]) assert.match(fold(x.name), /^[\x20-\x7e]+$/, x.name);
});

test('changelog: every entry in the "new" lists opens a real page', async () => {
  const { readFileSync } = await import('node:fs');
  const { LEADERS, PARTIES, STATES, AUTONOMOUS_REGIONS } = await import('./data.js');
  const all = { ideology: PROFILES, leader: LEADERS, party: PARTIES, state: [...STATES, ...AUTONOMOUS_REGIONS] };
  const links = [...readFileSync(new URL('./changelog.html', import.meta.url), 'utf8').matchAll(/(\w+)\.html\?id=([^"]+)"/g)];
  assert.ok(links.length >= 40);
  for (const [, kind, slug] of links) assert.ok(all[kind].some((x) => x.slug === slug), `${kind} ${slug}`);
});

for (const [id, year, file = year] of [['ww1', 1914], ['ww2', 1939], ['civilwar', 1922, 'civil-war']]) test(`${file} map: every state of that time has its own shape, and every shape has its state`, async () => {
  const { inEra, landsOf } = await import('./statemap.js');
  const { STATES } = await import('./data.js');
  const { readFileSync } = await import('node:fs');
  const svg = readFileSync(new URL(`./images/maps/map-${file}.svg`, import.meta.url), 'utf8');
  const shapes = [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  // the page crops to the drawing's bounds, so one stray shape would shrink the whole map
  assert.ok([...svg.matchAll(/ d="([^"]+)"/g)].every((m) => m[1].match(/-?[\d.]+/g).every((n) => +n > -150 && +n < 2900)));
  const states = STATES.filter((s) => s.kind === 'historical' && inEra(s, [id, '', year - 1, year])).flatMap((s) => landsOf(s, id));
  assert.deepEqual(shapes.sort(), states.sort());
});

test('conflicts: every name on a side exists, and disagreeing lowers a match', async () => {
  const { STANCES, weighStances, readStances } = await import('./filters.js');
  const { LEADERS, STATES, PARTIES } = await import('./data.js');
  const { AUTONOMOUS_REGIONS } = await import('./data.js');
  const all = [...PROFILES, ...LEADERS, ...STATES, ...PARTIES];
  for (const c of STANCES) for (const name of c.sides.join('|').split('|')) assert.equal([...all, ...AUTONOMOUS_REGIONS].filter((x) => name === x.name || name === `${x.name}/${x.country}`).length, 1, `${c.id}: ${name}`);
  const full = (list) => list.map((x) => ({ ...x, score: 70 }));
  const names = (stances) => { // whoever does not lose by it
    const list = weighStances(full(all), stances);
    assert.equal(list.length, all.length, 'somebody was removed');
    assert.ok(list.every((x) => x.score >= 0 && x.score <= 100));
    return new Set(list.filter((x) => x.score >= 70).map((x) => x.name));
  };
  const palestine = names(readStances('90')), ukraine = names(readStances('50.80')), russia = names(readStances('50.20'));
  assert.ok(!palestine.has('Benjamin Netanyahu') && !palestine.has('Political Zionism') && palestine.has('Vladimir Putin'));
  assert.ok(!ukraine.has('Vladimir Putin') && ukraine.has('Volodymyr Zelenskyy') && ukraine.has('Benjamin Netanyahu'));
  assert.ok(russia.has('Vladimir Putin') && !russia.has('Volodymyr Zelenskyy'));
  assert.ok(!ukraine.has('Russia') && !ukraine.has('United Russia') && ukraine.has('Ukraine'));
  // Support counts, not nationality: foreign supporters go too, and people who break with their own country's side stay.
  for (const n of ['Geert Wilders', 'Javier Milei', 'Viktor Orbán']) assert.ok(!palestine.has(n), n);
  assert.ok(palestine.has('Meretz') && !ukraine.has('Viktor Yanukovych') && !ukraine.has('Communist Party of Ukraine') && russia.has('Viktor Yanukovych'));
  const eu = names(readStances('50.50.50.50.50.50.50.90')), us = names(readStances('50.50.50.50.50.50.50.10'));
  for (const n of ['Donald Trump', 'Alice Weidel', 'Santiago Abascal', 'Viktor Orbán']) assert.ok(!eu.has(n) && us.has(n), n);
  for (const n of ['Ursula von der Leyen', 'Mark Carney', 'Gavin Newsom']) assert.ok(eu.has(n) && !us.has(n), n);
  for (const c of STANCES) assert.deepEqual(c.sides[0].split('|').filter((n) => c.sides[1].split('|').includes(n)), [], `${c.id}: on both sides`);
  const parties = weighStances(full(PARTIES), readStances('50.50.50.10')).filter((x) => x.score >= 70 && x.name === 'Democratic Party').map((x) => x.country);
  assert.ok(parties.includes('Mongolia') && !parties.includes('South Korea'), 'only the party of that country');
  assert.ok(weighStances(full(all), readStances('50')).every((x) => x.score === 70), 'the middle takes no side');
});

test('conflicts: an entity page shows the side it supports', async () => {
  const { sidesOf } = await import('./filters.js');
  const { LEADERS, PARTIES } = await import('./data.js');
  const of = (name, country) => sidesOf((country ? PARTIES : LEADERS).find((x) => x.name === name && x.country === country));
  const orban = of('Viktor Orbán');
  assert.deepEqual([orban['russia-ukraine'], orban['us-eu'], orban.koreas], [0, 0, 50]);
  assert.equal(of('Ursula von der Leyen')['us-eu'], 100);
  assert.deepEqual(['South Korea', 'United States'].map((c) => of('Democratic Party', c).koreas), [100, 50], 'only the party of that country');
  assert.ok(Object.values(of('Pericles')).every((v) => v === 50));
});

test('conflicts: guesses are milder, marked, real names only, and filter too', async () => {
  const { GUESSES, EARLY, stancesOf } = await import('./guesses.js');
  const { CONFLICTS, weighStances, readStances } = await import('./filters.js');
  const { LEADERS, STATES, AUTONOMOUS_REGIONS, PARTIES } = await import('./data.js');
  const all = [...PROFILES, ...LEADERS, ...STATES, ...AUTONOMOUS_REGIONS, ...PARTIES], names = new Set(all.flatMap((x) => [x.name, `${x.name}/${x.country}`]));
  assert.deepEqual(Object.keys(GUESSES), CONFLICTS.map((c) => c.id));
  const { ISSUES, ISSUE_GUESSES } = await import('./issues.js');
  const { HISTORY, HISTORY_GUESSES } = await import('./history.js');
  assert.deepEqual(Object.keys(HISTORY_GUESSES), HISTORY.map((c) => c.id));
  assert.deepEqual(Object.keys(ISSUE_GUESSES), ISSUES.map((c) => c.id));
  for (const c of [...CONFLICTS, ...ISSUES, ...HISTORY]) {
    const { left, right, none } = GUESSES[c.id] ?? ISSUE_GUESSES[c.id] ?? HISTORY_GUESSES[c.id], listed = [left, right, none].join('|').split('|').filter(Boolean), known = c.sides.join('|').split('|');
    for (const n of listed) assert.ok(names.has(n) && !known.includes(n), `${c.id}: ${n}`);
    assert.equal(new Set(listed).size, listed.length, `${c.id}: a name is listed twice`);
    for (const n of (EARLY[c.id] ?? '').split('|').filter(Boolean)) assert.ok(known.includes(n), `${c.id}: ${n}`);
  }
  for (const x of all) {
    const { scores, guesses } = stancesOf(x);
    for (const id in scores) assert.ok((guesses.has(id) ? [30, 70] : [0, 50, 100]).includes(scores[id]), `${x.name}: ${id}`);
  }
  const of = (n) => stancesOf(LEADERS.find((x) => x.name === n));
  for (const n of ['Pericles', 'Napoleon Bonaparte']) assert.ok(CONFLICTS.every((c) => !of(n).guesses.has(c.id)), `${n} lived long before`);
  assert.equal(of('Anton Denikin').scores['russia-ukraine'], 30);
  assert.equal(of('Theodor Herzl').scores['israel-palestine'], 30);
  assert.ok(of('Symon Petliura').guesses.has('russia-ukraine'), 'he died before this war');
  assert.ok(!of('Vladimir Putin').guesses.has('russia-ukraine'));
  const [denikin, putin] = ['Anton Denikin', 'Vladimir Putin'].map((n) => LEADERS.find((x) => x.name === n));
  const score = (x, stances, start = 70) => weighStances([{ ...x, score: start }], readStances(stances))[0].score;
  const up = [score(putin, '50.0'), score(denikin, '50.0'), 70, score(denikin, '50.100'), score(putin, '50.100')];
  assert.deepEqual(up, [...up].sort((a, b) => b - a));
  assert.equal(new Set(up).size, 5, `agreeing raises, disagreeing lowers, a guess less than a known side: ${up}`);
  assert.ok(score(putin, '50.60') < 70 && score(putin, '50.60') > score(putin, '50.100'), 'a mild stance counts less');
  assert.equal(score(putin, '50.0', 100), 100);
  const { alsoClose } = await import('./score.js');
  const gap = (stances) => alsoClose(putin.vector, weighStances([{ ...putin, score: 100 }], readStances(stances)), null)[0].score;
  assert.ok(gap('50.100') < gap('50.50'), 'it counts on a single dimension too');
});

test('conflicts: stances survive result and comparison links, broken ones count as skipped', async () => {
  const { friendHash, ownHash, readHash, readLink, resultHash } = await import('./friend.js');
  const { STANCES, readStances } = await import('./filters.js');
  const scores = AXES.map(() => 50), stances = STANCES.map((_, k) => k * 4);
  for (const religion of ['catholic', undefined]) {
    const p = { scores, religion, stances };
    assert.deepEqual(readHash(`#${resultHash(p)}`).me, p);
    assert.deepEqual(readLink(`x?q=40#${resultHash(p)}`), { ...p, questions: 40 });
    const me = { ...p, name: 'A' }, friend = { ...p, name: 'B', questions: 40 }, hash = friendHash(me, friend);
    assert.deepEqual(readHash(hash), { me, friends: [friend] });
    assert.equal(ownHash(hash), `#${resultHash(p)}`);
  }
  for (const bad of [undefined, '', 'x', '101', '1..2', [...stances, 1].join('.')]) assert.equal(readStances(bad), undefined, String(bad));
});

test('issues: everybody can have a side, and one counts half as much as a conflict', async () => {
  const { CONFLICTS, STANCES, readStances, weighStances } = await import('./filters.js');
  const { ISSUES } = await import('./issues.js');
  const { stancesOf } = await import('./guesses.js');
  const { LEADERS } = await import('./data.js');
  const of = (n) => LEADERS.find((x) => x.name === n), at = (n) => stancesOf(of(n));
  assert.deepEqual(STANCES.slice(0, 8), CONFLICTS, 'old links: the conflicts come first');
  assert.ok(readStances('10.20.30.40.50.60.70.80').slice(8).every((v) => v === 50), 'a link from before the issues');
  assert.equal(at('John Wesley').scores.animals, 0);
  assert.ok(!at('John Wesley').guesses.has('animals'));
  assert.deepEqual([at('Blaire White').scores.trans, at('Blaire White').scores.nonbinary], [0, 100]);
  for (const x of LEADERS.filter((l) => l.era === 'ancient')) assert.ok(ISSUES.some((c) => stancesOf(x).scores[c.id] !== 50), `${x.name} has no side on any issue`);
  const lost = (n, id) => 80 - weighStances([{ ...of(n), score: 80 }], STANCES.map((c) => (c.id === id ? 100 : 50)))[0].score;
  assert.ok(lost('John Wesley', 'animals') > 0 && lost('John Wesley', 'animals') < lost('Vladimir Putin', 'russia-ukraine'));
});

test('compass: issues move the progressive–conservative scale, guesses do not', async () => {
  const { conservatism } = await import('./score.js');
  const { issuesOf, stancesOf } = await import('./guesses.js');
  const { ISSUES } = await import('./issues.js');
  const { STANCES } = await import('./filters.js');
  const { LEADERS } = await import('./data.js');
  const mid = { social: 50, tech: 50 }, at = (v) => issuesOf({ stances: STANCES.map((c) => (ISSUES.includes(c) ? v : 100)) });
  assert.deepEqual([conservatism(mid), conservatism(mid, at(50)), conservatism(mid, issuesOf({}))], [50, 50, 50], 'other conflicts and the middle do nothing');
  assert.ok(conservatism(mid, at(0)) < 50 && conservatism(mid, at(100)) > 50);
  const known = (x) => ISSUES.filter((c) => stancesOf(x).scores[c.id] !== 50 && !stancesOf(x).guesses.has(c.id)).length;
  for (const x of LEADERS) assert.equal(issuesOf(x).length, known(x), x.name);
});

test('historical conflicts: people of the time have their side, later ones a guess, modern states none', async () => {
  const { STANCES } = await import('./filters.js');
  const { HISTORY } = await import('./history.js');
  const { stancesOf } = await import('./guesses.js');
  const { LEADERS, STATES } = await import('./data.js');
  const at = (list, n) => stancesOf(list.find((x) => x.name === n));
  assert.deepEqual(STANCES.slice(14, 22), HISTORY, 'old links: conflicts and the first six issues come first, later issues last');
  assert.deepEqual([at(LEADERS, 'Nikita Khrushchev').scores['cold-war'], at(LEADERS, 'Anton Denikin').scores['russian-civil-war'], at(LEADERS, 'Abraham Lincoln').scores['american-civil-war']], [100, 100, 0]);
  assert.ok(at(LEADERS, 'Bernie Sanders').guesses.has('spanish-civil-war'));
  assert.equal(at(STATES, 'Ecuador').scores['russian-civil-war'], 50);
  assert.equal(at(LEADERS, 'Aristotle').scores['cold-war'], 50);
});

test('together: an item missing from one ranking is left out', async () => {
  const { together } = await import('./score.js');
  const mk = (...slugs) => slugs.map((slug) => ({ slug, name: slug, score: 50 }));
  assert.deepEqual(together(mk('a', 'b'), mk('b', 'c')).map((x) => x.slug), ['b']);
});

test('conflicts: on the map, states gain or lose by how strongly you lean', async () => {
  const { STATES } = await import('./data.js');
  const { weighStances, readStances } = await import('./filters.js');
  const ranked = rankProfiles(STATES.find((s) => s.name === 'Russia').vector, STATES);
  const score = (stances, name) => weighStances(ranked, readStances(stances)).find((s) => s.name === name).score;
  assert.deepEqual(['50', '60', '90', '10'].map((v) => score(`50.${v}`, 'Russia')), [100, 83, 67, 100]);
  assert.ok(score('50.90', 'Ukraine') > score('50', 'Ukraine'), 'your own side gains');
  const all = weighStances(ranked, readStances('0.100.100.100.100.100.100.100')).map((s) => s.score);
  assert.ok(all.every((v, k) => v >= 0 && (!k || v <= all[k - 1])), 'ranked, never below 0');
  assert.equal(weighStances(ranked, undefined), ranked, 'skipped');
});

test('regions: everybody has a place, and every region has somebody to show', async () => {
  const { LEADERS, STATES, PARTIES, AUTONOMOUS_REGIONS } = await import('./data.js');
  const { REGIONS, countriesOf } = await import('./filters.js');
  const known = new Set(REGIONS.flatMap((r) => [...r.codes])), here = (list, id) => list.filter((x) => countriesOf(x).some((c) => REGIONS.find((r) => r.id === id).codes.has(c)));
  for (const x of [...LEADERS, ...STATES, ...PARTIES]) assert.ok(countriesOf(x).length && countriesOf(x).every((c) => known.has(c)), `${x.name}: ${countriesOf(x)}`);
  const lists = { leaders: LEADERS, parties: PARTIES, present: STATES.filter((s) => s.kind === 'present'), historical: STATES.filter((s) => s.kind === 'historical') };
  for (const { id } of REGIONS) for (const [kind, list] of Object.entries(lists)) assert.ok(here(list, id).length, `${id}: no ${kind}`);
  const has = (list, id, name) => here(list, id).some((x) => x.name === name);
  assert.ok(has(LEADERS, 'europe', 'Emmanuel Macron') && !has(LEADERS, 'europe', 'Donald Trump') && has(STATES, 'middle-east', 'Egypt') && has(AUTONOMOUS_REGIONS, 'europe', 'England'));
  for (const name of ['G. W. F. Hegel', 'Martin Luther', 'Carl Menger']) assert.ok(has(LEADERS, 'western-europe', name) && !has(LEADERS, 'eastern-europe', name), name);
  assert.ok(has(LEADERS, 'eastern-europe', 'Jan Hus') && !has(STATES, 'north-america', 'Postwar Denmark'));
  for (const x of AUTONOMOUS_REGIONS) assert.deepEqual(countriesOf(x), [x.name === 'Greenland' ? 'gl' : x.code.split('-')[0]], x.name);
  for (const [id, n] of [['north-america', 64], ['latin-america', 27], ['oceania', 0]]) assert.equal(here(AUTONOMOUS_REGIONS, id).length, n, id);
});

test('regions: priorities raise matches by their order and leave nobody out', async () => {
  const { LEADERS } = await import('./data.js');
  const { STANCES, weighStances } = await import('./filters.js');
  const ranked = LEADERS.map((x) => ({ ...x, score: 70 })), score = (regions, name) => weighStances(ranked, undefined, regions).find((x) => x.name === name).score;
  const macron = (...regions) => score(regions, 'Emmanuel Macron');
  assert.equal(macron('africa'), 70, 'others keep theirs');
  assert.ok(macron('europe') > macron('africa', 'europe') && macron('africa', 'europe') > macron('africa', 'oceania', 'europe') && macron('africa', 'oceania', 'europe') > 70);
  assert.equal(macron('atlantic', 'europe'), macron('atlantic'), 'in two of them: the first counts');
  assert.equal(weighStances(ranked, undefined, ['europe']).length, LEADERS.length);
  assert.equal(weighStances(ranked, undefined, undefined), ranked);
  const both = weighStances(ranked, STANCES.map(() => 0), ['europe']).find((x) => x.name === 'Vladimir Putin').score;
  assert.ok(both < score(['europe'], 'Vladimir Putin'), 'counted together with conflicts');
});

test('regions: the order survives links, and several people’s priorities join', async () => {
  const { STANCES, addRegion, joinRegions, readRegions, regionText } = await import('./filters.js');
  const { readHash, resultHash, friendHash, ownHash } = await import('./friend.js');
  assert.deepEqual(['europe', 'africa.europe', 'africa.x.africa', 'balkans.europe', 'europe.balkans'].map(readRegions), [['europe'], ['africa', 'europe'], ['africa'], ['europe'], ['europe']]);
  assert.deepEqual(addRegion(['balkans', 'africa', 'western-europe'], 'europe'), ['europe', 'africa'], 'a bigger region takes the place of its parts');
  assert.deepEqual(addRegion(['north-america'], 'latin-america'), ['north-america', 'latin-america'], 'parts keep an order of their own');
  for (const bad of [undefined, '', 'x', '<b>', 'constructor', 'not.europe']) assert.equal(readRegions(bad), undefined, String(bad));
  assert.deepEqual([undefined, ['europe'], ['africa', 'europe'], ['africa', 'europe', 'asia', 'balkans']].map((x) => regionText(x)), ['', 'Europe', '1. Africa, 2. Europe', '1. Africa, 2. Europe, 3. Asia + 1 more']);
  assert.deepEqual(joinRegions([['europe', 'asia'], undefined, ['africa', 'europe']]), ['europe', 'africa', 'asia']);
  assert.equal(joinRegions([undefined, undefined]), undefined);
  const scores = AXES.map(() => 50), regions = ['europe', 'africa'], stances = STANCES.map((_, k) => k * 4);
  for (const p of [{ religion: undefined, regions }, { religion: 'catholic', stances, regions }, { religion: 'catholic', regions }]) {
    assert.deepEqual(readHash(`#${resultHash({ scores, ...p })}`).me, { scores, ...p });
    const me = { scores, ...p, name: 'A' }, friend = { ...me, name: 'B', questions: 40 };
    assert.deepEqual(readHash(friendHash(me, friend)), { me, friends: [friend] });
    assert.equal(ownHash(friendHash(me, friend)), `#${resultHash(me)}`);
  }
});

test('entity pages: an entry\'s own sides count in its matches', async () => {
  const { LEADERS, PARTIES, PROFILES } = await import('./data.js');
  const { rankFor } = await import('./filters.js');
  const score = (x) => rankFor(x, PROFILES).find((p) => p.name === 'Kahanism').score;
  const hamas = PARTIES.find((p) => p.name === 'Hamas'), kahane = LEADERS.find((l) => l.name === 'Meir Kahane');
  assert.ok(score(hamas) < rankProfiles(hamas.vector, PROFILES).find((p) => p.name === 'Kahanism').score, 'opposite sides lower a match');
  assert.ok(score(kahane) >= rankProfiles(kahane.vector, PROFILES).find((p) => p.name === 'Kahanism').score, 'shared sides never lower it');
});

test('sides: they refine the closest ideology, but do not overrule the axes', async () => {
  const { AXES } = await import('./data.js');
  const { weighStances, readStances } = await import('./filters.js');
  const nums = [100, 0, 25, 63, 69, 22, 81, 63, 94, 50, 88, 0, 19, 63, 6, 57, 81, 44, 19, 0]; // a libertarian who backs NATO
  const user = Object.fromEntries(AXES.map((a, i) => [a.id, nums[i]]));
  const ranked = weighStances(rankProfiles(user, PROFILES), readStances('10.100.90.100.46.50.10.20.90.20.100.40.40.90.0.0.30.100.50.90.60.45.0.10'));
  assert.equal(ranked[0].family, 'libertarian', ranked[0].name);
});
