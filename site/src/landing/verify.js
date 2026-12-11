/* Verify: draws each seal (guilloché rosette and ticked rim), turns them only while the section is shown and on
   screen, and Copy puts the card's address on the clipboard. */
(() => {
  const root = document.querySelector('#verify > .v');
  if (!root) return;

  const f = (n) => Math.round(n * 100) / 100;
  const rose = (a, b, k, n, step, pts = 240) => {
    let d = '';
    for (let j = 0; j < n; j++) {
      const rot = j * step;
      for (let i = 0; i <= pts; i++) {
        const t = (i / pts) * Math.PI * 2, r = a + b * Math.cos(k * t);
        d += (i ? 'L' : 'M') + f(r * Math.cos(t + rot)) + ' ' + f(r * Math.sin(t + rot));
      }
    }
    return d;
  };
  let tk = '';
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2, r2 = i % 6 ? 29.2 : 30.4;
    tk += `M${f(27.4 * Math.cos(a))} ${f(27.4 * Math.sin(a))}L${f(r2 * Math.cos(a))} ${f(r2 * Math.sin(a))}`;
  }
  const r1 = rose(17, 5.6, 12, 5, Math.PI / 30), r2 = rose(12, 1.8, 18, 2, Math.PI / 18);
  root.querySelectorAll('.ver-seal').forEach((s) => {
    s.querySelector('.ver-tk').setAttribute('d', tk);
    s.querySelector('.ver-r1').setAttribute('d', r1);
    s.querySelector('.ver-r2').setAttribute('d', r2);
  });

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seen = false;
  /* the landing is hidden while an app page is open: offsetParent is null then */
  const sync = () => root.classList.toggle('ver-on', seen && root.offsetParent !== null && !reduce);
  document.addEventListener('tacit:show', sync);
  new IntersectionObserver(([en]) => { seen = en.isIntersecting; sync(); }).observe(root);

  root.querySelectorAll('[data-role="copy"]').forEach((btn) => {
    const hex = btn.closest('.ver-addr').querySelector('.ver-hex').textContent.trim();
    btn.addEventListener('click', () => {
      navigator.clipboard?.writeText(hex).then(() => {
        btn.textContent = 'Copied'; btn.dataset.done = '';
        setTimeout(() => { btn.textContent = 'Copy'; delete btn.dataset.done; }, 1600);
      }, () => {});
    });
  });
})();
