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

test('every profile has a description and a unique slug', () => {
  for (const p of PROFILES) assert.ok(p.desc, `${p.name} has no description`);
  assert.equal(new Set(PROFILES.map((p) => p.slug)).size, PROFILES.length);
});

test('distinction finds the most extreme and the most median axis', async () => {
  const { distinction } = await import('./distinction.js');
  const axes = [{ id: 'a', left: 'L', right: 'R' }, { id: 'b', left: 'L', right: 'R' }];
  const mk = (a, b) => ({ vector: { a, b } });
  const me = mk(100, 50), rest = [mk(60, 50), mk(40, 50), mk(70, 50)];
  const d = distinction(me, [me, ...rest], axes);
  assert.deepEqual(d.unusual, { axis: 'a', pct: 100, pole: 'R' });
  assert.equal(d.typical.axis, 'b');
});

test('contradictions: finds the rare pair and who shares it, skips common pairs and mild views', async () => {
  const { contradictions } = await import('./distinction.js');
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
  const { regionText } = await import('./regions.js');
  const now = AXES.map(() => 50), old = now.slice(0, 14).join(','), p = { scores: now, name: 'A' };
  for (const n of [1, 14, 19]) {
    const nums = now.slice(0, n).join(',');
    assert.equal(readScores(nums), null);
    assert.ok(isOldResult(nums));
  }
  for (const link of [`#${old}`, `https://x.org/result.html?q=56#${old};catholic~~europe`, `#${old};;${now};;;A;B`, `#${now};;${old};;;A;B`, `#${now};;${now};;;A;B;${old};;;C`]) assert.ok(hasOldResult(link), link);
  for (const link of ['', '#nonsense', `#${now}`, `#${now};catholic`, friendHash(p, p), friendHash(p, p, { ...p, questions: 40 })]) assert.ok(!hasOldResult(link), link);
  assert.equal(readLink(`x#${old}`), null);
  assert.equal(regionText(readHash(`#${now}`).me.regions), 'Whole World', 'no region in the link');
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

test('US states: all 50, apart from the countries, each with its own page, code and flag', async () => {
  const { STATES, US_STATES } = await import('./data.js');
  assert.equal(US_STATES.length, 50);
  assert.equal(new Set(US_STATES.map((s) => s.code)).size, 50);
  assert.equal(new Set([...STATES, ...US_STATES].map((s) => s.slug)).size, STATES.length + 50);
  for (const s of US_STATES) {
    assert.ok(s.kind === 'us' && /^us-[a-z]{2}$/.test(s.code) && /\.svg$/.test(s.flag), s.name);
    assert.ok(AXES.every((a) => s.vector[a.id] >= 0 && s.vector[a.id] <= 100), `${s.name}: bad vector`);
  }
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
  const { PARTIES, STATES } = await import('./data.js');
  assert.ok(PARTIES.length >= 30);
  assert.equal(new Set(PARTIES.map((p) => p.slug)).size, PARTIES.length);
  const states = new Set(STATES.map((s) => s.name));
  for (const p of PARTIES) {
    assert.ok(states.has(p.country), `${p.name}: country ${p.country} not in STATES`);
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
  assert.equal(withImage.length, 468, 'an image key did not match any party');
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
  const { fold } = await import('./catalog.js');
  assert.equal(fold('Recep Tayyip Erdoğan'), 'recep tayyip erdogan');
  const { PROFILES, STATES, LEADERS, PARTIES } = await import('./data.js');
  for (const x of [...PROFILES, ...STATES, ...LEADERS, ...PARTIES]) assert.match(fold(x.name), /^[\x20-\x7e]+$/, x.name);
});

test('changelog: every entry in the "new" lists opens a real page', async () => {
  const { readFileSync } = await import('node:fs');
  const { LEADERS, PARTIES, STATES, US_STATES } = await import('./data.js');
  const all = { ideology: PROFILES, leader: LEADERS, party: PARTIES, state: [...STATES, ...US_STATES] };
  const links = [...readFileSync(new URL('./changelog.html', import.meta.url), 'utf8').matchAll(/(\w+)\.html\?id=([^"]+)"/g)];
  assert.ok(links.length >= 40);
  for (const [, kind, slug] of links) assert.ok(all[kind].some((x) => x.slug === slug), `${kind} ${slug}`);
});

for (const [id, year, file = year] of [['ww1', 1914], ['ww2', 1939], ['civilwar', 1922, 'civil-war']]) test(`${file} map: every state of that time has its own shape, and every shape has its state`, async () => {
  const { inEra, landsOf } = await import('./statemap.js');
  const { STATES } = await import('./data.js');
  const { readFileSync } = await import('node:fs');
  const svg = readFileSync(new URL(`./map-${file}.svg`, import.meta.url), 'utf8');
  const shapes = [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  // the page crops to the drawing's bounds, so one stray shape would shrink the whole map
  assert.ok([...svg.matchAll(/ d="([^"]+)"/g)].every((m) => m[1].match(/-?[\d.]+/g).every((n) => +n > -150 && +n < 2900)));
  const states = STATES.filter((s) => s.kind === 'historical' && inEra(s, [id, '', year - 1, year])).flatMap((s) => landsOf(s, id));
  assert.deepEqual(shapes.sort(), states.sort());
});

test('conflicts: every name on a side exists, and whoever leans one way never gets the other side', async () => {
  const { CONFLICTS, readStances, withoutOpponents } = await import('./conflicts.js');
  const { LEADERS, STATES, PARTIES, FAMILIES } = await import('./data.js');
  const all = [...PROFILES, ...LEADERS, ...STATES, ...PARTIES];
  for (const c of CONFLICTS) for (const name of c.sides.join('|').split('|')) assert.equal(all.filter((x) => name === x.name || name === `${x.name}/${x.country}`).length, 1, `${c.id}: ${name}`);
  const names = (stances) => new Set(withoutOpponents(all, stances).map((x) => x.name));
  const palestine = names(readStances('90')), ukraine = names(readStances('50.80')), russia = names(readStances('50.20'));
  assert.ok(!palestine.has('Benjamin Netanyahu') && !palestine.has('Political Zionism') && palestine.has('Vladimir Putin'));
  assert.ok(!ukraine.has('Vladimir Putin') && ukraine.has('Volodymyr Zelenskyy') && ukraine.has('Benjamin Netanyahu'));
  assert.ok(russia.has('Vladimir Putin') && !russia.has('Volodymyr Zelenskyy'));
  assert.ok(!ukraine.has('Russia') && !ukraine.has('United Russia') && ukraine.has('Ukraine'));
  const parties = withoutOpponents(PARTIES, readStances('50.50.50.10')).filter((x) => x.name === 'Democratic Party').map((x) => x.country);
  assert.ok(parties.includes('United States') && !parties.includes('South Korea'), 'only the party of that country');
  assert.equal(withoutOpponents(all, readStances('50')).length, all.length, 'the middle takes no side');
  assert.equal(withoutOpponents(all, undefined), all, 'skipped');
  for (const end of ['0', '100']) {
    const left = withoutOpponents(PROFILES, readStances(CONFLICTS.map(() => end).join('.')));
    assert.equal(new Set(left.map((p) => p.family)).size, Object.keys(FAMILIES).length, 'a family lost all its ideologies');
  }
});

test('conflicts: stances survive result and comparison links, broken ones count as skipped', async () => {
  const { friendHash, ownHash, readHash, readLink, resultHash } = await import('./friend.js');
  const { CONFLICTS, readStances } = await import('./conflicts.js');
  const scores = AXES.map(() => 50), stances = CONFLICTS.map((_, k) => k * 10);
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

test('together: an item missing from one ranking is left out', async () => {
  const { together } = await import('./score.js');
  const mk = (...slugs) => slugs.map((slug) => ({ slug, name: slug, score: 50 }));
  assert.deepEqual(together(mk('a', 'b'), mk('b', 'c')).map((x) => x.slug), ['b']);
});

test('conflicts: on the map, opposing states lose points by how strongly you lean', async () => {
  const { STATES } = await import('./data.js');
  const { lowerOpponents, readStances } = await import('./conflicts.js');
  const ranked = rankProfiles(STATES.find((s) => s.name === 'Russia').vector, STATES);
  const score = (stances, name) => lowerOpponents(ranked, readStances(stances)).find((s) => s.name === name).score;
  assert.deepEqual(['50', '60', '90', '10'].map((v) => score(`50.${v}`, 'Russia')), [100, 90, 60, 100]);
  assert.equal(score('50.90', 'Ukraine'), score('50', 'Ukraine'), 'your own side keeps its score');
  const all = lowerOpponents(ranked, readStances('0.100.100.100.100.100.100')).map((s) => s.score);
  assert.ok(all.every((v, k) => v >= 0 && (!k || v <= all[k - 1])), 'ranked, never below 0');
  assert.equal(lowerOpponents(ranked, undefined), ranked, 'skipped');
});

test('regions: everybody has a place, and every region has somebody to show whatever the conflict answers', async () => {
  const { LEADERS, STATES, PARTIES } = await import('./data.js');
  const { REGIONS, countriesOf, inRegions } = await import('./regions.js');
  const { CONFLICTS, withoutOpponents } = await import('./conflicts.js');
  const known = new Set(REGIONS.flatMap((r) => [...r.codes]));
  for (const x of [...LEADERS, ...STATES, ...PARTIES]) assert.ok(countriesOf(x).length && countriesOf(x).every((c) => known.has(c)), `${x.name}: ${countriesOf(x)}`);
  const lists = { leaders: LEADERS, parties: PARTIES, present: STATES.filter((s) => s.kind === 'present'), historical: STATES.filter((s) => s.kind === 'historical') };
  for (const { id } of REGIONS) for (const [kind, list] of Object.entries(lists)) {
    const here = inRegions(list, [id]);
    assert.ok(here.length, `${id}: no ${kind}`);
    for (let n = 0; n < 2 ** CONFLICTS.length; n++) // the cards and the analysis need at least one of each
      assert.ok(withoutOpponents(here, CONFLICTS.map((_, k) => (n >> k & 1) * 100)).length, `${id}: no ${kind} left with answers ${n}`);
  }
});

test('regions: who is in, US states, combinations and links', async () => {
  const { LEADERS, STATES, US_STATES } = await import('./data.js');
  const { inRegions, readRegions, regionText } = await import('./regions.js');
  const { readHash, resultHash, friendHash, ownHash } = await import('./friend.js');
  const has = (list, ids, name) => inRegions(list, ids).some((x) => x.name === name);
  assert.ok(has(LEADERS, ['europe'], 'Emmanuel Macron') && !has(LEADERS, ['europe'], 'Donald Trump') && has(STATES, ['middle-east'], 'Egypt') && has(STATES, ['europe'], 'England'));
  for (const name of ['G. W. F. Hegel', 'Martin Luther', 'Carl Menger']) assert.ok(has(LEADERS, ['western-europe'], name) && !has(LEADERS, ['eastern-europe'], name), name);
  assert.ok(has(LEADERS, ['eastern-europe'], 'Jan Hus') && !has(STATES, ['north-america'], 'Postwar Denmark'));
  assert.equal(inRegions(LEADERS, undefined), LEADERS);
  for (const [id, n] of [['north-america', 50], ['americas', 50], ['atlantic', 50], ['latin-america', 0], ['eurasia', 0]]) assert.equal(inRegions(US_STATES, [id]).length, n, id);
  assert.equal(inRegions(LEADERS, ['europe', 'asia', 'africa']).length, inRegions(LEADERS, ['eurafrasia']).length);
  assert.equal(regionText(undefined), 'Whole World');
  assert.equal(regionText(['europe', 'africa']), 'Europe + Africa');
  for (const bad of [undefined, '', 'x', '<b>']) assert.equal(readRegions(bad), undefined);
  const scores = AXES.map(() => 50), regions = ['europe', 'africa'], stances = [0, 10, 20, 30, 40, 50, 60];
  for (const p of [{ religion: undefined, regions }, { religion: 'catholic', stances, regions }, { religion: 'catholic', regions }]) {
    assert.deepEqual(readHash(`#${resultHash({ scores, ...p })}`).me, { scores, ...p });
    const me = { scores, ...p, name: 'A' }, friend = { ...me, name: 'B', questions: 40 };
    assert.deepEqual(readHash(friendHash(me, friend)), { me, friends: [friend] });
    assert.equal(ownHash(friendHash(me, friend)), `#${resultHash(me)}`);
  }
});

test('regions: excluding hides exactly what picking shows, in links and comparisons too', async () => {
  const { LEADERS, PARTIES, STATES, US_STATES } = await import('./data.js');
  const { REGIONS, inRegions, joinRegions, partsOf, readRegions, regionText, simplify } = await import('./regions.js');
  const { readHash, resultHash } = await import('./friend.js');
  for (const { id } of REGIONS) for (const list of [LEADERS, STATES, PARTIES, US_STATES]) {
    const shown = new Set(inRegions(list, [id]));
    assert.deepEqual(inRegions(list, ['not', id]), list.filter((x) => !shown.has(x)), id);
  }
  assert.deepEqual(readRegions('not.europe.balkans'), ['not', 'europe']);
  for (const all of ['not', 'not.x', 'not.americas.eurafrasia.oceania']) assert.equal(readRegions(all), undefined, all);
  assert.equal(regionText(['not', 'europe', 'africa']), 'Whole World without Europe + Africa');
  const me = { scores: AXES.map(() => 50), religion: 'catholic', regions: ['not', 'europe'] };
  assert.deepEqual(readHash(`#${resultHash(me)}`).me, me);
  for (const [choices, want] of [[[], undefined], [[['europe'], undefined], undefined], [[['europe'], ['africa']], ['europe', 'africa']], [[['not', 'europe'], ['europe']], undefined],
    [[['not', 'europe'], ['not', 'eurasia']], ['not', 'europe']], [[['not', 'americas'], ['north-america']], ['not', 'latin-america']]]) assert.deepEqual(joinRegions(choices), want);
  // Even with a single part of the world left there is somebody to show.
  const small = REGIONS.map((r) => r.id).filter((id) => partsOf(id)[0] === id);
  for (const id of small) for (const list of [LEADERS, STATES, PARTIES]) assert.ok(inRegions(list, ['not', ...simplify(small.filter((x) => x !== id))]).length, id);
});

test('regions: parts join into the bigger region, which really holds them', async () => {
  const { REGIONS, partsOf, readRegions, simplify } = await import('./regions.js');
  const codes = (id) => REGIONS.find((r) => r.id === id).codes;
  for (const { id } of REGIONS) for (const p of partsOf(id)) for (const c of codes(p)) assert.ok(codes(id).has(c), `${id} lacks ${c} from ${p}`);
  const is = (ids, want) => assert.deepEqual(simplify(ids).sort(), want.sort(), String(ids));
  is(['north-america', 'latin-america'], ['americas']);
  is(['americas', 'latin-america'], ['americas']);
  is(['europe', 'balkans'], ['europe']);
  is(['europe', 'asia'], ['eurasia']);
  is(['eurasia', 'africa'], ['eurafrasia']);
  is(['north-africa', 'black-africa', 'oceania'], ['africa', 'oceania']);
  is(['north-america', 'western-europe', 'northern-europe'], ['atlantic']);
  is(['americas', 'europe', 'atlantic'], ['americas', 'europe']);
  is(['americas', 'east-asia'], ['americas', 'east-asia']);
  is(['americas', 'eurafrasia', 'oceania'], []);
  is([], []);
  for (const { id } of REGIONS) is([id], [id]);
  assert.deepEqual(readRegions('americas.north-america'), ['americas'], 'links made before');
  assert.equal(readRegions('americas.eurafrasia.oceania'), undefined, 'everything is the whole world');
});
