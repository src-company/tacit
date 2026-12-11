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
