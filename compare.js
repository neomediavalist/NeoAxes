// You and one leader together: compare.html?q=<questions>&vs=<leader>#<your scores>;<religion>
// or you and one or two friends: compare.html?q=<questions>#<see friend.js>. Then everybody goes by name instead of "You" and "Them".
// or two leaders, by name too and without any result of yours: compare.html?leader=<leader>&vs=<leader>
import { AXES, ERAS, FAMILIES, LEADERS, MODERN_ERAS, PARTIES, PROFILES, STATES, US_STATES, applyReligion, religionBonus } from './data.js';
import { esc } from './catalog.js';
import { hasOldResult, ownHash, readHash, resultHash } from './friend.js';
import { lowerOpponents, withoutOpponents } from './conflicts.js';
import { inRegions, joinRegions, regionText } from './regions.js';
import { intensity, rankProfiles, together } from './score.js';
import { distinction } from './distinction.js';
import { approximateValues } from './values.js';
import { SPOKES, compass, faceHtml, flagHtml, logoIcon, mountDetail, notFound, oldResult, partyPic, poleIcon, valuePill, word } from './detail.js';
import { drawComparison } from './card.js';
import { mapSection, mountMap } from './statemap.js';
import { governmentSection, mountGovernment } from './government.js';
import { mountSpectra } from './spectra.js';
import { PICKER, SEARCH, mountPicker } from './picker.js';

const $ = (id) => document.getElementById(id);
const query = new URLSearchParams(location.search), q = query.get('q');
const { me: self, friends } = readHash(location.hash);
const withFriends = friends.length > 0, trio = friends.length > 1;
const bySlug = (slug) => LEADERS.find((x) => x.slug === slug);
const pair = !withFriends && query.has('leader'), first = bySlug(query.get('leader')); // two leaders
const named = withFriends || pair; // everybody goes by name
const religion = pair ? first?.religion : self?.religion;
const ALL = trio ? 'all three of you' : pair ? 'both leaders' : 'both of you', ALL_CAP = ALL[0].toUpperCase() + ALL.slice(1);
const COLOR_VARS = ['--me', '--them', '--third'];
const listed = (names) => (names.length > 2 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names.join(' and '));

/** Every catalogue ranked for one person, and their values. Leaves the catalogues adapted to that person's religion. */
function rankAll(vector, faithId, stances, regions) {
  const faith = applyReligion(faithId), bonus = religionBonus(faithId, vector);
  const [ideologies, leaders, states, usStates, parties] = [PROFILES, LEADERS, STATES, US_STATES, PARTIES].map((list) => rankProfiles(vector, withoutOpponents(list === PROFILES ? list : inRegions(list, regions), stances), bonus));
  return { vector, allStates: lowerOpponents(rankProfiles(vector, STATES, bonus), stances), ideologies, leaders, states, usStates, parties, values: approximateValues(vector, faith?.sets ? null : faith?.icon), fam: FAMILIES[ideologies[0].family] };
}

/* In everything below, `people` = [you, the leader], [you, friend, friend?] or [leader, leader]. Each has their rankAll(), and, safe to put in HTML:
   `name`, `label` (short: You / Them / their name), `to` ("closer to …"), `whose` (heads their own cards) and `page` (their result or profile). */

/** One bar per person; `values` in the order of `people`. */
const bars = (people, values) => `<span class="pair">${people.map((p, k) =>
  `<span><small title="${p.name}">${p.label}</small><i><u style="width:${values[k]}%"></u></i><em>${values[k]}%</em></span>`).join('')}</span>`;

const spread = (people, id) => { const v = people.map((p) => p.vector[id]); return Math.max(...v) - Math.min(...v); };

function axisRows(people) {
  return `<div class="analysis vs-axes">${AXES.map((a) => {
    const values = people.map((p) => p.vector[a.id]), gap = spread(people, a.id);
    const clear = values.every((v) => intensity(v) !== 'Balanced'), sides = new Set(values.map((v) => v >= 50));
    const verdict = gap <= 10 ? 'Nearly the same' : clear && sides.size > 1 ? 'Opposite sides' : clear ? 'Same side' : gap <= 25 ? 'Fairly close' : 'Apart';
    const spot = (p, k) => (p.face ? `<span class="am" style="left:${values[k]}%">${p.face(30)}</span>` : `<b class="am-you am-${k}" style="left:${values[k]}%">${p.label}</b>`);
    return `<article class="an-row" style="--l:${a.colors[0]};--r:${a.colors[1]};--pc:${a.colors[+(values[1] >= 50)]}">
      <div class="an-head"><h3>${a.label}</h3><span style="color:var(--ink)">${verdict}${gap ? ` · ${trio ? 'up to ' : ''}${gap} apart` : ''}</span></div>
      <p class="vs-words">${people.map((p) => `${p.name}: ${word(p.vector, a.id)}`).join('<br>')}</p>
      <div class="an-track" role="img" aria-label="From ${a.left} 0 to ${a.right} 100: ${people.map((p, k) => `${p.name} ${values[k]}`).join(', ')}">${people.map(spot).reverse().join('')}</div>
      <div class="poles"><span>${poleIcon(a.icons[0])}${a.left}</span><span>${a.right}${a.logo ? logoIcon(a.logo) : poleIcon(a.icons[1])}</span></div>
    </article>`;
  }).join('')}</div>`;
}

function agreement(people) {
  const gaps = AXES.map((a) => ({ a, gap: spread(people, a.id) })).sort((x, y) => x.gap - y.gap);
  const list = (items) => `<ul>${items.map(({ a, gap }) => `<li><b>${a.label}</b> ${gap ? `${trio ? 'up to ' : ''}${gap} ${gap === 1 ? 'point' : 'points'} apart` : 'same score'}</li>`).join('')}</ul>`;
  const unusual = (p) => {
    const { unusual: u } = distinction({ vector: p.vector }, PROFILES, AXES);
    return `<article class="dcard"><span class="chip">${p.whose} most unusual position</span><h3>${AXES.find((a) => a.id === u.axis).label}</h3>
      <div class="big">${u.pct}%</div><p>of the ideologies lean less toward ${u.pole.toLowerCase()} than ${p.name === 'You' ? 'you do' : p.name}.</p></article>`;
  };
  return `<div class="dist vs-sum"><article class="dcard strong"><h3>${pair ? 'They' : 'You'} agree most on</h3>${list(gaps.slice(0, 3))}</article>
    <article class="dcard"><h3>${pair ? 'They' : 'You'} disagree most on</h3>${list(gaps.slice(-3).reverse())}</article>
    ${people.map(unusual).join('')}</div>`;
}

function sharedValues(people) {
  return `<div class="vs-vals">${people.map((p) => `<b>${p.name}</b>`).join('')}${people[0].values.map((x, k) => (people.every((p) => p.values[k].value === x.value)
    ? valuePill({ ...x, label: `${x.label} · ${ALL}` }, `v0-${k}`).replace('class="val"', 'class="val both"')
    : people.map((p, i) => valuePill({ ...p.values[k], label: `${trio ? `<span class="who">${p.name} · </span>` : ''}${p.values[k].label}` }, `v${i}-${k}`)).join(''))).join('')}</div>`;
}

const KINDS = {
  ideology: { pic: (x) => `<span class="tag" style="--c:${FAMILIES[x.family].c};--bg:${FAMILIES[x.family].bg}">${FAMILIES[x.family].name}</span>`, sub: () => '' },
  leader: { pic: (x) => faceHtml(x, 52), sub: (x) => `${x.role}, ${x.place} · ${x.years}` },
  state: { pic: (x) => flagHtml(x, 120), sub: (x) => x.regime },
  party: { pic: (x) => partyPic(x), sub: (x) => `${x.country} · ${x.years}` },
};

/** Closest to everyone (`items` from together()), then what is closer to just one person. tabs: [label, list => list], after the one called `first` with everything. */
function sharedPanel(kind, items, people, tabs = [], first = 'All') {
  const { pic, sub } = KINDS[kind], url = (x) => `${kind}.html?id=${x.slug}`;
  tabs = [[first, (list) => list.slice(0, 6)], ...tabs];
  const split = (p, k) => {
    const lead = (x) => x.scores[k] - Math.max(...x.scores.filter((_, i) => i !== k)); // how much closer than to anyone else here
    return `<div><h4 class="minor">Closer to ${p.to}</h4><div class="picks">${items.filter((x) => lead(x) > 0).sort((a, b) => lead(b) - lead(a)).slice(0, 3)
      .map((x) => `<a href="${url(x)}" title="${people.map((o, i) => `${o.name} ${x.scores[i]}%`).join(', ')}">${x.name} <span>${x.scores.map((s) => `${s}%`).join(' / ')}</span></a>`).join('')}</div></div>`;
  };
  return `${tabs.length > 1 ? `<div class="seg" role="tablist">${tabs.map(([label], k) => `<button type="button" role="tab" aria-selected="${k === 0}">${label}</button>`).join('')}</div>` : ''}
    ${tabs.map(([, pick], k) => `<div class="cpane duos" role="tabpanel"${k ? ' hidden' : ''}>${pick(items).map((x) => `<a class="duo" href="${url(x)}">${pic(x)}<h3>${x.name}</h3>${sub(x) ? `<small>${sub(x)}</small>` : ''}${bars(people, x.scores)}</a>`).join('')}</div>`).join('')}
    <div class="splits">${people.map(split).join('')}</div>`;
}

const closestIn = (person, f) => person.ideologies.find((p) => p.family === f);

/** The spectra wheel with each family's wedge split between the people: yours in full colour, the others' paler. */
function sharedSpectra(people) {
  const fams = SPOKES.map((f) => ({ f, scores: people.map((p) => closestIn(p, f).score) }));
  const all = fams.flatMap((x) => x.scores), lo = Math.min(...all), hi = Math.max(...all);
  const C = 180, R0 = 58, R = 172, step = (2 * Math.PI) / fams.length, n = people.length;
  const len = (v) => R0 + (R - R0) * (hi > lo ? 0.18 + 0.82 * (v - lo) / (hi - lo) : 1);
  const at = (a, r) => `${(C + Math.cos(a) * r).toFixed(1)} ${(C + Math.sin(a) * r).toFixed(1)}`;
  const wedge = (a0, a1, r) => `M${at(a0, R0)} L${at(a0, r)} A${r} ${r} 0 0 1 ${at(a1, r)} L${at(a1, R0)} A${R0} ${R0} 0 0 0 ${at(a0, R0)}Z`;
  const mine = named ? `${people[0].name}’s` : 'yours', part = trio ? 'part' : 'half';
  return `<p class="vs-note">Each family has ${trio ? 'three parts' : 'two halves'}: ${mine} in full colour, ${people[1].name}’s paler${trio ? `, ${people[2].name}’s palest` : ''}. The longer the ${part}, the closer that family.</p>
    <div class="spectra vs-spec"><div class="sp-rose"><svg viewBox="0 0 360 360" role="img" aria-label="Closeness of ${listed(people.map((p) => p.to))} to each political family; the numbers are in the list">${fams.map(({ f, scores }, k) => {
      const a = k * step - Math.PI / 2 + 0.03, w = (step - 0.06) / n;
      return people.map((p, i) => `<path class="sp-w part${i}" d="${wedge(a + i * w, a + (i + 1) * w, len(scores[i]))}" data-f="${f}" style="fill:${FAMILIES[f].c}"><title>${FAMILIES[f].name}, ${p.to}: ${scores[i]}%</title></path>`).join('');
    }).join('')}</svg><div class="sp-core" aria-live="polite"></div></div>
    <div class="vs-fams">${[...fams].sort((x, y) => Math.min(...y.scores) - Math.min(...x.scores)).map(({ f, scores }) => {
      const mix = (share) => `color-mix(in srgb, ${FAMILIES[f].c} ${share}%, var(--paper))`;
      return `<button type="button" data-f="${f}" style="--me:${FAMILIES[f].c};--them:${mix(trio ? 60 : 50)};--third:${mix(30)}"><b>${FAMILIES[f].name}</b>${bars(people, scores)}</button>`;
    }).join('')}</div></div>`;
}

/** A family clicked in the spectra: the ideology in it that is closest to each person. */
function familyPopup(f, people) {
  const dlg = document.createElement('dialog');
  dlg.className = 'popup fam-pop';
  dlg.style.cssText = `--c:${FAMILIES[f].c}`;
  dlg.innerHTML = `<button class="pop-x" type="button" aria-label="Close">✕</button><small>Political family</small><h2>${FAMILIES[f].name}</h2>
    ${people.map((p) => {
      const x = closestIn(p, f);
      return `<p>Closest to ${p.to}<br><a class="pop-match" href="ideology.html?id=${x.slug}">${x.name} · ${x.score}%</a></p>`;
    }).join('')}`;
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('.pop-x')) dlg.close(); });
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
}

const match = (a, b) => rankProfiles(a.vector, [{ name: '', ...b }], religionBonus(a.religion, a.vector))[0].score;
// Friends: the mean of both directions (shared religion can count differently), so everybody sees the same number.
const mutual = (a, b) => Math.round((match(a, b) + match(b, a)) / 2);

/** `raw` = you and the others as { name, vector, religion, questions }; a leader is their whole catalogue entry. For two leaders, `me` is the first. */
function show(raw) {
  const [me, ...others] = raw, leader = named ? null : others[0], slugs = raw.map((p) => p.slug);
  // Everybody's regions together, so different choices still leave something to share; leaders have none.
  const pickers = raw.filter((p) => !p.slug), regions = joinRegions(pickers.map((p) => p.regions));
  const ranked = others.map((p) => rankAll(p.vector, p.religion, p.stances, regions));
  ranked.unshift(rankAll(me.vector, religion, me.stances, regions)); // yours last: the page keeps your religion's symbols
  query.delete('vs');
  const back = `result.html${query.size ? `?${query}` : ''}${ownHash(location.hash)}`;
  const people = ranked.map((r, k) => {
    const name = esc(raw[k].name), p = raw[k];
    if (leader) return { ...r, ...(k ? { name, label: 'Them', to: name, whose: 'Their', page: `leader.html?id=${leader.slug}`, face: (size) => faceHtml(leader, size) } : { name, label: 'You', to: 'you', whose: 'Your', page: esc(back) }) };
    return { ...r, name, label: name, to: name, whose: `${name}’s`, page: pair ? `leader.html?id=${p.slug}` : esc(k ? `result.html${p.questions ? `?q=${p.questions}` : ''}#${resultHash(p)}` : back) };
  });
  const matches = leader ? [{ score: match(me, leader) }]
    : raw.flatMap((a, i) => raw.slice(i + 1).map((b) => ({ names: [a.name, b.name], score: pair ? rankProfiles(a.vector, [b])[0].score : mutual(a, b) }))); // two leaders: the same number as on their own pages
  const score = matches[0].score;
  const both = Object.fromEntries(['ideologies', 'leaders', 'states', 'usStates', 'parties'].map((key) =>
    [key, together(...people.map((p) => p[key].filter((x) => key !== 'leaders' || !slugs.includes(x.slug))))]));
  const only = (keep) => (list) => list.filter(keep).slice(0, 6);
  const government = leader ? `My government with ${leader.name}` : `${listed(raw.map((p) => p.name))}’s government`;
  document.body.classList.toggle('named', named);
  document.body.classList.toggle('trio', trio);
  document.body.classList.toggle('two-leaders', pair);
  // Everybody's bars take their family's colour, or a grey one when someone before them has it already.
  const fams = people.map((p) => p.fam), greys = ['var(--faint)', 'var(--muted)'];
  document.body.style.cssText = `--c:${fams[0].c};--bg:${fams[0].bg};${fams.map((f, k) => `${COLOR_VARS[k]}:${fams.indexOf(f) < k ? greys.shift() : f.c}`).join(';')}`;
  const side = (p) => `<div style="--c:${p.fam.c};--bg:${p.fam.bg}"><small>${p.name}</small><span class="tag">${p.fam.name}</span><h2>${p.ideologies[0].name}</h2></div>`;
  const ring = `<div class="ring" style="--p:${score}" role="img" aria-label="${score}% match"><b>${score}%</b><small>MATCH</small></div>`;
  const title = listed(raw.map((p) => p.name));

  mountDetail({
    title,
    description: pair ? `${title}: positions on the 20 axes, agreements and differences.` : `${trio ? 'Three' : 'Two'} NeoAxes results side by side.`,
    hero: `<header class="vh"><h1>${esc(title)}</h1><div class="vh-top">${people.map(side).join(trio ? '' : ring)}</div>
      ${trio ? `<ul class="vs-match">${matches.map((m) => `<li><b>${m.score}%</b> ${esc(m.names.join(' and '))}</li>`).join('')}</ul>` : ''}
      <p>${leader ? `<a href="${people[0].page}">Back to your result</a> · <a href="${people[1].page}">More about ${people[1].name}</a>` : people.map((p) => `<a href="${p.page}">${pair ? `More about ${p.name}` : `${p.name}’s result`}</a>`).join(' · ')}</p>${pair ? '' : `<p>Leaders, parties and countries from: <b>${regionText(regions)}</b></p>`}</header>`,
    sections: [
      ['card', 'Image', `${ALL_CAP} in one image`, `<canvas id="vs-canvas"${trio ? ' style="aspect-ratio:4348/2506"' : ''} role="img" aria-label="From left to right: the results of ${listed(people.map((p) => p.to))}"></canvas>
        <div class="vs-acts"><button class="btn" id="vs-dl" type="button" disabled>Drawing…</button>${named ? ' <button class="btn" id="vs-copy" type="button">Copy link to this page</button>' : ''}</div>`],
      ['profile', '20 axes', `${ALL_CAP} on the 20 axes`, axisRows(people)],
      ['distinction', 'Agreement', 'Where you agree and disagree', agreement(people)],
      ['compass', 'Compass', 'Political compass', compass(me.vector, people[0].fam.name, people.slice(1).map((p) => ({ name: p.name, vector: p.vector, politically: p.fam.name, face: p.face?.(24) })), people[0].name)],
      ['values', 'Values', leader ? 'Your values and theirs' : `The values of ${ALL}`, sharedValues(people)],
      ['ideologies', 'Ideologies', `Ideologies closest to ${ALL}`, sharedPanel('ideology', both.ideologies, people)],
      ['leaders', 'Leaders', `Leaders closest to ${ALL}`, sharedPanel('leader', both.leaders, people, [['Modern', only((x) => MODERN_ERAS.has(x.era))], ['Historical', only((x) => !MODERN_ERAS.has(x.era))],
        ['By era', (list) => Object.keys(ERAS).map((era) => list.find((x) => x.era === era)).filter(Boolean)]])],
      ['states', 'States', `States closest to ${ALL}`, sharedPanel('state', both.states, people, [['Present-day', only((x) => x.kind === 'present')], ['Historical', only((x) => x.kind === 'historical')], ...(both.usStates.length ? [['US states', () => both.usStates.slice(0, 6)]] : [])], 'Countries')],
      ['map', 'Map', `Map of states close to ${ALL}`, `<p class="vs-note">Each state counts with the ${trio ? 'lowest of your three' : `lower of ${pair ? 'the' : 'your'} two`} matches, so a dark one is close to ${ALL}.</p>${mapSection()}`],
      ['spectra', 'Spectra', 'Political spectra', sharedSpectra(people)],
      ['parties', 'Parties', `Parties closest to ${ALL}`, sharedPanel('party', both.parties, people, [['Present-day', only((x) => !x.historical)], ['Historical', only((x) => x.historical)]])],
      ['government', 'Government', leader ? `Your government with ${people[1].name}` : esc(government), `<p class="vs-note">Ministers are picked for the middle ground between ${pair ? 'the two' : trio ? 'you three' : 'you two'}.</p>${governmentSection()}`],
      ['compare', 'Compare', pair ? `Compare ${people[0].name} with someone else` : 'Compare with someone else', pair ? SEARCH : PICKER],
    ],
  });

  for (const seg of document.querySelectorAll('.seg')) seg.addEventListener('click', (e) => {
    const tab = e.target.closest('button');
    if (!tab) return;
    const panes = seg.parentNode.querySelectorAll('.cpane');
    [...seg.children].forEach((b, k) => { b.setAttribute('aria-selected', b === tab); panes[k].hidden = b !== tab; });
  });
  const mine = people[0].leaders;
  mountPicker([...mine, ...LEADERS.filter((x) => !mine.some((l) => l.slug === x.slug))].filter((x) => !slugs.includes(x.slug))); // opponents last: found by name, not suggested
  mountMap(together(...people.map((p) => p.allStates)), both.usStates, trio ? 'all of you' : pair ? 'both leaders' : 'you both', both.states);
  $('map').addEventListener('click', (e) => { const s = e.target.closest('[data-slug]'); if (s) location.assign(`state.html?id=${s.dataset.slug}`); });
  const wheel = document.querySelector('.spectra');
  mountSpectra(wheel, (f) => `<span style="--c:${FAMILIES[f].c};color:var(--ct, var(--c))">${FAMILIES[f].name}</span>${people.map((p) => `<b>${closestIn(p, f).score}%</b><small>${p.label}</small>`).join('')}`);
  wheel.addEventListener('click', (e) => { const el = e.target.closest('[data-f]'); if (el) familyPopup(el.dataset.f, people); });
  const middle = Object.fromEntries(AXES.map((a) => [a.id, Math.round(raw.reduce((sum, p) => sum + p.vector[a.id], 0) / raw.length)]));
  mountGovernment($('government'), middle, rankProfiles(middle, raw.reduce((list, p) => withoutOpponents(list, p.stances), inRegions(LEADERS, regions)).filter((x) => !slugs.includes(x.slug))), (x) => location.assign(`leader.html?id=${x.slug}`), fams[0].c, me.questions, { colors: fams.slice(1).map((f) => f.c), title: government, theirs: pair }, pair ? '' : regionText(regions));

  const canvas = $('vs-canvas'), dl = $('vs-dl');
  drawComparison(canvas, { ...me, user: me.vector }, leader ? [{ ...leader, score }] : others.map((p) => ({ ...p, named: true })), matches)
    .then(() => { dl.disabled = false; dl.textContent = 'Download image'; }, () => { dl.textContent = 'Could not draw the image'; })
    .finally(() => applyReligion(religion)); // drawing the others switched to their religion
  dl.addEventListener('click', () => canvas.toBlob((blob) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = pair ? `neoaxes-${slugs.join('-and-')}.png` : leader ? `neoaxes-me-and-${leader.slug}.png` : 'neoaxes-friends.png'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }, 'image/png'));
  $('vs-copy')?.addEventListener('click', async (e) => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText(location.href); b.textContent = 'Link copied'; }
    catch { b.textContent = 'Copy the address bar instead'; }
  });
}

const byAxis = (scores) => Object.fromEntries(AXES.map((a, k) => [a.id, scores[k]]));
const others = withFriends ? friends.map((f) => ({ ...f, vector: byAxis(f.scores) })) : [bySlug(query.get('vs'))].filter(Boolean);
if (pair) {
  if (first && others.length) show([first, ...others]);
  else notFound('Leader', 'leaders.html', 'Back to all leaders');
} else if (hasOldResult(location.hash)) oldResult();
else if (!self) location.replace('quiz.html'); // no valid result in the link: take the quiz
else if (!others.length) notFound('Leader', 'leaders.html', 'Back to all leaders');
else show([{ name: 'You', ...self, vector: byAxis(self.scores), questions: q === 'custom' ? q : Number(q) || null }, ...others]);
addEventListener('hashchange', () => location.reload()); // another result's link opened in this tab
