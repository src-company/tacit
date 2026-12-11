/* ---- portfolio ---- */
(() => {
  const page = document.querySelector('.page[data-page="portfolio"]');
  if (!page) return;
  const $ = (s, r = page) => r.querySelector(s);
  const $$ = (s, r = page) => [...r.querySelectorAll(s)];
  const T = () => window.Tacit;

  /* ---------- send: quick amounts and rows follow the asset ---------- */
  const QUICK = { eth: ['0.1', '0.5', '1'], tac: ['500', '1000'], btc: ['0.005', '0.01'], cusd: ['100', '500'], usdc: ['25', '100'], usdt: ['25', '100'] };
  const send = $('[data-role="send"]');
  const ab = $('.ab', send), quick = $('[data-role="quick"]', send), fromRp = $('[data-role="from-rp"]', send);
  let guard = false;
  function sendSync() {
    if (guard) return;
    const a = ab.dataset.asset, btc = a === 'btc';
    quick.innerHTML = (QUICK[a] || []).map((v) => `<button type="button" data-fill="${v}">${Number(v).toLocaleString('en-US')}</button>`).join('');
    fromRp.hidden = btc;
    $('[data-role="on"]', send).hidden = btc || fromRp.dataset.value !== 'pay';
    $('[data-role="btc"]', send).hidden = !btc;
    $('[data-role="to"]', send).placeholder = btc ? 'tacit1..., sp1... or bc1...' : 'tacit1..., name.wei or 0x...';
    if (fromRp.dataset.value === 'chain' && a !== 'tac') { guard = true; T().setChoice(fromRp, 'pay'); guard = false; }
    T().usdLine(ab.closest('.fld'));
  }
  send.addEventListener('tacit:pick', sendSync);
  send.addEventListener('tacit:choose', (e) => {
    if (e.target === fromRp && e.detail.value === 'chain' && ab.dataset.asset !== 'tac') T().assetBtn(ab, 'tac');
    sendSync();
  });
  const recv = $('[data-role="receive"]');

  /* ---------- claim link: leave or claim; rewards: points or airdrop ---------- */
  const modes = (box, role) => box.addEventListener('tacit:seg', (e) => {
    if (!e.target.closest(`[data-role="${role}"]`)) return;
    $$('[data-mode]', box).forEach((m) => (m.hidden = m.dataset.mode !== e.detail.value));
    T().refreshGo();
  });
  modes($('[data-role="link"]'), 'mode');
  modes($('[data-role="rewards"]'), 'rw-mode');

  /* ---------- prices on each asset line ---------- */
  const prices = () => $$('[data-px]').forEach((el) => { const v = T().usdOf(el.dataset.px); el.textContent = v ? '$' + T().fmtUsd(v) : ''; });
  document.addEventListener('tacit:prices', prices);

  /* ---------- an asset: its price, where it lives, what you can do with it ---------- */
  const CAN = {
    send: 'tac,eth,btc,cusd,usdc,usdt', receive: 'tac,eth,btc,cusd,usdc,usdt', swap: 'eth,tac,btc,cusd,usdt,usdc',
    bridge: 'btc,eth,tac,cusd,usdt', deposit: 'eth,tac,usdc,usdt,spx',
  };
  const MORE = {
    tacd: [['#/borrow/tac', 'Your loan'], ['#/defi/market?p=tacd-usdc', 'Its market']],
    tace: [['#/borrow/tac', 'Your loan'], ['#/defi/market?p=tace-eth', 'Its market']],
    spx: [['#/defi/farm?p=spx-tac', 'Farm it']],
    cusd: [['#/borrow/btc', 'Borrow more']],
  };
  function sheet(a) {
    const A = T().assets[a], v = T().usdOf(a), line = $(`.pf-row[data-a="${a}"] small`).textContent;
    const link = (k) => (k === 'swap' ? `from=${a}&to=${a === 'tac' ? 'eth' : 'tac'}` : 'a=' + a);
    const acts = [['send', 'Send'], ['receive', 'Receive'], ['swap', 'Swap'], ['bridge', 'Bridge'], ['deposit', 'Deposit']]
      .filter(([k]) => CAN[k].split(',').includes(a))
      .map(([k, n]) => `<a class="btn btn-line btn-sm" href="#/portfolio/${k}?${link(k)}" data-close>${n}</a>`)
      .concat((MORE[a] || []).map(([h, n]) => `<a class="btn btn-line btn-sm" href="${h}" data-close>${n}</a>`));
    T().dialog(A.sym === A.name ? A.sym : `${A.sym}, ${A.name}`, `
      <div class="pf-sheet"><img src="${A.icon}" alt=""><div><b class="num">${v ? '$' + T().fmtUsd(v) : 'Reading the price'}</b><small>${T().esc(line)}</small></div></div>
      <dl class="rows"><div><dt>You hold</dt><dd>${T().session.in ? '<span class="num">0</span>' : '<span class="mute">After sign in</span>'}</dd></div></dl>
      <div class="dlg-acts">${acts.join('')}</div>`);
  }

  /* ---------- small dialogs ---------- */
  const OPEN = {
    board: () => T().dialog('Leaderboard', `<div class="empty"><div class="empty-art" data-ascii="mark" data-ascii-size="7" aria-hidden="true"></div><b>Live on tacit.finance</b><p>The top 10 and your own place are read from the network.</p></div>`),
    quantum: () => T().quantum(),
    recent: () => T().dialog('Recent payments', `<div class="empty"><b>No payments yet</b><p>Kept in this browser only. Your balances never depend on it.</p></div>`),
    links: () => T().dialog('Links you made', `<div class="empty"><b>No links yet</b><p>Links you make here stay listed so you can copy them again or take the TAC back.</p></div>`),
  };

  /* ---------- Send, Receive, Swap, Bridge, Deposit and Link open over the portfolio ----------
     The box itself moves into the pop-up, so what you typed is still there next time. */
  const POP = {
    send: { t: 'Send', el: () => send },
    receive: { t: 'Receive', el: () => recv },
    link: { t: 'Claim link', el: () => $('[data-role="link"]') },
    swap: { t: 'Swap', page: 'swap', el: () => document.querySelector('.page[data-page="swap"] [data-view="swap"]') },
    deposit: { t: 'Deposit', page: 'shield', el: () => document.querySelector('.page[data-page="shield"] [data-view="shield"]') },
    bridge: { t: 'Bridge', page: 'bridge', el: () => document.getElementById('br-act') },
  };
  const TABS = { assets: 'Assets', positions: 'Positions', activity: 'Activity', rewards: 'Rewards' };
  let dlg = null, cur = null, tab = 'assets', synth = false;

  function shell() {
    dlg = document.createElement('dialog');
    dlg.className = 'dlg pop';
    dlg.setAttribute('aria-labelledby', 'pop-t');
    dlg.innerHTML = '<div class="box pop-box"><div class="box-head"><span class="box-t" id="pop-t"></span><button type="button" class="dlg-x" data-pop-close aria-label="Close">Close</button></div><div class="pop-in"></div></div>';
    dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-pop-close]')) dlg.close(); });
    dlg.addEventListener('close', () => { if (!dlg.open) restore(true); });
    document.body.append(dlg);
  }
  function put(k) {
    const el = POP[k].el();
    if (!el) return false;
    const ph = document.createComment('pop');
    el.before(ph);
    cur = { k, el, ph, hid: el.hidden };
    $('.pop-in', dlg).append(el);
    el.hidden = false;
    return true;
  }
  function restore(byUser) {
    if (!cur) return;
    const { el, ph, hid } = cur;
    ph.replaceWith(el);
    el.hidden = hid;
    cur = null;
    if (dlg.open) dlg.close();
    $$('.pf-a').forEach((x) => x.removeAttribute('aria-current'));
    if (byUser && /^#\/portfolio\/(send|receive|link|swap|deposit|bridge)\b/.test(location.hash)) {
      history.replaceState(null, '', '#/portfolio/' + tab);
      document.title = `${TABS[tab]}, Portfolio | Tacit`;
    }
  }
  function open(k, q) {
    if (!dlg) shell();
    if (cur && cur.k !== k) { const { el, ph, hid } = cur; ph.replaceWith(el); el.hidden = hid; cur = null; }
    if (!cur && !put(k)) return;
    $('#pop-t', dlg).textContent = POP[k].t;
    if (!dlg.open) dlg.showModal();
    document.title = `${POP[k].t}, Portfolio | Tacit`;
    $$('.pf-a').forEach((x) => (x.dataset.act === k ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current')));
    const a = q && q.get('a');
    /* a link's presets: the box's own page script reads them as it would on its page */
    if (POP[k].page && q && [...q.keys()].length) {
      synth = true;
      document.dispatchEvent(new CustomEvent('tacit:view', { detail: { page: POP[k].page, view: POP[k].page, parts: [POP[k].page], q } }));
      synth = false;
    }
    if (k === 'send' && a && CAN.send.split(',').includes(a)) { T().assetBtn(ab, a); sendSync(); }
    if (k === 'receive' && a && CAN.receive.split(',').includes(a)) { const b = $('.ab', recv); T().assetBtn(b, a); T().usdLine(b.closest('.fld')); }
    requestAnimationFrame(() => { if (cur) $$('.fld[data-stamp]', cur.el).forEach((f) => T().stamp(f)); T().refreshGo(); });
  }

  document.addEventListener('click', (e) => {
    const t = e.target;
    if (!page.contains(t) && !(dlg && dlg.contains(t))) return;
    const b = t.closest('[data-open]');
    if (b && OPEN[b.dataset.open]) { OPEN[b.dataset.open](); window.TacitAscii?.boot?.(); return; }
    const r = t.closest('.pf-row[data-a]');
    if (r) sheet(r.dataset.a);
  });

  document.addEventListener('tacit:view', (e) => {
    if (synth) return;
    const { page: pk, view, q } = e.detail;
    if (pk !== 'portfolio') { restore(false); return; }
    if (POP[view]) { open(view, q); return; }
    restore(false);
    tab = TABS[view] ? view : 'assets';
  });

  const boot = () => {
    $$('[data-svg]').forEach((el) => (el.innerHTML = T().svg(el.dataset.svg)));
    sendSync(); prices();
  };
  if (window.Tacit) boot(); else document.addEventListener('DOMContentLoaded', boot);
})();

/* ---- swap ---- */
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

/* ---- shield ---- */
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

/* ---- bridge ---- */
(() => {
  const page = document.querySelector('.page[data-page="bridge"]');
  if (!page) return;
  const $ = (s, r = page) => r.querySelector(s);
  const $$ = (s, r = page) => [...r.querySelectorAll(s)];
  const T = () => window.Tacit;

  /* what crosses, each way: BTC and ETH swap through a provider, the rest bridge as they are */
  const IN = ['btc', 'tac', 'teth', 'cbtc', 'cusd', 'usdt'], OUT = ['eth', 'tac', 'teth', 'cbtc', 'cusd', 'usdt'];
  const MIN_OUT = { tac: '20 TAC', teth: '0.001 tETH', cbtc: '0.00001 cBTC', cusd: '10 cUSD', usdt: '2 USDT' };
  const QUICK = { btc: ['0.001', '0.01'], eth: ['0.05', '0.1', '0.5'], tac: ['100', '1000', '5000'], teth: ['0.01', '0.1'], cbtc: ['0.001', '0.01'], cusd: ['100', '500'], usdt: ['100', '500'] };
  /* the Bitcoin fee, as tacit.finance works it out (bridge/track.js): a burn on the way in, a commit and reveal on the way out */
  const floor = (r) => (r < 1 ? 150 : 500);
  const satsIn = (r) => Math.max(floor(r), Math.ceil(218 * r)) + Math.max(floor(r), Math.ceil(153 * r));
  const satsOut = (r) => Math.ceil(180 * r) + 546 + Math.ceil(154 * r);
  const CONFS = 24;

  const box = $('#br-act');
  const from = $('[data-role="from"]', box), to = $('[data-role="to"]', box);
  const send = $('[data-role="send"]', box), get = $('[data-role="get"]', box);
  const sendF = $('[data-role="send-f"]', box), getF = $('[data-role="get-f"]', box);
  const fromSrc = $('[data-role="from-src"]', box), toSrc = $('[data-role="to-src"]', box);
  const sendIn = $('.fld-amt', sendF), getIn = $('.fld-amt', getF);
  const toLink = $('[data-role="to-other"]', box), toWell = $('.fld-to', getF);
  const speedSeg = $('[data-role="speed-seg"]', box), go = $('.go', box);
  const row = (k) => $(`[data-role="${k}"]`, box);
  let speed = 'std', guard = false;

  const sats = (dir) => { const r = T().px()?.satvb; return r ? (dir === 'in' ? satsIn(r) : satsOut(r)) : 0; };
  const satsText = (n) => {
    if (!n) return 'In sats';
    const u = T().usdOf('btc');
    return `About ${n.toLocaleString('en-US')} sats${u ? ` ($${(n / 1e8 * u).toFixed(2)})` : ''}`;
  };
  function setSpeed(v) {
    speed = v;
    $$('button', speedSeg).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
  }
  function setSrc(rp, choices, keep) {
    rp.dataset.choices = JSON.stringify(choices);
    const v = choices.some((c) => c[0] === rp.dataset.value) && keep ? rp.dataset.value : choices[0][0];
    guard = true; T().setChoice(rp, v); guard = false;
  }

  function sync() {
    const dir = from.dataset.value === 'bitcoin' ? 'in' : 'out';
    const list = dir === 'in' ? IN : OUT;
    send.dataset.pick = list.join(',');
    let a = send.dataset.asset;
    if (!list.includes(a)) a = a === 'btc' ? 'eth' : a === 'eth' ? 'btc' : 'tac';
    const swap = (dir === 'in' && a === 'btc') || (dir === 'out' && a === 'eth');
    const fastOk = dir === 'in' && (a === 'tac' || a === 'teth');
    if (!fastOk) setSpeed('std');
    const fast = speed === 'fast';
    const g = swap ? (a === 'btc' ? 'eth' : 'btc') : a;

    /* where it is paid from, and where it lands */
    const sendStatic = $('.src.static', sendF), getStatic = $('.src.static', getF);
    if (dir === 'in') {
      fromSrc.hidden = true; sendStatic.hidden = false;
      send.dataset.chain = 'Bitcoin';
    } else {
      fromSrc.hidden = false; sendStatic.hidden = true;
      send.dataset.chain = '';
      setSrc(fromSrc, a === 'eth'
        ? [['pool', 'Private', 'Your private tETH'], ['wallet', 'Wallet', 'ETH in your wallet, made private first']]
        : [['pool', 'Private pool', 'Bridged as it is'], ['wallet', 'Wallet', 'Made private first, then bridged: two steps']], true);
    }
    T().assetBtn(send, a);
    const landRp = dir === 'in' && (a === 'tac' || a === 'btc');
    if (landRp) {
      toSrc.hidden = false; getStatic.hidden = true; get.dataset.chain = '';
      setSrc(toSrc, a === 'tac'
        ? [['pool', 'Private pool', 'Private TAC, ready to swap, farm or send'], ['wallet', 'Wallet', 'Public TAC in your wallet'], ['chain', 'Tacit chain', 'Private TAC, sends cost about a cent']]
        : [['pool', 'Private', 'ETH held privately on Ethereum'], ['other', 'Your Tacit address', 'Public ETH at your Tacit address']], toSrc.dataset.for === a);
      toSrc.dataset.for = a;
    } else {
      toSrc.hidden = true; getStatic.hidden = false;
      get.dataset.chain = dir === 'in' ? 'Private, Ethereum' : 'Bitcoin';
    }
    T().assetBtn(get, g);

    /* someone else can be paid on the way in */
    const other = dir === 'in' && (a === 'tac' || a === 'btc');
    toLink.hidden = !other;
    if (!other) { toWell.hidden = true; toLink.setAttribute('aria-expanded', 'false'); }
    toLink.textContent = a === 'btc' ? 'to another address' : 'to someone else';
    toWell.placeholder = a === 'btc' ? 'Another Ethereum address: 0x… or name.eth' : 'Their Tacit address or name';

    /* the rows */
    row('speed').hidden = !fastOk;
    row('route-r').hidden = fastOk;
    row('route').textContent = swap ? 'Swap with a provider' : 'Standard, no provider';
    row('time').textContent = swap ? 'About 15 to 30 min' : fast ? 'Minutes' : dir === 'in' ? `About ${Math.round(CONFS / 6)} hours` : 'A few hours, at most a day';
    row('time-tip').dataset.tip = swap ? 'A provider sends the other side once your lock confirms. Keep this page open until it says Done.'
      : fast ? 'A provider pays you on Ethereum after 1 to 3 Bitcoin confirmations, then takes what you locked once it lands.'
      : dir === 'in' ? `${CONFS} Bitcoin confirmations, then the next proof is checked on Ethereum. No multisig, federation or attestors.`
      : 'Ethereum finalizes in about 13 minutes, the next proof covers it, then the Bitcoin step is sent.';
    row('btc-fee').textContent = swap ? (dir === 'in' ? 'In sats, for your lock' : 'In sats, taken from your BTC') : fast ? 'In sats, for your lock' : satsText(sats(dir));
    row('btc-tip').dataset.tip = dir === 'in'
      ? 'Paid from your Bitcoin address, worked out from the Bitcoin fee rate now.'
      : 'Tacit\'s relay sends the Bitcoin step and pays its fee while it can. If it cannot when the step is due, you are asked for these sats then.';
    row('fee-l').textContent = swap || fast ? 'Provider fee' : 'Relay fee';
    const fee = row('fee');
    fee.classList.remove('mute');
    if (swap) fee.textContent = 'From 0.30% + 1,000 sats';
    else if (fast) fee.textContent = a === 'tac' ? 'From 0.30% + 0.1 TAC' : 'Quoted by the provider';
    else if (dir === 'in') fee.textContent = 'None, the relay sends it';
    else { fee.textContent = 'Live on tacit.finance'; fee.classList.add('mute'); }
    const min = swap ? (dir === 'in' ? 'At least 50,000 sats' : '') : fast ? (a === 'tac' ? '10 to 1,000 TAC a bridge' : '') : dir === 'out' ? `At least ${MIN_OUT[a]}` : '';
    row('min-r').hidden = !min; row('min').textContent = min;
    const stop = swap ? (dir === 'in' ? 'Your BTC comes back after about a day' : 'Your ETH comes back after about 4 hours') : fast ? 'Your lock opens again after 12 to 48 hours' : '';
    row('stop-r').hidden = !stop; row('stop').textContent = stop;
    row('send-tip').dataset.tip = swap ? (dir === 'in' ? 'Send BTC to your Tacit Bitcoin address from a wallet that holds no TAC. The swap starts once it confirms.' : 'Paid from your private tETH, or from your wallet\'s ETH, made private first.')
      : dir === 'in' ? (a === 'tac' && !fast ? 'On Bitcoin, TAC sits in notes and each note bridges whole. To bridge part of one, split it first in Bitcoin notes.' : 'Sent from your Bitcoin address.')
      : 'From your private balance. From the wallet it is made private first, then bridged: two steps.';

    $('[data-role="quick"]', sendF).innerHTML = (QUICK[a] || []).map((v) => `<button type="button" data-fill="${v}">${Number(v).toLocaleString('en-US')}</button>`).join('');
    quote();

    /* the button says what happens */
    go.dataset.out = swap ? 'Sign in to swap' : 'Sign in to bridge';
    go.dataset.in = swap ? 'Review swap' : 'Review bridge';
    go.dataset.action = swap ? 'Swap' : 'Bridge';
    go.dataset.reviewTitle = swap ? 'Review swap' : 'Review bridge';
    go.dataset.note = swap ? 'Keep this page open until it says Done.' : fast ? 'If no provider takes it, your lock opens again.' : dir === 'in' ? 'A bridge cannot be undone once its burn confirms on Bitcoin.' : 'You can follow it under Your bridges.';
    T().refreshGo();
  }
  function quote() {
    const v = parseFloat(sendIn.value) || 0, a = send.dataset.asset, g = get.dataset.asset;
    let out = 0;
    if (v > 0) {
      if (a === g) out = v;
      else { const pa = T().usdOf(a), pg = T().usdOf(g); out = pa && pg ? (v * pa) / pg : 0; }
    }
    getIn.value = out > 0 ? T().fmtNum(out).replace(/,/g, '') : '';
    T().usdLine(getF);
  }

  box.addEventListener('tacit:choose', (e) => {
    if (guard) return;
    const me = e.target;
    if (me.classList.contains('chain')) {
      const other = me === from ? to : from;
      if (other.dataset.value === me.dataset.value) { guard = true; T().setChoice(other, me.dataset.value === 'bitcoin' ? 'ethereum' : 'bitcoin'); guard = false; }
    }
    sync();
  });
  box.addEventListener('tacit:pick', sync);
  box.addEventListener('tacit:seg', (e) => { if (e.target.closest('[data-role="speed-seg"]')) { setSpeed(e.detail.value); sync(); } });
  sendIn.addEventListener('input', quote);
  document.addEventListener('tacit:prices', sync);

  /* a link can preset the box: ?a=tac&speed=fast&dir=out */
  function preset(dir, a, sp) {
    guard = true;
    T().setChoice(from, dir === 'in' ? 'bitcoin' : 'ethereum');
    T().setChoice(to, dir === 'in' ? 'ethereum' : 'bitcoin');
    guard = false;
    send.dataset.pick = (dir === 'in' ? IN : OUT).join(',');
    T().assetBtn(send, a);
    setSpeed(sp || 'std');
    sync();
  }

  /* your bridges, your notes: what a signed-in wallet would show, and honest when there is nothing */
  const art = '<div class="empty-art" data-ascii="mark" data-ascii-size="7" aria-hidden="true"></div>';
  function lists() {
    const inn = T().session.in;
    $('[data-role="moving"]').innerHTML = inn
      ? `<div class="empty">${art}<b>Nothing under way</b><p>A bridge in progress shows here with its four steps, and a way to finish it or take it back if it stops.</p></div>`
      : `<div class="empty">${art}<b>Sign in to follow your bridges</b><p>Each one shows its steps, from the burn to the arrival, and what it needs from you.</p><button type="button" class="btn btn-ink btn-sm" data-sign>Sign in</button></div>`;
    $('[data-role="notes"]').innerHTML = inn
      ? `<div class="br-tot"><span>On Bitcoin</span><b class="num">0 TAC</b><small>0 notes</small></div><div class="empty"><b>No TAC on Bitcoin yet</b><p>Each note shows here. Tick notes to bridge them, merge several into one, or split one in two.</p></div>`
      : `<div class="empty">${art}<b>Sign in to see your notes</b><p>Your TAC on Bitcoin, note by note: bridge it over, merge or split it.</p><button type="button" class="btn btn-ink btn-sm" data-sign>Sign in</button></div>`;
    window.TacitAscii?.boot?.();
  }
  document.addEventListener('tacit:session', lists);

  /* small dialogs */
  const OPEN = {
    token: () => T().dialog('Another token', `<p class="small dlg-lead">Any token on Ethereum can go to Bitcoin and back. There is no fixed minimum: the amount only has to be more than its relay fee.</p>
      <div class="fld sm"><div class="fld-top"><span class="fld-l">Token</span></div><input class="fld-to" placeholder="0x… any token on Ethereum" spellcheck="false" aria-label="Token address"></div>
      <p class="micro">Its relay fee and route are read on tacit.finance once the address is checked.</p>`),
    find: () => T().dialog('Find a bridge', `<p class="small dlg-lead">A bridge you started is rebuilt from your key. If one is missing, give its transaction and amount.</p>
      <div class="fld sm"><div class="fld-top"><span class="fld-l">Burn or move transaction</span></div><input class="fld-to" placeholder="Bitcoin txid or Ethereum 0x… hash" spellcheck="false" aria-label="Transaction"></div>
      <div class="fld sm"><div class="fld-top"><span class="fld-l">Amount</span><span>TAC</span></div><input class="fld-txt" inputmode="decimal" placeholder="0" aria-label="Amount in TAC"></div>
      <div class="fld sm"><div class="fld-top"><span class="fld-l">Sent to someone else?</span></div><input class="fld-to" placeholder="Their address, if it was not you" spellcheck="false" aria-label="Their address"></div>
      <button type="button" class="btn btn-ink" ${T().session.in ? 'data-close' : 'data-sign'}>${T().session.in ? 'Find it' : 'Sign in to find it'}</button>`),
    receive: () => T().dialog('Receive TAC on Bitcoin', T().session.in
      ? `<p class="small dlg-lead">Send TAC to your Tacit Bitcoin address. It arrives as a note you can bridge, merge or split.</p><dl class="rows"><div><dt>Your Bitcoin address</dt><dd class="mute">Shown once your wallet is open on tacit.finance</dd></div></dl>`
      : `<div class="empty"><b>Sign in to see your address</b><p>One Tacit ID holds a Bitcoin address for TAC notes.</p><button type="button" class="btn btn-ink btn-sm" data-sign>Sign in</button></div>`),
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-open]');
    if (!b || !OPEN[b.dataset.open] || !(page.contains(b) || box.contains(b))) return;
    OPEN[b.dataset.open]();
  });
  $('[data-role="notify"]').addEventListener('change', (e) => T().toast(e.target.checked ? 'You will be told when a bridge arrives or needs you' : 'Bridge alerts off'));

  /* old addresses and links: ?a=tac, ?speed=fast, ?dir=out */
  document.addEventListener('tacit:view', (e) => {
    const { page: pk, q } = e.detail;
    if (pk !== 'bridge') return;
    if (q && (q.get('a') || q.get('dir') || q.get('speed'))) {
      const a = q.get('a') || send.dataset.asset, dir = q.get('dir') || (a === 'eth' ? 'out' : 'in');
      preset(dir, a, q.get('speed') === 'fast' ? 'fast' : 'std');
    }
  });

  const boot = () => { guard = true; T().setChoice(from, 'bitcoin'); T().setChoice(to, 'ethereum'); guard = false; sync(); lists(); };
  if (window.Tacit) boot(); else document.addEventListener('DOMContentLoaded', boot);
})();

/* ---- defi ---- */
(() => {
  const page = document.querySelector('.page[data-page="defi"]');
  if (!page) return;
  const $ = (s, r = page) => r.querySelector(s);
  const $$ = (s, r = page) => [...r.querySelectorAll(s)];
  const T = () => window.Tacit;
  const goText = (b, out, inn, act) => { b.dataset.out = out; b.dataset.in = inn; if (act) b.dataset.action = act; b.dataset.reviewTitle = act || inn; T().refreshGo(); };
  const show = (scope, attr, v) => $$(`[${attr}]`, scope).forEach((m) => (m.hidden = !m.getAttribute(attr).split(' ').includes(v)));
  const icons = (el, ids) => { el.className = 'er-ic' + (ids.length > 1 ? ' two' : ''); el.innerHTML = ids.map((i) => `<img src="${T().assets[i]?.icon || ''}" alt="">`).join(''); };
  const fill = (el, list) => (el.innerHTML = list.map((v) => `<button type="button" data-fill="${v}">${Number(v).toLocaleString('en-US')}</button>`).join('') + '<button type="button" data-fill="Max">Max</button>');
  let view = 'farm', pick = {};

  /* ---------- farms: the list picks one, the box adds, withdraws or claims ---------- */
  const PRIV_WITH = (o, O) => [['eth', 'ETH', `Zapped in: half buys ${O}, then both go in`, 'eth'], ['pair', `Private tETH and ${O}`, 'Both from your private balance', 'teth'], ['shield', 'Shield ETH first', 'Made private, then added. Earns points too', 'eth']];
  const FARMS = {
    'teth-tac': { pid: 0, name: 'tETH and TAC', ic: ['teth', 'tac'], priv: true, b: 'tac', with: PRIV_WITH('tac', 'TAC') },
    'teth-cusd': { pid: 1, name: 'tETH and cUSD', ic: ['teth', 'cusd'], priv: true, b: 'cusd', with: PRIV_WITH('cusd', 'cUSD') },
    'teth-cbtc': { pid: 2, name: 'tETH and cBTC', ic: ['teth', 'cbtc'], priv: true, b: 'cbtc', with: PRIV_WITH('cbtc', 'cBTC') },
    'teth-spx': { pid: 1001, name: 'tETH and SPX', ic: ['teth', 'spx'], priv: true, b: 'spx', with: [['eth', 'ETH', 'Half buys SPX, then both go in', 'eth'], ['pair', 'Private tETH and SPX', 'Both from your private balance', 'teth']] },
    'spx-tac': { pid: 1000, name: 'SPX and TAC', ic: ['spx', 'tac'], priv: true, a: 'spx', b: 'tac', with: [['pair', 'Private SPX and TAC', 'Both from your private balance', 'spx']] },
    'tac-eth': { name: 'TAC and ETH', ic: ['tac', 'eth'], priv: false, with: [['eth', 'ETH', 'Half is swapped into TAC', 'eth'], ['tac', 'TAC', 'Half is swapped into ETH', 'tac'], ['both', 'ETH and TAC', 'Both as they are', 'eth']] },
  };
  const QUICK = { eth: ['0.05', '0.25', '1'], teth: ['0.05', '0.25', '1'], tac: ['1000', '5000', '20000'], spx: ['1000', '10000'], cusd: ['100', '500'], cbtc: ['0.001', '0.01'] };
  const fm = $('[data-role="farm"]');
  const withRp = $('[data-role="with"]', fm), asRp = $('[data-role="as"]', fm);
  const f1 = $('[data-role="f1"]', fm), f2 = $('[data-role="f2"]', fm), a1 = $('[data-role="a1"]', fm), a2 = $('[data-role="a2"]', fm);
  let fdir = 'in', guard = false;
  const setRp = (rp, list) => {
    const keep = list.some((c) => c[0] === rp.dataset.value) && rp.dataset.for === pick.farm;
    rp.dataset.choices = JSON.stringify(list); rp.dataset.for = pick.farm;
    guard = true; T().setChoice(rp, keep ? rp.dataset.value : list[0][0]); guard = false;
  };
  function farmSync() {
    const k = pick.farm || 'teth-tac', F = FARMS[k];
    $('[data-role="title"]', fm).textContent = F.name;
    icons($('[data-role="icons"]', fm), F.ic);
    setRp(withRp, F.with);
    const w = withRp.dataset.value;
    $('[data-role="with-tip"]', fm).dataset.tip = F.priv
      ? (k === 'spx-tac' ? 'This farm takes both sides from your private balance: shield SPX and TAC first.' : 'From ETH, half buys the other side and both go in, in one step. From private coins, both sides come from your private balance. Shielding first makes your ETH private and earns points on the way.')
      : 'ETH alone or TAC alone is half swapped into the other side. Both adds them as they are.';
    const pair = w === 'pair' || w === 'both';
    const one = F.priv ? (w === 'pair' ? (F.a || 'teth') : 'eth') : (w === 'tac' ? 'tac' : 'eth');
    a1.dataset.chain = F.priv && w === 'pair' ? 'Private pool' : 'Ethereum';
    T().assetBtn(a1, one);
    f2.hidden = !pair;
    if (pair) { a2.dataset.chain = F.priv ? 'Private pool' : 'Ethereum'; T().assetBtn(a2, F.priv ? F.b : 'tac'); }
    fill($('[data-role="quick"]', f1), QUICK[one] || []);
    setRp(asRp, F.priv
      ? [['exit', F.name, 'Out of the farm and the pool, private'], ['lp', 'Keep it as liquidity', 'Unbond: a private LP note, still earning swap fees']]
      : [['both', 'ETH and TAC'], ['eth', 'ETH', 'The TAC half is swapped'], ['tac', 'TAC', 'The ETH half is swapped']]);
    $('[data-role="as-tip"]', fm).dataset.tip = F.priv
      ? 'Exit takes your share out of the farm and the pool. Keeping it as liquidity unbonds it from the farm only. Harvest first: rewards not yet claimed are given up when you leave.'
      : 'ETH or TAC alone swaps the other half on the way out.';
    $('[data-role="rw-unit"]', fm).textContent = F.priv ? 'wTAC' : 'TAC';
    $('[data-role="claim-then"]', fm).textContent = F.priv ? 'Turn wTAC into TAC' : 'TAC to your wallet';
    $('[data-role="claim-tip"]', fm).dataset.tip = F.priv
      ? 'Harvest sends wTAC, the private form of TAC, to your private balance. Turn it into TAC when you want it in your wallet or on Bitcoin.'
      : 'Claim sends the TAC to your wallet. LP tokens held outside the farm earn nothing: stake them in from here.';
    $('[data-role="f-paid"]', fm).textContent = F.priv ? 'wTAC, every second' : 'TAC, every second';
    show(fm, 'data-dir', fdir);
    const go = $('.go', fm);
    if (fdir === 'in') goText(go, 'Sign in to farm', 'Review', w === 'eth' && F.priv ? 'Zap into the farm' : w === 'shield' ? 'Shield and add' : 'Add to the farm');
    else if (fdir === 'out') goText(go, 'Sign in to withdraw', 'Review', F.priv ? (asRp.dataset.value === 'lp' ? 'Unbond' : 'Exit') : 'Withdraw');
    else goText(go, 'Sign in to claim', F.priv ? 'Harvest' : 'Claim', F.priv ? 'Harvest' : 'Claim');
    live();
  }
  fm.addEventListener('tacit:choose', () => { if (!guard) farmSync(); });
  fm.addEventListener('tacit:seg', (e) => { if (e.target.closest('[data-role="dir"]')) { fdir = e.detail.value; farmSync(); } });

  /* ---------- borrow markets ---------- */
  const MK = {
    'tace-eth': { name: 'TACE and ETH', ic: ['tace', 'eth'], hint: 'TACE is what Borrow TAC lends against TAC, priced in ETH. Your liquidity is where people buy and sell it.' },
    'tacd-usdc': { name: 'TACD and USDC', ic: ['tacd', 'usdc'], hint: 'TACD is the dollar Borrow TAC lends against TAC. Your liquidity is where people buy and sell it.' },
  };
  const mk = $('[data-role="market"]');
  function mkSync() {
    const k = pick.market || 'tace-eth', M = MK[k];
    $('[data-role="title"]', mk).textContent = M.name;
    icons($('[data-role="icons"]', mk), M.ic);
    $('[data-role="hint"]', mk).textContent = M.hint;
    T().assetBtn($('[data-role="m1"]', mk), M.ic[0]);
    T().assetBtn($('[data-role="m2"]', mk), M.ic[1]);
    T().refreshGo();
  }
  mk.addEventListener('tacit:seg', (e) => {
    if (!e.target.closest('[data-role="dir"]')) return;
    const out = e.detail.value === 'out';
    show(mk, 'data-dir', e.detail.value);
    goText($('.go', mk), out ? 'Sign in to withdraw' : 'Sign in to add liquidity', 'Review', out ? 'Withdraw' : 'Add liquidity');
  });

  /* ---------- swap fees, stake, providers ---------- */
  const lp = $('[data-role="lp"]');
  const lpTok = $('[data-role="lp-tok"]', lp), lpWith = $('[data-role="lp-with"]', lp), lpA = $('[data-role="lp-a"]', lp);
  function lpSync() {
    show(lp, 'data-where', pick.lp || 'eth');
    const priv = lpWith.dataset.value === 'priv';
    lpA.dataset.chain = priv ? 'Private pool' : 'Ethereum';
    T().assetBtn(lpA, priv ? 'teth' : 'eth');
    T().refreshGo();
  }
  lp.addEventListener('tacit:choose', lpSync);
  lp.addEventListener('tacit:pick', lpSync);

  const st = $('[data-role="stake"]');
  st.addEventListener('tacit:seg', (e) => {
    const out = e.detail.value === 'out';
    $('[data-role="amt-l"]', st).textContent = out ? 'You unstake' : 'You stake';
    $('[data-role="fee"]', st).textContent = out ? '0.1% to leave' : 'A small margin to join';
    goText($('.go', st), out ? 'Sign in to unstake' : 'Sign in to stake', out ? 'Review unstake' : 'Review stake', out ? 'Unstake' : 'Stake');
  });

  const PV = {
    tac: ['Fast TAC bridges', 'You pay people TAC on Ethereum right away. Their TAC from Bitcoin comes to you when it lands, with your fee.', 'TAC', 'Up to 1,000', 'TAC on Ethereum'],
    teth: ['Fast tETH bridges', 'You pay people private ETH right away. Their tETH from Bitcoin comes to you when it lands, with your fee.', 'ETH', 'Most you pay', 'Private ETH'],
    swap: ['BTC and ETH swaps', 'You fill swaps between BTC and ETH for people, both ways, and keep 0.30% and 1,000 sats on each.'],
  };
  const pv = $('[data-role="provide"]');
  function pvSync() {
    const k = pick.provide || 'tac', P = PV[k];
    $('[data-role="title"]', pv).textContent = P[0];
    $('[data-role="hint"]', pv).textContent = P[1];
    show(pv, 'data-svc', k);
    if (P[2]) { $('[data-role="cap-u"]', pv).textContent = P[2]; $('[data-role="cap"]', pv).placeholder = P[3]; $('[data-role="pv-in"]', pv).textContent = P[4]; }
  }

  /* ---------- live: what tacit.finance reads, from its public API ---------- */
  const CETH = '0x3cba71e1114af183cdeacc6b8457a474d17529fd28704480ca799d0d03126f34', TAC_ID = '0xf0bbe868af10c6c67652a99709bf32048d1aa7194efe3e9a1ef1bde43f94762b';
  let program = null, campaign = null, readAt = 0;
  function worthEth(pool, tacEth, px) {
    const r = pool?.reserves || {}, ida = String(r.assetA).toLowerCase(), idb = String(r.assetB).toLowerCase(), a = Number(r.reserveA) / 1e8, b = Number(r.reserveB) / 1e8;
    if (ida !== CETH) {
      if (idb === CETH) return 2 * b;
      if (tacEth > 0 && (ida === TAC_ID || idb === TAC_ID)) return 2 * (ida === TAC_ID ? a : b) * tacEth;
      return null;
    }
    const other = String(pool.pair || '').split('/').find((x) => x !== 'cETH');
    const unit = other === 'TAC' ? tacEth : other === 'cUSD' ? (px.eth > 0 ? 1 / px.eth : 0) : other === 'cBTC' ? (px.eth > 0 && px.btc > 0 ? px.btc / px.eth : 0) : 0;
    return unit > 0 ? a + b * unit : 2 * a;
  }
  const fmtDay = (n) => (n >= 100 ? Math.round(n).toLocaleString('en-US') : n.toLocaleString('en-US', { maximumFractionDigits: 1 })) + ' TAC';
  const fmtPct = (n) => (n >= 100 ? Math.round(n).toLocaleString('en-US') : n.toLocaleString('en-US', { maximumFractionDigits: 1 })) + '%';
  function farmLive() {
    const px = T().px() || {}, tacEth = px.tac > 0 && px.eth > 0 ? px.tac / px.eth : 0, out = {};
    (program?.pools || []).forEach((p) => {
      const day = Number(p.tacPerDayForPool) || 0, worth = worthEth(p, tacEth, px), total = Number(p.reserves?.lpTotalShares || 0), staked = Number(p.totalShares || 0);
      const inFarm = worth != null && total > 0 && staked > 0 ? worth * staked / total : null;
      out[p.pid] = { day, idle: p.idle || program.epoch?.active === false && p.pid < 1000, apr: inFarm > 0 && tacEth ? day * 365 * tacEth / inFarm * 100 : null, usd: worth != null && px.eth ? worth * px.eth : null };
    });
    return out;
  }
  function mkLive() {
    const lpd = campaign, now = Date.now() / 1000;
    const t = lpd?.enabled && now < (Number(lpd.endSec) || Infinity) ? lpd.terms : null;
    if (t?.dailyWei == null || t.capWeiPerUsdDay == null) return null;
    const pools = (lpd.pools || []).map((p) => ({ w: BigInt(p.weightBps), usd: BigInt(p.valueUsdWei || 0) }));
    const total = pools.reduce((s, p) => s + p.usd * p.w / 10000n, 0n), cap = BigInt(t.capWeiPerUsdDay);
    const share = total > 0n ? BigInt(t.dailyWei) * 10n ** 18n / total : cap;
    const perUsd = Number(share < cap ? share : cap) / 1e18, tacUsd = T().px()?.tac || 0;
    const best = pools.length && tacUsd ? Math.max(...pools.map((p) => perUsd * Number(p.w) / 10000 * tacUsd * 365 * 100)) : null;
    return { best, pot: Number(BigInt(lpd.pocket?.remainingWei || 0) / 10n ** 14n) / 1e4, end: Number(lpd.endSec) };
  }
  function live() {
    const F = farmLive(), M = mkLive();
    $$('[data-live^="day:"]').forEach((el) => { const f = F[el.dataset.live.slice(4)]; el.textContent = f ? (f.idle ? 'Paused' : fmtDay(f.day)) : ''; });
    $$('[data-live^="apr:"]').forEach((el) => { const f = F[el.dataset.live.slice(4)]; el.textContent = f && f.apr != null && !f.idle ? fmtPct(f.apr) : ''; });
    $$('[data-live="mkt"]').forEach((el) => (el.textContent = M?.best != null ? fmtPct(M.best) : ''));
    const cur = FARMS[pick.farm || 'teth-tac'], f = cur && F[cur.pid], tvl = $('[data-role="f-tvl"]', fm);
    if (f?.usd != null) { tvl.textContent = '$' + T().fmtUsd(f.usd); tvl.classList.remove('mute'); }
    else { tvl.textContent = 'Live on tacit.finance'; tvl.classList.add('mute'); }
    if (M) {
      const pot = $('[data-role="mk-pot"]', mk), end = $('[data-role="mk-end"]', mk);
      pot.textContent = `${Math.round(M.pot).toLocaleString('en-US')} TAC`; pot.classList.remove('mute');
      end.textContent = new Date(M.end * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); end.classList.remove('mute');
    }
    const asof = $('[data-role="asof"]');
    asof.textContent = readAt ? 'Read at ' + new Date(readAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '';
  }
  const get = (u) => fetch(u, { signal: AbortSignal.timeout(12e3) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  async function read() {
    const [p, c] = await Promise.all([get('https://api.tacit.finance/farm/program?network=mainnet'), get('https://tacit-points.onrender.com/lp')]);
    if (p?.pools) program = p;
    if (c) campaign = c;
    if (p || c) readAt = Date.now();
    live();
  }
  document.addEventListener('tacit:prices', live);

  /* ---------- the list picks, the box follows ---------- */
  const SYNC = { farm: farmSync, market: mkSync, lp: lpSync, provide: pvSync };
  function mark() {
    $$('.er-r[data-k]').forEach((r) => {
      const on = r.dataset.k === view && (!r.dataset.p || r.dataset.p === (pick[view] || page.querySelector(`.er-r[data-k="${view}"]`)?.dataset.p));
      on ? r.setAttribute('aria-current', 'true') : r.removeAttribute('aria-current');
    });
  }
  let started = false;
  document.addEventListener('tacit:view', (e) => {
    const { page: pk, view: v, q } = e.detail;
    if (pk !== 'defi') return;
    view = v;
    const want = q?.get('p') || q?.get('s');
    if (want) pick[v] = want;
    SYNC[v]?.();
    mark();
    const NAME = { farm: 'Farms', market: 'Borrow markets', lp: 'Swap fees', stake: 'Stake TAC', provide: 'Bridge liquidity' };
    if (NAME[v]) document.title = `${NAME[v]}, DeFi | Tacit`;
    if (!started) { started = true; read(); setInterval(() => { if (!page.hidden) read(); }, 120e3); }
    if (want && innerWidth <= 1000) requestAnimationFrame(() => $('#er-act').scrollIntoView({ block: 'start' }));
  });

  /* ---------- lists ---------- */
  const OPEN = {
    mine: () => T().go('#/portfolio/positions'),
  };
  page.addEventListener('click', (e) => {
    const b = e.target.closest('[data-open]');
    if (b && OPEN[b.dataset.open]) { OPEN[b.dataset.open](); window.TacitAscii?.boot?.(); }
  });

  const boot = () => { farmSync(); mkSync(); lpSync(); pvSync(); };
  if (window.Tacit) boot(); else document.addEventListener('DOMContentLoaded', boot);
})();

/* ---- borrow ---- */
(() => {
  const page = document.querySelector('.page[data-page="borrow"]');
  if (!page) return;
  const $ = (s, r = page) => r.querySelector(s);
  const $$ = (s, r = page) => [...r.querySelectorAll(s)];
  const T = () => window.Tacit;
  const pct = (x, d = 1) => (isFinite(x) ? (x * 100).toFixed(d).replace(/\.0+$/, '') + '%' : 'None');
  const usd = (x) => (isFinite(x) && x > 0 ? '$' + T().fmtUsd(x) : 'None');
  const fmt = (x) => T().fmtNum(x);
  let loaded = false;   /* the price read has finished: a price still missing reads Unavailable, not Loading */

  /* each market's terms, as deployed (CollateralEngine for BTC, TacVaults for TAC) */
  const MARKET = {
    btc: { coll: 'btc', debt: () => 'cusd', max: 1 / 1.5, liq: 1 / 1.3, warn: 1 / 1.75, fee: 0, min: {}, minLock: 0.0001, unit: 'BTC' },
    tac: { coll: 'tac', debt: (m) => $('[data-role="debt-ab"]', m.act).dataset.asset, max: 1 / 3.5, liq: 1 / 2, red: 1 / 4, warn: 1 / 4, fee: 0.01, min: { tacd: 100, tace: 0.04 }, unit: 'TAC' },
  };
  /* what each action says: the line under the tabs, the button and the review */
  const TEXT = {
    btc: {
      borrow: { hint: 'Lock BTC at your own address, borrow private dollars.', out: 'Sign in to borrow' },
      repay: { hint: 'Repaying spends cUSD notes that add up to the exact amount, at most 4 in one go.', out: 'Sign in to repay', in: 'Review repayment', action: 'Repay cUSD', note: 'The cUSD is burned and the debt falls by as much. Nothing moves until you sign.' },
      back: { hint: 'Redeem a lock, take BTC back, or get the bond back.', out: 'Sign in to take back' },
    },
    tac: {
      borrow: { hint: 'Put up TAC, borrow dollars or ether. No interest.', out: 'Sign in to borrow', note: 'The 1% fee is added to the debt once. Nothing moves until you sign.' },
      repay: { hint: 'What you owe includes the 1% fee.', out: 'Sign in to repay', note: 'Nothing moves until you sign.' },
      add: { hint: 'More TAC lowers the loan to value and moves the liquidation price down.', out: 'Sign in to add TAC', in: 'Review deposit', action: 'Deposit TAC', note: 'Nothing moves until you sign.' },
      withdraw: { hint: 'Take TAC out while the vault stays over 350%.', out: 'Sign in to withdraw', in: 'Review withdrawal', action: 'Withdraw TAC', note: 'Nothing moves until you sign.' },
      close: { hint: 'Repay everything and take all your TAC back in one step.', out: 'Sign in to close', in: 'Review close', action: 'Close the vault', note: 'If your wallet holds less than you owe, the rest is bought on the market in the same step.' },
    },
  };
  const BACK = {
    redeem: { in: 'Review redeem', action: 'Redeem the lock', note: 'The cBTC is burned on Bitcoin and the BTC unlocks at your address. Nothing moves until you sign.' },
    unlock: { in: 'Review', action: 'Take BTC back', note: 'The BTC goes back to your wallet. The Bitcoin fee is quoted before you sign.' },
    bond: { in: 'Review bond', action: 'Take the bond back', note: 'The wstETH goes back to the wallet that posted it.' },
  };

  for (const k of Object.keys(MARKET)) {
    const m = MARKET[k];
    m.act = $$(`[data-market="${k}"]`).find((n) => !n.classList.contains('bw-pos'));
    m.pos = $(`.bw-pos[data-market="${k}"]`);
    m.mode = 'borrow';
    /* the vault or loan as it stands on chain: this preview reads none, so it starts empty */
    m.now = { coll: 0, debt: 0 };
  }

  const num = (i) => parseFloat(i?.value) || 0;
  const setNum = (i, v) => { if (i) i.value = v > 0 ? String(+v.toPrecision(6)) : ''; };
  const zone = (m, ltv) => (ltv >= m.liq ? 'liq' : ltv >= m.warn ? 'warn' : '');
  function risk(m, ltv) {
    if (!(ltv > 0)) return ['', ''];
    if (ltv > m.max) return ['Over the maximum', 'liq'];
    if (m.red && ltv >= m.red) return ['Open to redemption', 'warn'];
    if (ltv >= m.warn) return ['High risk', 'warn'];
    if (ltv >= m.max * 0.6) return ['Medium risk', ''];
    return ['Low risk', ''];
  }
  const lends = (m) => { const s = $('[data-role="lend"]', m.act); return !s || s.checked; };

  /* which parts of the box each action shows */
  function layout(k) {
    const m = MARKET[k], act = m.act, v = m.mode;
    $$('[data-mode]', act).forEach((x) => (x.hidden = x.dataset.mode !== v));
    $$('[data-show]', act).forEach((x) => (x.hidden = !x.dataset.show.split(' ').includes(v)));
    const ltv = $('[data-role="ltv"]', act);
    ltv.hidden = k === 'btc' ? !(v === 'repay' || (v === 'borrow' && lends(m))) : v === 'close';
    if (k === 'btc') {
      const on = v === 'borrow' && lends(m);
      $('[data-role="debt-f"]', act).hidden = !on;
      $('[data-role="liq"]', act).closest('div').hidden = !(on || v === 'repay');
      const what = $('[data-role="back-what"]', act).dataset.value;
      $$('[data-back]', act).forEach((x) => (x.hidden = !x.dataset.back.split(' ').includes(what)));
    }
    $('[data-role="hint"]', act).textContent = TEXT[k][v].hint;
  }

  /* everything the box and the panel show, from the amounts typed and live prices */
  function sync(k, from) {
    const m = MARKET[k], act = m.act, pos = m.pos, v = m.mode, now = m.now;
    const cIn = $('[data-role="coll"]', act), dIn = $('[data-role="debt"]', act), slide = $('[data-role="ltv-in"]', act);
    const debtId = m.debt(m), sym = T().assets[debtId].sym, pc = T().usdOf(m.coll), pd = T().usdOf(debtId);
    const have = !!(pc && pd);
    const lend = lends(m);
    const nowDebtUsd = now.debt * (pd || 0);

    /* the borrow box can be driven by the slider or a ratio preset */
    if (v === 'borrow') {
      const collUsdT = (now.coll + num(cIn)) * (pc || 0);
      if (from === 'slide' && have) setNum(dIn, Math.max(0, (+slide.value / 1000) * m.max * collUsdT - nowDebtUsd) / pd / (1 + m.fee));
      if (from && from.r && have) setNum(dIn, Math.max(0, collUsdT / from.r - nowDebtUsd) / pd / (1 + m.fee));
    }

    /* what the position becomes after this action */
    let coll = now.coll, debt = now.debt, add = 0, take = 0, pay = 0, borrowed = 0;
    if (v === 'borrow') { add = num(cIn); borrowed = lend ? num(dIn) : 0; coll += add; debt += borrowed * (1 + m.fee); }
    if (v === 'repay') { pay = num($('[data-role="repay"]', act)); debt = Math.max(0, debt - pay); }
    if (v === 'add') { add = num($('[data-role="add"]', act)); coll += add; }
    if (v === 'withdraw') { take = num($('[data-role="take"]', act)); coll = Math.max(0, coll - take); }
    if (v === 'close' || v === 'back') { coll = v === 'close' ? 0 : coll; debt = 0; }
    $$('.fld', act).forEach((f) => T().usdLine(f));

    const collUsd = coll * (pc || 0), debtUsd = debt * (pd || 0);
    const ltv = have && collUsd > 0 ? debtUsd / collUsd : debt > 0 ? Infinity : 0;
    const ltvNow = have && now.coll > 0 ? nowDebtUsd / (now.coll * pc) : 0;

    /* the slider: the fill runs to where the loan stands, on a track that spans 0 to `span` loan to value */
    const span = +$('[data-role="ltv"]', act).dataset.span, lv = isFinite(ltv) ? ltv : span;
    if (from !== 'slide') slide.value = String(Math.round(Math.min(1, lv / m.max) * 1000));
    slide.disabled = !(v === 'borrow' && coll > 0 && have);
    $('[data-role="fill"]', act).style.width = Math.min(100, (lv / span) * 100) + '%';
    $('[data-role="ltv-v"]', act).textContent = isFinite(ltv) ? pct(ltv) : 'No collateral';
    const [rl, rz] = risk(m, lv), r = $('[data-role="risk"]', act);
    r.textContent = rl; r.dataset.z = rz;
    $$('[data-role="ratio"] button, [data-role="share"] button', act).forEach((b) => b.setAttribute('aria-pressed', 'false'));

    /* the most this collateral can borrow, and the most TAC that can leave */
    const maxDebt = have ? Math.max(0, collUsd * m.max - nowDebtUsd) / pd / (1 + m.fee) : 0;
    const mx = $('[data-max]', act);
    mx.textContent = 'Max ' + fmt(maxDebt);
    mx.dataset.v = String(maxDebt);
    const free = now.debt > 0 ? (have ? Math.max(0, now.coll - (nowDebtUsd / m.max) / pc) : 0) : now.coll;

    /* rows under the slider */
    const liqPx = coll > 0 && debtUsd > 0 ? debtUsd / (coll * m.liq) : NaN;
    $('[data-role="liq"]', act).textContent = isFinite(liqPx) ? `${usd(liqPx)}, ${pct(Math.max(0, 1 - liqPx / pc), 0)} below` : 'None';
    const owe = $('[data-role="owe"]', act); if (owe) owe.textContent = `${fmt(now.debt)} ${sym}`;
    if (k === 'btc') {
      const ws = T().usdOf('wsteth');
      $('[data-role="bond"]', act).textContent = add > 0 && ws ? `${fmt((add * pc * 1.5) / ws)} wstETH, refundable` : 'None';
      $('[data-role="mint"]', act).textContent = add > 0 ? `${fmt(add)} cBTC` : 'None';
      $('[data-role="per"]', pos).textContent = have ? `${fmt((pc * m.max) / pd)} cUSD` : loaded ? 'Unavailable here' : 'Loading';
      $('[data-role="locks"]', act).textContent = T().session.in ? 'None yet' : 'Sign in to see them';
    } else {
      $('[data-role="fee"]', act).textContent = borrowed > 0 ? `${fmt(borrowed * m.fee)} ${sym}, once` : '1%, once';
      $('[data-role="get"]', act).textContent = borrowed > 0 ? `${fmt(borrowed)} ${sym}` : 'None';
      $('[data-role="free"]', act).textContent = `${fmt(free)} TAC`;
      $('[data-role="back"]', act).textContent = `${fmt(now.coll)} TAC`;
      $('[data-role="min"]', pos).textContent = `${m.min[debtId]} ${sym}`;
      const sells = $('[data-role="sells"]', pos);
      sells.textContent = `Where ${sym} trades`;
      sells.href = debtId === 'tace' ? '#/defi/market?p=tace-eth' : '#/defi/market?p=tacd-usdc';
    }

    /* the panel: now, and what the loan becomes */
    const z = isFinite(ltv) ? zone(m, ltv) : 'liq';
    const put = (key, text, zz = '') => { const c = $(`[data-k="${key}"]`, pos); if (c) { c.textContent = text; c.dataset.z = zz; } };
    const liqNow = now.coll > 0 && nowDebtUsd > 0 ? nowDebtUsd / (now.coll * m.liq) : NaN;
    put('coll0', `${fmt(now.coll)} ${m.unit}`); put('debt0', `${fmt(now.debt)} ${sym}`);
    put('ltv0', pct(ltvNow)); put('ratio0', ltvNow > 0 ? pct(1 / ltvNow, 0) : 'None'); put('liq0', usd(liqNow));
    put('coll', `${fmt(coll)} ${m.unit}`);
    put('debt', `${fmt(debt)} ${sym}`);
    put('ltv', isFinite(ltv) ? pct(ltv) : 'None', z);
    put('ratio', ltv > 0 && isFinite(ltv) ? pct(1 / ltv, 0) : 'None', z);
    put('liq', usd(liqPx), z);
    if (k === 'tac') {
      put('red0', now.coll > 0 && nowDebtUsd > 0 ? usd(nowDebtUsd / (now.coll * m.red)) : 'None');
      put('red', coll > 0 && debtUsd > 0 ? usd(debtUsd / (coll * m.red)) : 'None', ltv >= m.red ? 'warn' : '');
    }
    /* the gauge: today's price on the right, the liquidation price marked, the room between them */
    const room = isFinite(liqPx) && pc ? Math.max(0, 1 - liqPx / pc) : NaN, w = (x) => Math.max(0, Math.min(100, x * 100)) + '%';
    $('[data-role="room-v"]', pos).textContent = isFinite(room) ? `${pct(room, 0)} fall` : 'None';
    $('[data-role="room-v"]', pos).dataset.z = isFinite(room) ? (room < 0.15 ? 'liq' : room < 0.3 ? 'warn' : '') : '';
    const liqW = isFinite(room) ? 1 - room : 0;
    if (k === 'tac') {
      const redPx = coll > 0 && debtUsd > 0 ? debtUsd / (coll * m.red) : NaN, redW = isFinite(redPx) ? Math.min(1, redPx / pc) : 0;
      $('[data-role="room-red"]', pos).style.width = w(liqW);
      $('[data-role="room-amb"]', pos).style.width = w(Math.max(0, redW - liqW));
      $('[data-role="room-ok"]', pos).style.width = w(1 - Math.max(liqW, redW));
    } else {
      $('[data-role="room-red"]', pos).style.width = w(liqW);
      $('[data-role="room-ok"]', pos).style.width = w(1 - liqW);
    }
    if (!isFinite(room)) $$('.bw-room-bar i', pos).forEach((i) => (i.style.width = '0%'));
    $('[data-role="room-l"]', pos).textContent = isFinite(liqPx) ? `Liquidated at ${usd(liqPx)}` : 'Liquidation price';
    $('[data-role="room-r"]', pos).textContent = pc ? `${m.unit} now ${usd(pc)}` : 'Price now';
    const moved = coll !== now.coll || debt !== now.debt;
    $('[data-role="state"]', pos).textContent = moved ? 'Preview' : now.coll > 0 ? 'Open' : k === 'btc' ? 'No loan yet' : 'No vault yet';
    $('[data-role="px"]', pos).textContent = pc ? `$${T().fmtUsd(pc)} a ${m.unit}` : loaded ? 'Unavailable here' : 'Loading';

    /* the button: what blocks this action, if anything, then the words for it */
    const go = $('.go', act), t = TEXT[k][v], min = m.min[debtId] || 0;
    let idle = '', inT = t.in, act0 = t.action, note = t.note;
    if (v === 'borrow') {
      const need = add > 0 || now.coll > 0;
      idle = !need ? 'Enter an amount'
        : k === 'btc' && add > 0 && add < m.minLock ? `At least ${m.minLock} BTC`
        : !have && lend ? 'Prices unavailable'
        : lend && !(borrowed > 0) ? 'Enter what you borrow'
        : lend && ltv > m.max ? 'Over the maximum'
        : lend && min && debt < min ? `At least ${min} ${sym}` : '';
      if (k === 'btc') {
        const auto = $('[data-role="auto"]', act).dataset.value === 'auto';
        inT = lend ? 'Review loan' : 'Review lock';
        act0 = lend ? 'Lock and borrow' : 'Lock and mint cBTC';
        note = (lend ? 'Three steps: lock on Bitcoin, post the bond, then mint cBTC and borrow.' : 'Three steps: lock on Bitcoin, post the bond, then mint cBTC.')
          + (auto ? ' Once Bitcoin confirms, the rest carries on by itself until you stop it.' : ' Only the lock happens now; come back for each next step.');
      } else {
        inT = add > 0 ? `Deposit ${fmt(add)} TAC and borrow` : `Borrow ${sym}`;
        act0 = inT;
      }
    }
    if (v === 'repay') {
      const all = pay >= now.debt;
      idle = !(now.debt > 0) ? 'No debt to repay' : !(pay > 0) ? 'Enter an amount' : pay > now.debt ? 'More than you owe'
        : !all && min && now.debt - pay < min ? `Repay all or leave ${min} ${sym}` : '';
      if (k === 'tac') { inT = all ? `Repay all ${sym}` : `Repay ${sym}`; act0 = inT; }
    }
    if (v === 'add') idle = !(add > 0) ? 'Enter an amount' : '';
    if (v === 'withdraw') idle = !(now.coll > 0) ? 'Nothing to take out' : !(take > 0) ? 'Enter an amount' : take > free ? (free > 0 ? `At most ${fmt(free)} TAC` : 'Your debt holds all of it') : '';
    if (v === 'close') idle = !(now.coll > 0 || now.debt > 0) ? 'No vault to close' : '';
    if (v === 'back') {
      const b = BACK[$('[data-role="back-what"]', act).dataset.value];
      idle = !(now.coll > 0) ? 'No lock yet' : '';
      inT = b.in; act0 = b.action; note = b.note;
    }
    go.dataset.out = t.out;
    if (inT) go.dataset.in = inT;
    if (act0) go.dataset.action = act0;
    if (note) go.dataset.note = note;
    go.dataset.idle = idle;
    go.classList.toggle('idle', !!idle);
    go.textContent = idle || (T().session.in ? go.dataset.in : go.dataset.out);
  }
  const both = () => { sync('btc'); sync('tac'); };

  /* wiring. Typing is read on the document, after the kit has set the button, so these words win */
  document.addEventListener('input', (e) => {
    for (const k of Object.keys(MARKET)) {
      if (!MARKET[k].act.contains(e.target)) continue;
      if (e.target.matches('[data-role="ltv-in"]')) sync(k, 'slide');
      else if (e.target.matches('.fld-amt')) sync(k, 'type');
    }
  });
  const setPressed = (g, v) => $$('button', g).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
  for (const k of Object.keys(MARKET)) {
    const m = MARKET[k], act = m.act;
    act.addEventListener('click', (e) => {
      const mx = e.target.closest('[data-max]');
      if (mx) { setNum($('[data-role="debt"]', act), +mx.dataset.v * 0.999999); sync(k, 'type'); return; }
      const pt = e.target.closest('[data-part]');
      if (pt) {
        const f = pt.closest('.fld'), i = $('.fld-amt', f), share = +pt.dataset.part;
        const base = i.dataset.role === 'take'
          ? (m.now.debt > 0 ? Math.max(0, m.now.coll - (m.now.debt * T().usdOf(m.debt(m)) / m.max) / T().usdOf(m.coll)) : m.now.coll)
          : m.now.debt;
        setNum(i, base * share);
        sync(k, 'type');
      }
    });
    act.addEventListener('change', (e) => { if (e.target.matches('[data-role="lend"]')) { layout(k); sync(k); } });
    act.addEventListener('tacit:choose', (e) => {
      if (e.target.matches('[data-role="back-what"], [data-role="auto"]')) { layout(k); sync(k); }
    });
    act.addEventListener('tacit:seg', (e) => {
      const g = e.target.closest('[data-role]');
      if (!g) return;
      const v = e.detail.value;
      if (g.dataset.role === 'mode') { m.mode = v; layout(k); sync(k); }
      if (g.dataset.role === 'ratio') { sync(k, { r: +v }); setPressed(g, v); }
      if (g.dataset.role === 'share') {
        $('[data-role="ltv-in"]', act).value = String(Math.round(+v * 1000));
        sync(k, 'slide'); setPressed(g, v);
      }
    });
    /* the debt asset is picked in Borrow or Repay; both boxes follow */
    act.addEventListener('tacit:pick', (e) => {
      $$('[data-role="debt-ab"], [data-role="repay-ab"]', act).forEach((b) => { if (b.dataset.asset !== e.detail.id) T().assetBtn(b, e.detail.id); });
      sync(k);
    });
  }

  document.addEventListener('tacit:prices', () => { loaded = true; both(); });
  document.addEventListener('tacit:session', both);
  document.addEventListener('tacit:view', (e) => { if (e.detail.page === 'borrow') both(); });

  /* the panel's lists and how each market works */
  const steps = (rows) => `<dl class="rows steps">${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
  const OPEN = {
    loans: () => T().dialog('Your loans', T().session.in
      ? `<div class="empty"><b>No locks or loans yet</b><p>Each lock shows its next step here: post the bond, mint cBTC, borrow, repay, take your BTC back. Autopilot can be stopped from here too.</p></div>`
      : `<div class="empty"><b>Sign in to see your loans</b><p>Each lock, its bond, its debt and its liquidation price.</p><button type="button" class="btn btn-ink btn-sm" data-sign>Sign in</button></div>`),
    vault: () => T().dialog('Your vault', T().session.in
      ? `<div class="empty"><b>Nothing deposited yet</b><p>Your collateral, debt, ratio and liquidation price show here once you put up TAC.</p></div>`
      : `<div class="empty"><b>Sign in to see your vault</b><p>Collateral, debt, ratio and liquidation price.</p><button type="button" class="btn btn-ink btn-sm" data-sign>Sign in</button></div>`),
    'how-btc': () => T().dialog('Borrowing against BTC', `
      <p class="dlg-lead">A collateralised debt position: your BTC backs private dollars, and stays at your own address the whole time.</p>
      ${steps([
        ['Lock', 'BTC goes to a Taproot address only you can spend from, 0.0001 BTC at least'],
        ['Bond', 'wstETH worth 1.5x the lock, so spending it would cost more than it gains'],
        ['Mint', 'The pool mints as much cBTC as you locked'],
        ['Borrow', 'cUSD against the cBTC, up to 66.7% of its value, or keep the cBTC as private bitcoin'],
        ['Repay', 'Spend cUSD notes that add up to the amount, at most 4 in one go'],
        ['Take back', 'Redeem the lock by burning its cBTC on Bitcoin, then the bond goes back to the wallet that posted it'],
      ])}
      <p class="dlg-lead">Autopilot can carry the bond, the mint and the loan on after the lock once Bitcoin confirms, and stops whenever you ask. Under 130% collateral, anyone can repay the debt and take the cBTC. Liquidations wait 6 hours after a price feed changes, so a feed glitch cannot liquidate you at once.</p>`),
    'how-tac': () => T().dialog('Borrowing against TAC', `
      <p class="dlg-lead">A vault: put up TAC, borrow TACD (dollars) or TACE (ether). No interest, one 1% fee when you borrow, added to the debt.</p>
      ${steps([
        ['Over 400%', 'Safe from redemption'],
        ['Under 400%', 'Open to redemption: a TACD or TACE holder can swap it for your TAC at its price, and your debt falls by as much. They pay 0.5% to 2%'],
        ['Under 350%', 'No new borrowing, no TAC out'],
        ['Under 200%', 'Auctioned for an hour; only you can bid for the first 30 minutes. Bidders get up to 40% extra TAC'],
      ])}
      <p class="dlg-lead">The price comes from the TAC pools over several hours, so a brief dip does not liquidate you. Lending stops at 0.15% of the depth of the pools where TACD and TACE trade. Fees can rise to 5% to borrow and 2.5% to redeem, and auctions can be paused for up to 12 hours; other changes are announced 2 to 3 days ahead.</p>`),
  };
  page.addEventListener('click', (e) => {
    const b = e.target.closest('[data-open]');
    if (b && OPEN[b.dataset.open]) OPEN[b.dataset.open]();
  });

  const boot = () => { layout('btc'); layout('tac'); both(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

/* ---- tac ---- */
(() => {
  const page = document.querySelector('.page[data-page="tac"]');
  if (!page) return;
  const $ = (s, r = page) => r.querySelector(s);
  const $$ = (s, r = page) => [...r.querySelectorAll(s)];
  const T = () => window.Tacit;
  const TAC = '0xA1313eb9f3A445606D9583bcAc3ebeB56a858279';
  const pressed = (g, v) => $$('button', g).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
  const fmtPx = (v) => '$' + (v >= 1 ? v.toFixed(2) : v.toPrecision(4));
  const goText = (b, out, inn, act) => { b.dataset.out = out; b.dataset.in = inn; if (act) b.dataset.action = act; };
  /* a main button held back for a reason other than an empty amount (the kit handles that one) */
  function gate(go, why) {
    if (why) { go.dataset.idle = why; go.classList.add('idle'); go.textContent = why; return; }
    if (go.dataset.idle) { delete go.dataset.idle; T().refreshGo(); }
  }
  const num = (v) => parseFloat(String(v).replace(/,/g, '')) || 0;
  const plain = (v) => (v >= 1000 ? String(Math.round(v)) : v >= 1 ? String(+v.toFixed(4)) : String(+v.toPrecision(4)));

  /* ---------------- buy and sell: Ethereum pools or the Bitcoin order book, market or limit ---------------- */
  const box = $('[data-role="trade"]');
  const pay = $('[data-role="pay"]', box), get = $('[data-role="get"]', box);
  const payIn = $('.fld-amt', pay.closest('.fld')), getIn = $('.fld-amt', get.closest('.fld'));
  const route = $('[data-role="route"]', box), rests = $('[data-role="rests"]', box);
  const lim = $('[data-role="lim"]', box), slip = $('[data-role="slip"]', box);
  const QUICK = { eth: ['0.05', '0.25', '1'], btc: ['0.001', '0.01'], tac: ['1000', '5000', '20000'] };
  const SLIP = { eth: ['0.5', '1', '3'], btc: ['1', '2', '5', '10', '25'] };
  const REST = {
    eth: [[['1d', '1 day'], ['7d', '7 days'], ['30d', '30 days'], ['gtc', 'Until cancelled']], '7d'],
    btc: [[['1d', '1 day'], ['3d', '3 days'], ['7d', '7 days'], ['30d', '30 days']], '1d'],
  };
  const ROUTE_HINT = {
    best: 'The Precision pool, the Tacit pool or both, whichever pays you more.',
    precision: 'Straight to the Precision pool, where the reference price is set.',
    tacit: 'Through the Tacit pool, Tacit\'s own pool on Ethereum.',
    split: 'Across both pools at once, when that pays more than one alone.',
    private: 'Inside the private pool: no one sees the size or who traded.',
  };
  let sell = false, venue = 'eth', limit = false, restsFor = '', touched = false;
  const slipV = { eth: '0.5', btc: '25' };

  /* the market price of 1 TAC, in ETH or in sats */
  function market() {
    const pt = T().usdOf('tac'), po = T().usdOf(venue === 'btc' ? 'btc' : 'eth');
    return pt && po ? (venue === 'btc' ? (pt / po) * 1e8 : pt / po) : 0;
  }
  function sync() {
    const other = venue === 'btc' ? 'btc' : 'eth', priv = venue === 'eth' && !limit && route.dataset.value === 'private';
    const chain = venue === 'btc' ? 'Bitcoin' : priv ? 'Private pool' : 'Wallet';
    pay.dataset.chain = get.dataset.chain = chain;
    T().assetBtn(pay, sell ? 'tac' : other); T().assetBtn(get, sell ? other : 'tac');
    $('[data-role="quick"]', box).innerHTML = (QUICK[pay.dataset.asset] || []).map((v) => `<button type="button" data-fill="${v}">${Number(v).toLocaleString('en-US')}</button>`).join('');

    /* what this ticket does, in one line */
    $('[data-role="hint"]', box).textContent = venue === 'btc'
      ? limit
        ? sell ? 'Name a price in sats. Your TAC is listed on the Bitcoin order book and stays yours until a buyer pays.' : 'Name a price in sats. Your bid rests on the Bitcoin order book until someone sells at it.'
        : sell ? 'Settles on Bitcoin, peer to peer. You keep your TAC until a buyer pays.' : 'Settles on Bitcoin, peer to peer. No custodian, no wrapped coins.'
      : limit
        ? sell ? 'Name a price. Your TAC rests on the order board until someone buys it at that price.' : 'Name a price. Your ETH rests on the order board until someone sells you TAC at it.'
        : ROUTE_HINT[route.dataset.value] || ROUTE_HINT.best;
    $('[data-role="order-tip"]', box).dataset.tip = venue === 'btc'
      ? 'Market takes the best offers on the Bitcoin order book now. Limit rests on the book at your price, for as long as you pick.'
      : 'Market trades now at the best price across the Ethereum pools. Limit rests on the order board until your price is reached; an expired order stays there until you reclaim it.';

    /* the rows that belong to each mode */
    $('[data-role="route-row"]', box).hidden = venue === 'btc' || limit;
    $('[data-role="slip-row"]', box).hidden = limit;
    slip.innerHTML = SLIP[venue].map((v) => `<button type="button" data-v="${v}" aria-pressed="${v === slipV[venue]}">${v}%</button>`).join('');
    $('[data-role="gas"]', box).textContent = venue === 'btc' ? 'In sats, from your Bitcoin address' : 'Ethereum gas, from your wallet';
    $('[data-role="limit"]', box).hidden = !limit;
    $('[data-role="unit"]', box).textContent = venue === 'btc' ? 'sats per TAC' : 'ETH per TAC';
    $('[data-role="parts-tg"]', box).hidden = venue === 'btc';
    $('[data-role="rests-l"]', box).firstChild.textContent = venue === 'btc' ? 'Order lasts ' : 'Rests ';
    $('[data-role="rests-tip"]', box).dataset.tip = venue === 'btc'
      ? 'How long the order stays on the Bitcoin order book. You can cancel it before then.'
      : 'How long the order waits for its price. Nobody can take it once it expires, and you reclaim what it locked.';
    if (restsFor !== venue) {
      restsFor = venue;
      rests.dataset.title = venue === 'btc' ? 'Order lasts' : 'Rests';
      rests.dataset.choices = JSON.stringify(REST[venue][0]);
      T().setChoice(rests, REST[venue][1]);
    }
    if (limit && !touched) { const m = market(); lim.value = m ? plain(m) : ''; }

    const go = $('.go', box);
    if (limit) goText(go, 'Sign in to place the order', 'Review order', 'Place order');
    else goText(go, sell ? 'Sign in to sell' : 'Sign in to buy', sell ? 'Review sell' : 'Review buy', sell ? 'Sell TAC' : 'Buy TAC');
    quote();
    T().refreshGo();
  }
  function quote() {
    const v = num(payIn.value), m = market(), sym = venue === 'btc' ? 'sats' : 'ETH';
    /* the price chips: the market, then a step better for you each */
    const steps = sell ? [1, 5, 10] : [-1, -5, -10];
    $('[data-role="px-chips"]', box).innerHTML = m
      ? [`<button type="button" data-px="${plain(m)}">Market</button>`, ...steps.map((s) => `<button type="button" data-px="${plain(m * (1 + s / 100))}">${s > 0 ? '+' : '−'}${Math.abs(s)}%</button>`)].join('')
      : '';
    $('[data-role="mkt"]', box).textContent = m ? `Market ${T().fmtNum(m)} ${sym}` : 'Market price live on tacit.finance';

    /* what you get: at the market, or at your price once filled */
    const p = limit ? num(lim.value) : m;
    let out = 0;
    if (v > 0 && p > 0) {
      if (venue === 'btc') out = sell ? (v * p) / 1e8 : (v * 1e8) / p;
      else out = sell ? v * p : v / p;
    }
    getIn.value = out ? plain(out) : '';
    T().usdLine(get.closest('.fld'));
    $('[data-role="rate-row"]', box).hidden = !(v > 0) || limit;
    $('[data-role="rate"]', box).textContent = m ? `1 TAC ≈ ${T().fmtNum(m)} ${sym}` : 'Live on tacit.finance';
    $('[data-role="filled"]', box).textContent = out ? `${T().fmtNum(out)} ${get.dataset.asset === 'tac' ? 'TAC' : venue === 'btc' ? 'BTC' : 'ETH'}` : 'None';
    const vs = $('[data-role="vs"]', box);
    if (p > 0 && m > 0 && limit) {
      const d = (sell ? p / m - 1 : m / p - 1) * 100, a = Math.abs(d);
      vs.textContent = a < 0.05 ? 'At the market' : `${a.toFixed(a < 10 ? 1 : 0)}% ${d > 0 ? 'better' : 'worse'}${d < -0.5 ? ', a market order pays more' : ''}`;
      vs.dataset.z = d < -0.5 ? 'warn' : '';
    } else { vs.textContent = 'None'; vs.dataset.z = ''; }
  }
  box.addEventListener('tacit:flip', () => { location.hash = sell ? '#/tac/buy' : '#/tac/sell'; });
  box.addEventListener('tacit:choose', (e) => { if (e.target === route) sync(); });
  box.addEventListener('tacit:seg', (e) => {
    const seg = e.target;
    if (seg.matches('[data-role="venue"]')) { venue = e.detail.value; touched = false; sync(); }
    else if (seg.matches('[data-role="order"]')) { limit = e.detail.value === 'limit'; touched = false; sync(); }
    else if (seg.matches('[data-role="slip"]')) slipV[venue] = e.detail.value.replace('%', '');
  });
  box.addEventListener('click', (e) => {
    const c = e.target.closest('[data-px]');
    if (c) { lim.value = c.dataset.px; touched = true; quote(); }
  });
  lim.addEventListener('input', () => { lim.value = lim.value.replace(',', '.').replace(/[^\d.]/g, ''); touched = true; quote(); });
  payIn.addEventListener('input', quote);
  document.addEventListener('tacit:prices', quote);

  /* your orders: they live on tacit.finance */
  const ART = '<div class="empty-art" data-ascii="mark" data-ascii-size="7" data-ascii-scale=".95" aria-hidden="true"></div>';
  const OPEN = {
    orders: () => T().dialog('Your orders', T().session.in
      ? `<div class="empty">${ART}<b>Your orders load from tacit.finance</b><p>Limit orders on Ethereum and on the Bitcoin order book, with what has filled. Cancel one any time; an expired one waits for you to reclaim it. This preview has no data feed.</p></div>`
      : `<div class="empty">${ART}<b>Sign in to see your orders</b><p>Limit orders on Ethereum and on the Bitcoin order book, with what has filled.</p><button type="button" class="btn btn-ink btn-sm" data-sign>Sign in</button></div>`),
  };
  page.addEventListener('click', (e) => {
    const b = e.target.closest('[data-open]');
    if (!b || !OPEN[b.dataset.open]) return;
    OPEN[b.dataset.open]();
    window.TacitAscii?.boot?.();
  });

  /* ---------------- bridge TAC, both ways ---------------- */
  const br = $('[data-role="bridge"]');
  const [from, to] = $$('.rp.chain', br), brAb = $('.ab', br), brIn = $('.fld-amt', brAb.closest('.fld'));
  const speedSeg = $('[data-role="speed-seg"]', br), outFrom = $('[data-role="out-from"]', br);
  const other = $('[data-role="other"]', br), otherF = $('[data-role="other-fld"]', br);
  const brRow = (k) => $(`[data-role="${k}"]`, br);
  /* the Bitcoin fee, as tacit.finance works it out (bridge/track.js) */
  const floor = (r) => (r < 1 ? 150 : 500);
  const satsIn = (r) => Math.max(floor(r), Math.ceil(218 * r)) + Math.max(floor(r), Math.ceil(153 * r));
  const satsOut = (r) => Math.ceil(180 * r) + 546 + Math.ceil(154 * r);
  const satsText = (n) => {
    if (!n) return 'In sats';
    const u = T().usdOf('btc');
    return `About ${n.toLocaleString('en-US')} sats${u ? ` ($${(n / 1e8 * u).toFixed(2)})` : ''}`;
  };
  let speed = 'std', bguard = false;
  function bridgeSync() {
    const inbound = from.dataset.value === 'bitcoin';
    if (!inbound) speed = 'std';
    pressed(speedSeg, speed);
    const fast = speed === 'fast', rate = T().px?.()?.satvb;
    brRow('speed').hidden = !inbound;
    brRow('from-row').hidden = inbound;
    brRow('arr-row').hidden = !inbound || fast;
    brRow('arr-txt').hidden = inbound && !fast;
    $('dd', brRow('arr-txt')).textContent = inbound ? 'Private, on Ethereum' : 'At your Bitcoin address';
    brRow('who').hidden = !inbound;
    if (!inbound) { otherF.hidden = true; other.setAttribute('aria-expanded', 'false'); }

    brRow('time').textContent = fast ? 'Minutes' : inbound ? 'About 4 hours' : 'A few hours, at most a day';
    brRow('time-tip').dataset.tip = fast ? 'A provider pays you on Ethereum after 1 to 3 Bitcoin confirmations, then takes what you locked once it lands.'
      : inbound ? '24 Bitcoin confirmations, then the next proof is checked on Ethereum. No multisig, federation or attestors.'
      : 'Burned on Ethereum, which finalizes in about 13 minutes. The next proof covers it, then the Bitcoin step is sent.';
    brRow('btc-fee').textContent = fast ? 'In sats, for your lock' : satsText(rate ? (inbound ? satsIn(rate) : satsOut(rate)) : 0);
    brRow('btc-tip').dataset.tip = inbound
      ? 'Paid from your Bitcoin address, worked out from the Bitcoin fee rate now. Tacit covers the Ethereum side.'
      : 'Tacit\'s relay sends the Bitcoin step and pays its fee while it can. If it cannot when the step is due, you are asked for these sats then.';
    brRow('fee-l').textContent = fast ? 'Provider fee' : 'Relay fee';
    const fee = brRow('fee');
    fee.textContent = fast ? 'From 0.30% + 0.1 TAC' : inbound ? 'None, the relay sends it' : 'Live on tacit.finance';
    fee.classList.toggle('mute', !fast && !inbound);
    const min = fast ? '10 to 1,000 TAC a bridge' : inbound ? '' : 'At least 20 TAC';
    brRow('min-row').hidden = !min; brRow('min').textContent = min;
    brRow('stall-row').hidden = !fast;
    brRow('send-tip').dataset.tip = inbound
      ? fast ? 'Locked on Bitcoin with a time limit, from your Bitcoin address.' : 'On Bitcoin, TAC sits in notes and each note bridges whole. To bridge part of one, split it first in Bitcoin notes.'
      : outFrom.dataset.value === 'wallet' ? 'From your wallet it is made private first, then bridged: two steps.' : 'From your private TAC on Ethereum.';
    brAb.dataset.chain = inbound ? 'Bitcoin' : outFrom.dataset.value === 'wallet' ? 'Wallet' : 'Private pool';
    T().assetBtn(brAb, 'tac');

    const go = $('.go', br);
    go.dataset.note = inbound ? fast ? 'A provider pays you within minutes of your lock confirming.' : 'It cannot be undone once its burn confirms on Bitcoin.' : 'Follow it under Your bridges on the Bridge page.';
    goText(go, 'Sign in to bridge', 'Review bridge');
    T().refreshGo();
    brGate();
  }
  function brGate() {
    const go = $('.go', br), v = num(brIn.value), inbound = from.dataset.value === 'bitcoin';
    gate(go, !(v > 0) ? '' : speed === 'fast' && (v < 10 || v > 1000) ? '10 to 1,000 TAC with Fast' : !inbound && v < 20 ? 'At least 20 TAC to Bitcoin' : '');
  }
  br.addEventListener('tacit:choose', (e) => {
    if (bguard) return;
    const me = e.target, o = me === from ? to : from;
    if (me.classList.contains('chain') && o.dataset.value === me.dataset.value) {
      bguard = true; T().setChoice(o, me.dataset.value === 'bitcoin' ? 'ethereum' : 'bitcoin'); bguard = false;
    }
    bridgeSync();
  });
  br.addEventListener('tacit:seg', (e) => { if (e.target.closest('[data-role="speed-seg"]')) { speed = e.detail.value; bridgeSync(); } });
  other.addEventListener('click', () => {
    otherF.hidden = !otherF.hidden;
    other.setAttribute('aria-expanded', String(!otherF.hidden));
    if (!otherF.hidden) $('.fld-to', otherF).focus();
  });

  /* ---------------- shield TAC, and take it out ---------------- */
  const sh = $('[data-role="shield"]');
  const shAb = $('.ab', sh), into = $('[data-role="into"]', sh), shFrom = $('[data-role="from"]', sh), dest = $('[data-role="dest"]', sh);
  const DEST = {
    chain: [['wallet', 'Your wallet', 'Public TAC, no ETH needed'], ['pool', 'Private pool', 'Stays private, on Ethereum'], ['btc', 'Bitcoin', 'Through the private pool, then the bridge']],
    pool: [['wallet', 'Your wallet', 'Public TAC'], ['btc', 'Bitcoin', 'Through the bridge']],
  };
  let dir = 'in', shGuard = false;
  function shieldSync() {
    const out = dir === 'out', chain = (out ? shFrom : into).dataset.value === 'chain';
    if (out) {
      const list = DEST[shFrom.dataset.value], want = JSON.stringify(list);
      if (dest.dataset.choices !== want) {
        dest.dataset.choices = want;
        shGuard = true; T().setChoice(dest, list.some((c) => c[0] === dest.dataset.value) ? dest.dataset.value : 'wallet'); shGuard = false;
      }
    }
    $('[data-role="amt-l"]', sh).textContent = out ? 'You take out' : 'You shield';
    $$('[data-dir]', sh).forEach((r) => (r.hidden = r.dataset.dir !== dir));
    $('[data-role="gas-row"]', sh).hidden = out || !chain;
    $('[data-role="gas-txt"]', sh).hidden = out || chain;
    $('[data-role="earn-row"]', sh).hidden = out || !chain;
    shAb.dataset.chain = out ? (chain ? 'Tacit chain' : 'Private pool') : 'Wallet';
    T().assetBtn(shAb, 'tac');
    $('[data-role="fee"]', sh).textContent = out ? (chain ? '0.1%, at least 0.002 TAC' : '0.30% to 0.15%') : chain ? 'About 0.02%' : 'None';
    $('[data-role="time"]', sh).textContent = out && dest.dataset.value === 'btc' ? 'A few hours, at most a day' : 'About a minute';
    goText($('.go', sh), out ? 'Sign in to take out' : 'Sign in to shield', 'Review', out ? 'Take out' : 'Shield');
    T().refreshGo();
  }
  sh.addEventListener('tacit:seg', (e) => { if (e.target.closest('[data-role="dir"]')) { dir = e.detail.value; shieldSync(); } });
  sh.addEventListener('tacit:choose', () => { if (!shGuard) shieldSync(); });

  /* ---------------- governance: proposals, delegate, propose ---------------- */
  const gov = $('#gov'), govSeg = $('[data-role="gov"]', gov);
  const govShow = (v) => { pressed(govSeg, v); $$('[data-gov]', gov).forEach((p) => (p.hidden = p.dataset.gov !== v)); govGate(); };
  const EMPTY = { open: 'Open proposals load from tacit.finance', tally: 'Proposals waiting for a tally load from tacit.finance', closed: 'Past proposals and their results load from tacit.finance', all: 'Every proposal loads from tacit.finance' };
  gov.addEventListener('tacit:seg', (e) => {
    if (e.target.closest('[data-role="gov"]')) govShow(e.detail.value);
    if (e.target.closest('[data-role="gfilter"]')) $('[data-role="gempty"]', gov).textContent = EMPTY[e.detail.value] || EMPTY.open;
  });

  /* the ballot: Yes and No, with room for more of each, and Abstain always there */
  const prop = $('[data-role="propose"]', gov), optsEl = $('[data-role="opts"]', prop), dg = $('[data-gov="delegate"]', gov);
  const opts = { yes: [''], no: [''] }, MAX_OPTS = 7;
  function drawOpts() {
    const side = (k) => {
      const l = k === 'yes' ? 'Yes' : 'No', many = opts[k].length > 1;
      return opts[k].map((v, i) => `<div class="fld sm"><div class="fld-top"><span class="fld-l">${l}${many ? ' ' + (i + 1) : ''}</span>${many ? `<button type="button" class="lnk" data-del="${k}:${i}">Remove</button>` : ''}</div>
        <input class="fld-txt" data-opt="${k}:${i}" maxlength="${78 - l.length}" value="${T().esc(v)}" placeholder="${many ? `What this ${l} means` : `Plain ${l}, or say which`}" aria-label="${l} option${many ? ' ' + (i + 1) : ''}"></div>`).join('');
    };
    optsEl.innerHTML = side('yes') + side('no')
      + '<div class="fld sm tac-abs"><div class="fld-top"><span class="fld-l">Abstain</span><span>Always there</span></div><p class="tac-abs-t">Counts toward the quorum, never for a side.</p></div>';
    const n = opts.yes.length + opts.no.length;
    $$('[data-add]', prop).forEach((b) => (b.hidden = n >= MAX_OPTS));
    $('[data-role="opt-n"]', prop).textContent = `${n} of ${MAX_OPTS} options`;
    govGate();
  }
  prop.addEventListener('click', (e) => {
    const a = e.target.closest('[data-add]'), d = e.target.closest('[data-del]');
    if (a && opts.yes.length + opts.no.length < MAX_OPTS) { opts[a.dataset.add].push(''); drawOpts(); $$(`[data-opt^="${a.dataset.add}:"]`, prop).pop()?.focus(); }
    if (d) { const [k, i] = d.dataset.del.split(':'); opts[k].splice(+i, 1); drawOpts(); }
  });
  prop.addEventListener('input', (e) => {
    const o = e.target.closest('[data-opt]');
    if (o) { const [k, i] = o.dataset.opt.split(':'); opts[k][+i] = o.value; return; }
    const c = e.target.closest('.fld')?.querySelector('[data-count]');
    if (c) c.textContent = `${e.target.value.length.toLocaleString('en-US')} of ${Number(c.dataset.count).toLocaleString('en-US')}`;
  });
  /* the two buttons say what is missing first */
  function govGate() {
    const title = $('input.fld-txt', prop).value.trim();
    const words = [...opts.yes.map((v) => 'Yes: ' + v.trim()), ...opts.no.map((v) => 'No: ' + v.trim())];
    const dup = new Set(words).size !== words.length;
    const blank = ['yes', 'no'].find((k) => opts[k].length > 1 && opts[k].some((v) => !v.trim()));
    if (!prop.hidden) gate($('.go', prop), !title ? 'Add a title' : blank ? `Say what each ${blank === 'yes' ? 'Yes' : 'No'} means` : dup ? 'Give each option its own words' : '');
    if (!dg.hidden) gate($('.go', dg), $('.fld-to', dg).value.trim() ? '' : 'Enter an address or name');
  }

  /* ---------------- the chart: public pool candles, drawn in glyphs ---------------- */
  const wrap = $('[data-role="chart"]'), cv = $('[data-role="cv"]'), art = $('[data-role="art"]');
  const TF = { '1d': ['hour', 1, 24], '1w': ['hour', 4, 42], '1m': ['day', 1, 30], '3m': ['day', 1, 90], all: ['day', 1, 400] };
  const LABEL = { '1d': '24 hours', '1w': '7 days', '1m': '30 days', '3m': '90 days', all: 'since listing' };
  const cache = {};
  let range = '1w', pts = null, px = null;
  function load(r) {
    if (cache[r]) return cache[r];
    cache[r] = T().prices().then((p) => {
      const pair = p.tacPair;
      if (!pair) return null;
      const net = pair.chainId === 'ethereum' ? 'eth' : pair.chainId, [tf, ag, n] = TF[r];
      return fetch(`https://api.geckoterminal.com/api/v2/networks/${net}/pools/${pair.pairAddress}/ohlcv/${tf}?aggregate=${ag}&limit=${n}&currency=usd&token=${TAC}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((j) => (j?.data?.attributes?.ohlcv_list || []).map((c) => [c[0] * 1000, +c[4]]).filter((c) => c[1] > 0).reverse());
    }).catch(() => null);
    return cache[r];
  }
  function head(v, when) {
    $('[data-role="px"]').textContent = v ? fmtPx(v) : px ? (px.tac ? fmtPx(px.tac) : 'Unavailable here') : 'Loading';
    const ch = $('[data-role="ch"]');
    let c = null, lab = '';
    if (pts && pts.length > 1) { c = ((v || pts.at(-1)[1]) / pts[0][1] - 1) * 100; lab = LABEL[range]; }
    else if (px?.tacPair?.priceChange?.h24 != null) { c = +px.tacPair.priceChange.h24; lab = '24 hours'; }
    ch.textContent = c == null ? '' : `${c >= 0 ? '+' : ''}${c.toFixed(2)}% ${lab}`;
    ch.dataset.z = c == null ? '' : c >= 0 ? 'up' : 'down';
    $('[data-role="when"]').textContent = when || '';
  }
  function draw() {
    const W = wrap.clientWidth, H = wrap.clientHeight;
    if (!pts || pts.length < 2 || !W) { cv.hidden = true; art.hidden = false; $('[data-role="hi"]').textContent = $('[data-role="lo"]').textContent = ''; return; }
    art.hidden = true; cv.hidden = false;
    const dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const x = cv.getContext('2d'), css = getComputedStyle(page), vals = pts.map((p) => p[1]);
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    const size = W < 520 ? 10 : 11;
    x.font = `${size}px "IBM Plex Mono", ui-monospace, monospace`; x.textBaseline = 'top';
    const cw = x.measureText('M').width, chh = Math.round(size * 1.4);
    const cols = Math.floor(W / cw), rows = Math.floor(H / chh);
    const lo = Math.min(...vals), hi = Math.max(...vals), n = pts.length;
    /* the price at any column, read between candles */
    const at = (c) => { const f = (c / (cols - 1)) * (n - 1), i = Math.floor(f), k = f - i; return vals[i] + ((vals[Math.min(n - 1, i + 1)] - vals[i]) * k); };
    const rowOf = (v) => Math.round(1 + (1 - (v - lo) / (hi - lo || 1)) * (rows - 4));
    const R = Array.from({ length: cols }, (_, c) => rowOf(at(c)));
    const ink = css.getPropertyValue('--ink').trim(), mute = css.getPropertyValue('--ink-3').trim(), sig = css.getPropertyValue('--signal').trim();
    const hot = Math.max(1, Math.round(cols * 0.08));
    for (let c = 0; c < cols; c++) {
      const r = R[c], prev = R[c - 1] ?? r, next = R[c + 1] ?? r;
      /* the fill: a hatch that thins out toward the floor */
      x.fillStyle = mute;
      for (let y = r + 1; y < rows; y++) { x.globalAlpha = 0.42 * (1 - (y - r) / (rows - r + 2)); x.fillText((c + y) % 2 ? '/' : '\\', c * cw, y * chh); }
      /* the line: its glyph follows the slope, and a steep step is filled in */
      x.globalAlpha = 1; x.fillStyle = c >= cols - hot ? sig : ink;
      const ch = next < r ? '/' : next > r ? '\\' : prev < r ? '\\' : prev > r ? '/' : '-';
      x.fillText(ch, c * cw, r * chh);
      for (let y = Math.min(r, prev) + 1; y < Math.max(r, prev); y++) x.fillText('|', c * cw, y * chh);
    }
    x.globalAlpha = 1;
    $('[data-role="hi"]').textContent = 'High ' + fmtPx(hi);
    $('[data-role="lo"]').textContent = 'Low ' + fmtPx(lo);
  }
  function show(r) {
    range = r;
    pressed($('[data-role="range"]'), r);
    load(r).then((list) => { if (range !== r) return; pts = list && list.length > 1 ? list : null; draw(); head(); });
  }
  $('[data-role="range"]').addEventListener('tacit:seg', (e) => show(e.detail.value));
  wrap.addEventListener('pointermove', (e) => {
    if (!pts || cv.hidden) return;
    const r = wrap.getBoundingClientRect(), i = Math.max(0, Math.min(pts.length - 1, Math.round(((e.clientX - r.left) / r.width) * (pts.length - 1))));
    const xl = $('[data-role="x"]');
    xl.hidden = false; xl.style.left = (i / (pts.length - 1)) * 100 + '%';
    const d = new Date(pts[i][0]);
    head(pts[i][1], d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + (TF[range][0] === 'hour' ? ', ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : ''));
  });
  wrap.addEventListener('pointerleave', () => { $('[data-role="x"]').hidden = true; head(); });
  new ResizeObserver(() => { if (!page.hidden) draw(); }).observe(wrap);
  document.addEventListener('tacit:theme', () => requestAnimationFrame(draw));

  document.addEventListener('tacit:prices', (e) => {
    px = e.detail;
    const ps = px.tacPairs || [], sum = (f) => ps.reduce((s, p) => s + (f(p) || 0), 0);
    $('[data-role="fdv"]').textContent = px.tac ? '$' + T().fmtUsd(px.tac * 21e6) : 'None';
    $('[data-role="liqd"]').textContent = ps.length ? '$' + T().fmtUsd(sum((p) => p.liquidity?.usd)) : 'None';
    $('[data-role="vol"]').textContent = ps.length ? '$' + T().fmtUsd(sum((p) => p.volume?.h24)) : 'None';
    head();
    if (limit && !touched) sync();
    bridgeSync();
  });

  /* the kit redraws every main button on input and on sign in: hold back the ones still missing something */
  document.addEventListener('input', (e) => {
    if (!page.contains(e.target)) return;
    if (br.contains(e.target)) brGate();
    if (gov.contains(e.target)) govGate();
  });
  document.addEventListener('tacit:session', () => requestAnimationFrame(() => { brGate(); govGate(); }));

  /* ---------------- views: buy, sell, bridge, shield; vote, delegate and propose open the governance box ---------------- */
  let first = true;
  document.addEventListener('tacit:view', (e) => {
    const { page: pk, view, q } = e.detail;
    if (pk !== 'tac') return;
    if (first) { first = false; show(range); }
    else requestAnimationFrame(draw);
    if (view === 'buy' || view === 'sell') {
      sell = view === 'sell';
      const v = q && q.get('venue');
      if (v === 'btc' || v === 'eth') { venue = v; pressed($('[data-role="venue"]', box), venue); }
      sync();
    }
    if (view === 'bridge' && q) {
      bguard = true;
      if (q.get('dir') === 'out') { T().setChoice(from, 'ethereum'); T().setChoice(to, 'bitcoin'); }
      if (q.get('speed') === 'fast') { T().setChoice(from, 'bitcoin'); T().setChoice(to, 'ethereum'); speed = 'fast'; }
      bguard = false;
      bridgeSync();
    }
    if (['vote', 'delegate', 'propose'].includes(view)) {
      govShow(view);
      requestAnimationFrame(() => gov.scrollIntoView({ block: 'start' }));
    } else if (e.detail.parts[1] && innerWidth <= 1000) requestAnimationFrame(() => $('#tac-act').scrollIntoView({ block: 'start' }));
  });

  const boot = () => {
    T().setChoice(from, 'bitcoin'); T().setChoice(to, 'ethereum');
    sync(); bridgeSync(); shieldSync(); drawOpts();
  };
  if (window.Tacit) boot(); else document.addEventListener('DOMContentLoaded', boot);
})();

/* ---- etch ---- */
(() => {
  const page = document.querySelector('.page[data-page="etch"]');
  if (!page) return;
  const $ = (s, r = page) => r.querySelector(s);
  const $$ = (s, r = page) => [...r.querySelectorAll(s)];
  const v = $('[data-role="create"]');
  /* the decimals each chain offers, and the one picked first (tacit.finance etch/app.js) */
  const DEC = { bitcoin: [[0, 2, 6, 8], 8], ethereum: [[0, 6, 8, 18], 18] };
  let chain = 'bitcoin';

  function decimals() {
    const [list, def] = DEC[chain];
    $('[data-role="dec"]', v).innerHTML = list.map((d) => `<button type="button" data-v="${d}" aria-pressed="${d === def}">${d}</button>`).join('');
  }
  function sync() {
    $$('[data-on]', v).forEach((r) => (r.hidden = r.dataset.on !== chain));
    decimals();
  }
  v.addEventListener('tacit:seg', (e) => {
    if (e.target.closest('[data-role="chain"]')) { chain = e.detail.value; sync(); }
  });

  /* counters on the ticker and the description */
  const tk = $('[data-role="tk"]', v), ds = $('[data-role="ds"]', v);
  tk.addEventListener('input', () => {
    tk.value = tk.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    $('[data-role="tk-n"]', v).textContent = `${tk.value.length} of 8`;
  });
  ds.addEventListener('input', () => { $('[data-role="ds-n"]', v).textContent = `${ds.value.length} of 500`; });

  /* name, logo and more: folded until asked for */
  const more = $('[data-role="more"]', v), extra = $('[data-role="extra"]', v);
  more.addEventListener('click', () => {
    const open = extra.hidden;
    extra.hidden = !open;
    more.setAttribute('aria-expanded', String(open));
  });

  /* the logo stays in this browser: only its name shows */
  const lg = $('[data-role="lg"]', v), lgN = $('[data-role="lg-n"]', v), lgX = $('[data-role="lg-x"]', v);
  lg.addEventListener('change', () => {
    const f = lg.files && lg.files[0];
    if (f && (!/^image\/(png|jpeg|webp)$/.test(f.type) || f.size > 2 * 1024 * 1024)) {
      lg.value = '';
      window.Tacit?.toast('A PNG, JPEG or WebP image, up to 2 MB');
      return;
    }
    lgN.textContent = f ? f.name : 'No image';
    lgX.hidden = !f;
  });
  lgX.addEventListener('click', () => { lg.value = ''; lgN.textContent = 'No image'; lgX.hidden = true; });

  /* discover: the line under the search follows the chain */
  const fv = $('[data-role="find"]');
  fv.addEventListener('tacit:seg', (e) => {
    if (!e.target.closest('[data-role="fchain"]')) return;
    $('[data-role="find-p"]', fv).textContent = e.detail.value === 'bitcoin'
      ? 'Every asset etched on Bitcoin, newest first, with its supply when it is published.'
      : 'Every token made on Ethereum through Tacit, newest first, with its supply.';
  });

  sync();
})();

/* ---- addresses ---- */
(() => {
  const page = document.querySelector('.page[data-page="addresses"]');
  if (!page) return;
  const T = () => window.Tacit;
  const $ = (s, r = page) => r.querySelector(s);
  const $$ = (s, r = page) => [...r.querySelectorAll(s)];
  const shop = $('[data-role="shop"]');

  /* addresses or NFTs: one part shows, and the line under the box follows */
  shop.addEventListener('tacit:seg', (e) => {
    const seg = e.target.closest('.seg');
    if (seg && seg.dataset.role === 'kind') {
      $$('[data-kind]', shop).forEach((p) => (p.hidden = p.dataset.kind !== e.detail.value));
      $('[data-kind-sub]', shop).hidden = e.detail.value !== 'nft';
    }
    if (seg && seg.dataset.role === 'what') {
      $$('[data-what]', shop).forEach((f) => (f.hidden = f.dataset.what !== e.detail.value));
    }
  });

  /* deploy to an address you own: folded until asked for */
  const dOpen = $('[data-role="deploy-open"]', shop), dBox = $('[data-role="deploy"]', shop);
  dOpen.addEventListener('click', () => {
    const open = dBox.hidden;
    dBox.hidden = !open;
    dOpen.setAttribute('aria-expanded', String(open));
  });

  /* FACE: what an ETH amount buys at 5% under the market, with as many Z */
  const face = $('[data-role="face"]');
  const [payIn, getIn] = $$('.fld-amt', face);
  function quote() {
    const n = parseFloat(payIn.value.replace(/,/g, '')), eth = T()?.usdOf('eth'), tac = T()?.usdOf('tac');
    getIn.value = n > 0 && eth && tac ? T().fmtNum((n * eth) / (tac * 0.95)) : '';
  }
  payIn.addEventListener('input', quote);
  document.addEventListener('tacit:prices', quote);

  const art = '<div class="empty-art" data-ascii="mark" data-ascii-size="7" aria-hidden="true"></div>';
  const signed = () => T().session.in;
  const signBox = (what, why) => `<div class="empty">${art}<b>Sign in to ${what}</b><p>${why}</p><button type="button" class="btn btn-ink btn-sm" data-sign>Sign in</button></div>`;
  const days = (list, def) => `<span class="seg opts">${list.map((d) => `<button type="button" data-v="${d}" aria-pressed="${d === def}">${d} ${d === 1 ? 'day' : 'days'}</button>`).join('')}</span>`;

  const OPEN = {
    sell: () => T().dialog('Sell a card', signed()
      ? `<p class="small dlg-lead">List a card you hold at a price in TAC, in ETH, or both. Buyers can pay privately from tETH.</p>
        <div class="fld sm"><div class="fld-top"><span class="fld-l">Card</span></div><p class="small mute">Your cards from the listed collections show here once your wallet is read.</p></div>
        <div class="fields-2">
          <div class="fld sm"><div class="fld-top"><span class="fld-l">Price in TAC</span></div><input class="fld-txt" inputmode="decimal" placeholder="0" aria-label="Price in TAC"></div>
          <div class="fld sm"><div class="fld-top"><span class="fld-l">Price in ETH</span></div><input class="fld-txt" inputmode="decimal" placeholder="0" aria-label="Price in ETH"></div>
        </div>
        <dl class="rows">
          <div><dt>Listed for</dt><dd>${days([1, 3, 7, 30], 3)}</dd></div>
          <div><dt>Fee on a sale</dt><dd>1%</dd></div>
        </dl>
        <button type="button" class="btn btn-ink" data-close>List it</button>
        <p class="micro dlg-foot">Only the wallet that listed a card can take it off sale.</p>`
      : signBox('sell a card', 'List a card you hold for 1, 3, 7 or 30 days. The shop keeps 1% of a sale.')),
    mine: () => T().dialog('Your cards', signed()
      ? `<div class="empty">${art}<b>No cards yet</b><p>Cards you hold from the listed collections show here, with what is on sale and any offer made for them.</p></div>`
      : signBox('see your cards', 'What you hold, what you have listed and the offers made for them.')),
    ask: () => T().dialog('Ask for a collection', signed()
      ? `<p class="small dlg-lead">Name a collection on Ethereum. The shop's owner has 90 days to decide; if nothing happens by then, you take the fee back yourself.</p>
        <div class="fld sm"><div class="fld-top"><span class="fld-l">Collection</span></div><input class="fld-to" placeholder="0x... its contract on Ethereum" spellcheck="false" aria-label="Collection contract"></div>
        <dl class="rows"><div><dt>Fee <button type="button" class="qi" aria-label="About the fee" data-tip="Paid in TAC with the request. It comes back after 90 days if the request is not answered."></button></dt><dd>1,000 TAC</dd></div></dl>
        <button type="button" class="btn btn-ink" data-close>Ask for it</button>
        <p class="micro dlg-foot">It has to be an ERC-721 collection that is not listed yet.</p>`
      : signBox('ask for a collection', 'A request costs 1,000 TAC, returned after 90 days if it is not answered.')),
    board: () => T().dialog('Leaderboard', `<p class="small dlg-lead">The 50 biggest buyers in the FACE sale. The first one when it ends wins the address.</p>
      <div class="empty">${art}<b>Live on tacit.finance</b><p>Each buyer, what they spent in ETH and the TAC they get.</p></div>`),
    claim: () => T().dialog('Your buys', signed()
      ? `<div class="empty">${art}<b>No buys yet</b><p>Your TAC and Z from the FACE sale show here, with the date they unlock and a way to claim them.</p></div>`
      : signBox('see your buys', 'What you bought in the FACE sale, when it unlocks, and the claim.')),
  };
  page.addEventListener('click', (e) => {
    const b = e.target.closest('[data-open]');
    if (!b || !OPEN[b.dataset.open]) return;
    OPEN[b.dataset.open]();
    window.TacitAscii?.boot?.();
  });
})();

/* ---- build ---- */
(() => {
  const page = document.querySelector('.page[data-page="build"]');
  if (!page) return;
  const T = () => window.Tacit;
  const $ = (s, r = page) => r.querySelector(s);
  const $$ = (s, r = page) => [...r.querySelectorAll(s)];

  /* prove, relay, bitcoin: one view, three parts, each with its own address (#/build/relay, #/build/bitcoin) */
  const pv = $('[data-role="pv"]');
  const proveTab = $('a[data-view="prove"]');
  function part(name) {
    $$('[data-pv]', pv).forEach((p) => (p.hidden = p.dataset.pv !== name));
    $$('[data-role="pv-seg"] button', pv).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === name)));
  }
  pv.addEventListener('tacit:seg', (e) => {
    const seg = e.target.closest('.seg');
    if (seg?.dataset.role === 'pv-seg') {
      part(e.detail.value);
      history.replaceState(null, '', '#/build/' + e.detail.value);
      proveTab.setAttribute('aria-current', 'page');
    }
    if (seg?.dataset.role === 'os') {
      $$('[data-os]', pv).forEach((el) => (el.hidden = el.dataset.os !== e.detail.value));
    }
  });
  document.addEventListener('tacit:view', (e) => {
    if (e.detail.page !== 'build') return;
    const v = e.detail.view;
    if (v === 'prove' || v === 'relay' || v === 'bitcoin') { part(v); proveTab.setAttribute('aria-current', 'page'); }
  });

  /* the setup lines carry the address TAC is paid to */
  const pay = $('[data-role="pay"]', pv);
  const lines = [[$('[data-role="cmd"]', pv), 'https://tacit.finance/prove.sh'], [$('[data-role="gpu-cmd"]', pv), 'https://tacit.finance/prove-gpu.sh']];
  function setLines() {
    const a = pay.value.trim();
    const to = /^0x[0-9a-fA-F]{40}$/.test(a) ? a : '0xYourAddress';
    lines.forEach(([el, url]) => {
      const line = `curl -fsSL ${url} | sh -s -- ${to}`;
      el.dataset.copy = line;
      const code = el.querySelector('code');
      if (code) code.textContent = line;
    });
  }
  pay.addEventListener('input', setLines);

  $('[data-role="start"]', pv).addEventListener('click', () => {
    const line = $('[data-role="cmd"]', pv).dataset.copy;
    navigator.clipboard?.writeText(line).then(() => T().toast('Setup line copied. Paste it in Terminal.'), () => T().toast('Copy the line above'));
  });
  $('[data-role="send-page"]', pv).addEventListener('click', () => {
    const url = location.href;
    if (navigator.share) navigator.share({ title: 'Prove on Tacit', url }).catch(() => {});
    else navigator.clipboard?.writeText(url).then(() => T().toast('Link copied'), () => {});
  });

  /* cores for mining between proofs, from what this browser reports */
  const max = Math.max(1, navigator.hardwareConcurrency || 1);
  let cores = Math.max(1, Math.floor(max / 2));
  const coresEl = $('[data-role="cores"]', pv);
  const paintCores = () => {
    coresEl.textContent = `${cores} of ${max} ${max === 1 ? 'core' : 'cores'}`;
    $('[data-role="core-less"]', pv).disabled = cores <= 1;
    $('[data-role="core-more"]', pv).disabled = cores >= max;
  };
  $('[data-role="core-less"]', pv).addEventListener('click', () => { cores = Math.max(1, cores - 1); paintCores(); });
  $('[data-role="core-more"]', pv).addEventListener('click', () => { cores = Math.min(max, cores + 1); paintCores(); });
  paintCores();

  /* actions that need a wallet, and the small dialogs */
  const art = '<div class="empty-art" data-ascii="mark" data-ascii-size="7" aria-hidden="true"></div>';
  const signBox = (why) => `<div class="empty">${art}<b>Sign in first</b><p>${why}</p><button type="button" class="btn btn-ink btn-sm" data-sign>Sign in</button></div>`;
  const OPEN = {
    settle: () => T().dialog('Send a waiting settle', T().session.in
      ? `<p class="small dlg-lead">The board of proved settles is read on tacit.finance. Each one pays its fee to the wallet that sends it.</p><dl class="rows"><div><dt>You pay</dt><dd>The network fee</dd></div><div><dt>You get</dt><dd>The settle's fee</dd></div></dl><button type="button" class="btn btn-ink" data-close>Send one</button>`
      : signBox('A settle is sent from your own wallet, and its fee is paid to it.')),
    advance: () => T().dialog('Advance the header relay', T().session.in
      ? `<p class="small dlg-lead">Bitcoin's newest block headers go to the relay on Ethereum, which checks each one's proof of work.</p><dl class="rows"><div><dt>Headers</dt><dd>Up to 40 a transaction</dd></div><div><dt>You pay</dt><dd>The network fee only</dd></div><div><dt>How far behind</dt><dd class="mute">Live on tacit.finance</dd></div></dl><button type="button" class="btn btn-ink" data-close>Advance the relay</button>`
      : signBox('The relay moves from your own wallet, and you pay only the network fee.')),
    proof: () => T().dialog('Submit a proof', T().session.in
      ? `<p class="small dlg-lead">Any wallet can land a proof that is still waiting. Each covers one batch of Bitcoin blocks.</p><dl class="rows"><div><dt>You pay</dt><dd>The network fee only</dd></div><div><dt>Waiting now</dt><dd class="mute">Live on tacit.finance</dd></div></dl><button type="button" class="btn btn-ink" data-close>Submit the proof</button>`
      : signBox('A proof lands from your own wallet, and you pay only the network fee.')),
    'how-tasks': () => T().dialog('How a task pays', `<p class="small dlg-lead">Each step is paid to the account that sends it: send all or some, and leave the rest to others.</p>
      <dl class="rows">
        <div><dt>Network fees</dt><dd>Repaid in TAC, with a tip</dd></div>
        <div><dt>Credited</dt><dd>Twelve blocks after the step</dd></div>
        <div><dt>Claimed</dt><dd>With the daily rewards</dd></div>
      </dl>
      <p class="micro dlg-foot">Before anything is sent, each transaction is checked against the job's plan in your browser.</p>`),
    key: () => T().dialog('The Praxis key', `<p class="small dlg-lead">Three files, sealed from the last contribution. Check each against its sha256 before you use it.</p>
      <div class="list">
        <div class="li"><div class="who"><div><b>groth16_pk.bin</b><small>The proving key</small></div></div><span class="li-v">5.86 GB</span></div>
        <div class="li"><div class="who"><div><b>groth16_vk.bin</b><small>The verifying key. Its sha256 is the verifier hash.</small></div></div><span class="li-v">492 bytes</span></div>
        <div class="li"><div class="who"><div><b>Groth16Verifier.sol</b><small>The proof check for that key</small></div></div><span class="li-v">27 KB</span></div>
      </div>
      <dl class="rows">
        <div><dt>Proving key sha256</dt><dd><button type="button" class="addr" data-copy="34fe3a555fe2f34b6fa586312578164f437a23ccb7f7d36da320cbd786da183a" title="Copy"><span>34fe3a555fe2f34b6fa586312578164f437a23ccb7f7d36da320cbd7</span><span>86da183a</span></button></dd></div>
        <div><dt>Verifier hash</dt><dd><button type="button" class="addr" data-copy="37a970087109bf93d0aa5abb39ad925e967e977553713fad35923e9dc67a6654" title="Copy"><span>37a970087109bf93d0aa5abb39ad925e967e977553713fad35923e9d</span><span>c67a6654</span></button></dd></div>
      </dl>
      <p class="micro dlg-foot">Downloads and every file the key was built from are on tacit.finance.</p>`),
  };
  page.addEventListener('click', (e) => {
    const b = e.target.closest('[data-open]');
    if (b && OPEN[b.dataset.open]) { OPEN[b.dataset.open](); window.TacitAscii?.boot?.(); return; }
    const j = e.target.closest('[data-job]');
    if (!j) return;
    const done = j.hasAttribute('data-done');
    T().dialog(j.dataset.job, `<p class="small dlg-lead">${T().esc(j.querySelector('small').textContent)}</p>
      <dl class="rows">
        <div><dt>State</dt><dd${done ? '' : ' class="mute"'}>${done ? 'Done' : 'Live on tacit.finance'}</dd></div>
        <div><dt>Network fees</dt><dd>Repaid in TAC, with a tip</dd></div>
        <div><dt>Paid to</dt><dd>The account that sends each step</dd></div>
      </dl>
      ${done ? '' : T().session.in ? '<button type="button" class="btn btn-ink" data-close>Send this step</button>' : '<button type="button" class="btn btn-ink" data-sign>Sign in to send a step</button>'}`);
  });

  /* praxis: the search stays honest about where the wall is read */
  const find = $('[data-role="find"]');
  find.addEventListener('input', () => { $('[data-role="find-note"]').hidden = !find.value.trim(); });

  /* crowd */
  const v = $('[data-role="crowd"]');
  v.addEventListener('tacit:choose', (e) => {
    const eco = e.detail.value === 'ecosystem';
    v.querySelector('[data-list="ecosystem"]').hidden = !eco;
    v.querySelector('[data-list="other"]').hidden = eco;
  });
})();

/* ---- assets ---- */
(() => {
  const page = document.querySelector('.page[data-page="assets"]');
  if (!page) return;
  const q = page.querySelector('[data-role="q"]');
  const rows = [...page.querySelectorAll('[data-role="list"] [data-q]')];
  const farms = [...page.querySelectorAll('[data-role="farms"] [data-q]')];
  q.addEventListener('input', () => {
    const t = q.value.trim().toLowerCase();
    const show = (r) => { const on = !t || r.dataset.q.includes(t) || r.textContent.toLowerCase().includes(t); r.hidden = !on; return on; };
    const a = rows.filter(show).length, f = farms.filter(show).length;
    page.querySelector('[data-role="farms-h"]').hidden = f === 0;
    page.querySelector('[data-role="none"]').hidden = a + f > 0;
  });
})();

/* ---- help ---- */
(() => {
  const page = document.querySelector('.page[data-page="help"]');
  if (!page) return;
  const $ = (s) => page.querySelector(s);
  const q = $('[data-role="q"]'), ask = $('[data-role="ask"]'), out = $('[data-role="out"]');
  const sync = () => {
    $('[data-role="n"]').textContent = `${q.value.length} of 500`;
    ask.disabled = !q.value.trim();
  };
  q.addEventListener('input', sync);
  $('[data-role="eg"]').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    q.value = b.textContent.trim();
    sync();
    q.focus();
  });
  ask.addEventListener('click', () => {
    const t = q.value.trim();
    if (!t) return;
    $('[data-role="you"]').textContent = t;
    out.hidden = false;
    window.TacitAscii?.boot?.();
  });
})();
