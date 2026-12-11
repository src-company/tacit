/* Footer.
   The closing panel: the Tacit mark set in characters as a dial (the ring, a crown of fine ticks, the orange t);
   a soft light turns around it once every 18 seconds, like a key turning. Its own zone, never behind the words.
   Runs only while shown and on screen; one still frame under prefers-reduced-motion.
   Under the links, the wordmark huge in faint characters, cropped by the page's edge, still. */
(() => {
  const root = document.querySelector('#footer > .v');
  if (!root) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const prop = (el, n, fb) => getComputedStyle(el).getPropertyValue(n).trim() || fb;
  const FONT = (s) => `500 ${s}px "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
  const RAMP = '-~=+*x%#@';

  /* distance from p to a segment, in logo units (the logo is 32 units wide) */
  function seg(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay;
    const h = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
    const ex = px - ax - dx * h, ey = py - ay - dy * h;
    return Math.sqrt(ex * ex + ey * ey);
  }
  /* the t as a polyline: the stem, its curl (a quadratic sampled), and the bar */
  const STEM = [[17.5, 7], [13, 22.5]];
  for (let i = 1; i <= 8; i++) { const u = i / 8, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u; STEM.push([a * 13 + b * 13 + c * 18, a * 22.5 + b * 25 + c * 24]); }
  function tee(x, y) {
    let d = seg(x, y, 10, 11, 21, 11) - 1.2;
    for (let i = 0; i < STEM.length - 1; i++) d = Math.min(d, seg(x, y, STEM[i][0], STEM[i][1], STEM[i + 1][0], STEM[i + 1][1]) - 1.4);
    return d;
  }
  const cover = (d, aa) => Math.max(0, Math.min(1, 0.5 - d / aa));

  function dial(host) {
    const cv = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    host.appendChild(cv);
    const ctx = cv.getContext('2d');
    let W = 0, H = 0, dpr = 1, m = null, cells = [], raf = 0, on = false, t = 0, last = 0, acc = 0, col = null;

    function colors() { col = { base: prop(host, '--ink-3', '#86878D'), ink: prop(host, '--ink', '#E4E4E1'), sig: prop(host, '--signal', '#F7931A') }; }
    function build() {
      const r = host.getBoundingClientRect();
      if (!r.width || !r.height) return false;
      dpr = Math.min(2, devicePixelRatio || 1);
      W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      const size = W < 420 ? 10 : 11;
      const c = document.createElement('canvas').getContext('2d');
      c.font = FONT(size);
      m = { w: c.measureText('M').width || size * 0.6, h: Math.round(size * 1.32), size };
      const cols = Math.floor(W / m.w), rows = Math.floor(H / m.h);
      const ox = (W - cols * m.w) / 2, oy = (H - rows * m.h) / 2;
      const D = Math.min(W, H) * 0.96;            /* the dial's outer diameter in px */
      const s = D / 36;                            /* px per logo unit: ring r 13, marks out to r 17.4 */
      const cx = W / 2, cy = H / 2, aa = Math.max(m.w, m.h) / s * 0.9;
      cells = [];
      for (let r2 = 0; r2 < rows; r2++) for (let q = 0; q < cols; q++) {
        const px = ox + (q + 0.5) * m.w, py = oy + (r2 + 0.5) * m.h;
        const x = (px - cx) / s + 16, y = (py - cy) / s + 16;
        const dx = x - 16, dy = y - 16, rr = Math.sqrt(dx * dx + dy * dy), ang = Math.atan2(dy, dx);
        const kt = cover(tee(x, y), aa);
        if (kt > 0.25) { cells.push({ x: ox + q * m.w, y: oy + r2 * m.h, k: 2, v: kt, a: ang }); continue; }
        const kr = cover(Math.abs(rr - 13) - 0.95, aa);
        if (kr > 0.18) { cells.push({ x: ox + q * m.w, y: oy + r2 * m.h, k: 1, v: kr, a: ang }); continue; }
      }
      /* twelve marks outside the ring, like the hours of a dial, one cell each */
      for (let i = 0; i < 12; i++) {
        const ang = -Math.PI / 2 + i * Math.PI / 6, o = ((ang % Math.PI) + Math.PI) % Math.PI;
        const ch = o < Math.PI / 8 || o > Math.PI * 7 / 8 ? '-' : o < Math.PI * 3 / 8 ? '\\' : o < Math.PI * 5 / 8 ? '|' : '/';
        const q = Math.floor((cx + Math.cos(ang) * 16.5 * s - ox) / m.w), r2 = Math.floor((cy + Math.sin(ang) * 16.5 * s - oy) / m.h);
        if (q < 0 || r2 < 0 || q >= cols || r2 >= rows) continue;
        cells.push({ x: ox + q * m.w, y: oy + r2 * m.h, k: 0, v: i % 3 === 0 ? 0.85 : 0.6, a: ang, ch });
      }
      return true;
    }
    function frame() {
      if (!W) return;
      if (!col) colors();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.font = FONT(m.size);
      ctx.textBaseline = 'top';
      const lit = reduce ? -2.3 : -Math.PI / 2 + t * (Math.PI * 2 / 18);
      const B = [[], [], [], [], [], []];                /* buckets: base low/mid/high, ink, t soft, t full */
      for (const c of cells) {
        let d = Math.abs(c.a - lit) % (Math.PI * 2); if (d > Math.PI) d = Math.PI * 2 - d;
        const light = Math.exp(-(d * d) / 0.5);
        if (c.k === 2) { B[c.v > 0.7 ? 5 : 4].push(c.x, c.y, c.v > 0.7 ? 'x' : '+'); continue; }
        const v = c.v * (c.k === 1 ? 0.42 + 0.58 * light : 0.3 + 0.7 * light);
        const ch = c.ch || RAMP[Math.min(RAMP.length - 1, Math.max(0, Math.round(v * (RAMP.length - 1))))];
        B[light > 0.72 && c.k === 1 ? 3 : v < 0.38 ? 0 : v < 0.6 ? 1 : 2].push(c.x, c.y, ch);
      }
      const spec = [[col.base, 0.32], [col.base, 0.55], [col.base, 0.85], [col.ink, 0.8], [col.sig, 0.45], [col.sig, 0.9]];
      B.forEach((arr, i) => {
        if (!arr.length) return;
        ctx.fillStyle = spec[i][0]; ctx.globalAlpha = spec[i][1];
        for (let j = 0; j < arr.length; j += 3) ctx.fillText(arr[j + 2], arr[j], arr[j + 1]);
      });
      ctx.globalAlpha = 1;
    }
    function tick(now) {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now; acc += dt;
      if (acc < 1 / 20) return;
      t += acc; acc = 0; frame();
    }
    const visible = () => on && host.offsetParent !== null && !document.hidden;
    function start() {
      if (raf || !visible()) return;
      if (!W && !build()) return;
      frame();
      if (!reduce) { last = performance.now(); raf = requestAnimationFrame(tick); }
    }
    function stop() { cancelAnimationFrame(raf); raf = 0; }
    new ResizeObserver(() => { if (host.offsetParent !== null && build()) frame(); }).observe(host);
    new IntersectionObserver((es) => { on = es[0].isIntersecting; on ? start() : stop(); }, { rootMargin: '60px' }).observe(host);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    document.addEventListener('tacit:show', () => { stop(); requestAnimationFrame(() => { if (host.offsetParent !== null) { colors(); if (build()) frame(); start(); } }); });
    document.addEventListener('tacit:theme', () => { colors(); frame(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (host.offsetParent !== null && build()) frame(); });
  }
  dial(root.querySelector('.foot-dial'));

  /* the wordmark, still: drawn once per size and turned into faint characters */
  const D = window.TacitPanel;
  if (D) D.art(root.querySelector('.foot-word'), (x, W, H) => {
    const set = (f) => { x.font = `700 ${f}px "Schibsted Grotesk", sans-serif`; return x.measureText('tacit').width; };
    if ('letterSpacing' in x) x.letterSpacing = '-0.04em';
    x.textBaseline = 'alphabetic';
    const fs = 100 * (W * 0.92) / set(100), w2 = set(fs);
    x.fillStyle = 'rgba(240,240,237,.32)';
    x.fillText('tacit', (W - w2) / 2, H * 0.1 + fs * 0.74);
  }, { size: 11, k: 2, still: true });
})();
