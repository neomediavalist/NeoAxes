// The optional steps after the quiz: conflicts and issues count as extra axes, priority regions raise the matches from there. Nobody is left out.
import { AUTONOMOUS_REGIONS, AXES, STATES } from './data.js';
import { intensity, rankProfiles, weighed } from './score.js';
import { landsOf } from './statemap.js';
import { stancesOf } from './guesses.js';
import { ISSUES } from './issues.js';
import { HISTORY } from './history.js';

// The optional conflicts section after the quiz. A stance is 0–100 from `left` to `right`, like a score on an axis; 50 takes no side.

// `sides`: names of the ideologies, leaders, states and parties that clearly support the left and the right side, wherever they are from: support counts, nationality does not ('Party/Country' when parties share a name). Leaning the same way raises a match, leaning the other way lowers it.
export const CONFLICTS = [
  { id: 'israel-palestine', label: 'Israel and Palestine', left: 'Israel', right: 'Palestine', colors: ['#2f5bd3', '#1f8a55'],
    flags: ['Flag of Israel.svg', 'Flag of Palestine.svg'], sides: [
      'Political Zionism|Labor Zionism|Revisionist Zionism|Religious Zionism|Borochovism|Kibbutz Socialism|David Ben-Gurion|Chaim Weizmann|Ze\'ev Jabotinsky|Abraham Isaac Kook|Ber Borochov|Golda Meir|Menachem Begin|Yitzhak Rabin|Shimon Peres|Ariel Sharon|Benjamin Netanyahu|Gadi Eisenkot|Donald Trump|Joe Biden|Mike Pence|Marco Rubio|Ted Cruz|Nikki Haley|Geert Wilders|Javier Milei|Israel|Labor Zionist Israel|Likud|Israeli Labor Party|Mapai|Party for Freedom|La Libertad Avanza|Yesh Atid|Shas|Otzma Yehudit|Herut|Neoconservatism|Trumpism|Mileism|Harry S. Truman|George W. Bush|John McCain|Mitt Romney|Mitch McConnell|Chuck Schumer|Nancy Pelosi|Hillary Clinton|Ron DeSantis|JD Vance|Rudy Giuliani|Paul Ryan|Charlie Kirk|Alex Karp|Ayn Rand|Leonard Peikoff|Walter Block|Stephen Harper|Pierre Poilievre|Viktor Orbán|Angela Merkel|Olaf Scholz|Ursula von der Leyen|Santiago Abascal|Matteo Salvini|Nigel Farage|Kemi Badenoch|Boris Johnson|Liz Truss|Rishi Sunak|Jair Bolsonaro|María Corina Machado|Daniel Noboa|José Antonio Kast|United States|Argentina|Orbán\'s Hungary|Republican Party/United States|Reform UK|Fidesz|Vox|Lega|Christian Democratic Union|Reformed Political Party|Sweden Democrats|Danish People\'s Party|Democratic Unionist Party|Conservative Party/Canada|Liberal Party/Brazil|Vente Venezuela|Bayard Rustin|A. Philip Randolph|Robert F. Kennedy|Hubert Humphrey|John Lewis|Kahanism|Meir Kahane',
      'Nasserism|Ba\'athism|Gaddafism|Syrian Social Nationalism|Gamal Abdel Nasser|Saddam Hussein|Muammar Gaddafi|Ruhollah Khomeini|Jeremy Corbyn|George Galloway|Zack Polanski|Jean-Luc Mélenchon|Angela Davis|Zohran Mamdani|Hasan Piker|Jackson Hinkle|Haz Al-Din|Palestine|PLO-Led Palestine|Gaza (Hamas)|Iran|Nasserist Egypt|Ba\'athist Iraq|Ba\'athist Syria|Libyan Jamahiriya|Arab Socialist Union|Ba\'ath Party|Islamic Republican Party|France Unbowed|Fatah|Popular Front for the Liberation of Palestine|Hamas|Hezbollah|Houthis|Arab Socialist Ba\'ath Party|Syrian Social Nationalist Party|Workers Party of Britain|Erdoğanism|Third-Worldism|Castroism|Bolivarianism|Noam Chomsky|Nelson Mandela|Bernie Sanders|Alexandria Ocasio-Cortez|Candace Owens|Jodi Dean|Huey P. Newton|Pedro Sánchez|Pablo Iglesias Turrión|Leo Varadkar|Jagmeet Singh|Tony Benn|Tony Cliff|Gilles Deleuze|Alain Badiou|Olivier Besancenot|Andreas Malm|Olof Palme|Bruno Kreisky|Andreas Papandreou|Recep Tayyip Erdoğan|Hamad bin Khalifa Al Thani|Mahathir Mohamad|Fidel Castro|Che Guevara|Hugo Chávez|Daniel Ortega|Evo Morales|Thomas Sankara|Idi Amin|Ali Shariati|Samir Amin|Ireland|Spain|Turkey|Qatar|Algeria|Tunisia|Libya|Iraq|Yemen|Kuwait|Pakistan|Afghanistan|Malaysia|Indonesia|South Africa|Cuba|Castro\'s Cuba|Nicaragua|North Korea|Black Panther Party|Green Party of England and Wales|Sinn Féin|People Before Profit|Podemos|Left Bloc|Workers\' Party of Belgium|Red Party|African National Congress|Economic Freedom Fighters|South African Communist Party|Communist Party of Cuba|United Socialist Party of Venezuela|Sandinista National Liberation Front|Socialism and Liberty Party|Justice and Development Party/Turkey|Muslim Brotherhood|Ennahda|National Liberation Front|Malaysian Islamic Party|Prosperous Justice Party|Jamaat-e-Islami|Tudeh Party of Iran|Malcolm X|Stokely Carmichael|Jesse Jackson|David Duke|William Luther Pierce|Willis Carto|Nation of Islam|Student Nonviolent Coordinating Committee|Pan-Arabism|Khomeinism|Salafi Jihadism|Decolonialism|Millennial Socialism|Boricism|David Myatt'] },
  { id: 'russia-ukraine', label: 'Russia and Ukraine', left: 'Russia', right: 'Ukraine', colors: ['#c0392b', '#2477c9'],
    flags: ['Flag of Russia.svg', 'Flag of Ukraine.svg'], sides: [
      'Putinism|Duginism|Vladimir Putin|Dmitry Medvedev|Vladimir Zhirinovsky|Gennady Zyuganov|Ramzan Kadyrov|Aleksandr Dugin|Eduard Limonov|Alexander Lukashenko|Viktor Yanukovych|Kim Jong Un|Jackson Hinkle|Haz Al-Din|Russia|Belarus|North Korea|United Russia|Communist Party of the Russian Federation|Liberal Democratic Party of Russia|Party of Regions|American Communist Party|A Just Russia|New People|National Bolshevik Party|Belaya Rus|Communist Party of Ukraine|Revival/Bulgaria|Viktor Orbán|Robert Fico|Herbert Kickl|Alice Weidel|George Galloway|Igor Dodon|Tucker Carlson|Candace Owens|Nick Fuentes|Daniel Ortega|Evo Morales|Isaias Afwerki|Ibrahim Traoré|Iran|Nicaragua|Eritrea|Burkina Faso|Mali|Niger|Orbán\'s Hungary|Ba\'athist Syria|Fidesz|Smer|Alternative for Germany|Freedom Party of Austria|Workers Party of Britain|Party of Socialists|Alliance of Independent Social Democrats|Serbian Radical Party|Sandinista National Liberation Front|United Socialist Party of Venezuela|Arab Socialist Ba\'ath Party|Lukashenkoism|Soviet Patriotism',
      'Petliurism|Atlanticism|Volodymyr Zelenskyy|Petro Poroshenko|Viktor Yushchenko|Yulia Tymoshenko|Leonid Kravchuk|Stepan Bandera|Symon Petliura|Mykhailo Hrushevsky|Volodymyr Vynnychenko|Yevhen Petrushevych|Boris Nemtsov|Maia Sandu|Kaja Kallas|Ursula von der Leyen|Boris Johnson|Andrzej Duda|Donald Tusk|Alexander Stubb|Mette Frederiksen|Gitanas Nausėda|Vytautas Landsbergis|Joe Biden|Emmanuel Macron|Keir Starmer|Friedrich Merz|Ukraine|Ukrainian People\'s Republic|West Ukrainian People\'s Republic|Servant of the People|Batkivshchyna|Ukrainian Socialist-Revolutionary Party|Ukrainian Social Democratic Labour Party|Party of Action and Solidarity|European Solidarity|Svoboda|Organisation of Ukrainian Nationalists|BPF Party|Leonid Kuchma|Alexei Navalny|Sviatlana Tsikhanouskaya|Mikheil Saakashvili|Liz Truss|Rishi Sunak|David Cameron|Kemi Badenoch|Ed Davey|Olaf Scholz|Mark Rutte|Dick Schoof|Rob Jetten|Mario Draghi|Giorgia Meloni|António Costa|Roberta Metsola|Mateusz Morawiecki|Jarosław Kaczyński|Petr Pavel|Kristen Michal|Sanna Marin|Petteri Orpo|Magdalena Andersson|Ulf Kristersson|Carl Bildt|Andrej Plenković|Nicușor Dan|Justin Trudeau|Mark Carney|Kamala Harris|Hillary Clinton|Nancy Pelosi|Chuck Schumer|Mitch McConnell|Mitt Romney|Mike Pence|Nikki Haley|John McCain|Fumio Kishida|United Kingdom|France|Germany|Poland|Estonia|Latvia|Lithuania|Finland|Sweden|Norway|Denmark|Netherlands|Canada|Moldova|Renaissance|Christian Democratic Union|Alliance 90/The Greens|Conservative Party/United Kingdom|Labour Party/United Kingdom|Liberal Democrats|Civic Platform|Law and Justice|Reform Party|Homeland Union|Unity|National Alliance|Moderate Party|National Coalition Party|United National Movement|Bidenomics'] },
  { id: 'china-taiwan', label: 'China and Taiwan', left: 'China', right: 'Taiwan', colors: ['#c8322b', '#2f5bd3'],
    flags: ['Flag of the People\'s Republic of China.svg', 'Flag of the Republic of China.svg'], sides: [
      'Dengism|Mao Zedong|Zhou Enlai|Liu Shaoqi|Hua Guofeng|Deng Xiaoping|Jiang Zemin|Hu Jintao|Xi Jinping|Carrie Lam|John Lee|China|Maoist China|Deng\'s China|Chinese Communist Party|Democratic Alliance for the Betterment and Progress of Hong Kong|Zhao Ziyang|Donald Tsang|Vladimir Putin|Alexander Lukashenko|Kim Jong Un|Hun Sen|Daniel Ortega|George Galloway|Jackson Hinkle|Haz Al-Din|Hong Kong|Macao|Russia|Belarus|North Korea|Pakistan|Cambodia|Laos|Cuba|Nicaragua|United Russia|Cambodian People\'s Party|Lao People\'s Revolutionary Party|Communist Party of Cuba|United Socialist Party of Venezuela|Sandinista National Liberation Front|ZANU–PF|American Communist Party|Xi Jinping Thought',
      'Chiang Kai-shek|Chiang Ching-kuo|Lee Teng-hui|Chen Shui-bian|Tsai Ing-wen|Lai Ching-te|Taiwan|Democratic Progressive Party|Nancy Pelosi|Marco Rubio|Ted Cruz|John McCain|Nikki Haley|Mike Pence|Ron DeSantis|Mitch McConnell|Barry Goldwater|Dwight D. Eisenhower|Joseph McCarthy|Liz Truss|Shinzo Abe|Sanae Takaichi|Petr Pavel|Vytautas Landsbergis|Lithuania|Paraguay|Guatemala|Belize|Eswatini|Haiti|Marshall Islands|Palau|Tuvalu|Saint Kitts and Nevis|Saint Lucia|Saint Vincent and the Grenadines|Kuomintang/Nationalist China|Homeland Union|Jesse Helms'] },
  { id: 'koreas', label: 'North and South Korea', left: 'North Korea', right: 'South Korea', colors: ['#c8322b', '#2f5bd3'],
    flags: ['Flag of North Korea.svg', 'Flag of South Korea.svg'], sides: [
      'Juche|Kim Il Sung|Kim Jong Il|Kim Jong Un|North Korea|Kim Il Sung\'s North Korea|Workers\' Party of Korea|Joseph Stalin|Mao Zedong|Zhou Enlai|Vladimir Putin|Alexander Lukashenko|Jackson Hinkle|Haz Al-Din|Russia|Belarus|Maoist China|Ba\'athist Syria|United Russia|American Communist Party|Eldridge Cleaver',
      'Syngman Rhee|Park Chung-hee|Chun Doo-hwan|Kim Young-sam|Kim Dae-jung|Roh Moo-hyun|Lee Myung-bak|Park Geun-hye|Moon Jae-in|Yoon Suk Yeol|Lee Jae-myung|South Korea|Military-Ruled South Korea|Democratic Party/South Korea|People Power Party|Democratic Republican Party/Military-Ruled South Korea|Neoconservatism|Harry S. Truman|Dwight D. Eisenhower|Ronald Reagan|George W. Bush|John McCain|Joe Biden|Nikki Haley|Clement Attlee|Robert Menzies|Shinzo Abe|Fumio Kishida|Sanae Takaichi|United States|Reagan\'s USA|Japan|Sun Myung Moon'] },
  { id: 'armenia-azerbaijan', label: 'Armenia and Azerbaijan', left: 'Armenia', right: 'Azerbaijan', colors: ['#d9772b', '#2a8fb0'],
    flags: ['Flag of Armenia.svg', 'Flag of Azerbaijan.svg'], sides: [
      'Dashnakism|Levon Ter-Petrosyan|Robert Kocharyan|Serzh Sargsyan|Nikol Pashinyan|Hovhannes Kajaznuni|Andranik|Armenia|First Armenian Republic|Civil Contract|Republican Party of Armenia|Armenian Revolutionary Federation|Emmanuel Macron|Nancy Pelosi|France|Greece|Cyprus',
      'Pan-Turkism|Erdoğanism|Abulfaz Elchibey|Heydar Aliyev|Ilham Aliyev|Mammad Amin Rasulzadeh|Recep Tayyip Erdoğan|Enver Pasha|Azerbaijan|Azerbaijan Democratic Republic|Turkey|New Azerbaijan Party|Musavat|Justice and Development Party/Turkey|Nationalist Movement Party|Committee of Union and Progress|Turgut Özal|Viktor Orbán|Pakistan|Orbán\'s Hungary'] },
  { id: 'india-pakistan', label: 'India and Pakistan', left: 'India', right: 'Pakistan', colors: ['#d9772b', '#1f7a4d'],
    flags: ['Flag of India.svg', 'Flag of Pakistan.svg'], sides: [
      'Hindutva|Jawaharlal Nehru|Indira Gandhi|India|Indira Gandhi\'s India|Bharatiya Janata Party|Indian National Congress|Shiv Sena|Bharatiya Jana Sangh|Benjamin Netanyahu|Israel|Mujib\'s Bangladesh|Awami League|Aam Aadmi Party|All India Trinamool Congress|Dravida Munnetra Kazhagam',
      'Ayub Khan|Muhammad Zia-ul-Haq|Pervez Musharraf|Pakistan|Ayub Khan\'s Pakistan|Zia-ul-Haq\'s Pakistan|All-India Muslim League|Pakistan People\'s Party|Pakistan Muslim League (N)|Pakistan Tehreek-e-Insaf|Jamaat-e-Islami|Recep Tayyip Erdoğan|Ilham Aliyev|Xi Jinping|Mao Zedong|Zhou Enlai|Richard Nixon|Henry Kissinger|Mahathir Mohamad|Turkey|Azerbaijan|China|Maoist China|Justice and Development Party/Turkey|Chinese Communist Party'] },
  { id: 'us-iran', label: 'United States and Iran', left: 'United States', right: 'Iran', colors: ['#2f5bd3', '#1f8a55'],
    flags: ['Flag of the United States.svg', 'Flag of Iran.svg'], sides: [
      'Neoconservatism|Trumpism|Donald Trump|George W. Bush|Marco Rubio|Ted Cruz|Nikki Haley|John McCain|Mike Pence|Benjamin Netanyahu|Mohammad Reza Pahlavi|United States|Pahlavi Iran|Republican Party/United States|Rastakhiz Party|JD Vance|Jimmy Carter|Ron DeSantis|Mitch McConnell|Mitt Romney|Rudy Giuliani|Ariel Sharon|Gadi Eisenkot|Javier Milei|María Corina Machado|Stephen Harper|Pierre Poilievre|Friedrich Merz|Nigel Farage|Kemi Badenoch|Santiago Abascal|Israel|Argentina|Likud|La Libertad Avanza|Reform UK|Vox|Vente Venezuela|Conservative Party/Canada',
      'Ruhollah Khomeini|Jackson Hinkle|Haz Al-Din|Iran|Islamic Republican Party|Hezbollah|Houthis|Vladimir Putin|George Galloway|Hugo Chávez|Daniel Ortega|Evo Morales|Russia|Belarus|Cuba|Nicaragua|Ba\'athist Syria|Hamas|Popular Front for the Liberation of Palestine|Arab Socialist Ba\'ath Party|United Socialist Party of Venezuela|Sandinista National Liberation Front|American Communist Party|Workers Party of Britain|David Duke|Khomeinism'] },
  { id: 'us-eu', label: 'United States and European Union', left: 'United States', right: 'European Union', colors: ['#c8322b', '#2f5bd3'],
    flags: ['Flag of the United States.svg', 'Flag of Europe.svg'], sides: [
      'Trumpism|Donald Trump|JD Vance|Marco Rubio|Elon Musk|Mark Zuckerberg|Marc Andreessen|Charlie Kirk|Javier Milei|Viktor Orbán|Karol Nawrocki|Jarosław Kaczyński|Alice Weidel|Herbert Kickl|Geert Wilders|Santiago Abascal|André Ventura|Matteo Salvini|Janez Janša|Nigel Farage|Liz Truss|United States|Orbán\'s Hungary|Republican Party/United States|Fidesz|Law and Justice|Alternative for Germany|Freedom Party of Austria|Party for Freedom|Vox|Chega|Lega|Slovenian Democratic Party|Vlaams Belang|Alliance for the Union of Romanians|Reform UK|La Libertad Avanza',
      'European Federalism|Macronism|Robert Schuman|Jean Monnet|Paul-Henri Spaak|Jacques Delors|Romano Prodi|Jean-Claude Juncker|Jürgen Habermas|Ursula von der Leyen|António Costa|Roberta Metsola|Kaja Kallas|Emmanuel Macron|Sébastien Lecornu|Friedrich Merz|Olaf Scholz|Donald Tusk|Mette Frederiksen|Pedro Sánchez|Mario Draghi|Matteo Renzi|Rob Jetten|Alexander Stubb|Petr Pavel|Péter Magyar|Leo Varadkar|Xavier Bettel|Mark Carney|Gavin Newsom|Germany|France|Spain|Portugal|Netherlands|Belgium|Luxembourg|Ireland|Austria|Denmark|Greenland|Sweden|Finland|Estonia|Latvia|Lithuania|Poland|Hungary|Croatia|Romania|Greece|Cyprus|Malta|Canada|Renaissance|Christian Democratic Union|Social Democratic Party/Germany|Alliance 90/The Greens|Spanish Socialist Workers\' Party|Democratic Party/Italy|Civic Platform|Democrats 66|NEOS|Progressive Slovakia|Tisza Party|Social Democrats/Denmark|Liberal Democrats|Inuit Ataqatigiit|Siumut'] },
];

/** Conflicts, issues (issues.js) and historical conflicts (history.js) together: everything a stance can be about. Result links hold the stances in this order: add new ones at the very end, also new conflicts. */
export const STANCES = [...CONFLICTS, ...ISSUES.slice(0, 6), ...HISTORY, ...ISSUES.slice(6)]; // the order of result links: newer ones go last

/** '20.50.80' from a result link → one stance per entry of STANCES (50 for those added since), or undefined when skipped or broken. */
export function readStances(text) {
  const n = (text || '').split('.');
  if (n.length > STANCES.length || !n.every((v) => /^\d{1,3}$/.test(v) && v <= 100)) return undefined;
  return STANCES.map((_, k) => Number(n[k] ?? 50));
}

const sets = new Map(); // each list of names, split once
/** Whether `names` ('A|B|Party/Country') holds `x`. */
export function isNamed(names, x) {
  if (!sets.has(names)) sets.set(names, new Set(names.split('|')));
  return sets.get(names).has(x.name) || sets.get(names).has(`${x.name}/${x.country}`);
}

/** The known side of every conflict and issue `x` supports (guesses.js adds guesses), as axis scores: 0 left, 100 right, 50 no clear side. */
export const sidesOf = (x) => Object.fromEntries(STANCES.map((c) => [c.id, isNamed(c.sides[0], x) ? 0 : isNamed(c.sides[1], x) ? 100 : 50]));

// A conflict where both take a full side counts as much as this many of the 20 axes. Agreeing can only close the gap that is left, so it needs more weight to show.
const WEIGHT = { agree: 12, disagree: 3 };
const IDEOLOGY_WEIGHT = 0.25; // an ideology is mostly its axes: at full weight, one with many sides beats those much closer to you
const ISSUE_WEIGHT = 0.5; // an issue or a historical conflict counts half as much as a conflict of today

/** How much an entity with these `scores` agrees and disagrees with these stances, as a share of the 20 axes; undefined when they share none. Mild stances and guesses count less. */
function sidesShared(scores, stances, weight) {
  const sum = { agree: 0, disagree: 0 };
  STANCES.forEach(({ id }, k) => {
    if (intensity(stances[k]) === 'Balanced') return;
    const both = ((scores[id] - 50) * (stances[k] - 50)) / 2500;
    const way = both > 0 ? 'agree' : 'disagree';
    sum[way] += (weight * Math.abs(both) * WEIGHT[way] * (k < CONFLICTS.length ? 1 : ISSUE_WEIGHT)) / AXES.length;
  });
  return sum.agree + sum.disagree ? sum : undefined;
}

// Being from your first priority region closes the gap as much as agreeing on this many of the 20 axes; from your second half as much, from your third a third…
const REGION_WEIGHT = 50;

/** The `shared` (see `weighed` in score.js) of somebody from these priority regions; in several of them, the first one counts. */
function regionsShared(x, regions) {
  const lands = countriesOf(x), k = regions.findIndex((id) => lands.some((c) => REGION[id].codes.has(c)));
  return k < 0 ? undefined : { agree: REGION_WEIGHT / AXES.length / (k + 1), disagree: 0 };
}

/** A ranked list with the conflicts and issues counted as extra axes: agreeing raises a match, disagreeing lowers it, and whoever takes no side keeps theirs. Priority regions raise it too.
 *  Each keeps its `shared` for scores on fewer axes (see `weighed` in score.js). No stances and no regions: the same list. */
export const weighStances = (ranked, stances, regions, weight = 1) => (stances || regions
  ? ranked.map((x) => {
    const parts = [stances && sidesShared(stancesOf(x).scores, stances, x.family ? IDEOLOGY_WEIGHT : weight), regions && regionsShared(x, regions)].filter(Boolean);
    if (!parts.length) return x;
    const add = (list) => list.reduce((a, b) => ({ agree: a.agree + b.agree, disagree: a.disagree + b.disagree }));
    return { ...x, score: weighed(x.score, add(parts)), shared: add(x.shared ? [x.shared, ...parts] : parts) }; // x.shared: from someone else's stances, for a government together
  }).sort((a, b) => b.score - a.score) : ranked);

/** Where a catalogue entry stands itself, in the form of a quiz-taker's stances. */
export const ownStances = (x) => { const { scores } = stancesOf(x); return STANCES.map((c) => scores[c.id]); };
/** `list` ranked for a catalogue entry, with its own sides counted like a quiz-taker's. */
export const rankFor = (x, list, bonus) => weighStances(rankProfiles(x.vector, list, bonus), ownStances(x), undefined, x.family ? IDEOLOGY_WEIGHT : 1);

// The region step after the quiz: the parts of the world whose leaders, parties and states should come first.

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

/** Every choice; a priority list is an array of these ids, the most important first, or undefined. Links hold the ids: don't change them. */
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

const REGION = Object.fromEntries(REGIONS.map((r) => [r.id, r]));
/** Is all of region `id` in region `big`? */
const within = (id, big) => id !== big && [...REGION[id].codes].every((c) => REGION[big].codes.has(c));

/** The priorities with one more region: last, or in the place of the ones it contains. One that is inside a region already there changes nothing. */
export function addRegion(ids, id) {
  if (ids.some((x) => x === id || within(id, x))) return ids;
  const at = ids.findIndex((x) => within(x, id));
  return at < 0 ? [...ids, id] : ids.flatMap((x, k) => (k === at ? [id] : within(x, id) ? [] : [x]));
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
  'Greenland': 'gl', 'Jan Hus': 'cz', 'Carl Menger': 'at', 'Eugen von Böhm-Bawerk': 'at',
};
// Regions first: a country's own entry wins over one. Parts count with their country: gb-eng → gb, ps-gz → ps, vn-n → vn.
const ISO = new Map([...[...AUTONOMOUS_REGIONS, ...STATES].map((s) => [s.name, landsOf(s).map((c) => c.split('-')[0])]), ...Object.entries(HOMES).map(([name, codes]) => [name, codes.split(' ')])]);

/** The modern countries a state, leader or party belongs to. */
export const countriesOf = (x) => ISO.get(x.kind || HOMES[x.name] ? x.name : x.place ?? x.country) ?? [];

/** 'europe.asia' from a result link → the ids in order of priority, or undefined for none. Links from when regions could be excluded ('not.europe') have none. */
export function readRegions(text) {
  const ids = (text || '').split('.').filter((id) => Object.hasOwn(REGION, id)).reduce(addRegion, []);
  return ids.length && !text.startsWith('not.') ? ids : undefined;
}

/** Several people's priorities as one list: everybody's first regions, then everybody's second ones… */
export function joinRegions(choices) {
  const lists = choices.filter(Boolean), all = lists.flatMap((ids) => ids.map((id, k) => ({ id, k }))).sort((a, b) => a.k - b.k);
  return all.length ? [...new Set(all.map((x) => x.id))] : undefined;
}

/** The priorities in words: '1. Europe, 2. Africa', just 'Europe' for one, '' for none; past three the rest is only counted. */
export function regionText(ids = []) {
  const labels = ids.map((id, k) => (ids.length > 1 ? `${k + 1}. ` : '') + REGION[id].label);
  return labels.slice(0, 3).join(', ') + (labels.length > 3 ? ` + ${labels.length - 3} more` : '');
}

export const REGION_NOTE = 'Leaders, movements and countries from your priority regions get a higher match, most of all from the first one. Nobody is left out, and your ideology doesn’t change.';

/** Fills `root` with the regions to pick and, above them, the picked ones to put in order. Returns a function that gives the picked ids in order (undefined: none). */
export function mountRegions(root, ids = []) {
  let on = [...ids];
  const ICONS = { up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6', off: 'M6 6l12 12M18 6L6 18' };
  const act = (id, what, text, disabled) => `<button type="button" data-id="${id}" data-act="${what}" aria-label="${text}" title="${text}"${disabled ? ' disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[what]}"/></svg></button>`;
  root.classList.add('rgns');
  root.innerHTML = `<ol class="rgn-order" aria-label="Your priority regions, in order"></ol>${[{ id: '', label: 'No priority', desc: 'The whole world counts the same' }, ...REGIONS]
    .map(({ id, label, desc }) => `<button class="rgn" type="button" data-region="${id}"><i aria-hidden="true"></i><b>${label}</b><small>${desc}</small></button>`).join('')}`;
  const order = root.querySelector('.rgn-order'), buttons = [...root.querySelectorAll('.rgn')];
  const show = () => {
    order.hidden = !on.length;
    order.innerHTML = on.map((id, k) => { const { label } = REGION[id]; return `<li><b>${label}</b>${act(id, 'up', `Move ${label} up`, !k)}${act(id, 'down', `Move ${label} down`, k === on.length - 1)}${act(id, 'off', `Remove ${label}`)}</li>`; }).join('');
    buttons.forEach((b) => {
      const id = b.dataset.region;
      b.setAttribute('aria-pressed', id ? on.includes(id) : !on.length);
      const big = id && on.find((x) => within(id, x));
      b.disabled = !!big;
      b.title = big ? `Already included in ${REGION[big].label}` : '';
      b.firstChild.textContent = on.includes(id) ? on.indexOf(id) + 1 : '';
    });
  };
  root.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const { id, act: what, region } = b.dataset, k = on.indexOf(id);
    if (what === 'up' || what === 'down') { const to = k + (what === 'up' ? -1 : 1); [on[k], on[to]] = [on[to], on[k]]; }
    else if (what) on.splice(k, 1);
    else on = !region ? [] : on.includes(region) ? on.filter((x) => x !== region) : addRegion(on, region);
    show();
    if (!what) return; // the list was drawn again: give the focus back
    const again = [...order.querySelectorAll(`[data-id="${id}"]`)];
    (again.find((x) => x.dataset.act === what && !x.disabled) ?? again.find((x) => !x.disabled) ?? buttons.find((x) => x.dataset.region === id)).focus({ preventScroll: true });
  };
  show();
  return () => (on.length ? on : undefined);
}
