import { PARTIES } from './data.js';
import { partyPic } from './detail.js';
import { mountCatalog, esc } from './catalog.js';

document.getElementById('subtitle').textContent =
  `${PARTIES.length} political parties, present-day and historical, each placed on all 14 axes.`;

mountCatalog({
  items: PARTIES,
  groups: [
    { key: 'present', name: 'Present-day', match: (p) => !p.historical },
    { key: 'historical', name: 'Historical', match: (p) => p.historical },
  ],
  allTitle: 'All parties',
  empty: 'No party matches your search.',
  text: (p) => `${p.name} ${p.abbr} ${p.country}`,
  card: (p) => `<li><a class="lrow" href="party.html?id=${p.slug}">${partyPic(p)}<div><small>${esc(p.country)}</small><h3>${esc(p.name)}</h3><em>${esc(p.abbr)} · ${esc(p.years)}</em></div></a></li>`,
});
