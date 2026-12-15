// Leader search and friend form that open compare.html; used on the result page and on compare.html itself, the search alone also on a leader's page.
import { esc, fold } from './catalog.js';
import { NAME_MAX, friendHash, hasOldResult, ownHash, readHash, readLink } from './friend.js';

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
