# The app inside the site

Landing and app are one page (`index.html`). `#/` is the landing; every other `#/<page>/<view>` shows one app page.
How the pages are grouped, and where each page of tacit.finance went, is in [`IA.md`](./IA.md). House rules and the
facts the copy may use are in [`DESIGN.md`](./DESIGN.md).

## The rule

One box per page. The box holds the action; its tabs are the page's views. Labels are one or two words. Every
explanation lives in a `?` bubble next to the thing it explains. No figure that is not fixed by the code or live
from the network; live figures read "Live on tacit.finance".

## Files

- `src/pages/<key>.html`: `<section class="page" data-page="<key>" data-title="..." data-default-view="..." hidden>`.
- `src/pages/<key>.css` (optional): rules nested under `.page[data-page="<key>"]`.
- `src/pages/<key>.js` (optional): an IIFE that finds its page and listens to the kit's events.
- `python build.py` assembles everything (order in `PAGES`). Never edit `index.html` or `assets/pages.*` by hand.

## Frame

```
h1.vh                       the page name, for screen readers
.stage                      480 px, centred   (.stage.wide 820 px for lists; .stage.split: a .side column of boxes, the action box on the right)
  .box
    .box-head               nav.box-tabs > a[href][data-view]   or   span.box-t   (+ .box-end, a .seg, a .qi)
    [data-view]             one per tab, the router shows one
      .box-body             the fields, rows and main button
    .box-sub                one or two secondary links (lists open in dialogs)
  .stage-links              at most three quiet links under the box
```

## Parts

| Part | Markup | Behaviour (from `assets/app.js`) |
|---|---|---|
| Bubble | `button.qi[data-tip="..."][aria-label]` | hover, focus or tap shows the tip |
| Amount field | `.fld > .fld-top (.fld-l + .src) + .fld-row (input.fld-amt + button.ab) + .fld-bot (.fld-chips or .fld-usd, .fld-bal or .lnk)` | `.ab[data-pick]` opens the asset picker, `.ab.static` does not; `[data-fill]` chips fill; `.src[data-auto]` shows where the asset sits; `.fld[data-stamp]` draws the asset's mark in glyphs; `button.lnk[data-addr]` opens `.fld-to.well` |
| Text field | `.fld.sm > .fld-top + input.fld-to` (address) or `input.fld-txt` | |
| Rows | `dl.rows > div > dt + dd` | `dd.mute` for live values |
| Pick in a row | `button.rp[data-title][data-value][data-choices='[[v, name, line, icon]]'] > span.rp-v` | opens a list; fires `tacit:choose` |
| Two chains | `.pair > button.rp.chain + button.flip[data-flip="chains"] + button.rp.chain` | the flip swaps them |
| Switch fields | `button.flip` between two `.fld` | swaps assets and amounts; fires `tacit:flip` |
| Segments | `.seg > button[data-v][aria-pressed]` (`.seg.full` fills the row) | fires `tacit:seg` |
| Main button | `button.btn.go[data-out][data-in][data-review-title][data-action][data-note]` | grey "Enter an amount" until the box's first amount is above 0 (`data-idle` for other words); then sign in, or a review built from the visible fields, rows and toggles |
| Toggle row | `label.tg > svg + .tg-t (b + small) + input[type=checkbox][role=switch]` | as "Swap privately" on tacit.finance |
| Loan slider | `.ltv[data-span] > .ltv-top + .ltv-track (.ltv-zones, .ltv-fill, .ltv-mark, input.ltv-in) + .ltv-foot` | driven by `borrow.js` |
| Now and after | `table.cmp` with `td.after[data-z]` | `data-z="warn"` or `"liq"` colours it |
| Lists | `.list > .li(.cols) > .who + .li-v + .li-acts > .mini` | |
| Empty state | `.empty > .empty-art[data-ascii="mark"] + b + p` | |
| By session | `[data-when="in"]`, `[data-when="out"]` | shown signed in, or signed out |

JS kit, `window.Tacit`: `assets`, `icon(id, size)`, `session`, `signIn()`, `pick()`, `review()`, `dialog(title, html)`,
`toast(text)`, `setChoice(rpButton, value)`, `assetBtn(abButton, id)`, `quantum()`, `prices()` (a promise of public
prices, once per visit), `usdOf(id)`, `usdLine(fld)`, `fmtUsd`, `fmtNum`, `refreshGo()`.
Events on `document`: `tacit:view` `{ page, view, parts, q }` after each route, `tacit:session` on sign in or out,
`tacit:prices` once prices arrive. A view container may answer to several names (`data-view="buy sell"`), and a page
may take names its own script handles (`data-extra-views="vote delegate propose"` on TAC).
Old addresses of tacit.finance (`#/tac/shield`, `#/defi/swap`, `#/chains/fast`...) are redirected by `ALIAS` in
`app.js`.
