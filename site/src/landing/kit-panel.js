/* Panel kit helpers (window.TacitPanel). Art zones are drawn on a small offscreen canvas and redrawn as characters
   with TacitAscii.post(), like the app's menu art. A zone runs only while its section is shown and on screen, at 24 frames
   a second, and draws one still frame under prefers-reduced-motion. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const prop = (el, n, fb) => (getComputedStyle(el).getPropertyValue(n).trim() || fb);

  function art(host, draw, o = {}) {
    const A = window.TacitAscii;
    if (!A || !host) return null;
    const size = o.size || 12, k = o.k || 2;
    const view = document.createElement('canvas');
    view.className = 'pn-cv'; view.setAttribute('aria-hidden', 'true');
    host.prepend(view);
    const src = document.createElement('canvas'), sx = src.getContext('2d');
    let W = 0, H = 0, dpr = 1, raf = 0, on = false, t = 0, last = 0, acc = 0, col = null;
    function colors() { col = { base: prop(host, '--tint', '#7C7D85'), ink: prop(host, '--ink', '#E4E4E1'), sig: prop(host, '--signal', '#F7931A') }; }
    function resize() {
      const r = host.getBoundingClientRect();
      if (!r.width || !r.height) return false;
      dpr = Math.min(2, devicePixelRatio || 1);
      W = r.width; H = r.height;
      view.width = Math.round(W * dpr); view.height = Math.round(H * dpr);
      src.width = Math.max(1, Math.round(W / k)); src.height = Math.max(1, Math.round(H / k));
      return true;
    }
    function frame() {
      if (!W) return;
      if (!col) colors();
      sx.setTransform(1, 0, 0, 1, 0, 0); sx.clearRect(0, 0, src.width, src.height);
      sx.setTransform(1 / k, 0, 0, 1 / k, 0, 0);
      draw(sx, W, H, t);
      A.post(src, view, { W, H, dpr, size, base: col.base, ink: col.ink, sig: col.sig });
    }
    function tick(now) {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now; acc += dt;
      if (acc < 1 / 24) return;
      t += acc; acc = 0; frame();
    }
    const visible = () => on && host.offsetParent !== null && !document.hidden;
    function start() {
      if (raf || !visible()) return;
      if (!W && !resize()) return;
      frame();
      if (!reduce && !o.still) { last = performance.now(); raf = requestAnimationFrame(tick); }
    }
    function stop() { cancelAnimationFrame(raf); raf = 0; }
    new ResizeObserver(() => { if (host.offsetParent !== null && resize()) frame(); }).observe(host);
    new IntersectionObserver((es) => { on = es[0].isIntersecting; on ? start() : stop(); }, { rootMargin: '80px' }).observe(host);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    document.addEventListener('tacit:show', () => { stop(); requestAnimationFrame(() => { if (host.offsetParent !== null) { colors(); if (resize()) frame(); start(); } }); });
    document.addEventListener('tacit:theme', () => { colors(); frame(); });
    return { start, stop, redraw: frame };
  }

  window.TacitPanel = { art, reduce };
})();
