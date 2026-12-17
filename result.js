// The result page: rebuilt from the 20 scores in the address (#n,n,...), so a shared link shows the same result.
import { AXES, applyReligion, findReligion, religionBonus, PROFILES, FAMILIES, STATES, STATE_KINDS, AUTONOMOUS_REGIONS, LEADERS, PARTIES, ERAS, MODERN_ERAS, commonsUrl } from './data.js';
import { contradictions, rankProfiles, alsoClose, intensity } from './score.js';
import { mountSpectra, SPOKES, valuePill, axisBars, distinctionCards, compass, ideologyCards, mountDetail, closest, oldResult, lastResult, faceHtml, flagHtml, partyPic, poleIcon, logoIcon, word, onSlide, sliderRow } from './detail.js';
import { PICKER, mountPicker, hasOldResult, readHash, resultHash } from './friend.js';
import { approximateValues } from './values.js';
import { cardData, drawCard } from './card.js';
import { mapSection, mountMap } from './statemap.js';
import { governmentSection, mountGovernment } from './government.js';
import { REGION_NOTE, mountRegions, regionText, CONFLICTS, STANCES, weighStances } from './filters.js';
import { ISSUES } from './issues.js';
import { HISTORY } from './history.js';
import { issuesOf } from './guesses.js';

const $ = (id) => document.getElementById(id);

const AXIS_TEXT = {
  econ: ['You favour collective ownership and shared wealth over the free market, with the economy run for common needs.', 'You trust free markets, private property and competition to create wealth better than the state can.'],
  state: ['You want power close to people: towns, regions and communities deciding for themselves.', 'You want a strong central government that sets one direction for the whole country.'],
  auth: ['You put personal freedom first and want the state to stay out of private life.', 'You value order, discipline and authority, even at some cost to personal freedom.'],
  social: ['You welcome social change and new ways of living, and question inherited norms.', 'You hold on to tradition, family and inherited customs as the backbone of society.'],
  world: ['You see the world as one community, open to migration and global institutions.', 'You put your own nation first: its sovereignty, borders and interests.'],
  faith: ['You prefer a secular state, neutral between religions, with faith kept out of law.', 'You want religion to shape law and public life, with the state guided by faith.'],
  piety: ['Religion plays little part in how you see the world; you look to reason and experience instead.', 'Faith is central to your life and to the values you bring to politics.'],
  eco: ['You put nature first and accept slower growth to protect the environment.', 'You put industry and growth first, using natural resources to raise living standards.'],
  tech: ['You are wary of fast technological change and want it slowed and kept under control.', 'You want to speed technology up and embrace whatever it makes possible.'],
  rule: ['You want ordinary people to decide directly, not elites or experts.', 'You want decisions made by the competent: experts, elites or a capable few.'],
  force: ['You reject war and coercion and seek peaceful solutions.', 'You see military strength and the use of force as legitimate tools of politics.'],
  praxis: ['You prefer gradual reform through existing institutions.', 'You think the system must be overturned, by revolution if need be.'],
  identity: ['You define the nation by citizenship and shared laws, open to anyone who joins it.', 'You define the nation by shared ancestry, ethnicity and culture.'],
  equality: ['You want people as equal as possible in wealth, status and power.', 'You accept natural hierarchy and think some should rank above others.'],
  regime: ['You want power limited and contested, with courts, rival parties and regular changes of leader.', 'You trust one strong leader or party to govern without constant checks and opposition.'],
  diversity: ['You want minorities to keep their own languages and customs side by side.', 'You want everyone to share one common culture, with newcomers adopting it.'],
  land: ['You see farms and villages as the base of a healthy country.', 'You see cities as the place where a country’s future is made.'],
  community: ['You put each person’s own path before the expectations of the group.', 'You put duties to the community before personal ambition.'],
  method: ['You care about what works, whichever ideology it comes from.', 'You hold firmly to principles, even when compromise would bring quicker results.'],
  trade: ['You want open trade with the world, with few tariffs or limits.', 'You want home producers protected from foreign competition.'],
};

function axisAnalysis(user, ideology, state, leader, party) {
  const marks = [
    [ideology, 'ideology', `<span class="am-ideo" style="background:${FAMILIES[ideology.family].c}"></span>`],
    [state, 'state', state.flag ? `<img src="${commonsUrl(state.flag, 60)}" alt="">` : `<span class="am-ideo">${state.name[0]}</span>`],
    [leader, 'leader', faceHtml(leader, 26)],
  ];
  return `<div class="analysis">${AXES.map((a) => {
    const v = user[a.id], right = v >= 50, bal = intensity(v) === 'Balanced';
    const text = bal ? `You sit between ${a.left.toLowerCase()} and ${a.right.toLowerCase()} on this axis, without a clear lean either way.` : AXIS_TEXT[a.id][+right];
    return `<article class="an-row" style="--l:${a.colors[0]};--r:${a.colors[1]};--pc:${bal ? '#8a909c' : a.colors[+right]}">
      <div class="an-head"><h3>${a.label}</h3><span>${word(user, a.id)}</span></div>
      <div class="an-track">
        ${marks.map(([x, kind, pic]) => {
          const at = x.vector[a.id];
          return `<a class="am am-${kind}" data-kind="${kind}" href="${kind}.html?id=${x.slug}" style="left:${at}%" title="Your closest ${kind}: ${x.name}" aria-label="Your closest ${kind}, ${x.name}: ${at}">${pic}</a>`;
        }).join('')}
        <b class="am-you" style="left:${v}%">You</b>
      </div>
      <div class="poles"><span class="${!bal && !right ? 'win' : ''}">${poleIcon(a.icons[0])}${a.left}</span><span class="${!bal && right ? 'win' : ''}">${a.right}${a.logo ? logoIcon(a.logo) : poleIcon(a.icons[1])}</span></div>
      <p>${text}</p>
    </article>`;
  }).join('')}</div>
  <p class="an-key"><b class="am-you">You</b> <span class="am-ideo" style="background:${FAMILIES[ideology.family].c}"></span> ${ideology.name}
    · ${marks[1][2].replace('<img', '<img class="am-k"')} ${state.name} · <span class="am-k">${faceHtml(leader, 20)}</span> ${leader.name}</p>
  ${disagreement(user, [['leader', 'Leader', leader], ['state', 'State', state], ['party', 'Movement', party], ['ideology', 'Ideology', ideology]])}`;
}

const ERA_SPAN = { ancient: 'Until 476', medieval: '476–1492', earlymodern: '1492–1800', c19: '1800–1900', early20: '1900–1945', coldwar: '1945–1991', post1991: '1991 to today' };

/** "Your ideological timeline": your two closest leaders of each era (`leaders` is ranked, so the first two per era). */
function timeline(leaders) {
  return `<h3 class="gov-h">Your ideological timeline</h3><div class="tl-view">
    <ol class="tl" tabindex="0" aria-label="Eras, scroll to move through them">${Object.entries(ERAS).map(([era, label]) => {
    const two = leaders.filter((x) => x.era === era).slice(0, 2);
    return two.length ? `<li data-era="${era}"><div class="tl-era"><b>${label}</b><small>${ERA_SPAN[era]}</small></div>
      <div class="tl-cards">${two.map((x) => `<button class="tl-card" type="button" data-kind="leader" data-slug="${x.slug}">${faceHtml(x, 46)}<span><b>${x.name}</b><small>${x.years}</small></span></button>`).join('')}</div></li>` : '';
  }).join('')}</ol>
    <div class="tl-nav"><button type="button" class="round" data-step="-1" aria-label="Earlier era">↑</button><span aria-live="polite"></span><button type="button" class="round" data-step="1" aria-label="Later era">↓</button></div>
  </div>`;
}

/** The timeline shows one era in focus; the ones before and after sit blurred above and below it. */
function mountTimeline(view, era) {
  if (!view) return;
  const list = view.querySelector('.tl'), items = [...list.children], count = view.querySelector('.tl-nav span');
  let on = -1;
  const go = (k) => { const li = items[Math.max(0, Math.min(items.length - 1, k))]; list.scrollTo({ top: li.offsetTop - (list.clientHeight - li.offsetHeight) / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  const sync = () => {
    const mid = list.scrollTop + list.clientHeight / 2;
    const k = items.reduce((best, li, i) => Math.abs(li.offsetTop + li.offsetHeight / 2 - mid) < Math.abs(items[best].offsetTop + items[best].offsetHeight / 2 - mid) ? i : best, 0);
    if (k === on) return;
    on = k;
    items.forEach((li, i) => li.classList.toggle('on', i === k));
    count.textContent = `${k + 1} / ${items.length}`;
    view.querySelector('[data-step="-1"]').disabled = k === 0;
    view.querySelector('[data-step="1"]').disabled = k === items.length - 1;
  };
  list.addEventListener('scroll', () => requestAnimationFrame(sync), { passive: true });
  view.addEventListener('click', (e) => {
    const step = e.target.closest('[data-step]');
    if (step) go(on + Number(step.dataset.step));
  });
  list.addEventListener('click', (e) => { // a click on a blurred era brings it into focus instead of opening a leader
    const li = e.target.closest('li');
    if (li && !li.classList.contains('on')) { e.preventDefault(); e.stopPropagation(); go(items.indexOf(li)); }
  }, true);
  list.addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); go(on + d); } });
  sync();
  const start = items.findIndex((li) => li.dataset.era === era); // start at the era of your closest leader
  if (start > 0) list.scrollTop = items[start].offsetTop - (list.clientHeight - items[start].offsetHeight) / 2;
}

function disagreement(user, picks) {
  const pic = {
    leader: (x) => (x.portrait ? `<img src="${commonsUrl(x.portrait, 500)}" alt="">` : ''),
    state: (x) => (x.flag ? `<img class="flagpic" src="${commonsUrl(x.flag, 500)}" alt="">` : ''),
    party: (x) => (x.flag ? `<img class="flagpic" src="${commonsUrl(x.flag, 500)}" alt="">` : x.logo ? `<img class="logopic" src="${commonsUrl(x.logo, 500)}" alt="">` : ''),
    ideology: () => '',
  };
  const bg = { party: (x) => x.color, ideology: (x) => FAMILIES[x.family].c };
  return `<div class="dis-head"><h3>Where you disagree most</h3>
    <div class="dis-tabs" role="tablist">${picks.map(([kind, label], k) => `<button type="button" role="tab" data-dis="${k}" aria-selected="${k === 0}">${label}</button>`).join('')}</div></div>
  ${picks.map(([kind, label, x], k) => {
    const gaps = AXES.map((a) => ({ a, gap: Math.abs(user[a.id] - x.vector[a.id]) })).sort((p, q) => q.gap - p.gap).slice(0, 3);
    return `<div class="dis" data-pane="${k}"${k ? ' hidden' : ''}>
    <a class="dis-fig" data-kind="${kind}" href="${kind}.html?id=${x.slug}"${bg[kind] ? ` style="background:${bg[kind](x)}"` : ''}>${pic[kind](x)}<small>your closest ${label.toLowerCase()}</small><b>${x.name}</b></a>
    <div class="dis-list"><span class="dis-key"><i class="dk-prof"></i>${x.name}<i class="dk-you"></i>You</span>${gaps.map(({ a, gap }) => `<div class="dis-row" style="--pc:${a.colors[+(user[a.id] >= 50)]}">
      <div><span class="chip">${a.label}</span> ${x.name}: ${word(x.vector, a.id)} · You: ${word(user, a.id)} <em>${gap} points apart</em></div>
      <div class="dis-track"><span>${a.left}</span><i><b class="dk-prof" style="left:${x.vector[a.id]}%"></b><b class="dk-you" style="left:${user[a.id]}%"></b></i><span>${a.right}</span></div>
    </div>`).join('')}</div>
  </div>`;
  }).join('')}`;
}

/** "Your contradictions": your views that ideologies rarely combine, and the closest to you of those that do (`ranked` is ranked). */
function contradictionCards(user, ranked) {
  const found = contradictions(user, ranked, AXES);
  return `<h4 class="minor">Your contradictions</h4>${found.length ? `<div class="contra">${found.map(({ poles: [a, b], shared }) => `<article class="dcard">
    <span class="chip">${a.axis.label} and ${b.axis.label}</span><h3>${a.pole} + ${b.pole}</h3>
    <p>${shared.length === 1 ? `Only one of ${ranked.length} ideologies combines these two:` : shared.length ? `Only ${shared.length} of ${ranked.length} ideologies combine these two. Closest to you:` : `None of the ${ranked.length} ideologies combines these two.`}</p>
    ${shared.length ? `<div class="farrow">${shared.slice(0, 3).map((x) => `<button class="chip" type="button" data-slug="${x.slug}">${x.name}</button>`).join('')}</div>` : ''}
  </article>`).join('')}</div>` : '<p class="muted">None found: you have no two strong views that rarely go together.</p>'}`;
}

// Lengths are stretched between your weakest and strongest family, since raw scores bunch up (≈50–90%).
function spectra(ranked) {
  const best = {};
  for (const p of ranked) best[p.family] ??= p;
  const fams = SPOKES.filter((f) => best[f]), vals = fams.map((f) => best[f].score), lo = Math.min(...vals), hi = Math.max(...vals);
  const C = 180, R0 = 58, R = 172, step = (2 * Math.PI) / fams.length, gap = 0.035;
  const len = (v) => R0 + (R - R0) * (hi > lo ? 0.18 + 0.82 * (v - lo) / (hi - lo) : 1);
  const at = (a, r) => `${(C + Math.cos(a) * r).toFixed(1)} ${(C + Math.sin(a) * r).toFixed(1)}`;
  const wedge = (k, r) => {
    const a0 = k * step - Math.PI / 2 + gap, a1 = (k + 1) * step - Math.PI / 2 - gap;
    return `M${at(a0, R0)} L${at(a0, r)} A${r} ${r} 0 0 1 ${at(a1, r)} L${at(a1, R0)} A${R0} ${R0} 0 0 0 ${at(a0, R0)}Z`;
  };
  const attrs = (f) => `data-f="${f}" data-slug="${best[f].slug}"`;
  const rows = [...fams].sort((x, y) => best[y].score - best[x].score);
  return `<div class="spectra">
    <div class="sp-rose">
      <svg viewBox="0 0 360 360" role="img" aria-label="Closeness to each political family">
        ${fams.map((f, k) => `<path class="sp-track" d="${wedge(k, R)}" style="fill:${FAMILIES[f].bg}"/>`).join('')}
        ${fams.map((f, k) => `<path class="sp-w" d="${wedge(k, len(best[f].score))}" style="fill:${FAMILIES[f].c}" ${attrs(f)}><title>${FAMILIES[f].name}: ${best[f].score}%</title></path>`).join('')}
      </svg>
      <div class="sp-core" aria-live="polite"></div>
    </div>
    <ol class="sp-list">${rows.map((f) => `<li><button type="button" class="sp-row" ${attrs(f)} style="--fc:${FAMILIES[f].c}">
      <i></i><span><b>${FAMILIES[f].name}</b><small>${best[f].name}</small></span><em>${best[f].score}%</em><u><s style="width:${(len(best[f].score) - R0) / (R - R0) * 100}%"></s></u></button></li>`).join('')}</ol>
  </div>`;
}

function showResults(user) {

  const bonus = religionBonus(religion, user);
  const ranked = weighStances(rankProfiles(user, PROFILES, bonus), stances);
  const top = ranked[0], fam = FAMILIES[top.family], far = ranked.at(-1);
  const states = weighStances(rankProfiles(user, STATES, bonus), stances, regions), autonomous = weighStances(rankProfiles(user, AUTONOMOUS_REGIONS, bonus), stances, regions), leaders = weighStances(rankProfiles(user, LEADERS, bonus), stances, regions), parties = weighStances(rankProfiles(user, PARTIES, bonus), stances, regions);
  const faith = findReligion(religion);
  const values = approximateValues(user, faith?.sets ? null : faith?.icon); // atheist symbols are not a faith
  document.body.style.cssText = `--c:${fam.c};--bg:${fam.bg}`;
  const q = new URLSearchParams(location.search).get('q');

  mountDetail({
    title: `${top.name} — your NeoAxes result`,
    description: `Closest match: ${top.name} (${top.score}%). A NeoAxes result on 20 axes.`,
    hero: `<header class="hero rband">
        <div class="hero-main">
          <span class="tag">Your result${q === 'custom' ? ' · your own axes' : Number(q) ? ` · ${q} statements` : ''}</span>
          <h1>${top.name}</h1>
          <p>${top.desc}</p>
          <a class="about" href="ideology.html?id=${top.slug}">About ${top.name} <span aria-hidden="true">→</span></a>
        </div>
        <aside class="hero-side">
          <div class="rscore"><b>${top.score}%</b><span>match with ${top.name},<br>a ${fam.name.toLowerCase()} ideology</span></div>
          ${closest(leaders[0], 'leader')}${closest(states[0], 'state')}${closest(parties[0], 'party')}
          <div class="mini-card rgn-row"><small>Priority regions</small><b>${regionText(regions) || 'None'}</b><button class="btn" id="region-btn" type="button">${regions ? 'Change' : 'Choose'}</button></div>
        </aside>
      </header>`,
    sections: [
      ['card', 'Result card', 'Your result card', `<div class="rcard"><canvas id="rcanvas" aria-label="Result card image, vertical"></canvas>
        <canvas id="rcanvas-wide" class="wide" aria-label="Result card image, horizontal"></canvas></div>
        <div class="rcard-actions"><button class="btn" id="dl" type="button" disabled>Drawing…</button>
        <button class="btn" id="dl-wide" type="button" disabled>Drawing…</button></div>`],
      ['profile', '20 axes', 'Your 20 axes', axisBars(user)],
      ['distinction', 'Distinction', 'What sets you apart', distinctionCards({ name: 'you', vector: user }, PROFILES, 'ideologies', true) + contradictionCards(user, ranked)],
      ['compass', 'Compass', 'Political compass', compass(user, fam.name, issuesOf({ stances }))],
      ['values', 'Values', 'Your values', `<div class="vals">${values.map((x, k) => valuePill(x, `vpop-${k}`)).join('')}</div>`],
      stanceSection('conflicts'),
      stanceSection('issues'),
      stanceSection('history'),
      ['ideologies', 'Ideologies', 'Other close ideologies', `<div class="seg" role="tablist"><button type="button" role="tab" aria-selected="true">Overall compatibility</button><button type="button" role="tab" aria-selected="false">By field</button></div>
        <div class="cpane" role="tabpanel">${ideologyCards(ranked.slice(1, 4))}</div>
        <div class="cpane" role="tabpanel" hidden>${ideologyCards(alsoClose(user, ranked, top, bonus).map(({ dim, item, score }) => ({ ...item, score, dim })), (x) => `${x.score}% match ${x.dim.toLowerCase()}`)}</div>`
        + `<p class="furthest">Furthest from you: <a href="ideology.html?id=${far.slug}">${far.name}</a> (${far.score}%)</p>`],
      ['leaders', 'Leaders', 'Leaders closest to you', closePanel(user, 'leaders', leaders,
        [['Modern', (x) => MODERN_ERAS.has(x.era)], ['Historical', (x) => !MODERN_ERAS.has(x.era)]])],
      ['compare', 'Compare', 'Compare with a leader or friends', `<p>Pick a leader to see both of you in one image and side by side on everything below it.</p>${PICKER}`],
      ['figures', 'Figures', 'The closest figures to your results', figureList(leaders)],
      ['states', 'States', 'States closest to you', closePanel(user, 'states', [...states, ...autonomous],
        [['Present-day', (x) => x.kind === 'present'], ['Historical', (x) => x.kind === 'historical'], ['Autonomous regions', (x) => x.kind === 'region']])],
      ['map', 'Map', 'Compatibility map', mapSection()],
      ['spectra', 'Spectra', 'Political spectra', spectra(ranked)],
      ['parties', 'Movements', 'Movements closest to you', closePanel(user, 'parties', parties,
        [['Present-day', (x) => !x.historical], ['Historical', (x) => x.historical]])],
      ['analysis', 'Analysis', 'Full analysis, axis by axis', axisAnalysis(user, top, states[0], leaders[0], parties[0]) + timeline(leaders)],
      ['government', 'Government', 'Your ideal government', governmentSection()],
    ],
    cta: {
      title: 'Share your result',
      text: `The link holds your 20 scores${stances ? ', where you stand on conflicts (today’s and historical) and issues' : ''} and your priority regions, so anyone who opens it sees this page. Your answers to the statements are not in it.`,
      actions: '<button class="btn" id="copy" type="button">Copy link</button><button class="btn outline" id="save" type="button">Save as my last result</button><button class="btn outline" id="retake" type="button">Retake quiz</button>',
    },
  });

  const card = cardData(user, religion, q === 'custom' ? q : Number(q) || null, null, stances, regions);
  let drawing = Promise.resolve();
  for (const [id, btnId, shape, label, suffix] of [['rcanvas', 'dl', 'tall', 'Download vertical', ''], ['rcanvas-wide', 'dl-wide', 'wide', 'Download horizontal', '-wide']]) {
    const canvas = $(id), dl = $(btnId);
    // Draw one after the other, so the second card reuses the images the first one loaded.
    drawing = drawing.then(() => drawCard(canvas, card, shape)).then(() => { dl.disabled = false; dl.textContent = label; })
      .catch(() => { dl.textContent = 'Could not draw the card'; });
    dl.addEventListener('click', () => canvas.toBlob((blob) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = `neoaxes-${top.slug}${suffix}.png`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }, 'image/png'));
  }

  mountMap(states, autonomous);
  mountTimeline($('analysis').querySelector('.tl-view'), leaders[0].era);
  mountGovernment($('government'), user, leaders, (x) => openPopup('leaders', x), fam.c, card.questions, null, card.region);
  for (const [id, items] of Object.entries({ states: [...states, ...autonomous], leaders, parties, figures: leaders, map: [...states, ...autonomous], ideologies: ranked, distinction: ranked })) {
    $(id).addEventListener('click', (e) => {
      const tab = e.target.closest('.seg button');
      if (tab) {
        $(id).querySelectorAll('.seg button').forEach((b, k) => {
          b.setAttribute('aria-selected', b === tab);
          $(id).querySelectorAll('.cpane')[k].hidden = b !== tab;
        });
        return;
      }
      const hit = e.target.closest('[data-slug]');
      if (hit && hit.matches('a') && (e.ctrlKey || e.metaKey || e.shiftKey)) return; // links still open in a new tab
      if (!hit) return;
      e.preventDefault();
      openPopup({ figures: 'leaders', map: 'states', distinction: 'ideologies' }[id] ?? id, items.find((x) => x.slug === hit.dataset.slug));
    });
  }

  mountPicker([...leaders, ...LEADERS.filter((x) => !leaders.some((l) => l.slug === x.slug))]); // opponents last: found by name, not suggested

  const marked = { ideology: ['ideologies', top], state: ['states', states[0]], leader: ['leaders', leaders[0]], party: ['parties', parties[0]] };
  $('analysis').addEventListener('click', (e) => {
    const tab = e.target.closest('[data-dis]');
    if (tab) {
      $('analysis').querySelectorAll('[data-dis]').forEach((b) => b.setAttribute('aria-selected', b === tab));
      $('analysis').querySelectorAll('.dis[data-pane]').forEach((p) => { p.hidden = p.dataset.pane !== tab.dataset.dis; });
      return;
    }
    const m = e.target.closest('[data-kind]');
    if (!m || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    const [kind, item] = marked[m.dataset.kind];
    openPopup(kind, m.dataset.slug ? leaders.find((x) => x.slug === m.dataset.slug) : item);
  });
  mountSpectra($('spectra').querySelector('.spectra'), (f) => {
    const best = ranked.find((x) => x.family === f);
    return `<b style="color:${FAMILIES[f].c}">${best.score}%</b><span>${FAMILIES[f].name}</span><small>${best.name}</small>`;
  });
  $('spectra').addEventListener('click', (e) => {
    const el = e.target.closest('[data-slug]');
    if (el) openPopup('ideologies', ranked.find((x) => x.slug === el.dataset.slug));
  });
  $('ideologies').querySelector('.furthest a').addEventListener('click', (e) => { e.preventDefault(); openPopup('ideologies', far); });

  $('region-btn').addEventListener('click', changeRegion);
  for (const id of Object.keys(SIDES)) $(`${id}-btn`).addEventListener('click', () => changeStances(id));
  const save = $('save'), here = location.search + location.hash;
  const saved = () => { save.disabled = true; save.textContent = 'Saved as your last result'; };
  if (lastResult() === here) saved(); // the quiz saves its result itself
  save.addEventListener('click', () => {
    try { localStorage.setItem('neoaxes:last', here); saved(); }
    catch { save.textContent = 'Your browser blocks saving'; }
  });
  $('retake').addEventListener('click', () => location.assign('quiz.html'));
  $('copy').addEventListener('click', async (e) => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText(location.href); b.textContent = 'Link copied'; }
    catch { b.textContent = 'Copy the address bar instead'; }
  });
}

const SIDES = { // the sections you can answer after the quiz, or here
  conflicts: [CONFLICTS, 'Conflicts', 'Where you stand on conflicts', 'These work like extra axes: agreeing with you on a conflict raises a match, disagreeing lowers it.'],
  issues: [ISSUES, 'Issues', 'Where you stand on issues', 'These also work like extra axes, but each counts half as much as a conflict. They also move the progressive–conservative scale of your compass.'],
  history: [HISTORY, 'History', 'Where you stand on historical conflicts', 'These also work like extra axes, but each counts half as much as a conflict of today.'],
};
const stanceOf = (c) => stances?.[STANCES.indexOf(c)] ?? 50;
function stanceSection(id) {
  const [list, label, title, text] = SIDES[id], none = list.every((c) => intensity(stanceOf(c)) === 'Balanced');
  return [id, label, title, `<p>${text} Where someone’s side is not known, we go by our best guess, which counts for less and is marked on their page.</p>
    <div class="rgn-bar"><span>${none ? 'You take no side on any of these, so they don’t change your matches.' : ''}</span><button class="btn" id="${id}-btn" type="button">${none ? 'Choose sides' : 'Change'}</button></div>`
    + (none ? '' : axisBars(Object.fromEntries(list.map((c) => [c.id, stanceOf(c)])), list))];
}

/** Opens this page again with something changed; your saved result on the home page follows, but only if this is it. */
function reopen(changes) {
  const hash = `#${resultHash({ scores, religion, stances, regions, ...changes })}`;
  if (lastResult() === location.search + location.hash) try { localStorage.setItem('neoaxes:last', location.search + hash); } catch {}
  location.hash = hash; // reloads the page, see the end of this file
}

function changeStances(id) {
  const [list, , title] = SIDES[id], values = Object.fromEntries(STANCES.map((c) => [c.id, stanceOf(c)]));
  const dlg = document.createElement('dialog');
  dlg.className = 'popup rgn-dlg';
  dlg.innerHTML = `<button class="pop-x" type="button" aria-label="Close">✕</button><h2>${title}</h2><p>Drag each point toward the side you support, or leave it in the middle to take no side.</p>
    <div class="sliders">${list.map((c) => sliderRow(c, values[c.id])).join('')}</div><button class="btn" type="button">Show results</button>`;
  onSlide(dlg.querySelector('.sliders'), list, values);
  dlg.querySelector('.btn').addEventListener('click', () => {
    dlg.close();
    const next = STANCES.map((c) => values[c.id]);
    reopen({ stances: next.every((v) => v === 50) ? undefined : next });
  });
  dlg.querySelector('.pop-x').addEventListener('click', () => dlg.close()); // no closing on the backdrop: a slider drag can end there
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
}

function changeRegion() {
  const dlg = document.createElement('dialog');
  dlg.className = 'popup rgn-dlg';
  dlg.innerHTML = `<button class="pop-x" type="button" aria-label="Close">✕</button><h2>Your priority regions</h2><p>Pick the parts of the world you care about most. If you pick several, put them in order with the arrows. Regions already inside your choice turn grey.</p>
    <p class="rgn-note">${REGION_NOTE}</p><div role="group" aria-label="Regions"></div><button class="btn" type="button">Show results</button>`;
  const picked = mountRegions(dlg.querySelector('[role="group"]'), regions);
  dlg.querySelector('.btn').addEventListener('click', () => {
    dlg.close();
    reopen({ regions: picked() });
  });
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('.pop-x')) dlg.close(); });
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
}

const PICS = {
  states: (x, big) => flagHtml(x, big ? 330 : 120, big ? 'hero-flag' : 'flag'),
  leaders: (x, big) => faceHtml(x, big ? 120 : 52),
  parties: (x, big) => partyPic(x, big),
};
const SUBS = {
  states: (x) => (x.of ? `${x.of} · ${x.regime}` : x.regime),
  leaders: (x) => `${x.role}, ${x.place} · ${x.years}`,
  parties: (x) => `${x.country} · ${x.years}`,
};

function closePanel(user, kind, ranked, tabs) {
  const pic = PICS[kind], sub = SUBS[kind];
  tabs = [kind === 'states' ? ['Countries', (x) => x.kind !== 'region'] : ['All', () => true], ...tabs]; // autonomous regions only in their own tab
  const panes = tabs.map(([label, keep], t) => {
    const list = ranked.filter(keep), top = list[0];
    if (!top) return `<div class="cpane"${t ? ' hidden' : ''}><p class="muted">Nothing here yet.</p></div>`;
    const also = alsoClose(user, list, top, religionBonus(religion, user));
    const far = list.slice(-3).reverse();
    return `<div class="cpane" role="tabpanel"${t ? ' hidden' : ''}>
      <article class="feat">
        <button class="feat-row" type="button" data-slug="${top.slug}">
          <span class="feat-pic">${pic(top, true)}</span>
          <span class="feat-name"><b>${top.name}</b><span>${sub(top)}</span></span>
          <span class="ring" style="--p:${top.score}" role="img" aria-label="${top.score}% match"><b>${top.score}%</b><small>MATCH</small></span>
        </button>
        <button class="feat-more" type="button" data-slug="${top.slug}"><i aria-hidden="true">+</i>Learn more about ${top.name}</button>
      </article>
      ${also.length ? `<h4 class="minor">Also close, by dimension</h4>
      <div class="also">${also.map(({ dim, item, score }) => `<button class="acard" type="button" data-slug="${item.slug}">
        ${pic(item, false)}
        <span class="ameta"><span><small>${dim}</small><b>${item.name}</b><span>${sub(item)}</span></span><em>${score}%</em></span>
      </button>`).join('')}</div>` : ''}
      <div class="farrow"><h4 class="minor">Furthest from you</h4>${far.map((x) =>
        `<button class="chip" type="button" data-slug="${x.slug}">${x.name}</button>`).join('')}</div>
    </div>`;
  });
  return `<div class="cpanel">
    <div class="seg" role="tablist">${tabs.map(([label], t) =>
      `<button type="button" role="tab" aria-selected="${t === 0}">${label}</button>`).join('')}</div>
    ${panes.join('')}
  </div>`;
}

// Leaders have no "field" in the data, so it's read from the role; first match wins, the rest are party and movement figures.
const FIELDS = [
  ['Religion', /pope|caliph|imam|rabbi|archbishop|prophet|church|^(?!chancellor).*reformer|reformation|anabaptist|bible|watch tower|da'i|theocratic|missionary|christian/i],
  ['Media', /commentator|streamer|broadcaster|podcast|youtuber|rapper/i],
  ['Thought', /philosoph|theor|school|marxism|utopian|manifesto|operaismo|youtuber/i],
  ['Business', /investor|entrepreneur/i],
  ['Revolution & war', /revolution|guerrilla|army|militia|general of|admiral|commander|marshal|communard|shining path|naxal|samurai|war leader|insurrection|generalissimo|warlord|hetman|otaman|conspiracy/i],
  ['Monarchy', /king|queen|emperor|empress|sultan|shah|tsar|pharaoh|khan|prince|emir|mansa|doge|regent|shōgun|daimyo|sapa inca|tlatoani|askia|asantehene|chhatrapati|grand duke|grand master/i],
  ['Government', /president|prime minister|chancellor|premier|taoiseach|chief of state|head of state|head of government|dictator|duce|führer|caudillo|poglavnik|supreme leader|paramount|chairman|general secretary|first secretary|lord protector|pensionary|governor|secretary|strategos|suffete|ruler|lawspeaker|posadnitsa|captain regent|committee/i],
  ['Movements', /./],
];
const fieldOf = (x) => FIELDS.find(([, re]) => re.test(x.role))[0];

function figureList(ranked) {
  const row = (x, k, field) => `<button class="frow" type="button" data-slug="${x.slug}">
    <span class="fnum">${String(k + 1).padStart(2, '0')}</span>${faceHtml(x, 46)}
    <span class="fname"><b>${x.name}</b><small>${field ? `${field} · ${x.role}` : `${x.role} · ${ERAS[x.era]}`}</small><i><u style="width:${x.score}%"></u></i></span>
    <em>${x.score}%</em></button>`;
  const byEra = Object.keys(ERAS).map((e) => ranked.find((x) => x.era === e)).filter(Boolean);
  const byField = FIELDS.map(([f]) => ranked.find((x) => fieldOf(x) === f)).filter(Boolean).sort((a, b) => b.score - a.score);
  return `<div class="cpanel">
    <div class="seg" role="tablist"><button type="button" role="tab" aria-selected="true">Overall compatibility</button><button type="button" role="tab" aria-selected="false">By era</button><button type="button" role="tab" aria-selected="false">By field</button></div>
    <div class="cpane frows" role="tabpanel">${ranked.slice(0, 8).map((x, k) => row(x, k)).join('')}</div>
    <div class="cpane frows" role="tabpanel" hidden>${byEra.map((x, k) => row(x, k)).join('')}</div>
    <div class="cpane frows" role="tabpanel" hidden>${byField.map((x, k) => row(x, k, fieldOf(x))).join('')}</div>
  </div>`;
}

function openPopup(kind, x) {
  const body = {
    ideologies: () => {
      const f = FAMILIES[x.family];
      return { pic: '', kicker: f.name, kickerColor: f.c, text: x.desc, more: `ideology.html?id=${x.slug}` };
    },
    leaders: () => ({ pic: faceHtml(x, 140), kicker: ERAS[x.era], text: `${x.role}, ${x.place} · ${x.years}`,
      more: `leader.html?id=${x.slug}` }),
    states: () => ({ pic: flagHtml(x, 330, 'hero-flag'), kicker: STATE_KINDS[x.kind],
      text: x.regime, more: `state.html?id=${x.slug}` }),
    parties: () => ({ pic: partyPic(x, true), kicker: `Movement · ${x.country}`,
      text: `${x.name} (${x.abbr}), ${x.country}, ${x.years}`, more: `party.html?id=${x.slug}` }),
  }[kind]();
  let dlg = document.getElementById('popup');
  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'popup'; dlg.className = 'popup';
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    document.body.append(dlg);
  }
  dlg.innerHTML = `<button class="pop-x" type="button" aria-label="Close">✕</button>
    ${body.pic ? `<div class="pop-pic">${body.pic}</div>` : ''}
    <small${body.kickerColor ? ` style="color:${body.kickerColor}"` : ''}>${body.kicker}</small><h2>${x.name}</h2><p>${body.text}</p>
    <b class="pop-match">${x.score}% match with you</b>
    ${body.more ? `<a class="pop-more" href="${body.more}">More about ${x.name} →</a>` : ''}`;
  dlg.querySelector('.pop-x').addEventListener('click', () => dlg.close());
  dlg.showModal();
}

// '#n,n,…' plus ';christian' etc. when a religion was picked and '~n.n.…~europe' for stances on conflicts and regions
const { scores, religion, stances, regions } = readHash(location.hash).me ?? {};
applyReligion(religion);
if (scores) {
  showResults(Object.fromEntries(AXES.map((a, k) => [a.id, scores[k]])));
} else if (hasOldResult(location.hash)) {
  oldResult();
} else {
  location.replace('quiz.html'); // no valid result in the link: take the quiz
}
addEventListener('hashchange', () => location.reload()); // another result's link opened in this tab
