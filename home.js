import { AXES, PROFILES, LEADERS, FAMILIES, applyReligion, religionBonus } from './data.js';
import { rankProfiles } from './score.js';
import { faceHtml, lastResult, poleIcon } from './detail.js';
import { esc } from './catalog.js';
import { readHash } from './friend.js';
import { withoutOpponents } from './conflicts.js';
import { inRegions } from './regions.js';

const last = lastResult();
const { me } = readHash(last.split('#').at(-1));
if (me) {
  const { scores, religion, stances, regions } = me;
  applyReligion(religion);
  const user = Object.fromEntries(AXES.map((a, k) => [a.id, scores[k]]));
  const bonus = religionBonus(religion, user);
  const top = rankProfiles(user, withoutOpponents(PROFILES, stances), bonus)[0], lead = rankProfiles(user, withoutOpponents(inRegions(LEADERS, regions), stances), bonus)[0];
  const fam = FAMILIES[top.family];
  const bars = AXES.map((a) => {
    const v = user[a.id], pole = v >= 50 ? 1 : 0;
    return `<li title="${a.label}: ${pole ? v : 100 - v}% ${pole ? a.right : a.left}">${poleIcon(a.icons[pole])}<span>${a.label}</span>`
      + `<i><b style="left:${Math.min(v, 50)}%;width:${Math.abs(v - 50)}%"></b><u style="left:${v}%"></u></i><em>${pole ? a.right : a.left}</em></li>`;
  }).join('');
  const card = document.createElement('a');
  card.className = 'my-result'; card.href = `result.html${last}`;
  card.style.setProperty('--fc', fam.c);
  card.innerHTML = `
    <span class="mr-kicker">Your last result · ${esc(fam.name)}</span>
    <span class="mr-top"><strong>${esc(top.name)}</strong><span class="mr-pct">${top.score}%<small>match</small></span></span>
    <span class="mr-lead">${faceHtml(lead, 48)}<span><small>Closest leader</small>${esc(lead.name)}</span><span class="mr-pct sm">${lead.score}%</span></span>
    <ul class="mr-axes">${bars}</ul>
    <span class="mr-more">See your full result <svg class="ico"><use href="#i-arrow"/></svg></span>`;
  const hero = document.querySelector('.hero');
  hero.classList.add('has-result');
  hero.querySelector('.wrap').append(card);
}
