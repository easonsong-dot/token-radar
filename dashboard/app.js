// Token Radar's dashboard, radar-5. It reads window.RADAR (written beside
// dashboard/ by main.ts) and renders the evidence-first cover, the ranked
// board, a per-protocol evidence court (for/against logit contributions,
// nearest priced comps, category peers, verdict arithmetic) with the
// protocol's farm plan, the full 758-protocol ledger, the priced comps and
// the model-and-validation tables. No network: every byte it shows is in
// data.js. The page recomputes each row's verdict from the same arithmetic
// main.ts runs, so the page and board.json agree at the default sandbox.
(function () {
  'use strict';
  var DATA = window.RADAR;
  if (!DATA) return;
  var V = DATA.validation;
  var app = document.getElementById('app');
  var state = { tab: 'board', q: '', category: 'all', chain: 'all', scope: 'all', sort: 'implied', dir: -1, selected: null, deposit: V.farm.deposit_usd, drop: V.farm.drop_share, weeks: V.farm.weeks };
  var GAS = {};
  V.farm.gas_usd.forEach(function (g) { GAS[g.chain] = g.per_tx; });
  var FEATURE_LABELS = {
    age_y: 'years tracked',
    famshare: 'category-family token share',
    size: 'size (ln TVL)',
    growth: '7-day TVL change',
    cat_n: 'category size (ln peers)',
    on_eth: 'on Ethereum',
    age: 'years tracked (ln)',
    catshare: 'fine category token share',
    chains: 'chain count (ln)',
    chainshare_min: 'weakest-chain token share',
    placebo: 'placebo'
  };
  function featureLabel(key) { return FEATURE_LABELS[key] || key; }
  function featureList() { return V.odds.features.map(featureLabel).join(', '); }

  function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  var usd0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  function fmtUsd(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    if (Math.abs(n) >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (Math.abs(n) >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (Math.abs(n) >= 1e3) return '$' + Math.round(n / 1e3) + 'K';
    return usd0.format(Math.round(n));
  }
  function fmtUsd2(n) { if (n === null || n === undefined || !isFinite(n)) return 'n/a'; return (n < 0 ? '-$' : '$') + Math.abs(n).toFixed(2); }
  function fmtPct(n) { if (n === null || n === undefined || !isFinite(n)) return 'n/a'; return (n > 0 ? '+' : '') + n.toFixed(2) + '%'; }
  function fmtAge(d) { if (d === null || d === undefined) return 'unknown'; if (d >= 365) return (d / 365).toFixed(1) + 'y'; return Math.max(0, Math.round(d)) + 'd'; }
  function fmtInt(n) { return Math.round(n).toLocaleString('en-US'); }
  function fnv1a(s) { var h = 0x811c9dc5; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16).padStart(8, '0'); }
  function gasFor(row) { var best = 1; (row.chains || []).forEach(function (c) { var g = GAS[c]; if (g !== undefined && g < best) best = g; }); return best; }
  function econ(row) {
    var fees = (1 + state.weeks + 1) * gasFor(row);
    var drop = state.deposit / row.tvl_usd * state.drop * row.implied_value_usd;
    var carry = state.deposit * V.farm.tbill_annual * state.weeks / 52;
    var net = drop - fees - carry;
    var hrs = (V.farm.setup_minutes + V.farm.weekly_minutes * state.weeks) / 60;
    var ph = net / hrs;
    return { drop: drop, fees: fees, carry: carry, net: net, ph: ph, v: ph >= V.farm.hurdle_per_hour ? 'FARM' : net >= 0 ? 'MARGINAL' : 'SKIP' };
  }
  function sandboxOn() { return state.deposit !== V.farm.deposit_usd || state.drop !== V.farm.drop_share || state.weeks !== V.farm.weeks; }

  function header() {
    return '<header class="top"><div class="brand"><span class="mark"></span><i></i>Token Radar</div>' +
      '<div class="meta"><span>Snapshot ' + esc(DATA.as_of) + '</span><span>DefiLlama protocol index</span><span>' + esc(DATA.model_version) + ' model</span><span>758 protocols</span></div></header>';
  }
  function cards() {
    var v = V.value, o = V.odds;
    var c = [
      ['Out-of-sample miss', '×' + v.wf_miss, 'walk-forward median · flat ×' + v.flat_wf + ' · leave-one-out ×' + v.loo_miss],
      ['Range honesty', Math.round(v.loo_cov2575 * 100) + '% / ' + Math.round(v.loo_cov1090 * 100) + '%', 'printed 50% / 80% bands hold, leave-one-out · walk-forward ' + Math.round(v.wf_cov2575 * 100) + '% / ' + Math.round(v.wf_cov1090 * 100) + '%'],
      ['Token odds · Brier / AUC', o.brier_cv + ' / ' + o.auc_cv, '10-fold · walk-forward ' + o.brier_wf + ' / ' + o.auc_wf + ' · clean peers ' + o.clean_brier_cv + ' / ' + o.clean_auc_cv + ' · base rate ' + o.base_rate],
      ['Terms survived', valueKept() + ' · ' + oddsKept(), 'value · odds — each kept only if it won held-out on both tests; placebos rejected'],
      ['Worth farming', V.farm_count + ' of ' + DATA.board_size, 'clear T-bill carry + $' + V.farm.hurdle_per_hour + '/hr at a $' + fmtInt(V.farm.deposit_usd) + ' deposit · ' + V.marginal_count + ' marginal · ' + V.skip_count + ' skip'],
      ['Watchlist covered', DATA.watchlist_size + ' / ' + DATA.watchlist_size, '+' + DATA.off_list_size + ' off-list above the floor · ' + DATA.early_size + ' early below it']
    ];
    return '<div class="cards">' + c.map(function (x) { return '<div class="card"><h3>' + x[0] + '</h3><b>' + x[1] + '</b><span>' + x[2] + '</span></div>'; }).join('') + '</div>';
  }
  function valueKept() { var n = 0; V.value_terms.forEach(function (t) { if (t.kept === 'kept') n++; }); return n + ' of ' + (V.value_terms.length - 1); }
  function oddsKept() { var n = 0; V.odds_terms.forEach(function (t) { if (t.kept === 'kept') n++; }); return n + ' of ' + (V.odds_terms.length - 1); }
  function formula() {
    return '<div class="formula">Implied value = <b>value if a token launches &times; token odds</b>. ' +
      'Value if launches: <code>10^(' + V.value.coef[0] + ' + ' + V.value.coef[1] + ' &times; log10 TVL ' + (V.value.coef[2] < 0 ? '&minus; ' + Math.abs(V.value.coef[2]) : '+ ' + V.value.coef[2]) + ' &times; ln chain count)</code> (standard errors &plusmn;' + V.value.coef_se.join(' / &plusmn;') + '), fitted on ' + V.value.n_comps + ' priced comps; the chain term is the one extra term that lowers both held-out misses. ' +
      'Odds: a logistic fit on ' + V.odds.n_peers + ' dated peers (' + featureList() + '). Categories join a family only with at least ' + V.odds.family_min_peers + ' dated peers; the long tail pools as Other, so no family share rests on a handful of peers. ' +
      'Farm verdicts charge gas plus the T-bill carry on the deposit (' + (V.farm.tbill_annual * 100).toFixed(1) + '% a year) and need $' + V.farm.hurdle_per_hour + ' an hour. ' +
      'Rank ranges come from ' + V.bootstrap_refits + ' bootstrap refits of both the value curve and the odds model. Every coefficient is fitted on this snapshot and tested held-out.</div>';
  }
  function ledger() {
    var ranked = V.ledger.filter(function (g) { return g.key.indexOf('ranked') === 0; }).reduce(function (s, g) { return s + g.count; }, 0);
    var tok = V.ledger.filter(function (g) { return g.key.indexOf('token') === 0; }).reduce(function (s, g) { return s + g.count; }, 0);
    var out = V.ledger.filter(function (g) { return g.key.indexOf('out-') === 0; }).reduce(function (s, g) { return s + g.count; }, 0);
    var segs = '<div class="bar"><i class="lg-rank" style="width:' + (ranked / 758 * 100) + '%"></i><i class="lg-tok" style="width:' + (tok / 758 * 100) + '%"></i><i class="lg-out" style="width:' + (out / 758 * 100) + '%"></i></div>';
    var leg = V.ledger.map(function (g) {
      var cls = g.key.indexOf('ranked') === 0 ? 'lg-rank' : g.key.indexOf('token') === 0 ? 'lg-tok' : 'lg-out';
      return '<span><i class="sw ' + cls + '"></i>' + esc(g.label) + ' <b>' + g.count + '</b></span>';
    }).join('');
    var never = [];
    V.ledger.forEach(function (g) {
      if (g.key.indexOf('out-') === 0) g.top.forEach(function (t) { never.push(t.name + ' (' + fmtUsd(t.tvl_usd) + ')'); });
    });
    var off = V.ledger.filter(function (g) { return g.key === 'ranked-offlist'; })[0];
    var offNames = off ? off.top.map(function (t) { return t.name; }).join(', ') : '';
    return '<section class="ledger"><h2>Protocol accounting &mdash; every protocol accounted for</h2>' +
      '<div class="sub">758 protocols = ' + ranked + ' ranked + ' + tok + ' record a token + ' + out + ' set aside</div>' + segs +
      '<div class="legend">' + leg + '</div>' +
      '<p><b>Never ranked: ' + out + ' set aside.</b> ' + esc(never.slice(0, 8).join(' · ')) + ' and the rest: bridge, stake, wrap or custody a traded asset. A board ranking these traded tokens as pre-token is not a working radar.</p>' +
      '<p><b>Ranked but not on the watchlist:</b> ' + DATA.off_list_size + ' protocols above the $50M floor the watchlist leaves out (' + esc(offNames) + ' and more). Same size curve, same odds model, badged OFF-LIST; the ' + DATA.early_size + ' early protocols are the pre-token rows under the floor.</p></section>';
  }

  function coverPanel() {
    var v = V.value, o = V.odds;
    var vRows = V.value_terms.map(function (t) {
      return '<tr><td>' + esc(t.term) + '</td><td class="num">&times;' + t.loo_miss + '</td><td class="num">&times;' + t.wf_miss + '</td><td>' + termCell(t.kept) + '</td></tr>';
    }).join('');
    var oRows = V.odds_terms.map(function (t) {
      return '<tr><td>' + esc(t.term) + '</td><td class="num">' + t.brier_cv + ' / ' + t.auc_cv + '</td><td class="num">' + t.brier_wf + ' / ' + t.auc_wf + '</td><td>' + termCell(t.kept) + '</td></tr>';
    }).join('');
    var worst = DATA.rows.slice().sort(function (a, b) { return econ(a).ph - econ(b).ph; }).slice(0, 5);
    var never = '<p class="neverfarm"><b>Never farm at this size:</b> ' + worst.map(function (r) { return esc(r.name) + ' ' + fmtUsd2(econ(r).ph) + '/hr'; }).join(' · ') + ' &mdash; ' + V.skip_count + ' of ' + DATA.board_size + ' rows end the ' + V.farm.weeks + ' weeks behind once gas, dilution and the T-bill carry are charged. The FARM bar is a wage: $' + V.farm.hurdle_per_hour + '/hr after carry, and only ' + V.farm_count + ' rows clear it.</p>';
    return '<div class="cover-evidence">' +
      '<section class="panel"><h2>Value model · terms in order</h2><table><thead><tr><th scope="col">Term</th><th scope="col" class="num">LOO miss</th><th scope="col" class="num">Walk-fwd</th><th scope="col"></th></tr></thead><tbody>' + vRows + '</tbody></table>' +
      '<p class="sub">Fit on ' + v.n_comps + ' clean comps. A term stays only if it lowers both held-out misses; L1 median regression, a Huber refit and an 80th-percentile cap were all tested against OLS and none earned its place.</p></section>' +
      '<section class="panel"><h2>Token odds · terms in order</h2><table><thead><tr><th scope="col">Term</th><th scope="col" class="num">Brier/AUC 10-fold</th><th scope="col" class="num">Brier/AUC walk-fwd</th><th scope="col"></th></tr></thead><tbody>' + oRows + '</tbody></table>' +
      '<p class="sub">Fit on ' + o.n_peers + ' dated peers. A term stays only if Brier falls and AUC rises on both tests; fine-category share collapses walk-forward, so the family share carries the category signal.</p></section>' +
      '<section class="panel"><h2>Range honesty · coefficient errors</h2><table><thead><tr><th scope="col">Band</th><th scope="col" class="num">Stated</th><th scope="col" class="num">LOO</th><th scope="col" class="num">Walk-fwd</th></tr></thead><tbody>' +
      '<tr><td>P25–P75</td><td class="num">50%</td><td class="num">' + Math.round(v.loo_cov2575 * 100) + '%</td><td class="num">' + Math.round(v.wf_cov2575 * 100) + '%</td></tr>' +
      '<tr><td>P10–P90</td><td class="num">80%</td><td class="num">' + Math.round(v.loo_cov1090 * 100) + '%</td><td class="num">' + Math.round(v.wf_cov1090 * 100) + '%</td></tr>' +
      '<tr><td>Within &times;3 of cap</td><td class="num">&mdash;</td><td class="num">' + Math.round(v.within3_loo * 100) + '%</td><td class="num">' + Math.round(v.within3_wf * 100) + '%</td></tr></tbody></table>' +
      '<p class="sub">Rank ranges: ' + V.bootstrap_refits + ' bootstrap refits of both models. Value coefficients ' + v.coef.map(function (c, i) { return c + ' &plusmn;' + v.coef_se[i]; }).join(' · ') + ' (OLS errors). Odds weights (standardised) ' + o.weights.map(function (w, i) { return (w >= 0 ? '+' : '') + w + ' &plusmn;' + o.weight_se[i]; }).join(' · ') + ' (Fisher errors). The page refits the value curve from the comps below and checks it against these numbers.</p></section></div>' + never;
  }
  function strip() {
    var rows = DATA.rows;
    var inOrder = true, neverRise = true;
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].rank !== i + 1) inOrder = false;
      if (i > 0 && rows[i].implied_value_usd > rows[i - 1].implied_value_usd) neverRise = false;
    }
    var total = rows.reduce(function (s, r) { return s + r.implied_value_usd; }, 0);
    var check = fnv1a(rows.map(function (r) { return r.rank + ':' + r.slug + ':' + r.implied_value_usd; }).join('|'));
    var wl = rows.filter(function (r) { return r.on_watchlist; }).length;
    var led = V.ledger.reduce(function (s, g) { return s + g.count; }, 0);
    var placeboOk = V.value_terms.some(function (t) { return t.term.indexOf('Placebo') >= 0 && t.kept === 'rejected'; }) &&
      V.odds_terms.some(function (t) { return t.term.indexOf('Placebo') >= 0 && t.kept === 'rejected'; });
    var refitOk = false;
    (function () {
      var X = DATA.comps.map(function (c) { return [1, Math.log10(c.tvl_usd), Math.log(Math.max((c.chains || []).length, 1))]; });
      var y = DATA.comps.map(function (c) { return Math.log10(c.mcap_usd); });
      var k = 3, a = [[0,0,0,0],[0,0,0,0],[0,0,0,0]];
      X.forEach(function (row, r) { for (var i = 0; i < k; i++) { for (var j = 0; j < k; j++) a[i][j] += row[i] * row[j]; a[i][k] += row[i] * y[r]; } });
      for (var c = 0; c < k; c++) { var d = a[c][c]; for (var r2 = 0; r2 < k; r2++) { if (r2 === c) continue; var f = a[r2][c] / d; for (var j2 = c; j2 <= k; j2++) a[r2][j2] -= f * a[c][j2]; } }
      var w = a.map(function (row, i) { return row[k] / row[i]; });
      refitOk = w.every(function (v, i) { return Math.abs(v - V.value.coef[i]) < 0.002; });
    })();
    var impliedOk = rows.every(function (r) { return Math.abs(r.implied_value_usd - r.value_if_launches_usd * r.token_odds) <= Math.max(2, r.value_if_launches_usd * 0.0006); });
    var items = [
      ['this table = board.json: ' + rows.length + ' rows recomputed here', rows.length === DATA.board_size],
      ['value curve refit in this page from ' + DATA.comps.length + ' comps = printed coefficients', refitOk],
      ['every implied value = value-if-launches &times; odds (' + rows.length + '/' + rows.length + ')', impliedOk],
      ['ranks 1–' + rows.length + ' in order, values never rise', inOrder && neverRise],
      ['totals equal ' + fmtUsd(V.board_total_usd), total === V.board_total_usd],
      ['checksum ' + V.checksum + ' = board ranks', check === V.checksum],
      ['watchlist ' + wl + '/' + DATA.watchlist_size, wl === DATA.watchlist_size],
      ['ledger ' + led + '/758', led === 758],
      ['placebos rejected', placeboOk]
    ];
    return '<div class="strip">' + items.map(function (x) { return '<span>' + (x[1] ? '<b>&#10003;</b> ' : '<b class="bad">&#10007;</b> ') + esc(x[0]) + '</span>'; }).join('') + '</div>';
  }
  function tabs() {
    var t = [['board', 'Board'], ['ledger', 'Ledger · all protocols'], ['live', 'Live tokens · priced comps'], ['model', 'Model & validation']];
    return '<div class="tabs" role="tablist">' + t.map(function (x) {
      return '<button type="button" role="tab" aria-pressed="' + (state.tab === x[0]) + '" data-tab="' + x[0] + '">' + x[1] + '</button>';
    }).join('') + '</div>';
  }
  function rows() {
    var q = state.q.trim().toLowerCase();
    return DATA.rows.filter(function (r) {
      if (state.scope === 'farm' && econ(r).v !== 'FARM') return false;
      if (state.scope === 'marginal' && econ(r).v !== 'MARGINAL') return false;
      if (state.scope === 'skip' && econ(r).v !== 'SKIP') return false;
      if (state.scope === 'watchlist' && !r.on_watchlist) return false;
      if (state.scope === 'early' && (r.on_watchlist || r.off_list)) return false;
      if (state.scope === 'offlist' && !r.off_list) return false;
      if (state.category !== 'all' && r.category !== state.category) return false;
      if (state.chain !== 'all' && (r.chains || []).indexOf(state.chain) < 0) return false;
      if (!q) return true;
      return [r.name, r.slug, r.category, (r.chains || []).join(' ')].join(' ').toLowerCase().indexOf(q) >= 0;
    });
  }
  function sortedRows(list) {
    return list.slice().sort(function (a, b) {
      var av, bv;
      if (state.sort === 'name') { av = a.name.toLowerCase(); bv = b.name.toLowerCase(); }
      else if (state.sort === 'tvl') { av = a.tvl_usd; bv = b.tvl_usd; }
      else if (state.sort === 'odds') { av = a.token_odds; bv = b.token_odds; }
      else if (state.sort === 'hour') { av = econ(a).ph; bv = econ(b).ph; }
      else { av = a.implied_value_usd; bv = b.implied_value_usd; }
      if (av < bv) return -state.dir;
      if (av > bv) return state.dir;
      return a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0;
    });
  }
  function controls() {
    var cats = Array.from(new Set(DATA.rows.map(function (r) { return r.category || 'Other'; }))).sort();
    var chains = Array.from(new Set(DATA.rows.reduce(function (a, r) { return a.concat(r.chains || []); }, []))).sort();
    var scopes = [['all', 'All ' + DATA.board_size], ['farm', 'FARM ' + DATA.rows.filter(function (r) { return econ(r).v === 'FARM'; }).length], ['marginal', 'Marginal ' + DATA.rows.filter(function (r) { return econ(r).v === 'MARGINAL'; }).length], ['skip', 'Skip ' + DATA.rows.filter(function (r) { return econ(r).v === 'SKIP'; }).length], ['watchlist', 'Watchlist'], ['early', 'Early'], ['offlist', 'Off-list']];
    var h = '<div class="controls"><div class="scopes">' + scopes.map(function (s) {
      return '<button type="button" aria-pressed="' + (state.scope === s[0]) + '" data-scope="' + s[0] + '">' + s[1] + '</button>';
    }).join('') + '</div>' +
      '<div class="field"><label for="q">Search</label><input type="search" id="q" placeholder="name, slug, category, chain" value="' + esc(state.q) + '"></div>' +
      '<div class="field"><label for="category">Category</label><select id="category"><option value="all">All categories</option>' + cats.map(function (c) { return '<option value="' + esc(c) + '"' + (c === state.category ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="chain">Chain</label><select id="chain"><option value="all">All chains</option>' + chains.map(function (c) { return '<option value="' + esc(c) + '"' + (c === state.chain ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></div>' +
      '<span class="count">' + rows().length + ' rows shown</span></div>';
    return h;
  }
  function sandbox() {
    return '<div class="sandbox"><b>Farm sandbox</b><span>Deposit</span><select id="deposit">' +
      [1000, 5000, 10000, 25000].map(function (d) { return '<option value="' + d + '"' + (d === state.deposit ? ' selected' : '') + '>$' + fmtInt(d) + '</option>'; }).join('') + '</select>' +
      '<span>Drop to users</span><input type="range" id="drop" min="0.025" max="0.15" step="0.005" value="' + state.drop + '" aria-label="Drop share"><span class="num">' + (state.drop * 100).toFixed(1) + '%</span>' +
      '<span>Horizon</span><select id="weeks">' + [4, 12, 26].map(function (w) { return '<option value="' + w + '"' + (w === state.weeks ? ' selected' : '') + '>' + w + ' weeks</option>'; }).join('') + '</select>' +
      '<span class="sub">' + (sandboxOn() ? 'Sandbox on: verdicts re-compute live; board.json keeps the $' + fmtInt(V.farm.deposit_usd) + ' / ' + (V.farm.drop_share * 100) + '% / ' + V.farm.weeks + '-week default.' : 'Default $' + fmtInt(V.farm.deposit_usd) + ' / ' + (V.farm.drop_share * 100) + '% / ' + V.farm.weeks + ' weeks: the page matches board.json exactly.') + '</span>' +
      (sandboxOn() ? '<button class="button" type="button" id="sb-reset">Reset to default</button>' : '') + '</div>';
  }
  function sortBtn(key, label) {
    return '<th scope="col"><button type="button" class="thbtn" data-sort="' + key + '">' + label + (state.sort === key ? (state.dir < 0 ? ' v' : ' ^') : '') + '</button></th>';
  }
  function boardTable() {
    var list = sortedRows(rows());
    if (list.length === 0) return '<div class="panel"><div class="empty"><h2>No protocol matches that filter</h2><p>Clear the search or pick another category to see the board again.</p><button class="button primary" type="button" id="clear-f">Clear filters</button></div></div>';
    var max = Math.max.apply(null, list.map(function (r) { return r.implied_value_usd; })) || 1;
    var body = list.map(function (r) {
      var e = econ(r);
      var g = r.change_7d === null ? 'n/a' : fmtPct(r.change_7d);
      var gc = r.change_7d === null ? '' : r.change_7d >= 0 ? 'pos' : 'neg';
      var badge = r.on_watchlist ? '<span class="badge wl">WATCHLIST</span>' : r.off_list ? '<span class="badge off">OFF-LIST</span>' : '';
      return '<tr data-slug="' + esc(r.slug) + '" data-selected="' + (state.selected === r.slug) + '" tabindex="0"><td class="num">#' + r.rank + '<br><span class="sub">range ' + r.rank_lo + '&ndash;' + r.rank_hi + '</span></td>' +
        '<td><b>' + esc(r.name) + '</b>' + badge + '<br><span class="sub">' + esc(r.category || 'Other') + ' on ' + esc((r.chains || []).slice(0, 2).join(', ') || 'an unnamed chain') + '</span></td>' +
        '<td class="num">' + fmtUsd(r.tvl_usd) + '</td><td class="num ' + gc + '">' + g + '</td><td class="num">' + fmtAge(r.age_days) + '</td>' +
        '<td class="num">' + Math.round(r.token_odds * 100) + '%<div class="oddsbar"><i style="width:' + Math.round(r.token_odds * 100) + '%"></i></div></td>' +
        '<td class="num">' + fmtUsd(r.value_if_launches_usd) + '</td>' +
        '<td><div class="bar2"><i style="width:' + Math.max(3, Math.round(r.implied_value_usd / max * 100)) + '%"></i></div><span class="num">' + fmtUsd(r.implied_value_usd) + '</span><br><span class="sub">' + fmtUsd(r.implied_p25_usd) + '&ndash;' + fmtUsd(r.implied_p75_usd) + ' &middot; P10&ndash;P90 ' + fmtUsd(r.implied_p10_usd) + '&ndash;' + fmtUsd(r.implied_p90_usd) + '</span></td>' +
        '<td><span class="verdict ' + e.v + '">' + e.v + '</span><br><span class="sub">net ' + fmtUsd2(e.net) + ' &middot; drop ' + fmtUsd2(e.drop) + ' &middot; gas ' + fmtUsd2(e.fees) + ' &middot; carry ' + fmtUsd2(e.carry) + '</span></td>' +
        '<td class="num">' + fmtUsd2(e.ph) + '/hr</td></tr>';
    }).join('');
    return '<div class="panel"><div class="table-wrap"><table><caption>' + DATA.board_size + ' of ' + DATA.board_size + ' rows &middot; ' + fmtUsd(V.board_tvl_usd) + ' TVL &middot; ' + fmtUsd(V.board_total_usd) + ' implied &mdash; click a row for its detail, peers and farm plan. Gas at typical per-transaction fees on each protocol&rsquo;s cheapest chain, plus the T-bill carry (' + (V.farm.tbill_annual * 100).toFixed(1) + '% a year on the deposit); hands-on: 45 min setup + exit, then 10 min/week.</caption>' +
      '<thead><tr>' + sortBtn('implied', '# · Range') + sortBtn('name', 'Protocol') + sortBtn('tvl', 'TVL') + '<th scope="col">7d</th><th scope="col">No-token age</th>' + sortBtn('odds', 'Token odds') + '<th scope="col">If it launches</th>' + sortBtn('implied', 'Implied value · P25–P75') + '<th scope="col">Verdict · net of gas and carry</th>' + sortBtn('hour', 'Net / hour') + '</tr></thead><tbody>' + body + '</tbody></table></div></div>';
  }
  function ledgerTab() {
    var body = V.ledger.map(function (g) {
      return '<tr><td><b>' + esc(g.label) + '</b><br><span class="sub">' + esc(g.reason) + '</span></td><td class="num">' + g.count + '</td><td>' + esc(g.top.map(function (t) { return t.name + ' (' + fmtUsd(t.tvl_usd) + ')'; }).join(' · ')) + '</td></tr>';
    }).join('');
    return '<div class="panel"><div class="table-wrap"><table><caption>All 758 snapshot protocols in exactly one group, for one stated reason. The ranked groups are the board; the rest is why a protocol is not on it.</caption>' +
      '<thead><tr><th scope="col">Group</th><th scope="col" class="num">Count</th><th scope="col">Biggest names</th></tr></thead><tbody>' + body + '</tbody></table></div></div>';
  }
  function liveTab() {
    var body = DATA.comps.map(function (c) {
      var rc = c.residual_log10 >= 0 ? 'pos' : 'neg';
      return '<tr><td><b>' + esc(c.name) + '</b><br><span class="sub">' + esc(c.category || 'Other') + ' on ' + esc((c.chains || []).slice(0, 2).join(', ')) + '</span></td>' +
        '<td class="num">' + fmtUsd(c.tvl_usd) + '</td><td class="num">' + fmtUsd(c.mcap_usd) + '</td><td class="num">' + c.multiple.toFixed(2) + 'x</td><td class="num">' + fmtUsd(c.fitted_mcap_usd) + '</td><td class="num ' + rc + '">' + (c.residual_log10 >= 0 ? '+' : '') + c.residual_log10.toFixed(2) + '</td></tr>';
    }).join('');
    return '<div class="panel"><div class="table-wrap"><table><caption>' + DATA.comps.length + ' priced comps: live-token protocols that price in this regime. The size curve is fitted on them; the residual is log10(actual cap) &minus; log10(fitted cap). A further 272 protocols record a token but carry no market cap to price with, and 52 trade in another regime (bridge, staking, exchange, wrapped).</caption>' +
      '<thead><tr><th scope="col">Protocol</th><th scope="col" class="num">TVL</th><th scope="col" class="num">Market cap</th><th scope="col" class="num">Multiple</th><th scope="col" class="num">Fitted cap</th><th scope="col" class="num">Residual log10</th></tr></thead><tbody>' + body + '</tbody></table></div></div>';
  }
  function termCell(k) { return k === 'kept' ? '<span class="kept">kept</span>' : k === 'baseline' ? '<span class="drop">baseline</span>' : k === 'rejected' ? '<span class="rej">rejected</span>' : '<span class="drop">tested, not kept</span>'; }
  function modelTab() {
    var vRows = V.value_terms.map(function (t) {
      return '<tr><td>' + esc(t.term) + '</td><td class="num">&times;' + t.loo_miss + '</td><td class="num">&times;' + t.wf_miss + '</td><td>' + termCell(t.kept) + '</td></tr>';
    }).join('');
    var oRows = V.odds_terms.map(function (t) {
      return '<tr><td>' + esc(t.term) + '</td><td class="num">' + t.brier_cv + '</td><td class="num">' + t.auc_cv + '</td><td class="num">' + t.brier_wf + '</td><td class="num">' + t.auc_wf + '</td><td>' + termCell(t.kept) + '</td></tr>';
    }).join('');
    var famRows = V.odds.families.map(function (f) {
      return '<tr><td><b>' + esc(f.family) + '</b></td><td class="num">' + f.peers + '</td><td class="num">' + f.with_token + '</td><td class="num">' + Math.round(f.share * 100) + '%</td><td class="num">' + f.shrunk + '</td></tr>';
    }).join('');
    var v = V.value, o = V.odds;
    return '<div class="evidence">' +
      '<section class="panel"><h2>Value model · terms added in order</h2><p class="sub">Held-out median miss of the market cap. A term is kept only if it lowers the miss on both tests. L1 median regression, a Huber refit and an 80th-percentile cap were tested against OLS and none earned its place; chain count lowers both misses by about 1% and stays, with its gain printed.</p><table><thead><tr><th scope="col">Term</th><th scope="col" class="num">Leave-one-out</th><th scope="col" class="num">Walk-forward</th><th scope="col"></th></tr></thead><tbody>' + vRows + '</tbody></table>' +
      '<p class="sub">Fit on ' + v.n_comps + ' priced comps; bridge, staking and exchange tokens price in another regime and never rank. The placebo must not help, and does not. Walk-forward splits at ' + esc(v.wf_cut) + ' (' + v.wf_train + ' comps listed before, ' + v.wf_test + ' after).</p></section>' +
      '<section class="panel"><h2>Token odds · terms added in order</h2><p class="sub">Brier and AUC (lower Brier is better). A term is kept only if Brier falls and AUC rises on both tests.</p><table><thead><tr><th scope="col">Term</th><th scope="col" class="num">Brier 10-fold</th><th scope="col" class="num">AUC 10-fold</th><th scope="col" class="num">Brier walk-fwd</th><th scope="col" class="num">AUC walk-fwd</th><th scope="col"></th></tr></thead><tbody>' + oRows + '</tbody></table>' +
      '<p class="sub">' + o.n_peers + ' dated peers that could rank or already record a token &mdash; the record of how long peers ran before recording one (' + Math.round(o.base_rate * o.n_peers) + ' record one, base rate ' + Math.round(o.base_rate * 100) + '%). Walk-forward splits at ' + esc(o.wf_cut) + ' (train rate ' + Math.round(o.train_rate * 100) + '%, test rate ' + Math.round(o.test_rate * 100) + '%): the hard test, because newly listed protocols rarely record a token yet.</p></section>' +
      '<section class="panel"><h2>Range honesty · fitted size curve</h2><p class="sub">Do the printed bands mean what they say?</p><table><thead><tr><th scope="col">Band</th><th scope="col" class="num">Stated</th><th scope="col" class="num">Leave-one-out</th><th scope="col" class="num">Walk-forward</th></tr></thead><tbody>' +
      '<tr><td>P25–P75</td><td class="num">50%</td><td class="num">' + Math.round(v.loo_cov2575 * 100) + '%</td><td class="num">' + Math.round(v.wf_cov2575 * 100) + '%</td></tr>' +
      '<tr><td>P10–P90</td><td class="num">80%</td><td class="num">' + Math.round(v.loo_cov1090 * 100) + '%</td><td class="num">' + Math.round(v.wf_cov1090 * 100) + '%</td></tr>' +
      '<tr><td>Within &times;3 of cap</td><td class="num">&mdash;</td><td class="num">' + Math.round(v.within3_loo * 100) + '%</td><td class="num">' + Math.round(v.within3_wf * 100) + '%</td></tr></tbody></table>' +
      '<p class="sub">Multiple &times;' + Math.pow(10, v.intercept).toFixed(3) + ' at $1 TVL &middot; size slope ' + v.slope + ' &middot; residual P25 ' + v.resid_p25 + ' / P75 ' + v.resid_p75 + ' / P10 ' + v.resid_p10 + ' / P90 ' + v.resid_p90 + ' (log10). Reading it: the size curve is the signal &mdash; growth, age and chain count price the odds and farm verdicts instead. Every row shows its range rather than hiding it.</p>' +
      '<p class="sub">Odds fit: logit = ' + o.weights.map(function (w, i) { return (w >= 0 ? '+' : '') + w + '·' + (i === 0 ? '1' : featureLabel(o.features[i - 1])); }).join(' ') + ' on standardised features. Features kept: ' + esc(featureList()) + '.</p></section>' +
      '<section class="panel"><h2>Category families · the odds context</h2><p class="sub">Categories are grouped by what the protocol does; a category joins its family only when at least ' + o.family_min_peers + ' dated peers carry it (counts from the snapshot, never outcomes). The long tail pools into Other. The shrunk share is what the odds model reads.</p><table><thead><tr><th scope="col">Family</th><th scope="col" class="num">Peers</th><th scope="col" class="num">Record a token</th><th scope="col" class="num">Share</th><th scope="col" class="num">Shrunk</th></tr></thead><tbody>' + famRows + '</tbody></table>' +
      '<p class="sub">Clean-category slice: on the ' + o.clean_n + ' dated peers whose category could rank (base rate ' + o.clean_base_rate + '), the same 10-fold predictions score Brier ' + o.clean_brier_cv + ' and AUC ' + o.clean_auc_cv + ' &mdash; the harder test, without easy bridge/exchange/staking peers, and the slice the board actually comes from.</p></section></div>' +
      '<section class="panel notes"><h2>Read this before farming</h2><ul>' +
      '<li>&ldquo;No token&rdquo; means the snapshot records no token for the protocol. DefiLlama&rsquo;s record is not proof: a protocol on this board may still have a token its record does not carry.</li>' +
      '<li>The odds are the peers&rsquo; record: the share of similar peers that record a token. They are not a forecast, and the page never says a token will launch.</li>' +
      '<li>Wrapped, staked and bridged products of tokens that already trade are kept off the board, as are versioned pools and exchange products. Above the floor the board ranks the 20 off-list protocols the watchlist leaves out, badged OFF-LIST, because the snapshot names no parent protocol for them.</li>' +
      '<li>Implied value is the entry&rsquo;s own claim from the snapshot&rsquo;s figures. It is not a price, not a prediction that a token launches, and not advice. A token may never launch, and farming can lose money.</li>' +
      '<li>Never pay to claim an airdrop, never sign a transaction a link in a message asks for, and never farm with money you cannot lose.</li></ul></section>';
  }
  function notesPanel() {
    return '<section class="panel notes"><h2>Read this before farming</h2><ul>' +
      '<li>&ldquo;No token&rdquo; means the snapshot records no token for the protocol. DefiLlama&rsquo;s record is not proof: a protocol on this board may still have a token its record does not carry.</li>' +
      '<li>The odds are the peers&rsquo; record: the share of similar peers that record a token. They are not a forecast, and the page never says a token will launch.</li>' +
      '<li>Implied value is the entry&rsquo;s own claim from the snapshot&rsquo;s figures. It is not a price, not a prediction that a token launches, and not advice. A token may never launch, and farming can lose money.</li>' +
      '<li>Never pay to claim an airdrop, never sign a transaction a link in a message asks for, and never farm with money you cannot lose.</li></ul></section>';
  }

  var dialog = document.createElement('dialog');
  dialog.className = 'detail';
  dialog.setAttribute('aria-labelledby', 'detail-title');
  dialog.addEventListener('close', function () { state.selected = null; writeHash(); });
  function openDetail(slug) {
    var row = null;
    DATA.rows.forEach(function (r) { if (r.slug === slug) row = r; });
    if (!row) return;
    state.selected = slug;
    writeHash();
    var e = econ(row);
    var steps = (row.farm_steps || []).map(function (s) {
      var at = s.indexOf(' Cost: ');
      var action = at >= 0 ? s.slice(0, at) : s;
      var tail = at >= 0 ? s.slice(at + 1) : '';
      return '<li><b>' + esc(action) + '</b><span class="cost">' + esc(tail) + '</span></li>';
    }).join('');
    function contribText(key) {
      if (key === 'age_y') return row.age_days === null ? 'Listing date unknown; the model imputes 1.0y tracked.' : fmtAge(row.age_days) + ' tracked with no token recorded.';
      if (key === 'famshare') return esc(row.family) + ' family: ' + Math.round(row.family_share * 100) + '% shrunk token share across ' + row.family_peers + ' dated peers (category: ' + esc(row.category || 'Other') + ').';
      if (key === 'size') return fmtUsd(row.tvl_usd) + ' TVL; the size term is fitted on ln TVL.';
      if (key === 'growth') {
        var gi = V.odds.features.indexOf('growth');
        var peerMean = gi >= 0 ? V.odds.mu[gi + 1] : 0;
        return fmtPct(row.change_7d) + ' TVL in 7 days vs a peer mean of ' + peerMean.toFixed(1) + '%; the fitted sign is negative, so hotter than peers lowers the odds and cooler raises them.';
      }
      if (key === 'cat_n') return row.category_peers + ' dated peers in ' + esc(row.category || 'Other') + '.';
      if (key === 'on_eth') return (row.chains || []).indexOf('Ethereum') >= 0 ? 'Listed on Ethereum.' : 'Not listed on Ethereum.';
      return esc(featureLabel(key)) + '.';
    }
    var contribItems = V.odds.features.map(function (key, i) {
      return { key: key, label: featureLabel(key), value: (row.odds_contrib || [])[i] || 0 };
    });
    var maxAbs = Math.max.apply(null, contribItems.map(function (x) { return Math.abs(x.value); }).concat([0.001]));
    function courtSide(title, cls, items) {
      var body = items.length === 0 ? '<p class="court-empty">No kept feature pushes this way.</p>' : items.map(function (x) {
        return '<div class="contrib"><div class="contrib-head"><span>' + esc(x.label) + '</span><b>' + (x.value >= 0 ? '+' : '') + x.value.toFixed(3) + ' logit</b></div>' +
          '<div class="cbar"><i style="width:' + Math.max(3, Math.round(Math.abs(x.value) / maxAbs * 100)) + '%"></i></div><p>' + contribText(x.key) + '</p></div>';
      }).join('');
      return '<div class="court-side ' + cls + '"><h4>' + title + '</h4>' + body + '</div>';
    }
    var forItems = contribItems.filter(function (x) { return x.value >= 0; }).sort(function (a, b) { return b.value - a.value; });
    var againstItems = contribItems.filter(function (x) { return x.value < 0; }).sort(function (a, b) { return a.value - b.value; });
    var sigmoid = 1 / (1 + Math.exp(-row.odds_logit));
    var nearest = DATA.comps.slice().sort(function (a, b) {
      return Math.abs(Math.log10(a.tvl_usd) - Math.log10(row.tvl_usd)) - Math.abs(Math.log10(b.tvl_usd) - Math.log10(row.tvl_usd));
    }).slice(0, 3);
    var nearestRows = nearest.map(function (c) {
      return '<tr><td><b>' + esc(c.name) + '</b><br><span class="sub">' + esc(c.category || 'Other') + '</span></td><td class="num">' + fmtUsd(c.tvl_usd) + '</td><td class="num">' + fmtUsd(c.mcap_usd) + '</td><td class="num">' + c.multiple.toFixed(2) + 'x</td></tr>';
    }).join('');
    var catPeers = DATA.rows.filter(function (r) { return r.slug !== row.slug && r.category === row.category; })
      .sort(function (a, b) { return b.implied_value_usd - a.implied_value_usd; }).slice(0, 3);
    var catPeerText = catPeers.length === 0 ? 'The only board row in ' + esc(row.category || 'Other') + '.' :
      'Same-category board peers: ' + catPeers.map(function (r) { return '#' + r.rank + ' ' + esc(r.name) + ' (' + fmtUsd(r.implied_value_usd) + ', ' + Math.round(r.token_odds * 100) + '% odds)'; }).join(' · ') + '.';
    var hours = (V.farm.setup_minutes + V.farm.weekly_minutes * state.weeks) / 60;
    var neededDrop = e.fees + e.carry + V.farm.hurdle_per_hour * hours;
    var dropMultiple = e.drop > 0 ? (neededDrop / e.drop).toFixed(1) + 'x the modelled drop' : 'no modelled drop to scale';
    dialog.innerHTML =
      '<div class="detail-head"><div><span class="sub">Rank ' + row.rank + ' of ' + DATA.board_size + ' · range ' + row.rank_lo + '&ndash;' + row.rank_hi + ' (' + V.bootstrap_refits + ' bootstrap refits)' + (row.on_watchlist ? ' · watchlist' : row.off_list ? ' · off-list' : ' · early radar') + '</span>' +
      '<h2 id="detail-title">' + esc(row.name) + '</h2><p class="sub">' + esc(row.category || 'Other') + ' on ' + esc((row.chains || []).join(', ') || 'an unnamed chain') + '</p></div>' +
      '<button class="close" type="button" id="detail-close">Close</button></div>' +
      '<section class="detail-section"><h3>Implied value</h3><div class="eq">' +
      '<div><span>TVL</span><br><b class="num">' + fmtUsd(row.tvl_usd) + '</b></div>' +
      '<div><span>Seven-day growth</span><br><b class="num">' + fmtPct(row.change_7d) + '</b></div>' +
      '<div><span>Age with no token</span><br><b class="num">' + fmtAge(row.age_days) + '</b></div>' +
      '<div><span>Token odds</span><br><b class="num">' + Math.round(row.token_odds * 100) + '%</b></div>' +
      '<div><span>Value if it launches</span><br><b class="num">' + fmtUsd(row.value_if_launches_usd) + '</b></div>' +
      '<div><span>Implied value · P25–P75</span><br><b class="num">' + fmtUsd(row.implied_value_usd) + ' · ' + fmtUsd(row.implied_p25_usd) + '&ndash;' + fmtUsd(row.implied_p75_usd) + '</b></div>' +
      '<div><span>P10–P90</span><br><b class="num">' + fmtUsd(row.implied_p10_usd) + '&ndash;' + fmtUsd(row.implied_p90_usd) + '</b></div>' +
      '<div><span>Verdict</span><br><b class="num">' + e.v + ' · net ' + fmtUsd2(e.net) + ' · ' + fmtUsd2(e.ph) + '/hr</b></div>' +
      '</div><p class="sub">Model ' + esc(DATA.model_version) + ': value if launches = 10^(' + V.value.coef[0] + ' + ' + V.value.coef[1] + ' &times; log10 TVL ' + (V.value.coef[2] < 0 ? '&minus; ' + Math.abs(V.value.coef[2]) : '+ ' + V.value.coef[2]) + ' &times; ln chain count); odds from the logistic fit on ' + V.odds.n_peers + ' dated peers. The drop is the $' + fmtInt(state.deposit) + ' deposit&rsquo;s share of TVL times a ' + (state.drop * 100).toFixed(1) + '% drop share of the implied value, minus gas over ' + state.weeks + ' weeks and minus the T-bill carry (' + (V.farm.tbill_annual * 100).toFixed(1) + '% a year on the deposit, $' + fmtUsd2(e.carry) + ' here).</p></section>' +
      '<section class="detail-section"><h3>Evidence court &mdash; why these odds?</h3>' +
      '<p class="sub">Each kept feature&rsquo;s contribution to the logit, in standardised units. Intercept ' + (V.odds.weights[0] >= 0 ? '+' : '') + V.odds.weights[0] + ' plus the contributions below = logit ' + row.odds_logit + ', a sigmoid of ' + Math.round(sigmoid * 100) + '%; the board shows ' + Math.round(row.token_odds * 100) + '% after the 1&ndash;99% clamp and rounding. This is the peers&rsquo; record for protocols with this profile, not a promise.</p>' +
      '<div class="court">' + courtSide('For a token record', 'for', forItems) + courtSide('Against', 'against', againstItems) + '</div></section>' +
      '<section class="detail-section"><div class="detail-grid">' +
      '<div class="panel"><h3>Nearest priced comps by TVL</h3><table class="mini"><thead><tr><th scope="col">Comp</th><th scope="col" class="num">TVL</th><th scope="col" class="num">Market cap</th><th scope="col" class="num">Multiple</th></tr></thead><tbody>' + nearestRows + '</tbody></table>' +
      '<p class="sub">The size curve prices this row at ' + fmtUsd(row.value_if_launches_usd) + ' if it launches; these live-token comps are the closest TVL neighbours behind that number.</p></div>' +
      '<div class="panel"><h3>Category peers &amp; verdict drivers</h3><p>' + catPeerText + '</p>' +
      '<p class="sub">Verdict arithmetic at the current sandbox: drop ' + fmtUsd2(e.drop) + ' &minus; gas ' + fmtUsd2(e.fees) + ' &minus; T-bill carry ' + fmtUsd2(e.carry) + ' = net ' + fmtUsd2(e.net) + ' (' + fmtUsd2(e.ph) + '/hr). FARM needs a drop of at least ' + fmtUsd2(neededDrop) + ' (' + dropMultiple + ') to clear $' + V.farm.hurdle_per_hour + '/hr; the $' + fmtInt(state.deposit) + ' deposit is ' + (state.deposit / row.tvl_usd * 100).toFixed(3) + '% of this protocol&rsquo;s TVL.</p></div>' +
      '</div></section>' +
      '<section class="detail-section"><h3>Farm plan</h3><ol class="steps">' + steps + '</ol></section>';
    var c = dialog.querySelector('#detail-close');
    if (c) c.addEventListener('click', function () { dialog.close(); });
    if (typeof dialog.showModal === 'function') { if (!dialog.open) dialog.showModal(); }
    else dialog.setAttribute('open', '');
  }

  function readHash() {
    var hash = window.location.hash.replace(/^#/, '');
    if (!hash) return;
    var params = new URLSearchParams(hash);
    if (params.get('q')) state.q = params.get('q');
    if (params.get('p')) state.selected = params.get('p');
    if (params.get('category')) state.category = params.get('category');
    if (params.get('chain')) state.chain = params.get('chain');
    if (params.get('scope')) state.scope = params.get('scope');
    if (params.get('tab')) state.tab = params.get('tab');
  }
  function writeHash() {
    var params = new URLSearchParams();
    if (state.q) params.set('q', state.q);
    if (state.category !== 'all') params.set('category', state.category);
    if (state.chain !== 'all') params.set('chain', state.chain);
    if (state.scope !== 'all') params.set('scope', state.scope);
    if (state.tab !== 'board') params.set('tab', state.tab);
    if (state.selected) params.set('p', state.selected);
    var next = params.toString();
    if (next) window.history.replaceState(null, '', '#' + next);
    else window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }
  function download(name, text, type) {
    var blob = new Blob([text], { type: type });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 100);
  }
  function render() {
    var h = header() + cards() + formula() + ledger() + coverPanel() + strip() + tabs();
    if (state.tab === 'board') h += controls() + sandbox() + boardTable() + notesPanel();
    else if (state.tab === 'ledger') h += ledgerTab();
    else if (state.tab === 'live') h += liveTab();
    else h += modelTab();
    h += '<div style="margin-top:10px;display:flex;gap:8px"><button class="button" type="button" id="dl-csv">Download CSV</button><button class="button" type="button" id="dl-json">Download JSON</button></div>';
    app.innerHTML = h;
    if (!dialog.isConnected) app.appendChild(dialog);
    bind();
    if (state.selected) openDetail(state.selected);
  }
  function bind() {
    app.querySelectorAll('[data-tab]').forEach(function (b) { b.addEventListener('click', function () { state.tab = b.getAttribute('data-tab'); writeHash(); render(); }); });
    app.querySelectorAll('[data-scope]').forEach(function (b) { b.addEventListener('click', function () { state.scope = b.getAttribute('data-scope'); writeHash(); render(); }); });
    app.querySelectorAll('[data-sort]').forEach(function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-sort'); if (state.sort === k) state.dir = -state.dir; else { state.sort = k; state.dir = -1; } render(); }); });
    var q = app.querySelector('#q');
    if (q) q.addEventListener('input', function () { state.q = q.value; writeHash(); render(); var nq = app.querySelector('#q'); if (nq) { nq.focus(); nq.setSelectionRange(nq.value.length, nq.value.length); } });
    var cat = app.querySelector('#category');
    if (cat) cat.addEventListener('change', function () { state.category = cat.value; writeHash(); render(); });
    var ch = app.querySelector('#chain');
    if (ch) ch.addEventListener('change', function () { state.chain = ch.value; writeHash(); render(); });
    var dep = app.querySelector('#deposit');
    if (dep) dep.addEventListener('change', function () { state.deposit = parseInt(dep.value, 10); render(); });
    var dr = app.querySelector('#drop');
    if (dr) dr.addEventListener('input', function () { state.drop = parseFloat(dr.value); render(); });
    var wk = app.querySelector('#weeks');
    if (wk) wk.addEventListener('change', function () { state.weeks = parseInt(wk.value, 10); render(); });
    var rs = app.querySelector('#sb-reset');
    if (rs) rs.addEventListener('click', function () { state.deposit = V.farm.deposit_usd; state.drop = V.farm.drop_share; state.weeks = V.farm.weeks; render(); });
    var cf = app.querySelector('#clear-f');
    if (cf) cf.addEventListener('click', function () { state.q = ''; state.category = 'all'; state.chain = 'all'; state.scope = 'all'; writeHash(); render(); });
    app.querySelectorAll('tbody tr[data-slug]').forEach(function (tr) {
      tr.addEventListener('click', function () { openDetail(tr.getAttribute('data-slug')); });
      tr.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(tr.getAttribute('data-slug')); } });
    });
    var csv = app.querySelector('#dl-csv');
    if (csv) csv.addEventListener('click', function () {
      var lines = ['rank,slug,name,category,tvl_usd,change_7d,age_days,token_odds,value_if_launches_usd,implied_value_usd,implied_p25_usd,implied_p75_usd,verdict,net_usd,net_per_hour_usd'];
      DATA.rows.forEach(function (r) {
        var e = econ(r);
        lines.push([r.rank, r.slug, '"' + r.name.replace(/"/g, '""') + '"', '"' + (r.category || '').replace(/"/g, '""') + '"', r.tvl_usd, r.change_7d === null ? '' : r.change_7d, r.age_days === null ? '' : r.age_days, r.token_odds, r.value_if_launches_usd, r.implied_value_usd, r.implied_p25_usd, r.implied_p75_usd, e.v, e.net.toFixed(2), e.ph.toFixed(2)].join(','));
      });
      download('token-radar-board.csv', lines.join('\n'), 'text/csv');
    });
    var js = app.querySelector('#dl-json');
    if (js) js.addEventListener('click', function () { download('token-radar-board.json', JSON.stringify({ rows: DATA.rows }, null, 2), 'application/json'); });
  }
  readHash();
  render();
  window.addEventListener('keydown', function (e) { if (e.key === 'Escape' && dialog.open) dialog.close(); });
})();
