import { FAMILIES, LEADERS, PARTIES, PROFILES, STATES, applyReligion, religionBonus } from './data.js';
import { rankProfiles } from './score.js';
import { axisBars, distinctionCards, compass, ideologyCards, leaderCards, partyCards, partyPic, sourceLink, notFound, mountDetail, closest, religionCard } from './detail.js';

const slug = new URLSearchParams(location.search).get('id');
const p = PARTIES.find((x) => x.slug === slug);

if (!p) notFound('Party', 'index.html', 'Back to the home page');
else {
  applyReligion(p.religion); // faith-neutral ideologies take on this one's faith, as they do for the quiz-taker
  const ideologies = rankProfiles(p.vector, PROFILES, religionBonus(p.religion, p.vector));
  const others = rankProfiles(p.vector, PARTIES.filter((x) => x !== p));
  const home = STATES.find((s) => s.name === p.country);
  const fam = FAMILIES[ideologies[0].family];
  document.body.style.cssText = `--c:${fam.c};--bg:${fam.bg}`;

  mountDetail({
    title: `${p.name} — political profile on the 14 axes`,
    description: `${p.name} (${p.country}): its position on the 14 NeoAxes axes and closest ideologies.`,
    hero: `<article class="panel hero">
      <div class="hero-main"><span class="tag">${p.historical ? 'Historical party' : 'Present-day party'}</span><h1>${p.name}</h1>
        <p>${p.abbr} · ${home ? `<a href="state.html?id=${home.slug}">${p.country}</a>` : p.country} · ${p.years}</p>
        <a class="btn" href="quiz.html">Compare with me</a></div>
      <aside class="hero-side">
        ${partyPic(p, true)}
        ${sourceLink(p.flag || p.logo)}
        <a class="mini-card" href="ideology.html?id=${ideologies[0].slug}"><small>Closest ideology</small><b>${ideologies[0].name}</b></a>
        ${closest(rankProfiles(p.vector, LEADERS, religionBonus(p.religion, p.vector))[0], 'leader')}
        ${closest(rankProfiles(p.vector, STATES, religionBonus(p.religion, p.vector))[0], 'state')}
        ${religionCard(p)}
      </aside>
    </article>`,
    sections: [
      ['profile', '14 axes', 'Profile on the 14 axes', axisBars(p.vector)],
      ['distinction', 'Distinction', `What sets ${p.name} apart`, distinctionCards(p, PARTIES, 'parties')],
      ['ideologies', 'Ideologies', 'Closest ideologies', ideologyCards(ideologies.slice(0, 3))],
      ['compass', 'Compass', 'Political compass', compass(p.vector, fam.name)],
      ['others', 'Parties', 'Nearest parties', partyCards(others.slice(0, 3))],
      ['leaders', 'Leaders', 'Closest leaders', leaderCards(rankProfiles(p.vector, LEADERS, religionBonus(p.religion, p.vector)).slice(0, 3))],
    ],
  });
}
