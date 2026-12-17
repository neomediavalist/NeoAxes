// Present-day states use their own ISO code; historical ones use the modern countries of their core territory.
import { flagHtml } from './detail.js';

// Blank world maps from Wikimedia Commons, one per era; country shapes have ISO 3166-1 alpha-2 ids (e.g. "fr"),
// and the 1985 map has the period's own codes: su (USSR), yu (Yugoslavia), dd (East Germany), zr (Zaire).
const MAP_TODAY = 'https://upload.wikimedia.org/wikipedia/commons/4/4d/BlankMap-World.svg';
const MAP_1985 = 'https://upload.wikimedia.org/wikipedia/commons/b/bd/BlankMap-World_1985.svg';
// Our own map of late March 1939, drawn from a Commons map of 1938 (see license.html): one shape per state, with its colonies,
// and the state's slug as its id. Madrid is still Republican, and Germany has just taken the Czech lands and Memel.
const MAP_1939 = 'images/maps/map-1939.svg';
// The same for July 1914, just before the war, from a CC0 map.
const MAP_1914 = 'images/maps/map-1914.svg';
// The Russian Civil War, also drawn by us. No single date fits all its sides, so each has roughly the land it held at its height.
const MAP_CIVIL_WAR = 'images/maps/map-civil-war.svg';
// The same world map with the USA split into states, 30 right and 61 up of the Today map; only its states are used.
const MAP_US = 'https://upload.wikimedia.org/wikipedia/commons/8/83/Blank_Map_with_US_subdivisions.svg';
const LANDS = {
  'Sumerian City-States': 'iq', 'Akkadian Empire': 'iq sy', 'Old Babylonian Empire': 'iq', 'Old Kingdom Egypt': 'eg', 'New Kingdom Egypt': 'eg',
  'Minoan Crete': 'gr', 'Mycenaean Greece': 'gr', 'Hittite Empire': 'tr', 'Indus Valley Civilisation': 'pk', 'Shang China': 'cn',
  'Western Zhou': 'cn', 'Qin China': 'cn', 'Han China': 'cn', 'Goguryeo': 'kp', 'Asuka Japan': 'jp', 'Sengoku Japan': 'jp',
  'Kingdom of Israel': 'il ps', 'Kingdom of Judah': 'il ps', 'Neo-Assyrian Empire': 'iq sy', 'Neo-Babylonian Empire': 'iq',
  'Phoenician City-States': 'lb', 'Carthage': 'tn', 'Kingdom of Kush': 'sd', 'Olmec Civilisation': 'mx', 'Elam': 'ir', 'Urartu': 'am',
  'Lydia': 'tr', 'Kuru Kingdom': 'in', 'Etruscan League': 'it', 'Roman Kingdom': 'it', 'Sparta': 'gr', 'Median Empire': 'ir',
  'Achaemenid Empire': 'ir iq af', 'Athenian Democracy': 'gr', 'Roman Republic': 'it',
  'Byzantine Empire': 'tr gr', 'Carolingian Empire': 'fr de', 'Visigothic Kingdom': 'es pt', 'Capetian France': 'fr',
  'Plantagenet England': 'gb', 'Crown of Castile': 'es', 'Kingdom of Hungary': 'hu sk', 'Kingdom of Poland': 'pl',
  'Grand Duchy of Lithuania': 'lt by', "Kievan Rus'": 'ua by', 'Novgorod Republic': 'ru', 'Grand Duchy of Moscow': 'ru',
  'Icelandic Commonwealth': 'is', 'Kalmar Union': 'dk no se', 'Teutonic Order State': 'pl', 'Kingdom of Jerusalem': 'il ps',
  'Serbian Empire': 'rs', 'Second Bulgarian Empire': 'bg', 'Rashidun Caliphate': 'sa', 'Umayyad Caliphate': 'sy',
  'Abbasid Caliphate': 'iq', 'Rustamid Imamate': 'dz', "Ya'ariba Imamate": 'om', 'Omani Empire': 'om', 'Caliphate of Córdoba': 'es',
  'Fatimid Caliphate': 'eg tn', 'Qarmatian State': 'bh', 'Sulayhid Yemen': 'ye', 'Nizari Ismaili State': 'ir', 'Ayyubid Sultanate': 'eg sy',
  'State of Deseret': 'us', 'Mamluk Sultanate': 'eg', 'Seljuk Empire': 'ir tr', 'Mongol Empire': 'mn cn', 'Golden Horde': 'ru kz',
  'Timurid Empire': 'uz ir af', 'Tang China': 'cn', 'Song China': 'cn', 'Yuan China': 'cn mn', 'Goryeo': 'kr kp',
  'Kamakura Shogunate': 'jp', 'Khmer Empire': 'kh', 'Majapahit': 'id', 'Delhi Sultanate': 'in', 'Chola Empire': 'in lk',
  'Ghana Empire': 'mr ml', 'Mali Empire': 'ml', 'Republic of Venice': 'it', 'Portuguese Empire': 'pt', 'Republic of Genoa': 'it',
  'Medici Florence': 'it', 'Tudor England': 'gb', 'Kingdom of Scotland': 'gb', 'Kingdom of Great Britain': 'gb', 'Tsardom of Russia': 'ru',
  'Denmark–Norway': 'dk no', 'Old Swiss Confederacy': 'ch', 'Republic of Ragusa': 'hr', 'Crimean Khanate': 'ua', 'Cossack Hetmanate': 'ua',
  'Zaporozhian Sich': 'ua', 'Iroquois Confederacy': 'us', 'Aztec Empire': 'mx', 'Inca Empire': 'pe bo ec', 'Kingdom of Kongo': 'ao cd',
  'Songhai Empire': 'ml ne', 'Ethiopian Empire': 'et er', 'Kingdom of Dahomey': 'bj', 'Ashanti Empire': 'gh', 'Durrani Empire': 'af pk',
  'Maratha Confederacy': 'in', 'Vijayanagara Empire': 'in', 'Ayutthaya Kingdom': 'th', 'Jesuit Reductions': 'py', 'Habsburg Spain': 'es',
  'Holy Roman Empire': 'de at cz', 'Dutch Republic': 'nl', 'Polish–Lithuanian Commonwealth': 'pl lt', 'Swedish Empire': 'se fi',
  'Commonwealth of England': 'gb', 'Bourbon France': 'fr', 'Jacobin France': 'fr', 'Napoleonic France': 'fr', 'Second French Empire': 'fr',
  'French Third Republic': 'fr', 'Victorian Britain': 'gb', 'Russian Empire': 'ru', 'Austrian Empire': 'at', 'Austria-Hungary': 'at hu',
  'Imperial Britain': 'gb', "Wilson's USA": 'us', "Albert I's Belgium": 'be', 'Kingdom of Serbia': 'rs', 'Kingdom of Montenegro': 'me',
  'Kingdom of Romania': 'ro', 'Kingdom of Bulgaria': 'bg', 'Kingdom of Greece': 'gr', 'Russian Republic': 'ru', 'Taishō Japan': 'jp',
  'First Portuguese Republic': 'pt', 'Beiyang China': 'cn', 'Kingdom of Hejaz': 'sa',
  'German Empire': 'de', 'Kingdom of Italy': 'it', 'Papal States': 'it', 'Confederate States of America': 'us', 'Empire of Brazil': 'br',
  'Mughal Empire': 'in pk bd', 'Safavid Persia': 'ir az', 'Ming China': 'cn', 'Qing China': 'cn mn tw', 'Tokugawa Japan': 'jp',
  'Joseon Korea': 'kr kp', 'Taiping Heavenly Kingdom': 'cn', 'Paris Commune': 'fr', 'Revolutionary Catalonia': 'es', 'Soviet Union': 'su',
  'Kingdom of Prussia': 'de pl', 'Meiji Japan': 'jp', 'Yugoslavia': 'yu', 'Weimar Republic': 'de', 'Ottoman Empire': 'tr',
  'Nazi Germany': 'de at', 'Fascist Italy': 'it', 'Empire of Japan': 'jp kr tw', 'Francoist Spain': 'es', 'Estado Novo Portugal': 'pt',
  'Vichy France': 'fr', 'Federal State of Austria': 'at', 'Regency Hungary': 'hu', 'Independent State of Croatia': 'hr ba',
  'Second Spanish Republic': 'es', 'Nationalist China': 'tw', /* after 1949 it held only Taiwan, the part that overlaps the Cold War */ 'Kemalist Turkey': 'tr', 'Pahlavi Iran': 'ir', 'Maoist China': 'cn',
  'East Germany': 'dd', 'Socialist Romania': 'ro', 'Hoxhaist Albania': 'al', 'Democratic Kampuchea': 'kh', 'South Vietnam': 'vn-s', 'North Vietnam': 'vn-n', "Reagan's USA": 'us', "Castro's Cuba": 'cu', "De Gaulle's France": 'fr', "Indira Gandhi's India": 'in',
  "Ba'athist Iraq": 'iq', 'Nasserist Egypt': 'eg', 'Kingdom of Libya': 'ly', 'Libyan Jamahiriya': 'ly', 'Apartheid South Africa': 'za na', 'Rhodesia': 'zw',
  'Zaire': 'zr', 'Ujamaa Tanzania': 'tz', 'Revolutionary Burkina Faso': 'bf', 'Derg Ethiopia': 'et er', "Amin's Uganda": 'ug',
  "Polish People's Republic": 'pl', 'Socialist Czechoslovakia': 'cs', "Hungarian People's Republic": 'hu', "People's Republic of Bulgaria": 'bg', "Mongolian People's Republic": 'mn',
  "Kim Il Sung's North Korea": 'kp', 'Socialist Vietnam': 'vn-n vn-s', 'Socialist Laos': 'la', "People's Republic of Kampuchea": 'kh', 'Democratic Republic of Afghanistan': 'af',
  'South Yemen': 'yd', "People's Republic of Angola": 'ao', "People's Republic of Mozambique": 'mz', "People's Republic of the Congo": 'cg', "People's Republic of Benin": 'bj',
  'Somali Democratic Republic': 'so', 'Revolutionary Grenada': 'gd', 'Sandinista Nicaragua': 'ni', "Deng's China": 'cn', "Ba'athist Syria": 'sy',
  "Allende's Chile": 'cl', 'Socialist Algeria': 'dz', "Nkrumah's Ghana": 'gh', "Sékou Touré's Guinea": 'gn', "Keïta's Mali": 'ml',
  "Kaunda's Zambia": 'zm', "Mugabe's Zimbabwe": 'zw', 'Socialist Guinea-Bissau': 'gw', 'Socialist Cape Verde': 'cv', 'Socialist São Tomé and Príncipe': 'st',
  'Socialist Seychelles': 'sc', 'Democratic Republic of Madagascar': 'mg', "Ne Win's Burma": 'mm', "Mujib's Bangladesh": 'bd', "Burnham's Guyana": 'gy',
  "Nimeiry's Sudan": 'sd',
  'Military-Ruled South Korea': 'kr', 'Postwar Shōwa Japan': 'jp', "Ayub Khan's Pakistan": 'pk bd', "Zia-ul-Haq's Pakistan": 'pk', 'Labor Zionist Israel': 'il', 'PLO-Led Palestine': 'ps', "Lee Kuan Yew's Singapore": 'sg',
  'Peronist Argentina': 'ar', 'Argentine Junta': 'ar', "Pinochet's Chile": 'cl', 'Brazilian Military Dictatorship': 'br',
  'Stronato Paraguay': 'py', 'Duvalierist Haiti': 'ht', 'Greek Military Junta': 'gr', 'New Order Indonesia': 'id', 'Marcos Philippines': 'ph', "Orbán's Hungary": 'hu',
  "Postwar Britain": 'gb', "Thatcher's Britain": 'gb', "West Germany": 'de', "Postwar Ireland": 'ie', "Postwar Norway": 'no', "Postwar Sweden": 'se', "Postwar Denmark": 'dk gl', "Kekkonen's Finland": 'fi', "Postwar Iceland": 'is', "Postwar Netherlands": 'nl', "Postwar Belgium": 'be', "Postwar Luxembourg": 'lu', "Postwar Switzerland": 'ch', "Postwar Austria": 'at', "First Italian Republic": 'it', "Mintoff's Malta": 'mt', "Makarios's Cyprus": 'cy', "Rainier III's Monaco": 'mc', "Postwar San Marino": 'sm', "Postwar Liechtenstein": 'li', "Postwar Andorra": 'ad', "Postwar Canada": 'ca',
  "Stalin's USSR": 'su', "De Valera's Ireland": 'ie', "Leopold III's Belgium": 'be', "Pius XII's Vatican": 'va',
};
// States the two maps have no land for, though their dates fit. 1914: Prussia was part of Germany, Portugal abolished
// Kongo, and Bukhara and Khiva were Russian protectorates.
// 1939: the map has Stalin's USSR, Italy held Ethiopia, and the Catalan revolution was over.
export const NOT_ON_MAP = { civilwar: [], ww1: ['Kingdom of Prussia', 'Kingdom of Kongo', 'Emirate of Bukhara', 'Khanate of Khiva'], ww2: ['Soviet Union', 'Ethiopian Empire', 'Revolutionary Catalonia'] };
export const landsOf = (s, eraId) => (NOT_ON_MAP[eraId] ? (NOT_ON_MAP[eraId].includes(s.name) ? [] : [s.slug]) : (s.code || (LANDS[s.name] ?? '')).split(' ').filter(Boolean));

// The sides of the Russian Civil War, listed by name: many other states existed in those years.
const CIVIL_WAR = new Set([
  'Soviet Russia', 'Donetsk-Krivoy Rog Republic', 'Far Eastern Republic', 'Red Finland', 'Soviet Turkestan', "Kolchak's Russia",
  "Denikin's South Russia", "Wrangel's Crimea", 'Komuch', 'Don Host', "Kuban People's Republic", 'Orenburg Host', 'Northern Region',
  "Yudenich's Northwest", 'West Russian Army', "Semyonov's Transbaikal", 'Priamurye Government', "Ungern's Mongolia", 'Transcaspian Government',
  'Makhnovshchina', 'Tambov Rebellion', 'Ishim Uprising', 'Black Sea Greens', "Hryhoriv's Uprising", 'Kholodny Yar Republic', 'Kronstadt Republic',
  "Ukrainian People's Republic", 'Hetmanate of Skoropadsky', "West Ukrainian People's Republic", "Belarusian People's Republic", 'Early Estonia',
  'Early Latvia', 'Early Lithuania', 'White Finland', 'North Ingria', 'Republic of Uhtua', 'Moldavian Democratic Republic',
  "Crimean People's Republic", 'Menshevik Georgia', 'First Armenian Republic', 'Azerbaijan Democratic Republic', 'Mountain Republic',
  'Idel-Ural State', 'Bashkurdistan', 'Alash Autonomy', 'Kokand Autonomy', 'Basmachi Movement', 'Emirate of Bukhara', 'Khanate of Khiva',
  'Green Ukraine', 'Second Polish Republic', "Tuvan People's Republic",
]);

// Era tabs: [id, label, from, to, sentence start, map]; historical states join an era their years overlap.
// shortcut: only eras with a period map so far; older eras need their own blank maps and LANDS codes for them.
const ERA_TABS = [
  ['today', 'Today', 0, 0, 'Today, the country', MAP_TODAY],
  ['coldwar', 'Cold War', 1945, 1991, 'During the Cold War, the state', MAP_1985],
  ['ww2', 'WWII (1939)', 1938, 1939, 'In 1939, the state', MAP_1939],
  ['ww1', 'WWI (1914)', 1913, 1914, 'In 1914, the state', MAP_1914],
];
// The second row: single conflicts. The last item is a note shown under the map.
const CONFLICT_TABS = [
  ['civilwar', 'Russian Civil War', 1917, 1922, 'In the Russian Civil War, the side', MAP_CIVIL_WAR, 'Each side has roughly the land it held at its height, between 1917 and 1922.'],
];
/** [start, end] years from the regime line's last part, e.g. "c. 1047–930 BC", "202 BC–220 AD", "1871". BC years are negative. */
export function yearsOf(s) {
  const m = s.regime.split('·').pop().match(/(\d+)\s*(BC)?(?:\s*[–-]\s*(?:AD\s*)?(\d+)\s*(BC|AD)?)?/);
  if (!m) return null;
  const endBC = m[4] === 'BC', a = +m[1], b = m[3] ? +m[3] : a;
  return [m[2] || endBC ? -a : a, endBC ? -b : b];
}
export const inEra = (s, [id, , from, to]) => {
  if (id === 'today') return s.kind !== 'historical';
  if (id === 'civilwar') return CIVIL_WAR.has(s.name);
  const y = s.kind === 'historical' && yearsOf(s);
  return !!y && y[0] <= to && y[1] > from; // strictly after: regimes that ended in 1945 aren't Cold War states
};

/**
 * The 1985 map has one Vietnam; cut it at the 17th parallel (the 1954–1976 border) into "vn-n" and "vn-s".
 * Vietnam runs from 8.56°N to 23.39°N, and the map's projection is close to linear that near the equator.
 */
function splitVietnam(svg) {
  const vn = svg.getElementById('vn');
  if (!vn) return;
  const b = vn.getBBox(), cut = b.y + (b.height * (23.39 - 17)) / (23.39 - 8.56), NS = 'http://www.w3.org/2000/svg';
  const clip = (id, y, h) => {
    const c = document.createElementNS(NS, 'clipPath'), r = document.createElementNS(NS, 'rect');
    c.id = id;
    Object.entries({ x: b.x - 50, y, width: b.width + 100, height: h }).forEach(([k, v]) => r.setAttribute(k, v));
    c.append(r);
    svg.append(c);
  };
  clip('clip-vn-n', b.y - 50, cut - b.y + 50);
  clip('clip-vn-s', cut, b.y + b.height + 50 - cut);
  const north = vn.cloneNode(true);
  north.id = 'vn-n'; north.setAttribute('clip-path', 'url(#clip-vn-n)');
  vn.id = 'vn-s'; vn.setAttribute('clip-path', 'url(#clip-vn-s)');
  vn.after(north);
}

/** The Today map draws Gaza and the West Bank as one country; give Gaza its own shape "ps-gz", with a dot as it is tiny. */
function splitGaza(svg) {
  const gaza = svg.getElementById('gaza_strip'), ps = svg.getElementById('ps');
  if (!gaza || !ps) return;
  const NS = 'http://www.w3.org/2000/svg', g = document.createElementNS(NS, 'g'), dot = document.createElementNS(NS, 'circle');
  g.id = 'ps-gz';
  Object.entries({ cx: 1553.5, cy: 427, r: 2.5 }).forEach(([k, v]) => dot.setAttribute(k, v));
  ps.querySelectorAll('path > title').forEach((t) => t.remove()); // they would hide the tooltip with the score
  g.append(gaza, dot);
  ps.after(g);
}

/**
 * The Today map draws Great Britain as one shape. Adds the four UK nations, hidden until the UK button is on: all of it is
 * England, and copies cut along the Welsh and Scottish borders lie on top. Borders are in the map's own coordinates.
 */
const BORDER_SCT = '1293.7,226.6 1293.3,226.2 1293.9,225.7 1294.9,225.2 1295.3,224.5 1297.1,223.6 1297.9,223.1 1298.1,222.8 1297.2,221.5 1298,221.3 1299.1,220.1';
const BORDER_WLS = '1292.5,240.9 1293,241.4 1293.2,242.7 1294.1,243.1 1293.6,243.7 1291.7,243.7 1291.4,244.6 1292.2,245.1 1291.5,246.3 1292.4,246.5 1290.8,247.4 1291.9,248.2 1292.4,248.7 1291.5,249.8 1291.5,250.6 1291.8,251.4 1293,251.7 1294,252.4 1294.2,253.5 1294.1,254';
function addUkNations(svg) {
  const gb = svg.getElementById('gb');
  if (!gb || svg.getElementById('uk-nations')) return;
  const NS = 'http://www.w3.org/2000/svg', make = (tag, attrs) => {
    const el = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    return el;
  };
  const copy = (id, clip) => { const p = svg.getElementById(id).cloneNode(true); p.removeAttribute('id'); if (clip) p.setAttribute('clip-path', `url(#${clip})`); return p; };
  const clip = (id, points) => { const c = make('clipPath', { id }); c.append(make('polygon', { points })); return c; };
  const nation = (id, ...shapes) => { const g = make('g', { id }); g.append(...shapes); return g; };
  const main = 'United_Kindgom_Great_Britain', ni = 'United_Kingdom_Northern_Ireland', wight = 'path5354'; // the map's own ids
  const isles = [...gb.querySelectorAll('path')].map((p) => p.id).filter((id) => ![main, ni, wight].includes(id)); // the rest are Scottish
  const all = make('g', { id: 'uk-nations' });
  all.append(
    clip('clip-sct', `${BORDER_SCT} 1330,216 1330,170 1255,170 1265,232 1281,231.5 1284,229.5 1290,227.7`),
    clip('clip-wls', `${BORDER_WLS} 1291.5,255.8 1289,257 1285,256.4 1270,256 1270,236 1293.3,239.5`),
    nation('gb-eng', copy(main), copy(wight)),
    nation('gb-wls', copy(main, 'clip-wls')),
    nation('gb-sct', copy(main, 'clip-sct'), ...isles.map((id) => copy(id))),
    nation('gb-nir', copy(ni)),
    make('path', { d: `M${BORDER_SCT} M${BORDER_WLS}`, style: 'fill: none; pointer-events: none' }),
  );
  gb.after(all);
}

export function mapSection() {
  return `<div class="cmap-wrap">
    <div class="msea">
      ${[ERA_TABS, CONFLICT_TABS].map((row, r) => `<div class="mtabs" role="tablist" aria-label="${r ? 'Conflicts' : 'Eras'}">${row.map(([id, label], k) =>
        `<button type="button" role="tab" data-era="${id}" aria-selected="${!r && k === 0}">${label}</button>`).join('')}</div>`).join('')}
      <div id="cmap" class="cmap" role="img" aria-label="World map shaded by compatibility"><p class="muted">Loading the map…</p></div>
      <div class="mzoom"><button type="button" data-z="0.5" aria-label="Zoom in">+</button><button type="button" data-z="2" aria-label="Zoom out">−</button><button type="button" data-z="0" aria-label="Reset zoom">⟲</button><button type="button" class="mus" data-split="us" aria-pressed="false" aria-label="Show US states" title="Show US states">US</button><button type="button" class="mus" data-split="gb" aria-pressed="false" aria-label="Show UK nations" title="Show UK nations">UK</button></div>
      <div class="mspot"></div>
      <div class="mkey"><i></i><span class="lo"></span><span>compatibility</span><span class="hi"></span></div>
    </div>
    <p class="mnote muted" hidden></p>
    <div class="mrows"></div>
  </div>`;
}

/** `who`: whose closest states these are, for the label; `regions`: the ranked autonomous regions, of which the US states and UK nations can take their country's place. */
export function mountMap(states, regions, who = 'you') {
  const wrap = document.querySelector('.cmap-wrap'), box = wrap.querySelector('#cmap'), maps = {};
  const [usStates, ukNations] = ['United States', 'United Kingdom'].map((of) => regions.filter((s) => s.of === of));
  const greenland = regions.filter((s) => s.name === 'Greenland').map((s) => ({ ...s, code: 'gl' })); // the one region that is always a shape of its own
  const load = (url) => maps[url] ??= fetch(url).then((r) => (r.ok ? r.text() : Promise.reject(r.status))).then((text) => {
    const svg = new DOMParser().parseFromString(text, 'image/svg+xml').documentElement;
    svg.querySelectorAll('style, script').forEach((el) => el.remove()); // its own colours would override the shading
    svg.querySelectorAll('[style]').forEach((el) => el.removeAttribute('style')); // so do inline ones (1985 map)
    if (!svg.getAttribute('viewBox')) svg.setAttribute('viewBox', `0 0 ${parseFloat(svg.getAttribute('width'))} ${parseFloat(svg.getAttribute('height'))}`);
    svg.removeAttribute('width'); svg.removeAttribute('height');
    for (const id of ['aq', 'ocean']) svg.getElementById(id)?.remove(); // Antarctica only takes space
    const crimea = svg.getElementById('xq'), ua = svg.getElementById('ua'); // the Today map draws Crimea inside Russia
    if (crimea && ua) { crimea.querySelector('title')?.remove(); ua.append(crimea); }
    if (url === MAP_TODAY) splitGaza(svg);
    return document.importNode(svg, true);
  });
  // Puts the US states on the Today map, hidden until the US button is on.
  const addUsStates = async (svg) => {
    const text = await (maps[MAP_US] ??= fetch(MAP_US).then((r) => (r.ok ? r.text() : Promise.reject(r.status))));
    if (svg.getElementById('us-states')) return;
    const NS = 'http://www.w3.org/2000/svg', g = document.createElementNS(NS, 'g');
    g.id = 'us-states';
    g.setAttribute('transform', 'translate(30 -61)');
    for (const p of new DOMParser().parseFromString(text, 'image/svg+xml').querySelectorAll('path.us')) {
      const name = p.querySelector('title')?.textContent; // by name: some of the file's own ids are wrong
      const s = usStates.find((x) => x.name.replace(' (US state)', '') === name);
      if (!s) continue;
      const path = document.createElementNS(NS, 'path');
      path.id = s.code;
      path.setAttribute('d', p.getAttribute('d'));
      g.append(path);
    }
    svg.getElementById('us').after(g);
  };
  const splitBtns = wrap.querySelectorAll('.mus');
  let current, split = ''; // the country drawn as its parts: 'us', 'gb' or none
  const show = async (eraId) => {
    const parts = eraId === 'today' ? split : '', byState = parts === 'us', byNation = parts === 'gb', shown = current = `${eraId} ${parts}`;
    const era = [...ERA_TABS, ...CONFLICT_TABS].find(([id]) => id === eraId), note = wrap.querySelector('.mnote');
    note.hidden = !era[6];
    note.textContent = era[6] ?? '';
    splitBtns.forEach((b) => { b.hidden = eraId !== 'today'; b.setAttribute('aria-pressed', b.dataset.split === parts); });
    const inside = byState ? usStates : byNation ? ukNations : []; // a country or its parts, never both
    const list = [...states.filter((s) => !inside.length || s.code !== parts), ...inside, ...greenland].sort((a, b) => b.score - a.score).filter((s) => inEra(s, era) && landsOf(s, eraId).length);
    const best = {};
    for (const s of list) for (const c of landsOf(s, eraId)) best[c] ??= s; // list is ranked, so the first is the closest
    const scores = list.map((s) => s.score), lo = Math.min(...scores), hi = Math.max(...scores);
    const shade = (v) => Math.min(4, Math.floor(((v - lo) / (hi - lo || 1)) * 5));
    wrap.querySelectorAll('.mtabs button').forEach((b) => b.setAttribute('aria-selected', b.dataset.era === eraId));
    const top = list[0];
    wrap.querySelector('.mspot').innerHTML = top ? `<button type="button" data-slug="${top.slug}">${flagHtml(top, 120, 'flag')}
      <span><small>${era[1]} · closest to ${who}</small><b>${top.name}</b></span><em>${top.score}<small>%</small></em></button>` : '<p class="muted">No states from this era yet.</p>';
    wrap.querySelector('.mkey .lo').textContent = list.length ? `${lo}%` : '';
    wrap.querySelector('.mkey .hi').textContent = list.length ? `${hi}%` : '';
    wrap.querySelector('.mrows').innerHTML = list.slice(1, 5).map((s, k) => `<button class="mcard" type="button" data-slug="${s.slug}">
      <span class="mrank">${k + 2}</span>${flagHtml(s, 160, 'flag')}
      <b>${s.name}</b><span class="mbar"><u style="width:${s.score}%"></u></span><em>${s.score}%</em></button>`).join('');
    let svg;
    try { svg = await load(era[5]); if (byState) await addUsStates(svg); if (byNation) addUkNations(svg); } catch { box.innerHTML = '<p class="muted">The map could not be loaded.</p>'; return; }
    if (current !== shown) return; // something else was picked while this map loaded
    box.replaceChildren(svg);
    if (!svg.dataset.cropped) { // crop the empty sea left by Antarctica (needs the map on the page)
      const b = svg.getBBox();
      svg.setAttribute('viewBox', `${b.x} ${b.y} ${b.width} ${b.height}`);
      svg.dataset.cropped = 1;
      if (era[5] === MAP_1985) splitVietnam(svg);
      svg.dataset.home = svg.getAttribute('viewBox');
    }
    svg.setAttribute('viewBox', svg.dataset.home);
    box.classList.remove('zoomed');
    svg.getElementById('us-states')?.setAttribute('display', byState ? 'inline' : 'none');
    svg.getElementById('uk-nations')?.setAttribute('display', byNation ? 'inline' : 'none');
    if (eraId === 'today') {
      svg.getElementById('us').setAttribute('display', byState ? 'none' : 'inline');
      svg.getElementById('gb').setAttribute('display', byNation ? 'none' : 'inline');
    }
    if (byState) { // zoom in on the lower 48, or the states are too small to read
      const home = svg.dataset.home.split(' ').map(Number);
      pan(svg, home, 370, 225, 560, (560 * home[3]) / home[2]);
    }
    if (byNation) {
      const home = svg.dataset.home.split(' ').map(Number), w = home[2] / 17, h = home[3] / 17;
      pan(svg, home, 1291 - w / 2, 224 - h / 2, w, h);
    }
    svg.querySelectorAll('[data-slug]').forEach((el) => { delete el.dataset.slug; el.removeAttribute('class'); el.querySelector(':scope > title')?.remove(); });
    for (const [code, s] of Object.entries(best)) {
      const el = svg.getElementById(code);
      if (!el) continue;
      el.dataset.slug = s.slug;
      el.setAttribute('class', `s${shade(s.score)}`);
      const t = document.createElementNS('http://www.w3.org/2000/svg', 'title');
      t.textContent = `${s.name}: ${s.score}%`;
      el.prepend(t);
    }
  };
  wrap.querySelectorAll('.mtabs button').forEach((b) => b.addEventListener('click', () => show(b.dataset.era)));
  splitBtns.forEach((b) => b.addEventListener('click', () => { split = split === b.dataset.split ? '' : b.dataset.split; show('today'); }));

  const view = () => box.querySelector('svg')?.getAttribute('viewBox').split(' ').map(Number);
  const zoom = (f, fx = 0.5, fy = 0.5) => { // f < 1 zooms in; fx, fy: the point that stays put, as fractions of the view
    const svg = box.querySelector('svg'), v = view();
    if (!v) return;
    const home = svg.dataset.home.split(' ').map(Number);
    const w = Math.min(home[2], Math.max(home[2] / 34, v[2] * f)), h = (w * home[3]) / home[2];
    pan(svg, home, v[0] + (v[2] - w) * fx, v[1] + (v[3] - h) * fy, w, h);
  };
  const pan = (svg, home, x, y, w, h) => {
    x = Math.min(Math.max(x, home[0]), home[0] + home[2] - w);
    y = Math.min(Math.max(y, home[1]), home[1] + home[3] - h);
    svg.setAttribute('viewBox', `${x} ${y} ${w} ${h}`);
    box.classList.toggle('zoomed', w < home[2]);
  };
  wrap.querySelector('.mzoom').addEventListener('click', (e) => {
    const z = +e.target.closest('button')?.dataset.z;
    if (z) zoom(z); else if (z === 0) zoom(Infinity);
  });
  box.addEventListener('wheel', (e) => {
    if (!box.querySelector('svg') || (e.deltaY > 0 && !box.classList.contains('zoomed'))) return; // let the page scroll
    e.preventDefault();
    const r = box.getBoundingClientRect();
    zoom(e.deltaY < 0 ? 0.8 : 1.25, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  }, { passive: false });
  let drag = null;
  box.addEventListener('pointerdown', (e) => {
    if (box.classList.contains('zoomed')) drag = { x: e.clientX, y: e.clientY, v: view(), moved: false };
  });
  box.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    if (!drag.moved) box.setPointerCapture(e.pointerId);
    drag.moved = true;
    const svg = box.querySelector('svg'), [x, y, w, h] = drag.v, k = w / box.getBoundingClientRect().width;
    pan(svg, svg.dataset.home.split(' ').map(Number), x - dx * k, y - dy * k, w, h);
  });
  const end = () => { if (drag?.moved) box.addEventListener('click', (e) => e.stopPropagation(), { capture: true, once: true }); drag = null; };
  box.addEventListener('pointerup', end);
  box.addEventListener('pointercancel', () => { drag = null; });
  show('today');
}
