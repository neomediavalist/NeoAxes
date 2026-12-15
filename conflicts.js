// The optional conflicts section after the quiz. A stance is 0–100 from `left` to `right`, like a score on an axis; 50 takes no side.
import { intensity } from './score.js';

// `sides`: names of the ideologies, leaders, states and parties clearly on the left and on the right side ('Party/Country' when parties share a name). Whoever leans the other way never gets them.
// Result links hold the stances in this order: add new conflicts at the end.
export const CONFLICTS = [
  { id: 'israel-palestine', label: 'Israel and Palestine', left: 'Israel', right: 'Palestine', colors: ['#2f5bd3', '#1f8a55'],
    flags: ['Flag of Israel.svg', 'Flag of Palestine.svg'], sides: [
      'Political Zionism|Labor Zionism|Revisionist Zionism|Religious Zionism|Borochovism|Kibbutz Socialism|David Ben-Gurion|Chaim Weizmann|Ze\'ev Jabotinsky|Abraham Isaac Kook|Ber Borochov|Golda Meir|Menachem Begin|Yitzhak Rabin|Shimon Peres|Ariel Sharon|Benjamin Netanyahu|Gadi Eisenkot|Donald Trump|Joe Biden|Mike Pence|Marco Rubio|Ted Cruz|Nikki Haley|Geert Wilders|Javier Milei|Israel|Labor Zionist Israel|Likud|Israeli Labor Party|Mapai|Party for Freedom|La Libertad Avanza|Yesh Atid|Shas|Otzma Yehudit|Herut',
      'Nasserism|Ba\'athism|Gaddafism|Syrian Social Nationalism|Gamal Abdel Nasser|Saddam Hussein|Muammar Gaddafi|Ruhollah Khomeini|Jeremy Corbyn|George Galloway|Zack Polanski|Jean-Luc Mélenchon|Angela Davis|Zohran Mamdani|Hasan Piker|Jackson Hinkle|Haz Al-Din|Palestine|PLO-Led Palestine|Gaza (Hamas)|Iran|Nasserist Egypt|Ba\'athist Iraq|Ba\'athist Syria|Libyan Jamahiriya|Arab Socialist Union|Ba\'ath Party|Islamic Republican Party|France Unbowed|Fatah|Popular Front for the Liberation of Palestine|Hamas|Hezbollah|Houthis|Arab Socialist Ba\'ath Party|Syrian Social Nationalist Party|Workers Party of Britain'] },
  { id: 'russia-ukraine', label: 'Russia and Ukraine', left: 'Russia', right: 'Ukraine', colors: ['#c0392b', '#2477c9'],
    flags: ['Flag of Russia.svg', 'Flag of Ukraine.svg'], sides: [
      'Putinism|Eurasianism|Vladimir Putin|Dmitry Medvedev|Vladimir Zhirinovsky|Gennady Zyuganov|Ramzan Kadyrov|Aleksandr Dugin|Eduard Limonov|Alexander Lukashenko|Viktor Yanukovych|Kim Jong Un|Jackson Hinkle|Haz Al-Din|Russia|Belarus|North Korea|United Russia|Communist Party of the Russian Federation|Liberal Democratic Party of Russia|Party of Regions|American Communist Party|A Just Russia|New People|National Bolshevik Party|Belaya Rus|Communist Party of Ukraine|Revival/Bulgaria',
      'Petliurism|Atlanticism|Volodymyr Zelenskyy|Petro Poroshenko|Viktor Yushchenko|Yulia Tymoshenko|Leonid Kravchuk|Stepan Bandera|Symon Petliura|Mykhailo Hrushevsky|Volodymyr Vynnychenko|Yevhen Petrushevych|Boris Nemtsov|Maia Sandu|Kaja Kallas|Ursula von der Leyen|Boris Johnson|Andrzej Duda|Donald Tusk|Alexander Stubb|Mette Frederiksen|Gitanas Nausėda|Vytautas Landsbergis|Joe Biden|Emmanuel Macron|Keir Starmer|Friedrich Merz|Ukraine|Ukrainian People\'s Republic|West Ukrainian People\'s Republic|Servant of the People|Batkivshchyna|Ukrainian Socialist-Revolutionary Party|Ukrainian Social Democratic Labour Party|Party of Action and Solidarity|European Solidarity|Svoboda|Organisation of Ukrainian Nationalists|BPF Party'] },
  { id: 'china-taiwan', label: 'China and Taiwan', left: 'China', right: 'Taiwan', colors: ['#c8322b', '#2f5bd3'],
    flags: ['Flag of the People\'s Republic of China.svg', 'Flag of the Republic of China.svg'], sides: [
      'Dengism|Mao Zedong|Zhou Enlai|Liu Shaoqi|Hua Guofeng|Deng Xiaoping|Jiang Zemin|Hu Jintao|Xi Jinping|Carrie Lam|John Lee|China|Maoist China|Deng\'s China|Chinese Communist Party|Democratic Alliance for the Betterment and Progress of Hong Kong',
      'Chiang Kai-shek|Chiang Ching-kuo|Lee Teng-hui|Chen Shui-bian|Tsai Ing-wen|Lai Ching-te|Taiwan|Democratic Progressive Party'] },
  { id: 'koreas', label: 'North and South Korea', left: 'North Korea', right: 'South Korea', colors: ['#c8322b', '#2f5bd3'],
    flags: ['Flag of North Korea.svg', 'Flag of South Korea.svg'], sides: [
      'Juche|Kim Il Sung|Kim Jong Il|Kim Jong Un|North Korea|Kim Il Sung\'s North Korea|Workers\' Party of Korea',
      'Syngman Rhee|Park Chung-hee|Chun Doo-hwan|Kim Young-sam|Kim Dae-jung|Roh Moo-hyun|Lee Myung-bak|Park Geun-hye|Moon Jae-in|Yoon Suk Yeol|Lee Jae-myung|South Korea|Military-Ruled South Korea|Democratic Party/South Korea|People Power Party|Democratic Republican Party/Military-Ruled South Korea'] },
  { id: 'armenia-azerbaijan', label: 'Armenia and Azerbaijan', left: 'Armenia', right: 'Azerbaijan', colors: ['#d9772b', '#2a8fb0'],
    flags: ['Flag of Armenia.svg', 'Flag of Azerbaijan.svg'], sides: [
      'Dashnakism|Levon Ter-Petrosyan|Robert Kocharyan|Serzh Sargsyan|Nikol Pashinyan|Hovhannes Kajaznuni|Andranik|Armenia|First Armenian Republic|Civil Contract|Republican Party of Armenia|Armenian Revolutionary Federation',
      'Pan-Turkism|Erdoğanism|Abulfaz Elchibey|Heydar Aliyev|Ilham Aliyev|Mammad Amin Rasulzadeh|Recep Tayyip Erdoğan|Enver Pasha|Azerbaijan|Azerbaijan Democratic Republic|Turkey|New Azerbaijan Party|Musavat|Justice and Development Party/Turkey|Nationalist Movement Party|Committee of Union and Progress'] },
  { id: 'india-pakistan', label: 'India and Pakistan', left: 'India', right: 'Pakistan', colors: ['#d9772b', '#1f7a4d'],
    flags: ['Flag of India.svg', 'Flag of Pakistan.svg'], sides: [
      'Hindutva|Jawaharlal Nehru|Indira Gandhi|India|Indira Gandhi\'s India|Bharatiya Janata Party|Indian National Congress|Shiv Sena|Bharatiya Jana Sangh',
      'Ayub Khan|Muhammad Zia-ul-Haq|Pervez Musharraf|Pakistan|Ayub Khan\'s Pakistan|Zia-ul-Haq\'s Pakistan|All-India Muslim League|Pakistan People\'s Party|Pakistan Muslim League (N)|Pakistan Tehreek-e-Insaf|Jamaat-e-Islami'] },
  { id: 'us-iran', label: 'United States and Iran', left: 'United States', right: 'Iran', colors: ['#2f5bd3', '#1f8a55'],
    flags: ['Flag of the United States.svg', 'Flag of Iran.svg'], sides: [
      'Neoconservatism|Trumpism|Donald Trump|George W. Bush|Marco Rubio|Ted Cruz|Nikki Haley|John McCain|Mike Pence|Benjamin Netanyahu|Mohammad Reza Pahlavi|United States|Pahlavi Iran|Republican Party/United States|Rastakhiz Party',
      'Ruhollah Khomeini|Jackson Hinkle|Haz Al-Din|Iran|Islamic Republican Party|Hezbollah|Houthis'] },
];

/** '20.50.80' from a result link → one stance per conflict (50 for conflicts added since), or undefined when skipped or broken. */
export function readStances(text) {
  const n = (text || '').split('.');
  if (n.length > CONFLICTS.length || !n.every((v) => /^\d{1,3}$/.test(v) && v <= 100)) return undefined;
  return CONFLICTS.map((_, k) => Number(n[k] ?? 50));
}

/** How many points these stances lean against `x`: 0 for anyone not on an opposing side, up to 50 per conflict. */
function against(x, stances) {
  return CONFLICTS.reduce((sum, c, k) => {
    if (intensity(stances[k]) === 'Balanced') return sum;
    const side = c.sides[stances[k] > 50 ? 0 : 1].split('|');
    return side.includes(x.name) || side.includes(`${x.name}/${x.country}`) ? sum + Math.abs(stances[k] - 50) : sum;
  }, 0);
}

/** `list` without everyone on the side these stances lean against. No stances (section skipped): the whole list. */
export const withoutOpponents = (list, stances) => (stances ? list.filter((x) => !against(x, stances)) : list);

/** A ranked list with opponents kept, but their scores lowered by how strongly these stances lean against them. */
export const lowerOpponents = (ranked, stances) => (stances
  ? ranked.map((x) => ({ ...x, score: Math.max(0, x.score - against(x, stances)) })).sort((a, b) => b.score - a.score) : ranked);
