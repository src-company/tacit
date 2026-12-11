(() => {
  const page = document.querySelector('.page[data-page="assets"]');
  if (!page) return;
  const q = page.querySelector('[data-role="q"]');
  const rows = [...page.querySelectorAll('[data-role="list"] [data-q]')];
  const farms = [...page.querySelectorAll('[data-role="farms"] [data-q]')];
  q.addEventListener('input', () => {
    const t = q.value.trim().toLowerCase();
    const show = (r) => { const on = !t || r.dataset.q.includes(t) || r.textContent.toLowerCase().includes(t); r.hidden = !on; return on; };
    const a = rows.filter(show).length, f = farms.filter(show).length;
    page.querySelector('[data-role="farms-h"]').hidden = f === 0;
    page.querySelector('[data-role="none"]').hidden = a + f > 0;
  });
})();
