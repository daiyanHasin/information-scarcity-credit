(function () {
  const R = window.RESULTS;
  const SRC = ['EXT', 'BUR', 'PREV', 'BEH'];
  const NAME = { EXT: 'external scores', BUR: 'credit bureau', PREV: 'earlier applications', BEH: 'repayment behaviour' };
  const C = { accent: '#1f3b73', lost: '#c2410c', grey: '#d6d3d1', mid: '#8a8580', ink: '#1c1917', muted: '#78716c', rule: '#e7e5e4' };
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const extName = ds => ds === 'hc' ? 'external scores' : 'tax-registry records';
  const pct = (v, d = 1) => (v * 100).toFixed(d) + '%';
  const svgNS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text) => { const e = document.createElementNS(svgNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; return e; };
  const keyOf = set => ['APP', ...SRC.filter(s => set.has(s))].join('+');
  const label = key => { const p = key.split('+').slice(1); return p.length === 4 ? 'All five sources' : p.length ? 'Form + ' + p.join(' + ') : 'Form only'; };
  const seg = (root, onPick) => $$('button', root).forEach(b => b.addEventListener('click', () => { $$('button', root).forEach(x => x.classList.remove('on')); b.classList.add('on'); onPick(b.dataset.v); }));
  const tgtLabel = (ds, t, i) => ds === 'hc' ? (t * 100).toFixed(0) + '%' : ['Strict', 'Middle', 'Loose'][i] + ' (' + (t * 100).toFixed(2) + '%)';

  /* ---------------- Explorer ---------------- */
  const S = { ds: 'hc', set: new Set(), br: 1 };
  const dots = $('#dots');
  const cols = 25, rows = 8, gx = 600 / cols, gy = 240 / rows;
  const circles = Array.from({ length: 200 }, (_, i) => { const c = el('circle', { cx: (i % cols) * gx + gx / 2, cy: Math.floor(i / cols) * gy + gy / 2, r: Math.min(gx, gy) * 0.34, fill: C.grey, class: 'dot' }); dots.appendChild(c); return c; });

  function buildBr() {
    const box = $('#brSeg'); box.innerHTML = '';
    R[S.ds].targets.forEach((t, i) => { const b = document.createElement('button'); b.dataset.v = i; b.textContent = tgtLabel(S.ds, t, i); if (i === S.br) b.classList.add('on'); box.appendChild(b); });
    seg(box, v => { S.br = +v; render(); });
    $('#brNote').textContent = S.ds === 'hc' ? 'Share of approved loans that may turn out bad.' : 'CRMS targets are set from the calibration weeks’ default rate (3.85%).';
  }

  function render() {
    const D = R[S.ds], t = String(D.targets[S.br]), key = keyOf(S.set), row = D.lattice[key], cell = row.t[t], full = D.lattice['APP+EXT+BUR+PREV+BEH'].t[t];
    $('#oAuc').textContent = row.auc.toFixed(3);
    $('#oGoods').textContent = pct(cell.goods);
    $('#oAe').textContent = pct(cell.ae);
    $('#oBad').textContent = pct(cell.bad, 2);
    const nA = Math.round(cell.goods * 200), nL = Math.round(cell.ae * 200);
    circles.forEach((c, k) => c.setAttribute('fill', k < nA ? C.accent : k < nA + nL ? C.lost : C.grey));
    const per100 = Math.round(cell.ae * 100);
    let s;
    if (S.set.size === 4) s = `With every source, the lender approves ${pct(cell.goods)} of good borrowers at this target. This is the full-information benchmark, so no one is lost to missing data.`;
    else {
      const miss = SRC.filter(x => !S.set.has(x)).map(x => x === 'EXT' ? extName(S.ds) : NAME[x]);
      s = `${label(key)}: the lender approves ${pct(cell.goods)} of good borrowers. About ${per100} in every 100 good borrowers are refused here but would be approved if the lender also had ${miss.join(', ').replace(/, ([^,]*)$/, ' and $1')}. With full information, ${pct(full.goods)} would be approved at the same target bad rate.`;
    }
    $('#oSentence').textContent = s;
    drawLattice();
  }

  function drawLattice() {
    const D = R[S.ds], t = String(D.targets[S.br]), cur = keyOf(S.set);
    const items = Object.keys(D.lattice).map(k => ({ k, ae: D.lattice[k].t[t].ae })).sort((a, b) => b.ae - a.ae);
    const svg = $('#lattice'); svg.innerHTML = '';
    const W = 640, rh = 21, L = 190, H = items.length * rh + 28, mx = Math.max(...items.map(d => d.ae)) || 1;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    items.forEach((d, i) => {
      const y = i * rh + 4, w = (W - L - 60) * d.ae / mx, on = d.k === cur;
      const g = el('g', { class: 'cursor-pointer' });
      g.appendChild(el('rect', { x: 0, y: y - 2, width: W, height: rh, fill: on ? '#f5f5f4' : 'transparent' }));
      g.appendChild(el('text', { x: L - 10, y: y + 12, 'text-anchor': 'end', 'font-size': 12, fill: on ? C.ink : C.muted, 'font-weight': on ? 600 : 400 }, label(d.k)));
      g.appendChild(el('rect', { x: L, y: y + 2, width: Math.max(w, 1), height: rh - 8, fill: on ? C.lost : C.grey }));
      g.appendChild(el('text', { x: L + w + 6, y: y + 12, 'font-size': 11.5, fill: on ? C.ink : C.muted }, pct(d.ae)));
      g.addEventListener('click', () => { S.set = new Set(d.k.split('+').slice(1)); syncBoxes(); render(); });
      svg.appendChild(g);
    });
    svg.appendChild(el('text', { x: L, y: H - 4, 'font-size': 11, fill: C.muted }, 'Avoidable exclusion (share of all good borrowers)'));
  }

  function syncBoxes() { $$('#srcBoxes input[data-s]').forEach(b => { b.checked = S.set.has(b.dataset.s); }); }
  $$('#srcBoxes input[data-s]').forEach(b => b.addEventListener('change', () => { b.checked ? S.set.add(b.dataset.s) : S.set.delete(b.dataset.s); render(); }));
  $$('[data-preset]').forEach(b => b.addEventListener('click', () => { S.set = new Set(b.dataset.preset ? b.dataset.preset.split(',') : []); syncBoxes(); render(); }));
  seg($('#dsSeg'), v => { S.ds = v; $('#extName').textContent = v === 'hc' ? 'External scores' : 'Tax-registry records'; buildBr(); render(); });
  buildBr(); render();

  /* ---------------- Age chart ---------------- */
  const A = { ds: 'hc', tier: 'a0' };
  function drawAge() {
    const svg = $('#ageChart'); svg.innerHTML = '';
    const rows = R[A.ds].incidence.filter(r => r.var === 'AGE_BAND');
    const bands = ['<25', '25-35', '35-50', '50+'], names = { '<25': 'Under 25', '25-35': '25–35', '35-50': '35–50', '50+': 'Over 50' };
    const L = 56, Rr = 620, T = 24, B = 220, ymax = 0.4, y = v => B - (B - T) * v / ymax, bw = (Rr - L) / 4;
    [0, 0.1, 0.2, 0.3, 0.4].forEach(v => { svg.appendChild(el('line', { x1: L, x2: Rr, y1: y(v), y2: y(v), stroke: C.rule })); svg.appendChild(el('text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end', 'font-size': 11, fill: C.muted }, (v * 100) + '%')); });
    bands.forEach((b, i) => {
      const r = rows.find(x => x.g === b); if (!r) return;
      const v = r[A.tier], x = L + i * bw + bw / 2 - 34;
      svg.appendChild(el('rect', { x, y: y(v), width: 68, height: B - y(v), fill: i === 0 ? C.lost : C.accent, class: 'bar' }));
      svg.appendChild(el('text', { x: x + 34, y: y(v) - 6, 'text-anchor': 'middle', 'font-size': 12.5, fill: C.ink, 'font-weight': 600 }, pct(v)));
      svg.appendChild(el('text', { x: x + 34, y: B + 18, 'text-anchor': 'middle', 'font-size': 12, fill: C.ink }, names[b]));
      svg.appendChild(el('text', { x: x + 34, y: B + 34, 'text-anchor': 'middle', 'font-size': 10.5, fill: C.muted }, 'default rate ' + pct(r.rate)));
    });
    const young = rows.find(x => x.g === '<25')[A.tier], old = rows.find(x => x.g === '50+')[A.tier];
    $('#ageNote').textContent = `Under 25 vs over 50: ${pct(young)} vs ${pct(old)} of good borrowers lost (ratio ${(young / old).toFixed(1)}). ` + (A.tier === 'a0' ? 'Add history to see the gap shrink.' : 'With credit history, the gap narrows sharply.');
  }
  seg($('#ageDs'), v => { A.ds = v; drawAge(); });
  seg($('#ageTier'), v => { A.tier = v; drawAge(); });
  drawAge();

  /* ---------------- Guarantee table ---------------- */
  (function () {
    const m = R.hc.mondrian, rowsDef = [['COHORT', 'thick', 'Thick file'], ['COHORT', 'partial', 'Partial file'], ['COHORT', 'natural_thin', 'Natural thin file'], ['AGE_BAND', '<25', 'Under 25 (audit only)'], ['AGE_BAND', '25-35', '25–35 (audit only)']];
    const tb = $('#guarRows');
    rowsDef.forEach(([g, k, n]) => {
      const p = m.find(r => r.grp === g && r.g === k && r.rule === 'pooled'), q = m.find(r => r.grp === g && r.g === k && r.rule !== 'pooled');
      if (!p || !q) return;
      const f = r => `<span class="${r.over ? 'font-semibold text-lost' : ''}">${pct(r.bad, 2)}</span> <span class="text-muted text-xs">${r.ci.replace(/0\.0(\d)(\d\d)/g, (_, a, b) => a + '.' + b)}</span>`;
      tb.insertAdjacentHTML('beforeend', `<tr><td>${n}</td><td>${f(p)}</td><td>${pct(p.goods)}</td><td>${f(q)}</td><td>${pct(q.goods)}</td></tr>`);
    });
  })();

  /* ---------------- Ladder ---------------- */
  const Q1 = [0.1, 0.2, 0.3, 0.5, 0.75, 1.0], Q2 = [0, 0.05, 0.1, 0.2, 0.3, 0.5];
  const Ld = { ds: 'hc' };
  function drawLadder() {
    let i1 = +$('#q1').value, i2 = +$('#q2').value;
    if (Q2[i2] > Q1[i1]) { i2 = Q2.findIndex(v => v > Q1[i1]) - 1; $('#q2').value = i2; }
    const q1 = Q1[i1], q2 = Q2[i2];
    $('#q1v').textContent = Math.round(q1 * 100) + '%'; $('#q2v').textContent = Math.round(q2 * 100) + '%';
    const D = R[Ld.ds], lad = D.ladder, cur = lad.find(r => Math.abs(r[0] - q1) < 1e-9 && Math.abs(r[1] - q2) < 1e-9);
    const near = D.buying['near the cutoff'].map(r => [r[0] * 0.06, r[2]]), evi = D.buying['EVI (ours)'].map(r => [r[0] * 0.06, r[2]]);
    const all = lad.map(r => r[3]).concat(near.map(r => r[1]));
    const lo = Math.floor(Math.min(...all) * 100) / 100, hi = Math.ceil(Math.max(...all) * 100 + 0.5) / 100;
    const svg = $('#ladChart'); svg.innerHTML = '';
    const L = 60, Rr = 620, T = 34, B = 290, x = v => L + (Rr - L) * v / 0.062, y = v => B - (B - T) * (v - lo) / (hi - lo);
    const ticks = 5; for (let k = 0; k <= ticks; k++) { const v = lo + (hi - lo) * k / ticks; svg.appendChild(el('line', { x1: L, x2: Rr, y1: y(v), y2: y(v), stroke: C.rule })); svg.appendChild(el('text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end', 'font-size': 11, fill: C.muted }, (v * 100).toFixed(1) + '%')); }
    [0, 0.01, 0.02, 0.03, 0.04, 0.05, 0.06].forEach(v => svg.appendChild(el('text', { x: x(v), y: B + 18, 'text-anchor': 'middle', 'font-size': 11, fill: C.muted }, v.toFixed(2))));
    svg.appendChild(el('text', { x: (L + Rr) / 2, y: B + 38, 'text-anchor': 'middle', 'font-size': 11.5, fill: C.muted }, 'Query spend per applicant (profit of one good loan = 1)'));
    svg.appendChild(el('text', { x: 14, y: 16, 'font-size': 11.5, fill: C.muted }, 'Good borrowers approved, bad rate held at target'));
    lad.forEach(r => svg.appendChild(el('circle', { cx: x(r[2]), cy: y(r[3]), r: 3.2, fill: C.grey })));
    const line = (pts, col, dash) => svg.appendChild(el('path', { d: pts.map((p, k) => (k ? 'L' : 'M') + x(p[0]).toFixed(1) + ',' + y(p[1]).toFixed(1)).join(' '), fill: 'none', stroke: col, 'stroke-width': 2, 'stroke-dasharray': dash || '' }));
    line(evi, C.mid, '5 4'); line(near, C.accent);
    if (cur) {
      svg.appendChild(el('line', { x1: x(cur[2]), x2: x(cur[2]), y1: y(cur[3]), y2: B, stroke: C.lost, 'stroke-dasharray': '3 3' }));
      svg.appendChild(el('circle', { cx: x(cur[2]), cy: y(cur[3]), r: 6.5, fill: C.lost, stroke: '#fff', 'stroke-width': 2 }));
      $('#lSpend').textContent = cur[2].toFixed(3); $('#lGoods').textContent = pct(cur[3]);
      const interp = pts => { for (let k = 1; k < pts.length; k++) if (pts[k][0] >= cur[2]) { const a = pts[k - 1], b = pts[k], f = (cur[2] - a[0]) / (b[0] - a[0] || 1); return a[1] + f * (b[1] - a[1]); } return pts.at(-1)[1]; };
      const d = interp(near), allFull = near.at(-1)[1];
      $('#lSentence').textContent = `This ladder approves ${pct(cur[3])} of good borrowers for ${cur[2].toFixed(3)} per applicant. Buying full information near the cutoff for the same money approves about ${pct(d)}. Buying everything for everyone approves ${pct(allFull)} at 0.060.`;
    }
  }
  $('#q1').addEventListener('input', drawLadder); $('#q2').addEventListener('input', drawLadder);
  seg($('#ladDs'), v => { Ld.ds = v; drawLadder(); });
  drawLadder();

  /* ---------------- Buying after free data ---------------- */
  const Fr = { ds: 'hc' };
  function drawFree() {
    const D = R[Fr.ds], F = D.free, B = F.buy, svg = $('#freeChart'); svg.innerHTML = '';
    const cap = s => s[0].toUpperCase() + s.slice(1), sg = v => v > 0 ? '+' + v.toFixed(1) : v < 0 ? '\u2212' + Math.abs(v).toFixed(1) : '0.0';
    const items = [['ext', cap(extName(Fr.ds)), C.lost], ['both', cap(extName(Fr.ds)) + ' + bureau report', C.accent], ['bur', 'Bureau report only', C.mid]];
    const all = items.flatMap(i => B[i[0]].line.map(p => p[1])), lo = Math.floor(Math.min(...all) / 10) * 10, hi = Math.ceil(Math.max(...all) / 10) * 10;
    const L = 56, Rr = 620, T = 34, Bt = 280, x = v => L + (Rr - L) * v, y = v => Bt - (Bt - T) * (v - lo) / (hi - lo);
    for (let v = lo; v <= hi; v += 10) { svg.appendChild(el('line', { x1: L, x2: Rr, y1: y(v), y2: y(v), stroke: C.rule })); svg.appendChild(el('text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end', 'font-size': 11, fill: C.muted }, v)); }
    [0, .2, .4, .6, .8, 1].forEach(v => svg.appendChild(el('text', { x: x(v), y: Bt + 18, 'text-anchor': 'middle', 'font-size': 11, fill: C.muted }, Math.round(v * 100) + '%')));
    svg.appendChild(el('text', { x: (L + Rr) / 2, y: Bt + 38, 'text-anchor': 'middle', 'font-size': 11.5, fill: C.muted }, 'Share of applicants queried'));
    svg.appendChild(el('text', { x: 14, y: 16, 'font-size': 11.5, fill: C.muted }, 'Net value per 1,000 applicants'));
    svg.appendChild(el('line', { x1: L, x2: Rr, y1: y(F.none), y2: y(F.none), stroke: C.ink, 'stroke-dasharray': '2 4' }));
    items.forEach(([k, , c]) => {
      svg.appendChild(el('path', { d: B[k].line.map((p, i) => (i ? 'L' : 'M') + x(p[0]).toFixed(1) + ',' + y(p[1]).toFixed(1)).join(' '), fill: 'none', stroke: c, 'stroke-width': 2 }));
      if (B[k].gain > 0) { const m = B[k].line.reduce((a, b) => b[1] > a[1] ? b : a); svg.appendChild(el('circle', { cx: x(m[0]), cy: y(m[1]), r: 5, fill: c, stroke: '#fff', 'stroke-width': 1.5 })); }
    });
    $('#freeExt').textContent = cap(extName(Fr.ds));
    const nm = { A0: 'A0: form only', F0: 'F0: all free data', F1: 'F1: + ' + extName(Fr.ds), F2: 'F2: + bureau report' };
    $('#baseRows').innerHTML = D.base.map(b => `<tr><td>${nm[b.k]}</td><td>${b.auc.toFixed(3)}</td><td>${pct(b.ae)}</td></tr>`).join('');
    $('#freeRows').innerHTML = items.map(([k, n]) => `<tr><td>${n}</td><td>${sg(B[k].gain)}</td><td>${sg(B[k].exact)}</td><td>${B[k].wins} of 9</td></tr>`).join('');
    $('#freeSentence').textContent = Fr.ds === 'hc'
      ? 'Buying still pays on Home Credit. The external scores are the best purchase, bought for the 40% of applicants nearest the cutoff.'
      : 'There is no reliable gain on CRMS. The small gain from the bureau report disappears when every option is compared at exactly the target bad rate.';
  }
  seg($('#freeDs'), v => { Fr.ds = v; drawFree(); });
  drawFree();
})();
