import { LEADERS, ERAS } from './data.js';
import { faceHtml } from './detail.js';
import { mountCatalog, esc } from './catalog.js';

document.getElementById('subtitle').textContent =
  `${LEADERS.length} rulers and political leaders from antiquity to today, each placed on all 14 axes.`;

mountCatalog({
  items: LEADERS,
  groups: Object.entries(ERAS).map(([key, name]) => ({ key, name, match: (l) => l.era === key })),
  allTitle: 'All leaders',
  empty: 'No leader matches your search.',
  text: (l) => `${l.name} ${l.role} ${l.place}`,
  card: (l) => `<li><a class="lrow" href="leader.html?id=${l.slug}">${faceHtml(l)}<div><small>${esc(l.place)}</small><h3>${esc(l.name)}</h3><em>${esc(l.role)} · ${esc(l.years)}</em></div></a></li>`,
});
