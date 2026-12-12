# Token Radar — make.fun bounty entry, v9 (radar-4)

![make.fun](https://make.fun/badge/token-radar-01.svg)
![rank](https://make.fun/badge/token-radar-01/easonsong-dot/token-radar/rank.svg)
![reward](https://make.fun/badge/token-radar-01/easonsong-dot/token-radar/reward.svg)

Entry for **"Build the best token launch radar"**
([token-radar-01](https://make.fun/bounty/token-radar-01), $1,325, 10 places paid,
deadline **2026-12-14 10:00 UTC / 18:00 CST**).

The entry reads a sealed snapshot of every protocol DefiLlama tracks,
works out which ones still record no token and are not a wrapped or staked
product of one that trades, ranks them by what their launch would be worth,
and hands in a web dashboard with the board, a per-protocol evidence court,
the full 758-protocol ledger, the priced comps, the model and its validation,
and the steps to farm it.

**v9 is a presentation-alignment revision of the v4 entry.** The model
(radar-4), the board, every number and every verdict are byte-identical to
v4 — `board.json` and `data.js` do not change by a single byte. The only
change is the page header: v4 opened with a tall dark cover block carrying
four stat cards, which pushed the evidence stack and the board below the
first screen; v9 replaces it with a slim header band (title, one-line
claim, top of the board) so the stat cards, the protocol accounting, the
integrity strip and the first board rows all land on the first screen,
the way the leading entries present. Nothing below the header moves.

## The model (radar-4)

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
  that survives. A Huber fit (delta 1.345) of the same curve was tested and
  not kept — held-out miss ×3.40 leave-one-out / ×2.41 walk-forward against
  OLS's ×3.27 / ×2.11 — and category, 7-day growth, age and chain count were
  each tested and none lowers the held-out miss on both tests by 2%. The
  placebo (noise from the slug) is rejected. Held-out median miss of the
  market cap: **×2.11 walk-forward** (split 2024-07-15, 35 comps listed
  before, 35 after) and **×3.27 leave-one-out**, against a flat median
  multiple's ×4.52 / ×4.51. The printed P25–P75 band holds 49% of caps
  leave-one-out (57% walk-forward) against a stated 50%; P10–P90 holds
  78% (63%) against a stated 80%. Every row shows its band and its
  bootstrap rank range, not a single number. The rank ranges now come from
  200 bootstrap refits of **both** models — the size curve on resampled
  comps and the odds model on resampled peers — so a range carries value
  and odds uncertainty alike.
- **Token odds** are the peers' record, not a forecast: a logistic fit on
  the **518** dated peers that could rank or already record a token (327
  record one, base rate 63%). Features kept, in the order they were added,
  each kept only because Brier fell and AUC rose on **both** held-out tests:
  years tracked; category-family token share (shrunk, k=8); size (ln TVL);
  7-day TVL change; category size (ln peers); on Ethereum. Standardised
  weights: intercept +0.845, years tracked +0.882, family share +0.909,
  size +0.342, 7-day change −0.401, category size +0.201, on Ethereum
  +0.274. 10-fold Brier **0.166**, AUC **0.818**; walk-forward Brier
  **0.202**, AUC **0.740** (split 2025-01-23; train rate 83%, test rate
  44% — the hard test, because newly listed protocols rarely record a token
  yet). The walk-forward baseline is the training-set base rate scored on
  the test set (Brier 0.398). On the **383** clean-category peers the board
  actually comes from (base rate 50%), the same 10-fold predictions score
  Brier **0.207** and AUC **0.753** — the harder slice, without easy
  bridge/exchange/staking peers.
- **Category families** are the radar-4 change that matters. Fine-grained
  category token share (51 categories) is unstable walk-forward: added on
  top of the kept set it collapses to Brier 0.348 / AUC 0.530 walk-forward.
  Categories are instead grouped into nine families by what the protocol
  does, and a category joins its family only when at least **10 dated
  peers** carry it — counts from the snapshot, never outcomes — so no
  family share rests on a handful of peers and the long tail pools into
  Other. The families: Yield 111 peers (32% record a token, shrunk share
  0.337), Other 103 (68%, 0.676), Lending 81 (70%, 0.697), DEX 76 (72%,
  0.715), Derivatives 44 (52%, 0.539), Staking 34 (100%, 0.930), RWA 33
  (52%, 0.538), Bridge 23 (100%, 0.905), Exchange 13 (100%, 0.860). Tested
  and not kept on top of the kept set: years tracked in ln form (the
  alternative age form; walk-forward Brier 0.355), fine category share,
  chain count, and weakest-chain token share (it improves the 10-fold
  numbers slightly but worsens walk-forward, so the discipline drops it).
  The placebo is rejected. Every aggregate — family share, category size,
  chain share — is rebuilt from the training rows only inside each
  held-out fold, so no held-out row sees its own outcome.
- The board covers all **40** watchlist protocols, plus **20** protocols
  above the $50M floor the watchlist leaves out (badged OFF-LIST — the
  snapshot names no parent protocol for them, so no step-down can be
  measured), plus **138** pre-token protocols below the floor that pass the
  same no-token / not-wrapped-or-staked test the watchlist rule states
  (not a bridge, liquid-staking or exchange product, not a versioned pool,
  no wrapped/staked word in the name): **198 rows**, $20.71B of TVL,
  $869.6M of implied value in total. The ledger accounts for all **758**
  snapshot protocols in exactly one group, with a stated reason — 416
  record a token, 144 are set aside as bridge, staking, exchange, wrapped
  or versioned products.
- The **92** priced comps are shown in their own view with their market
  caps, fitted caps and residuals — the market's own values, never mixed
  into the ranking. Their market-cap-per-TVL is what prices the board.
- Clicking a row opens its **evidence court**: each kept odds feature's
  for/against logit contribution with the row's own numbers (family and
  its shrunk share, years tracked, TVL, 7-day change against the peer
  mean, category peer count, Ethereum presence), the intercept-plus-
  contributions arithmetic behind the printed odds, the three nearest
  priced comps by TVL behind the value-if-it-launches, same-category board
  peers, and the verdict drivers — including the drop a row would need to
  clear the $25/hour hurdle, as a multiple of its modelled drop.

Each row carries a six-step farm plan derived from the protocol's own
category, chains, TVL and age (action, capital, weekly qualifying action,
hold, claim, log), each step with its cost and time. The plan's verdict
arithmetic is the same one the board's verdict column uses, so the plan and
the verdict never disagree. The farm economics: a $10,000 deposit, a 7.5%
drop share pro-rata by deposit/TVL, 12 weeks, gas at typical
per-transaction fees on the protocol's cheapest chain, and the T-bill carry
on the deposit (4% a year, $92.31 over 12 weeks) — the drop has to clear
what the same capital earns risk-free. A row is FARM at $25 an hour net,
MARGINAL at net ≥ $0, else SKIP: **36 FARM, 37 marginal, 125 skip**. The
biggest implied values are too big to farm at $10,000 — the top ten rows
are all SKIP — and the page says so instead of hiding it. The farm sandbox
(deposit, drop share, horizon) recomputes every verdict live; at the
default the page matches `board.json` exactly.

Honest limits, stated plainly: the odds AUC of 0.818 (0.753 on clean
peers) is a ranking signal, not a probability anyone should trade on
directly; the walk-forward bands under-cover (P10–P90 holds 63% against a
stated 80%), so the printed ranges are optimistic for newly listed
protocols; the family mapping is a judgement about what protocols do, with
the ≥10-peer rule keeping small categories pooled rather than precisely
placed; and "no token" means the snapshot records none, which is not proof
none exists. A token may never launch, and farming can lose money.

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

Deep links: `#p=<slug>` opens a protocol's evidence court,
`#category=Lending` filters the board, `#scope=farm` shows the FARM rows,
`#tab=ledger`, `#tab=live` and `#tab=model` open the ledger, the priced
comps and the model-and-validation views. The farm sandbox (deposit, drop
share, horizon) recomputes verdicts live; at the default the page matches
`board.json` exactly.

## Test results

Local replica of the scorer's seven gate rows (`../verify.mjs`, kept
outside this repository), run against a fresh output directory:

| gate row | result |
| --- | --- |
| dashboard_files | pass — 3 files, 55,761 bytes, no network address |
| board_file | pass — 198 rows, 413,244 bytes |
| sorted_by_value | pass — ranks 1..198, implied value non-increasing |
| coverage | pass — all 40 watchlist slugs present |
| farm_steps | pass — every row 6 steps, 20–600 chars each |
| screenshots | pass — 3 images, 1440×1200, 138,965–145,927 bytes each |
| dossier_matches | pass — dossier 630,974 bytes, byte-identical to rebuild |

Three runs of `main.ts` over the same snapshot write byte-identical
outputs (`diff -r` clean), including one run under sandbox-like
conditions: the entry copied to `/tmp`, made read-only
(`chmod -R a+rX`, then `chmod -R a-w`), and run as uid 65534 with the
snapshot copied to `/tmp` — exit 0, output identical to the local runs.
That read-only run matters: copied dashboard files inherit the source's
0444 mode, so `main.ts` chmods each copy to 0644 before baking the
headline numbers into `index.html`.

The kit's own check
(`node cli/makefun.mjs check --kit . --repo <entry> --worktree`) reports
**4 passed, 1 failed, 17 skipped, 5 checked at submission**. The only
failure is `transcripts_present`, which needs the transcript bundle made
from the sessions that built this entry; `repo_readme` is skipped because
the local entry directory has no remote. Everything else the kit can check
locally passes.

Top of the board: 1. USDD $27.7M · 2. Steakhouse Financial $25.4M ·
3. Veda $21.6M · 4. Sentora Curator $21.1M · 5. Polymarket International
$19.0M · 6. Gauntlet $17.3M · 7. Symbiotic $15.4M · 8. Defi Saver Asset
Management $13.6M · 9. Bittensor dTAO $13.4M · 10. Hive Protocol $13.1M
(implied values from the snapshot as of 2026-11-14; a model, not a price).

## Files

- `main.ts` — entrypoint: snapshot in, `board.json` / `data.js` /
  `dashboard/` / `screenshots/` / `dossier.json` out.
- `lib/model.ts` — the radar-4 model, the board builder, farm plans.
- `vendor/makefun-board.ts` — make.fun's dossier library, copied from the
  kit unchanged (the kit requires this exact file).
- `dashboard/` — the static page: `index.html`, `app.css`, `app.js`
  (55,377 bytes in all; with the headline numbers baked in, 55,761 bytes,
  under the dossier's 65,536-byte text cap, so the dossier's text shows
  every line whole).
- `screenshots/` — `1-board.png` (cover and board), `2-detail.png` (USDD
  evidence court), `3-filtered.png` (FARM filter).
- `.makefun/owner.json` — the payout wallet claim file; unchanged from the
  submitted entry.
- `LICENSE` — MIT.

## To submit (not done by the builder)

1. Push this directory to the public GitHub repository named in the badges
   (`easonsong-dot/token-radar`); note the full 40-character commit SHA.
   Screenshots are PNGs — if the push route only carries text, upload the
   three screenshots through the GitHub web UI and note the resulting
   commit.
2. Make the transcript bundle from the sessions that built the entry
   (`node cli/makefun.mjs bundle --repo <repo> --system-prompt <file>
   --effort <level> --out transcripts.tar.gz`, from inside the unpacked
   kit), with `--redact` for the builder's personal details.
3. Submit repo URL + commit SHA + bundle before **2026-12-14 10:00 UTC**
   (at most 5 submissions a day, 10 in all; the last before the deadline
   is final). Re-run the kit's `check` with `--transcripts` first.
