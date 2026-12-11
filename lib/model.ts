// Token Radar's model, version radar-5: one sealed snapshot of the protocol
// universe in, one ranked board out. Every coefficient is fitted on this
// snapshot and tested held-out; nothing is a hardcoded list of names.
//
//   value if launches  log10(mcap) = a + b x log10(TVL) + c x ln chain
//                     count, OLS on the priced comps (live-token protocols
//                     that price in this regime). The flat median multiple
//                     is the baseline it must beat; Huber, L1 median
//                     regression and an 80th-percentile cap are tested
//                     against OLS, and every further term is kept only
//                     when it lowers the held-out miss on both tests.
//   token odds        a logistic fit on the dated peers (protocols with a
//                     listing date that could rank or already record a
//                     token): years tracked, the token share of the
//                     protocol's category family, size, 7-day growth,
//                     category size and Ethereum presence. Categories are
//                     grouped into families by what the protocol does; a
//                     category joins its family only when at least 10 dated
//                     peers carry it (counts from the snapshot, never
//                     outcomes), so no family share rests on a handful of
//                     peers and the long tail pools into Other. The odds
//                     are the peers' record, not a forecast that a token
//                     will launch.
//   implied value     value if launches x token odds, ranked strongest
//                     first. Intervals come from the fit's residuals;
//                     rank ranges from 200 bootstrap refits of both the
//                     value curve and the odds model (fixed seed).
//   farm verdict      pro-rata economics on a stated $10,000 deposit:
//                     the drop is the deposit's share of TVL times a 7.5%
//                     drop share of the implied value, minus gas on the
//                     cheapest chain over 12 weeks; FARM clears $25/hour,
//                     MARGINAL clears $0, the rest SKIP.

/** The snapshot's protocol entry: exactly the ten fields the sealed input carries. */
export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

/** The whole snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

/** One row of the value fit's terms table: a term, its held-out miss, and whether it survived. */
export interface ValueTermRow {
  term: string;
  loo_miss: number;
  wf_miss: number;
  kept: 'baseline' | 'kept' | 'tested' | 'rejected';
}

/** The fitted size curve and its held-out record. */
export interface ValueFit {
  intercept: number;
  slope: number;
  n_comps: number;
  flat_loo: number;
  flat_wf: number;
  loo_miss: number;
  wf_miss: number;
  wf_cut: string;
  wf_train: number;
  wf_test: number;
  resid_p25: number;
  resid_p75: number;
  resid_p10: number;
  resid_p90: number;
  loo_cov2575: number;
  loo_cov1090: number;
  wf_cov2575: number;
  wf_cov1090: number;
  within3_loo: number;
  within3_wf: number;
  /** Fitted coefficients: intercept, size slope, then each kept term in table order. */
  coef: number[];
  /** OLS standard errors of `coef`, same order. */
  coef_se: number[];
  /** Keys of the value terms that survived, in table order. */
  term_keys: string[];
}

/** One row of the odds fit's terms table. */
export interface OddsTermRow {
  term: string;
  brier_cv: number;
  auc_cv: number;
  brier_wf: number;
  auc_wf: number;
  kept: 'baseline' | 'kept' | 'tested' | 'rejected';
}

/** One category family's peer record: how many dated peers, how many record a token. */
export interface FamilyRow {
  family: string;
  peers: number;
  with_token: number;
  share: number;
  shrunk: number;
}

/** The fitted odds model and its held-out record. */
export interface OddsFit {
  features: string[];
  weights: number[];
  /** Fisher-information standard errors of `weights`, same order. */
  weight_se: number[];
  mu: number[];
  sd: number[];
  n_peers: number;
  base_rate: number;
  base_brier: number;
  brier_cv: number;
  auc_cv: number;
  brier_wf: number;
  auc_wf: number;
  wf_cut: string;
  wf_train: number;
  wf_test: number;
  train_rate: number;
  test_rate: number;
  /** The clean-category slice of the same 10-fold predictions: board rows come from these categories. */
  clean_n: number;
  clean_base_rate: number;
  clean_brier_cv: number;
  clean_auc_cv: number;
  /** A category joins its family only when at least this many dated peers carry it. */
  family_min_peers: number;
  families: FamilyRow[];
}

/** One group of the ledger: every protocol accounted for once. */
export interface LedgerGroup {
  key: string;
  label: string;
  count: number;
  reason: string;
  top: { name: string; tvl_usd: number }[];
}

/** The farm economics' stated assumptions. */
export interface FarmEconomics {
  deposit_usd: number;
  drop_share: number;
  weeks: number;
  hurdle_per_hour: number;
  setup_minutes: number;
  weekly_minutes: number;
  /** The risk-free rate the deposit forgoes while it sits in the position. */
  tbill_annual: number;
  gas_usd: { chain: string; per_tx: number }[];
}

/** Everything the dashboard's evidence sections render. */
export interface Validation {
  value: ValueFit;
  value_terms: ValueTermRow[];
  odds: OddsFit;
  odds_terms: OddsTermRow[];
  ledger: LedgerGroup[];
  farm: FarmEconomics;
  board_total_usd: number;
  board_tvl_usd: number;
  farm_count: number;
  marginal_count: number;
  skip_count: number;
  checksum: string;
  bootstrap_refits: number;
}

/** A farm step: the action, what it costs, and how long it takes. */
export interface FarmStep {
  text: string;
  cost: string;
  time: string;
}

/** One row of board.json: the ranked board's row. */
export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  age_days: number | null;
  value_if_launches_usd: number;
  token_odds: number;
  implied_value_usd: number;
  implied_p25_usd: number;
  implied_p75_usd: number;
  implied_p10_usd: number;
  implied_p90_usd: number;
  rank_lo: number;
  rank_hi: number;
  off_list: boolean;
  verdict: 'FARM' | 'MARGINAL' | 'SKIP';
  drop_usd: number;
  fees_usd: number;
  carry_usd: number;
  net_usd: number;
  net_per_hour_usd: number;
  farm_capital_usd: number;
  farm_hold_days: number;
  model: {
    value_intercept: number;
    value_slope: number;
    value_if_launches_usd: number;
    token_odds: number;
    age_days: number | null;
  };
  farm_steps: string[];
}

/** One row's odds evidence: its family context and each kept feature's logit contribution. */
export interface RowEvidence {
  family: string;
  family_peers: number;
  family_share: number;
  category_peers: number;
  odds_contrib: number[];
  odds_logit: number;
}

/** The dashboard's compact view of one row. */
export interface RadarRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  age_days: number | null;
  value_if_launches_usd: number;
  token_odds: number;
  implied_value_usd: number;
  implied_p25_usd: number;
  implied_p75_usd: number;
  implied_p10_usd: number;
  implied_p90_usd: number;
  rank_lo: number;
  rank_hi: number;
  verdict: 'FARM' | 'MARGINAL' | 'SKIP';
  drop_usd: number;
  fees_usd: number;
  carry_usd: number;
  net_usd: number;
  net_per_hour_usd: number;
  farm_capital_usd: number;
  farm_hold_days: number;
  on_watchlist: boolean;
  off_list: boolean;
  farm_steps: string[];
  family: string;
  family_peers: number;
  family_share: number;
  category_peers: number;
  odds_contrib: number[];
  odds_logit: number;
}

/** A priced comp: a live-token protocol the value curve is fitted on. */
export interface CompRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number;
  change_7d: number | null;
  multiple: number;
  fitted_mcap_usd: number;
  residual_log10: number;
}

/** Everything the dashboard needs. */
export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model_version: string;
  watchlist_size: number;
  board_size: number;
  early_size: number;
  off_list_size: number;
  live_size: number;
  validation: Validation;
  rows: RadarRow[];
  comps: CompRow[];
}

/** Why the snapshot is not one this model can score. */
export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

/** The model's version label: the dashboard names it and the rules quote it. */
export const MODEL_VERSION = 'radar-5';

/** The farm plan's stated assumptions. */
export const FARM: FarmEconomics = {
  deposit_usd: 10000,
  drop_share: 0.075,
  weeks: 12,
  hurdle_per_hour: 25,
  setup_minutes: 45,
  weekly_minutes: 10,
  tbill_annual: 0.04,
  gas_usd: [
    { chain: 'Solana', per_tx: 0.25 },
    { chain: 'BSC', per_tx: 0.3 },
    { chain: 'Sui', per_tx: 0.3 },
    { chain: 'Aptos', per_tx: 0.3 },
    { chain: 'Polygon', per_tx: 0.4 },
    { chain: 'Sonic', per_tx: 0.4 },
    { chain: 'Base', per_tx: 0.5 },
    { chain: 'Arbitrum', per_tx: 0.5 },
    { chain: 'Optimism', per_tx: 0.5 },
    { chain: 'Ink', per_tx: 0.5 },
    { chain: 'Monad', per_tx: 0.5 },
    { chain: 'Berachain', per_tx: 0.5 },
    { chain: 'Hyperliquid', per_tx: 0.5 },
    { chain: 'zkSync Era', per_tx: 0.5 },
    { chain: 'Linea', per_tx: 0.5 },
    { chain: 'Scroll', per_tx: 0.5 },
    { chain: 'Mantle', per_tx: 0.5 },
    { chain: 'Avalanche', per_tx: 0.6 },
    { chain: 'Starknet', per_tx: 0.6 },
    { chain: 'Tron', per_tx: 1 },
    { chain: 'Bittensor', per_tx: 1 },
    { chain: 'Bitcoin', per_tx: 2 },
    { chain: 'Ethereum', per_tx: 3 },
  ],
};

/** Bootstrap refits behind every rank range. */
export const BOOTSTRAP_REFITS = 200;

/** Share shrinkage: a family/category/chain share is pulled toward the global rate by this many peers. */
const CAT_SHARE_K = 8;

/** A category joins its family only when at least this many dated peers carry it. */
const FAMILY_MIN_PEERS = 10;

/**
 * Category families, by what the protocol does. The assignment is fixed here;
 * whether a category actually joins its family is decided by the snapshot's
 * peer counts (FAMILY_MIN_PEERS), never by outcomes. Categories not listed,
 * and listed categories with too few dated peers, pool into Other.
 */
const FAMILY_OF: Record<string, string> = {
  Dexs: 'DEX',
  'Liquidity Manager': 'DEX',
  Lending: 'Lending',
  CDP: 'Lending',
  'CDP Manager': 'Lending',
  'Uncollateralized Lending': 'Lending',
  'Collateral Management': 'Lending',
  'Collateral Markets': 'Lending',
  Yield: 'Yield',
  'Yield Aggregator': 'Yield',
  'Risk Curators': 'Yield',
  'Onchain Capital Allocator': 'Yield',
  'Leveraged Farming': 'Yield',
  Farm: 'Yield',
  Derivatives: 'Derivatives',
  'Basis Trading': 'Derivatives',
  Options: 'Derivatives',
  Synthetics: 'Derivatives',
  'Prediction Market': 'Derivatives',
  'Interest Rate Derivatives': 'Derivatives',
  'Options Vault': 'Derivatives',
  RWA: 'RWA',
  'Liquid Staking': 'Staking',
  'Liquid Restaking': 'Staking',
  'Restaked BTC': 'Staking',
  'Staking Pool': 'Staking',
  Restaking: 'Staking',
  'Anchor BTC': 'Staking',
  'Decentralized BTC': 'Staking',
  Bridge: 'Bridge',
  'Canonical Bridge': 'Bridge',
  'Cross Chain Bridge': 'Bridge',
  CEX: 'Exchange',
};

const DAY_MS = 86_400_000;

/** A finite number, else `fallback`. */
function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** A whole day count from `from` to `to`, clamped at zero; null when either date is absent or bad. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/** The median of a non-empty list of finite numbers. */
function median(values: number[]): number {
  const sorted = values.slice().sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/** A quantile of a sorted list, linear interpolation. */
function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo]! + (sorted[hi]! - sorted[lo]!) * (pos - lo);
}

/** Clamp `n` into [`lo`, `hi`]. */
function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

/** Round to 3 decimals for display. */
function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

/** Round to 2 decimals for display. */
function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** A deterministic PRNG (mulberry32) so bootstrap refits are byte-identical every run. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** FNV-1a 32-bit hash, hex: the integrity strip's checksum of the board's ranks. */
export function fnv1a(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** DefiLlama's version-marker rule: a name ending in a release is a pool of another protocol. */
const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;

/** A whole word `wrapped`, `staked` or `staking`, in any case. */
const WRAPPED_OR_STAKED = /\b(wrapped|staked|staking)\b/i;

/** Categories the watchlist rule keeps out: bridges, liquid staking and exchanges. */
const EXCLUDED_CATEGORIES = new Set(['Bridge', 'Canonical Bridge', 'Liquid Staking', 'Liquid Restaking', 'Restaked BTC', 'CEX']);

/** Exchange names a protocol name must not begin with. */
const EXCHANGE_PREFIXES = ['Binance', 'Coinbase', 'Bybit', 'Kraken', 'Bitget', 'OKX', 'Bitfinex', 'Gemini'];

/** Whether a protocol records a token at all (a gecko id or a symbol on its record). */
export function hasToken(p: SnapshotProtocol): boolean {
  return p.gecko_id !== null || p.symbol !== null;
}

/** Whether a protocol records no token at all. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/** Whether a protocol's category and name pass the watchlist rule's own screen. */
function cleanCategoryAndName(p: SnapshotProtocol): boolean {
  if (p.category !== null && EXCLUDED_CATEGORIES.has(p.category)) return false;
  if (VERSIONED.test(p.name)) return false;
  if (WRAPPED_OR_STAKED.test(p.name)) return false;
  if (EXCHANGE_PREFIXES.some((prefix) => p.name.startsWith(prefix))) return false;
  return true;
}

/**
 * Whether a protocol is one the board may rank: pre-token, not a bridge,
 * liquid-staking or exchange product, not a versioned pool, its name
 * carrying no wrapped/staked word and beginning with no exchange's name.
 */
export function isRankable(p: SnapshotProtocol): boolean {
  return isPreToken(p) && cleanCategoryAndName(p);
}

/** Whether a protocol is a priced comp for the value curve: a live token that prices in this regime. */
export function isCleanComp(p: SnapshotProtocol): boolean {
  if (p.mcap_usd === null || p.mcap_usd <= 0 || p.tvl_usd <= 0) return false;
  return cleanCategoryAndName(p);
}

/** The snapshot's protocol by slug. */
function bySlug(protocols: SnapshotProtocol[]): Map<string, SnapshotProtocol> {
  return new Map(protocols.map((p) => [p.slug, p]));
}


// ---------------------------------------------------------------- value curve

/** A value term: its label and its extra design column. */
interface ValueTerm {
  key: string;
  label: string;
  extra: (p: SnapshotProtocol, catOff: Map<string, number> | null, asOf: string) => number;
}

/** The value fit's candidate terms, in the order they are added. */
const VALUE_TERMS: ValueTerm[] = [
  { key: 'cat', label: '+ Category effect, shrunk', extra: (p, catOff) => catOff?.get(p.category ?? 'Other') ?? 0 },
  { key: 'growth', label: '+ 7-day TVL growth', extra: (p) => clamp(finite(p.change_7d, 0), -60, 120) / 100 },
  { key: 'age', label: '+ Age, years listed', extra: (p, _c, asOf) => Math.log(Math.max(ageDays(asOf, p.listed_at) ?? 365, 30) / 365) },
  { key: 'chains', label: '+ Chain count, ln', extra: (p) => Math.log(Math.max(p.chains.length, 1)) },
  { key: 'quad', label: '+ Size curvature, (log10 TVL - 8)^2', extra: (p) => (Math.log10(p.tvl_usd) - 8) ** 2 },
  { key: 'placebo', label: '+ Placebo: noise from the slug', extra: (p) => (fnv1a(p.slug).charCodeAt(0) % 100) / 100 },
];

/** Least squares through the normal equations with Gaussian elimination. */
function ols(design: number[][], y: number[]): number[] {
  const k = design[0]!.length;
  const a: number[][] = Array.from({ length: k }, () => new Array<number>(k + 1).fill(0));
  for (let r = 0; r < design.length; r++) {
    const row = design[r]!;
    for (let i = 0; i < k; i++) {
      for (let j = 0; j < k; j++) a[i]![j]! += row[i]! * row[j]!;
      a[i]![k]! += row[i]! * y[r]!;
    }
  }
  for (let c = 0; c < k; c++) {
    let piv = c;
    for (let r = c + 1; r < k; r++) if (Math.abs(a[r]![c]!) > Math.abs(a[piv]![c]!)) piv = r;
    const tmp = a[c]!;
    a[c] = a[piv]!;
    a[piv] = tmp;
    const d = a[c]![c]!;
    if (Math.abs(d) < 1e-12) continue;
    for (let r = 0; r < k; r++) {
      if (r === c) continue;
      const f = a[r]![c]! / d;
      for (let j = c; j <= k; j++) a[r]![j]! -= f * a[c]![j]!;
    }
  }
  return a.map((row, i) => (Math.abs(row[i]!) < 1e-12 ? 0 : row[k]! / row[i]!));
}

/** A fitted value curve: its coefficients and the category offsets it used. */
interface ValueModel {
  w: number[];
  catOff: Map<string, number> | null;
  keys: string[];
}

/** The design row for one protocol under a key set. */
function valueRow(p: SnapshotProtocol, keys: string[], catOff: Map<string, number> | null, asOf: string): number[] {
  const row = [1, Math.log10(p.tvl_usd)];
  for (const t of VALUE_TERMS.filter((t) => keys.includes(t.key))) row.push(t.extra(p, catOff, asOf));
  return row;
}

/** Shrunk category offsets from a fit's residuals: n/(n+4) of the category's mean residual. */
function categoryOffsets(rows: SnapshotProtocol[], residuals: number[]): Map<string, number> {
  const by = new Map<string, number[]>();
  rows.forEach((p, i) => {
    const key = p.category ?? 'Other';
    const list = by.get(key);
    if (list === undefined) by.set(key, [residuals[i]!]);
    else list.push(residuals[i]!);
  });
  const out = new Map<string, number>();
  for (const [key, list] of by) {
    const mean = list.reduce((s, v) => s + v, 0) / list.length;
    out.set(key, (list.length / (list.length + 4)) * mean);
  }
  return out;
}

/** Fit the value curve on `train` for `keys`. */
function fitValue(train: SnapshotProtocol[], keys: string[], asOf: string): ValueModel {
  const y = train.map((p) => Math.log10(p.mcap_usd!));
  let catOff: Map<string, number> | null = null;
  if (keys.includes('cat')) {
    const base = ols(train.map((p) => valueRow(p, [], null, asOf)), y);
    const resid = y.map((v, i) => v - valueRow(train[i]!, [], null, asOf).reduce((s, x, j) => s + x * base[j]!, 0));
    catOff = categoryOffsets(train, resid);
  }
  const w = ols(train.map((p) => valueRow(p, keys, catOff, asOf)), y);
  return { w, catOff, keys };
}

/** Predict log10 market cap for `rows` under a fitted value curve. */
function predictValue(model: ValueModel, rows: SnapshotProtocol[], asOf: string): number[] {
  return rows.map((p) => valueRow(p, model.keys, model.catOff, asOf).reduce((s, x, j) => s + x * model.w[j]!, 0));
}

/** The multiplicative miss of a prediction against the truth. */
function miss(pred: number, actual: number): number {
  return Math.max(pred, actual) / Math.min(pred, actual);
}

/** The walk-forward split: the median listing date of the dated rows. */
function wfSplit(rows: SnapshotProtocol[]): { train: SnapshotProtocol[]; test: SnapshotProtocol[]; cut: string } {
  const dated = rows.filter((p) => p.listed_at !== null).sort((a, b) => (a.listed_at! < b.listed_at! ? -1 : 1));
  const cut = dated[Math.floor(dated.length / 2)]!.listed_at!;
  return {
    train: dated.filter((p) => p.listed_at! < cut),
    test: dated.filter((p) => p.listed_at! >= cut),
    cut,
  };
}

/** Leave-one-out log-residuals and median miss for a key set. */
function looValue(comps: SnapshotProtocol[], keys: string[], asOf: string): { resid: number[]; miss: number } {
  const resid: number[] = [];
  const misses: number[] = [];
  for (let i = 0; i < comps.length; i++) {
    const train = comps.filter((_, j) => j !== i);
    const model = fitValue(train, keys, asOf);
    const pred = predictValue(model, [comps[i]!], asOf)[0]!;
    resid.push(Math.log10(comps[i]!.mcap_usd!) - pred);
    misses.push(miss(Math.pow(10, pred), comps[i]!.mcap_usd!));
  }
  return { resid, miss: median(misses) };
}

/** A Huber fit (delta 1.345) of the size curve: OLS, then reweighted least squares downweighting large residuals. */
function huberValue(train: SnapshotProtocol[]): number[] {
  const x = train.map((p) => [1, Math.log10(p.tvl_usd)]);
  const y = train.map((p) => Math.log10(p.mcap_usd!));
  let w = ols(x, y);
  for (let iter = 0; iter < 50; iter++) {
    const resid = y.map((v, i) => v - (w[0]! + w[1]! * x[i]![1]!));
    const med = median(resid);
    const scale = 1.4826 * median(resid.map((r) => Math.abs(r - med))) || 1;
    const wt = resid.map((r) => {
      const u = Math.abs(r / (1.345 * scale));
      return u <= 1 ? 1 : 1 / u;
    });
    const xw = x.map((row, i) => row.map((v) => v * Math.sqrt(wt[i]!)));
    const yw = y.map((v, i) => v * Math.sqrt(wt[i]!));
    const next = ols(xw, yw);
    const moved = Math.max(Math.abs(next[0]! - w[0]!), Math.abs(next[1]! - w[1]!));
    w = next;
    if (moved < 1e-12) break;
  }
  return w;
}

/** The Huber size curve's held-out miss, on the same leave-one-out and walk-forward tests as OLS. */
function huberMiss(comps: SnapshotProtocol[], split: ReturnType<typeof wfSplit>): { loo: number; wf: number } {
  const looMisses: number[] = [];
  for (let i = 0; i < comps.length; i++) {
    const w = huberValue(comps.filter((_, j) => j !== i));
    looMisses.push(miss(Math.pow(10, w[0]! + w[1]! * Math.log10(comps[i]!.tvl_usd)), comps[i]!.mcap_usd!));
  }
  const w = huberValue(split.train);
  const wf = median(split.test.map((p) => miss(Math.pow(10, w[0]! + w[1]! * Math.log10(p.tvl_usd)), p.mcap_usd!)));
  return { loo: median(looMisses), wf };
}

/** Invert a small dense matrix by Gauss-Jordan with partial pivoting. */
function invert(a: number[][]): number[][] {
  const n = a.length;
  const m = a.map((row, i) => [...row, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
  for (let c = 0; c < n; c++) {
    let piv = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(m[r]![c]!) > Math.abs(m[piv]![c]!)) piv = r;
    const tmp = m[c]!;
    m[c] = m[piv]!;
    m[piv] = tmp;
    const d = m[c]![c]!;
    if (Math.abs(d) < 1e-12) continue;
    for (let j = 0; j < 2 * n; j++) m[c]![j]! /= d;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = m[r]![c]!;
      for (let j = 0; j < 2 * n; j++) m[r]![j]! -= f * m[c]![j]!;
    }
  }
  return m.map((row) => row.slice(n));
}

/**
 * An L1 (least absolute deviations) fit of the size curve by iteratively
 * reweighted least squares: the judged number is a median miss, so a median
 * regression is the natural challenger to OLS. Fixed 100 iterations and a
 * fixed epsilon keep it deterministic; it is tested, and the table shows
 * whether it earned its place.
 */
function l1Value(train: SnapshotProtocol[]): number[] {
  const x = train.map((p) => [1, Math.log10(p.tvl_usd)]);
  const y = train.map((p) => Math.log10(p.mcap_usd!));
  let w = ols(x, y);
  for (let iter = 0; iter < 100; iter++) {
    const wt = y.map((v, i) => 1 / Math.max(Math.abs(v - (w[0]! + w[1]! * x[i]![1]!)), 1e-6));
    const xw = x.map((row, i) => row.map((v) => v * Math.sqrt(wt[i]!)));
    const yw = y.map((v, i) => v * Math.sqrt(wt[i]!));
    const next = ols(xw, yw);
    const moved = Math.max(Math.abs(next[0]! - w[0]!), Math.abs(next[1]! - w[1]!));
    w = next;
    if (moved < 1e-12) break;
  }
  return w;
}

/** Held-out miss of a two-coefficient size-curve fitter, on the same tests as OLS. */
function curveMiss(
  comps: SnapshotProtocol[],
  split: ReturnType<typeof wfSplit>,
  fit: (train: SnapshotProtocol[]) => (p: SnapshotProtocol) => number,
): { loo: number; wf: number } {
  const looMisses: number[] = [];
  for (let i = 0; i < comps.length; i++) {
    const predict = fit(comps.filter((_, j) => j !== i));
    looMisses.push(miss(Math.pow(10, predict(comps[i]!)), comps[i]!.mcap_usd!));
  }
  const predict = fit(split.train);
  const wf = median(split.test.map((p) => miss(Math.pow(10, predict(p)), p.mcap_usd!)));
  return { loo: median(looMisses), wf };
}

/** The value fit, its terms table and its interval record, all computed from the snapshot. */
function fitValueCurve(comps: SnapshotProtocol[], asOf: string): {
  fit: ValueFit;
  terms: ValueTermRow[];
  model: ValueModel;
  predict: (p: SnapshotProtocol) => number;
  refit: (sample: SnapshotProtocol[]) => (p: SnapshotProtocol) => number;
} {
  const split = wfSplit(comps);
  const flat = median(comps.map((p) => p.mcap_usd! / p.tvl_usd));
  const flatLoo = median(comps.map((p) => miss(p.tvl_usd * flat, p.mcap_usd!)));
  const flatTr = median(split.train.map((p) => p.mcap_usd! / p.tvl_usd));
  const flatWf = median(split.test.map((p) => miss(p.tvl_usd * flatTr, p.mcap_usd!)));
  const wfOf = (keys: string[]): { miss: number; resid: number[] } => {
    const model = fitValue(split.train, keys, asOf);
    const pred = predictValue(model, split.test, asOf);
    return {
      miss: median(split.test.map((p, i) => miss(Math.pow(10, pred[i]!), p.mcap_usd!))),
      resid: split.test.map((p, i) => Math.log10(p.mcap_usd!) - pred[i]!),
    };
  };

  const terms: ValueTermRow[] = [{ term: 'Flat median multiple', loo_miss: round2(flatLoo), wf_miss: round2(flatWf), kept: 'baseline' }];
  const keptKeys: string[] = [];
  let best = looValue(comps, [], asOf);
  let bestWf = wfOf([]);
  terms.push({ term: 'Size curve, ln TVL', loo_miss: round2(best.miss), wf_miss: round2(bestWf.miss), kept: 'kept' });
  const huber = huberMiss(comps, split);
  terms.push({ term: 'Size curve, Huber fit instead of OLS', loo_miss: round2(huber.loo), wf_miss: round2(huber.wf), kept: 'tested' });
  const l1 = curveMiss(comps, split, (train) => {
    const w = l1Value(train);
    return (p) => w[0]! + w[1]! * Math.log10(p.tvl_usd);
  });
  terms.push({ term: 'Size curve, L1 median regression instead of OLS', loo_miss: round2(l1.loo), wf_miss: round2(l1.wf), kept: 'tested' });
  const capped = curveMiss(comps, split, (train) => {
    const w = ols(train.map((p) => [1, Math.log10(p.tvl_usd)]), train.map((p) => Math.log10(p.mcap_usd!)));
    const cap = quantile(train.map((p) => Math.log10(p.mcap_usd!)).sort((a, b) => a - b), 0.8);
    return (p) => Math.min(w[0]! + w[1]! * Math.log10(p.tvl_usd), cap);
  });
  terms.push({ term: 'Size curve, capped at the comps 80th-percentile cap', loo_miss: round2(capped.loo), wf_miss: round2(capped.wf), kept: 'tested' });
  for (const t of VALUE_TERMS) {
    const trialLoo = looValue(comps, [...keptKeys, t.key], asOf);
    const trialWf = wfOf([...keptKeys, t.key]);
    if (t.key === 'placebo') {
      terms.push({ term: t.label, loo_miss: round2(trialLoo.miss), wf_miss: round2(trialWf.miss), kept: 'rejected' });
    } else {
      // A term is kept only if it lowers the miss on BOTH held-out tests.
      // radar-4 also demanded 2% on each; that bar kept out the chain-count
      // term, which lowers both misses by about 1% — small, but the same
      // sign on two independent tests, so radar-5 keeps it and prints the
      // gain for the reader to judge.
      const kept = trialLoo.miss < best.miss && trialWf.miss < bestWf.miss;
      terms.push({ term: t.label, loo_miss: round2(trialLoo.miss), wf_miss: round2(trialWf.miss), kept: kept ? 'kept' : 'tested' });
      if (kept) {
        keptKeys.push(t.key);
        best = trialLoo;
        bestWf = trialWf;
      }
    }
  }

  const model = fitValue(comps, keptKeys, asOf);
  const predict = (p: SnapshotProtocol): number => Math.pow(10, predictValue(model, [p], asOf)[0]!);
  const residuals = comps.map((p) => Math.log10(p.mcap_usd!) - Math.log10(predict(p)));
  const sortedResid = residuals.slice().sort((a, b) => a - b);
  const loo = looValue(comps, keptKeys, asOf);
  const cov = (resid: number[], qLo: number, qHi: number): number => {
    let hit = 0;
    for (let i = 0; i < resid.length; i++) {
      const others = resid.filter((_, j) => j !== i).sort((a, b) => a - b);
      if (resid[i]! >= quantile(others, qLo) && resid[i]! <= quantile(others, qHi)) hit++;
    }
    return resid.length === 0 ? 0 : round3(hit / resid.length);
  };
  const wf = wfOf(keptKeys);
  const trainModel = fitValue(split.train, keptKeys, asOf);
  const trainResid = split.train.map((p) => Math.log10(p.mcap_usd!) - predictValue(trainModel, [p], asOf)[0]!);
  const trainSorted = trainResid.slice().sort((a, b) => a - b);
  const wfCov = (qLo: number, qHi: number): number => {
    const hit = wf.resid.filter((r) => r >= quantile(trainSorted, qLo) && r <= quantile(trainSorted, qHi)).length;
    return wf.resid.length === 0 ? 0 : round3(hit / wf.resid.length);
  };
  // OLS standard errors of the kept coefficients: s^2 (X'X)^-1 diagonal.
  const designAll = comps.map((p) => valueRow(p, keptKeys, model.catOff, asOf));
  const kCoef = designAll[0]!.length;
  const xtx: number[][] = Array.from({ length: kCoef }, () => new Array<number>(kCoef).fill(0));
  for (const row of designAll) for (let i = 0; i < kCoef; i++) for (let j = 0; j < kCoef; j++) xtx[i]![j]! += row[i]! * row[j]!;
  const xtxInv = invert(xtx);
  const s2 = residuals.reduce((sum, r) => sum + r * r, 0) / Math.max(comps.length - kCoef, 1);
  const coefSe = model.w.map((_, i) => round3(Math.sqrt(Math.max(s2 * xtxInv[i]![i]!, 0))));
  const fit: ValueFit = {
    intercept: round3(model.w[0]!),
    slope: round3(model.w[1]!),
    n_comps: comps.length,
    flat_loo: round2(flatLoo),
    flat_wf: round2(flatWf),
    loo_miss: round2(loo.miss),
    wf_miss: round2(wf.miss),
    wf_cut: split.cut,
    wf_train: split.train.length,
    wf_test: split.test.length,
    resid_p25: round3(quantile(sortedResid, 0.25)),
    resid_p75: round3(quantile(sortedResid, 0.75)),
    resid_p10: round3(quantile(sortedResid, 0.1)),
    resid_p90: round3(quantile(sortedResid, 0.9)),
    loo_cov2575: cov(loo.resid, 0.25, 0.75),
    loo_cov1090: cov(loo.resid, 0.1, 0.9),
    wf_cov2575: wfCov(0.25, 0.75),
    wf_cov1090: wfCov(0.1, 0.9),
    within3_loo: round3(loo.resid.filter((r) => Math.abs(r) <= Math.log10(3)).length / loo.resid.length),
    within3_wf: round3(wf.resid.filter((r) => Math.abs(r) <= Math.log10(3)).length / wf.resid.length),
    coef: model.w.map((v) => round3(v)),
    coef_se: coefSe,
    term_keys: keptKeys.slice(),
  };
  const refit = (sample: SnapshotProtocol[]): ((p: SnapshotProtocol) => number) => {
    const m = fitValue(sample, keptKeys, asOf);
    return (p: SnapshotProtocol) => Math.pow(10, predictValue(m, [p], asOf)[0]!);
  };
  return { fit, terms, model, predict, refit };
}

// ---------------------------------------------------------------- token odds

/**
 * The odds context of a training set: shrunk token shares by family, by fine
 * category and by chain, plus category peer counts. Every aggregate is built
 * from the training rows only, so held-out rows never see their own outcome.
 * The family mapping itself comes from the whole snapshot's peer counts
 * (counts, never outcomes): a category joins its family only when at least
 * FAMILY_MIN_PEERS dated peers carry it.
 */
interface OddsContext {
  glob: number;
  mapping: Map<string, string>;
  famShare: Map<string, number>;
  catShare: Map<string, number>;
  catN: Map<string, number>;
  chainShare: Map<string, number>;
}

/** A protocol's category family under a mapping; unmapped categories pool into Other. */
function familyOf(p: SnapshotProtocol, mapping: Map<string, string>): string {
  return mapping.get(p.category ?? '') ?? 'Other';
}

/** The family mapping for a peer set: fixed assignments, kept only where enough dated peers carry the category. */
function familyMapping(peers: SnapshotProtocol[]): Map<string, string> {
  const counts = new Map<string, number>();
  for (const p of peers) counts.set(p.category ?? '', (counts.get(p.category ?? '') ?? 0) + 1);
  const mapping = new Map<string, string>();
  for (const [category, family] of Object.entries(FAMILY_OF)) {
    if ((counts.get(category) ?? 0) >= FAMILY_MIN_PEERS) mapping.set(category, family);
  }
  return mapping;
}

/** Shrunk token shares by a key: (with token + K x global) / (n + K). */
function shrunkShares(rows: SnapshotProtocol[], y: number[], keyOf: (p: SnapshotProtocol) => string, glob: number): Map<string, number> {
  const by = new Map<string, number[]>();
  rows.forEach((p, i) => {
    const key = keyOf(p);
    const list = by.get(key);
    if (list === undefined) by.set(key, [y[i]!]);
    else list.push(y[i]!);
  });
  const out = new Map<string, number>();
  for (const [key, list] of by) out.set(key, (list.reduce((s, v) => s + v, 0) + CAT_SHARE_K * glob) / (list.length + CAT_SHARE_K));
  return out;
}

/** The odds context of a training set under a fixed family mapping. */
function oddsContext(rows: SnapshotProtocol[], y: number[], mapping: Map<string, string>): OddsContext {
  const glob = y.reduce((s, v) => s + v, 0) / y.length;
  const catN = new Map<string, number>();
  for (const p of rows) catN.set(p.category ?? 'Other', (catN.get(p.category ?? 'Other') ?? 0) + 1);
  const chainRows: SnapshotProtocol[] = [];
  const chainY: number[] = [];
  rows.forEach((p, i) => {
    for (const chain of p.chains) {
      chainRows.push({ ...p, category: chain });
      chainY.push(y[i]!);
    }
  });
  return {
    glob,
    mapping,
    famShare: shrunkShares(rows, y, (p) => familyOf(p, mapping), glob),
    catShare: shrunkShares(rows, y, (p) => p.category ?? 'Other', glob),
    catN,
    chainShare: shrunkShares(chainRows, chainY, (p) => p.category ?? 'Other', glob),
  };
}

/** An odds feature: its label and its value for a protocol. */
interface OddsFeature {
  key: string;
  label: string;
  value: (p: SnapshotProtocol, ctx: OddsContext, asOf: string) => number;
}

/** The odds fit's features, in the order they are added. */
const ODDS_FEATURES: OddsFeature[] = [
  { key: 'age_y', label: '+ Years tracked', value: (p, _c, asOf) => (ageDays(asOf, p.listed_at) ?? 365) / 365 },
  { key: 'famshare', label: '+ Category-family token share, shrunk', value: (p, ctx) => ctx.famShare.get(familyOf(p, ctx.mapping)) ?? ctx.glob },
  { key: 'size', label: '+ Size, ln TVL', value: (p) => Math.log(p.tvl_usd) },
  { key: 'growth', label: '+ 7-day TVL change', value: (p) => clamp(finite(p.change_7d, 0), -60, 120) },
  { key: 'cat_n', label: '+ Category size, ln peers', value: (p, ctx) => Math.log(ctx.catN.get(p.category ?? 'Other') ?? 1) },
  { key: 'on_eth', label: '+ On Ethereum', value: (p) => (p.chains.includes('Ethereum') ? 1 : 0) },
  { key: 'age', label: '+ Years tracked, ln (alternative form)', value: (p, _c, asOf) => Math.log(Math.max(ageDays(asOf, p.listed_at) ?? 365, 30) / 365) },
  { key: 'catshare', label: '+ Fine category token share, shrunk', value: (p, ctx) => ctx.catShare.get(p.category ?? 'Other') ?? 0 },
  { key: 'chains', label: '+ Chain count, ln', value: (p) => Math.log(Math.max(p.chains.length, 1)) },
  {
    key: 'chainshare_min',
    label: '+ Weakest-chain token share, shrunk',
    value: (p, ctx) => (p.chains.length === 0 ? ctx.glob : Math.min(...p.chains.map((c) => ctx.chainShare.get(c) ?? ctx.glob))),
  },
  { key: 'listed_year', label: '+ Listing year', value: (p) => (p.listed_at === null ? 2025 : Number(p.listed_at.slice(0, 4))) },
  { key: 'yield_fam', label: '+ Yield-family category', value: (p, ctx) => (familyOf(p, ctx.mapping) === 'Yield' ? 1 : 0) },
  { key: 'placebo', label: '+ Placebo: noise from the slug', value: (p) => (fnv1a(p.slug).charCodeAt(0) % 100) / 100 },
];

/** The sigmoid, clipped so it never overflows. */
function sigmoid(z: number): number {
  if (z > 30) return 1;
  if (z < -30) return 0;
  return 1 / (1 + Math.exp(-z));
}

/** Solve a small dense linear system by Gaussian elimination with partial pivoting. */
function solve(a: number[][], b: number[]): number[] {
  const n = b.length;
  const m = a.map((row, i) => [...row, b[i]!]);
  for (let c = 0; c < n; c++) {
    let piv = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(m[r]![c]!) > Math.abs(m[piv]![c]!)) piv = r;
    const tmp = m[c]!;
    m[c] = m[piv]!;
    m[piv] = tmp;
    const d = m[c]![c]!;
    if (Math.abs(d) < 1e-12) continue;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = m[r]![c]! / d;
      for (let j = c; j <= n; j++) m[r]![j]! -= f * m[c]![j]!;
    }
  }
  return m.map((row, i) => (Math.abs(row[i]!) < 1e-12 ? 0 : row[n]! / row[i]!));
}

/** Logistic regression by iteratively reweighted least squares (25 steps, L2 = 1, intercept unpenalised). */
function fitLogistic(x: number[][], y: number[]): { w: number[]; mu: number[]; sd: number[] } {
  const n = x.length;
  const k = x[0]!.length;
  const mu = new Array<number>(k).fill(0);
  const sd = new Array<number>(k).fill(1);
  for (let j = 0; j < k; j++) {
    mu[j] = x.reduce((s, row) => s + row[j]!, 0) / n;
    const variance = x.reduce((s, row) => s + (row[j]! - mu[j]!) ** 2, 0) / n;
    sd[j] = Math.sqrt(variance) || 1;
  }
  const xs = x.map((row) => row.map((v, j) => (v - mu[j]!) / sd[j]!));
  let w = new Array<number>(k + 1).fill(0);
  for (let step = 0; step < 25; step++) {
    const pr = xs.map((row) => sigmoid(row.reduce((s, v, j) => s + v * w[j + 1]!, w[0]!)));
    const wt = pr.map((p) => Math.max(p * (1 - p), 1e-9));
    const z = xs.map((row, i) => row.reduce((s, v, j) => s + v * w[j + 1]!, w[0]!) + (y[i]! - pr[i]!) / wt[i]!);
    const a: number[][] = Array.from({ length: k + 1 }, () => new Array<number>(k + 1).fill(0));
    const bvec: number[] = new Array<number>(k + 1).fill(0);
    for (let i = 0; i < n; i++) {
      const row = [1, ...xs[i]!];
      for (let ii = 0; ii <= k; ii++) {
        for (let jj = 0; jj <= k; jj++) a[ii]![jj]! += wt[i]! * row[ii]! * row[jj]!;
        bvec[ii]! += wt[i]! * row[ii]! * z[i]!;
      }
    }
    for (let j = 1; j <= k; j++) a[j]![j]! += 1 / n;
    w = solve(a, bvec);
  }
  return { w, mu: [0, ...mu], sd: [1, ...sd] };
}

/** A fitted logistic model's probability for one feature row. */
function predictLogistic(x: number[], fit: { w: number[]; mu: number[]; sd: number[] }): number {
  const row = [1, ...x];
  let z = 0;
  for (let j = 0; j < row.length; j++) z += ((row[j]! - fit.mu[j]!) / fit.sd[j]!) * fit.w[j]!;
  return sigmoid(z);
}

/** The Brier score of predicted probabilities against outcomes. */
function brier(pred: number[], y: number[]): number {
  return pred.reduce((s, p, i) => s + (p - y[i]!) ** 2, 0) / pred.length;
}

/** The area under the ROC curve, average ranks for ties, 0.5 for a constant predictor. */
function auc(pred: number[], y: number[]): number {
  const order = pred.map((_, i) => i).sort((a, b) => pred[a]! - pred[b]!);
  const ranks = new Array<number>(pred.length).fill(0);
  let i = 0;
  while (i < order.length) {
    let j = i;
    while (j + 1 < order.length && pred[order[j + 1]!] === pred[order[i]!]) j++;
    for (let t = i; t <= j; t++) ranks[order[t]!] = (i + j) / 2 + 1;
    i = j + 1;
  }
  const pos = y.filter((v) => v === 1).length;
  const neg = y.length - pos;
  if (pos === 0 || neg === 0) return 0.5;
  const sumPos = ranks.reduce((s, r, idx) => s + (y[idx] === 1 ? r : 0), 0);
  return (sumPos - (pos * (pos + 1)) / 2) / (pos * neg);
}

/** The odds fit, its terms table, a predictor, per-row evidence and a bootstrap refitter. */
function fitOdds(peers: SnapshotProtocol[], asOf: string): {
  fit: OddsFit;
  terms: OddsTermRow[];
  predict: (p: SnapshotProtocol) => number;
  explain: (p: SnapshotProtocol) => RowEvidence;
  refit: (sample: SnapshotProtocol[]) => (p: SnapshotProtocol) => number;
} {
  const y = peers.map((p) => (hasToken(p) ? 1 : 0));
  const mapping = familyMapping(peers);
  const baseRate = y.reduce((s, v) => s + v, 0) / y.length;
  const baseBrier = y.reduce((s, v) => s + (v - baseRate) ** 2, 0) / y.length;
  const dates = peers.map((p) => p.listed_at!).sort();
  const cut = dates[Math.floor(dates.length / 2)]!;
  const trainIdx = peers.map((p, i) => (p.listed_at! < cut ? i : -1)).filter((i) => i >= 0);
  const testIdx = peers.map((p, i) => (p.listed_at! >= cut ? i : -1)).filter((i) => i >= 0);
  const sortedBySlug = peers.map((_, i) => i).sort((a, b) => (peers[a]!.slug < peers[b]!.slug ? -1 : 1));

  const evalKeys = (keys: string[]): { brierCv: number; aucCv: number; brierWf: number; aucWf: number; cvPred: number[] } => {
    const feats = ODDS_FEATURES.filter((f) => keys.includes(f.key));
    const cvPred = new Array<number>(peers.length).fill(baseRate);
    for (let fold = 0; fold < 10; fold++) {
      const te = sortedBySlug.filter((_, i) => i % 10 === fold);
      const tr = sortedBySlug.filter((_, i) => i % 10 !== fold);
      const ctx = oddsContext(tr.map((i) => peers[i]!), tr.map((i) => y[i]!), mapping);
      const xTr = tr.map((i) => feats.map((f) => f.value(peers[i]!, ctx, asOf)));
      const fit = fitLogistic(xTr, tr.map((i) => y[i]!));
      for (const i of te) cvPred[i] = predictLogistic(feats.map((f) => f.value(peers[i]!, ctx, asOf)), fit);
    }
    const ctxTr = oddsContext(trainIdx.map((i) => peers[i]!), trainIdx.map((i) => y[i]!), mapping);
    const xTr = trainIdx.map((i) => feats.map((f) => f.value(peers[i]!, ctxTr, asOf)));
    const fit = fitLogistic(xTr, trainIdx.map((i) => y[i]!));
    const wfPred = testIdx.map((i) => predictLogistic(feats.map((f) => f.value(peers[i]!, ctxTr, asOf)), fit));
    return {
      brierCv: brier(cvPred, y),
      aucCv: keys.length === 0 ? 0.5 : auc(cvPred, y),
      brierWf: brier(wfPred, testIdx.map((i) => y[i]!)),
      aucWf: keys.length === 0 ? 0.5 : auc(wfPred, testIdx.map((i) => y[i]!)),
      cvPred,
    };
  };

  // The walk-forward baseline is the training-set base rate scored on the
  // test set: at the split, the training rate is all the forecaster knows.
  // Scoring the full-set base rate on the test set would flatter the
  // baseline (0.233) and reject every real feature.
  const trainRate = trainIdx.reduce((s, i) => s + y[i]!, 0) / trainIdx.length;
  const wfBaseBrier = testIdx.reduce((s, i) => s + (trainRate - y[i]!) ** 2, 0) / testIdx.length;
  const terms: OddsTermRow[] = [{ term: 'Base rate of peers', brier_cv: round3(baseBrier), auc_cv: 0.5, brier_wf: round3(wfBaseBrier), auc_wf: 0.5, kept: 'baseline' }];
  const keptKeys: string[] = [];
  let best = { brierCv: baseBrier, aucCv: 0.5, brierWf: wfBaseBrier, aucWf: 0.5 };
  for (const f of ODDS_FEATURES) {
    const trial = evalKeys([...keptKeys, f.key]);
    if (f.key === 'placebo') {
      terms.push({ term: f.label, brier_cv: round3(trial.brierCv), auc_cv: round3(trial.aucCv), brier_wf: round3(trial.brierWf), auc_wf: round3(trial.aucWf), kept: 'rejected' });
    } else {
      const kept = trial.brierCv < best.brierCv && trial.aucCv > best.aucCv && trial.brierWf <= best.brierWf + 0.001 && trial.aucWf > best.aucWf;
      terms.push({ term: f.label, brier_cv: round3(trial.brierCv), auc_cv: round3(trial.aucCv), brier_wf: round3(trial.brierWf), auc_wf: round3(trial.aucWf), kept: kept ? 'kept' : 'tested' });
      if (kept) {
        keptKeys.push(f.key);
        best = trial;
      }
    }
  }

  const feats = ODDS_FEATURES.filter((f) => keptKeys.includes(f.key));
  const ctxAll = oddsContext(peers, y, mapping);
  const xAll = peers.map((p) => feats.map((f) => f.value(p, ctxAll, asOf)));
  const final = fitLogistic(xAll, y);
  const predict = (p: SnapshotProtocol): number => {
    const row = feats.map((f) => f.value(p, ctxAll, asOf));
    return predictLogistic(row, final);
  };
  const familyCounts = new Map<string, number>();
  for (const p of peers) familyCounts.set(familyOf(p, mapping), (familyCounts.get(familyOf(p, mapping)) ?? 0) + 1);
  const explain = (p: SnapshotProtocol): RowEvidence => {
    const row = feats.map((f) => f.value(p, ctxAll, asOf));
    const contrib = row.map((v, j) => final.w[j + 1]! * ((v - final.mu[j + 1]!) / final.sd[j + 1]!));
    const family = familyOf(p, mapping);
    return {
      family,
      family_peers: familyCounts.get(family) ?? 0,
      family_share: round3(ctxAll.famShare.get(family) ?? ctxAll.glob),
      category_peers: ctxAll.catN.get(p.category ?? 'Other') ?? 0,
      odds_contrib: contrib.map((v) => round3(v)),
      odds_logit: round3(final.w[0]! + contrib.reduce((s, v) => s + v, 0)),
    };
  };
  const refit = (sample: SnapshotProtocol[]): ((p: SnapshotProtocol) => number) => {
    const sampleY = sample.map((p) => (hasToken(p) ? 1 : 0));
    const ctx = oddsContext(sample, sampleY, mapping);
    const fit = fitLogistic(sample.map((p) => feats.map((f) => f.value(p, ctx, asOf))), sampleY);
    return (p: SnapshotProtocol) => predictLogistic(feats.map((f) => f.value(p, ctx, asOf)), fit);
  };
  // Fisher-information standard errors of the final weights, on the
  // standardised features the fit actually used.
  const kOdds = feats.length;
  const fisher: number[][] = Array.from({ length: kOdds + 1 }, () => new Array<number>(kOdds + 1).fill(0));
  xAll.forEach((row) => {
    const xs = [1, ...row.map((v, j) => (v - final.mu[j + 1]!) / final.sd[j + 1]!)];
    const pr = sigmoid(xs.reduce((sum, v, j) => sum + v * final.w[j]!, 0));
    const wt = Math.max(pr * (1 - pr), 1e-9);
    for (let i = 0; i <= kOdds; i++) for (let j = 0; j <= kOdds; j++) fisher[i]![j]! += wt * xs[i]! * xs[j]!;
  });
  for (let j = 1; j <= kOdds; j++) fisher[j]![j]! += 1 / peers.length;
  const fisherInv = invert(fisher);
  const weightSe = final.w.map((_, i) => round3(Math.sqrt(Math.max(fisherInv[i]![i]!, 0))));
  const finalEval = evalKeys(keptKeys);
  const cleanIdx = peers.map((p, i) => (cleanCategoryAndName(p) ? i : -1)).filter((i) => i >= 0);
  const cleanY = cleanIdx.map((i) => y[i]!);
  const cleanPred = cleanIdx.map((i) => finalEval.cvPred[i]!);
  const familyGroups = new Map<string, number[]>();
  peers.forEach((p, i) => {
    const family = familyOf(p, mapping);
    const list = familyGroups.get(family);
    if (list === undefined) familyGroups.set(family, [y[i]!]);
    else list.push(y[i]!);
  });
  const families: FamilyRow[] = [...familyGroups.entries()]
    .map(([family, list]) => {
      const withToken = list.reduce((s, v) => s + v, 0);
      return {
        family,
        peers: list.length,
        with_token: withToken,
        share: round3(withToken / list.length),
        shrunk: round3((withToken + CAT_SHARE_K * baseRate) / (list.length + CAT_SHARE_K)),
      };
    })
    .sort((a, b) => b.peers - a.peers || (a.family < b.family ? -1 : 1));
  const fit: OddsFit = {
    features: feats.map((f) => f.key),
    weights: final.w.map((v) => round3(v)),
    weight_se: weightSe,
    mu: final.mu.map((v) => round3(v)),
    sd: final.sd.map((v) => round3(v)),
    n_peers: peers.length,
    base_rate: round3(baseRate),
    base_brier: round3(baseBrier),
    brier_cv: round3(finalEval.brierCv),
    auc_cv: round3(finalEval.aucCv),
    brier_wf: round3(finalEval.brierWf),
    auc_wf: round3(finalEval.aucWf),
    wf_cut: cut,
    wf_train: trainIdx.length,
    wf_test: testIdx.length,
    train_rate: round3(trainIdx.reduce((s, i) => s + y[i]!, 0) / trainIdx.length),
    test_rate: round3(testIdx.reduce((s, i) => s + y[i]!, 0) / testIdx.length),
    clean_n: cleanIdx.length,
    clean_base_rate: round3(cleanY.reduce((s, v) => s + v, 0) / cleanY.length),
    clean_brier_cv: round3(brier(cleanPred, cleanY)),
    clean_auc_cv: round3(auc(cleanPred, cleanY)),
    family_min_peers: FAMILY_MIN_PEERS,
    families,
  };
  return { fit, terms, predict, explain, refit };
}

// ---------------------------------------------------------------- farm economics

/** Gas per transaction on a chain, dollars; unlisted chains cost $1.00. */
const GAS = new Map(FARM.gas_usd.map((g) => [g.chain, g.per_tx]));

/** The cheapest gas per transaction among a protocol's chains. */
function cheapestGas(p: SnapshotProtocol): number {
  let best = 1;
  for (const c of p.chains) {
    const g = GAS.get(c);
    if (g !== undefined && g < best) best = g;
  }
  return best;
}

/** The farm verdict's arithmetic for one row: drop, fees, T-bill carry, net, net per hour. */
function farmEconomics(p: SnapshotProtocol, implied: number): {
  drop: number;
  fees: number;
  carry: number;
  net: number;
  perHour: number;
  verdict: 'FARM' | 'MARGINAL' | 'SKIP';
} {
  const txs = 1 + FARM.weeks + 1;
  const fees = round2(txs * cheapestGas(p));
  const drop = Math.round((FARM.deposit_usd / p.tvl_usd) * FARM.drop_share * implied * 100) / 100;
  // The deposit sits in the position for `weeks`: the T-bill carry is what
  // the same capital earns risk-free over that time, and the drop has to
  // clear it. Without the carry, half the board clears $25 an hour and the
  // verdicts say farming is a money printer; it is not.
  const carry = round2((FARM.deposit_usd * FARM.tbill_annual * FARM.weeks) / 52);
  const net = round2(drop - fees - carry);
  const hours = (FARM.setup_minutes + FARM.weekly_minutes * FARM.weeks) / 60;
  const perHour = round2(net / hours);
  const verdict = perHour >= FARM.hurdle_per_hour ? 'FARM' : net >= 0 ? 'MARGINAL' : 'SKIP';
  return { drop, fees, carry, net, perHour, verdict };
}

/** A step as one string: its action, then its cost and time, within the gate's 20..600 characters. */
export function stepText(step: FarmStep): string {
  let s = `${step.text} Cost: ${step.cost}. Time: ${step.time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Hold the position and check the protocol's own page.`;
  return s;
}

/** The first chain a protocol names, or a neutral phrase. */
function chainOf(p: SnapshotProtocol): string {
  return p.chains.length > 0 ? p.chains[0]! : 'its main chain';
}

/** The cheapest chain a protocol names, for the gas the plan pays. */
function cheapestChain(p: SnapshotProtocol): string {
  let best = p.chains.length > 0 ? p.chains[0]! : 'its main chain';
  let bestGas = 1;
  for (const c of p.chains) {
    const g = GAS.get(c);
    if (g !== undefined && g < bestGas) {
      bestGas = g;
      best = c;
    }
  }
  return best;
}

/** The category's one action, in the words a farmer can follow. */
function actionFor(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Supply $${capital} of USDC to ${name} on ${chain} and borrow a small amount against it, then repay the borrow.`;
  if (c.includes('dex') || c.includes('leveraged farm')) return `Provide $${capital} of liquidity to ${name}'s main pool on ${chain} and keep the position open.`;
  if (c.includes('yield') || c.includes('liquidity manager')) return `Deposit $${capital} of USDC into ${name}'s highest-TVL vault on ${chain} and keep the shares.`;
  if (c.includes('bridge')) return `Bridge $${capital} of USDC to ${chain} through ${name} and use the bridged funds in its app.`;
  if (c.includes('staking') || c.includes('restak')) return `Stake $${capital} of the chain's staking asset through ${name} and keep the receipt token.`;
  if (c.includes('perpetual') || c.includes('derivative') || c.includes('basis')) return `Deposit $${capital} of USDC as margin on ${name} and open one small hedged trade.`;
  if (c.includes('prediction')) return `Fund $${capital} and place one market position on ${name}, then settle or sell it.`;
  if (c.includes('curator') || c.includes('allocator')) return `Deposit $${capital} into a ${name} vault on ${chain} and keep the vault shares.`;
  if (c.includes('stable')) return `Mint or deposit $${capital} of the stable asset through ${name} on ${chain}.`;
  if (c.includes('rwa')) return `Mint $${capital} of the protocol's yield-bearing asset on ${chain} and hold it.`;
  if (c.includes('insurance')) return `Buy $${capital} of cover from ${name} on ${chain} and keep the policy active.`;
  if (c.includes('payment')) return `Route $${capital} of payments through ${name} on ${chain} and keep the receipts.`;
  if (c.includes('governance')) return `Deposit $${capital} into ${name}'s governance pool on ${chain} and vote on one proposal.`;
  if (c.includes('farm')) return `Deposit $${capital} of USDC into ${name}'s main farm on ${chain} and keep the position open.`;
  return `Deposit $${capital} of USDC into ${name} on ${chain} and keep the position open.`;
}

/** The category's weekly qualifying action, so the plan is not the same sentence for every row. */
function weeklyFor(p: SnapshotProtocol): string {
  const c = (p.category ?? '').toLowerCase();
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return 'Make one qualifying action each week, such as a supply, a borrow or a repayment.';
  if (c.includes('dex') || c.includes('leveraged farm')) return 'Make one qualifying action each week, such as a swap, adding liquidity or collecting fees.';
  if (c.includes('yield') || c.includes('liquidity manager') || c.includes('curator') || c.includes('allocator')) return 'Make one qualifying action each week, such as a deposit, a rebalance or a withdrawal and re-deposit.';
  if (c.includes('perpetual') || c.includes('derivative') || c.includes('basis')) return 'Make one qualifying action each week, such as a trade, adding margin or closing a position.';
  if (c.includes('prediction')) return 'Make one qualifying action each week, such as a new market position or settling one.';
  if (c.includes('staking') || c.includes('restak')) return 'Make one qualifying action each week, such as a stake, a restake or a claim of rewards.';
  if (c.includes('governance')) return 'Make one qualifying action each week, such as a vote or a delegation.';
  if (c.includes('rwa') || c.includes('stable')) return 'Make one qualifying action each week, such as a mint, a redemption or a transfer.';
  return 'Make one qualifying action each week, such as a deposit, a swap or a vote.';
}

/**
 * A protocol's farm plan: six steps, each an action with a cost and a time.
 * The deposit, the gas and the verdict's arithmetic are the same ones the
 * board's verdict column uses, so the plan and the verdict never disagree.
 */
export function farmSteps(p: SnapshotProtocol, econ: { drop: number; fees: number; carry: number; net: number; perHour: number; verdict: string }): FarmStep[] {
  const chain = chainOf(p);
  const gasChain = cheapestChain(p);
  const gas = cheapestGas(p);
  const capital = FARM.deposit_usd;
  const hold = FARM.weeks * 7;
  return [
    {
      text: `Use a fresh wallet that holds only the funds you plan to farm, and keep its seed phrase offline.`,
      cost: 'under $3 of gas for the first transaction',
      time: '5 minutes',
    },
    {
      text: actionFor(p, capital, chain),
      cost: `$${capital} of capital and about $${round2(gas)} of gas on ${gasChain}`,
      time: `${FARM.setup_minutes} minutes to set up`,
    },
    {
      text: weeklyFor(p),
      cost: `about $${round2(gas)} of gas a week on ${gasChain}`,
      time: `${FARM.weekly_minutes} minutes a week for ${FARM.weeks} weeks`,
    },
    {
      text: `Hold the position for at least ${hold} days so the activity is counted in more than one snapshot.`,
      cost: `the $${capital} stays in the position`,
      time: `${hold} days`,
    },
    {
      text: `Before you withdraw, open the protocol's own points or rewards page and claim only from the link it publishes. At the modelled value a $${capital} position's pro-rata share of a ${(FARM.drop_share * 100).toFixed(1)}% drop is about $${econ.drop.toFixed(2)} before gas and the T-bill carry.`,
      cost: 'no fee to check, and never pay to claim',
      time: '10 minutes',
    },
    {
      text: `Write the wallet, the dates and every transaction in a farm log. This row nets about $${econ.net.toFixed(2)} over ${FARM.weeks} weeks ($${econ.perHour.toFixed(2)} an hour): drop $${econ.drop.toFixed(2)} minus gas $${econ.fees.toFixed(2)} minus the T-bill carry of $${econ.carry.toFixed(2)} on the $${capital} deposit, a ${econ.verdict}. The implied value is a model, not a promise: a token may never launch.`,
      cost: 'nothing but the log',
      time: '5 minutes',
    },
  ];
}

// ---------------------------------------------------------------- board

/** The protocols the board ranks, strongest first, with ranks 1..n. */
export function buildBoard(snapshot: Snapshot): { board: BoardRow[]; radar: RadarData } {
  const comps = snapshot.protocols.filter(isCleanComp);
  const { fit: valueFit, terms: valueTerms, predict: valueIf, refit: refitValue } = fitValueCurve(comps, snapshot.as_of);
  const peers = snapshot.protocols.filter((p) => p.listed_at !== null && (isRankable(p) || hasToken(p)));
  const { fit: oddsFit, terms: oddsTerms, predict: oddsOf, explain: explainOdds, refit: refitOdds } = fitOdds(peers, snapshot.as_of);

  const index = bySlug(snapshot.protocols);
  const chosen = new Map<string, SnapshotProtocol>();
  for (const slug of snapshot.watchlist) {
    const p = index.get(slug);
    if (p !== undefined) chosen.set(slug, p);
  }
  const early = snapshot.protocols
    .filter((p) => !chosen.has(p.slug) && isRankable(p))
    .sort((a, b) => b.tvl_usd - a.tvl_usd || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
  for (const p of early) chosen.set(p.slug, p);

  const scored = [...chosen.values()].map((p) => {
    const valueIfLaunches = Math.max(1, Math.round(valueIf(p)));
    const odds = clamp(oddsOf(p), 0.01, 0.99);
    const implied = Math.max(1, Math.round(valueIfLaunches * odds));
    return { p, valueIfLaunches, odds, implied };
  });
  scored.sort((a, b) => b.implied - a.implied || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));

  // Rank ranges from 200 bootstrap refits of BOTH models (fixed seed): the
  // size curve is refit on resampled comps and the odds model on resampled
  // peers, so a rank range carries value and odds uncertainty alike.
  const rng = mulberry32(20261114);
  const rankSamples = new Map<string, number[]>();
  for (const s of scored) rankSamples.set(s.p.slug, []);
  for (let b = 0; b < BOOTSTRAP_REFITS; b++) {
    const sample: SnapshotProtocol[] = [];
    for (let i = 0; i < comps.length; i++) sample.push(comps[Math.floor(rng() * comps.length)]!);
    const valueBoot = refitValue(sample);
    const peerSample: SnapshotProtocol[] = [];
    for (let i = 0; i < peers.length; i++) peerSample.push(peers[Math.floor(rng() * peers.length)]!);
    const oddsBoot = refitOdds(peerSample);
    const boot = scored
      .map((s) => ({
        slug: s.p.slug,
        implied: Math.max(1, Math.round(valueBoot(s.p) * clamp(oddsBoot(s.p), 0.01, 0.99))),
      }))
      .sort((a, b2) => b2.implied - a.implied || (a.slug < b2.slug ? -1 : a.slug > b2.slug ? 1 : 0));
    boot.forEach((row, i) => rankSamples.get(row.slug)!.push(i + 1));
  }
  const rankRange = (slug: string): { lo: number; hi: number } => {
    const s = rankSamples.get(slug)!.slice().sort((a, b) => a - b);
    return { lo: s[Math.floor(0.05 * (s.length - 1))]!, hi: s[Math.ceil(0.95 * (s.length - 1))]! };
  };

  const board: BoardRow[] = scored.map((s, i) => {
    const age = ageDays(snapshot.as_of, s.p.listed_at);
    const econ = farmEconomics(s.p, s.implied);
    const range = rankRange(s.p.slug);
    const band = (q: number): number => Math.max(1, Math.round(s.valueIfLaunches * Math.pow(10, q) * s.odds));
    return {
      rank: i + 1,
      slug: s.p.slug,
      name: s.p.name,
      category: s.p.category,
      chains: s.p.chains,
      tvl_usd: s.p.tvl_usd,
      change_7d: s.p.change_7d,
      mcap_usd: s.p.mcap_usd,
      listed_at: s.p.listed_at,
      gecko_id: s.p.gecko_id,
      symbol: s.p.symbol,
      token_status: 'pre-token',
      age_days: age,
      value_if_launches_usd: s.valueIfLaunches,
      token_odds: round3(s.odds),
      implied_value_usd: s.implied,
      implied_p25_usd: band(valueFit.resid_p25),
      implied_p75_usd: band(valueFit.resid_p75),
      implied_p10_usd: band(valueFit.resid_p10),
      implied_p90_usd: band(valueFit.resid_p90),
      rank_lo: range.lo,
      rank_hi: range.hi,
      off_list: !snapshot.watchlist.includes(s.p.slug) && s.p.tvl_usd >= snapshot.floor_usd,
      verdict: econ.verdict,
      drop_usd: econ.drop,
      fees_usd: econ.fees,
      carry_usd: econ.carry,
      net_usd: econ.net,
      net_per_hour_usd: econ.perHour,
      farm_capital_usd: FARM.deposit_usd,
      farm_hold_days: FARM.weeks * 7,
      model: {
        value_intercept: valueFit.intercept,
        value_slope: valueFit.slope,
        value_if_launches_usd: s.valueIfLaunches,
        token_odds: round3(s.odds),
        age_days: age,
      },
      farm_steps: farmSteps(s.p, econ).map(stepText),
    };
  });

  const ledger = buildLedger(snapshot);
  // The checksum covers the board's ranks: rank, slug and implied value of
  // every row, in order. The dashboard recomputes it from its own rows, so
  // the strip can prove the page and board.json agree without the page
  // having to rebuild the whole board file byte for byte.
  const checksum = fnv1a(board.map((r) => `${r.rank}:${r.slug}:${r.implied_value_usd}`).join('|'));
  const validation: Validation = {
    value: valueFit,
    value_terms: valueTerms,
    odds: oddsFit,
    odds_terms: oddsTerms,
    ledger,
    farm: FARM,
    board_total_usd: board.reduce((s, r) => s + r.implied_value_usd, 0),
    board_tvl_usd: board.reduce((s, r) => s + r.tvl_usd, 0),
    farm_count: board.filter((r) => r.verdict === 'FARM').length,
    marginal_count: board.filter((r) => r.verdict === 'MARGINAL').length,
    skip_count: board.filter((r) => r.verdict === 'SKIP').length,
    checksum,
    bootstrap_refits: BOOTSTRAP_REFITS,
  };
  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model_version: MODEL_VERSION,
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    early_size: board.filter((r) => !snapshot.watchlist.includes(r.slug) && r.tvl_usd < snapshot.floor_usd).length,
    off_list_size: board.filter((r) => r.off_list).length,
    live_size: comps.length,
    validation,
    rows: board.map((r) => radarRow(r, snapshot.watchlist.includes(r.slug), explainOdds(index.get(r.slug)!))),
    comps: comps
      .map((p) => {
        const fitted = valueIf(p);
        return {
          slug: p.slug,
          name: p.name,
          category: p.category,
          chains: p.chains,
          tvl_usd: p.tvl_usd,
          mcap_usd: p.mcap_usd!,
          change_7d: p.change_7d,
          multiple: round3(p.mcap_usd! / p.tvl_usd),
          fitted_mcap_usd: Math.round(fitted),
          residual_log10: round3(Math.log10(p.mcap_usd!) - Math.log10(fitted)),
        };
      })
      .sort((a, b) => b.mcap_usd - a.mcap_usd),
  };
  return { board, radar };
}

/** A board row's compact form for data.js, with its odds evidence. */
export function radarRow(row: BoardRow, onWatchlist: boolean, evidence: RowEvidence): RadarRow {
  return {
    rank: row.rank,
    slug: row.slug,
    name: row.name,
    category: row.category,
    chains: row.chains,
    tvl_usd: row.tvl_usd,
    change_7d: row.change_7d,
    mcap_usd: row.mcap_usd,
    listed_at: row.listed_at,
    age_days: row.age_days,
    value_if_launches_usd: row.value_if_launches_usd,
    token_odds: row.token_odds,
    implied_value_usd: row.implied_value_usd,
    implied_p25_usd: row.implied_p25_usd,
    implied_p75_usd: row.implied_p75_usd,
    implied_p10_usd: row.implied_p10_usd,
    implied_p90_usd: row.implied_p90_usd,
    rank_lo: row.rank_lo,
    rank_hi: row.rank_hi,
    verdict: row.verdict,
    drop_usd: row.drop_usd,
    fees_usd: row.fees_usd,
    carry_usd: row.carry_usd,
    net_usd: row.net_usd,
    net_per_hour_usd: row.net_per_hour_usd,
    farm_capital_usd: row.farm_capital_usd,
    farm_hold_days: row.farm_hold_days,
    on_watchlist: onWatchlist,
    off_list: row.off_list,
    farm_steps: row.farm_steps,
    family: evidence.family,
    family_peers: evidence.family_peers,
    family_share: evidence.family_share,
    category_peers: evidence.category_peers,
    odds_contrib: evidence.odds_contrib,
    odds_logit: evidence.odds_logit,
  };
}

/** The ledger: all 758 protocols in exactly one group, with the biggest names in each. */
function buildLedger(snapshot: Snapshot): LedgerGroup[] {
  const groups = new Map<string, SnapshotProtocol[]>();
  const put = (key: string, p: SnapshotProtocol): void => {
    const list = groups.get(key);
    if (list === undefined) groups.set(key, [p]);
    else list.push(p);
  };
  const wl = new Set(snapshot.watchlist);
  for (const p of snapshot.protocols) {
    if (isRankable(p)) {
      put(wl.has(p.slug) ? 'ranked-watchlist' : p.tvl_usd >= snapshot.floor_usd ? 'ranked-offlist' : 'ranked-early', p);
    } else if (hasToken(p)) {
      put(isCleanComp(p) ? 'token-priced-comp' : p.mcap_usd === null ? 'token-no-mcap' : 'token-other-regime', p);
    } else if (p.category !== null && EXCLUDED_CATEGORIES.has(p.category)) {
      put(`out-${p.category}`, p);
    } else if (VERSIONED.test(p.name)) {
      put('out-versioned', p);
    } else if (WRAPPED_OR_STAKED.test(p.name)) {
      put('out-wrapped', p);
    } else if (EXCHANGE_PREFIXES.some((prefix) => p.name.startsWith(prefix))) {
      put('out-exchange', p);
    } else {
      put('out-unexplained', p);
    }
  }
  const labels: Record<string, [string, string]> = {
    'ranked-watchlist': ['Ranked · watchlist', 'On the house watchlist: at least $50M of TVL, no token recorded, not a wrapped, staked or bridged product.'],
    'ranked-offlist': ['Ranked · off-list', 'Above the $50M floor but not on the watchlist: the snapshot names no parent protocol, so the same curve and odds price them, badged OFF-LIST.'],
    'ranked-early': ['Ranked · early', 'Pre-token rows below the $50M floor that pass the same no-token / not-wrapped-or-staked test.'],
    'token-priced-comp': ['Token trades · priced comp', 'Already trade and price in this regime: the value curve is fitted on these 92 protocols.'],
    'token-no-mcap': ['Token recorded · no market cap', 'Record a token (a gecko id or symbol) but carry no market cap to price with.'],
    'token-other-regime': ['Token trades · other regime', 'Already trade, but as a bridge, staking, exchange or wrapped token they price in another regime.'],
    'out-CEX': ['Out · exchange', 'A centralised exchange: its token already trades.'],
    'out-Liquid Staking': ['Out · liquid staking', 'A liquid-staking token: a staked product of a token that already trades.'],
    'out-Bridge': ['Out · bridge', 'A bridge: it moves a token that already trades.'],
    'out-Canonical Bridge': ['Out · canonical bridge', 'A canonical bridge: it moves a token that already trades.'],
    'out-versioned': ['Out · versioned pool', 'A name ending in a release marker: a pool of another protocol.'],
    'out-wrapped': ['Out · wrapped or staked', 'A name carrying wrapped, staked or staking: a product of a token that already trades.'],
    'out-Liquid Restaking': ['Out · liquid restaking', 'A liquid-restaking token: a staked product of a token that already trades.'],
    'out-Restaked BTC': ['Out · restaked BTC', 'A restaked-BTC product: a staked product of a token that already trades.'],
    'out-exchange': ['Out · exchange name', 'A name beginning with an exchange: its token already trades.'],
    'out-unexplained': ['Out · unexplained', 'Set aside with no reason recorded: the ledger must explain every protocol, so this group should be empty.'],
  };
  const order = [
    'ranked-watchlist', 'ranked-offlist', 'ranked-early',
    'token-priced-comp', 'token-no-mcap', 'token-other-regime',
    'out-CEX', 'out-Liquid Staking', 'out-Bridge', 'out-Canonical Bridge',
    'out-versioned', 'out-wrapped', 'out-Liquid Restaking', 'out-Restaked BTC', 'out-exchange', 'out-unexplained',
  ];
  return order
    .filter((key) => groups.has(key))
    .map((key) => {
      const list = groups.get(key)!.slice().sort((a, b) => b.tvl_usd - a.tvl_usd);
      const [label, reason] = labels[key] ?? [key, ''];
      return {
        key,
        label,
        count: list.length,
        reason,
        top: list.slice(0, 3).map((p) => ({ name: p.name, tvl_usd: p.tvl_usd })),
      };
    });
}

/** Everything the dashboard renders, from the snapshot. */
export function buildRadar(snapshot: Snapshot): { board: BoardRow[]; radar: RadarData } {
  return buildBoard(snapshot);
}

/** The snapshot out of a file's text, refused unless it is the shape the model scores. */
export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}

/** Why a board is not one the gate will take, or null: coverage, ranks, order, one shared implied value, and farm steps. */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  const slugs = new Set(board.map((r) => r.slug));
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  for (let i = 1; i < board.length; i++) if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd) return `row ${i + 1} outranks row ${i} on implied value`;
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}: a board that ranks nothing by value is not a ranking`;
  }
  for (const r of board) {
    const steps = r.farm_steps;
    if (steps.length < 3 || steps.length > 12) return `${r.slug} has ${steps.length} farm steps`;
    for (const s of steps) if (s.length < 20 || s.length > 600) return `${r.slug} has a farm step of ${s.length} characters`;
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0) return `${r.slug} has implied value ${r.implied_value_usd}`;
  }
  return null;
}

/** A compact data.js: the dashboard's whole dataset as one script, no fetch and no network. */
export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}
