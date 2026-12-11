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
