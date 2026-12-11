(() => {
  const page = document.querySelector('.page[data-page="help"]');
  if (!page) return;
  const $ = (s) => page.querySelector(s);
  const q = $('[data-role="q"]'), ask = $('[data-role="ask"]'), out = $('[data-role="out"]');
  const sync = () => {
    $('[data-role="n"]').textContent = `${q.value.length} of 500`;
    ask.disabled = !q.value.trim();
  };
  q.addEventListener('input', sync);
  $('[data-role="eg"]').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    q.value = b.textContent.trim();
    sync();
    q.focus();
  });
  ask.addEventListener('click', () => {
    const t = q.value.trim();
    if (!t) return;
    $('[data-role="you"]').textContent = t;
    out.hidden = false;
    window.TacitAscii?.boot?.();
  });
})();
