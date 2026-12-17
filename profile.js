// The page of one ideology, state, leader or party; <body data-page> says which kind.
import { ERAS, FAMILIES, LEADERS, PARTIES, PROFILES, STATES, STATE_KINDS, AUTONOMOUS_REGIONS, applyReligion, religionBonus } from './data.js';
import { CONFLICTS, rankFor } from './filters.js';
import { ISSUES } from './issues.js';
import { HISTORY } from './history.js';
import { issuesOf, stancesOf } from './guesses.js';
import { axisBars, distinctionCards, compass, ideologyCards, stateCards, leaderCards, partyCards, faceHtml, flagHtml, partyPic, sourceLink, notFound, mountDetail, closest, religionCard, lastResult } from './detail.js';

const slug = new URLSearchParams(location.search).get('id');

const NOTES = {
  ideology: ['an ideology itself takes no official side here', 'the ideology itself takes no official side here', 'the ideology itself took no side, or came later'],
  leader: ['there is no clear public information about their stance, or they died before the conflict began', 'there is no clear public information about their view, or nobody asked the question in their time', 'there is no clear public information about their view, or they were not part of it'],
  state: ['there is no clear public information about its stance, or it was gone before the conflict began', 'there is no clear public information about its policy, or nobody asked the question in its time', 'it took no clear part, or was not there at the time'],
  party: ['there is no clear public information about its stance, or it was gone before the conflict began', 'there is no clear public information about its position, or nobody asked the question in its time', 'it took no clear part, or was not there at the time'],
};
/** The sections 'Conflicts', 'Issues' and 'History'. */
function stanceSections(x) {
  const { scores, guesses } = stancesOf(x);
  return [['conflicts', 'Conflicts', CONFLICTS], ['issues', 'Issues', ISSUES], ['history', 'History', HISTORY]].map(([id, label, list], k) => [id, label, `Where ${x.name} stands on ${id === 'history' ? 'historical conflicts' : id}`,
    (list.some((c) => guesses.has(c.id)) ? `<p class="guess-note" role="note"><b>Some of this is a guess.</b> Where it says “guess”, ${NOTES[document.body.dataset.page][k]}. We only estimate where ${x.name} would stand.</p>` : '')
      + axisBars(scores, list, (side, c) => (!side ? 'No clear side' : k ? side + (guesses.has(c.id) ? ' (guess)' : '') : guesses.has(c.id) ? `Leans ${side} (guess)` : `Supports ${side}`))]);
}

const PAGES = {
  ideology() {
    const p = PROFILES.find((x) => x.slug === slug);

    if (!p) notFound('Ideology', 'ideologies.html', 'Back to all ideologies');
    else {
      const fam = FAMILIES[p.family];
      const faith = religionBonus(p.religion, p.vector); // a faith-tagged ideology leans toward people and places of that faith
      const others = rankFor(p, PROFILES.filter((x) => x !== p));
      document.body.style.cssText = `--c:${fam.c};--bg:${fam.bg}`;

      mountDetail({
        title: `${p.name} — position on the 20 axes`,
        description: p.desc,
        hero: `<article class="panel hero">
          <div class="hero-main"><span class="tag">${fam.name}</span><h1>${p.name}</h1><p>${p.desc}</p></div>
          <aside class="hero-side">
            ${closest(rankFor(p, LEADERS, faith)[0], 'leader')}
            ${closest(rankFor(p, PARTIES, faith)[0], 'party')}
            ${closest(rankFor(p, STATES, faith)[0], 'state')}
            <a class="mini-card" href="ideologies.html"><small>Family</small><b>${fam.name}</b></a>
            ${religionCard(p)}
          </aside>
        </article>`,
        sections: [
          ['profile', '20 axes', 'Profile on the 20 axes', axisBars(p.vector)],
          ['distinction', 'Distinction', `What sets ${p.name} apart`, distinctionCards(p, PROFILES, 'ideologies')],
          ['states', 'States', 'Closest states', stateCards(rankFor(p, STATES, faith).slice(0, 3))],
          ['compass', 'Compass', 'Political compass', compass(p.vector, fam.name, issuesOf(p))],
          ...stanceSections(p),
          ['others', 'Ideologies', 'Nearest ideologies', ideologyCards(others.slice(0, 3))],
          ['leaders', 'Leaders', 'Closest leaders', leaderCards(rankFor(p, LEADERS, faith).slice(0, 3))],
        ],
      });
    }
  },
  state() {
    const s = [...STATES, ...AUTONOMOUS_REGIONS].find((x) => x.slug === slug);

    if (!s) notFound('State', 'states.html', 'Back to all states');
    else {
      applyReligion(s.religion); // faith-neutral ideologies take on this one's faith, as they do for the quiz-taker
      const ideologies = rankFor(s, PROFILES, religionBonus(s.religion, s.vector));
      const pool = s.kind === 'region' ? AUTONOMOUS_REGIONS : STATES; // regions are compared with each other
      const others = rankFor(s, pool.filter((x) => x !== s));
      const leaders = rankFor(s, LEADERS, religionBonus(s.religion, s.vector));
      const fam = FAMILIES[ideologies[0].family];
      const parties = rankFor(s, PARTIES.filter((x) => x.country === s.name));
      document.body.style.cssText = `--c:${fam.c};--bg:${fam.bg}`;

      mountDetail({
        title: `${s.name} — political profile on the 20 axes`,
        description: `${s.name}: ${s.regime}. Its position on the 20 NeoAxes axes and closest ideologies.`,
        hero: `<article class="panel hero">
          <div class="hero-main"><span class="tag">${STATE_KINDS[s.kind]}${s.of ? ` · ${s.of}` : ''}</span><h1>${s.name}</h1><p>${s.regime}</p></div>
          <aside class="hero-side">
            ${flagHtml(s, 440, 'hero-flag')}
            ${sourceLink(s.flag)}
            <a class="mini-card" href="ideology.html?id=${ideologies[0].slug}"><small>Closest ideology</small><b>${ideologies[0].name}</b></a>
            ${closest(leaders[0], 'leader')}
            ${closest(rankFor(s, PARTIES, religionBonus(s.religion, s.vector))[0], 'party')}
            ${religionCard(s)}
          </aside>
        </article>`,
        sections: [
          ['profile', '20 axes', 'Profile on the 20 axes', axisBars(s.vector)],
          ['distinction', 'Distinction', `What sets ${s.name} apart`, distinctionCards(s, pool, 'states')],
          ['ideologies', 'Ideologies', 'Closest ideologies', ideologyCards(ideologies.slice(0, 3))],
          ['compass', 'Compass', 'Political compass', compass(s.vector, fam.name, issuesOf(s))],
          ...stanceSections(s),
          ['others', 'States', s.kind === 'region' ? 'Nearest autonomous regions' : 'Nearest states', stateCards(others.slice(0, 3))],
          ['leaders', 'Leaders', 'Closest leaders', leaderCards(leaders.slice(0, 3))],
          ...(parties.length ? [['parties', 'Movements', `Movements of ${s.name}`, partyCards(parties)]] : []),
        ],
      });
    }
  },
  async leader() {
    const { SEARCH, mountPicker } = await import('./friend.js'); // only this page needs it
    const l = LEADERS.find((x) => x.slug === slug);

    if (!l) notFound('Leader', 'leaders.html', 'Back to all leaders');
    else {
      applyReligion(l.religion); // faith-neutral ideologies take on this one's faith, as they do for the quiz-taker
      const ideologies = rankFor(l, PROFILES, religionBonus(l.religion, l.vector));
      const others = rankFor(l, LEADERS.filter((x) => x !== l));
      const states = rankFor(l, STATES, religionBonus(l.religion, l.vector));
      const fam = FAMILIES[ideologies[0].family];
      document.body.style.cssText = `--c:${fam.c};--bg:${fam.bg}`;
      const home = [...STATES, ...AUTONOMOUS_REGIONS].find((s) => s.name === l.place);
      const [query, scores] = lastResult().split('#'); // your saved result
      const compare = scores ? `compare.html${query ? `${query}&` : '?'}vs=${l.slug}#${scores}` : 'quiz.html';

      mountDetail({
        title: `${l.name} — political profile on the 20 axes`,
        description: `${l.name}, ${l.role.toLowerCase()} of ${l.place} (${l.years}). Their position on the 20 NeoAxes axes and closest ideologies.`,
        hero: `<article class="panel hero">
          <div class="hero-main"><span class="tag">${ERAS[l.era]}</span><h1>${l.name}</h1><p>${l.role} · ${home ? `<a href="state.html?id=${home.slug}">${l.place}</a>` : l.place} · ${l.years}</p>
            <a class="btn" href="${compare}">Compare with me</a>
            <details class="vs-other"><summary class="btn">Compare with another leader</summary>${SEARCH}</details></div>
          <aside class="hero-side">
            ${faceHtml(l, 150)}
            ${sourceLink(l.portrait)}
            <a class="mini-card" href="ideology.html?id=${ideologies[0].slug}"><small>Closest ideology</small><b>${ideologies[0].name}</b></a>
            ${closest(rankFor(l, PARTIES, religionBonus(l.religion, l.vector))[0], 'party')}
            ${religionCard(l)}
          </aside>
        </article>`,
        sections: [
          ['profile', '20 axes', 'Profile on the 20 axes', axisBars(l.vector)],
          ['distinction', 'Distinction', `What sets ${l.name} apart`, distinctionCards(l, LEADERS, 'leaders')],
          ['ideologies', 'Ideologies', 'Closest ideologies', ideologyCards(ideologies.slice(0, 3))],
          ['compass', 'Compass', 'Political compass', compass(l.vector, fam.name, issuesOf(l))],
          ...stanceSections(l),
          ['states', 'States', 'Closest states', stateCards(states.slice(0, 3))],
          ['others', 'Leaders', 'Nearest leaders', leaderCards(others.slice(0, 3))],
        ],
      });
      mountPicker(others, { leader: l.slug });
    }
  },
  party() {
    const p = PARTIES.find((x) => x.slug === slug);

    if (!p) notFound('Movement', 'index.html', 'Back to the home page');
    else {
      applyReligion(p.religion); // faith-neutral ideologies take on this one's faith, as they do for the quiz-taker
      const ideologies = rankFor(p, PROFILES, religionBonus(p.religion, p.vector));
      const others = rankFor(p, PARTIES.filter((x) => x !== p));
      const home = [...STATES, ...AUTONOMOUS_REGIONS].find((s) => s.name === p.country);
      const fam = FAMILIES[ideologies[0].family];
      document.body.style.cssText = `--c:${fam.c};--bg:${fam.bg}`;

      mountDetail({
        title: `${p.name} — political profile on the 20 axes`,
        description: `${p.name} (${p.country}): its position on the 20 NeoAxes axes and closest ideologies.`,
        hero: `<article class="panel hero">
          <div class="hero-main"><span class="tag">${p.historical ? 'Historical movement' : 'Present-day movement'}</span><h1>${p.name}</h1>
            <p>${p.abbr} · ${home ? `<a href="state.html?id=${home.slug}">${p.country}</a>` : p.country} · ${p.years}</p></div>
          <aside class="hero-side">
            ${partyPic(p, true)}
            ${sourceLink(p.flag || p.logo)}
            <a class="mini-card" href="ideology.html?id=${ideologies[0].slug}"><small>Closest ideology</small><b>${ideologies[0].name}</b></a>
            ${closest(rankFor(p, LEADERS, religionBonus(p.religion, p.vector))[0], 'leader')}
            ${closest(rankFor(p, STATES, religionBonus(p.religion, p.vector))[0], 'state')}
            ${religionCard(p)}
          </aside>
        </article>`,
        sections: [
          ['profile', '20 axes', 'Profile on the 20 axes', axisBars(p.vector)],
          ['distinction', 'Distinction', `What sets ${p.name} apart`, distinctionCards(p, PARTIES, 'movements')],
          ['ideologies', 'Ideologies', 'Closest ideologies', ideologyCards(ideologies.slice(0, 3))],
          ['compass', 'Compass', 'Political compass', compass(p.vector, fam.name, issuesOf(p))],
          ...stanceSections(p),
          ['others', 'Movements', 'Nearest movements', partyCards(others.slice(0, 3))],
          ['leaders', 'Leaders', 'Closest leaders', leaderCards(rankFor(p, LEADERS, religionBonus(p.religion, p.vector)).slice(0, 3))],
        ],
      });
    }
  },
};
PAGES[document.body.dataset.page]();
