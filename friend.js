// The part after '#' in a comparison link: '<my scores>;<my religion>', with a friend also
// ';<friend's scores>;<friend's religion>;<friend's questions>;<my name>;<friend's name>', and with a second friend also
// ';<their scores>;<their religion>;<their questions>;<their name>'. Browsers don't send it to the server.
// Everything read here was typed or pasted by someone: scores and religion are checked, names must be escaped before use in HTML.
import { findReligion, readScores } from './data.js';

export const NAME_MAX = 40;
const cleanName = (s) => [...s.replace(/\s+/g, ' ').trim()].slice(0, NAME_MAX).join('');
const person = (nums, religion) => {
  const scores = readScores(nums);
  return scores && { scores, religion: findReligion(religion) ? religion : undefined };
};
const own = ({ scores, religion }) => `${scores.join(',')}${religion ? `;${religion}` : ''}`;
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

/** Only your own part of a hash, for links back to your result. */
export const ownHash = (hash) => { const { me } = readHash(hash); return me ? `#${own(me)}` : ''; };

export function friendHash(me, first, second) {
  const name = (p) => encodeURIComponent(cleanName(p.name)), result = (p) => [p.scores, p.religion ?? ''];
  return `#${[...result(me), ...result(first), first.questions ?? '', name(me), name(first), ...(second ? [...result(second), second.questions ?? '', name(second)] : [])].join(';')}`;
}
