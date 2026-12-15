import { AXES, FAMILIES, commonsUrl, imageSource, findReligion, readScores } from './data.js';
import { authority, conservatism, intensity, individualism, religiosity, rightness } from './score.js';
import { distinction } from './distinction.js';
import { INNER, VALUE_DESC } from './values.js';

const byId = Object.fromEntries(AXES.map((a) => [a.id, a]));

function lean(vector, axis) {
  const v = vector[axis.id];
  return { v, pole: v >= 50 ? axis.right : axis.left, pct: Math.max(v, 100 - v) };
}

export const poleIcon = (path) =>
  `<svg class="picon" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
export const logoIcon = (file) => `<img class="picon" src="${commonsUrl(file, 120)}" alt="">`;
/** The symbol of an axis' left (0) or right (1) pole; conflicts have flags instead. */
export const sideIcon = (a, k) => (a.flags ? logoIcon(a.flags[k]) : k && a.logo ? logoIcon(a.logo) : poleIcon(a.icons[k]));

/** Your last result as the end of a result.html address ('?q=56#35,60,…;catholic'), or '' when there is none. */
export function lastResult() {
  let last;
  try { last = localStorage.getItem('neoaxes:last'); } catch {} // storage blocked: no last result
  if (!last) return '';
  if (!last.includes('#')) last = '#' + last; // saved before the question count was kept
  return readScores(last.split('#').at(-1).split(';')[0]) ? last : '';
}

export function religionCard(x) {
  if (!x.religion) return '';
  const r = findReligion(x.religion);
  return `<div class="mini-card"><small>Religion</small><b class="faith">${r?.icon ? poleIcon(r.icon) : ''}${r?.label ?? x.religion}</b></div>`;
}

export function word(vector, axisId) {
  const l = lean(vector, byId[axisId]);
  return intensity(l.v) === 'Balanced' ? 'Balanced' : `${intensity(l.v)} · ${l.pole}`;
}

export function axisBars(vector, axes = AXES) {
  return `<div class="bars">${axes.map((a) => {
    const l = lean(vector, a);
    const [from, to] = [Math.min(50, l.v), Math.max(50, l.v)];
    const bal = intensity(l.v) === 'Balanced';
    const pc = bal ? '#8a909c' : a.colors[l.v >= 50 ? 1 : 0];
    return `<div class="${bal ? 'bal' : ''}" style="--pc:${pc}">
      <div class="bar-head">${a.label}<span>${bal ? 'Balanced' : `${l.pct}% ${l.pole}`}</span></div>
      <div class="track" role="img" aria-label="${a.left} ${100 - l.v}%, ${a.right} ${l.v}%"><i class="fill" style="left:${from}%;width:${to - from}%"></i><i class="dot" style="left:${l.v}%"></i></div>
      <div class="poles"><span class="${!bal && l.v < 50 ? 'win' : ''}">${sideIcon(a, 0)}${a.left}</span><span class="${!bal && l.v >= 50 ? 'win' : ''}">${a.right}${sideIcon(a, 1)}</span></div>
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

/** `others` (optional) = [{ name, vector, politically, face }]: more people on the same compass, shown by their face, or without one everybody goes by name; `me` is what to call you. */
export function compass(vector, politically, others = [], me = 'You') {
  const everyone = [{ name: me, vector, politically }, ...others];
  // Everyone on one chart; `at(v)` gives the place of vector v as [left, top] in %.
  const spots = (cls, at) => {
    const places = everyone.map((p) => at(p.vector));
    const mark = ([x, y]) => `<span class="${cls}" style="${cls === 'marker' ? `left:${x}%;` : ''}top:${y}%"></span>`;
    if (!others.length) return mark(places[0]);
    if (others[0].face) return `${mark(places[0])}<span class="cface" style="left:${places[1][0]}%;top:${places[1][1]}%">${others[0].face}</span>`;
    // The highest one's name goes above, the lowest one's below and a third one's beside, so names never overlap.
    const order = places.map((_, k) => k).sort((a, b) => places[a][1] - places[b][1]);
    const where = (k) => (order[0] === k ? ' up' : order.at(-1) === k ? '' : places[k][0] < 50 ? ' mid' : ' mid left');
    return places.map(mark).join('') + everyone.map(({ name }, k) =>
      `<b class="cname${where(k)}" style="left:${places[k][0]}%;top:${places[k][1]}%;--x:${-places[k][0]}%" title="${name}">${name}</b>`).join('');
  };
  const also = others.map((o) => `; ${o.name}: ${rightness(o.vector)}% right, ${authority(o.vector)}% authority, ${conservatism(o.vector)}% conservative, ${individualism(o.vector)}% individual, ${religiosity(o.vector)}% religious`).join('');
  const fact = (title, of) => `<div class="fact"><small>${title}</small>${everyone.map((p) => `<b>${others.length ? `${p.name}: ` : ''}${of(p)}</b>`).join('')}</div>`;
  return `<div class="compass">
    <div class="grid-wrap">
      <div class="cmp">
        <div class="grid-box" role="img" aria-label="Compass position: ${rightness(vector)}% right, ${authority(vector)}% authority${also}">
          <span class="gl t">AUTHORITY</span><span class="gl b">LIBERTY</span><span class="gl l">LEFT</span><span class="gl r">RIGHT</span>
          ${spots('marker', (v) => [rightness(v), 100 - authority(v)])}</div>
        <div class="vscale" role="img" aria-label="${conservatism(vector)}% conservative">
          <span class="vl top">CONSERVATIVE</span><span class="vl bot">PROGRESSIVE</span>
          ${spots('vmark', (v) => [50, 100 - conservatism(v)])}</div>
        <div class="vscale coll" role="img" aria-label="${individualism(vector)}% individual">
          <span class="vl top">COLLECTIVE</span><span class="vl bot">INDIVIDUAL</span>
          ${spots('vmark', (v) => [50, individualism(v)])}</div>
        <div class="vscale rel" role="img" aria-label="${religiosity(vector)}% religious">
          <span class="vl top">RELIGIOUS</span><span class="vl bot">SECULAR</span>
          ${spots('vmark', (v) => [50, 100 - religiosity(v)])}</div>
      </div></div>
    <div class="facts">
      ${fact('Politically', (p) => p.politically)}
      ${fact('Economically', (p) => word(p.vector, 'econ'))}
      ${fact('Socially', (p) => word(p.vector, 'social'))}
    </div></div>`;
}

/** One value (from approximateValues) as a pill that opens its explanation; `id` must be unique on the page. */
export function valuePill(x, id) {
  const f = FAMILIES[x.family];
  return `<button type="button" class="val" popovertarget="${id}" style="--c:${f.c};--bg:${f.bg}"><span class="vi" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${x.icon}"/>${x.inner ? `<path transform="translate(${INNER.x} ${INNER.y}) scale(${INNER.scale})" style="stroke-width:3.6" d="${x.inner}"/>` : ''}</svg></span>
    <div><small>${x.label} · <i>${f.name}</i></small><b>${x.value}</b></div></button>
    <div popover id="${id}" class="vpop" style="--c:${f.c}"><small>${x.label} · ${f.name}</small><b>${x.value}</b><p>${VALUE_DESC[x.value]}</p></div>`;
}

// Families in the order they go round the spectra wheel.
export const SPOKES = ['third-way', 'hard-right', 'right', 'libertarian', 'right-anarchist', 'accelerationist', 'centre', 'post-left', 'anarchist', 'left-libertarian', 'left', 'radical-left'];

export function ideologyCards(ranked, note = (x) => `${x.score}% match`) {
  return `<div class="others">${ranked.map((x) => {
    const f = FAMILIES[x.family];
    return `<a class="ocard" href="ideology.html?id=${x.slug}" data-slug="${x.slug}" style="--c:${f.c};--bg:${f.bg}"><span class="tag">${f.name}</span><h3>${x.name}</h3><span>${note(x)}</span></a>`;
  }).join('')}</div>`;
}

export const initials = (name) => name.split(/\s+/).filter((w) => /^\p{Lu}/u.test(w)).slice(0, 2).map((w) => w[0]).join('') || [...name][0]?.toUpperCase() || '';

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

/** Instead of a result or comparison whose link has fewer axes than there are now. */
export function oldResult() {
  document.title = 'Results from an old version — NeoAxes';
  document.getElementById('app').innerHTML = `<div class="missing"><h1>These results are from an old version</h1>
    <p>NeoAxes now has ${AXES.length} axes, and this link has fewer. Please take the test again to get a new result.</p><a class="btn" href="quiz.html">Take the test again</a></div>`;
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
  const meta = document.querySelector('meta[name="description"]') ?? document.head.appendChild(Object.assign(document.createElement('meta'), { name: 'description' }));
  meta.content = description;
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
