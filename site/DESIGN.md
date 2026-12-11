# Design

The design system of `site/`, the rules every page follows, and the facts the copy is allowed to use.
The palette and the two typefaces are the live app's own Graphite theme: this is a redesign inside Tacit's
identity, not a new one.

## The idea

Tacit means *understood without being said*. The product hides amounts behind zero-knowledge proofs while everyone
can still check that the books balance. The design borrows from the world that has always done this on paper:
**security printing**. The inside of a bank envelope is printed with a dense tint so nobody can read the cheque
through it. The cheque is there and valid; you just cannot read it.

So the one recurring motif is **the seal**: wherever an amount is private it is drawn as a patch of security tint
(`.seal`, fine crossing lines) the width of the digits it hides. Everyone sees that a value exists and is proven;
only the key holder reads it. Everything else stays quiet.

Art is drawn in monospace characters (`assets/ascii.js`), the way the live app draws its menu art.

## Tokens (`assets/tokens.css`)

Dark is the default; light is one click away (`data-theme` on `<html>`, stored under `tacit-theme`).

| Token | Dark | Light | Role |
| --- | --- | --- | --- |
| `--paper` | `#131417` | `#E6E6E4` | page background |
| `--white` | `#1A1B1F` | `#F1F1EF` | boxes and sheets |
| `--field` | `#232428` | `#E7E7E6` | fields inside a box |
| `--raise` | `#2A2B31` | `#FFFFFF` | the picked tab, hovered rows |
| `--ink` | `#E4E4E1` | `#17181B` | text |
| `--ink-2` | `#9A9BA1` | `#5C5D62` | secondary text |
| `--ink-3` | `#86878D` | `#636468` | quiet labels |
| `--signal` | `#F7931A` | `#F7931A` | Bitcoin orange: the primary action and anything that is yours |

Asset colours: BTC `#F7931A`, ETH `#627EEA`, USD `#2775CA`.

**Type.** Schibsted Grotesk for words, IBM Plex Mono for amounts, addresses and code. Both are served from
`assets/fonts/` (OFL, licences alongside), so the CSP can stay at `font-src 'self'`.
Scale: 13 / 15 / 17 (body) / 21 / 28 / 36 / 48 / 64 / 88.

**Boxes.** 20px radius, a soft top-to-bottom shade and a 1px line, as in the live app. Fields carry the app's glyph
texture; a private field is outlined with a dashed line.

**Layout.** A 1160px container (`.wrap`). Headers are centred: a short title, then at most one sentence. Paragraphs
are left-aligned inside their block. On screens of 1800px and more the landing grows with the window (`zoom` steps in
`src/landing/kit-panel.css`). Every page is checked from 375px to 2560px wide.

**Motion.** Calm and in its own zone. Loops run only while their section is on screen and the tab is visible, and
show one still frame under `prefers-reduced-motion`. Hovers are 150 to 250ms: a 1 to 2px lift, a line one step
brighter, an underline. Nothing fades or slides in on scroll.

## Logo

Tacit's own mark, unchanged: a ring in the ink with a lowercase **t** in signal orange (ring stroke 2.5 on a 32 grid,
stem 2.8, bar 2.4, round caps). The ring follows the surface's ink; the t stays orange; on an orange surface both are
drawn in the ink. Wordmark: `tacit`, lowercase, Schibsted Grotesk 600. Mark files: `assets/logo/`. Token marks are
the protocol's own icons: `assets/tokens/`. The full guide is the brand page, `brand/`.

## Rules for every page

Visual:
- No arrows in buttons or links: a link is shown by underline or colour.
- No eyebrows (small uppercase labels above titles), no decorative numbering (01 / 02 / 03).
- No pills, badges, chips or status dots. Status is text.
- No glows, blurred gradients or halos; flat surfaces. No coloured bar on the left edge of a card or quote.
- No reflex grid of three feature cards; not everything in cards. No card inside a card.
- No text on an animated background: art and text live in separate zones.
- No fade-in or slide-up on scroll, no pixel or scramble effects.

Writing:
- Titles are short structural labels or one plain sentence, in sentence case. One sentence under a title, at most.
- Copy states the fact, then what happens next. Labels are one or two words; explanations go in a `?` bubble.
- No em or en dashes as punctuation. Tickers keep their names (TAC, tETH, cBTC, cUSD).
- Avoid "simple", "real", "truly", "crypto" and "Web3". "DeFi" is only the name of the DeFi menu.
- **No invented figure.** A number on screen is either fixed by the protocol (listed below) or live from the
  network. What only tacit.finance can read (balances, proposals, staking APY) reads "Live on tacit.finance".

## Facts the copy may use

All from this repository (README, SPEC, docs/, audit/). Anything not here needs a source before it goes on a page.

- Tacit is a Bitcoin metaprotocol for tokenization and confidential finance on Bitcoin, with a zero-knowledge bridge
  to a confidential zone on Ethereum. Assets are issued and moved in Taproot envelopes.
- Amounts are hidden by Pedersen commitments and range proofs (Bulletproofs+). Conservation is proven by a kernel
  signature. Any indexer running the spec reaches the same state from the chain alone. Recipients recover credits
  from their key alone.
- Live on Ethereum mainnet since 2026-09-18 (deploy block 25998736). First Bitcoin-native AMM pool live
  2026-09-25. The Tacit chain, a zk-rollup for private TAC payments settled on Ethereum, is live on mainnet.
- One tacit1 ID for both chains, from an Ethereum wallet, a Bitcoin wallet, a passkey or an imported key. Every
  balance recovers from your key plus chain data.
- On Bitcoin: issue assets with hidden or fair-launch supply; transfer confidentially; atomic offers; bids a
  watchtower fills while the buyer is offline; a native AMM with routes over up to four pools and batch clearing at a
  uniform price; LP farms; lock BTC at your own address for cBTC; Bitcoin-signed calls into Ethereum.
- In the confidential pool on Ethereum: wrap ETH or ERC-20s into notes, transfer privately, unwrap to any address;
  confidential AMM; pay by stealth (one-time key, refundable if unclaimed); borrow cUSD against cBTC; farm rewards in
  wTAC; any op relayed without gas, the relayer's fee bound inside the proof; anyone can prove and settle their own ops.
- The Tacit chain: hold and send TAC privately, each payment proved on the payer's device, each block one SP1 proof
  checked on Ethereum. Shield TAC from an Ethereum wallet with no ETH needed. A payment costs about a cent of TAC and
  lands in about a minute. Leaders lock 1,000 TAC for a seat and take turns. A forced queue on Ethereum takes any
  spend no leader takes.
- Between chains: a full proof-of-work Bitcoin header relay feeds an SP1 guest; roots accepted after 24
  confirmations. The fast lane spends a bound Bitcoin note directly on Ethereum. Ethereum to Bitcoin via an SP1
  light-client proof verified recursively. The same secp256k1 Pedersen commitment on both sides. No multisig,
  federation or attestor set signs a bridge message.
- Three SP1 programs (settle guest, Bitcoin reflection guest, Ethereum reflection guest) plus the Tacit chain's block
  program, each pinned by ELF hash to an immutable verifying key and rebuilt byte for byte.
- The pool, router and guests are immutable: no proxy, no upgrade path, no pause switch, no admin key over escrow,
  exits or payouts. The periphery (CollateralEngine, FarmManager) is governed by a 2-of-5 ops multisig with a one-hour
  delay, within on-chain bounds. cBTC escrow ratio 1.5x (wstETH). cUSD: 150% to mint, 130% liquidation.
- Hidden: amounts, which owned note a pool spend consumes, stealth recipients, trade sizes in prover-blind batches.
  Public: Bitcoin addresses and the transaction graph, asset ids on Bitcoin, the pool's deposit and withdrawal
  boundary, AMM reserves and their changes, CDP position amounts (owner unlinkable).
- You trust Bitcoin and Ethereum consensus, SP1 and Groth16 soundness, the sp1-helios sync committee, the ceremonies
  (only for circuits that use them), price feeds for cUSD and cBTC escrow. You do not trust relayers, the hosted API
  or IPFS gateways. Liveness only depends on someone proving; anyone can.
- EVM pool ceremony: 176 contributions from 120 keys on 26 and 27 September 2026, sealed with Bitcoin block 968,840.
  Private ETH live on Ethereum, Base and Robinhood Chain at the same addresses; a private transfer costs about 340k gas.
- TAC: 21,000,000 fixed supply, issued once on Bitcoin (genesis block 948242, 2026-05-07) with zero mint authority.
  The ERC-20 on Ethereum is minted only by the pool. The Ethereum-side airdrop sent 999,999 TAC to 8,652 recipients
  (`airdrop/v1/`); a separate distribution ran on Bitcoin. No sale or VC.
  Holders vote, the ops multisig carries out. A tenth of the relay's fee income funds TacBuyback. Holding TAC lowers
  the private exit fee (0.30% down to 0.25 / 0.20 / 0.15% at 100 / 1,000 / 10,000 TAC).
- Assets: TAC (private money born on Bitcoin), tETH (ETH 1:1, earns privately on either chain), cBTC (your bitcoin,
  private on Ethereum, 1:1 with BTC you lock, no custodian), cUSD (a dollar backed by bitcoin; no bitcoin sold to
  borrow, repay any time).
- Addresses: ConfidentialPool `0x000000000Ed1eabD231Be41d93b719056F7febFC`, TAC ERC-20
  `0xA1313eb9f3A445606D9583bcAc3ebeB56a858279`, TAC asset id
  `0xf0bbe868af10c6c67652a99709bf32048d1aa7194efe3e9a1ef1bde43f94762b`, EVM pool `0x000000c2A20657CE25f2Ba99737933D031AFBEE9`.
- Integrations: zFi (extensions), WNS (a .wei name for a tacit1 ID), nani (agentic wallet). Press: Bankless,
  "Tacit: A New Take on Confidential Bitcoin DeFi" (a quoted title).
- Links: tacit.finance, /tacit-v1 (whitepaper), /secret-sats, github.com/src-company/tacit, SPEC.md, SECURITY.md,
  audit/AUDITS.md, X @tacitfi, Discord, DefiLlama, /weld/stats/, /nodes/.
