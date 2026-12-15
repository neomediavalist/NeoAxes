import { AXES, ERAS, MODERN_ERAS, FAMILIES, PROFILES, religionBonus } from './data.js';
import { rankProfiles, similarity } from './score.js';
import { drawCabinet } from './card.js';
import { faceHtml, word } from './detail.js';
import { esc } from './catalog.js';

// [role, axes the portfolio is judged on]; the first two seats are judged on all axes (your closest leaders overall).
const CABINET = [
  ['Political leader'], ['Deputy political leader'],
  ['Minister of the economy', ['econ', 'equality', 'trade']],
  ['Foreign minister', ['world', 'identity']],
  ['Minister of defence', ['force', 'auth']],
  ['Minister of the interior', ['auth', 'state', 'diversity']],
  ['Minister of justice', ['rule', 'praxis', 'regime']],
  ['Minister of culture and religion', ['social', 'faith', 'piety']],
  ['Minister of the environment', ['eco']],
  ['Minister of science and technology', ['tech']],
];
const POOLS = [['all', 'All eras', () => true], ['modern', 'Modern', (x) => MODERN_ERAS.has(x.era)], ['historical', 'Historical', (x) => !MODERN_ERAS.has(x.era)],
  ...Object.entries(ERAS).map(([era, label]) => [era, label, (x) => x.era === era])];
const AXIS = Object.fromEntries(AXES.map((a) => [a.id, a]));
// A leader's ideology family, as on their own page (without applyReligion, which would retint this page's ideologies).
const famCache = new Map();
const familyOf = (x) => {
  if (!famCache.has(x)) famCache.set(x, FAMILIES[rankProfiles(x.vector, PROFILES, religionBonus(x.religion, x.vector))[0].family]);
  return famCache.get(x);
};

export function governmentSection() {
  return `<div class="gv">
    <div class="gv-bar">
      <div class="gv-eras" role="group" aria-label="Pick ministers from">${POOLS.map(([id, label], k) =>
        `<button type="button" data-pool="${id}" aria-pressed="${k === 0}">${label}</button>`).join('')}</div>
      <div class="gv-acts">
        <button type="button" data-act="best">Best cabinet</button>
        <button type="button" data-act="shuffle">Shuffle</button>
        <button type="button" data-act="image">Download image</button>
      </div>
    </div>
    <div class="gv-stats"></div>
    <div class="gv-main"><div class="gov"></div><aside class="gv-seat" aria-live="polite"></aside></div>
  </div>`;
}

function preview(url, title) {
  title = esc(title); // may hold names typed by visitors
  const dlg = document.createElement('dialog');
  dlg.className = 'popup gv-preview';
  dlg.innerHTML = `<button class="pop-x" type="button" aria-label="Close">✕</button><h2>${title}</h2>
    <img src="${url}" alt="${title} as an image"><a class="btn" href="${url}" download="neoaxes-government.png">Download image</a>`;
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('.pop-x')) dlg.close(); });
  dlg.addEventListener('close', () => { dlg.remove(); URL.revokeObjectURL(url); });
  document.body.append(dlg);
  dlg.showModal();
}

/** `leaders` is ranked against `user`; `open(leader)` shows a leader's popup; `color` tints the downloaded image (your family's colour), `questions` and `region` (in words) go in its header.
 *  `partner` (optional): { colors, title }: the family colours of whoever you govern with, and the image's heading; `user` is then the middle ground between all of you. `theirs`: it is between two leaders, you are not one of them. */
export function mountGovernment(root, user, leaders, open, color, questions, partner, region) {
  const whose = partner ? 'Middle' : 'You', ground = `${partner?.theirs ? 'their' : 'your'} middle ground`;
  const fit = (k, x) => {
    const keys = CABINET[k][1];
    return keys ? similarity(Object.fromEntries(keys.map((id) => [id, user[id]])), x.vector) : x.score;
  };
  let pool, cands, seats, sel = 0;
  const best = () => { // greedy, seat by seat; no one sits twice
    const taken = new Set();
    return CABINET.map((_, k) => { const x = cands[k].find((c) => !taken.has(c)); taken.add(x); return x; }).filter(Boolean); // a small region can run out of leaders
  };
  const setPool = (id) => {
    const keep = POOLS.find((p) => p[0] === id)[2];
    pool = leaders.filter(keep);
    cands = CABINET.map((_, k) => [...pool].sort((a, b) => fit(k, b) - fit(k, a) || b.score - a.score));
    seats = best();
    root.querySelectorAll('[data-pool]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.pool === id));
  };
  root.querySelectorAll('[data-pool]').forEach((b) => { b.disabled = !leaders.some(POOLS.find((p) => p[0] === b.dataset.pool)[2]); });
  const free = (k) => cands[k].filter((c) => !seats.includes(c));

  const render = () => {
    const n = seats.length, m = Math.round(seats.reduce((s, x, k) => s + fit(k, x), 0) / n);
    let pairs = 0, sum = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { sum += similarity(seats[i].vector, seats[j].vector); pairs++; }
    const unity = pairs ? `${Math.round(sum / pairs)}%` : '–';
    const split = AXES.map((a) => { const v = seats.map((x) => x.vector[a.id]); return [a, Math.max(...v) - Math.min(...v)]; }).sort((p, q) => q[1] - p[1])[0];
    const eras = new Set(seats.map((x) => x.era)).size;
    root.querySelector('.gv-stats').innerHTML = [
      [partner ? `Fit with ${ground}` : 'Fit with you', `${m}%`, `how close each minister is to ${partner ? ground : 'you'} on their portfolio`],
      ['Cabinet unity', unity, 'how much the ministers agree with each other'],
      ['Most divided on', split[0].label, `${split[1]} points between the furthest two`],
      ['Eras at the table', eras, eras === 1 ? 'one period of history' : 'periods of history'],
    ].map(([k, v, s]) => `<div><small>${k}</small><b>${v}</b><span>${s}</span></div>`).join('');

    const card = (x, k) => {
      const keys = CABINET[k][1], a = keys && AXIS[keys[0]], f = fit(k, x), fam = familyOf(x);
      return `<button type="button" class="gov-seat${keys ? '' : ' lead'}" data-seat="${k}" aria-pressed="${k === sel}" title="${fam.name}" style="--c:${fam.c};--bg:${fam.bg}${a ? `;--l:${a.colors[0]};--r:${a.colors[1]}` : ''}">
        <small>${CABINET[k][0]}</small>${faceHtml(x, keys ? 52 : 76)}
        <span><b>${x.name}</b><i>${keys ? keys.map((id) => AXIS[id].label).join(' · ') : `${x.years} · ${ERAS[x.era]}`}</i></span>
        <em><s><u style="width:${f}%"></u></s>${f}%</em></button>`;
    };
    root.querySelector('.gov').innerHTML = `<div class="gov-lead">${seats.slice(0, 2).map((x, k) => card(x, k)).join('')}</div>
      <div class="gov-min">${seats.slice(2).map((x, k) => card(x, k + 2)).join('')}</div>${n < CABINET.length ? `<p class="gv-why">Only ${n} ${n === 1 ? 'leader' : 'leaders'} to pick from here, so the other seats stay empty.</p>` : ''}`;

    const x = seats[sel], [role, keys] = CABINET[sel], alt = free(sel).slice(0, 4);
    const rows = (keys ?? AXES.map((a) => a.id).sort((a, b) => Math.abs(user[b] - x.vector[b]) - Math.abs(user[a] - x.vector[a])).slice(0, 3));
    root.querySelector('.gv-seat').innerHTML = `<small class="gv-role">${role}</small>
      <div class="gv-who">${faceHtml(x, 72)}<div><b>${x.name}</b><span>${x.role}, ${x.place}</span><span>${x.years} · ${ERAS[x.era]}</span></div><em>${fit(sel, x)}%</em></div>
      <p class="gv-why">${keys ? 'Judged on this portfolio’s axes:' : 'Judged on all 20 axes. Where ' + (partner ? `they differ most from ${ground}:` : 'you differ most:')}</p>
      ${rows.map((id) => `<div class="gv-ax" style="--pc:${AXIS[id].colors[+(user[id] >= 50)]}">
        <div><b>${AXIS[id].label}</b><span>${whose}: ${word(user, id)} · ${x.name.split(' ').at(-1)}: ${word(x.vector, id)}</span></div>
        <i><u class="m" style="left:${x.vector[id]}%"></u><u class="y" style="left:${user[id]}%"></u></i></div>`).join('')}
      <div class="gv-btns"><button type="button" data-act="next">Next candidate ↻</button><button type="button" data-act="open">View profile</button></div>
      ${alt.length ? `<p class="gv-why">Also in the running</p><div class="gv-alt">${alt.map((c) =>
        `<button type="button" data-pick="${c.slug}">${faceHtml(c, 30)}<span>${c.name}</span><em>${fit(sel, c)}%</em></button>`).join('')}</div>` : ''}`;
  };

  root.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.pool) { setPool(b.dataset.pool); sel = 0; }
    else if (b.dataset.seat) sel = +b.dataset.seat;
    else if (b.dataset.pick) seats[sel] = pool.find((c) => c.slug === b.dataset.pick);
    else if (b.dataset.act === 'next') {
      const list = cands[sel], i = list.indexOf(seats[sel]);
      seats[sel] = [...list.slice(i + 1), ...list.slice(0, i)].find((c) => !seats.includes(c)) ?? seats[sel];
    }
    else if (b.dataset.act === 'best') seats = best();
    else if (b.dataset.act === 'shuffle') {
      seats = [];
      CABINET.forEach((_, k) => { const top = cands[k].filter((c) => !seats.includes(c)).slice(0, 6); if (top.length) seats.push(top[Math.floor(Math.random() * top.length)]); });
    }
    else if (b.dataset.act === 'open') return open(seats[sel]);
    else if (b.dataset.act === 'image') {
      b.disabled = true; b.textContent = 'Drawing…';
      const canvas = document.createElement('canvas');
      try {
        await drawCabinet(canvas, color, seats.map((x, k) => ({ role: CABINET[k][0], person: x, fit: fit(k, x), family: familyOf(x),
          detail: CABINET[k][1] ? CABINET[k][1].map((id) => AXIS[id].label).join(' · ') : `${x.years} · ${ERAS[x.era]}` })), questions, partner, region);
        const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
        preview(URL.createObjectURL(blob), partner ? partner.title : 'Your ideal government');
        b.textContent = 'Download image';
      } catch { b.textContent = 'Could not draw'; setTimeout(() => { b.textContent = 'Download image'; }, 1500); }
      b.disabled = false;
      return;
    }
    render();
  });
  if (!leaders.length) { root.querySelector('.gv').innerHTML = '<p class="muted">No leaders to pick from.</p>'; return; }
  setPool('all');
  render();
}
