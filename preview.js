import { AXES, PROFILES, FAMILIES, STATES, LEADERS, PARTIES } from './data.js';
import { rankProfiles, intensity } from './score.js';
import { poleIcon, flagHtml, faceHtml, partyPic } from './detail.js';

const pick = PROFILES[Math.floor(Math.random() * PROFILES.length)];
// A plausible person near that ideology: its scores nudged a little, so the match is not always 100%.
const user = Object.fromEntries(AXES.map((a) => [a.id, Math.max(0, Math.min(100, pick.vector[a.id] + Math.round(Math.random() * 12 - 6)))]));
const top = rankProfiles(user, PROFILES)[0], fam = FAMILIES[top.family];
const [state] = rankProfiles(user, STATES), [leader] = rankProfiles(user, LEADERS), [party] = rankProfiles(user, PARTIES);

const strongest = [...AXES].sort((a, b) => Math.abs(user[b.id] - 50) - Math.abs(user[a.id] - 50)).slice(0, 3);
const bar = (a) => {
  const v = user[a.id], left = v < 50;
  return `<div class="ia" style="--ac:${a.colors[left ? 0 : 1]}"><span class="ia-ico">${poleIcon(a.icons[left ? 0 : 1])}</span><div>
    <div class="ia-head"><b>${left ? a.left : a.right}</b><span>${intensity(v)} · ${a.label}</span><em>${left ? 100 - v : v}%</em></div>
    <div class="ia-track"><i style="left:${left ? v : 50}%;width:${Math.abs(v - 50)}%"></i></div>
    <div class="ia-poles"><span>${a.left}</span><span>${a.right}</span></div></div></div>`;
};
const side = (pic, kind, x, href, text) => `<article class="card"><div class="ex-pic">${pic}</div>
  <div><span class="chip light">${kind}</span><h3><a href="${href}">${x.name}</a></h3><span class="chip">${x.score}% match</span><p>${text}</p></div></article>`;

document.getElementById('preview').innerHTML = `
  <article class="card idea" style="--c:${fam.c};--bg:${fam.bg}">
    <div class="idea-top">
      <div><span class="ftag">${fam.name}</span><h3><a href="ideology.html?id=${top.slug}">${top.name}</a></h3><p>${top.desc}</p></div>
      <div class="ring" style="--p:${top.score}%">${top.score}%<small>match</small></div>
    </div>
    <div class="idea-axes"><span class="idea-label">Strongest positions</span>${strongest.map(bar).join('')}</div>
  </article>
  <div class="side">
    ${side(flagHtml(state, 160), 'Closest country', state, `state.html?id=${state.slug}`, state.regime)}
    ${side(faceHtml(leader, 76), 'Closest leader', leader, `leader.html?id=${leader.slug}`, `${leader.role}, ${leader.place} · ${leader.years}`)}
    ${side(partyPic(party), 'Closest party', party, `party.html?id=${party.slug}`, `${party.country} · ${party.years}`)}
  </div>`;
