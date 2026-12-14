import { AXES, FAMILIES, commonsUrl, imageSource, findReligion } from './data.js';
import { intensity, individualism, religiosity } from './score.js';
import { distinction } from './distinction.js';

const byId = Object.fromEntries(AXES.map((a) => [a.id, a]));

function lean(vector, axis) {
  const v = vector[axis.id];
  return { v, pole: v >= 50 ? axis.right : axis.left, pct: Math.max(v, 100 - v) };
}

export const poleIcon = (path) =>
  `<svg class="picon" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
export const logoIcon = (file) => `<img class="picon" src="${commonsUrl(file, 120)}" alt="">`;

export function religionCard(x) {
  if (!x.religion) return '';
  const r = findReligion(x.religion);
  return `<div class="mini-card"><small>Religion</small><b class="faith">${r?.icon ? poleIcon(r.icon) : ''}${r?.label ?? x.religion}</b></div>`;
}

export function word(vector, axisId) {
  const l = lean(vector, byId[axisId]);
  return intensity(l.v) === 'Balanced' ? 'Balanced' : `${intensity(l.v)} · ${l.pole}`;
}

export function axisBars(vector) {
  return `<div class="bars">${AXES.map((a) => {
    const l = lean(vector, a);
    const [from, to] = [Math.min(50, l.v), Math.max(50, l.v)];
    const bal = intensity(l.v) === 'Balanced';
    const pc = bal ? '#8a909c' : a.colors[l.v >= 50 ? 1 : 0];
    return `<div class="${bal ? 'bal' : ''}" style="--pc:${pc}">
      <div class="bar-head">${a.label}<span>${bal ? 'Balanced' : `${l.pct}% ${l.pole}`}</span></div>
      <div class="track" role="img" aria-label="${a.left} ${100 - l.v}%, ${a.right} ${l.v}%"><i class="fill" style="left:${from}%;width:${to - from}%"></i><i class="dot" style="left:${l.v}%"></i></div>
      <div class="poles"><span class="${!bal && l.v < 50 ? 'win' : ''}">${poleIcon(a.icons[0])}${a.left}</span><span class="${!bal && l.v >= 50 ? 'win' : ''}">${a.right}${a.logo ? logoIcon(a.logo) : poleIcon(a.icons[1])}</span></div>
    </div>`;
  }).join('')}</div>`;
}

/** Most unusual and most typical axis of `item` compared with the rest of `pool`; `noun` names the pool ("ideologies").
 *  `you`: phrase it in the second person (the quiz result), where `item` is not part of `pool`. */
export function distinctionCards(item, pool, noun, you = false) {
  const { unusual, typical } = distinction(item, pool, AXES);
  const ua = byId[unusual.axis], ta = byId[typical.axis];
  const lean = unusual.pole.toLowerCase(), pos = word(item.vector, ta.id).toLowerCase();
  return `<div class="dist">
    <article class="dcard strong"><span class="chip">${you ? 'Your most' : 'Most'} unusual position</span><h3>${ua.label}</h3>
      <div class="big">${unusual.pct}%</div><p>${you ? `of the ${noun} lean less toward ${lean} than you do.` : `of the other ${noun} lean less toward ${lean} than ${item.name}.`}</p></article>
    <article class="dcard"><span class="chip">${you ? 'Your most' : 'Most'} typical position</span><h3>${ta.label}</h3>
      <div class="big">Near the median</div><p>${you ? `On this axis you sit close to where most ${noun} stand (${pos}).` : `On this axis ${item.name} sits close to where most ${noun} stand (${pos}).`}</p></article>
  </div>`;
}

export function compass(vector, politically) {
  return `<div class="compass">
    <div class="grid-wrap">
      <div class="cmp">
        <div class="grid-box" role="img" aria-label="Compass position: economy ${vector.econ}% market, authority ${vector.auth}% order">
          <span class="gl t">AUTHORITY</span><span class="gl b">LIBERTY</span><span class="gl l">LEFT</span><span class="gl r">RIGHT</span>
          <span class="marker" style="left:${vector.econ}%;top:${100 - vector.auth}%"></span></div>
        <div class="vscale" role="img" aria-label="Culture: ${vector.social}% traditional">
          <span class="vl top">CONSERVATIVE</span><span class="vl bot">PROGRESSIVE</span>
          <span class="vmark" style="top:${100 - vector.social}%"></span></div>
        <div class="vscale coll" role="img" aria-label="${individualism(vector)}% individual">
          <span class="vl top">COLLECTIVE</span><span class="vl bot">INDIVIDUAL</span>
          <span class="vmark" style="top:${individualism(vector)}%"></span></div>
        <div class="vscale rel" role="img" aria-label="${religiosity(vector)}% religious">
          <span class="vl top">RELIGIOUS</span><span class="vl bot">SECULAR</span>
          <span class="vmark" style="top:${100 - religiosity(vector)}%"></span></div>
      </div></div>
    <div class="facts">
      <div class="fact"><small>Politically</small><b>${politically}</b></div>
      <div class="fact"><small>Economically</small><b>${word(vector, 'econ')}</b></div>
      <div class="fact"><small>Socially</small><b>${word(vector, 'social')}</b></div>
    </div></div>`;
}

export function ideologyCards(ranked, note = (x) => `${x.score}% match`) {
  return `<div class="others">${ranked.map((x) => {
    const f = FAMILIES[x.family];
    return `<a class="ocard" href="ideology.html?id=${x.slug}" data-slug="${x.slug}" style="--c:${f.c};--bg:${f.bg}"><span class="tag">${f.name}</span><h3>${x.name}</h3><span>${note(x)}</span></a>`;
  }).join('')}</div>`;
}

const initials = (name) => name.split(/\s+/).filter((w) => /^[A-ZÀ-Ý]/.test(w)).slice(0, 2).map((w) => w[0]).join('');

// Portraits come from Wikimedia Commons, framed on the face via l.face = [left, top, width] (% of the circle).
// If one fails to load, an initials circle takes its place.
const SIZES = [120, 250, 330, 500, 960, 1280]; // standard Commons thumbnail widths
export function faceHtml(l, px = 52) {
  const box = `width:${px}px;height:${px}px`;
  const tile = `<span class="face mono" style="${box};font-size:${Math.round(px * 0.3)}px" aria-hidden="true">${initials(l.name)}</span>`;
  if (!l.portrait) return tile;
  const [left, top, width] = l.face;
  const need = 2 * px * width / 100; // at 2× pixel density
  const w = SIZES.find((x) => x >= need) ?? SIZES.at(-1);
  return `<span class="face" style="${box}"><img src="${commonsUrl(l.portrait, w)}" alt="" loading="lazy" style="left:${left}%;top:${top}%;width:${width}%" onerror="this.parentNode.outerHTML='${tile.replace(/"/g, '&quot;')}'"></span>`;
}

export function leaderCards(ranked) {
  return `<div class="others">${ranked.map((l) => `<a class="scard" href="leader.html?id=${l.slug}">${faceHtml(l, 56)}<h3>${l.name}</h3><span>${l.score}% match</span></a>`).join('')}</div>`;
}
export function flagHtml(s, width = 160, cls = 'flag') {
  const tile = `<span class="${cls} mono" aria-hidden="true">${initials(s.name)}</span>`;
  return s.flag
    ? `<img class="${cls}" src="${commonsUrl(s.flag, width)}" alt="" loading="lazy" onerror="this.outerHTML='${tile.replace(/"/g, '&quot;')}'">`
    : tile;
}

export function stateCards(ranked) {
  return `<div class="others">${ranked.map((s) => `<a class="scard" href="state.html?id=${s.slug}">${flagHtml(s, 120)}<h3>${s.name}</h3><span>${s.score}% match</span></a>`).join('')}</div>`;
}

export const sourceLink = (file) => !file ? ''
  : imageSource(file) === 'ai' ? '<span class="src-link ai-mark">AI-generated image</span>'
  : `<a class="src-link" href="${imageSource(file)}" target="_blank" rel="noopener">Image source ↗</a>`;

export function partyPic(p, big = false) {
  const tile = `<span class="ptile${big ? ' big' : ''}" style="background:${p.color}">${p.abbr}</span>`;
  // Party flags fill a fixed 3:2 box, cropped at the edges if their shape differs (unlike state flags).
  if (p.flag) return `<span class="pflag${big ? ' big' : ''}"><img src="${commonsUrl(p.flag, big ? 330 : 120)}" alt="" loading="lazy" onerror="this.parentNode.outerHTML='${tile.replace(/"/g, '&quot;')}'"></span>`;
  if (p.logo) return `<span class="plogo${big ? ' big' : ''}"><img src="${commonsUrl(p.logo, big ? 330 : 120)}" alt="" loading="lazy" onerror="this.parentNode.outerHTML='${tile.replace(/"/g, '&quot;')}'"></span>`;
  return tile;
}

export function partyCards(ranked) {
  return `<div class="others">${ranked.map((p) => `<a class="scard" href="party.html?id=${p.slug}">${partyPic(p)}<h3>${p.name}</h3><span>${p.country} · ${p.score}% match</span></a>`).join('')}</div>`;
}

export function notFound(what, back, backLabel) {
  document.title = `${what} not found — NeoAxes`;
  document.getElementById('app').innerHTML =
    `<div class="missing"><h1>${what} not found</h1><a class="btn" href="${back}">${backLabel}</a></div>`;
}

/** sections: [[id, menu label, title, html]]. Renders hero + sections + optional closing box + "On this page" menu.
 *  cta: optional { title, text, actions } (HTML) for a closing box. */
function zoomHeroImage() {
  const img = document.querySelector('.hero-side img');
  if (!img) return;
  Object.assign(img, { tabIndex: 0, title: 'Enlarge' });
  img.setAttribute('role', 'button');
  img.classList.add('zoomable');
  const dlg = document.createElement('dialog');
  dlg.className = 'img-pop';
  dlg.addEventListener('click', () => dlg.close());
  document.body.append(dlg);
  const open = () => {
    dlg.innerHTML = `<img src="${img.src.replace(/width=\d+/, 'width=1200')}" alt="${document.querySelector('h1').textContent}">`;
    dlg.showModal();
  };
  img.addEventListener('click', open);
  img.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
}

/** Hero mini-card linking to the closest leader or party (`kind` = 'leader' | 'party', also the page name). */
export const closest = (x, kind) => `<a class="mini-card" href="${kind}.html?id=${x.slug}"><small>Closest ${kind}</small><b>${x.name}</b></a>`;

export function mountDetail({ title, description, hero, sections, cta: box }) {
  document.title = `${title} | NeoAxes`;
  document.head.insertAdjacentHTML('beforeend', `<meta name="description" content="${description}">`);
  document.getElementById('app').innerHTML = `
    ${hero}
    <div class="body">
      <div class="sections">
        ${sections.map(([id, , h2, html]) => `<section class="panel" id="${id}"><h2>${h2}</h2>${html}</section>`).join('')}
        ${box ? `<section class="cta"><div><h2>${box.title}</h2><p>${box.text}</p></div>
          <div class="cta-actions">${box.actions}</div></section>` : ''}
      </div>
      <nav class="panel toc" aria-label="On this page"><b>ON THIS PAGE</b>${sections.map(([id, label]) => `<a href="#${id}">${label}</a>`).join('')}</nav>
    </div>`;

  zoomHeroImage();

  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) document.querySelectorAll('.toc a').forEach((a) => a.classList.toggle('on', a.hash === `#${e.target.id}`));
  }), { rootMargin: '-40% 0px -55% 0px' });
  document.querySelectorAll('.sections section[id]').forEach((s) => io.observe(s));

  // Scroll without changing the address: the results page keeps its scores in the #hash.
  document.querySelector('.toc').addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a) return;
    e.preventDefault();
    document.getElementById(a.hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}
