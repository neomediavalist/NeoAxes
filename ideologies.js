import { FAMILIES, PROFILES } from './data.js';
import { mountCatalog, esc } from './catalog.js';

document.getElementById('subtitle').textContent = `${PROFILES.length} political currents, each placed on all 20 axes.`;

mountCatalog({
  items: PROFILES,
  groups: Object.entries(FAMILIES).map(([key, f]) => ({ key, name: f.name, color: f.c, match: (p) => p.family === key })),
  allTitle: 'All ideologies',
  empty: 'No ideology matches your search.',
  card: (p) => {
    const f = FAMILIES[p.family];
    return `<li><a class="ocard" href="ideology.html?id=${p.slug}" style="--c:${f.c};--bg:${f.bg}"><span class="tag">${f.name}</span><h3>${esc(p.name)}</h3></a></li>`;
  },
});
