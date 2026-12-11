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
