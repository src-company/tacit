/* Tacit app shell: one page for the landing and every app page.
   - Router: '#/' or no hash is the landing; '#/<page>/<view>' shows <section class="page" data-page="<page>">
     and inside it the [data-view] whose name matches (or the page's data-default-view).
   - Nav: dropdown menus built from MENU, each with an ASCII drawing of the hovered item.
   - Kit (window.Tacit): assets, prices, session, dialogs, toast, and the behaviours of the boxes, fields and row picks. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------------- the map of the app ---------------- */
  const MENU = [
    { key: 'portfolio', label: 'Portfolio', href: '#/portfolio', art: 'portfolio' },
    { key: 'swap', label: 'Swap', href: '#/swap', art: 'defi' },
    { key: 'shield', label: 'Shield', href: '#/shield', art: 'lock' },
    { key: 'bridge', label: 'Bridge', href: '#/bridge', art: 'bridge' },
    { key: 'defi', label: 'DeFi', href: '#/defi', art: 'farm', pages: ['defi', 'borrow'], groups: [
      ['Liquidity providing', [['#/defi/farm', 'Farms', 'Six farms that pay TAC every second', 'farm'], ['#/defi/market', 'Borrow markets', 'Liquidity for TACE and TACD', 'borrow'], ['#/defi/lp', 'Swap fees', 'A private pool of any token', 'defi'], ['#/defi/provide', 'Bridge liquidity', 'Pay bridges and swaps first, for a fee', 'nodes']]],
      ['TAC staking', [['#/defi/stake', 'Stake TAC', 'A share of every fee on the Tacit chain', 'chain']]],
      ['Borrowing', [['#/borrow/btc', 'Against BTC', 'Lock BTC at your own address, borrow cUSD', 'lock'], ['#/borrow/tac', 'Against TAC', 'Borrow TACD or TACE, no interest', 'borrow']]],
    ] },
    { key: 'more', label: 'More', href: null, art: 'more', groups: [
      ['Yours', [['#/tac', 'TAC', 'Price, trading, bridge and votes', 'tac'], ['#/assets', 'Assets', 'Every Tacit asset, and where it lives', 'assets'], ['#/tac/shield', 'Tacit chain', 'Private TAC, sends for about a cent', 'chain'], ['#/shield?into=pay', 'Pay pool', 'ETH ready to pay anyone privately', 'payments']]],
      ['Make', [['#/etch', 'Etch', 'Make a token on Bitcoin or Ethereum', 'etch'], ['#/addresses/shop', 'Shop', 'Zero addresses and NFTs', 'shop'], ['#/addresses/face', 'FACE', 'The FACE sale', 'face']]],
      ['Help build', [['#/build/prove', 'Prove', 'Prove, relay, advance Bitcoin', 'prove'], ['#/build/tasks', 'Tasks', 'Jobs that repay their fees', 'tasks'], ['#/build/praxis', 'Praxis', 'The key ceremony', 'praxis'], ['#/tac/vote', 'Govern', 'Proposals and votes', 'govern'], ['#/build/crowd', 'Crowd', 'Everyone who helps', 'crowd']]],
      ['Learn', [['docs/', 'Docs', 'How Tacit works', 'paper'], ['#/help', 'Help', 'Ask a question', 'paper'], ['brand/', 'Brand', 'Logo, colours, type', 'tac'], ['https://github.com/src-company/tacit', 'Source', 'Open source, MIT', 'build']]],
    ] },
  ];
  /* older addresses, sent to their new place with their options kept */
  const ALIAS = {
    'trade': '#/swap', 'trade/swap': '#/swap', 'trade/shield': '#/shield', 'trade/bridge': '#/bridge',
    'defi/swap': '#/swap', 'earn/rewards': '#/portfolio/rewards', 'rewards': '#/portfolio/rewards',
    'tac/price': '#/tac', 'tac/stake': '#/defi/stake', 'tac/fast': '#/bridge?a=tac&speed=fast', 'tac/notes': '#/bridge/notes',
    'pay': '#/portfolio/send', 'pay/send': '#/portfolio/send', 'pay/request': '#/portfolio/receive', 'pay/link': '#/portfolio/link', 'portfolio/request': '#/portfolio/receive',
    'payments': '#/portfolio/send', 'payments/send': '#/portfolio/send', 'payments/request': '#/portfolio/receive', 'payments/links': '#/portfolio/link',
    'chains': '#/bridge', 'chains/overview': '#/bridge', 'chains/bridge': '#/bridge', 'chains/btc': '#/bridge?a=btc', 'chains/move': '#/shield',
    'chains/notes': '#/bridge/notes', 'chains/fast': '#/bridge?a=tac&speed=fast', 'chains/providers': '#/bridge/providers', 'fast': '#/bridge?a=tac&speed=fast', 'btc': '#/bridge?a=btc', 'providers': '#/bridge/providers',
    'chain': '#/tac/shield', 'pool': '#/portfolio/send', 'govern': '#/tac/vote', 'vote': '#/tac/vote', 'vote/open': '#/tac/vote', 'vote/new': '#/tac/propose', 'vote/delegate': '#/tac/delegate',
    'shop': '#/addresses/shop', 'face': '#/addresses/face', 'farm': '#/defi/farm', 'stake': '#/defi/stake', 'lend': '#/borrow',
    'prove': '#/build/prove', 'tasks': '#/build/tasks', 'praxis': '#/build/praxis', 'relay': '#/build/relay', 'stats': '#/assets', 'crowd': '#/build/crowd', 'quantum': '#/portfolio?quantum=1', 'menu': '#/portfolio',
  };
  const RENAMED = { earn: 'defi' };

  /* 24x24 line drawings for the menu art, drawn as ASCII (shapes after the app's own glyphs) */
  const G = {
    tac: [['c', 12, 12, 8.5], ['p', 'M8.1 9.3h7.2'], ['p', 'M13 6.1L10 16.3Q10 17.9 13.3 17.2']],
    assets: [['e', 12, 6.5, 7.5, 3], ['p', 'M4.5 6.5v5.5c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6.5'], ['p', 'M4.5 12v5.5c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V12']],
    pay: [['p', 'M21 3L10.5 13.5'], ['p', 'M21 3l-6.5 18-4-7.5L3 9.5z']],
    borrow: [['p', 'M3 9.5L12 4l9 5.5'], ['p', 'M5.5 10v8M10 10v8M14 10v8M18.5 10v8'], ['p', 'M3 20.5h18']],
    more: [['r', 4, 4, 6.5, 6.5], ['r', 13.5, 4, 6.5, 6.5], ['r', 4, 13.5, 6.5, 6.5], ['r', 13.5, 13.5, 6.5, 6.5]],
    chain: [['p', 'M12 3l7.5 3v5.5c0 4.6-3.2 8-7.5 9.5-4.3-1.5-7.5-4.9-7.5-9.5V6z'], ['p', 'M9 12l2.2 2.2L15.5 10']],
    bridge: [['p', 'M3 17h18'], ['p', 'M5 17v-3a7 7 0 0 1 14 0v3'], ['p', 'M9 17v-4.5M15 17v-4.5M12 17v-6']],
    farm: [['p', 'M6.5 14.2A4.2 4.2 0 0 1 7.8 6.1a4.6 4.6 0 0 1 8.4 0 4.2 4.2 0 0 1 1.3 8.1'], ['p', 'M6.5 14.2V19a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-4.8'], ['p', 'M6.5 16.8h11']],
    etch: [['p', 'M4 20l4.2-1 10.6-10.6a2.1 2.1 0 0 0-3-3L5.2 16z'], ['p', 'M13.6 7.4l3 3']],
    shop: [['p', 'M6.5 4h11L21 9l-9 11L3 9z'], ['p', 'M3 9h18'], ['p', 'M9.5 4L8 9l4 11 4-11-1.5-5']],
    face: [['p', 'M6 20V10a6 6 0 0 1 12 0v10l-2-2-2 2-2-2-2 2-2-2z'], ['p', 'M9.5 11.5h1M13.5 11.5h1']],
    portfolio: [['p', 'M3 7h15a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h11']],
    payments: [['c', 6, 12, 3], ['p', 'M10 12h10'], ['c', 18, 12, 1.5]],
    defi: [['c', 8.5, 12, 5.5], ['c', 15.5, 12, 5.5]],
    tasks: [['p', 'M9 11l3 3 8-8'], ['p', 'M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9']],
    build: [['p', 'M8 7l-5 5 5 5'], ['p', 'M16 7l5 5-5 5'], ['p', 'M14 4l-4 16']],
    crowd: [['c', 9, 8, 3.5], ['p', 'M3 20v-1a6 6 0 0 1 12 0v1'], ['p', 'M16 4.8a3.5 3.5 0 0 1 0 6.4'], ['p', 'M18 14.2a6 6 0 0 1 3 5.2v.6']],
    nodes: [['c', 12, 5, 2], ['c', 5, 19, 2], ['c', 19, 19, 2], ['p', 'M11 7l-5 10M13 7l5 10M7 19h10']],
    govern: [['p', 'M5 14h14v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z'], ['p', 'M8 14V4.5h8V14'], ['p', 'M10.2 8.7l1.3 1.3 2.4-2.6']],
    praxis: [['c', 8, 15.5, 4.5], ['p', 'M11.2 12.3L20 3.5'], ['p', 'M17 6.5l2.5 2.5'], ['p', 'M14.5 9l2 2']],
    prove: [['r', 7, 7, 10, 10], ['p', 'M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4']],
    paper: [['p', 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z'], ['p', 'M14 3v5h5'], ['p', 'M9 13h6M9 17h4']],
    lock: [['r', 5, 11, 14, 9], ['p', 'M8 11V8a4 4 0 0 1 8 0v3']],
    receive: [['r', 4, 4, 6, 6], ['r', 14, 4, 6, 6], ['r', 4, 14, 6, 6], ['p', 'M14 14h2.5v2.5M20 14v6h-6M17 18.5V20']],
    link: [['p', 'M10 14a4.2 4.2 0 0 0 6 0l3-3a4.2 4.2 0 0 0-6-6l-1 1'], ['p', 'M14 10a4.2 4.2 0 0 0-6 0l-3 3a4.2 4.2 0 0 0 6 6l1-1']],
  };
  const svgOf = (key) => `<svg viewBox="0 0 24 24" aria-hidden="true">${(G[key] || G.tac).map(([k, a, b, c, d]) => (k === 'p' ? `<path d="${a}"/>` : k === 'c' ? `<circle cx="${a}" cy="${b}" r="${c}"/>` : k === 'e' ? `<ellipse cx="${a}" cy="${b}" rx="${c}" ry="${d}"/>` : `<rect x="${a}" y="${b}" width="${c}" height="${d}" rx="1"/>`)).join('')}</svg>`;

  /* a glyph drawn on a canvas, its last stroke in the signal colour, then redrawn as characters */
  function drawGlyph(canvas, key) {
    const shapes = G[key] || G.tac;
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    const dpr = Math.min(2, devicePixelRatio || 1), W = r.width, H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const src = document.createElement('canvas'); src.width = canvas.width; src.height = canvas.height;
    const x = src.getContext('2d');
    const s = Math.min(W, H) / 24 * 0.82 * dpr;
    x.setTransform(s, 0, 0, s, (W * dpr - 24 * s) / 2, (H * dpr - 24 * s) / 2);
    x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = 2.1;
    shapes.forEach(([k, a, b, c, d], i) => {
      x.strokeStyle = i === shapes.length - 1 ? '#F7931A' : '#fff';
      x.beginPath();
      if (k === 'p') x.stroke(new Path2D(a));
      else { if (k === 'c') x.arc(a, b, c, 0, Math.PI * 2); else if (k === 'e') x.ellipse(a, b, c, d, 0, 0, Math.PI * 2); else x.rect(a, b, c, d); x.stroke(); }
    });
    if (!window.TacitAscii) { canvas.getContext('2d').drawImage(src, 0, 0); return; }
    const css = getComputedStyle(canvas);
    TacitAscii.post(src, canvas, { W, H, dpr, size: 9, base: css.getPropertyValue('--ink-2').trim() || '#A2A9B8', ink: css.getPropertyValue('--ink').trim() || '#ECEEF3', sig: css.getPropertyValue('--signal').trim() || '#F7931A' });
  }

  /* ---------------- assets ---------------- */
  const A = (sym, name, icon, line) => ({ sym, name, icon: 'assets/tokens/' + icon + (icon.includes('.') ? '' : '.svg'), line });
  const ASSETS = {
    tac: A('TAC', 'TAC', 'tac', 'Private money born on Bitcoin'),
    teth: A('tETH', 'tETH', 'teth', 'ETH made private, 1:1'),
    cbtc: A('cBTC', 'cBTC', 'cbtc', 'Private bitcoin, 1:1 with BTC you lock'),
    cusd: A('cUSD', 'cUSD', 'cusd', 'A private dollar borrowed against cBTC'),
    tacd: A('TACD', 'TACD', 'tacd', 'A dollar borrowed against TAC'),
    tace: A('TACE', 'TACE', 'tace', 'Ether borrowed against TAC'),
    btc: A('BTC', 'Bitcoin', 'btc', 'On Bitcoin'),
    eth: A('ETH', 'Ether', 'eth', 'On Ethereum'),
    usdt: A('USDT', 'Tether', 'usdt', 'Dollars'),
    usdc: A('USDC', 'USD Coin', 'usdc', 'Dollars'),
    spx: A('SPX', 'SPX6900', 'spx.webp', 'Shield, farm or bridge it'),
  };
  const icon = (id, size = 24) => `<img class="tk" src="${(ASSETS[id] || ASSETS.tac).icon}" width="${size}" height="${size}" alt="">`;

  /* ---------------- events ---------------- */
  const emit = (name, detail) => document.dispatchEvent(new CustomEvent(name, { detail }));

  /* ---------------- prices: public market prices, read once, for the ≈ $ lines and the loan maths ---------------- */
  /* tacit.finance prices with its own oracles; here they come from CoinGecko (BTC, ETH, wstETH) and DexScreener (TAC). */
  const TAC_ERC20 = '0xA1313eb9f3A445606D9583bcAc3ebeB56a858279';
  const PRICE_OF = { tac: 'tac', eth: 'eth', teth: 'eth', tace: 'eth', btc: 'btc', cbtc: 'btc', cusd: 'usd', tacd: 'usd', usdc: 'usd', usdt: 'usd', wsteth: 'wsteth', spx: 'spx' };
  let PX = null, pxWait = null;
  const getJson = (u) => fetch(u).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  function prices() {
    if (pxWait) return pxWait;
    pxWait = Promise.all([
      getJson('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,wrapped-steth,spx6900&vs_currencies=usd'),
      getJson('https://api.dexscreener.com/latest/dex/tokens/' + TAC_ERC20),
      getJson('https://mempool.space/api/v1/fees/recommended'),
    ]).then(([cg, ds, fee]) => {
      const p = { usd: 1 };
      if (cg) { p.btc = cg.bitcoin?.usd; p.eth = cg.ethereum?.usd; p.wsteth = cg['wrapped-steth']?.usd; p.spx = cg.spx6900?.usd; }
      if (Number(fee?.fastestFee) > 0) p.satvb = Number(fee.fastestFee);   /* the Bitcoin fee rate tacit.finance reads for its bridge fees */
      const pairs = (ds?.pairs || []).filter((x) => x.baseToken?.address?.toLowerCase() === TAC_ERC20.toLowerCase() && +x.priceUsd > 0)
        .sort((a, b) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0));
      if (pairs[0]) { p.tac = +pairs[0].priceUsd; p.tacPair = pairs[0]; p.tacPairs = pairs; }
      PX = p;
      $$('.fld').forEach(usdLine);
      emit('tacit:prices', p);
      return p;
    });
    return pxWait;
  }
  const usdOf = (id) => (PX ? PX[PRICE_OF[id] || id] : undefined);
  const fmtUsd = (v) => (v >= 1000 ? Math.round(v).toLocaleString('en-US') : v >= 1 ? v.toFixed(2) : v > 0 ? v.toPrecision(2) : '0');
  const fmtNum = (v, d = 4) => (!isFinite(v) || v <= 0 ? '0' : v >= 1000 ? Math.round(v).toLocaleString('en-US') : v >= 1 ? (+v.toFixed(2)).toLocaleString('en-US') : String(+v.toPrecision(d)));
  function usdLine(f) {
    const u = $('.fld-usd', f);
    if (!u) return;
    const a = $('[data-asset]', f)?.dataset.asset, i = $('.fld-amt', f);
    const v = parseFloat(i ? (i.value ?? i.textContent) : '') || 0, p = usdOf(a);
    u.textContent = p ? '≈ $' + fmtUsd(v * p) : v ? '' : '≈ $0';
  }

  /* ---------------- session (a preview account, nothing is connected) ---------------- */
  const session = { in: false, how: '', id: '' };
  try { const s = JSON.parse(sessionStorage.getItem('tacit-session') || 'null'); if (s && s.in) Object.assign(session, s); } catch (e) {}
  function setSession(on, how) {
    session.in = on; session.how = on ? how : ''; session.id = on ? 'tacit1 preview' : '';
    try { sessionStorage.setItem('tacit-session', JSON.stringify(session)); } catch (e) {}
    syncSign(); syncSession();
    emit('tacit:session', { ...session });
  }

  /* ---------------- dialogs ---------------- */
  let dlg;
  function dialog(title, html, cls = '') {
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.className = 'dlg';
      dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });
      document.body.append(dlg);
    }
    dlg.className = 'dlg ' + cls;
    dlg.innerHTML = `<div class="dlg-in"><div class="dlg-head"><h2 class="dlg-t">${esc(title)}</h2><button type="button" class="dlg-x" data-close aria-label="Close">Close</button></div><div class="dlg-body">${html}</div></div>`;
    if (!dlg.open) dlg.showModal();
    return dlg;
  }

  const WALLETS = [['MetaMask', 'Ethereum'], ['Rabby', 'Ethereum'], ['Rainbow', 'Ethereum'], ['Trust Wallet', 'Ethereum'], ['Xverse', 'Bitcoin'], ['Leather', 'Bitcoin'], ['UniSat', 'Bitcoin'], ['WalletConnect', 'Any wallet app']];
  function signIn(step = 'start') {
    if (step === 'start') {
      const d = dialog('Sign in', `
        <p class="small dlg-lead">One tacit1 ID for Bitcoin and Ethereum. Signing in is free and sends nothing.</p>
        <div class="dlg-list">
          <button type="button" class="dlg-row" data-step="wallets"><b>Connect a wallet</b><span>MetaMask, Rabby, Rainbow, Xverse, Leather, UniSat or WalletConnect</span></button>
          <button type="button" class="dlg-row" data-how="passkey"><b>Create with a passkey</b><span>Touch ID, Windows Hello or a security key</span></button>
          <button type="button" class="dlg-row" data-how="key"><b>Import a Tacit private key</b><span>64 hex characters</span></button>
        </div>
        <p class="micro dlg-foot">Every balance recovers from your key plus chain data.</p>`, 'dlg-sign');
      d.querySelector('[data-step]').onclick = () => signIn('wallets');
      d.querySelectorAll('[data-how]').forEach((b) => (b.onclick = () => signIn(b.dataset.how)));
      return;
    }
    if (step === 'wallets') {
      const d = dialog('Connect a wallet', `<div class="dlg-list">${WALLETS.map(([n, c]) => `<button type="button" class="dlg-row dlg-w" data-how="${esc(n)}"><b>${esc(n)}</b><span>${esc(c)}</span></button>`).join('')}</div>
        <button type="button" class="dlg-back small" data-back>Other ways to sign in</button>`, 'dlg-sign');
      d.querySelectorAll('[data-how]').forEach((b) => (b.onclick = () => signIn(b.dataset.how)));
      d.querySelector('[data-back]').onclick = () => signIn('start');
      return;
    }
    const what = step === 'passkey' ? 'Passkeys' : step === 'key' ? 'Imported keys' : step;
    const d = dialog('Design preview', `
      <div class="dlg-art" data-ascii="mark" data-ascii-size="8" data-ascii-scale=".9" aria-hidden="true"></div>
      <p class="small dlg-lead">${esc(what)} ${step === 'passkey' || step === 'key' ? 'are' : 'is'} not connected on this preview. Nothing is read from a wallet and nothing is signed.</p>
      <p class="small">You can still walk through the app with an empty account: every balance reads 0.</p>
      <div class="dlg-acts"><button type="button" class="btn btn-signal" data-go>Continue with an empty account</button><button type="button" class="btn btn-line" data-back>Back</button></div>`, 'dlg-sign');
    d.querySelector('[data-go]').onclick = () => { setSession(true, what); d.close(); toast('Signed in to an empty preview account'); };
    d.querySelector('[data-back]').onclick = () => signIn('start');
    window.TacitAscii?.boot();
  }

  function account() {
    const d = dialog('Your Tacit ID', `
      <div class="kv">
        <div><span>ID</span><b class="mono">${esc(session.id)}</b></div>
        <div><span>Opened with</span><b>${esc(session.how)}</b></div>
        <div><span>Balances</span><b>0 on both chains</b></div>
      </div>
      <div class="dlg-list">
        <a class="dlg-row" href="#/portfolio" data-close><b>Portfolio</b><span>What you hold, private and public, on both chains</span></a>
        <button type="button" class="dlg-row" data-q><b>Quantum-safe key</b><span>A post-quantum lane for your tacit1 ID, backed up by a passkey and 24 words</span></button>
      </div>
      <div class="dlg-acts"><button type="button" class="btn btn-line" data-out>Sign out</button></div>`);
    d.querySelector('[data-out]').onclick = () => { setSession(false); d.close(); toast('Signed out'); };
    d.querySelector('[data-q]').onclick = quantum;
  }

  function quantum() {
    const d = dialog('Quantum-safe key', `
      <div class="dlg-art" data-ascii="mark" data-ascii-size="8" data-ascii-scale=".9" aria-hidden="true"></div>
      <p class="small dlg-lead">Adds a post-quantum lane to your tacit1 ID. You keep it with a passkey and a 24-word phrase.</p>
      <div class="dlg-acts"><button type="button" class="btn btn-signal" data-go>${session.in ? 'Create the key' : 'Sign in first'}</button><button type="button" class="btn btn-line" data-close>Not now</button></div>`);
    d.querySelector('[data-go]').onclick = () => { if (!session.in) return signIn(); review({ title: 'Quantum-safe key', rows: [['Lane', 'Post-quantum'], ['Backup', 'Passkey and 24 words']], action: 'Create the key' }); };
    window.TacitAscii?.boot();
  }

  function syncSign() {
    const b = $('#nav-sign');
    if (!b) return;
    b.textContent = session.in ? session.id : 'Sign in';
    b.classList.toggle('is-in', session.in);
  }

  /* asset picker: ids = list of asset ids */
  function pick({ title = 'Pick an asset', ids = Object.keys(ASSETS), current, onPick }) {
    const d = dialog(title, `<div class="dlg-list dlg-assets">${ids.map((id) => {
      const a = ASSETS[id] || { sym: id, name: id, line: '' };
      return `<button type="button" class="dlg-row dlg-a${id === current ? ' is-on' : ''}" data-id="${esc(id)}">${icon(id, 32)}<span class="dlg-a-t"><b>${esc(a.sym)}</b><span>${esc(a.line)}</span></span><span class="dlg-a-bal num">${session.in ? '0' : ''}</span></button>`;
    }).join('')}</div>`, 'dlg-pick');
    d.querySelectorAll('[data-id]').forEach((b) => (b.onclick = () => { d.close(); onPick?.(b.dataset.id); }));
  }

  /* review: rows = [[label, value], ...] */
  function review({ title = 'Review', what = '', rows = [], note = '', action = 'Sign and send' }) {
    const d = dialog(title, `
      ${what ? `<p class="dlg-what">${what}</p>` : ''}
      <div class="kv">${rows.map(([k, v]) => `<div><span>${esc(k)}</span><b>${v}</b></div>`).join('')}</div>
      ${note ? `<p class="micro dlg-foot">${note}</p>` : ''}
      <div class="dlg-acts"><button type="button" class="btn btn-signal" data-go>${esc(action)}</button><button type="button" class="btn btn-line" data-close>Cancel</button></div>`, 'dlg-review');
    d.querySelector('[data-go]').onclick = () => {
      d.querySelector('.dlg-body').innerHTML = `<div class="dlg-art" data-ascii="mark" data-ascii-size="8" data-ascii-scale=".9" aria-hidden="true"></div>
        <p class="small dlg-lead">Preview only: nothing was signed or sent.</p>
        <p class="small">On tacit.finance this step proves the transaction on your device, then your wallet asks you to sign.</p>
        <div class="dlg-acts"><button type="button" class="btn btn-line" data-close>Close</button></div>`;
      window.TacitAscii?.boot();
    };
  }

  let tt;
  function toast(msg) {
    let t = $('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
    t.textContent = msg; t.classList.add('on');
    clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600);
  }

  /* ---------------- boxes and fields: behaviour from markup ---------------- */
  const SRC_ICON = {
    wallet: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 4.2h9.6a1.4 1.4 0 0 1 1.4 1.4v6.6a1.4 1.4 0 0 1-1.4 1.4H3.9a1.4 1.4 0 0 1-1.4-1.4V3.6a1.4 1.4 0 0 1 1.4-1.4h7.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10.6" cy="9" r=".95" fill="currentColor"/></svg>',
    private: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3.2" y="7" width="9.6" height="6.6" rx="1.4" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M5.4 7V5.2a2.6 2.6 0 0 1 5.2 0V7" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>',
  };
  const PRIV = /private|tacit chain|\bpool\b/i;
  const srcIcon = (where) => (PRIV.test(where || '') ? SRC_ICON.private : SRC_ICON.wallet);
  function assetBtn(btn, id) {
    const a = ASSETS[id] || ASSETS.tac;
    btn.dataset.asset = id;
    btn.innerHTML = `${icon(id, 32)}<span class="ab-t"><b>${esc(a.sym)}</b></span>`;
    const f = btn.closest('.fld');
    if (!f) return;
    const s = $('.src[data-auto]', f);
    if (s) s.innerHTML = btn.dataset.chain ? srcIcon(btn.dataset.chain) + `<span>${esc(btn.dataset.chain)}</span>` : '';
    usdLine(f);
    side(f);
    if (f.hasAttribute('data-stamp')) requestAnimationFrame(() => stamp(f));
  }
  /* ---------------- each side of a move, as tacit.finance draws it (dapp/swap/card.css, dapp/glyphs.js) ----------------
     A breath of the asset's colour behind its coin (--tone); a private side wears a dashed outline and a glyph texture (--cipher);
     the side a move goes into has its asset's mark struck across it in glyphs, its colour kept. Their glyph ramp, less its dots. */
  const TONE = { eth: '#627EEA', teth: '#627EEA', tace: '#627EEA', btc: '#F7931A', cbtc: '#F7931A', tac: '#F7931A', usdc: '#2775CA', usdt: '#26A17B', cusd: '#26A17B', tacd: '#26A17B' };
  const GRAMP = "'-+/\\|!*=%#&$@", GLIGHT = "'-+/\\|";
  const GART = { w: 4, h: 7, levels: 8, floor: 0.22, cutoff: 0.07, grey: 12 };
  const GMONO = '"IBM Plex Mono", ui-monospace, "SF Mono", Menlo, monospace';
  const inkRgb = () => {
    const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(getComputedStyle(document.documentElement).getPropertyValue('--ink').trim());
    return m ? m.slice(1).map((h) => parseInt(h, 16)).join(',') : '228,228,225';
  };
  function side(f) {
    const id = $('[data-asset]', f)?.dataset.asset;
    f.style.setProperty('--tone', TONE[id] || 'transparent');
    const where = ($$('.src', f).find((x) => !x.hidden && x.textContent.trim())?.textContent || '').trim();
    f.classList.toggle('priv', PRIV.test(where));
  }
  /* the mark as paint: a coloured disc with a pale figure has the disc dimmed by its saturation, so the figure is what reads */
  const gspan = (d, i) => { const hi = Math.max(d[i], d[i + 1], d[i + 2]), lo = Math.min(d[i], d[i + 1], d[i + 2]); return { hi, lo, sat: hi ? (hi - lo) / hi : 0 }; };
  const paints = new Map();
  const paintOf = (src) => paints.get(src) || paints.set(src, new Promise((done) => {
    const img = new Image(), n = 192;
    img.onload = () => {
      const c = Object.assign(document.createElement('canvas'), { width: n, height: n }), x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(img, 0, 0, n, n);
      const px = x.getImageData(0, 0, n, n), d = px.data;
      let strong = 0, pale = 0, all = 0;
      for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 128) continue; all++; const p = gspan(d, i); if (p.hi > 90 && p.sat > 0.45) strong++; else if (p.hi > 200) pale++; }
      const whiteDisc = pale / Math.max(1, all) > 0.45, colourDisc = !whiteDisc && strong / Math.max(1, all) > 0.3;
      if (whiteDisc || colourDisc) for (let i = 0; i < d.length; i += 4) {
        const p = gspan(d, i);
        if (whiteDisc) { const sa = Math.min(1, p.sat * 1.25), pure = p.lo * 0.85 * sa, top = p.hi - pure, k = top > 0 ? ((0.52 + 0.48 * sa) * 255) / top : 0; d[i] = (d[i] - pure) * k; d[i + 1] = (d[i + 1] - pure) * k; d[i + 2] = (d[i + 2] - pure) * k; }
        else { const k = Math.max(0.36, 1 - 0.78 * p.sat); d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; }
      }
      x.putImageData(px, 0, 0);
      done(c);
    };
    img.onerror = () => done(null);
    img.src = src;
  })).get(src);
  /* the stamp: right of centre, turned about 22 degrees, a quarter taller than the side, so its disc runs off the edge */
  function stamp(f) {
    const id = $('[data-asset]', f)?.dataset.asset, a = ASSETS[id];
    const W = f.offsetWidth, H = f.offsetHeight;
    if (!a || !W || !H) return;
    let cv = $('.fld-stamp', f);
    if (!cv) {
      cv = document.createElement('canvas'); cv.className = 'fld-stamp'; cv.setAttribute('aria-hidden', 'true'); f.prepend(cv);
      new ResizeObserver(() => { if (f.offsetWidth && cv.dataset.w !== String(f.offsetWidth)) stamp(f); }).observe(f);
    }
    cv.dataset.w = String(W);
    paintOf(a.icon).then((paint) => {
      if (!paint || $('[data-asset]', f)?.dataset.asset !== id) return;
      const dpr = Math.min(2, devicePixelRatio || 1), cols = Math.floor(W / GART.w), rows = Math.floor(H / GART.h);
      cv.width = W * dpr; cv.height = H * dpr;
      const small = Object.assign(document.createElement('canvas'), { width: cols, height: rows }), sx = small.getContext('2d', { willReadFrequently: true });
      sx.fillStyle = '#000'; sx.fillRect(0, 0, cols, rows);
      sx.scale(cols / W, rows / H);
      const d = Math.min(Math.max(H * 1.275, 133), W * 0.6);
      sx.translate(W * 0.66, H * 0.5); sx.rotate(0.38); sx.drawImage(paint, -d / 2, -d / 2, d, d);
      const px = sx.getImageData(0, 0, cols, rows).data, padX = (W - cols * GART.w) / 2, padY = (H - rows * GART.h) / 2, rgb = inkRgb(), inks = new Map();
      const inkOf = (c) => inks.get(c) || inks.set(c, Array.from({ length: GART.levels }, (_, i) => `rgba(${c},${(GART.floor + ((1 - GART.floor) * (i + 1)) / GART.levels).toFixed(2)})`)).get(c);
      const cells = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const i = (r * cols + c) * 4, R = px[i], G = px[i + 1], B = px[i + 2], peak = Math.max(R, G, B), light = peak / 255;
        if (light < GART.cutoff) continue;
        const base = Math.min(GRAMP.length - 1, Math.floor(light * GRAMP.length));
        const hue = peak - Math.min(R, G, B) < Math.max(GART.grey, peak * 0.12) ? rgb : [R, G, B].map((v) => Math.round((v / peak) * 255)).join(',');
        cells.push({ x: padX + c * GART.w + GART.w / 2, y: padY + r * GART.h + GART.h / 2, style: inkOf(hue)[Math.min(GART.levels - 1, Math.floor(light * GART.levels))], base, at: base });
      }
      const ctx = cv.getContext('2d');
      const draw = () => {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
        ctx.font = `7px ${GMONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        for (const c of cells) { ctx.fillStyle = c.style; ctx.fillText(GRAMP[c.at], c.x, c.y); }
      };
      draw();
      clearInterval(cv._t);
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) cv._t = setInterval(() => {
        if (document.hidden || !cv.getClientRects().length || !cells.length) return;
        for (let n = Math.ceil(cells.length * 0.025); n > 0; n--) { const c = cells[(Math.random() * cells.length) | 0]; c.at = Math.max(0, Math.min(GRAMP.length - 1, c.base + ((Math.random() * 3) | 0) - 1)); }
        draw();
      }, 150);
    });
  }
  /* the cipher: a seamless tile of light glyphs, 20 by 7, laid under every private side; a few glyphs move while one is on screen */
  let cipherT = 0;
  function cipher() {
    const T = { w: 11, h: 18, cols: 20, rows: 7 }, c = Object.assign(document.createElement('canvas'), { width: T.w * T.cols * 2, height: T.h * T.rows * 2 }), ctx = c.getContext('2d');
    const at = Array.from({ length: T.cols * T.rows }, () => (Math.random() * GLIGHT.length) | 0);
    const draw = () => {
      const rgb = inkRgb(), strong = document.documentElement.dataset.theme === 'light' ? 0.14 : 0.11;
      ctx.setTransform(2, 0, 0, 2, 0, 0); ctx.clearRect(0, 0, c.width, c.height);
      ctx.font = `11px ${GMONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = `rgba(${rgb},${strong})`;
      at.forEach((g, i) => ctx.fillText(GLIGHT[g], (i % T.cols) * T.w + T.w / 2, Math.floor(i / T.cols) * T.h + T.h / 2));
      const url = c.toDataURL(), img = new Image();
      img.onload = () => document.documentElement.style.setProperty('--cipher', `url(${url})`);
      img.src = url;
    };
    draw();
    clearInterval(cipherT);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) cipherT = setInterval(() => {
      if (document.hidden || !$$('.fld.priv').some((x) => x.getClientRects().length)) return;
      for (let n = 4; n > 0; n--) { const i = (Math.random() * at.length) | 0; at[i] = Math.max(0, Math.min(GLIGHT.length - 1, at[i] + (Math.random() < 0.5 ? -1 : 1))); }
      draw();
    }, 700);
  }
  document.addEventListener('tacit:theme', () => { cipher(); $$('.fld[data-stamp]').forEach(stamp); });
  /* the main button waits for an amount: grey "Enter an amount" until the box's first amount is above 0 */
  function goState(go) {
    const scope = go.closest('[data-view]') || go.closest('.box');
    if (!scope) return;
    const shown = (el) => { for (let n = el; n && n !== scope; n = n.parentElement) if (n.hidden) return false; return true; };
    const amt = $$('input.fld-amt:not([readonly])', scope).filter(shown).find((i) => i.placeholder === '0');
    const idle = !!amt && !(parseFloat(amt.value) > 0);
    go.classList.toggle('idle', idle);
    go.textContent = idle ? (go.dataset.idle || 'Enter an amount') : session.in ? (go.dataset.in || go.textContent) : (go.dataset.out || 'Sign in');
  }
  const refreshGo = () => $$('.go').forEach(goState);
  /* what the session changes on screen: main buttons, balances, [data-when] blocks */
  function syncSession() {
    $$('.go').forEach((b) => {
      if (!b.dataset.in) b.dataset.in = b.textContent;
      b.textContent = session.in ? b.dataset.in : b.dataset.out || 'Sign in';
      goState(b);
    });
    $$('.fld-bal').forEach((el) => { el.textContent = session.in ? 'Balance 0' : ''; });
    $$('[data-when="in"]').forEach((el) => (el.hidden = !session.in));
    $$('[data-when="out"]').forEach((el) => (el.hidden = session.in));
  }
  /* the review's rows, read from what a box shows: route, fields, rows and toggles */
  function collect(scope) {
    const rows = [];
    const shown = (el) => { for (let n = el; n && n !== scope; n = n.parentElement) if (n.hidden) return false; return true; };
    const ch = $$('.chain', scope).filter(shown);
    if (ch.length === 2) rows.push(['Route', esc(ch[0].querySelector('.rp-v').textContent.trim() + ' to ' + ch[1].querySelector('.rp-v').textContent.trim())]);
    $$('.fld', scope).filter(shown).forEach((f) => {
      const lab = $('.fld-l', f)?.textContent.trim();
      if (!lab) return;
      const amt = $('.fld-amt', f), a = $('[data-asset]', f)?.dataset.asset, to = $('.fld-to', f), tx = $('.fld-txt', f), src = $$('.src', f).find(shown);
      if (amt && a) {
        const v = amt.value ?? amt.textContent;
        rows.push([lab, `<span class="num">${esc(v || (/\d/.test(amt.placeholder || '') ? '0' : amt.placeholder || '0'))}</span> ${esc(ASSETS[a]?.sym || a)}`]);
        if (src && src.dataset.title && src.textContent.trim()) rows.push([src.dataset.title, esc(src.textContent.trim())]);
        if (to && shown(to)) rows.push(['To', `<span class="mono">${esc(to.value || 'not set')}</span>`]);
      }
      else if (to) rows.push([lab, `<span class="mono">${esc(to.value || 'not set')}</span>`]);
      else if (tx && tx.value) rows.push([lab, /pin/i.test(lab) ? 'Set' : esc(tx.value)]);
    });
    $$('.rows > div', scope).filter(shown).forEach((r) => {
      const dd = $$('dd', r).find(shown);
      if (!dd || dd.classList.contains('mute')) return;
      const v = $('.rp .rp-v', dd)?.textContent || $('.seg [aria-pressed="true"]', dd)?.textContent || dd.textContent;
      rows.push([($('dt', r)?.textContent || '').trim(), esc(v.trim())]);
    });
    $$('.tg', scope).filter(shown).forEach((g) => rows.push([$('b', g).textContent.trim(), $('input', g).checked ? 'On' : 'Off']));
    return rows;
  }
  document.addEventListener('click', (e) => {
    const t = e.target;
    const ab = t.closest('[data-pick]');
    if (ab) {
      const scope = ab.closest('[data-view]') || ab.closest('.box');
      pick({ title: ab.dataset.pickTitle || 'Pick an asset', ids: ab.dataset.pick.split(','), current: ab.dataset.asset, onPick: (id) => { assetBtn(ab, id); scope?.dispatchEvent(new CustomEvent('tacit:pick', { bubbles: true, detail: { id, field: ab.closest('.fld') } })); } });
      return;
    }
    const rp = t.closest('.rp');
    if (rp) { choose(rp); return; }
    const fl = t.closest('.flip');
    if (fl && fl.dataset.flip === 'chains') {
      const scope = fl.closest('[data-view]') || fl.closest('.box'), [a, b] = $$('.chain', scope);
      if (a && b) { const x = a.dataset.value; setChoice(a, b.dataset.value); setChoice(b, x); }
      return;
    }
    if (fl) {
      const scope = fl.closest('[data-view]') || fl.closest('.box'), f = $$('.fld', scope);
      if (f.length < 2) return;
      const [a, b] = f.map((x) => $('[data-asset]', x)), [ia, ib] = f.map((x) => $('.fld-amt', x));
      if (a && b) { const x = a.dataset.asset, y = b.dataset.asset, cx = a.dataset.chain, cy = b.dataset.chain; a.dataset.chain = cy || ''; b.dataset.chain = cx || ''; assetBtn(a, y); assetBtn(b, x); }
      if (ia && ib) { const v = ia.value; ia.value = ib.value; ib.value = v; }
      scope.dispatchEvent(new CustomEvent('tacit:flip', { bubbles: true }));
      f.forEach(usdLine); refreshGo();
      return;
    }
    const sg = t.closest('.seg > button');
    if (sg) {
      const seg = sg.parentElement;
      $$('button', seg).forEach((b) => b.setAttribute('aria-pressed', String(b === sg)));
      seg.dispatchEvent(new CustomEvent('tacit:seg', { bubbles: true, detail: { value: sg.dataset.v || sg.textContent.trim() } }));
      return;
    }
    const ch = t.closest('[data-fill]');
    if (ch) {
      const inp = $('.fld-amt', ch.closest('.fld') || ch.closest('[data-view]'));
      if (inp) { inp.value = session.in && /%|max/i.test(ch.dataset.fill) ? '0' : ch.dataset.fill.replace(/[^\d.]/g, '') || inp.value; inp.dispatchEvent(new Event('input', { bubbles: true })); }
      return;
    }
    const ad = t.closest('[data-addr]');
    if (ad) {
      const f = ad.closest('.fld'), w = f && $('.fld-to.well', f);
      if (w) { w.hidden = !w.hidden; ad.setAttribute('aria-expanded', String(!w.hidden)); if (!w.hidden) w.focus(); f.dispatchEvent(new CustomEvent('tacit:addr', { bubbles: true, detail: { on: !w.hidden } })); }
      return;
    }
    const go = t.closest('.go');
    if (go) {
      const scope = go.closest('[data-view]') || go.closest('.box');
      if (go.classList.contains('idle')) {
        $$('input.fld-amt:not([readonly])', scope).find((i) => i.offsetParent !== null)?.focus();
        return;
      }
      if (!session.in) return signIn();
      review({ title: go.dataset.reviewTitle || 'Review', what: go.dataset.what || '', rows: collect(scope), note: go.dataset.note || '', action: go.dataset.action || 'Sign and send' });
      return;
    }
    const cp = t.closest('[data-copy]');
    if (cp) { navigator.clipboard?.writeText(cp.dataset.copy).then(() => toast('Copied'), () => toast('Copy did not work here')); return; }
    if (t.closest('[data-sign]')) { e.preventDefault(); session.in ? account() : signIn(); }
  });
  document.addEventListener('input', (e) => {
    const i = e.target.closest('.fld-amt');
    if (!i) return;
    /* digits and one decimal point: a comma reads as the point, any later point is dropped */
    const [whole, ...dec] = i.value.replace(',', '.').replace(/[^\d.]/g, '').split('.');
    const v = dec.length ? whole + '.' + dec.join('') : whole;
    if (v !== i.value) i.value = v;
    const f = i.closest('.fld');
    if (f) usdLine(f);
    const scope = i.closest('[data-view]') || i.closest('.box');
    if (scope) $$('.go', scope).forEach(goState);
  });

  /* ---------------- "?" bubbles ---------------- */
  const tipEl = document.createElement('div');
  tipEl.className = 'tip'; tipEl.id = 'tip'; tipEl.setAttribute('role', 'tooltip'); tipEl.hidden = true;
  let tipFor = null;
  function showTip(b) {
    if (!tipEl.isConnected) document.body.append(tipEl);
    tipFor = b; tipEl.textContent = b.dataset.tip; tipEl.hidden = false;
    b.setAttribute('aria-describedby', 'tip'); b.setAttribute('aria-expanded', 'true');
    const r = b.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight;
    let x = r.left + r.width / 2 - w / 2; x = Math.max(12, Math.min(innerWidth - w - 12, x));
    let y = r.bottom + 8; if (y + h > innerHeight - 12) y = r.top - h - 8;
    tipEl.style.left = x + 'px'; tipEl.style.top = y + 'px';
  }
  function hideTip() { if (!tipFor) return; tipFor.removeAttribute('aria-describedby'); tipFor.setAttribute('aria-expanded', 'false'); tipFor = null; tipEl.hidden = true; }
  const finePtr = matchMedia('(hover: hover) and (pointer: fine)');
  document.addEventListener('pointerover', (e) => { const b = e.target.closest?.('.qi'); if (b && finePtr.matches) showTip(b); });
  document.addEventListener('pointerout', (e) => { const b = e.target.closest?.('.qi'); if (b && finePtr.matches && !b.contains(e.relatedTarget)) hideTip(); });
  document.addEventListener('focusin', (e) => { const b = e.target.closest?.('.qi'); if (b) showTip(b); });
  document.addEventListener('focusout', (e) => { if (e.target.closest?.('.qi')) hideTip(); });
  document.addEventListener('click', (e) => { const b = e.target.closest('.qi'); if (b) { e.preventDefault(); tipFor === b ? hideTip() : showTip(b); } else if (tipFor) hideTip(); }, true);
  addEventListener('scroll', hideTip, { passive: true });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') hideTip(); });

  /* ---------------- row picks: a value chosen from a short list ---------------- */
  /* <button class="rp" data-title="Lands in" data-value="pool" data-choices='[["pool","Private pool","Swap again, farm or borrow"], ...]'> */
  function choose(btn) {
    let list = [];
    try { list = JSON.parse(btn.dataset.choices || '[]'); } catch (e) {}
    const d = dialog(btn.dataset.title || 'Choose', `<div class="dlg-list">${list.map(([v, name, line, ic]) => `<button type="button" class="dlg-row${ic ? ' dlg-a' : ''}${v === btn.dataset.value ? ' is-on' : ''}" data-v="${esc(v)}">${ic ? icon(ic, 32) + '<span class="dlg-a-t">' : ''}<b>${esc(name)}</b>${line ? `<span>${esc(line)}</span>` : ''}${ic ? '</span>' : ''}</button>`).join('')}</div>`, 'dlg-pick');
    d.querySelectorAll('[data-v]').forEach((b) => (b.onclick = () => { d.close(); setChoice(btn, b.dataset.v); }));
  }
  function setChoice(btn, v) {
    let list = [];
    try { list = JSON.parse(btn.dataset.choices || '[]'); } catch (e) {}
    const c = list.find((x) => x[0] === v);
    if (!c) return;
    btn.dataset.value = v;
    const lab = btn.querySelector('.rp-v') || btn;
    lab.innerHTML = (btn.classList.contains('src') ? (['wallet', 'bitcoin', 'other'].includes(v) ? SRC_ICON.wallet : SRC_ICON.private) : c[3] ? icon(c[3], 20) : '') + `<span>${esc(c[1])}</span>`;
    if (btn.classList.contains('src') && btn.closest('.fld')) side(btn.closest('.fld'));
    btn.dispatchEvent(new CustomEvent('tacit:choose', { bubbles: true, detail: { value: v, name: c[1] } }));
  }

  /* ---------------- nav: menus ---------------- */
  const links = $('#nav-links'), mm = $('#mm'), sheet = $('#nav-sheet');
  /* every address listed in a menu, to light the menu a page sits in */
  const menuHrefs = MENU.flatMap((m) => (m.groups || []).flatMap(([, l]) => l.map((i) => i[0])));
  function item(i) { return `<a class="mm-i" href="${i[0]}" data-art="${i[3]}"${/^https?:/.test(i[0]) ? ' rel="noopener"' : ''}><b>${esc(i[1])}</b><span>${esc(i[2])}</span></a>`; }
  if (links) {
    links.innerHTML = MENU.map((m) => !m.groups ? `<a class="nl" href="${m.href}" data-sec="${m.key}">${esc(m.label)}</a>`
      : `<a class="nl" ${m.href ? `href="${m.href}"` : 'href="#" role="button"'} data-sec="${m.key}" data-menu="${m.key}" aria-haspopup="true" aria-expanded="false">${esc(m.label)}</a>`).join('');
  }
  let openKey = null, closeT = 0;
  function openMenu(key, anchor) {
    clearTimeout(closeT);
    const m = MENU.find((x) => x.key === key);
    if (!m || !mm) return;
    if (openKey !== key) {
      const cols = m.groups.map(([g, l]) => `<div class="mm-col"><p class="mm-g">${esc(g)}</p>${l.map(item).join('')}</div>`).join('');
      mm.innerHTML = `<div class="mm-in"><div class="mm-cols" style="--cols:${m.groups.length}">${cols}</div><div class="mm-art" aria-hidden="true"><canvas></canvas></div></div>`;
      mm.hidden = false;
      const cv = $('canvas', mm);
      requestAnimationFrame(() => drawGlyph(cv, m.art));
      $$('.mm-i', mm).forEach((a) => {
        a.addEventListener('pointerenter', () => drawGlyph(cv, a.dataset.art));
        a.addEventListener('focus', () => drawGlyph(cv, a.dataset.art));
        a.addEventListener('click', () => closeMenu(true));
      });
      openKey = key;
    }
    mm.hidden = false;
    const r = anchor.getBoundingClientRect(), w = mm.firstElementChild.offsetWidth;
    const left = Math.max(16, Math.min(innerWidth - w - 16, r.left + r.width / 2 - w / 2));
    mm.style.left = left + 'px';
    $$('[data-menu]', links).forEach((a) => a.setAttribute('aria-expanded', String(a.dataset.menu === key)));
  }
  function closeMenu(now) {
    clearTimeout(closeT);
    const go = () => { if (mm) mm.hidden = true; openKey = null; $$('[data-menu]', links).forEach((a) => a.setAttribute('aria-expanded', 'false')); };
    now ? go() : (closeT = setTimeout(go, 160));
  }
  if (links && mm) {
    $$('[data-menu]', links).forEach((a) => {
      a.addEventListener('pointerenter', () => { if (finePtr.matches) openMenu(a.dataset.menu, a); });
      a.addEventListener('pointerleave', () => closeMenu());
      a.addEventListener('focus', () => openMenu(a.dataset.menu, a));
      a.addEventListener('click', (e) => {
        if (!a.getAttribute('href') || a.getAttribute('href') === '#' || !finePtr.matches) { e.preventDefault(); openKey === a.dataset.menu ? closeMenu(true) : openMenu(a.dataset.menu, a); }
        else closeMenu(true);
      });
    });
    $$('a.nl:not([data-menu])', links).forEach((a) => a.addEventListener('pointerenter', () => closeMenu(true)));
    mm.addEventListener('pointerenter', () => clearTimeout(closeT));
    mm.addEventListener('pointerleave', () => closeMenu());
    mm.addEventListener('focusout', (e) => { if (!mm.contains(e.relatedTarget) && !links.contains(e.relatedTarget)) closeMenu(true); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeMenu(true); closeSheet(); } });
    addEventListener('scroll', () => { if (openKey) closeMenu(true); }, { passive: true });
  }
  /* phone sheet */
  const menuBtn = $('.nav-menu');
  function closeSheet() { if (!sheet || sheet.hidden) return; sheet.hidden = true; menuBtn?.setAttribute('aria-expanded', 'false'); if (menuBtn) menuBtn.textContent = 'Menu'; document.documentElement.classList.remove('sheet-open'); }
  if (sheet) {
    sheet.innerHTML = `<div class="ns-in">${MENU.map((m) => {
      const its = m.groups && m.groups.flatMap(([, l]) => l);
      return `<div class="ns-sec"><a class="ns-h" href="${m.href || its[0][0]}">${esc(m.label)}</a>${its ? `<div class="ns-items">${its.map((i) => `<a href="${i[0]}">${esc(i[1])}</a>`).join('')}</div>` : ''}</div>`;
    }).join('')}</div>`;
    sheet.addEventListener('click', (e) => { if (e.target.closest('a')) closeSheet(); });
    menuBtn?.addEventListener('click', () => {
      const open = sheet.hidden;
      sheet.hidden = !open; menuBtn.setAttribute('aria-expanded', String(open)); menuBtn.textContent = open ? 'Close' : 'Menu';
      document.documentElement.classList.toggle('sheet-open', open);
    });
  }
  $('#nav-sign')?.addEventListener('click', () => (session.in ? account() : signIn()));

  /* ---------------- router ---------------- */
  const landing = $('#landing'), pages = $('#pages'), foot = $('#app-foot');
  const TITLE = document.title;
  let last = '';
  function parse() {
    const h = location.hash;
    if (!h.startsWith('#/')) return null;
    const [path, q] = h.slice(2).split('?');
    return { parts: path.split('/').filter(Boolean), q: new URLSearchParams(q || '') };
  }
  function route() {
    const r = parse();
    closeMenu(true); closeSheet();
    if (!r || !r.parts.length) {
      const was = document.body.classList.contains('in-app');
      document.body.classList.remove('in-app');
      if (landing) landing.hidden = false;
      $$('.page', pages).forEach((p) => (p.hidden = true));
      if (foot) foot.hidden = true;
      document.title = TITLE;
      $$('[data-sec]', links).forEach((a) => a.removeAttribute('aria-current'));
      if (was && !location.hash.slice(1)) scrollTo(0, 0);
      if (was) emit('tacit:show');
      last = '';
      emit('tacit:tone');
      return;
    }
    const al = ALIAS[r.parts.slice(0, 2).join('/')] || ALIAS[r.parts[0]];
    const qs = r.q.toString();
    if (al && !(r.parts.length === 1 && $(`.page[data-page="${CSS.escape(r.parts[0])}"]`, pages))) { location.replace(al + (qs ? (al.includes('?') ? '&' : '?') + qs : '')); return; }
    if (RENAMED[r.parts[0]]) { location.replace('#/' + [RENAMED[r.parts[0]], ...r.parts.slice(1)].join('/') + (qs ? '?' + qs : '')); return; }
    let [pk, view] = r.parts;
    const page = pages && ($(`.page[data-page="${CSS.escape(pk)}"]`, pages) || $('.page[data-page="missing"]', pages));
    document.body.classList.add('in-app');
    if (landing) landing.hidden = true;
    if (foot) foot.hidden = false;
    const was = !!page && !page.hidden;
    $$('.page', pages).forEach((p) => (p.hidden = p !== page));
    if (!page) return;
    const views = $$('[data-view]', page).filter((v) => v.closest('.page') === page && v.tagName !== 'A' && !v.closest('[data-stash]'));
    const nm = (v) => v.dataset.view.split(' ');
    if (views.length) {
      const pop = (page.dataset.popViews || '').split(' ').filter(Boolean);
      const names = views.flatMap(nm), extra = [...(page.dataset.extraViews || '').split(' ').filter(Boolean), ...pop];
      if (!view || !(names.includes(view) || extra.includes(view))) view = page.dataset.defaultView || names[0];
      const show = names.includes(view) ? view : page.dataset.defaultView || names[0];
      if (!(was && pop.includes(view))) {
        views.forEach((v) => (v.hidden = !nm(v).includes(show)));
        $$('a[data-view]', page).forEach((a) => (a.dataset.view === show ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
      }
    }
    const tab = view && $(`a[data-view="${CSS.escape(view)}"]`, page);
    document.title = `${tab ? (tab.dataset.label || (tab.querySelector('b') || tab).textContent.trim()) + ', ' : ''}${page.dataset.title || pk} | Tacit`;
    const sec = (MENU.find((m) => m.key === pk || (m.pages || []).includes(pk)) || {}).key || (menuHrefs.some((h) => h.split(/[/?]/)[1] === pk) ? 'more' : '');
    $$('[data-sec]', links).forEach((a) => (a.dataset.sec === sec ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    const key = pk + '/' + (view || '');
    if (key !== last) {
      if (last.split('/')[0] !== pk) scrollTo(0, 0);
      const h = $('h1', page); if (h && last && last.split('/')[0] !== pk) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    }
    last = key;
    requestAnimationFrame(() => $$('.fld[data-stamp]', page).forEach(stamp));
    prices();
    syncSession();
    emit('tacit:view', { page: pk, view, parts: r.parts, q: r.q });
    emit('tacit:show');
    emit('tacit:tone');
  }
  addEventListener('hashchange', route);

  /* ---------------- boot ---------------- */
  window.Tacit = { stamp, svg: svgOf, px: () => PX, assets: ASSETS, icon, session, signIn: () => signIn(), pick, review, toast, go: (h) => (location.hash = h), esc, setChoice, assetBtn, quantum, dialog, prices, usdOf, fmtUsd, fmtNum, refreshGo, usdLine };
  function ground() {
    const p = pages && $('.page:not([hidden])', pages);
    if (!p) return [];
    return [...$$('.box, .stage-links', p), $('.nav')].filter(Boolean).map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.bottom > 0 && r.top < innerHeight);
  }
  function boot() {
    if (window.TacitAscii?.field) {
      const cv = document.createElement('canvas');
      cv.className = 'gx-field'; cv.setAttribute('aria-hidden', 'true');
      document.body.prepend(cv);
      TacitAscii.field(cv, ground);
    }
    cipher();
    $$('.ab[data-asset]').forEach((b) => assetBtn(b, b.dataset.asset));
    $$('.rp.src[data-value]').forEach((b) => { if (!b.querySelector('.rp-v')?.children.length) setChoice(b, b.dataset.value); });
    syncSign();
    route();
    if (parse()?.q.get('quantum') === '1') quantum();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
