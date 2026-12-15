// The part after '#' in a comparison link: '<my scores>;<my religion>', with a friend also
// ';<friend's scores>;<friend's religion>;<friend's questions>;<my name>;<friend's name>', and with a second friend also
// ';<their scores>;<their religion>;<their questions>;<their name>'. A religion can be followed by '~<stances>' (conflicts.js) and '~<regions>' (regions.js). Browsers don't send it to the server.
// Everything read here was typed or pasted by someone: scores and religion are checked, names must be escaped before use in HTML.
import { findReligion, isOldResult, readScores } from './data.js';
import { readStances } from './conflicts.js';
import { readRegions } from './regions.js';

export const NAME_MAX = 40;
const cleanName = (s) => [...s.replace(/\s+/g, ' ').trim()].slice(0, NAME_MAX).join('');
const person = (nums, extra = '') => {
  const scores = readScores(nums), [religion, sides, places] = extra.split('~'), stances = readStances(sides), regions = readRegions(places);
  return scores && { scores, religion: findReligion(religion) ? religion : undefined, ...(stances && { stances }), ...(regions && { regions }) };
};
const extra = ({ religion, stances, regions }) => [religion, stances?.join('.'), regions?.join('.')].map((s) => s ?? '').join('~').replace(/~+$/, '');
/** One person's result as the part of a result link after '#'. */
export const resultHash = (p) => `${p.scores.join(',')}${extra(p) ? `;${extra(p)}` : ''}`;
const questions = (q) => (q === 'custom' ? q : Number(q) || null);

/** A pasted result link → { scores, religion, questions }, or null if it holds no valid result. */
export function readLink(link) {
  const at = link.indexOf('#');
  const who = at >= 0 && person(...link.slice(at + 1).trim().split(';'));
  return who ? { ...who, questions: questions(/[?&]q=(custom|\d{1,3})\b/.exec(link.slice(0, at))?.[1]) } : null;
}

/** The address' hash → { me, friends }; `me` is null without valid scores, `friends` holds nobody, one friend or two. */
export function readHash(hash) {
  const [nums, religion, nums1, religion1, questions1, myName, name1, nums2, religion2, questions2, name2] = hash.replace(/^#/, '').split(';');
  const me = person(nums, religion);
  const readName = (s = '') => { try { return cleanName(decodeURIComponent(s)); } catch { return ''; } }; // broken % codes
  const friend = (n, r, q, name) => { const who = person(n, r); return who && readName(name) && { ...who, name: readName(name), questions: questions(q) }; };
  const first = friend(nums1, religion1, questions1, name1), second = friend(nums2, religion2, questions2, name2);
  if (!me || !first || !readName(myName)) return { me, friends: [] };
  return { me: { ...me, name: readName(myName) }, friends: second ? [first, second] : [first] };
}

/** Does a link (or only its hash) hold anybody's result from an older version? The places are those readHash() reads scores from. */
export const hasOldResult = (link) => {
  const parts = link.split('#').at(-1).trim().split(';');
  return [0, 2, 7].some((k) => isOldResult(parts[k]));
};

/** Only your own part of a hash, for links back to your result. */
export const ownHash = (hash) => { const { me } = readHash(hash); return me ? `#${resultHash(me)}` : ''; };

export function friendHash(me, first, second) {
  const name = (p) => encodeURIComponent(cleanName(p.name)), result = (p) => [p.scores, extra(p)];
  return `#${[...result(me), ...result(first), first.questions ?? '', name(me), name(first), ...(second ? [...result(second), second.questions ?? '', name(second)] : [])].join(';')}`;
}
