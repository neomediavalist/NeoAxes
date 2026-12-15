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

test('approximate values: 6 values reading every axis but Praxis and Piety, correct cells at the extremes', async () => {
  const { VALUES, approximateValues } = await import('./values.js');
  assert.equal(VALUES.length, 6);
  assert.deepEqual(new Set(VALUES.flatMap((d) => d.axes)), new Set(AXES.map((a) => a.id).filter((id) => id !== 'praxis' && id !== 'piety')));
  const all = (n) => Object.fromEntries(AXES.map((a) => [a.id, n]));
  const at = (vec) => Object.fromEntries(approximateValues(vec).map((x) => [x.id, x.value]));
  assert.deepEqual(at(all(0)), { economy: 'Cooperative socialism', governance: 'Direct democracy', order: 'Libertarian pacifism',
    society: 'Progressivism', nation: 'Cosmopolitanism', future: 'Deep ecology' });
  assert.deepEqual(at(all(100)), { economy: 'Laissez-faire capitalism', governance: 'Technocracy', order: 'Authoritarian state',
    society: 'Religious traditionalism', nation: 'Ethno-nationalism', future: 'Accelerationism' });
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
  assert.equal(withImage.length, 183, 'an image key did not match any party');
  assert.ok(PARTIES.every((p) => !(p.flag && p.logo)));
});

test('axes: two different pole colours and two distinct pole icons each', () => {
  const all = AXES.flatMap((a) => a.icons);
  assert.ok(AXES.every((a) => a.colors.length === 2 && a.colors.every((c) => /^#[0-9a-f]{6}$/i.test(c)) && a.colors[0] !== a.colors[1] && a.icons.length === 2));
  assert.equal(new Set(all).size, all.length, 'two poles share an icon');
});

test('individualism: computed from Freedom, Identity, World and Power, 0 = collective', async () => {
  const { individualism } = await import('./score.js');
  const all = (n) => Object.fromEntries(AXES.map((a) => [a.id, n]));
  assert.equal(individualism(all(0)), 100);
  assert.equal(individualism(all(100)), 0);
  assert.equal(individualism({ ...all(50), auth: 10, identity: 10, world: 10, state: 10 }), 90);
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
