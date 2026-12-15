{
  const root = document.documentElement;
  const sync = () => document.querySelectorAll('[aria-label="Toggle dark mode"]').forEach(b => b.setAttribute('aria-pressed', root.dataset.theme === 'dark'));
  let saved;
  try { saved = localStorage.getItem('theme'); } catch {} // storage blocked: the toggle still works, it just isn't remembered
  root.dataset.theme = saved || 'light';
  document.addEventListener('DOMContentLoaded', sync);
  document.addEventListener('click', e => {
    if (!e.target.closest('[aria-label="Toggle dark mode"]')) return;
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch {}
    sync();
  });
}
