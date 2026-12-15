import { FAMILIES, LEADERS, PARTIES, PROFILES, STATES, STATE_KINDS, US_STATES, applyReligion, religionBonus } from './data.js';
import { rankProfiles } from './score.js';
import { axisBars, distinctionCards, compass, ideologyCards, stateCards, leaderCards, partyCards, flagHtml, sourceLink, notFound, mountDetail, closest, religionCard } from './detail.js';

const slug = new URLSearchParams(location.search).get('id');
const s = [...STATES, ...US_STATES].find((x) => x.slug === slug);

if (!s) notFound('State', 'states.html', 'Back to all states');
else {
  applyReligion(s.religion); // faith-neutral ideologies take on this one's faith, as they do for the quiz-taker
  const ideologies = rankProfiles(s.vector, PROFILES, religionBonus(s.religion, s.vector));
  const pool = s.kind === 'us' ? US_STATES : STATES; // US states are compared with each other
  const others = rankProfiles(s.vector, pool.filter((x) => x !== s));
  const leaders = rankProfiles(s.vector, LEADERS, religionBonus(s.religion, s.vector));
  const fam = FAMILIES[ideologies[0].family];
  const parties = rankProfiles(s.vector, PARTIES.filter((x) => x.country === s.name));
  document.body.style.cssText = `--c:${fam.c};--bg:${fam.bg}`;

  mountDetail({
    title: `${s.name} — political profile on the 14 axes`,
    description: `${s.name}: ${s.regime}. Its position on the 14 NeoAxes axes and closest ideologies.`,
    hero: `<article class="panel hero">
      <div class="hero-main"><span class="tag">${STATE_KINDS[s.kind]}</span><h1>${s.name}</h1><p>${s.regime}</p>
        <a class="btn" href="quiz.html">Compare with me</a></div>
      <aside class="hero-side">
        ${flagHtml(s, 440, 'hero-flag')}
        ${sourceLink(s.flag)}
        <a class="mini-card" href="ideology.html?id=${ideologies[0].slug}"><small>Closest ideology</small><b>${ideologies[0].name}</b></a>
        ${closest(leaders[0], 'leader')}
        ${closest(rankProfiles(s.vector, PARTIES, religionBonus(s.religion, s.vector))[0], 'party')}
        ${religionCard(s)}
      </aside>
    </article>`,
    sections: [
      ['profile', '14 axes', 'Profile on the 14 axes', axisBars(s.vector)],
      ['distinction', 'Distinction', `What sets ${s.name} apart`, distinctionCards(s, pool, 'states')],
      ['ideologies', 'Ideologies', 'Closest ideologies', ideologyCards(ideologies.slice(0, 3))],
      ['compass', 'Compass', 'Political compass', compass(s.vector, fam.name)],
      ['others', 'States', s.kind === 'us' ? 'Nearest US states' : 'Nearest states', stateCards(others.slice(0, 3))],
      ['leaders', 'Leaders', 'Closest leaders', leaderCards(leaders.slice(0, 3))],
      ...(parties.length ? [['parties', 'Parties', `Parties of ${s.name}`, partyCards(parties)]] : []),
    ],
  });
}
