/* Frame kit helpers (window.TacitFrame), used by the Assets section.
   TacitFrame.art(host, opts) keeps one drawing alive only while its section is shown, on screen and the tab is visible;
   the drawing reads a small source canvas of one pixel per character cell and paints glyph layers with paint().
   Pixel ratio capped at 2; with prefers-reduced-motion each drawing is one still frame. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FONT = (s) => `500 ${s}px "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
  const measure = (s) => (window.TacitAscii ? TacitAscii.measure(s) : { w: s * 0.6, h: Math.round(s * 1.32), size: s });
  const prop = (el, n, fb) => getComputedStyle(el).getPropertyValue(n).trim() || fb;
  const colors = (el) => ({ ink: prop(el, '--ink', '#E4E4E1') });

  /* paint glyph layers: [[color, alpha, [c, r, ch, c, r, ch ...]], ...] */
  function paint(ctx, m, layers) {
    ctx.font = FONT(m.size);
    ctx.textBaseline = 'top';
    for (const [color, alpha, arr] of layers) {
      if (!arr.length) continue;
      ctx.fillStyle = color; ctx.globalAlpha = alpha;
      for (let i = 0; i < arr.length; i += 3) ctx.fillText(arr[i + 2], arr[i] * m.w, arr[i + 1] * m.h);
    }
    ctx.globalAlpha = 1;
  }

  /* opts: size (px), fps, draw(S, t) */
  function art(host, o) {
    const cv = host.querySelector('canvas');
    const ctx = cv.getContext('2d');
    const src = document.createElement('canvas');
    const sx = src.getContext('2d', { willReadFrequently: true });
    const S = { host, cv, ctx, src, sx, W: 0, H: 0, dpr: 1, m: null, cols: 0, rows: 0, col: colors(host) };
    let raf = 0, t = Math.random() * 20, last = 0, acc = 0, onScreen = false;
    const fps = o.fps || 24;

    function resize() {
      const r = cv.getBoundingClientRect();
      if (!r.width || !r.height) return false;
      S.dpr = Math.min(2, devicePixelRatio || 1);
      S.W = r.width; S.H = r.height;
      cv.width = Math.round(S.W * S.dpr); cv.height = Math.round(S.H * S.dpr);
      S.m = measure(o.size || 12);
      S.cols = Math.ceil(S.W / S.m.w); S.rows = Math.ceil(S.H / S.m.h);
      src.width = S.cols; src.height = S.rows;
      S.col = colors(host);
      return true;
    }
    function draw() {
      if (!S.W && !resize()) return;
      o.draw(S, t);
    }
    const live = () => onScreen && !document.hidden && host.offsetParent !== null;
    function frame(now) {
      raf = 0;
      if (!live()) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - last) / 1000 || 0);
      last = now; acc += dt;
      if (acc < 1 / fps) return;
      t += acc; acc = 0;
      draw();
    }
    function start() {
      if (raf || !live()) return;
      if (!resize()) return;
      draw();
      if (!reduce) { last = performance.now(); raf = requestAnimationFrame(frame); }
    }
    function stop() { cancelAnimationFrame(raf); raf = 0; }
    new ResizeObserver(() => { if (host.offsetParent !== null && resize()) draw(); }).observe(host);
    new IntersectionObserver((es) => { onScreen = es[0].isIntersecting; onScreen ? start() : stop(); }, { rootMargin: '80px' }).observe(host);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    document.addEventListener('tacit:show', () => { stop(); requestAnimationFrame(() => { if (host.offsetParent !== null) { S.W = 0; start(); } }); });
    document.addEventListener('tacit:theme', () => { S.col = colors(host); if (S.W) draw(); });
    return { draw, start, stop };
  }

  /* glyph ramp for a token mark struck in characters, light to dense */
  const RAMP = "'-+/\\|!*=%#&$@";
  function img(src) { return new Promise((done) => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = src; }); }

  window.TacitFrame = { art, paint, RAMP, img };
})();
