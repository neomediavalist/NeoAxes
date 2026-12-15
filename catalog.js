const PAGE = 24;
const $ = (id) => document.getElementById(id);
export const esc = (s) => s.replace(/[&<>"]/g, (ch) => `&#${ch.charCodeAt(0)};`);

const PLAIN = { ø: 'o', ł: 'l', đ: 'd', '–': '-' }; // letters that normalize() can't split into letter + accent
/** Text for searching: lower case, without accents, so "erdogan" finds Erdoğan. */
export const fold = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[øłđ–]/g, (c) => PLAIN[c]);

export function mountCatalog({ items, groups, allTitle, card, empty, text = (x) => x.name }) {
  const all = [...items].sort((a, b) => a.name.localeCompare(b.name));
  let group = null, shown = PAGE;

  const chip = (key, label, n, c = '') =>
    `<button class="chip${key ? '' : ' all'}" data-f="${key}" style="--c:${c}" aria-pressed="false">${label} <small>${n}</small></button>`;
  $('chips').innerHTML = chip('', 'All', all.length) +
    groups.map((g) => chip(g.key, g.name, all.filter(g.match).length, g.color)).join('');

  function render() {
    const q = fold($('q').value.trim());
    const list = all.filter((x) => (!group || group.match(x)) && fold(text(x)).includes(q));
    $('title').textContent = group ? group.name : allTitle;
    $('count').textContent = `Showing ${Math.min(shown, list.length)} of ${list.length}`;
    $('grid').innerHTML = list.slice(0, shown).map(card).join('') || `<li class="empty">${empty}</li>`;
    $('more').hidden = list.length <= shown;
    document.querySelectorAll('.chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.f === (group?.key ?? ''))));
  }

  $('chips').addEventListener('wheel', (e) => {
    const el = e.currentTarget;
    if (el.scrollWidth > el.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { el.scrollLeft += e.deltaY; e.preventDefault(); }
  }, { passive: false });
  $('chips').addEventListener('click', (e) => {
    const b = e.target.closest('.chip');
    if (!b) return;
    group = groups.find((g) => g.key === b.dataset.f) ?? null;
    shown = PAGE;
    render();
  });
  $('q').addEventListener('input', () => { shown = PAGE; render(); });
  $('more').addEventListener('click', () => { shown += PAGE; render(); });
  render();
}
