/* Theme: dark by default, light on request, shared by every page under the key tacit-theme. */
(() => {
  const root = document.documentElement;
  if (!root.dataset.theme) root.dataset.theme = 'dark';
  const sync = () => {
    const dark = root.dataset.theme !== 'light';
    document.querySelectorAll('[data-theme-toggle]').forEach((b) => { b.textContent = dark ? 'Light' : 'Dark'; b.setAttribute('aria-label', dark ? 'Switch to the light theme' : 'Switch to the dark theme'); });
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#131417' : '#E6E6E4');
  };
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-theme-toggle]')) return;
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem('tacit-theme', root.dataset.theme); } catch (err) {}
    sync();
    document.dispatchEvent(new CustomEvent('tacit:theme'));
    document.dispatchEvent(new CustomEvent('tacit:tone'));
  });
  sync();
})();

/* Nav: takes the tone of what sits under it, a hairline once scrolled, a menu on phones. */
(() => {
  const nav = document.querySelector('.nav');
  if (!nav) return;
  let raf = 0;
  function tone() {
    raf = 0;
    nav.classList.toggle('scrolled', scrollY > 8);
    const y = nav.offsetHeight / 2;
    nav.style.pointerEvents = 'none';
    const under = document.elementFromPoint(innerWidth / 2, y + 1);
    nav.style.pointerEvents = '';
    const v = under && under.closest('[data-tone]');
    const t = v ? v.dataset.tone : 'paper';
    if (nav.dataset.tone !== t) nav.dataset.tone = t;
  }
  const ask = () => { if (!raf) raf = requestAnimationFrame(tone); };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  document.addEventListener('tacit:tone', ask);
  tone();
})();
