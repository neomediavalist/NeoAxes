import { ERAS, FAMILIES, LEADERS, PARTIES, PROFILES, STATES, applyReligion, religionBonus } from './data.js';
import { rankProfiles } from './score.js';
import { axisBars, distinctionCards, compass, ideologyCards, stateCards, leaderCards, faceHtml, sourceLink, notFound, mountDetail, closest, religionCard, lastResult } from './detail.js';
import { SEARCH, mountPicker } from './picker.js';

const slug = new URLSearchParams(location.search).get('id');
const l = LEADERS.find((x) => x.slug === slug);

if (!l) notFound('Leader', 'leaders.html', 'Back to all leaders');
else {
  applyReligion(l.religion); // faith-neutral ideologies take on this one's faith, as they do for the quiz-taker
  const ideologies = rankProfiles(l.vector, PROFILES, religionBonus(l.religion, l.vector));
  const others = rankProfiles(l.vector, LEADERS.filter((x) => x !== l));
  const states = rankProfiles(l.vector, STATES, religionBonus(l.religion, l.vector));
  const fam = FAMILIES[ideologies[0].family];
  document.body.style.cssText = `--c:${fam.c};--bg:${fam.bg}`;
  const home = STATES.find((s) => s.name === l.place);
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
        ${closest(rankProfiles(l.vector, PARTIES, religionBonus(l.religion, l.vector))[0], 'party')}
        ${religionCard(l)}
      </aside>
    </article>`,
    sections: [
      ['profile', '20 axes', 'Profile on the 20 axes', axisBars(l.vector)],
      ['distinction', 'Distinction', `What sets ${l.name} apart`, distinctionCards(l, LEADERS, 'leaders')],
      ['ideologies', 'Ideologies', 'Closest ideologies', ideologyCards(ideologies.slice(0, 3))],
      ['compass', 'Compass', 'Political compass', compass(l.vector, fam.name)],
      ['states', 'States', 'Closest states', stateCards(states.slice(0, 3))],
      ['others', 'Leaders', 'Nearest leaders', leaderCards(others.slice(0, 3))],
    ],
  });
  mountPicker(others, { leader: l.slug });
}
