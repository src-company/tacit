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
