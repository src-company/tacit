(() => {
  const page = document.querySelector('.page[data-page="swap"]');
  if (!page) return;
  const $ = (s, r = page) => r.querySelector(s);
  const T = () => window.Tacit;
  const QUICK = { eth: ['0.1', '0.5', '1'], teth: ['0.1', '0.5', '1'], tac: ['500', '1000', '5000'], btc: ['0.001', '0.01'], cbtc: ['0.001', '0.01'], cusd: ['100', '500'], usdc: ['100', '500'], usdt: ['100', '500'] };
  const chips = (id) => (QUICK[id] || []).map((v) => `<button type="button" data-fill="${v}">${Number(v).toLocaleString('en-US')}</button>`).join('');

  /* ---------- swap ---------- */
  const sw = $('[data-role="swap"]');
  const pay = $('[data-role="pay"]', sw), get = $('[data-role="get"]', sw);
  const fromSrc = $('[data-role="from-src"]', sw), toSrc = $('[data-role="to-src"]', sw);
  const priv = $('[data-role="priv"]', sw), payIn = $('.fld-amt', pay.closest('.fld')), getIn = $('.fld-amt', get.closest('.fld'));
  let guard = false;
  function swapSync() {
    if (guard) return;
    guard = true;
    const a = pay.dataset.asset, b = get.dataset.asset, on = priv.checked;
    /* where each side sits follows the asset: BTC is on Bitcoin, the Tacit chain holds only TAC */
    if (a === 'btc') T().setChoice(fromSrc, 'bitcoin');
    else if (fromSrc.dataset.value === 'bitcoin' || (fromSrc.dataset.value === 'chain' && a !== 'tac')) T().setChoice(fromSrc, 'wallet');
    if (b === 'btc') T().setChoice(toSrc, 'bitcoin');
    else if (toSrc.dataset.value === 'bitcoin' || (toSrc.dataset.value === 'chain' && b !== 'tac')) T().setChoice(toSrc, on ? 'pool' : 'wallet');
    if (!on && toSrc.dataset.value !== 'wallet' && toSrc.dataset.value !== 'bitcoin') T().setChoice(toSrc, 'wallet');
    guard = false;
    $('[data-role="quick"]', sw).innerHTML = chips(a);
    $('[data-role="hint"]', sw).textContent = on ? 'Private: nothing links the two sides.' : 'Best onchain price. Turn on Swap privately to hide where it goes.';
    $('[data-role="priv-line"]', sw).textContent = on ? 'your wallet and the address are not linked' : 'a public route, seen onchain';
    const btcSide = a === 'btc' || b === 'btc', other = a === 'btc' ? b : a;
    $('[data-role="route"]', sw).textContent = btcSide ? (other === 'tac' ? 'Bitcoin order book' : 'BTC and ETH swap, 15 to 30 min') : on ? 'Confidential AMM' : 'Best onchain price';
    $('[data-role="gas"]', sw).textContent = on || btcSide ? 'Paid by the relay' : 'Ethereum gas, from your wallet';
    quote();
  }
  /* the amount you get, estimated from public prices; the signed quote comes from tacit.finance */
  function quote() {
    const v = parseFloat(payIn.value) || 0, pa = T().usdOf(pay.dataset.asset), pb = T().usdOf(get.dataset.asset);
    $('[data-role="quote"]', sw).hidden = !(v > 0);
    getIn.value = v > 0 && pa && pb ? T().fmtNum((v * pa) / pb).replace(/,/g, '') : '';
    T().usdLine(get.closest('.fld'));
    const ra = T().assets[pay.dataset.asset].sym, rb = T().assets[get.dataset.asset].sym;
    $('[data-role="rate"]', sw).textContent = pa && pb ? `1 ${ra} ≈ ${T().fmtNum(pa / pb)} ${rb}` : 'Live on tacit.finance';
  }
  sw.addEventListener('tacit:pick', swapSync);
  sw.addEventListener('tacit:flip', swapSync);
  sw.addEventListener('tacit:choose', (e) => {
    if (guard) return;
    if (e.target === toSrc && e.detail.value === 'chain' && get.dataset.asset !== 'tac') T().assetBtn(get, 'tac');
    if (e.target === fromSrc && e.detail.value === 'chain' && pay.dataset.asset !== 'tac') T().assetBtn(pay, 'tac');
    if ((e.target === toSrc && ['pool', 'chain'].includes(e.detail.value)) || (e.target === fromSrc && ['pool', 'chain'].includes(e.detail.value))) priv.checked = true;
    swapSync();
  });
  priv.addEventListener('change', swapSync);
  payIn.addEventListener('input', quote);
  document.addEventListener('tacit:prices', quote);

  /* ---------- small dialogs ---------- */
  const addr = (a) => `<button type="button" class="addr" data-copy="${a}" title="Copy"><span>${a.slice(0, 26)}</span><span>${a.slice(26)}</span></button>`;
  const OPEN = {
    contracts: () => T().dialog('Contracts', `<dl class="rows">
        <div><dt>Confidential pool</dt><dd>${addr('0x000000000Ed1eabD231Be41d93b719056F7febFC')}</dd></div>
        <div><dt>TAC on Ethereum</dt><dd>${addr('0xA1313eb9f3A445606D9583bcAc3ebeB56a858279')}</dd></div></dl>`)
  };
  page.addEventListener('click', (e) => {
    const b = e.target.closest('[data-open]');
    if (!b || !OPEN[b.dataset.open]) return;
    OPEN[b.dataset.open]();
    window.TacitAscii?.boot?.();
  });

  /* ---------- presets from links (?from=btc&to=eth) ---------- */
  document.addEventListener('tacit:view', (e) => {
    const { page: pk, q } = e.detail;
    if (pk !== 'swap' || !q) return;
    if (q.get('from') && T().assets[q.get('from')]) T().assetBtn(pay, q.get('from'));
    if (q.get('to') && T().assets[q.get('to')]) T().assetBtn(get, q.get('to'));
    if (q.get('from') || q.get('to')) swapSync();
  });

  const boot = () => swapSync();
  if (window.Tacit) boot(); else document.addEventListener('DOMContentLoaded', boot);
})();
