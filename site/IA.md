# App structure

The live app has 8 sections, about 30 tabs and a menu of 11 more pages. Most of them are the same few actions seen
from different doors ($TAC > Bridge, Bridge > Bitcoin and Ethereum, Bridge > Fast TAC, $TAC > Fast bridge...).
Here every action lives once, in one box, and nothing is said twice: a list beside a box only holds what the box
does not show.

## Menu

| Menu | Opens | What is in it |
|---|---|---|
| Portfolio | `#/portfolio` | a wallet: the total and how much of it is private, six buttons (Send, Receive, Swap, Bridge, Deposit, Link) that open their box over the page, and four tabs: Assets (one line per asset with its live price; a line opens the asset's own sheet), Positions, Activity, Rewards (Points, Airdrop). Beside it: what waits on you, your ID |
| Swap | `#/swap` | one box |
| Shield | `#/shield` | one box: make private or take out, into the private pool, the Tacit chain or the pay pool |
| Bridge | `#/bridge` | one box: Bridge, Your bridges, Bitcoin notes, Providers. The Bridge tab covers every route: BTC and ETH swap through a provider, TAC standard or fast, tETH standard or fast back, cBTC, cUSD, USDT, any token on Ethereum |
| DeFi | `#/defi`, `#/borrow` | Liquidity providing (Farms, Borrow markets, Swap fees, Bridge liquidity), TAC staking (Stake TAC), Borrowing (Against BTC, Against TAC). Liquidity and staking share one page: every way, grouped, with live rates, and one box to act |
| More | | Yours: TAC (price, trading, votes), Assets, Tacit chain, Pay pool. Make: Etch, Shop, FACE. Help build: Prove, Tasks, Praxis, Govern, Crowd. Learn: Docs, Help, Brand, Source |

The Portfolio's six boxes are the same boxes as the Swap, Shield and Bridge pages: the box moves into the pop-up and
back, so there is one of each. Their addresses (`#/portfolio/send`, `#/portfolio/bridge?a=tac`...) open the pop-up
directly.

## Where each live page went

| tacit.finance | Here |
|---|---|
| Portfolio | Portfolio |
| $TAC > Price | More > TAC |
| $TAC > Shield, Tacit chain | Shield, into the Tacit chain |
| $TAC > Stake, DeFi > Stake | DeFi > Stake TAC |
| $TAC > Bridge, Bridge > Overview, Bridge > Bitcoin and Ethereum | Bridge, or Portfolio > Bridge |
| $TAC > Fast bridge, Bridge > Fast TAC | Bridge, speed Fast |
| $TAC > Manage, Bridge > Bitcoin notes | Bridge > Bitcoin notes |
| Bridge > BTC and ETH swap | Bridge, with BTC or ETH picked |
| Bridge > Providers | Bridge > Providers, and DeFi > Bridge liquidity to run one |
| $TAC > Vote, Govern | More > Govern |
| DeFi > Swap | Swap, or Portfolio > Swap |
| DeFi > Farm | DeFi > Farms, Borrow markets, Swap fees |
| Pay > Send, Pay pool | Portfolio > Send, Shield into the pay pool |
| Pay > Request | Portfolio > Receive |
| Pay > Claim links | Portfolio > Link |
| Borrow > Against BTC / Against TAC | DeFi > Borrowing |
| Rewards | Portfolio > Rewards |
| Assets | More > Assets |
| Etch | More > Etch |
| Shop, FACE | More > Shop, More > FACE |
| Prove, Tasks, Praxis, Crowd | More > Help build |
| Help | More > Help |
| Q-Day | Portfolio > Your ID > Quantum-safe key, and the account menu |

Old addresses (`#/trade/swap`, `#/earn/farm`, `#/tac/price`, `#/defi/swap`, `#/pay/send`, `#/vote`, `#/chains/fast`...)
redirect to their new place, with their options kept.

## Borrow, read as a CDP

Both markets are collateralised debt positions, laid out the way lending apps show them: the box sets collateral and
debt with a loan-to-value slider (its zones: safe, high risk or open to redemption, liquidation; a line at the
maximum); the panel beside it shows the loan now and after, the liquidation price, how far the price can fall before
it, and the market's fixed terms. Every figure comes from the deployed parameters (150% to mint and 130% to liquidate
for cUSD; 350%, 400% and 200% for TAC vaults, 1% fee once) and live public prices.

## Rules for every page

- One action box per page, at most 4 tabs in its head, none that repeats the menu. What helps decide sits beside it, never inside it, and is never
  a copy of what the box already shows.
- Labels of one or two words. At most one short line under the main button.
- Every explanation goes in a `?` bubble next to the label it explains.
- No figure that is not live or fixed by the code. Prices come from public market data (CoinGecko, DexScreener,
  GeckoTerminal, mempool.space for the Bitcoin fee rate); farm rates come from tacit.finance's public API, worked out
  the way tacit.finance does; what only tacit.finance can read (balances, proposals, staking APY) shows
  "Live on tacit.finance".
