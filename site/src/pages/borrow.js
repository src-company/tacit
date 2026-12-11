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
