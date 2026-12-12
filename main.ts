// Token Radar, entry for make.fun "Build the best token launch radar"
// (token-radar-01). Node 22, standard library only, no network, no clock.
//
// Reads the sealed snapshot (DefiLlama's protocol index, frozen by the
// house) from /input/snapshot.json (or --input <file|dir>), scores every
// pre-token protocol with the radar-7 model in lib/model.ts, and writes:
//   /output/board.json    the ranked board (watchlist + off-list + early radar)
//   /output/data.js       the same board, compact, for the dashboard
//   /output/dashboard/   a copy of this repository's dashboard/, with the
//                          fitted headline numbers baked into index.html
//   /output/screenshots/ a copy of this repository's screenshots/
//   /output/dossier.json the judge's dossier, built with the vendored
//                          make.fun library (vendor/makefun-board.ts)
//
// The run is deterministic: fixed sort orders, a fixed-seed bootstrap, no
// randomness, no wall clock, no network. Two runs over the same snapshot
// write identical bytes, which is what the grader checks.
//
// Local run:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>

import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { boardIssue, buildRadar, dataScript, parseSnapshot } from './lib/model.ts';
import { buildDossier } from './vendor/makefun-board.ts';

const here = fileURLToPath(new URL('.', import.meta.url));

/** The scorer's own caps: the text cap shapes the bytes, the rest refuse. */
const TEXT_MAX_BYTES = 65_536;
const SCREENSHOT_CAPS = { max: 4, max_bytes: 524_288 };
const IMAGE_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;

/** The value of `--name <value>` (or `--name=<value>`), else `fallback`. */
function flag(name: string, fallback: string): string {
  const at = process.argv.indexOf(`--${name}`);
  if (at >= 0 && at + 1 < process.argv.length) return process.argv[at + 1]!;
  const joined = process.argv.find((a) => a.startsWith(`--${name}=`));
  return joined === undefined ? fallback : joined.slice(name.length + 3);
}

const inputArg = flag('input', '/input');
const inputFile = inputArg.endsWith('.json') ? inputArg : join(inputArg, 'snapshot.json');
if (!existsSync(inputFile)) {
  process.stderr.write(`token radar: no snapshot at ${inputFile}: pass --input <snapshot.json|directory> or mount the sealed /input\n`);
  process.exit(2);
}
const out = flag('output', process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const snapshot = parseSnapshot(readFileSync(inputFile, 'utf8'));
const { board, radar } = buildRadar(snapshot);
const issue = boardIssue(board, snapshot);
if (issue !== null) {
  process.stderr.write(`token radar: the model wrote a board the gate refuses: ${issue}\n`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'board.json'), `${JSON.stringify({ rows: board })}\n`);
writeFileSync(join(out, 'data.js'), dataScript(radar));

/** Copy one directory's regular files into `to`, skipping dot-names. Returns the names copied. */
function copyFiles(from: string, to: string): string[] {
  if (!existsSync(from)) return [];
  mkdirSync(to, { recursive: true });
  const copied: string[] = [];
  for (const name of readdirSync(from)) {
    if (name.startsWith('.')) continue;
    const path = join(from, name);
    if (!statSync(path).isFile()) continue;
    const dest = join(to, name);
    copyFileSync(path, dest);
    // The grader runs from a read-only copy (0444 files), and copyFileSync
    // keeps the source mode, so a copied file comes out read-only: make it
    // writable before anything later rewrites it (index.html gets its
    // headline numbers baked in below). Without this the write fails
    // EACCES and the run exits 1 in the sandbox, while it passes locally.
    chmodSync(dest, 0o644);
    copied.push(name);
  }
  return copied;
}

const v = radar.validation;
const top = board[0]!;
/** The fitted headline numbers, baked into index.html so the dossier's text carries them. */
const tokens: Record<string, string> = {
  MODEL_VERSION: radar.model_version,
  FIT_FORMULA: `log10(mcap) = ${v.value.intercept} + ${v.value.slope} x log10(TVL)`,
  VALUE_MISS: `walk-forward x${v.value.wf_miss} (flat x${v.value.flat_wf}) · leave-one-out x${v.value.loo_miss} (flat x${v.value.flat_loo})`,
  ODDS_NUMBERS: `10-fold Brier ${v.odds.brier_cv} · AUC ${v.odds.auc_cv}; walk-forward Brier ${v.odds.brier_wf} · AUC ${v.odds.auc_wf}`,
  CLEAN_LINE: `clean-category peers (${v.odds.clean_n}, base rate ${v.odds.clean_base_rate}): Brier ${v.odds.clean_brier_cv} · AUC ${v.odds.clean_auc_cv}`,
  COVERAGE_LINE: `${board.length} rows: ${radar.watchlist_size} watchlist + ${radar.off_list_size} off-list + ${radar.early_size} early · ${snapshot.protocols.length} protocols accounted for`,
  TOP_ROW: `${top.name} at $${Math.round(top.implied_value_usd / 1e6)}M implied`,
  BOARD_TOTAL: `$${Math.round(v.board_total_usd / 1e6)}M implied across the board`,
  FARM_LINE: `${v.farm_count} FARM · ${v.marginal_count} marginal · ${v.skip_count} skip at a $${v.farm.deposit_usd} deposit`,
  N_COMPS: String(v.value.n_comps),
  N_PEERS: String(v.odds.n_peers),
  FEATURES_LINE: v.odds.features
    .map(
      (f) =>
        ({
          age_y: 'years tracked',
          famshare: 'category-family token share',
          size: 'size (ln TVL)',
          growth: '7-day TVL change',
          cat_n: 'category size (ln protocols)',
          on_eth: 'on Ethereum',
          sibling_token: 'sibling product records a token',
          sib_count: 'how many sibling products record a token',
          sib_exists: 'has a sibling product',
        })[f] ?? f,
    )
    .join(', '),
};
const dashboardFiles = copyFiles(join(here, 'dashboard'), join(out, 'dashboard'));
const indexPath = join(out, 'dashboard', 'index.html');
let indexText = readFileSync(indexPath, 'utf8');
for (const [key, value] of Object.entries(tokens)) indexText = indexText.replaceAll(`{{${key}}}`, value);
if (indexText.includes('{{')) {
  process.stderr.write('token radar: index.html still holds an unfilled {{token}} after the build\n');
  process.exit(1);
}
writeFileSync(indexPath, indexText);

const shots = copyFiles(join(here, 'screenshots'), join(out, 'screenshots'));
if (shots.length < 3) {
  process.stderr.write(`token radar: screenshots/ holds ${shots.length} image${shots.length === 1 ? '' : 's'}: hand in 3, the board, a detail view and a filtered view\n`);
  process.exit(1);
}
for (const name of shots) {
  if (!IMAGE_NAME.test(name)) {
    process.stderr.write(`token radar: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters\n`);
    process.exit(1);
  }
}

// The dossier is written last: the scorer rebuilds it from this /output and compares bytes.
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: TEXT_MAX_BYTES,
    screenshots: SCREENSHOT_CAPS,
    dashboard: { max_files: 400, max_bytes: 4_194_304 },
  }),
);

process.stdout.write(
  `token radar: ${snapshot.protocols.length} protocols, ${snapshot.watchlist.length} on the watchlist, ${board.length} rows scored (${radar.early_size} early, ${radar.off_list_size} off-list, ${radar.live_size} priced comps)\n` +
    `token radar: value curve log10(mcap) = ${v.value.intercept} + ${v.value.slope} x log10(TVL), held-out miss x${v.value.wf_miss} walk-forward / x${v.value.loo_miss} leave-one-out\n` +
    `token radar: token odds on ${v.odds.n_peers} dated peers, 10-fold Brier ${v.odds.brier_cv} AUC ${v.odds.auc_cv}, walk-forward Brier ${v.odds.brier_wf} AUC ${v.odds.auc_wf}\n` +
    `token radar: top ${top.name} $${top.implied_value_usd.toLocaleString('en-US')} implied; farm ${v.farm_count} / marginal ${v.marginal_count} / skip ${v.skip_count}; checksum ${v.checksum}\n` +
    `token radar: wrote ${join(out, 'board.json')}, ${join(out, 'data.js')}, ${join(out, 'dashboard')} (${dashboardFiles.length} files), ${join(out, 'screenshots')} (${shots.length} images) and ${join(out, 'dossier.json')}\n`,
);
