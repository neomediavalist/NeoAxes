// The four catalogue pages; <body data-page> says which one this is.
import { ERAS, FAMILIES, LEADERS, PARTIES, PROFILES, STATES, STATE_KINDS as KIND, AUTONOMOUS_REGIONS } from './data.js';
import { esc, faceHtml, flagHtml, fold, partyPic } from './detail.js';

const $ = (id) => document.getElementById(id);

/** `groups` split the entries, each into exactly one, and give the sections their order. `page`: how many entries to show at a time. */
function mountCatalog({ items, groups, list, card, empty, page = 60, text = (x) => x.name }) {
  const all = groups.flatMap((g) => items.filter(g.match).sort((a, b) => a.name.localeCompare(b.name)));
  let group = null, shown = page;

  const button = (key, label, n, c) =>
    `<button type="button" data-g="${key}"${c ? ` style="--c:${c}"` : ''}>${c ? '<i></i>' : ''}${label}<small>${n}</small></button>`;
  $('groups').innerHTML = button('', 'All', all.length) +
    groups.map((g) => button(g.key, g.name, all.filter(g.match).length, g.color)).join('');

  function render() {
    const q = fold($('q').value.trim());
    const found = all.filter((x) => (!group || group.match(x)) && fold(text(x)).includes(q));
    const visible = found.slice(0, shown);
    $('count').textContent = found.length === all.length ? `Showing all ${all.length}` : `Showing ${found.length} of ${all.length}`;
    $('results').innerHTML = groups.map((g) => {
      const part = visible.filter(g.match);
      return part.length ? `<section${g.color ? ` style="--c:${g.color}"` : ''}><h2>${g.name} <small>${found.filter(g.match).length}</small></h2>
        <ul class="${list}${group || q ? ' full' : ''}">${part.map(card).join('')}</ul></section>` : '';
    }).join('') || `<p class="none">${empty}</p>`;
    $('more').hidden = found.length <= shown;
    for (const b of $('groups').children) b.setAttribute('aria-pressed', b.dataset.g === (group?.key ?? ''));
  }

  $('groups').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    group = groups.find((g) => g.key === b.dataset.g) ?? null;
    shown = page;
    render();
    const results = document.querySelector('.results');
    if (results.getBoundingClientRect().top < 0) results.scrollIntoView({ behavior: 'instant' }); // from far down, back to the start of the new list
  });
  $('q').addEventListener('input', () => { shown = page; render(); });
  $('more').addEventListener('click', () => { shown += page; render(); });
  render();
}

const PAGES = {
  ideologies() {
    document.getElementById('subtitle').textContent = `${PROFILES.length} political currents, each placed on all 20 axes.`;

    mountCatalog({
      items: PROFILES,
      groups: Object.entries(FAMILIES).map(([key, f]) => ({ key, name: f.name, color: f.c, match: (p) => p.family === key })),
      list: 'index',
      page: Infinity, // only names, so all of them fit
      empty: 'No ideology matches your search.',
      card: (p) => `<li><a href="ideology.html?id=${p.slug}"><b>${esc(p.name)}</b><span class="sub">${esc(p.desc)}</span></a></li>`,
    });
  },
  states() {
    const KIND_TITLE = { present: 'Present-day states', historical: 'Historical regimes', region: 'Autonomous regions' };
    const ITEMS = [...STATES, ...AUTONOMOUS_REGIONS];
    document.getElementById('subtitle').textContent =
      `${ITEMS.length} present-day states, historical regimes and autonomous regions, each placed on all 20 axes.`;

    mountCatalog({
      items: ITEMS,
      groups: Object.keys(KIND).map((key) => ({ key, name: KIND_TITLE[key], match: (s) => s.kind === key })),
      list: 'flags',
      empty: 'No state or regime matches your search.',
      text: (s) => `${s.name} ${s.of ?? ''}`,
      card: (s) => `<li><a href="state.html?id=${s.slug}"><span class="mast">${flagHtml(s, 330)}</span><b>${esc(s.name)}</b>${s.of ? `<span class="sub">${esc(s.of)}</span>` : ''}<span class="sub">${esc(s.regime)}</span></a></li>`,
    });
  },
  leaders() {
    document.getElementById('subtitle').textContent =
      `${LEADERS.length} rulers and political leaders from antiquity to today, each placed on all 20 axes.`;

    mountCatalog({
      items: LEADERS,
      groups: Object.entries(ERAS).map(([key, name]) => ({ key, name, match: (l) => l.era === key })),
      list: 'gallery',
      empty: 'No leader matches your search.',
      text: (l) => `${l.name} ${l.role} ${l.place}`,
      card: (l) => `<li><a href="leader.html?id=${l.slug}">${faceHtml(l, 160)}<b>${esc(l.name)}</b><span class="sub">${esc(l.role)}</span><span class="sub">${esc(l.place)}, ${esc(l.years)}</span></a></li>`,
    });
  },
  parties() {
    document.getElementById('subtitle').textContent =
      `${PARTIES.length} political parties and similar movements, present-day and historical, each placed on all 20 axes.`;

    mountCatalog({
      items: PARTIES,
      groups: [
        { key: 'present', name: 'Present-day', match: (p) => !p.historical },
        { key: 'historical', name: 'Historical', match: (p) => p.historical },
      ],
      list: 'register',
      empty: 'No movement matches your search.',
      text: (p) => `${p.name} ${p.abbr} ${p.country}`,
      card: (p) => `<li><a href="party.html?id=${p.slug}">${partyPic(p)}<span><b>${esc(p.name)}</b> <span class="abbr">${esc(p.abbr)}</span></span><span class="sub">${esc(p.country)}</span><span class="sub">${esc(p.years)}</span></a></li>`,
    });
  },
};
PAGES[document.body.dataset.page]();
