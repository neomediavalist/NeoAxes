// The region step after the quiz: limits the leaders, parties and states in a result to the parts of the world picked.
import { STATES } from './data.js';
import { landsOf } from './statemap.js';

// ISO codes, plus the old ones statemap.js uses: su (USSR), yu (Yugoslavia), cs (Czechoslovakia), dd (East Germany), zr (Zaire), yd (South Yemen).
// Countries on a border are in both regions, such as Egypt (North Africa, Middle East) and the Caucasus (Eastern Europe, Asia).
const NORTH_AMERICA = 'us ca mx gl';
const LATIN_AMERICA = 'mx gt bz hn sv ni cr pa cu ht do jm tt bb bs ag dm gd kn lc vc co ve gy sr ec pe bo br py uy ar cl';
const WESTERN_EUROPE = 'gb ie fr be nl lu de at ch li mc ad es pt it sm va mt ii xe'; // ii: the Ismaili Imamat, seated in Lisbon; xe: Sealand, off Suffolk (both unused by the Today map)
const NORTHERN_EUROPE = 'dk no se fi is ee lv lt';
const BALKANS = 'al ba bg hr gr me mk ro rs si xk yu';
const CAUCASUS = 'ge am az';
const EASTERN_EUROPE = `pl cz sk cs hu ro bg md ua by ru su dd ee lv lt al ba hr me mk rs si xk yu ${CAUCASUS}`;
const EUROPE = `${WESTERN_EUROPE} ${NORTHERN_EUROPE} ${BALKANS} ${EASTERN_EUROPE} cy`;
const EAST_ASIA = 'cn tw hk mo jp kr kp mn';
const SOUTHERN_ASIA = 'in pk bd lk np bt mv af';
const CENTRAL_ASIA = 'kz uz kg tj tm';
const WEST_ASIA = 'tr ir iq sy lb il ps jo sa ye yd om ae qa bh kw';
const MIDDLE_EAST = `${WEST_ASIA} eg cy`;
const ASIA = `${EAST_ASIA} ${SOUTHERN_ASIA} ${CENTRAL_ASIA} ${MIDDLE_EAST} ${CAUCASUS} sg vn la mm th ph id my bn kh tl`;
const NORTH_AFRICA = 'eg ly tn dz ma sd mr';
const BLACK_AFRICA = 'sd mr ss so dj km ml ne td sn gm gn gw sl lr ci tg bj gh bf ng cm cf ga gq cg cd zr bi rw ug ke tz mw zm zw mz ao na bw ls sz za mg mu sc cv st et er';
const AFRICA = `${NORTH_AFRICA} ${BLACK_AFRICA}`;

/** Every choice but Whole World, which is no choice at all (`undefined`). Links hold the ids: don't change them. */
export const REGIONS = [
  ['north-america', 'North America', 'USA, Canada, Mexico and Greenland', NORTH_AMERICA],
  ['latin-america', 'Latin America', 'Mexico to Chile, with the Caribbean', LATIN_AMERICA],
  ['americas', 'Americas', 'North and Latin America', `${NORTH_AMERICA} ${LATIN_AMERICA}`],
  ['europe', 'Europe', 'All of Europe, with Russia', EUROPE],
  ['atlantic', 'Atlantic region', 'North America, Western and Northern Europe', `${NORTH_AMERICA} ${WESTERN_EUROPE} ${NORTHERN_EUROPE}`],
  ['eurasia', 'Eurasia', 'Europe and Asia', `${EUROPE} ${ASIA}`],
  ['asia', 'Asia', 'The Middle East, with Egypt, to Japan', ASIA],
  ['east-asia', 'East Asia', 'China, Taiwan, Japan, Korea, Mongolia', EAST_ASIA],
  ['africa', 'Africa', 'The whole continent', AFRICA],
  ['north-africa', 'North Africa', 'Mauritania to Egypt and Sudan', NORTH_AFRICA],
  ['eurafrasia', 'Eurafrasia', 'Europe, Africa and Asia', `${EUROPE} ${AFRICA} ${ASIA}`],
  ['oceania', 'Oceania', 'Australia, New Zealand, the Pacific', 'au nz fj pg sb vu ws to ki tv nr mh fm pw'],
  ['eastern-europe', 'Eastern Europe', 'Poland to Russia and the Caucasus', EASTERN_EUROPE],
  ['western-europe', 'Western Europe', 'Ireland to Austria, Italy and Iberia', WESTERN_EUROPE],
  ['southern-asia', 'Southern Asia', 'Afghanistan to Bangladesh', SOUTHERN_ASIA],
  ['middle-east', 'Middle East', 'Turkey and Egypt to Iran', MIDDLE_EAST],
  ['central-asia', 'Central Asia', 'Kazakhstan to Tajikistan', CENTRAL_ASIA],
  ['balkans', 'Balkans', 'Slovenia to Greece and Romania', BALKANS],
  ['northern-europe', 'Northern Europe', 'The Nordic and Baltic countries', NORTHERN_EUROPE],
  ['black-africa', 'Black Africa', 'Africa south of the Sahara', BLACK_AFRICA],
].map(([id, label, desc, codes]) => ({ id, label, desc, codes: new Set(codes.split(' ')) }));

// The bigger regions and the smallest ones they are made of; a region that is not here is one of those smallest.
const PARTS = {
  americas: ['north-america', 'latin-america'],
  europe: ['eastern-europe', 'western-europe', 'balkans', 'northern-europe'],
  atlantic: ['north-america', 'western-europe', 'northern-europe'],
  asia: ['east-asia', 'southern-asia', 'middle-east', 'central-asia'],
  africa: ['north-africa', 'black-africa'],
};
PARTS.eurasia = [...PARTS.europe, ...PARTS.asia];
PARTS.eurafrasia = [...PARTS.eurasia, ...PARTS.africa];
export const partsOf = (id) => PARTS[id] ?? [id];
/** Is every part of region `id` in one of the regions `ids`? */
const covered = (id, ids) => { const have = new Set(ids.flatMap(partsOf)); return partsOf(id).every((p) => have.has(p)); };

/** The same choice in as few, as big regions as possible: North + Latin America → Americas. Every region there is: none, for the whole world. */
export function simplify(ids) {
  const inside = REGIONS.map((r) => r.id).filter((id) => covered(id, ids));
  if (inside.length === REGIONS.length) return [];
  let out = inside.filter((id) => !inside.some((big) => big !== id && covered(id, [big])));
  for (const id of [...out].sort((a, b) => partsOf(a).length - partsOf(b).length)) { // such as Atlantic, next to Americas and Europe
    const rest = out.filter((x) => x !== id);
    if (covered(id, rest)) out = rest;
  }
  return out;
}

// Modern countries of the states that have none in statemap.js (they are only on maps with shapes of their own), of places
// that leaders come from but that are not in the catalogue, and corrections.
const HOMES = {
  'Soviet Russia': 'ru', 'Donetsk-Krivoy Rog Republic': 'ua', 'Far Eastern Republic': 'ru', 'Red Finland': 'fi', 'Soviet Turkestan': 'uz tm kg',
  "Kolchak's Russia": 'ru', "Denikin's South Russia": 'ru ua', "Wrangel's Crimea": 'ua', 'Komuch': 'ru', 'Don Host': 'ru', "Kuban People's Republic": 'ru',
  'Orenburg Host': 'ru', 'Northern Region': 'ru', "Yudenich's Northwest": 'ru ee', 'West Russian Army': 'lv', "Semyonov's Transbaikal": 'ru',
  'Priamurye Government': 'ru', "Ungern's Mongolia": 'mn', 'Transcaspian Government': 'tm', 'Makhnovshchina': 'ua', 'Tambov Rebellion': 'ru',
  'Ishim Uprising': 'ru', 'Black Sea Greens': 'ru', "Hryhoriv's Uprising": 'ua', 'Kholodny Yar Republic': 'ua', 'Kronstadt Republic': 'ru',
  "Ukrainian People's Republic": 'ua', 'Hetmanate of Skoropadsky': 'ua', "West Ukrainian People's Republic": 'ua', "Belarusian People's Republic": 'by',
  'Early Estonia': 'ee', 'Early Latvia': 'lv', 'Early Lithuania': 'lt', 'White Finland': 'fi', 'North Ingria': 'ru', 'Republic of Uhtua': 'ru',
  'Moldavian Democratic Republic': 'md', "Crimean People's Republic": 'ua', 'Menshevik Georgia': 'ge', 'First Armenian Republic': 'am',
  'Azerbaijan Democratic Republic': 'az', 'Mountain Republic': 'ru', 'Idel-Ural State': 'ru', 'Bashkurdistan': 'ru', 'Alash Autonomy': 'kz',
  'Kokand Autonomy': 'uz', 'Basmachi Movement': 'uz tj', 'Emirate of Bukhara': 'uz tj', 'Khanate of Khiva': 'uz tm', 'Green Ukraine': 'ru',
  'Restoration Spain': 'es', 'Liberal Norway': 'no', "Gustaf V's Sweden": 'se', 'Liberal Denmark': 'dk', "Wilhelmina's Netherlands": 'nl',
  "Marie-Adélaïde's Luxembourg": 'lu', 'Liberal Switzerland': 'ch', 'Principality of Albania': 'al', 'Belle Époque Monaco': 'mc', 'Liberal San Marino': 'sm',
  'Princely Liechtenstein': 'li', 'Traditional Andorra': 'ad', 'Qajar Persia': 'ir', 'Chakri Siam': 'th', 'Emirate of Afghanistan': 'af',
  'Bogd Khanate of Mongolia': 'mn', 'Khedivate of Egypt': 'eg', 'First Brazilian Republic': 'br', 'Revolutionary Mexico': 'mx', 'Oligarchic Argentina': 'ar',
  'Parliamentary Chile': 'cl', 'Dominion of Australia': 'au', 'Dominion of New Zealand': 'nz', 'Interwar Britain': 'gb', 'Interwar Norway': 'no',
  'Interwar Sweden': 'se', 'Interwar Denmark': 'dk', 'Interwar Finland': 'fi', "Päts's Estonia": 'ee', "Ulmanis's Latvia": 'lv', "Smetona's Lithuania": 'lt',
  'Second Polish Republic': 'pl', 'Interwar Netherlands': 'nl', 'Interwar Luxembourg': 'lu', 'Interwar Switzerland': 'ch', 'Interwar Liechtenstein': 'li',
  'Slovak State': 'sk', "Carol II's Romania": 'ro', 'Kingdom of Yugoslavia': 'yu', "Zog's Albania": 'al', "Metaxas's Greece": 'gr', 'Kingdom of Iceland': 'is',
  'Interwar Andorra': 'ad', 'Interwar Monaco': 'mc', 'Fascist San Marino': 'sm', 'Free City of Danzig': 'pl', "Roosevelt's USA": 'us', 'Dominion of Canada': 'ca',
  "Vargas's Brazil": 'br', 'British Raj': 'in pk bd', 'Independent Tibet': 'cn', 'Kingdom of Egypt': 'eg', 'Kingdom of Iraq': 'iq', 'Kingdom of Afghanistan': 'af',
  "Tuvan People's Republic": 'ru', 'Union of South Africa': 'za', 'Belgian Congo': 'cd', 'Dutch East Indies': 'id', 'Manchukuo': 'cn', 'Mengjiang': 'cn',
  'Provisional Government of China': 'cn', 'Reformed Government of China': 'cn',
  'Athens': 'gr', 'Kingdom of Sicily': 'it', 'Macedonian Empire': 'gr', 'State of Lu': 'cn', 'Zhou China': 'cn', 'State of Zou': 'cn', 'Maurya Empire': 'in',
  'Roman Empire': 'it', 'Samanid Persia': 'ir uz', 'Almohad Caliphate': 'ma es', 'Habsburg Netherlands': 'nl be', 'Stuart England': 'gb',
  'Republic of Geneva': 'ch', 'Kingdom of Sardinia': 'it', 'July Monarchy France': 'fr', 'German Confederation': 'de', 'Kingdom of Denmark': 'dk',
  'Prussia': 'de', 'Gran Colombia': 'co ve ec', 'German-occupied Russia': 'ru', 'Sultanate of Rum': 'tr',
  // Closer than the map's borders, which would make Kant and Luther Eastern European and Denmark North American; then people unlike their state.
  'Kingdom of Prussia': 'de', 'Holy Roman Empire': 'de at', 'Postwar Denmark': 'dk',
  'Jan Hus': 'cz', 'Carl Menger': 'at', 'Eugen von Böhm-Bawerk': 'at',
};
// Parts count with their country: gb-eng → gb, ps-gz → ps, vn-n → vn.
const ISO = new Map([...STATES.map((s) => [s.name, landsOf(s).map((c) => c.split('-')[0])]), ...Object.entries(HOMES).map(([name, codes]) => [name, codes.split(' ')])]);

/** The modern countries a state, leader or party belongs to. */
export const countriesOf = (x) => (x.kind === 'us' ? ['us'] : ISO.get(x.kind || HOMES[x.name] ? x.name : x.place ?? x.country) ?? []);

/** First in a choice like ['not', 'europe']: the whole world without those regions. Links hold it too. */
const NOT = 'not';
const excludes = (ids) => ids?.[0] === NOT;

/** `list` (states, leaders or parties) without those outside the regions with these ids, or inside them after 'not'; no ids: the whole world. */
export function inRegions(list, ids) {
  if (!ids) return list;
  const picked = REGIONS.filter((r) => ids.includes(r.id));
  return list.filter((x) => countriesOf(x).some((c) => picked.some((r) => r.codes.has(c))) !== excludes(ids));
}

/** 'europe.asia' or 'not.europe' from a result link → the ids it holds, or undefined for the whole world. */
export function readRegions(text) {
  const ids = (text || '').split('.'), known = simplify(REGIONS.map((r) => r.id).filter((id) => ids.includes(id)));
  return known.length ? [...(ids[0] === NOT ? [NOT] : []), ...known] : undefined;
}

/** Several people's choices as one that holds all of them. */
export function joinRegions(choices) {
  if (!choices.length || choices.some((ids) => !ids)) return undefined;
  if (!choices.some(excludes)) return readRegions(choices.flat().join('.'));
  const left = REGIONS.map((r) => r.id).filter((id) => !PARTS[id] && choices.every((ids) => covered(id, ids) === excludes(ids))); // what nobody wants
  return readRegions([NOT, ...left].join('.'));
}

/** The choice in words: 'Whole World', 'Europe', 'Europe + Africa', 'Whole World without Europe'; past three regions the rest is only counted. */
export function regionText(ids) {
  if (!ids) return 'Whole World';
  const labels = REGIONS.filter((r) => ids.includes(r.id)).map((r) => r.label);
  return (excludes(ids) ? 'Whole World without ' : '') + labels.slice(0, 3).join(' + ') + (labels.length > 3 ? ` + ${labels.length - 3} more` : '');
}

export const REGION_NOTE = 'Any choice but Whole World cuts off many leaders, parties and countries, and the region you pick may not have enough of them to fill every part of your result. Without North America you get no US states either.';

/** Fills `root` with the choices; several can be on at once, and those already inside the choice are switched off. 'Exclude regions' turns clicks into leaving out. Returns a function that gives the picked ids (undefined: the whole world). */
export function mountRegions(root, ids) {
  let not = excludes(ids), on = (ids ?? []).filter((id) => id !== NOT);
  const button = ({ id, label, desc }) => `<button class="rgn" type="button" data-region="${id}"><b>${label}</b><small>${desc}</small></button>`;
  root.classList.add('rgns');
  root.innerHTML = `<div class="rgn-top">${[{ id: '', label: 'Whole World', desc: 'Everyone and everywhere' }, { id: NOT, label: 'Exclude regions', desc: 'Whole World without the ones you click' }].map(button).join('')}</div>${REGIONS.map(button).join('')}`;
  const buttons = [...root.querySelectorAll('.rgn')], toggle = buttons[1];
  const show = () => {
    root.classList.toggle('not', not);
    toggle.hidden = !not && on.length > 0; // only next to Whole World
    buttons.forEach((b) => {
      const id = b.dataset.region, picked = !id ? not || !on.length : id === NOT ? not : on.includes(id);
      const inside = b !== toggle && !!id && !picked && covered(id, on), last = not && b !== toggle && !!id && !picked && !simplify([...on, id]).length;
      b.setAttribute('aria-pressed', picked);
      b.disabled = inside || last;
      b.title = inside ? `Already ${not ? 'excluded' : 'included in your choice'}` : last ? 'Excluding this too would leave nobody' : '';
    });
  };
  root.onclick = (e) => {
    const b = e.target.closest('.rgn'), id = b?.dataset.region;
    if (id === undefined) return;
    if (!id || b === toggle) { not = b === toggle && !not; on = []; }
    else on = on.includes(id) ? on.filter((x) => x !== id) : simplify([...on, id]);
    show();
    if (b.disabled) buttons.find((x) => on.includes(x.dataset.region)).focus({ preventScroll: true }); // it became part of a bigger one
  };
  show();
  return () => (on.length ? [...(not ? [NOT] : []), ...on] : undefined);
}
