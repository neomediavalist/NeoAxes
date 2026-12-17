// The part after '#' in a comparison link: '<my scores>;<my religion>', with a friend also
// ';<friend's scores>;<friend's religion>;<friend's questions>;<my name>;<friend's name>', and with a second friend also
// ';<their scores>;<their religion>;<their questions>;<their name>'. A religion can be followed by '~<stances>' (filters.js) and '~<regions>' (filters.js). Browsers don't send it to the server.
// Everything read here was typed or pasted by someone: scores and religion are checked, names must be escaped before use in HTML.
import { findReligion, isOldResult, readScores } from './data.js';
import { esc, fold } from './detail.js';
import { readRegions, readStances } from './filters.js';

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

// Leader search and friend form that open compare.html; used on the result page and on compare.html itself, the search alone also on a leader's page.

export const SEARCH = `<label class="search"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>
  <input id="vs-q" type="search" placeholder="Search name, role or country" aria-label="Search for a leader to compare with" autocomplete="off" /></label>
  <div id="vs-hits" class="picks" aria-live="polite"></div>`;

export const PICKER = `${SEARCH}
  <h3 class="fr-h">Or compare with one or two friends</h3>
  <form id="fr" class="fr">
    <label class="fr-me">Your name<input name="me" required maxlength="${NAME_MAX}" autocomplete="off" /></label>
    <label>Friend’s name<input name="friend" required maxlength="${NAME_MAX}" autocomplete="off" /></label>
    <label>Link to their result<input name="link" required autocomplete="off" placeholder="Paste the link they sent you" aria-describedby="fr-hint" /></label>
    <details><summary>Add a second friend</summary><div class="fr-two">
      <label>Second friend’s name<input name="friend2" maxlength="${NAME_MAX}" autocomplete="off" /></label>
      <label>Link to their result<input name="link2" autocomplete="off" placeholder="Paste the link they sent you" aria-describedby="fr-hint" /></label></div></details>
    <p id="fr-hint">Friends get this link with “Copy link” at the bottom of their result page.</p>
    <p id="fr-err" role="alert"></p>
    <button class="btn" type="submit">Compare</button>
  </form>`;

/** `leaders` is ranked: the closest ones are offered until something is typed. `params` say who they are compared with; by default the page's own address does, with your result. */
export function mountPicker(leaders, params = location.search) {
  const input = document.getElementById('vs-q'), hits = document.getElementById('vs-hits');
  const href = (x) => {
    const query = new URLSearchParams(params);
    query.set('vs', x.slug);
    return `compare.html?${query}${ownHash(location.hash)}`;
  };
  const render = () => {
    const q = fold(input.value.trim());
    const found = leaders.filter((x) => fold(`${x.name} ${x.role} ${x.place}`).includes(q))
      .sort((a, b) => fold(b.name).includes(q) - fold(a.name).includes(q)).slice(0, 8); // names before roles and countries
    hits.innerHTML = found.map((x) => `<a href="${esc(href(x))}">${x.name}</a>`).join('') || `<span>No leader matches “${esc(input.value.trim())}”.</span>`;
  };
  input.addEventListener('input', render);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') hits.querySelector('a')?.click(); });
  render();

  const form = document.getElementById('fr');
  if (!form) return;
  const err = document.getElementById('fr-err'), { me } = readHash(location.hash);
  form.elements.me.value = me.name ?? '';
  form.addEventListener('input', () => { err.textContent = ''; });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const value = (k) => form.elements[k].value.trim(), mine = value('me');
    const typed = [[value('friend'), value('link')], [value('friend2'), value('link2')]].filter(([name, link], k) => !k || name || link); // the second is optional
    if (!mine || typed.some(([name]) => !name)) { err.textContent = 'Please fill in all names.'; return; }
    const friends = typed.map(([name, link]) => ({ ...readLink(link), name, old: hasOldResult(link) })), bad = friends.find((f) => !f.scores);
    if (bad?.old) { err.textContent = `The result of ${bad.name} is from an old version with fewer axes. Ask them to take the test again.`; return; }
    if (bad) { err.textContent = `The link for ${bad.name} has no result in it. Make sure the whole link was copied, including the numbers after “#”.`; return; }
    const q = new URLSearchParams(location.search).get('q');
    location.assign(`compare.html${q ? `?q=${encodeURIComponent(q)}` : ''}${friendHash({ ...me, name: mine }, ...friends)}`);
  });
}
