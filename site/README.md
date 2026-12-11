# site: a redesign of tacit.finance

A complete front-end redesign of tacit.finance: the landing page, the app, the docs and a brand page. The menus are
reorganised so that every action lives in one place, and the look stays Tacit's own: the Graphite palette, the two
typefaces, the ring and orange t, art drawn in characters.

**Demo:** https://tacit-site.starny-consulting.workers.dev

This is a design prototype. It reads public data (prices, farm rates) but connects no wallet and signs nothing:
"Sign in" opens an empty preview account. Nothing here replaces `dapp/`; see [Wiring it to the protocol](#wiring-it-to-the-protocol).

## Run it

Static HTML, CSS and JavaScript, no framework and no package to install. One Python script assembles the page.

```sh
python site/build.py                          # src/ -> index.html, assets/landing.*, assets/pages.*
python -m http.server 4933 --directory site   # http://localhost:4933
python site/docs/build_docs.py                # only after the repository's markdown changes (needs `pip install markdown`)
```

Every path is relative, so `site/` can be served from any folder or host.

## What is in it

| Where | What | Sources |
| --- | --- | --- |
| `index.html` at `#/` | Landing: hero, what you can do, what stays private, the four assets, how the bridge works, the contracts, the papers, footer | `src/landing/` |
| `index.html` at `#/<page>/<view>` | App: Portfolio, Swap, Shield, Bridge, DeFi, Borrow, and under More: TAC, Assets, Etch, Shop, Help build, Help | `src/pages/` |
| `docs/` | Docs reader, generated from this repository's markdown (README, SPEC, docs/, audit/) | `docs/build_docs.py` |
| `brand/` | Brand guide: mark, palette, type, the seal, token marks, voice | `brand/` |
| `app/` | Redirect from the old `app/` links into the new app | `app/index.html` |

## The menu, before and after

The live app has 8 sections, about 30 tabs and 11 more pages, and the same actions are reachable from several
doors ($TAC > Bridge, Bridge > Bitcoin and Ethereum, Bridge > Fast TAC, $TAC > Fast bridge...). Here the nav is
**Portfolio, Swap, Shield, Bridge, DeFi, More**, and each action has one box:

- **Portfolio** is a wallet: the total, how much of it is private, six actions (Send, Receive, Swap, Bridge, Deposit,
  Link) that open their box over the page, and Assets, Positions, Activity, Rewards.
- **Bridge** is one box for every route (TAC standard or fast, tETH, cBTC, cUSD, BTC and ETH through a provider).
- **DeFi** groups every way to earn (farms, borrow markets, swap fees, bridge liquidity, TAC staking) with one box to act.
- Old addresses (`#/tac/shield`, `#/defi/swap`, `#/pay/send`...) redirect to their new place.

The full map, page by page, is in [`IA.md`](./IA.md).

## Read next

- [`AGENTS.md`](./AGENTS.md): the map of every file, how the build works, conventions and where to change what.
  Written for AI assistants and for anyone reviewing the code.
- [`DESIGN.md`](./DESIGN.md): tokens, type, motion, writing rules, and the facts the copy is allowed to use.
- [`APP.md`](./APP.md): the app's frame and kit (boxes, fields, rows, pickers, review dialog, events).
- [`IA.md`](./IA.md): where each page of tacit.finance went.

## Wiring it to the protocol

The pages reproduce the flows of `dapp/` as interfaces only. Before any part ships, recheck it against the live app:

- every box's fields, limits, fees, routes and wording against the `dapp/` module that executes it;
- every figure that is not live: the fixed protocol values listed in `DESIGN.md` must still match `docs/` and the
  deployed contracts;
- the sign-in, review and toast steps, which are placeholders here (`Tacit.signIn()`, `Tacit.review()` in
  `assets/app.js`);
- public data sources (CoinGecko, DexScreener, GeckoTerminal, mempool.space, `api.tacit.finance`) against the CSP in
  `dapp/_headers`;
- accessibility and both themes on the final markup;
- the `<meta name="robots" content="noindex">` in `src/page.html`, `docs/` and `brand/`, which keeps the preview out of search engines.

Fonts are already vendored as woff2 in `assets/fonts/` (OFL), so no third-party font host is needed.
