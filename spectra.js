/**
 * Makes a .spectra wheel respond to mouse and keyboard. Wedges and list rows carry data-f = their family;
 * `core(family)` is the HTML for the middle of the wheel. When nothing is pointed at, the first row's family shows.
 */
export function mountSpectra(root, core) {
  const middle = root.querySelector('.sp-core'), familyAt = (el) => el?.closest?.('[data-f]');
  const show = (f) => {
    root.classList.add('picking');
    root.querySelectorAll('[data-f]').forEach((el) => el.classList.toggle('on', el.dataset.f === f));
    middle.innerHTML = core(f);
  };
  const reset = () => { show(root.querySelector('button[data-f]').dataset.f); root.classList.remove('picking'); };
  for (const ev of ['mouseover', 'focusin']) root.addEventListener(ev, (e) => {
    const el = familyAt(e.target);
    // Closing a popup puts the focus back on the clicked row: only keyboard focus should highlight it.
    if (el && (ev === 'mouseover' || el.matches(':focus-visible'))) show(el.dataset.f);
  });
  for (const ev of ['mouseout', 'focusout']) root.addEventListener(ev, (e) => {
    if (familyAt(e.target) && !root.contains(familyAt(e.relatedTarget))) reset();
  });
  reset();
}
