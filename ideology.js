import { FAMILIES, LEADERS, PARTIES, PROFILES, STATES, religionBonus } from './data.js';
import { rankProfiles } from './score.js';
import { axisBars, distinctionCards, compass, ideologyCards, stateCards, leaderCards, notFound, mountDetail, closest, religionCard } from './detail.js';

const slug = new URLSearchParams(location.search).get('id');
const p = PROFILES.find((x) => x.slug === slug);

if (!p) notFound('Ideology', 'ideologies.html', 'Back to all ideologies');
else {
  const fam = FAMILIES[p.family];
  const faith = religionBonus(p.religion, p.vector); // a faith-tagged ideology leans toward people and places of that faith
  const others = rankProfiles(p.vector, PROFILES.filter((x) => x !== p));
  document.body.style.cssText = `--c:${fam.c};--bg:${fam.bg}`;

  mountDetail({
    title: `${p.name} — position on the 14 axes`,
    description: p.desc,
    hero: `<article class="panel hero">
      <div class="hero-main"><span class="tag">${fam.name}</span><h1>${p.name}</h1><p>${p.desc}</p>
        <a class="btn" href="quiz.html">Compare with me</a></div>
      <aside class="hero-side">
        ${closest(rankProfiles(p.vector, LEADERS, faith)[0], 'leader')}
        ${closest(rankProfiles(p.vector, PARTIES, faith)[0], 'party')}
        ${closest(rankProfiles(p.vector, STATES, faith)[0], 'state')}
        <a class="mini-card" href="ideologies.html"><small>Family</small><b>${fam.name}</b></a>
        ${religionCard(p)}
      </aside>
    </article>`,
    sections: [
      ['profile', '14 axes', 'Profile on the 14 axes', axisBars(p.vector)],
      ['distinction', 'Distinction', `What sets ${p.name} apart`, distinctionCards(p, PROFILES, 'ideologies')],
      ['states', 'States', 'Closest states', stateCards(rankProfiles(p.vector, STATES, faith).slice(0, 3))],
      ['compass', 'Compass', 'Political compass', compass(p.vector, fam.name)],
      ['others', 'Ideologies', 'Nearest ideologies', ideologyCards(others.slice(0, 3))],
      ['leaders', 'Leaders', 'Closest leaders', leaderCards(rankProfiles(p.vector, LEADERS, faith).slice(0, 3))],
    ],
  });
}
