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
