(() => {
  // Phone menu: the Menu button opens the nav links under the bar.
  const nav = document.querySelector('.nav');
  const btn = nav && nav.querySelector('.nav-menu');
  if (nav && btn) {
    const set = (open) => {
      nav.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', String(open));
      btn.textContent = open ? 'Close' : 'Menu';
    };
    btn.addEventListener('click', () => set(!nav.classList.contains('open')));
    nav.querySelectorAll('.nav-links a').forEach((a) => a.addEventListener('click', () => set(false)));
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) { set(false); btn.focus(); } });
    matchMedia('(min-width: 1081px)').addEventListener('change', (e) => { if (e.matches) set(false); });
  }
})();

(() => {
  // The section tabs follow the reading.
  const bar = document.querySelector('.bp-tabs');
  if (!bar) return;
  const tabs = [...bar.querySelectorAll('a[href^="#"]')];
  const secs = tabs.map((a) => document.getElementById(a.getAttribute('href').slice(1)));
  let raf = 0, last = null;
  function spy() {
    raf = 0;
    const line = bar.getBoundingClientRect().bottom + 32;
    let cur = -1;
    if (scrollY > 8) secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top <= line) cur = i; });
    if (cur >= 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 4) cur = secs.length - 1;
    tabs.forEach((a, i) => { if (i === cur) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
    const on = tabs[cur];
    if (on && on !== last && bar.scrollWidth > bar.clientWidth) {
      bar.scrollTo({ left: on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2, behavior: 'smooth' });
    }
    last = on || null;
  }
  const ask = () => { if (!raf) raf = requestAnimationFrame(spy); };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  spy();
})();

(() => {
  // Colour swatches: select one to copy its hex.
  const tip = document.querySelector('.sw-tip');
  document.querySelectorAll('.sw[data-hex]').forEach((b) => {
    b.addEventListener('click', async () => {
      const hex = b.dataset.hex;
      try { await navigator.clipboard.writeText(hex); } catch (e) { /* clipboard refused: the hex stays visible on the swatch */ }
      document.querySelectorAll('.sw.copied').forEach((x) => x.classList.remove('copied'));
      b.classList.add('copied');
      if (tip) tip.textContent = `${b.querySelector('b').textContent} copied: ${hex}`;
      clearTimeout(b._t);
      b._t = setTimeout(() => b.classList.remove('copied'), 1600);
    });
  });
})();
