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
