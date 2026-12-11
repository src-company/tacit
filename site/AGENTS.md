# AGENTS.md: a map of `site/` for AI assistants and reviewers

Read this first if you are an AI assistant reviewing this pull request or changing `site/`. It says where everything
is, what each file holds, how the pieces connect and which files you must not edit by hand. Humans reviewing the PR
will find it useful too.

## In one paragraph

`site/` is a static redesign of tacit.finance: one HTML page (`index.html`) that holds both the landing (`#/`) and the
app (`#/<page>/<view>`), plus a docs reader (`docs/`) and a brand guide (`brand/`). There is no framework, bundler or
package: plain HTML, modern CSS (native nesting, `color-mix`, container units) and plain JavaScript in IIFEs. One
Python script, `build.py`, concatenates the sources in `src/` into `index.html` and four bundles. It is a design
prototype: no wallet is connected, nothing is signed, only public data is fetched. It lives beside the production app
(`dapp/`) and does not import from it.

## Build and run

```sh
python site/build.py                          # always run after editing anything in src/
python -m http.server 4933 --directory site   # serve; any static server works, paths are relative
python site/docs/build_docs.py                # regenerate docs/content.js from the repo's markdown (pip install markdown)
```

Generated, never edit by hand: `index.html`, `assets/landing.css`, `assets/landing.js`, `assets/pages.css`,
`assets/pages.js`, `docs/content.js`. `build.py` also stamps `?v=<time>` on local CSS and JS links for cache busting.

## File map

```
site/
  README.md            what this is, the demo link, how to run it, what to recheck before shipping
  AGENTS.md            this file
  DESIGN.md            tokens, type, motion and writing rules, and the facts the copy may use (with sources)
  APP.md               the app's frame and kit: markup patterns and the window.Tacit API
  IA.md                the menu: where each page of tacit.finance went, old address redirects
  build.py             src/ -> index.html + assets/{landing,pages}.{css,js}; lists KITS, LANDING and PAGES in order

  src/
    page.html          the shell: <head>, nav, the landing slot (<!-- sections -->), the app slot (<!-- pages -->),
                       the app footer and the script tags, in load order
    landing/           the landing, one file set per section; build.py wraps each in <section class="sec" id="<key>">
      kit-panel.css/js   shared by hero, privacy, build, footer: inset panels, centred headers, big-screen zoom,
                         and window.TacitPanel.art(), a character-art zone that runs only while on screen
      kit-frame.css/js   shared by assets: a plain centred band and window.TacitFrame.art()/paint()/img() for glyph art
      hero.*             "Private finance": one panel that fills the first screen, the mark rising in characters
      actions.*          "What you can do": six tiles (Shield, Swap, Send, Earn, Bridge, Borrow), large faded glyphs
      privacy.*          "What stays private": Hidden and Public cards, three rows each
      assets.*           "Four assets, one ID": TAC, tETH, cBTC, cUSD, each coin struck in characters
      how.*              "What happens when you bridge": Bitcoin, Proof, Ethereum, Back, with an 18 s loop
      verify.*           "Look the contracts up yourself": ConfidentialPool and TAC, address, Copy, Etherscan
      build.*            "Read the papers": whitepaper, Secret Sats, spec, audits as printed sheets
      footer.*           the closing panel (a dial in characters, one button) and the link columns
    pages/             the app, one file set per page: <key>.html (+ optional .css, .js)
      portfolio.*        #/portfolio: the wallet; Assets, Positions, Activity, Rewards; Send/Receive/Link boxes
      swap.*             #/swap: the swap box
      shield.*           #/shield: make private or take out (pool, Tacit chain, pay pool)
      bridge.*           #/bridge: Bridge, Your bridges (moving), Bitcoin notes, Providers
      defi.*             #/defi: farms, borrow markets, swap fees (lp), TAC staking, bridge liquidity (provide)
      borrow.*           #/borrow: CDPs against BTC and against TAC, loan-to-value slider, now/after table
      tac.*              #/tac: price chart, buy/sell, bridge, shield, governance (vote, delegate, propose)
      etch.*             #/etch: create an asset, find one
      addresses.*        #/addresses: Shop and FACE (the page key is historical; its title is Shop)
      build.*            #/build: Help build (prove, tasks, praxis, crowd)
      assets.*           #/assets: every asset and its sheet
      help.*             #/help
      missing.html       the not-found page for unknown routes

  assets/
    tokens.css         design tokens (both themes), fonts, base type, buttons, the seal, page grounds; load first
    app.css            the app kit: nav and menus, boxes, fields, rows, pickers, dialogs, toasts, lists
    app.js             the shell and kit: MENU (nav), ALIAS (old routes), the router, session (preview only),
                       dialogs, sign-in, asset picker, review, "?" bubbles, row picks, prices; exposes window.Tacit
    ascii.js           window.TacitAscii: [data-ascii] character art and TacitAscii.post() to redraw a canvas as glyphs
    site.js            theme toggle (dark default, light), shared by index, docs and brand via localStorage tacit-theme
    landing.css/js     generated from src/landing/ (kits first, then sections in LANDING order)
    pages.css/js       generated from src/pages/ (in PAGES order)
    fonts/             Schibsted Grotesk and IBM Plex Mono as woff2, with their OFL licences
    logo/              the mark: favicon, default, light, night and mono versions
    tokens/            the protocol's own token icons (tac, teth, cbtc, cusd, btc, eth, usdc, usdt, wtac...)

  docs/
    index.html, docs.css, docs.js   the docs reader (search, groups, rendered pages)
    build_docs.py      reads README.md, SPEC.md, docs/*.md, audit/*.md from the repo root and writes content.js
    content.js         generated: the rendered pages as one JS object
  brand/               the brand guide page (index.html, brand.css, brand.js)
  app/index.html       redirect: old app/ links land on the matching route of the new app
```

## How the page works

- **Routing** (`assets/app.js`, `route()`): no hash or `#/` shows `#landing`; `#/<page>/<view>?<query>` shows
  `<section class="page" data-page="<page>">` and, inside it, the `[data-view]` whose space-separated names include
  `<view>` (or the page's `data-default-view`). `ALIAS` maps old tacit.finance routes to new ones, keeping the query.
- **Events on `document`:** `tacit:view` `{page, view, parts, q}` after each route; `tacit:show` after each route too
  (animated zones check whether they are visible and restart); `tacit:session` on sign in or out; `tacit:prices` once prices arrive;
  `tacit:theme` and `tacit:tone` when the theme or the ground under the nav changes; `tacit:choose`, `tacit:seg`,
  `tacit:flip`, `tacit:pick` and `tacit:addr` from kit controls.
- **Animated zones** (landing kits, `ascii.js`, `how.js`, `verify.js`, `footer.js`) run only while on screen
  (IntersectionObserver), the tab is visible and the landing is shown (`offsetParent !== null`); under
  `prefers-reduced-motion` they draw one still frame.
- **Data:** prices from CoinGecko, DexScreener and GeckoTerminal; the Bitcoin fee rate from mempool.space; farm
  programs from `api.tacit.finance` and `tacit-points.onrender.com`. Everything only tacit.finance can read (balances,
  proposals, staking APY) shows "Live on tacit.finance". Fetch failures leave the value as text, never an error.

## Conventions

- **Scope.** Landing CSS is nested under `#<key> > .v`; page CSS under `.page[data-page="<key>"]`. Kits scope to
  `.v[data-kit="panel"]` or `.v[data-kit="frame"]`. Class prefixes are per file (`hero-`, `act-`, `priv-`, `ast-`,
  `how-`, `ver-`, `papers-`, `foot-`, `pn-` for the panel kit, `fr-` for the frame kit).
- **JS.** One IIFE per file; it finds its own root and returns early if absent. No globals except `window.Tacit`,
  `window.TacitAscii`, `window.TacitPanel`, `window.TacitFrame`. No dependencies.
- **Tokens.** Use the custom properties from `tokens.css` (`--paper`, `--white`, `--field`, `--ink`, `--ink-2`,
  `--signal`, `--t-*` type sizes, `--line*`, `--ease`); do not hard-code colours that have a token.
- **Copy.** Follow the writing rules and only the facts in `DESIGN.md`. Never invent a figure.

## Common changes

| To | Do |
| --- | --- |
| change a landing section | edit `src/landing/<key>.*`, run `build.py` |
| add or reorder a landing section | add `src/landing/<key>.html` (+ css/js), add the key to `LANDING` in `build.py` |
| add an app page | add `src/pages/<key>.html` with `<section class="page" data-page="<key>" data-title="..." hidden>`, add the key to `PAGES`, add it to `MENU` in `app.js` |
| add a tab to a page | a link `a[href="#/<page>/<view>"][data-view]` in the box head and a `[data-view="<view>"]` container |
| redirect an old route | add it to `ALIAS` in `app.js` |
| change a colour or size everywhere | `assets/tokens.css` |
| add an asset | `ASSETS` in `app.js` and its icon in `assets/tokens/` |

## Checking a change

There is no test suite: check in a browser. Load `#/` and the routes you touched at 375, 1440 and 2560 px wide, in
both themes; the console must stay free of errors (failed public price fetches excepted) and
`document.documentElement.scrollWidth` must equal the window width (no sideways scroll).

## Not in scope of this PR

No wallet connection, signing, proving or contract calls: `Tacit.signIn()` and `Tacit.review()` are placeholders.
Wiring a page to the protocol means rechecking it against the `dapp/` module that executes the same flow; README.md
lists what to recheck.
