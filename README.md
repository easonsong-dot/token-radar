# Token Radar — make.fun bounty entry

![make.fun](https://make.fun/badge/token-radar-01.svg)
![rank](https://make.fun/badge/token-radar-01/easonsong-dot/token-radar/rank.svg)
![reward](https://make.fun/badge/token-radar-01/easonsong-dot/token-radar/reward.svg)

Entry for **"Build the best token launch radar"**
([token-radar-01](https://make.fun/bounty/token-radar-01), $1,325, 10 places paid,
deadline **2026-12-14 10:00 UTC / 18:00 CST**).

The entry reads a sealed snapshot of every protocol DefiLlama tracks,
works out which ones still record no token and are not a wrapped or staked
product of one that trades, ranks them by what their launch would be worth,
and hands in a web dashboard with the board, a detail view for each protocol
and the steps to farm it.

## The model (radar-2)

`lib/model.ts` scores every row with one function of the snapshot's own
figures — no protocol name is ever special-cased:

```
peer     = median(market cap / TVL) over live-token protocols in the same
           category (at least 3 peers), else the median over all live-token
           protocols; clamped to [0.05, 0.60]
growth   = clamp(change_7d, -60, 120) per cent
implied  = round( tvl_usd x peer
                  x (1 + growth / 100 x 0.5)
                  x (0.6 + min(age_days, 1095) / 1095 x 0.4)
                  x (1 + 0.04 x min(chains - 1, 5)) )
```

- The peer multiple is a **circulating** market cap per dollar of TVL, not
  a fully-diluted value: the snapshot carries no FDV, so the model uses the
  conservative figure and says so. The peer table is computed from the same
  snapshot at run time and printed on the dashboard.
- Age is days since DefiLlama first listed the protocol — how long it has
  run with no token (unknown age uses 365 days).
- The board covers all **40** watchlist protocols, plus **138** pre-token
  protocols below the $50M floor that pass the same no-token /
  not-wrapped-or-staked test the watchlist rule states (not a bridge,
  liquid-staking or exchange product, not a versioned pool, no
  wrapped/staked word in the name). It adds nothing above the floor that the
  watchlist leaves out: the snapshot carries no `parentProtocol` field, so
  an above-floor omission is the house's own screen and is not second-guessed.
- The **24** largest live-token protocols are set aside in their own view
  with their market caps shown — the market's own values, never mixed into
  the ranking. Their market-cap-per-TVL is what prices the board.

Each row carries a six-step farm plan derived from the protocol's own
category, chains, TVL and age (action, capital, weekly qualifying action,
hold, claim, log), each step with its cost and time. The dashboard
regenerates the same plan in the page, so the page and `board.json` agree —
the detail view recomputes the row live and says so when it matches.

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
`#category=Lending` filters the board, `#watchlist=1` shows the watchlist
only. The model sandbox (growth-weight slider) re-ranks the board live;
at the default weight the page matches `board.json` exactly.

## Test results

Local replica of the scorer's seven gate rows (`../verify.mjs`, kept
outside this repository), run against a fresh `out/`:

| gate row | result |
| --- | --- |
| dashboard_files | pass — 3 files, 37,506 bytes, no network address |
| board_file | pass — 178 rows, 275,428 bytes |
| sorted_by_value | pass — ranks 1..178, implied value non-increasing |
| coverage | pass — all 40 watchlist slugs present |
| farm_steps | pass — every row 6 steps, 124–192 chars each |
| screenshots | pass — 3 images, 1440×900 / 1440×1100, 147–227 KB each |
| dossier_matches | pass — dossier 755,676 bytes, byte-identical to rebuild |

Three runs of `main.ts` over the same snapshot write byte-identical
outputs. The kit's own check
(`node cli/makefun.mjs check --kit . --repo . --worktree`) passes
`competition_open`, `snapshot`, `license_osi` and `entrypoint`; the only
failure is `transcripts_present`, which needs the transcript bundle made
from the session that built this entry (see below).

Top of the board: 1. Steakhouse Financial $557.9M · 2. Gauntlet $332.3M ·
3. Veda $319.5M · 4. USDD $156.1M · 5. Upshift $114.6M (implied values from
the snapshot as of 2026-11-14; a model, not a price).

## Files

- `main.ts` — entrypoint: snapshot in, `board.json` / `data.js` /
  `dashboard/` / `screenshots/` / `dossier.json` out.
- `lib/model.ts` — the radar-2 model, the board builder, farm plans.
- `vendor/makefun-board.ts` — make.fun's dossier library, copied from the
  kit unchanged (the kit requires this exact file).
- `dashboard/` — the static page: `index.html`, `app.css`, `app.js`
  (37,506 bytes in all, so the dossier's text shows every line whole).
- `screenshots/` — `1-board.png` (board), `2-detail.png` (Steakhouse
  Financial detail), `3-filtered.png` (Lending filter).
- `LICENSE` — MIT.

## To submit (not done by the builder)

1. Create a **public** GitHub repository (after the 2026-11-14 opening)
   and push this directory; note the full 40-character commit SHA.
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
