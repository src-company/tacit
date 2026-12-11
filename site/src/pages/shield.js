(() => {
  const page = document.querySelector('.page[data-page="shield"]');
  if (!page) return;
  const $ = (s, r = page) => r.querySelector(s);
  const $$ = (s, r = page) => [...r.querySelectorAll(s)];
  const T = () => window.Tacit;
  const goText = (b, out, inn) => { b.dataset.out = out; b.dataset.in = inn; T().refreshGo(); };

  /* ---------- shield ---------- */
  const sh = $('[data-role="shield"]');
  const shAb = $('.ab', sh), into = $('[data-role="into"]', sh), dest = $('[data-role="dest"]', sh);
  let dir = 'in';
  function shieldSync() {
    $$('[data-dir]', sh).forEach((r) => (r.hidden = r.dataset.dir !== dir || (r.dataset.into && r.dataset.into !== into.dataset.value)));
    $('[data-role="amt-l"]', sh).textContent = dir === 'in' ? 'You shield' : 'You take out';
    shAb.dataset.chain = dir === 'in' ? 'Wallet' : 'Private';
    T().assetBtn(shAb, shAb.dataset.asset);
    $('[data-role="fee"]', sh).textContent = dir === 'in' ? 'None' : 'From 0.1%';
    $('[data-role="to"]', sh).hidden = !(dir === 'out' && dest.dataset.value === 'other');
    const go = $('.go', sh);
    go.dataset.action = dir === 'in' ? 'Shield' : 'Take out';
    goText(go, dir === 'in' ? 'Sign in to shield' : 'Sign in to take out', 'Review');
  }
  sh.addEventListener('tacit:seg', (e) => { if (e.target.closest('[data-role="dir"]')) { dir = e.detail.value; shieldSync(); } });
  sh.addEventListener('tacit:choose', (e) => {
    if (e.target === into && e.detail.value === 'chain' && shAb.dataset.asset !== 'tac') T().assetBtn(shAb, 'tac');
    shieldSync();
  });
  sh.addEventListener('tacit:pick', (e) => { if (e.detail.id !== 'tac' && into.dataset.value === 'chain') T().setChoice(into, 'pool'); });

  /* ---------- presets from links (?a=tac, ?into=pay) ---------- */
  document.addEventListener('tacit:view', (e) => {
    const { page: pk, q } = e.detail;
    if (pk !== 'shield' || !q) return;
    const a = q.get('a');
    if (a && T().assets[a]) T().assetBtn(shAb, a);
    if (a === 'tac' && !q.get('into')) T().setChoice(into, 'chain');
    if (['pool', 'chain', 'pay'].includes(q.get('into'))) T().setChoice(into, q.get('into'));
    shieldSync();
  });

  const boot = () => shieldSync();
  if (window.Tacit) boot(); else document.addEventListener('DOMContentLoaded', boot);
})();
