/* Tacit docs: hash router, sidebar, on-this-page, search, theme. Content comes from content.js. */
(() => {
  const PAGES = window.TACIT_DOCS || [];
  const bySlug = new Map(PAGES.map((p) => [p.slug, p]));
  const HOME = 'overview';
  const $ = (s) => document.querySelector(s);
  const article = $('#article');
  const sideNav = $('#side-nav');
  const side = $('#side');
  const scrim = $('#scrim');
  const toc = $('#toc');
  const pn = $('#pn');
  const src = $('#src');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const STARTS = [
    ['recovery', 'Recover a wallet from its key', 'Every balance and position comes back from your key plus chain data.'],
    ['verify-live', 'Check the live deployment yourself', 'One command compares what runs on mainnet with this repository.'],
    ['build-a-dapp', 'Build on the confidential pool', 'Notes, ops, proofs and settlement, with the modules the app uses.'],
    ['deployments', 'Find a contract address', 'Every mainnet address and verifying key, with the CreateX manifest.'],
    ['spec', 'Read the specification', 'The normative protocol, from primitives to security limits.'],
  ];

  /* ---------- sidebar ---------- */
  const groups = [];
  PAGES.forEach((p) => { let g = groups.find((x) => x.name === p.group); if (!g) groups.push((g = { name: p.group, pages: [] })); g.pages.push(p); });
  sideNav.innerHTML = groups.map((g) => `<div class="dside-g"><h2>${esc(g.name)}</h2>${g.pages.map((p) => `<a href="#/${p.slug}" data-slug="${p.slug}">${esc(p.title)}</a>`).join('')}</div>`).join('');

  /* ---------- theme ---------- */
  const themeBtn = $('#theme');
  function syncTheme() {
    const dark = document.documentElement.dataset.theme === 'dark';
    themeBtn.textContent = dark ? 'Light' : 'Dark';
    themeBtn.setAttribute('aria-pressed', String(dark));
    document.querySelector('meta[name="theme-color"]').setAttribute('content', dark ? '#131417' : '#E6E6E4');
  }
  themeBtn.addEventListener('click', () => {
    const dark = document.documentElement.dataset.theme !== 'dark';
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    try { localStorage.setItem('tacit-theme', dark ? 'dark' : 'light'); } catch (e) {}
    document.dispatchEvent(new CustomEvent('tacit:theme'));
    syncTheme();
  });
  syncTheme();

  /* ---------- mobile sheet ---------- */
  const menuBtn = $('#menu');
  function sheet(open) {
    side.classList.toggle('open', open);
    scrim.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.textContent = open ? 'Close' : 'Menu';
  }
  menuBtn.addEventListener('click', () => sheet(!side.classList.contains('open')));
  scrim.addEventListener('click', () => sheet(false));

  /* ---------- rendering ---------- */
  let current = null;
  let headEls = [];

  function enhance(root) {
    root.querySelectorAll('pre').forEach((pre) => {
      if (pre.parentElement.classList.contains('code')) return;
      const code = pre.querySelector('code');
      const lang = code && (code.className.match(/language-([\w-]+)/) || [])[1];
      const box = document.createElement('div');
      box.className = 'code';
      const bar = document.createElement('div');
      bar.className = 'code-bar';
      bar.innerHTML = `<span>${lang ? esc(lang) : 'Text'}</span><button type="button" class="code-copy">Copy</button>`;
      pre.replaceWith(box);
      box.append(bar, pre);
    });
    root.querySelectorAll('a[href]').forEach((a) => {
      const h = a.getAttribute('href');
      if (/^(https?:)?\/\//.test(h) || h.startsWith('mailto:')) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    });
  }

  function render(page) {
    const isHome = page.slug === HOME;
    const startRows = isHome
      ? `<nav class="starts" aria-label="Starting points">${STARTS.filter(([s]) => bySlug.has(s)).map(([s, t, d]) => `<a href="#/${s}"><b>${esc(t)}</b><span>${esc(d)}</span><i>${esc(bySlug.get(s).title)}</i></a>`).join('')}</nav>`
      : '';
    const head = `<header class="dart-head"><h1>${esc(isHome ? 'Tacit documentation' : page.title)}</h1>${isHome ? '<p>Use it, verify it and build on it. Private finance on Bitcoin, with a zero-knowledge bridge to Ethereum.</p>' : `<p>${esc(page.blurb)}</p>`}</header>`;
    article.innerHTML = head + startRows + `<div class="dart-body">${isHome ? '<h2 id="overview">Overview</h2>' : ''}${page.html}</div>`;
    enhance(article);

    const heads = (isHome ? [{ id: 'overview', text: 'Overview', level: 2 }] : []).concat(page.headings);
    toc.innerHTML = heads.map((h) => `<li class="l${h.level}"><a href="#/${page.slug}/${h.id}" data-id="${esc(h.id)}">${esc(h.text)}</a></li>`).join('');
    toc.parentElement.toggleAttribute('data-empty', !heads.length);

    const i = PAGES.indexOf(page);
    const prev = PAGES[i - 1];
    const next = PAGES[i + 1];
    pn.innerHTML = (prev ? `<a href="#/${prev.slug}"><small>Previous</small><b>${esc(prev.title)}</b></a>` : '<span></span>')
      + (next ? `<a class="next" href="#/${next.slug}"><small>Next</small><b>${esc(next.title)}</b></a>` : '');
    src.innerHTML = `Source: <a href="https://github.com/src-company/tacit/blob/main/${esc(page.source)}" target="_blank" rel="noopener">${esc(page.source)}</a> in the repository.`;

    sideNav.querySelectorAll('a').forEach((a) => {
      if (a.dataset.slug === page.slug) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.title = isHome ? 'Tacit docs' : `${page.title}: Tacit docs`;
    current = page;
    headEls = [...article.querySelectorAll('.dart-body h2[id], .dart-body h3[id]')];
  }

  function route() {
    const raw = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
    const [slug, ...rest] = raw.split('/');
    const id = rest.join('/');
    const page = bySlug.get(slug) || bySlug.get(HOME) || PAGES[0];
    if (!page) { article.innerHTML = '<p>No pages were generated. Run python site/docs/build_docs.py.</p>'; return; }
    const changed = page !== current;
    if (changed) render(page);
    sheet(false);
    const target = id && document.getElementById(id);
    if (target) {
      target.scrollIntoView({ block: 'start', behavior: changed ? 'auto' : 'smooth' });
    } else if (changed) {
      scrollTo({ top: 0 });
      article.focus({ preventScroll: true });
    }
    spy();
  }
  addEventListener('hashchange', route);

  /* ---------- on this page follows the reading ---------- */
  let ticking = false;
  function spy() {
    ticking = false;
    if (!headEls.length) return;
    const line = 120;
    let active = headEls[0];
    for (const h of headEls) { if (h.getBoundingClientRect().top <= line) active = h; else break; }
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) active = headEls[headEls.length - 1];
    toc.querySelectorAll('a').forEach((a) => a.classList.toggle('on', a.dataset.id === active.id));
    const on = toc.querySelector('a.on');
    if (on) {
      const box = toc.parentElement;
      const r = on.getBoundingClientRect();
      const b = box.getBoundingClientRect();
      if (r.top < b.top + 40 || r.bottom > b.bottom - 20) box.scrollTop += r.top - b.top - b.height / 3;
    }
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(spy); } }, { passive: true });

  /* ---------- copy buttons ---------- */
  article.addEventListener('click', (e) => {
    const btn = e.target.closest('.code-copy');
    if (!btn) return;
    const text = btn.closest('.code').querySelector('pre').innerText;
    const done = () => { btn.textContent = 'Copied'; btn.classList.add('done'); setTimeout(() => { btn.textContent = 'Copy'; btn.classList.remove('done'); }, 1400); };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, () => {});
  });

  /* ---------- search ---------- */
  const dlg = $('#search');
  const q = $('#q');
  const results = $('#results');
  const INDEX = [];
  PAGES.forEach((p) => {
    INDEX.push({ text: p.title, page: p, hash: `#/${p.slug}`, kind: 0, extra: p.blurb || '' });
    p.headings.forEach((h) => INDEX.push({ text: h.text, page: p, hash: `#/${p.slug}/${h.id}`, kind: h.level - 1, extra: '' }));
  });
  let hits = [];
  let sel = 0;
  let lastFocus = null;

  function openSearch() {
    lastFocus = document.activeElement;
    dlg.hidden = false;
    q.value = '';
    find('');
    q.focus();
  }
  function closeSearch() {
    dlg.hidden = true;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function score(item, terms) {
    const t = item.text.toLowerCase();
    const where = `${t} ${item.page.title.toLowerCase()} ${item.extra.toLowerCase()}`;
    let s = 0;
    for (const term of terms) {
      if (!where.includes(term)) return -1;
      if (t.startsWith(term)) s += 6; else if (t.includes(term)) s += 3; else s += 1;
    }
    return s - item.kind;
  }
  function find(text) {
    const terms = text.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) {
      hits = PAGES.map((p) => ({ text: p.title, page: p, hash: `#/${p.slug}`, kind: 0, extra: p.blurb || '' }));
    } else {
      hits = INDEX.map((it) => [score(it, terms), it]).filter(([s]) => s >= 0).sort((a, b) => b[0] - a[0]).slice(0, 40).map(([, it]) => it);
    }
    sel = 0;
    draw();
  }
  function draw() {
    if (!hits.length) { results.innerHTML = `<li class="dsk-none">Nothing matches "${esc(q.value)}". Try a ticker, an op name or a contract.</li>`; return; }
    results.innerHTML = hits.map((h, i) => `<li><a href="${h.hash}" role="option" id="r${i}" aria-selected="${i === sel}"><b>${esc(h.text)}</b><span>${h.kind === 0 ? esc(h.extra || h.page.group) : esc(h.page.title)}</span></a></li>`).join('');
    q.setAttribute('aria-activedescendant', `r${sel}`);
  }
  function move(d) {
    if (!hits.length) return;
    sel = (sel + d + hits.length) % hits.length;
    results.querySelectorAll('a').forEach((a, i) => a.setAttribute('aria-selected', String(i === sel)));
    q.setAttribute('aria-activedescendant', `r${sel}`);
    results.querySelector(`#r${sel}`)?.scrollIntoView({ block: 'nearest' });
  }
  q.addEventListener('input', () => find(q.value));
  q.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
    else if (e.key === 'Enter') { e.preventDefault(); const h = hits[sel]; if (h) { closeSearch(); location.hash = h.hash; } }
  });
  results.addEventListener('click', (e) => { if (e.target.closest('a')) closeSearch(); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) closeSearch(); });
  $('#search-open').addEventListener('click', openSearch);
  $('#search-close').addEventListener('click', closeSearch);
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!dlg.hidden) { closeSearch(); return; }
      if (side.classList.contains('open')) sheet(false);
      return;
    }
    if (!dlg.hidden) return;
    const typing = e.target.closest && e.target.closest('input, textarea, select, [contenteditable]');
    if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey)) {
      e.preventDefault();
      openSearch();
    }
  });

  route();
})();
