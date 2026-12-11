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
