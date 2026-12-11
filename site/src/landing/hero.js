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
