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
