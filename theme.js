{
  const root = document.documentElement;
  const sync = () => document.querySelectorAll('[aria-label="Toggle dark mode"]').forEach(b => b.setAttribute('aria-pressed', root.dataset.theme === 'dark'));
  root.dataset.theme = localStorage.getItem('theme') || 'light';
  document.addEventListener('DOMContentLoaded', sync);
  document.addEventListener('click', e => {
    if (!e.target.closest('[aria-label="Toggle dark mode"]')) return;
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('theme', root.dataset.theme);
    sync();
  });
}
