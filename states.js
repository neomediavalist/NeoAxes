import { STATES } from './data.js';
import { flagHtml } from './detail.js';
import { mountCatalog, esc } from './catalog.js';

const KIND = { present: 'Present-day state', historical: 'Historical regime' };
document.getElementById('subtitle').textContent =
  `${STATES.length} present-day states and historical regimes, each placed on all 14 axes.`;

mountCatalog({
  items: STATES,
  groups: Object.entries(KIND).map(([key, name]) => ({ key, name, match: (s) => s.kind === key })),
  allTitle: 'All states',
  empty: 'No state or regime matches your search.',
  card: (s) => `<li><a class="srow" href="state.html?id=${s.slug}">${flagHtml(s, 96)}<div><small>${KIND[s.kind]}</small><h3>${esc(s.name)}</h3><em>${esc(s.regime)}</em></div></a></li>`,
});
