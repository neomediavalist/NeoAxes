import { AXES, PROFILES, FAMILIES, STATES, LEADERS, PARTIES, applyReligion, religionBonus } from './data.js';
import { rankProfiles } from './score.js';
import { esc, faceHtml, flagHtml, lastResult, partyPic, poleIcon } from './detail.js';
import { readHash } from './friend.js';
import { weighStances } from './filters.js';

const $ = (id) => document.getElementById(id);

/** The closest of everything to a profile, and its axes from the strongest position to the weakest. */
function matchesOf({ scores, religion, stances, regions }) {
  applyReligion(religion);
  const user = Object.fromEntries(AXES.map((a, k) => [a.id, scores[k]]));
  const bonus = religionBonus(religion, user);
  const closest = (list, where) => weighStances(rankProfiles(user, list, bonus), stances, where)[0];
  const strongest = AXES.map((a) => {
    const v = user[a.id], k = v < 50 ? 0 : 1;
    return { axis: a.label, pole: k ? a.right : a.left, pct: k ? v : 100 - v, color: a.colors[k], icon: a.icons[k] };
  }).sort((a, b) => b.pct - a.pct);
  return { top: closest(PROFILES), state: closest(STATES, regions), leader: closest(LEADERS, regions), party: closest(PARTIES, regions), strongest };
}
const ideologyLink = (x) => `<a href="ideology.html?id=${x.slug}">${esc(x.name)}</a>`;

/** Your last result; `link` is its address. */
function showMine(me, link) {
  const { top, state, leader, party, strongest } = matchesOf(me), fam = FAMILIES[top.family];
  const ally = (pic, kind, x, page = kind) => `<li><a href="${page}.html?id=${x.slug}"><span class="shot">${pic}</span>`
    + `<span><strong>${esc(x.name)}</strong><small>Closest ${kind}, ${x.score}% match</small></span></a></li>`;
  $('mine').innerHTML = `<div class="wrap"><div>
    <div class="verdict" style="--c:${fam.c}"><h2 id="mine-title">Your last result</h2>
      <div><strong>${ideologyLink(top)}</strong><p>${top.score}% match, ${fam.name} family</p><a class="btn" href="${esc(link)}">See the full result</a></div></div>
    <div>
      <ul class="allies">${ally(faceHtml(leader, 132), 'leader', leader)}${ally(flagHtml(state, 330), 'state', state)}${ally(partyPic(party, true), 'movement', party, 'party')}</ul>
      <ul class="leanings" aria-label="Your strongest positions">${strongest.slice(0, 4).map((p) => `<li><i style="--c:${p.color}">${poleIcon(p.icon)}</i><span><b>${p.pole}</b><small>${p.axis} ${p.pct}%</small></span></li>`).join('')}</ul>
    </div></div></div>`;
  $('mine').hidden = false;
  $('how-title').textContent = 'From your answers to your matches';
}

/** A plausible person near a random ideology: its scores nudged a little, so the match is not always 100%. */
function showExample() {
  const { vector } = PROFILES[Math.floor(Math.random() * PROFILES.length)];
  const { top, state, leader, party, strongest } = matchesOf({ scores: AXES.map((a) => Math.max(0, Math.min(100, vector[a.id] + Math.round(Math.random() * 12 - 6)))) });
  $('example').innerHTML = `Example: someone close to ${ideologyLink(top)}`;
  $('strongest').textContent = `Strongest positions: ${strongest.slice(0, 3).map((p) => `${p.pole} (${p.axis})`).join(', ')}`;
  $('matches').innerHTML = [
    [`<span class="swatch" style="--c:${FAMILIES[top.family].c}"></span>`, 'ideology', top],
    [flagHtml(state, 160), 'state', state],
    [faceHtml(leader, 44), 'leader', leader],
    [partyPic(party), 'movement', party, 'party'],
  ].map(([pic, kind, x, page = kind]) => `<li><a href="${page}.html?id=${x.slug}"><span class="pic">${pic}</span>`
    + `<strong>${esc(x.name)}</strong><small>${x.score}% match, closest ${kind}</small></a></li>`).join('');
}

/** Opens one axis in the big panel. */
function openAxis(button) {
  const a = AXES.find((x) => x.label === button.dataset.axis);
  for (const b of $('index').querySelectorAll('button')) b.setAttribute('aria-pressed', b === button);
  $('poles').innerHTML = [a.left, a.right].map((pole, k) => `<div class="half" style="--c:${a.colors[k]}">${poleIcon(a.icons[k])}<b>${pole}</b></div>`).join('');
  $('about').innerHTML = `<b>${a.label}.</b> ${button.dataset.about}`;
}
$('index').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) openAxis(b); });

$('another').addEventListener('click', showExample);
const last = lastResult();
const { me } = readHash(last.split('#').at(-1));
if (me) showMine(me, `result.html${last}`);
showExample();
openAxis($('index').querySelector('button'));
