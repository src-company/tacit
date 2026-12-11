/* ---- kit-panel ---- */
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

/* ---- kit-frame ---- */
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

/* ---- hero ---- */
/* Hero: Tacit's mark rising under the panel's edge, in characters, like a sun on the horizon. Quiet on
   purpose: faint rings drift slowly outward, the disc holds a still tint, and the t is the only orange. The mark rises
   once when first shown, then only the rings move. */
(() => {
  const D = window.TacitPanel;
  const root = document.querySelector('#hero > .v');
  if (!D || !root) return;

  const host = root.querySelector('.hero-art');
  const TAU = Math.PI * 2, PI = Math.PI;
  const ease = (u) => 1 - Math.pow(1 - Math.min(1, Math.max(0, u)), 3);
  let rise0 = null;

  D.art(host, (x, W, H, t) => {
    if (rise0 === null) rise0 = t;
    const rise = D.reduce ? 1 : ease((t - rise0) / 3.2);
    const R = Math.max(90, Math.min(W * 0.26, (H * 0.88) / 0.78));
    const cx = W / 2, cy = H + R * 0.22 + (1 - rise) * R * 0.9;
    const far = Math.hypot(Math.max(cx, W - cx), cy) + 40;
    const gap = Math.max(30, R * 0.13), ph = (t * 4) % gap;
    x.lineCap = 'butt';

    /* the horizon: sparse rings drifting outward, fading with distance */
    x.lineWidth = Math.max(4, gap * 0.22);
    for (let k = 0; ; k++) {
      const r = R + gap * 1.4 + k * gap + ph;
      if (r > far) break;
      const f = 1 - (r - R) / (far - R);
      x.strokeStyle = `rgba(235,235,232,${0.05 + 0.4 * f * f})`;
      x.beginPath(); x.arc(cx, cy, r, PI, TAU); x.stroke();
    }

    /* the disc: a still, faint tint */
    x.save(); x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.clip();
    x.fillStyle = 'rgba(235,235,232,.08)'; x.fillRect(0, 0, W, H);
    x.restore();

    /* the ring */
    x.strokeStyle = 'rgba(244,244,241,.7)'; x.lineWidth = Math.max(14, R * 0.075);
    x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.stroke();

    /* the t, in orange, on the logo's own 32 grid (ring r = 13 at 16,16) */
    const s = R / 13, ox = cx - 16 * s, oy = cy - 16 * s;
    x.strokeStyle = '#F7931A'; x.lineCap = 'round'; x.lineJoin = 'round';
    x.lineWidth = 2.8 * s;
    x.beginPath(); x.moveTo(ox + 17.5 * s, oy + 7 * s); x.lineTo(ox + 13 * s, oy + 22.5 * s);
    x.quadraticCurveTo(ox + 13 * s, oy + 25 * s, ox + 18 * s, oy + 24 * s); x.stroke();
    x.lineWidth = 2.4 * s;
    x.beginPath(); x.moveTo(ox + 10 * s, oy + 11 * s); x.lineTo(ox + 21 * s, oy + 11 * s); x.stroke();
  }, { size: 12, k: 2 });
})();

/* ---- actions ---- */
/* What you can do: fills each tile with the app's own glyph. */
(() => {
  const root = document.querySelector('#actions > .v');
  if (!root || !window.Tacit?.svg) return;
  root.querySelectorAll('.act-g[data-g]').forEach((el) => { el.innerHTML = Tacit.svg(el.dataset.g); });
})();

/* ---- assets ---- */
/* Assets: each coin's own mark struck in coloured characters, as the app strikes a mark across a field,
   with a slow, faint band of light passing over it now and then. */
(() => {
  const root = document.querySelector('#assets > .v');
  if (!root || !window.TacitFrame) return;
  const R = TacitFrame.RAMP;
  const ICON = { tac: 'tac.svg', teth: 'teth.svg', cbtc: 'cbtc.svg', cusd: 'cusd.svg' };
  root.querySelectorAll('.ast-tile').forEach((tile, k) => {
    let im = null;
    TacitFrame.img('assets/tokens/' + ICON[tile.dataset.asset]).then((i) => { im = i; a.draw(); });
    const a = TacitFrame.art(tile.querySelector('.ast-art'), {
      fps: 8, size: 10,
      draw(S, t) {
        const { cols: C, rows: Rw, ctx, m, sx } = S;
        ctx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); ctx.clearRect(0, 0, S.W, S.H);
        if (!im) return;
        sx.setTransform(1, 0, 0, 1, 0, 0); sx.clearRect(0, 0, C, Rw);
        const dW = Math.min(S.W, S.H) * 0.66, sxk = C / S.W, syk = Rw / S.H;
        sx.setTransform(sxk, 0, 0, syk, S.W / 2 * sxk, S.H / 2 * syk);
        sx.rotate(0.03 * Math.sin(t * 0.14 + k));
        sx.drawImage(im, -dW / 2, -dW / 2, dW, dW);
        const d = sx.getImageData(0, 0, C, Rw).data;
        const band = ((t * 0.045 + k * 0.27) % 1.5) - 0.25;
        const groups = new Map();
        for (let r = 0; r < Rw; r++) for (let c = 0; c < C; c++) {
          const i = (r * C + c) * 4, al = d[i + 3] / 255;
          if (al < 0.1) continue;
          const pk = Math.max(d[i], d[i + 1], d[i + 2]), lo = Math.min(d[i], d[i + 1], d[i + 2]);
          let light = Math.max(0.18, pk / 255) * al;
          const pos = (c / C + r / Rw) / 2, hit = Math.max(0, 1 - Math.abs(pos - band) / 0.08);
          light = Math.min(1, light + hit * 0.2);
          const ch = R[Math.min(R.length - 1, Math.floor(light * R.length))];
          const grey = pk - lo < Math.max(14, pk * 0.14);
          const hue = grey ? S.col.ink : `rgb(${[d[i], d[i + 1], d[i + 2]].map((v) => Math.round((v / (pk || 1)) * 255)).join(',')})`;
          const lv = Math.min(5, Math.floor(light * 6));
          const key = hue + '|' + lv;
          if (!groups.has(key)) groups.set(key, [hue, 0.22 + lv * 0.1, []]);
          groups.get(key)[2].push(c, r, ch);
        }
        TacitFrame.paint(ctx, m, [...groups.values()]);
      },
    });
  });
})();

/* ---- how ---- */
/* How it works: one slow loop (18 s) that shows the bridge working, one orange mark at a time. The 24 confirmations
   fill on Bitcoin; the mark runs to Proof, whose bytes settle and whose "Signers: None" row lights for a moment; the
   mark runs on to Ethereum, where the sealed note appears (its glyphs scroll, then rest) and the check ticks in; then it
   crosses to Back and runs home along that card's Ethereum to Bitcoin line; a rest, then again. Text never moves. Runs
   only while the section is on screen and the tab is visible; reduced motion gets the finished still frame. */
(() => {
  const root = document.querySelector('#how > .v');
  if (!root) return;
  const links = [...root.querySelectorAll('.how-link')];
  const back = root.querySelector('.how-line');
  const tracks = [...links, back];
  const marks = tracks.map((l) => l.querySelector('.how-mark'));
  const ticks = [...root.querySelectorAll('.how-conf i')];
  const count = root.querySelector('.how-count');
  const bytes = root.querySelector('.how-bytes');
  const sig = root.querySelector('.how-sig');
  const eth = root.querySelector('.how-eth');
  const ethSeal = eth.querySelector('.how-seal');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // the timeline, in ms
  const CYCLE = 18000;
  const FILL = [400, 4400];
  const LEGS = [[4700, 6500], [9100, 10900], [12700, 14300], [14400, 16200]];
  const RES = [6500, 8300];
  const SIG = [7900, 9300];
  const ETH = [10900, 13300];
  const CHECK = 11600;
  const RESET = 17000;

  let seen = false, raf = 0, t0 = 0, held = 0, running = false;
  const last = {};
  const set = (key, v, fn) => { if (last[key] !== v) { last[key] = v; fn(v); } };

  const ease = (x) => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  const out = (x) => 1 - (1 - x) * (1 - x);
  const prog = (t, [a, b]) => Math.max(0, Math.min(1, (t - a) / (b - a)));

  function fill(n) {
    set('fill', n, () => {
      ticks.forEach((t, i) => t.classList.toggle('on', i < n));
      count.textContent = n;
    });
  }

  function place(i, p) {
    const l = tracks[i], m = marks[i];
    if (p <= 0 || p >= 1) { m.style.opacity = 0; return; }
    const across = l.offsetWidth >= l.offsetHeight;
    const len = (across ? l.offsetWidth : l.offsetHeight) - (across ? m.offsetWidth : m.offsetHeight);
    m.style.transform = across ? `translateX(${ease(p) * len}px)` : `translateY(${ease(p) * len}px)`;
    m.style.opacity = Math.min(1, p * 8, (1 - p) * 8);
  }

  // glyph blocks step by whole characters; 12 steps is one period of the seal pattern, so the end looks like the start
  const shift = (el, k) => el.style.setProperty('--how-x', `${-(k % 12)}ch`);

  function frame(now) {
    const t = (now - t0) % CYCLE;
    const after = t >= RESET;

    fill(after ? 0 : Math.min(24, Math.floor(prog(t, FILL) * 24.999)));
    tracks.forEach((_, i) => place(i, (t - LEGS[i][0]) / (LEGS[i][1] - LEGS[i][0])));

    // Proof: faint bytes, then they settle (steps slowing down) and stand still
    const r = prog(t, RES);
    set('bo', after || r === 0 ? .35 : 1, (v) => bytes.style.setProperty('--how-o', v));
    set('bx', Math.round(out(r) * 12), (k) => shift(bytes, k));
    set('sig', t >= SIG[0] && t < SIG[1], (on) => sig.classList.toggle('lit', on));

    // Ethereum: the sealed note appears, its glyphs scroll and come to rest; the check draws in
    const e = prog(t, ETH);
    set('eo', after || e === 0 ? .22 : 1, (v) => eth.style.setProperty('--how-o', v));
    set('ex', Math.round(out(e) * 24), (k) => shift(ethSeal, k));
    set('ck', t >= CHECK && !after ? 0 : 1, (v) => eth.style.setProperty('--how-ck', v));

    raf = requestAnimationFrame(frame);
  }

  function still() {
    fill(24);
    set('bo', 1, (v) => bytes.style.setProperty('--how-o', v));
    set('bx', 0, (k) => shift(bytes, k));
    set('sig', false, (on) => sig.classList.toggle('lit', on));
    set('eo', 1, (v) => eth.style.setProperty('--how-o', v));
    set('ex', 0, (k) => shift(ethSeal, k));
    set('ck', 0, (v) => eth.style.setProperty('--how-ck', v));
    marks.forEach((m) => { m.style.opacity = 0; });
    if (reduce) place(0, .5);
  }

  function start() {
    if (running) return;
    running = true;
    t0 = performance.now() - held;
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    if (!running) return;
    running = false;
    cancelAnimationFrame(raf); raf = 0;
    held = (performance.now() - t0) % CYCLE;
  }

  function sync() {
    if (reduce) { stop(); still(); return; }
    if (seen && root.offsetParent !== null && !document.hidden) start(); else stop();
  }

  still();
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); }).observe(root);
  document.addEventListener('tacit:show', sync);
  document.addEventListener('visibilitychange', sync);
})();

/* ---- verify ---- */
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

/* ---- footer ---- */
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
