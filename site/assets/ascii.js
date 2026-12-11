/* Tacit ASCII layer.
   - [data-ascii="flow|mark|hatch"] gets a canvas of monospace characters behind its content.
     Options: data-ascii-size (px, default 13), data-ascii-fade (y | x | xy | none), data-ascii-scale (mark size).
   - TacitAscii.post(src, view, opts) redraws any canvas as characters (used by the landing kits and the app's menu art).
   - TacitAscii.field(canvas, ground) is the glyph field behind the app.
   - A small lattice tile is exposed as --ascii-tile for the page margins (see tokens.css).
   Never put reading text on a flow: art and text live in separate zones. */
(() => {
  const RAMP = ' -~=+*x%#@';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FONT = (s) => `500 ${s}px "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
  const metrics = new Map();
  function measure(size) {
    if (metrics.has(size)) return metrics.get(size);
    const c = document.createElement('canvas').getContext('2d');
    c.font = FONT(size);
    const m = { w: c.measureText('M').width || size * 0.6, h: Math.round(size * 1.32), size };
    metrics.set(size, m);
    return m;
  }
  const prop = (el, name, fb) => (getComputedStyle(el).getPropertyValue(name).trim() || fb);
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  /* the Tacit logo (ring and t, 32 units), rasterised once per size; returns per-cell coverage of ring and t */
  function logoCells(W, H, m, k) {
    const R = 2, cw = Math.ceil(W / R), ch = Math.ceil(H / R);
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const x = c.getContext('2d', { willReadFrequently: true });
    const s = Math.min(W / 32, H / 32) * k / R;
    const ox = (cw - 32 * s) / 2, oy = ch * 0.5 - 16 * s;
    x.setTransform(s, 0, 0, s, ox, oy);
    x.lineCap = 'round'; x.lineJoin = 'round';
    x.strokeStyle = '#f00'; x.lineWidth = 2.5; x.beginPath(); x.arc(16, 16, 13, 0, Math.PI * 2); x.stroke();
    x.strokeStyle = '#0f0'; x.lineWidth = 2.8; x.beginPath(); x.moveTo(17.5, 7); x.lineTo(13, 22.5); x.quadraticCurveTo(13, 25, 18, 24); x.stroke();
    x.lineWidth = 2.4; x.beginPath(); x.moveTo(10, 11); x.lineTo(21, 11); x.stroke();
    const d = x.getImageData(0, 0, cw, ch).data;
    const cols = Math.ceil(W / m.w), rows = Math.ceil(H / m.h);
    const ring = new Float32Array(cols * rows), tee = new Float32Array(cols * rows);
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      const x0 = Math.floor(q * m.w / R), x1 = Math.min(cw, Math.ceil((q + 1) * m.w / R));
      const y0 = Math.floor(r * m.h / R), y1 = Math.min(ch, Math.ceil((r + 1) * m.h / R));
      let a = 0, b = 0, n = 0;
      for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) { const i = (yy * cw + xx) * 4; a += d[i]; b += d[i + 1]; n++; }
      if (n) { ring[r * cols + q] = a / n / 255; tee[r * cols + q] = b / n / 255; }
    }
    return { ring, tee, cols };
  }

  function flowValue(c, r, t) {
    const x = c * 0.62, y = r * 1.32;
    return 0.5
      + 0.27 * Math.sin(x * 0.115 + t * 0.5 + 1.6 * Math.sin(y * 0.085 + t * 0.29))
      + 0.23 * Math.sin(y * 0.105 - t * 0.41 + 1.3 * Math.cos(x * 0.07 - t * 0.23));
  }

  function Host(el) {
    const mode = el.dataset.ascii;
    const size = +el.dataset.asciiSize || 13;
    const fadeMode = el.dataset.asciiFade || (mode === 'flow' ? 'y' : 'none');
    const cv = document.createElement('canvas');
    cv.className = 'ascii-cv';
    cv.setAttribute('aria-hidden', 'true');
    el.prepend(cv);
    el.classList.add('ascii-host');
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    const ctx = cv.getContext('2d');
    let W = 0, H = 0, dpr = 1, cols = 0, rows = 0, m = measure(size);
    let raf = 0, onScreen = false, t = Math.random() * 60, last = 0, acc = 0, col = {};
    let notes = [], logo = null;
    const animated = !reduce && (mode === 'flow' || mode === 'mark');

    function colors() {
      col = {
        base: prop(el, '--tint', '#6B7898'),
        ink: prop(el, '--ink', '#ECEEF3'),
        sig: prop(el, '--signal', '#F7931A'),
      };
    }
    function resize() {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return false;
      dpr = Math.min(2, devicePixelRatio || 1);
      W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      m = measure(size);
      cols = Math.ceil(W / m.w); rows = Math.ceil(H / m.h);
      const n = mode === 'flow' ? Math.max(2, Math.round(rows / 7)) : 0;
      notes = Array.from({ length: n }, (_, i) => ({ r: Math.floor((i + 0.5) * rows / n + (Math.random() - 0.5) * 2), c0: Math.random() * cols, v: (Math.random() < 0.5 ? -1 : 1) * (4 + Math.random() * 5) }));
      return true;
    }
    function fade(c, r) {
      let f = 1;
      if (fadeMode.includes('y')) f *= smooth(0, 0.24, r / rows) * smooth(0, 0.24, 1 - r / rows);
      if (fadeMode.includes('x')) f *= smooth(0, 0.16, c / cols) * smooth(0, 0.16, 1 - c / cols);
      return f;
    }

    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.font = FONT(size);
      ctx.textBaseline = 'top';
      const L = { low: [], mid: [], high: [], ink: [], sig: [], sigSoft: [] };
      const put = (layer, c, r, ch) => layer.push(c, r, ch);

      if (mode === 'flow') {
        const hot = new Map();
        for (const n of notes) {
          const pos = ((n.c0 + n.v * t) % cols + cols) % cols;
          const head = Math.round(pos);
          hot.set(n.r * 10000 + head, 2);
          for (let k = 1; k <= 4; k++) {
            const cc = ((head - Math.sign(n.v) * k) % cols + cols) % cols;
            if (!hot.has(n.r * 10000 + cc)) hot.set(n.r * 10000 + cc, 1);
          }
        }
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const f = fade(c, r);
            if (f <= 0.02) continue;
            const h = hot.get(r * 10000 + c);
            if (h === 2) { put(L.sig, c, r, '@'); continue; }
            if (h === 1) { put(L.sigSoft, c, r, '#'); continue; }
            const v = Math.pow(Math.max(0, flowValue(c, r, t)), 1.45) * f;
            const i = Math.min(RAMP.length - 1, Math.floor(v * RAMP.length));
            if (i <= 0) continue;
            put(v < 0.38 ? L.low : v < 0.62 ? L.mid : L.high, c, r, RAMP[i]);
          }
        }
      } else if (mode === 'mark') {
        if (!logo || logo.W !== W || logo.H !== H) {
          logo = logoCells(W, H, m, +el.dataset.asciiScale || 0.86);
          logo.W = W; logo.H = H;
        }
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const i = r * logo.cols + c, a = logo.ring[i] || 0, b = logo.tee[i] || 0;
            if (a < 0.12 && b < 0.12) continue;
            const w = Math.sin(c * 0.5 + r * 0.8 - t * 1.6) + 0.5 * Math.sin(r * 1.1 - c * 0.3 + t * 0.9);
            const v = Math.max(a, b);
            const ch = v > 0.55 ? (w > 0.6 ? '@' : w > -0.3 ? '#' : '%') : v > 0.3 ? (w > 0 ? '%' : 'x') : (w > 0 ? '+' : '=');
            put(b >= a ? L.sig : L.ink, c, r, ch);
          }
        }
      } else if (mode === 'hatch') {
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const f = fade(c, r);
            if (f <= 0.05) continue;
            const a = (c + 2 * r) % 6 === 0, b = ((c - 2 * r) % 6 + 6) % 6 === 0;
            if (a || b) put(f > 0.6 ? L.mid : L.low, c, r, a && b ? 'X' : a ? '/' : '\\');
          }
        }
      }

      const paint = (arr, color, alpha) => {
        if (!arr.length) return;
        ctx.fillStyle = color; ctx.globalAlpha = alpha;
        for (let i = 0; i < arr.length; i += 3) ctx.fillText(arr[i + 2], arr[i] * m.w, arr[i + 1] * m.h);
      };
      paint(L.low, col.base, 0.3);
      paint(L.mid, col.base, 0.55);
      paint(L.high, col.base, 0.85);
      paint(L.ink, col.ink, 0.9);
      paint(L.sigSoft, col.sig, 0.55);
      paint(L.sig, col.sig, 1);
      ctx.globalAlpha = 1;
    }

    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - last) / 1000 || 0);
      last = now; acc += dt;
      if (acc < 1 / 24) return;
      t += acc; acc = 0;
      draw();
    }
    function start() {
      if (raf || !onScreen || el.offsetParent === null) return;
      if (!W && !resize()) return;
      draw();
      if (animated) { last = performance.now(); raf = requestAnimationFrame(frame); }
    }
    function stop() { cancelAnimationFrame(raf); raf = 0; }
    function refresh() { colors(); if (resize()) draw(); }

    colors();
    new ResizeObserver(() => { if (resize()) draw(); }).observe(el);
    new IntersectionObserver((es) => { onScreen = es[0].isIntersecting; onScreen ? start() : stop(); }, { rootMargin: '60px' }).observe(el);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    document.addEventListener('tacit:show', () => { stop(); requestAnimationFrame(() => { if (el.offsetParent !== null) { refresh(); start(); } }); });
    document.addEventListener('tacit:theme', () => { colors(); if (W) draw(); });
    return { refresh, start, stop };
  }

  /* any canvas, redrawn as characters */
  const small = document.createElement('canvas');
  const sctx = small.getContext('2d', { willReadFrequently: true });
  function post(src, view, o) {
    const m = measure(o.size || 12);
    const cols = Math.ceil(o.W / m.w), rows = Math.ceil(o.H / m.h);
    if (small.width !== cols || small.height !== rows) { small.width = cols; small.height = rows; }
    sctx.clearRect(0, 0, cols, rows);
    sctx.imageSmoothingEnabled = true; sctx.imageSmoothingQuality = 'high';
    sctx.drawImage(src, 0, 0, src.width, src.height, 0, 0, cols, rows);
    const d = sctx.getImageData(0, 0, cols, rows).data;
    const v = view.getContext('2d');
    v.setTransform(o.dpr, 0, 0, o.dpr, 0, 0);
    v.clearRect(0, 0, o.W, o.H);
    v.font = FONT(m.size);
    v.textBaseline = 'top';
    const L = [[], [], [], [], []];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = (r * cols + c) * 4;
        const a = d[i + 3] / 255;
        if (a < 0.05) continue;
        const R = d[i], G = d[i + 1], B = d[i + 2];
        const lum = (0.2126 * R + 0.7152 * G + 0.0722 * B) / 255;
        const val = Math.min(1, a * (0.42 + 0.7 * lum));
        const k = Math.min(RAMP.length - 1, Math.max(1, Math.round(val * (RAMP.length - 1))));
        const orange = R > 150 && R - B > 80;
        const layer = orange ? (val > 0.45 ? 4 : 3) : val < 0.35 ? 0 : val < 0.6 ? 1 : 2;
        L[layer].push(c, r, orange && val > 0.45 ? '#' : RAMP[k]);
      }
    }
    const spec = [[o.base, 0.38], [o.base, 0.65], [o.ink || o.base, 0.95], [o.sig, 0.6], [o.sig, 1]];
    L.forEach((arr, li) => {
      if (!arr.length) return;
      v.fillStyle = spec[li][0]; v.globalAlpha = spec[li][1];
      for (let i = 0; i < arr.length; i += 3) v.fillText(arr[i + 2], arr[i] * m.w, arr[i + 1] * m.h);
    });
    v.globalAlpha = 1;
  }

  /* the margin lattice, a mask tile */
  function tile() {
    const size = 11, m = measure(size), dp = Math.min(2, devicePixelRatio || 1);
    const cols = 12, rows = 6;
    const c = document.createElement('canvas');
    c.width = Math.round(cols * m.w * dp); c.height = Math.round(rows * m.h * dp);
    const x = c.getContext('2d');
    x.scale(dp, dp); x.font = FONT(size); x.textBaseline = 'top'; x.fillStyle = '#000';
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const a = (k + 2 * r) % 6 === 0, b = ((k - 2 * r) % 6 + 6) % 6 === 0;
      if (a || b) x.fillText(a && b ? 'X' : a ? '/' : '\\', k * m.w, r * m.h);
    }
    const root = document.documentElement.style;
    root.setProperty('--ascii-tile', `url(${c.toDataURL()})`);
    root.setProperty('--ascii-tw', `${cols * m.w}px`);
    root.setProperty('--ascii-th', `${rows * m.h}px`);
    document.documentElement.classList.add('ascii-ready');
  }

  /* the field behind the app, as on tacit.finance: a quiet sheet of glyphs fixed to the window,
     each one on a spring, pushed aside by the pointer and sent out in a ring by a press.
     It keeps clear of whatever the page holds (ground() lists those boxes) and is off under 700 px.
     Hatch strokes only, no dots, so it never reads as a dot grid. */
  const FIELD = { w: 11, h: 18, size: 13, reach: 110, fps: 45, rest: 2 };
  const LIGHT = '-+/\\|~=*';
  const strokeOf = (dx, dy) => { const a = ((Math.atan2(dy, dx) * 180) / Math.PI + 180) % 180; return a < 22.5 || a >= 157.5 ? '-' : a < 67.5 ? '\\' : a < 112.5 ? '|' : '/'; };
  const pick = (s) => s[(Math.random() * s.length) | 0];
  function field(canvas, ground) {
    const ctx = canvas.getContext('2d');
    const ptr = { x: -9999, y: -9999, vx: 0, vy: 0, px: -9999, py: -9999, on: false }, rings = [];
    let cells = [], raf = 0, last = 0, awake = 0, rgb = '228,228,225', rects = [], on = false;
    const inkRgb = () => {
      const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(getComputedStyle(document.documentElement).getPropertyValue('--ink').trim());
      return m ? m.slice(1).map((h) => parseInt(h, 16)).join(',') : '228,228,225';
    };
    function place() {
      rects = ground();
      for (const c of cells) {
        let d = 1e9;
        for (const r of rects) {
          const dx = Math.max(r.left - c.hx, 0, c.hx - r.right), dy = Math.max(r.top - c.hy, 0, c.hy - r.bottom);
          d = Math.min(d, Math.hypot(dx, dy));
        }
        c.to = smooth(10, 110, d);
        if (reduce) c.fade = c.to;
      }
    }
    function resize() {
      const dpr = Math.min(devicePixelRatio || 1, 2), w = document.documentElement.clientWidth, h = innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr; canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
      rgb = inkRgb();
      cells = [];
      on = w >= 700;
      if (on) for (let r = 0; r < Math.ceil(h / FIELD.h); r++) for (let c = 0; c < Math.ceil(w / FIELD.w); c++)
        cells.push({ hx: c * FIELD.w + FIELD.w / 2, hy: r * FIELD.h + FIELD.h / 2, ox: 0, oy: 0, vx: 0, vy: 0, ch: pick(LIGHT), fade: 0, to: 0 });
      place();
      for (const c of cells) c.fade = c.to;
      draw();
    }
    function physics() {
      if (ptr.px > -9000) { ptr.vx = ptr.vx * 0.5 + (ptr.x - ptr.px) * 0.5; ptr.vy = ptr.vy * 0.5 + (ptr.y - ptr.py) * 0.5; }
      ptr.px = ptr.x; ptr.py = ptr.y;
      for (const g of rings) { g.r += 14; g.life -= 1; }
      for (let i = rings.length - 1; i >= 0; i--) if (rings[i].life <= 0) rings.splice(i, 1);
      const R = FIELD.reach, R2 = R * R;
      let moving = rings.length > 0;
      for (const c of cells) {
        if (c.fade !== c.to) { c.fade += (c.to - c.fade) * 0.22; if (Math.abs(c.to - c.fade) < 0.01) c.fade = c.to; else moving = true; }
        if (c.fade <= 0 && !c.ox && !c.oy) continue;
        const x = c.hx + c.ox, y = c.hy + c.oy;
        if (ptr.on) {
          const dx = x - ptr.x, dy = y - ptr.y, d2 = dx * dx + dy * dy;
          if (d2 < R2 && d2 > 0.01) { const d = Math.sqrt(d2), f = (1 - d / R) ** 2; c.vx += (dx / d) * f * 3.2 + ptr.vx * f * 0.12; c.vy += (dy / d) * f * 3.2 + ptr.vy * f * 0.12; }
        }
        for (const g of rings) {
          const dx = x - g.x, dy = y - g.y, d = Math.hypot(dx, dy) || 1, band = Math.abs(d - g.r);
          if (band < 26) { const f = (1 - band / 26) * (g.life / 40) * 4; c.vx += (dx / d) * f; c.vy += (dy / d) * f; }
        }
        c.vx = (c.vx - c.ox * 0.07) * 0.84; c.vy = (c.vy - c.oy * 0.07) * 0.84;
        c.ox += c.vx; c.oy += c.vy;
        if (Math.abs(c.vx) + Math.abs(c.vy) + Math.abs(c.ox) + Math.abs(c.oy) > 0.05) moving = true;
        else c.ox = c.oy = c.vx = c.vy = 0;
      }
      return moving;
    }
    function draw() {
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.restore();
      if (!on) return;
      ctx.font = FONT(FIELD.size).replace('500 ', '400 ');
      for (const c of cells) {
        if (c.fade < 0.02) continue;
        const off = Math.hypot(c.ox, c.oy), speed = Math.hypot(c.vx, c.vy);
        const ch = speed > 0.9 ? strokeOf(c.vx, c.vy) : off > 3 ? strokeOf(c.ox, c.oy) : c.ch;
        ctx.fillStyle = `rgba(${rgb},${Math.min(0.5, 0.06 + off * 0.006 + speed * 0.02) * c.fade})`;
        ctx.fillText(ch, c.hx + c.ox, c.hy + c.oy);
      }
    }
    function tick(now) {
      raf = requestAnimationFrame(tick);
      if (!on || !canvas.getClientRects().length) return;
      const resting = now > awake;
      if (now - last < 1000 / (resting ? FIELD.rest : FIELD.fps) - 2) return;
      last = now;
      if (physics()) awake = now + 600;
      for (let i = 0; i < cells.length * (resting ? 0.04 : 0.01); i++) { const c = cells[(Math.random() * cells.length) | 0]; if (c && Math.abs(c.ox) + Math.abs(c.oy) < 1) c.ch = pick(LIGHT); }
      draw();
    }
    const wake = () => { awake = performance.now() + 600; };
    let pend = 0;
    const again = () => { cancelAnimationFrame(pend); pend = requestAnimationFrame(() => { place(); wake(); if (reduce) draw(); }); };
    resize();
    addEventListener('resize', resize);
    addEventListener('scroll', again, { passive: true });
    new ResizeObserver(again).observe(document.body);
    document.addEventListener('tacit:view', again);
    document.addEventListener('tacit:theme', () => { rgb = inkRgb(); draw(); });
    if (!reduce) {
      addEventListener('pointermove', (e) => { if (ptr.px < -9000) { ptr.px = e.clientX; ptr.py = e.clientY; } ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = true; wake(); }, { passive: true });
      addEventListener('pointerdown', (e) => { rings.push({ x: e.clientX, y: e.clientY, r: 0, life: 40 }); wake(); }, { passive: true });
      document.addEventListener('pointerleave', () => { ptr.on = false; ptr.vx = ptr.vy = 0; });
      document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); if (!document.hidden) raf = requestAnimationFrame(tick); });
      raf = requestAnimationFrame(tick);
    }
    return { again };
  }

  function boot() {
    metrics.clear();
    tile();
    document.querySelectorAll('[data-ascii]').forEach((el) => { if (!el._ascii) el._ascii = Host(el); });
  }
  window.TacitAscii = { post, measure, boot, field };
  const go = () => (document.fonts && document.fonts.ready ? document.fonts.ready.then(boot) : boot());
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
