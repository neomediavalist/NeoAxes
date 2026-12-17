// Rebuilds sitemap.xml from the data: run `npm run sitemap` after adding ideologies, states, leaders or parties.
import { writeFileSync } from 'node:fs';
import { PROFILES, STATES, AUTONOMOUS_REGIONS, LEADERS, PARTIES } from './data.js';
import { SITE } from './card.js';

const pages = ['', 'quiz.html', 'ideologies.html', 'states.html', 'leaders.html', 'parties.html', 'changelog.html', 'support.html', 'license.html',
  ...[['ideology', PROFILES], ['state', [...STATES, ...AUTONOMOUS_REGIONS]], ['leader', LEADERS], ['party', PARTIES]].flatMap(([k, xs]) => xs.map((x) => `${k}.html?id=${x.slug}`))];
writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((p) => `  <url><loc>https://${SITE}/${p}</loc></url>`).join('\n')}
</urlset>
`);
console.log(`sitemap.xml: ${pages.length} pages`);
