# Token Radar — make.fun bounty entry, v2

![make.fun](https://make.fun/badge/token-radar-01.svg)
![rank](https://make.fun/badge/token-radar-01/easonsong-dot/token-radar/rank.svg)
![reward](https://make.fun/badge/token-radar-01/easonsong-dot/token-radar/reward.svg)

Entry for **"Build the best token launch radar"**
([token-radar-01](https://make.fun/bounty/token-radar-01), $1,325, 10 places paid,
deadline **2026-12-14 10:00 UTC / 18:00 CST**).

The entry reads a sealed snapshot of every protocol DefiLlama tracks,
works out which ones still record no token and are not a wrapped or staked
product of one that trades, ranks them by what their launch would be worth,
and hands in a web dashboard with the board, a detail view for each protocol,
the full 758-protocol ledger, the priced comps, the model and its validation,
and the steps to farm it.

## The model (radar-3)

`lib/model.ts` scores every row from the snapshot's own figures — no
protocol name is ever special-cased:

```
value if it launches = 10 ^ (3.958 + 0.394 x log10 TVL)
token odds           = a logistic fit on 518 dated peers
implied value        = round(value if it launches x token odds)
```

- **Value if it launches** is a size curve, fitted by least squares on the
  **92** priced comps: live-token protocols that price in this regime
  (bridges, liquid staking, exchanges, wrapped products and versioned pools
  price in another regime and never rank). The curve is the only value term
  that survives: category, 7-day growth, age and chain count were each
  tested and none lowers the held-out miss on both tests by 2%, and the
  placebo (noise from the slug) is rejected. Held-out median miss of the
  market cap: **×2.11 walk-forward** (split 2024-07-15, 35 comps listed
  before, 35 after) and **×3.27 leave-one-out**, against a flat median
  multiple's ×4.52 / ×4.51. The printed P25–P75 band holds 49% of caps
  leave-one-out (57% walk-forward) against a stated 50%; P10–P90 holds
  78% (63%) against a stated 80%. Every row shows its band and its
  bootstrap rank range (200 refits), not a single number.
- **Token odds** are the peers' record, not a forecast: a logistic fit on
  the **518** dated peers that could rank or already record a token (327
  record one, base rate 63%). Features kept, in order: years tracked, 7-day
  TVL change, category token share (shrunk, k=8). Size and chain count were
  tested and not kept; the placebo is rejected. 10-fold Brier **0.189**,
  AUC **0.781**; walk-forward Brier **0.286**, AUC **0.608** (split
  2025-01-23; train rate 83%, test rate 44% — the hard test, because newly
  listed protocols rarely record a token yet). The walk-forward baseline is
  the training-set base rate scored on the test set (Brier 0.398).
- The board covers all **40** watchlist protocols, plus **20** protocols
  above the $50M floor the watchlist leaves out (badged OFF-LIST — the
  snapshot names no parent protocol for them, so no step-down can be
  measured), plus **138** pre-token protocols below the floor that pass the
  same no-token / not-wrapped-or-staked test the watchlist rule states
  (not a bridge, liquid-staking or exchange product, not a versioned pool,
  no wrapped/staked word in the name): **198 rows**. The ledger accounts
  for all **758** snapshot protocols in exactly one group, with a stated
  reason — 416 record a token, 144 are set aside as bridge, staking,
  exchange, wrapped or versioned products.
- The **92** priced comps are shown in their own view with their market
  caps, fitted caps and residuals — the market's own values, never mixed
  into the ranking. Their market-cap-per-TVL is what prices the board.

Each row carries a six-step farm plan derived from the protocol's own
category, chains, TVL and age (action, capital, weekly qualifying action,
hold, claim, log), each step with its cost and time. The plan's verdict
arithmetic is the same one the board's verdict column uses, so the plan and
the verdict never disagree. The farm economics: a $10,000 deposit, a 7.5%
drop share pro-rata by deposit/TVL, 12 weeks, gas at typical
per-transaction fees on the protocol's cheapest chain, and the T-bill carry
on the deposit (4% a year, $92.31 over 12 weeks) — the drop has to clear
what the same capital earns risk-free. A row is FARM at $25 an hour net,
MARGINAL at net ≥ $0, else SKIP: **46 FARM, 39 marginal, 113 skip**. The
biggest implied values are too big to farm at $10,000 — the top ten rows
are all SKIP — and the page says so instead of hiding it. The farm sandbox
(deposit, drop share, horizon) recomputes every verdict live; at the
default the page matches `board.json` exactly.

## Run it

Node 22.18 or later, standard library only, no network, no clock.
`main.ts` reads the sealed snapshot and writes the board, the dashboard's
data, the dashboard and screenshots, and the judge's dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>
```

The snapshot is the kit's `input/snapshot.json` (DefiLlama
`https://api.llama.fi/protocols`, fetched 2026-11-14T01:18:33Z; 758
protocols, watchlist floor $50,000,000). It is not shipped in this
repository — the grader mounts its own sealed copy at `/input`.

View the dashboard locally (it renders with no network):

```sh
cd out && python3 -m http.server 8123
# open http://127.0.0.1:8123/dashboard/index.html
```

Deep links: `#p=<slug>` opens a protocol's detail view,
`#category=Lending` filters the board, `#scope=farm` shows the FARM rows,
`#tab=ledger`, `#tab=live` and `#tab=model` open the ledger, the priced
comps and the model-and-validation views. The farm sandbox (deposit, drop
share, horizon) recomputes verdicts live; at the default the page matches
`board.json` exactly.

## Test results

Local replica of the scorer's seven gate rows (`../verify.mjs`, kept
outside this repository), run against a fresh `out/`:

| gate row | result |
| --- | --- |
| dashboard_files | pass — 3 files, 44,105 bytes, no network address |
| board_file | pass — 198 rows, 413,173 bytes |
| sorted_by_value | pass — ranks 1..198, implied value non-increasing |
| coverage | pass — all 40 watchlist slugs present |
| farm_steps | pass — every row 6 steps, 20–600 chars each |
| screenshots | pass — 3 images, 1440×1200 / 1440×1100, 314–331 KiB each |
| dossier_matches | pass — dossier 1,357,714 bytes, byte-identical to rebuild |

Three runs of `main.ts` over the same snapshot write byte-identical
outputs. The kit's own check
(`node cli/makefun.mjs check --kit . --repo . --worktree`) passes every
row it can check locally; the only failure is `transcripts_present`,
which needs the transcript bundle made from the session that built this
entry (see below).

Top of the board: 1. USDD $17.1M · 2. Defi Saver Asset Management $15.0M ·
3. b14g $13.6M · 4. Polymarket International $13.6M · 5. Lightning Network
$13.4M (implied values from the snapshot as of 2026-11-14; a model, not a
price). The v1 entry's flat median multiple put the same protocols far
higher — its top ten run 6× to 129× above v2's implied values for the same
names (Steakhouse Financial $557.9M → $4.3M, Gauntlet $332.3M → $2.7M,
Veda $319.5M → $11.6M): the size curve and the odds are what changed, and
the held-out tests are why.

## Files

- `main.ts` — entrypoint: snapshot in, `board.json` / `data.js` /
  `dashboard/` / `screenshots/` / `dossier.json` out.
- `lib/model.ts` — the radar-3 model, the board builder, farm plans.
- `vendor/makefun-board.ts` — make.fun's dossier library, copied from the
  kit unchanged (the kit requires this exact file).
- `dashboard/` — the static page: `index.html`, `app.css`, `app.js`
  (44,105 bytes in all, so the dossier's text shows every line whole).
- `screenshots/` — `1-board.png` (board), `2-detail.png` (USDD detail),
  `3-filtered.png` (FARM filter).
- `LICENSE` — MIT.

## To submit (not done by the builder)

1. Create a **public** GitHub repository (after the 2026-11-14 opening)
   and push this directory; note the full 40-character commit SHA. The
   badge links at the top of this README name the repository they are
   submitted from — update them if the repository is not
   `easonsong-dot/token-radar`.
2. Make the transcript bundle from the session that built the entry
   (`node cli/makefun.mjs bundle --repo <repo> --system-prompt <file>
   --effort <level> --out transcripts.tar.gz`, from inside the unpacked
   kit), with `--redact` for the builder's personal details.
3. A Solana payout wallet is required: create one (the builder did not,
   and holds no key for it), and either sign in with GitHub as the
   repository's owner or add `.makefun/owner.json` holding
   `{"wallet": "<base58 address>"}` with the first commit.
4. Submit repo URL + commit SHA + bundle before **2026-12-14 10:00 UTC**
   (at most 5 submissions a day, 10 in all; the last before the deadline
   is final). Re-run the kit's `check` with `--transcripts` first.
