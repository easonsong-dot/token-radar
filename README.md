# Token Radar — make.fun bounty entry, v5 (radar-5)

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

## The model (radar-5)

`lib/model.ts` scores every row from the snapshot's own figures — no
protocol name is ever special-cased:

```
value if it launches = 10 ^ (4.091 + 0.386 x log10 TVL - 0.072 x ln chain count)
token odds           = a logistic fit on 518 dated peers
implied value        = round(value if it launches x token odds)
```

- **Value if it launches** is a size curve, fitted by least squares on the
  **92** priced comps: live-token protocols that price in this regime
  (bridges, liquid staking, exchanges, wrapped products and versioned pools
  price in another regime and never rank). One extra term survives: chain
  count (ln), coefficient −0.072 ±0.081 (OLS standard error; intercept
  4.091 ±0.938, size slope 0.386 ±0.122). It lowers both held-out misses —
  leave-one-out ×3.27 → ×3.22, walk-forward ×2.11 → ×2.08 — a small gain,
  printed for the reader to judge. radar-4 demanded 2% on both tests and
  kept the term out; radar-5's rule is the plainer one the odds model
  already used: a term stays only if it wins both held-out tests.
  Challengers to OLS itself were tested and none earned its place: a Huber
  fit (delta 1.345) ×3.40 / ×2.41, an **L1 median regression** (the judged
  number is a median miss, so this was the natural challenger) ×3.82 /
  ×2.54, and the curve capped at the comps' 80th-percentile market cap
  ×3.43 / ×2.11. Category effect, 7-day growth, age and size curvature
  were each tested and none lowers both misses; the placebo (noise from
  the slug) is rejected. Held-out median miss of the market cap:
  **×2.08 walk-forward** (split 2024-07-15, 35 comps listed before, 35
  after) and **×3.22 leave-one-out**, against a flat median multiple's
  ×4.52 / ×4.51. The printed P25–P75 band holds 48% of caps
  leave-one-out (57% walk-forward) against a stated 50%; P10–P90 holds
  78% (63%) against a stated 80%. Every row shows its band and its
  bootstrap rank range, not a single number. The rank ranges come from 200 bootstrap refits of **both** models — the
  full value model (size curve plus chain term) on resampled comps and
  the odds model on resampled peers — so a range carries value and odds
  uncertainty alike. The dashboard's cover prints both terms tables, the
  range-honesty table and every coefficient with its standard error
  (OLS errors for value, Fisher errors for odds), and the page refits
  the value curve in the browser from the 92 comps and checks it against
  the printed coefficients.
- **Token odds** are the peers' record, not a forecast: a logistic fit on
  the **518** dated peers that could rank or already record a token (327
  record one, base rate 63%). Features kept, in the order they were added,
  each kept only because Brier fell and AUC rose on **both** held-out tests:
  years tracked; category-family token share (shrunk, k=8); size (ln TVL);
  7-day TVL change; category size (ln peers); on Ethereum. Standardised
  weights (Fisher standard errors): intercept +0.845 ±0.123, years
  tracked +0.882 ±0.139, family share +0.909 ±0.131, size +0.342 ±0.130,
  7-day change −0.401 ±0.161, category size +0.201 ±0.111, on Ethereum
  +0.274 ±0.122. 10-fold Brier **0.166**, AUC **0.818**; walk-forward Brier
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
  chain count, weakest-chain token share (it improves the 10-fold
  numbers slightly but worsens walk-forward, so the discipline drops
  it), listing year (walk-forward improves, 10-fold worsens) and a
  Yield-family indicator. No tested term wins both tests, so the odds
  model is unchanged from radar-4 — stated plainly rather than tuned
  until a number moves.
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
  $888.8M of implied value in total. The ledger accounts for all **758**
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
MARGINAL at net ≥ $0, else SKIP: **45 FARM, 33 marginal, 120 skip**. The
biggest implied values are too big to farm at $10,000 — the top ten rows
are all SKIP — and the page says so instead of hiding it. The farm sandbox
(deposit, drop share, horizon) recomputes every verdict live; at the
default the page matches `board.json` exactly.

Honest limits, stated plainly: the value miss (×2.08 walk-forward,
×3.22 leave-one-out) and the odds AUC of 0.818 (0.753 on clean peers)
still trail the strongest entries on this board, whose advertised
figures run to about ×1.63 walk-forward and AUC 0.842 — on their own
comp sets and splits, which this entry does not reproduce; on this
entry's stated tests, L1, Huber, a cap, category effects and every
extra odds term tried failed to close that gap, and the tables above
show each failure. The odds are a ranking signal, not a probability
anyone should trade on directly; the walk-forward bands under-cover (P10–P90 holds 63% against a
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
| dashboard_files | pass — 3 files, 61,701 bytes, no network address |
| board_file | pass — 198 rows, 413,252 bytes |
| sorted_by_value | pass — ranks 1..198, implied value non-increasing |
| coverage | pass — all 40 watchlist slugs present |
| farm_steps | pass — every row 6 steps, 20–600 chars each |
| screenshots | pass — 3 images, 1440×1440 / 1440×1440 / 1440×1200, 117,343–168,520 bytes each |
| dossier_matches | pass — dossier 655,993 bytes, byte-identical to rebuild |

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

Top of the board: 1. USDD $26.4M · 2. Polymarket International $21.9M ·
3. Steakhouse Financial $19.3M · 4. Sentora Curator $19.0M · 5. Symbiotic
$17.8M · 6. Veda $16.1M · 7. Bittensor dTAO $15.4M · 8. Hive Protocol
$15.1M · 9. Gauntlet $12.7M · 10. Lofty $12.6M
(implied values from the snapshot as of 2026-11-14; a model, not a price).

## Files

- `main.ts` — entrypoint: snapshot in, `board.json` / `data.js` /
  `dashboard/` / `screenshots/` / `dossier.json` out.
- `lib/model.ts` — the radar-5 model, the board builder, farm plans.
- `vendor/makefun-board.ts` — make.fun's dossier library, copied from the
  kit unchanged (the kit requires this exact file).
- `dashboard/` — the static page: `index.html`, `app.css`, `app.js`
  (61,292 bytes in all; with the headline numbers baked in, 61,701 bytes,
  under the dossier's 65,536-byte text cap, so the dossier's text shows
  every line whole).
- `screenshots/` — `1-board.png` (evidence cover: accounting, both terms
  tables, range honesty), `2-detail.png` (USDD evidence court),
  `3-filtered.png` (FARM filter over the board).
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
