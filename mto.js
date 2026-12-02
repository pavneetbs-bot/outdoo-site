/* outrr — Made to Order (MTO) designs: product page with size + options, and its own checkout.
   The price shown here follows the same rules as the database (_mto_price, migration 133);
   the order is always priced again by the database from the customer's size (134). */
(function () {
  'use strict';
  var rnd = function (x) { return Math.round(+Number(x).toFixed(6)); };   // 150: half-up on the decimal value, same as the database
  var num = function (v) { if (typeof v === 'number') return isFinite(v) ? v : null; var s = String(v == null ? '' : v).trim(); return /^-?\d+(\.\d+)?$/.test(s) ? +s : null; };
  function seatLo(m) { return Math.max(1, num(m && m.min_size) || num(m && m.n && m.n.min) || 1); }   /* 238: seats start at the design's minimum, no maximum */
  var arr = function (v) { return Array.isArray(v) ? v : []; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var rs = function (n) { return '₹' + Math.round(+n || 0).toLocaleString('en-IN'); };
  var UW = function (u) { return u === 'length' ? 'running ft' : u === 'fixed' ? 'piece' : u === 'seat' ? 'seat' : 'sq ft'; };
  var PCT = 50;
  // 206: Made to Order orders under ₹75,000 (all designs + their delivery / installation) are paid in full when ordered — the limit is company_settings.mto_full_below
  var FULLB = 75000;
  (function () { try { var S0 = window.OUTRR_SUPA || {}; if (!S0.url) return; fetch(S0.url + '/rest/v1/rpc/company_public', { method: 'POST', headers: { apikey: S0.anon, 'Content-Type': 'application/json' }, body: '{}' })
    .then(function (r) { return r.json(); }).then(function (j) { if (j && j.mto_full_below != null && isFinite(+j.mto_full_below)) FULLB = +j.mto_full_below; if (j && j.gmaps_key) window.OUTRR_GMK = j.gmaps_key; /* 249 */ }).catch(function () {}); } catch (e) {} })();
  // 249: 🛰 See my roof from above (roofmap.js, loaded on first use)
  function roofMap(o) { if (!window.OUTRR_GMK) return; if (window.outrrRoofMap) return window.outrrRoofMap(o); var sc = document.createElement('script'); sc.src = '/roofmap.js?v=1'; sc.onload = function () { window.outrrRoofMap && window.outrrRoofMap(o); }; document.head.appendChild(sc); }
  window.outrrRoofMapOpen = roofMap;
  function fullPay(total) { return FULLB > 0 && +total > 0 && +total < FULLB; }
  function fullTxt() { return 'under ' + rs(FULLB); }
  // 140: modular panels (privacy screens): running length rounded up to whole ft, fewest standard panels, a post at each joint
  function panelSizes(m) { var out = []; arr(m && m.panels && m.panels.sizes).forEach(function (x) { x = num(x); if (x > 0 && x === Math.floor(x) && out.indexOf(x) < 0) out.push(x); }); return out.sort(function (a, b) { return b - a; }); }
  function panels(m, w) {
    var sz = panelSizes(m); w = num(w);
    if (!sz.length || w == null || w <= 0 || w > 500) return null;
    var W = Math.ceil(w - 1e-9), top = W + sz[0], best = [], pick = [], k, i;
    for (k = 0; k <= top; k++) { best.push(Infinity); pick.push(0); }
    best[0] = 0;
    for (k = 1; k <= top; k++) for (i = 0; i < sz.length; i++) if (sz[i] <= k && best[k - sz[i]] + 1 < best[k]) { best[k] = best[k - sz[i]] + 1; pick[k] = sz[i]; }
    k = W; while (k <= top && best[k] === Infinity) k++;
    if (k > top) return null;
    var ps = []; for (var r = k; r > 0; r -= pick[r]) ps.push(pick[r]);
    ps.sort(function (a, b) { return b - a; });
    return { width: k, panels: ps, count: ps.length, posts: ps.length + 1 };
  }
  function panelsText(p) {
    if (!p) return ''; var c = {}; p.panels.forEach(function (x) { c[x] = (c[x] || 0) + 1; });
    return Object.keys(c).sort(function (a, b) { return b - a; }).map(function (s) { return c[s] + ' × ' + s + ' ft'; }).join(' + ') + ' panels, ' + p.posts + ' posts';
  }

  function missing(m) {
    if (!m || typeof m !== 'object') return ['setup'];
    var u = m.unit, r = [];
    if (u === 'cabin') {   // 156
      if (!m.cabin || typeof m.cabin !== 'object' || !cabin(m.cabin, m.cabin.layout).ok) r.push('cabin');
      var cd = arr(m.make_days); if (!(((num(cd[1]) != null ? num(cd[1]) : num(cd[0])) || 0) > 0)) r.push('days');
      if (m.install && m.install.offered && !arr(m.install.cities).length) r.push('cities');
      if (m.install && m.install.required && !m.install.offered) r.push('install');
      return r;
    }
    if (['area', 'face', 'length', 'fixed', 'seat'].indexOf(u) < 0) return ['pricing'];
    if (u === 'fixed') { if (!arr(m.sizes).length) r.push('sizes'); }
    else {   /* 238: one minimum size instead of size limits + a minimum charge */
      if (!((num(m.min_size) || 0) > 0)) r.push('min');
      if (m.panels && (u !== 'face' || !panelSizes(m).length)) r.push('panels');
    }
    if (!arr(m.materials).some(function (x) { return String(x && x.name || '').trim() && ((num(x.rate) || 0) > 0 || u === 'fixed'); })) r.push('material');
    var md = arr(m.make_days); if (!(((num(md[1]) != null ? num(md[1]) : num(md[0])) || 0) > 0)) r.push('days');
    if (m.install && m.install.offered && !arr(m.install.cities).length) r.push('cities');
    if (m.install && m.install.required && !m.install.offered) r.push('install');   // 148
    if (arr(m.groups).some(function (g) { return !String((g && g.name) || '').trim() || !arr(g.options).some(function (y) { return String((y && y.name) || '').trim(); }); })) r.push('groups');
    return r;
  }
  function pinIn(pin, list) {
    pin = String(pin || '').replace(/\D/g, ''); if (pin.length !== 6) return false;
    var parts = String(list || '').replace(/\s/g, '').split(',');
    for (var i = 0; i < parts.length; i++) {
      var part = parts[i]; if (!part) continue;
      if (part.indexOf('-') >= 0) {
        var ab = part.split('-'), a = ab[0], b = ab[1];
        if (!/^\d{1,6}$/.test(a) || !/^\d{1,6}$/.test(b) || a.length !== b.length) continue;
        var n = +pin.slice(0, a.length); if (n >= +a && n <= +b) return true;
      } else if (/^\d{1,6}$/.test(part) && pin.indexOf(part) === 0) return true;
    }
    return false;
  }

  // 156: "Customise your cabin" — a cabin priced from its layout (same as _mto_cabin in the database)
  var SIDES = ['front', 'right', 'back', 'left'];
  function cabin(c, lay) {
    var isObj = function (v) { return v && typeof v === 'object' && !Array.isArray(v); };
    if (!isObj(c) || !isObj(lay)) return { ok: false, error: 'Lay out your cabin' };
    var dv = function (v, d) { v = num(v); return v == null ? d : v; };
    var Lmin = dv(c.L && c.L.min, 8), Lmax = dv(c.L && c.L.max, 40), Wmin = dv(c.W && c.W.min, 8), Wmax = dv(c.W && c.W.max, 20), bay = dv(c.bay, 4);
    var L = num(lay.L), W = num(lay.W);
    var in12 = function (v) { return v != null && Math.abs(v * 12 - Math.round(v * 12)) <= 0.001; };   /* 394 (owner): feet + inches (= _mto_cabin 261) */
    if (L == null || !in12(L) || L < Lmin || L > Lmax) return { ok: false, error: 'Length must be ' + Lmin + ' to ' + Lmax + ' ft' };
    if (W == null || !in12(W) || W < Wmin || W > Wmax) return { ok: false, error: 'Width must be ' + Wmin + ' to ' + Wmax + ' ft' };
    if (!((num(c.shell) || 0) > 0) || !arr(c.bays).length) return { ok: false, error: 'This design is not ready to order yet' };
    var fl = L * W, pick = function (list, name) { return arr(list).filter(function (x) { return x && x.name === name; })[0] || arr(list)[0] || null; };
    var roof = pick(c.roofs, lay.roof), hgt = pick(c.heights, lay.height), pnl = pick(c.panels, lay.panel), gls = pick(c.glasses, lay.glass), frm = pick(c.frames, lay.frame), sdr = pick(c.sdoors, lay.sdoor);   /* 264: solid door material, per leaf */
    (function () { var hcl = num(lay.hclear); if (hcl >= 6 && hcl <= 12 && hgt) {   /* 271 (owner): clear height ft + in — over 8′ 6″ floor rate + walls grow every 6″ */
      var hs = Math.max(0, Math.ceil((hcl - 8.5) * 2 - 0.000001) / 2), t = Math.round(hcl * 12);
      hgt = { name: (t % 12 ? Math.floor(t / 12) + '′ ' + (t % 12) + '″' : t / 12 + ' ft') + ' clear height', rate: Math.round(40 * hs / 1.5 * 100) / 100, walls_pct: 18 * hs / 1.5, h: hcl }; } })();
    var wra = num(c.win_rate) || 0, wa = 0, wzz = isObj(lay.winsz) ? lay.winsz : {};   /* 270 (owner): a window by its own size, ₹ / sq ft (= _mto_cabin) */
    var ws = 0, nb = 0, nsl = 0, ndr = 0, cnt = {}, walls = {}, si, err = null, sub = lay._sub === '1', cut = null, nopen = 0, ncx = 0;
    if (!sub && lay.cut && ['fl', 'fr', 'bl', 'br'].indexOf(lay.cut.corner) >= 0) {   /* 256 / 362: slant corner cut (= _mto_cabin) — ax / bz in ft (1″), old saves a / b panels */
      var cco = lay.cut.corner, lf9 = /l$/.test(cco), fr9 = /^f/.test(cco), nL = Math.ceil(L / bay), nW = Math.ceil(W / bay), cax, cbz;
      if (lay.cut.ax != null) { cax = Math.round(num(lay.cut.ax) * 12) / 12; cbz = Math.round(num(lay.cut.bz) * 12) / 12; }
      else { var ca = Math.floor(num(lay.cut.a) || 0), cb0 = Math.floor(num(lay.cut.b) || 0); cax = lf9 ? ca * bay : L - (nL - ca) * bay; cbz = fr9 ? cb0 * bay : W - (nW - cb0) * bay; }
      if (!(cax >= 1 && cax <= L - 2 && cbz >= 1 && cbz <= W - 2)) return { ok: false, error: 'Check the size of the cut corner' };
      var ww9 = lay.wing && lay.wing.side; if (ww9 && (ww9 === 'front' && fr9 || ww9 === 'back' && !fr9 || ww9 === 'left' && lf9 || ww9 === 'right' && !lf9)) return { ok: false, error: 'The cut corner can\'t be on the side with the wing' };
      var nfx = lf9 ? Math.floor(cax / bay + 1e-6) : nL - Math.ceil((L - cax) / bay - 1e-6), nfz = fr9 ? Math.floor(cbz / bay + 1e-6) : nW - Math.ceil((W - cbz) / bay - 1e-6);
      fl -= cax * cbz / 2; cut = { corner: cco, ax: cax, bz: cbz, a: nfx, b: nfz, n: Math.ceil(Math.sqrt(cax * cax + cbz * cbz) / bay) };
    }
    var SDS = cut ? SIDES.concat(['cut']) : SIDES;
    for (si = 0; si < SDS.length && !err; si++) {
      var side = SDS[si], n = side === 'cut' ? cut.n : Math.ceil((side === 'front' || side === 'back' ? L : W) / bay), ks = lay.walls && lay.walls[side];
      if (!Array.isArray(ks) || ks.length !== n) return { ok: false, error: 'The ' + side + ' wall needs ' + n + ' bays' };
      var i = 0;
      while (i < n) {
        var k = ks[i], b = arr(c.bays).filter(function (x) { return x && x.key === k; })[0];
        if (!b) return { ok: false, error: 'Choose what goes in bay ' + (i + 1) + ' of the ' + side + ' wall' };
        var sp = Math.max(Math.floor(dv(b.span, 1)), 1);
        if (i + sp > n) return { ok: false, error: b.name + ' does not fit at the end of the ' + side + ' wall' };
        for (var j = 1; j < sp; j++) if (ks[i + j] !== '-') return { ok: false, error: b.name + ' needs ' + sp + ' bays on the ' + side + ' wall' };
        ws += (num(b.price) || 0) + (b.solid ? num(pnl && pnl.extra) || 0 : 0) + (b.glass ? num(gls && gls.extra) || 0 : 0) + (b.glass || b.door ? num(frm && frm.extra) || 0 : 0) + (k === 'door' ? 1 : k === 'pdouble' ? 2 : 0) * (num(sdr && sdr.extra) || 0);
        if (k === 'window' && wra > 0) { var z7 = wzz[side + ':' + i] || []; wa += Math.min(Math.max(dv(z7[0], 2.5), 1), bay * sp - 0.3) * Math.min(Math.max(dv(z7[1], 3.5), 1), 7); }
        cnt[k] = (cnt[k] || 0) + 1; nb += sp; i += sp; if (/^slide/.test(k)) nsl++; if (b.door) ndr++; if (k === 'open') nopen++; if (k === 'cutx') ncx++;
      }
      walls[side] = ks;
    }
    if (ncx !== (cut ? cut.a + cut.b : 0)) return { ok: false, error: 'Check the cut corner walls' };
    if (!sub && nopen !== (lay.wing && typeof lay.wing === 'object' ? Math.floor(num(lay.wing.n) || -1) : 0)) return { ok: false, error: 'Check the wall where the wing joins' };
    var wamt = rnd(ws * (1 + (num(hgt && hgt.walls_pct) || 0) / 100)), samt = rnd(fl * ((num(c.shell) || 0) + (num(roof && roof.rate) || 0) + (num(hgt && hgt.rate) || 0)));
    var summ = arr(c.bays).filter(function (x) { return cnt[x.key]; }).map(function (x) { return x.name + ' × ' + cnt[x.key]; }).join(', ');
    var nm = function (x) { return x ? x.name : null; };
    var lines = [{ name: (c.kind || 'Cabin') + ' shell · ' + fLW(L, W) + ' (' + fl + ' sq ft) · ' + ((roof && roof.name) || 'roof'), amount: samt },
      { name: 'Walls · ' + nb + ' bays: ' + summ, amount: wamt }, { name: 'Spec: ' + [nm(hgt), nm(pnl), nm(gls), nm(frm), cnt.door || cnt.pdouble ? nm(sdr) : null].filter(function (x) { return x != null; }).join(', '), amount: 0 }];
    var total = samt + wamt, items = {}, its = arr(c.items), a2;
    if (wa > 0) { wa = Math.round(wa * 100) / 100; a2 = rnd(wa * wra); lines.push({ name: 'Windows · ' + wa + ' sq ft at ₹' + wra.toLocaleString('en-IN') + ' / sq ft', amount: a2 }); total += a2; }
    // 159: sliding door tracks, full-height doors, rain gutter, pergola projection
    var trk = pick(c.tracks, lay.tracks);
    if (nsl > 0 && (num(trk && trk.extra) || 0) !== 0) { a2 = rnd(nsl * num(trk.extra)); lines.push({ name: 'Sliding doors: ' + trk.name + ' × ' + nsl, amount: a2 }); total += a2; }
    if (lay.full_doors === true && ndr > 0 && (num(c.full_door) || 0) > 0) { a2 = rnd(ndr * num(c.full_door)); lines.push({ name: 'Full-height doors × ' + ndr, amount: a2 }); total += a2; }
    var gsd = SIDES.indexOf(lay.gutter) >= 0 && typeof lay.gutter === 'string' && (num(c.gutter) || 0) > 0 ? lay.gutter : null;
    if (gsd) { var gl = gsd === 'front' || gsd === 'back' ? L : W; a2 = rnd(num(c.gutter) * gl); lines.push({ name: 'Rain gutter + downpipe · slope to the ' + gsd + ' · ' + gl + ' ft', amount: a2 }); total += a2; }
    var pj = null;
    if (isObj(c.proj)) {
      var ps0 = lay.proj && Array.isArray(lay.proj.sides) ? lay.proj.sides : null, psd = ['front', 'right', 'back', 'left'].filter(function (x) { return ps0 && ps0.indexOf(x) >= 0; });
      if (!psd.length && c.proj.required === true && lay._sub !== '1') return { ok: false, error: 'Choose where the pergola projection goes' };
      var lp = lay.proj || {}, pdz = pick(c.proj.designs, lp.design), ptp = pick(c.proj.tops, lp.top), pun = pick(c.proj.unders, lp.under);
      var plen = psd.reduce(function (t, x) { return t + (x === 'front' || x === 'back' ? L : W); }, 0), dep = dv(c.proj.depth, 1.5);
      // 188: where two sides meet (an L) the corner square is built too, and priced like the rest
      var ncor = [['front', 'right'], ['right', 'back'], ['back', 'left'], ['left', 'front']].filter(function (q) { return psd.indexOf(q[0]) >= 0 && psd.indexOf(q[1]) >= 0; }).length;
      if (plen > 0) { var plc0 = plen + ncor * dep; a2 = rnd(plc0 * ((num(c.proj.rate) || 0) + (num(pdz && pdz.extra) || 0)) + (plen * dep + ncor * dep * dep) * ((num(ptp && ptp.rate) || 0) + (num(pun && pun.rate) || 0)));
        lines.push({ name: 'Pergola projection ' + dep + ' ft deep · ' + plen + ' ft (' + psd.join(', ') + ')' + (ncor ? ' + ' + ncor + ' corner' + (ncor > 1 ? 's' : '') : '') + ' · ' + [nm(pdz), nm(ptp), nm(pun)].filter(function (x) { return x != null; }).join(', ') + ' · lights included', amount: a2 }); total += a2; }
      pj = { sides: psd, design: nm(pdz), top: nm(ptp), under: nm(pun) };
      /* 428 (owner): a deck under the projection — factory-made MS frame + 18 mm cement board, its own floor finish (default = the cabin's) */
      if (plen > 0 && isObj(c.proj.deck) && arr(c.floors).length) { var pfl = pick(c.floors, lp.floor || lay.floor), par = Math.round((plen * dep + ncor * dep * dep) * 100) / 100;
        a2 = rnd(par * ((num(c.proj.deck.rate) || 0) + (num(pfl && pfl.rate) || 0))); lines.push({ name: 'Deck under the projection · ' + par + ' sq ft · MS frame + 18 mm cement board · ' + nm(pfl), amount: a2 }); total += a2; pj.floor = nm(pfl); pj.deck = par; }
    }
    // 188: floor finish (always one), wall finish + shade per wall, deck profile light per side
    var flo = arr(c.floors).length ? pick(c.floors, lay.floor) : null;
    if (flo) { a2 = rnd(fl * (num(flo.rate) || 0)); lines.push({ name: 'Floor finish · ' + flo.name, amount: a2 }); total += a2; }
    var Hft = num(hgt && hgt.h) || (/^10/.test((hgt && hgt.name) || '') ? 10 : 8.5), wfin = null;
    if (arr(c.wall_fins).length) {
      wfin = {};
      SIDES.forEach(function (sd) {
        var lw = isObj(lay.wall_fin) && isObj(lay.wall_fin[sd]) ? lay.wall_fin[sd] : {}, f = pick(c.wall_fins, lw.fin), sh = arr(c.shades).length ? pick(c.shades, lw.shade) : null;
        var nsol = 0, ks2 = walls[sd], q = 0; while (q < ks2.length) { var b2 = arr(c.bays).filter(function (x) { return x && x.key === ks2[q]; })[0], sp2 = Math.max(Math.floor(dv(b2.span, 1)), 1); if (b2.solid && !b2.door) nsol += sp2; q += sp2; }
        var area = Math.min(nsol * bay, sd === 'front' || sd === 'back' ? L : W) * Hft, am = rnd(area * (num(f && f.rate) || 0));
        wfin[sd] = { fin: nm(f), shade: nm(sh) };
        if (am) { lines.push({ name: 'Wall finish · ' + sd + ' · ' + f.name + (sh && !/wpc|laminate|wood/i.test(f.name) ? ' (' + sh.name + ')' : '') + ' · ' + area + ' sq ft', amount: am }); total += am; }
      });
    }
    var dls = null;
    if ((num(c.deck_light) || 0) > 0) {
      dls = SIDES.filter(function (x) { return Array.isArray(lay.deck_lights) && lay.deck_lights.indexOf(x) >= 0; });
      var dlen = dls.reduce(function (t0, x) { return t0 + (x === 'front' || x === 'back' ? L : W); }, 0);
      if (dlen) { a2 = rnd(dlen * num(c.deck_light)); lines.push({ name: 'Deck profile light · ' + dlen + ' ft (' + dls.join(', ') + ')', amount: a2 }); total += a2; }
    }
    var ceilT = arr(c.ceilings).length ? pick(c.ceilings, lay.ceiling_type) : null;
    for (var t = 0; t < its.length; t++) {
      var it = its[t];
      if (!isObj(lay.items) || !(it.key in lay.items)) continue;
      var qv = num(lay.items[it.key]);
      if (qv == null || qv < 0 || qv !== Math.floor(qv) || qv > dv(it.max, 100)) return { ok: false, error: 'Check the quantity of ' + String(it.name).toLowerCase() };
      if (qv === 0) continue;
      var ic = it.key === 'ceiling' && ceilT, amt = it.unit === 'floor' ? rnd((ic ? num(ceilT.rate) || 0 : num(it.price) || 0) * fl) : rnd((num(it.price) || 0) * qv);
      lines.push({ name: (ic ? 'False ceiling — ' + ceilT.name + ' with LED (whole floor)' : it.name) + (it.unit === 'floor' ? '' : it.unit === 'rft' ? ' · ' + qv + ' ft' : it.unit === 'wall_sqft' ? ' · ' + qv + ' sq ft' : ' × ' + qv), amount: amt });
      items[it.key] = qv; total += amt;
    }
    // 157: where things sit inside (drag and drop) — kept for the drawing, not priced
    var BX = { x0: 0, x1: L, y0: 0, y1: W }, wg9 = lay.wing; if (!sub && wg9 && typeof wg9 === 'object' && SIDES.indexOf(wg9.side) >= 0) { var hz9 = wg9.side === 'front' || wg9.side === 'back', u09 = (num(wg9.at) || 0) * bay, u19 = Math.min(((num(wg9.at) || 0) + (num(wg9.n) || 2)) * bay, hz9 ? L : W), d9 = num(wg9.d) || 8, wx9 = hz9 ? u09 : wg9.side === 'right' ? L : -d9, wy9 = wg9.side === 'front' ? W : wg9.side === 'back' ? -d9 : W - u19;
      BX = { x0: Math.min(0, wx9), x1: Math.max(L, wx9 + (hz9 ? u19 - u09 : d9)), y0: Math.min(0, wy9), y1: Math.max(W, wy9 + (hz9 ? d9 : u19 - u09)) }; }   /* 256: rooms may stand in the wing */
    var cl = function (v, lo, hi) { return rnd(Math.min(Math.max(dv(v, 0), lo), hi) * 2) / 2; };
    // 188: toilet / WC / pantry can be made bigger (never smaller than standard): w × d ft (before turning); extra area / length priced
    var RM = isObj(c.rooms) ? c.rooms : {}, rx = 0, rxs = [];
    var places = (Array.isArray(lay.places) ? lay.places.slice(0, 40) : []).map(function (pl) {
      var it = pl && typeof pl === 'object' ? arr(c.items).filter(function (x) { return x && x.key === pl.key && (x.unit === 'nos' || x.unit === 'rft'); })[0] : null;
      if (!it) return null;
      var o2 = { key: pl.key, x: cl(pl.x, BX.x0, BX.x1), y: cl(pl.y, BX.y0, BX.y1), rot: num(pl.rot) === 90 ? 90 : 0, len: it.unit === 'rft' ? Math.min(Math.max(rnd(dv(pl.len, 1)), 1), Math.max(L, W)) : null }, r = RM[pl.key];
      if (isObj(r) && num(r.w) && num(r.d)) {
        o2.w = Math.min(Math.max(cl(dv(pl.w, r.w), 0, 99), num(r.w)), Math.max(L, W)); o2.d = Math.min(Math.max(cl(dv(pl.d, r.d), 0, 99), num(r.d)), Math.max(L, W));
        var ex = num(r.rate_rft) ? (o2.w - num(r.w)) * num(r.rate_rft) : (o2.w * o2.d - num(r.w) * num(r.d)) * (num(r.rate) || 0);
        if (ex > 0) { rx += ex; rxs.push(it.name.replace(/ \d.*$/, '').replace(/ —.*$/, '') + ' ' + o2.w + ' × ' + o2.d + ' ft'); }
      }
      return o2;
    }).filter(function (x) { return x; });
    if (rx > 0) { a2 = rnd(rx); lines.push({ name: 'Bigger rooms · ' + rxs.join(', '), amount: a2 }); total += a2; }
    var wout = null, wg = lay.wing;   /* 255: an L / T cabin — the wing is priced like a cabin of its own (= _mto_cabin) */
    if (lay._sub !== '1' && wg && typeof wg === 'object' && SIDES.indexOf(wg.side) >= 0) {
      var cb2 = cabin(c, { L: wg.L, W: wg.W, walls: wg.walls, roof: lay.roof, height: lay.height, hclear: lay.hclear, panel: lay.panel, glass: lay.glass, frame: lay.frame, floor: lay.floor, ceiling_type: lay.ceiling_type, wall_fin: lay.wall_fin, tracks: lay.tracks, full_doors: lay.full_doors, sdoor: lay.sdoor, winsz: (function () { var r = {}, o = isObj(lay.winsz) ? lay.winsz : {}; for (var kk in o) if (kk.indexOf('w_') === 0) r[kk.slice(2)] = o[kk]; return r; })(), items: (num((lay.items || {}).ceiling) || 0) > 0 ? { ceiling: 1 } : {}, _sub: '1' });
      if (!cb2.ok) return { ok: false, error: 'Wing: ' + (cb2.error || 'check it') };
      cb2.lines.forEach(function (x) { if ((num(x.amount) || 0) !== 0 || !/^Spec/.test(x.name)) lines.push({ name: 'Wing · ' + x.name, amount: x.amount }); });
      total += cb2.total; fl += cb2.floor; wout = { side: wg.side, at: Math.max(Math.floor(num(wg.at) || 0), 0), n: Math.floor(num(wg.n) || 2), d: Math.floor(num(wg.d) || 8), shape: wg.shape, L: cb2.L, W: cb2.W, walls: cb2.layout.walls };
    }
    return { ok: true, L: L, W: W, floor: fl, size: L === Math.floor(L) && W === Math.floor(W) ? L + ' × ' + W + ' ft' : fi(L).replace("'-", '′ ').replace('"', '″') + ' × ' + fi(W).replace("'-", '′ ').replace('"', '″'), total: total, lines: lines,
      layout: { L: L, W: W, roof: nm(roof), height: nm(hgt), panel: nm(pnl), glass: nm(gls), frame: nm(frm), sdoor: nm(sdr), walls: walls, items: items, places: places,
        tracks: nm(trk), full_doors: lay.full_doors === true, gutter: gsd, proj: pj,
        floor: nm(flo), wall_fin: wfin, deck_lights: dls, ceiling_type: nm(ceilT), wing: wout, cut: cut ? { corner: cut.corner, ax: cut.ax, bz: cut.bz } : null } };
  }
  window.mtoCabin = cabin; window.mtoCbSync = function (c, l) { cbSync(c, l); return l; };   /* 270: test hook */
  function price(m, o, payPct) {
    o = o || {};
    if (m && m.unit === 'cabin') {   // 156: priced from the layout, then quoted as one piece
      if (missing(m).length) return { ok: false, error: 'This design is not ready to order yet' };
      var cb = cabin(m.cabin, o.layout !== undefined ? o.layout : m.cabin && m.cabin.layout);
      if (!cb.ok) return cb;
      var m2 = {}, o2 = {}, kk; for (kk in m) m2[kk] = m[kk]; for (kk in o) if (kk !== 'groups' && kk !== 'addons' && kk !== 'colour') o2[kk] = o[kk];
      m2.unit = 'fixed'; m2.sizes = [{ label: cb.size, price: cb.total }]; m2.materials = [{ name: 'As configured', rate: 0, colours: [] }]; m2.groups = []; m2.addons = []; m2.min_charge = null; m2.delivery = {};
      var ins0 = m.install || {}, ins2 = {}; for (kk in ins0) ins2[kk] = ins0[kk];
      ins2.cities = arr(ins0.cities).map(function (x) { var y = {}, z; for (z in x) y[z] = x[z]; y.visit = (num(x.visit) || 0) + rnd((num(x.rate) || 0) * cb.floor); y.rate = 0; return y; }); m2.install = ins2;
      o2.size = cb.size; o2.material = 'As configured';
      var q0 = price(m2, o2, payPct); if (!q0.ok) return q0;
      q0.unit = 'cabin'; q0.qty = cb.floor; q0.addons = cb.lines.concat([{ name: 'Layout', amount: 0, layout: cb.layout }]); q0.cabin = { ok: true, L: cb.L, W: cb.W, floor: cb.floor, size: cb.size, total: cb.total };
      return q0;
    }
    if (missing(m).length) return { ok: false, error: 'This design is not ready to order yet' };
    if (m.round && num(o.l) != null) o.w = o.l;   // 199: round designs — one size across
    var pcs = num(o.pcs) == null ? 1 : num(o.pcs), pmax = num(m.pcs && m.pcs.max) == null ? 1 : num(m.pcs.max);   // 199: several pieces of one configuration
    if (pcs !== Math.floor(pcs) || pcs < 1 || pcs > pmax) return { ok: false, error: 'Choose 1 to ' + pmax + ' pieces' };
    var u = m.unit, l = num(o.l), w = num(o.w), h = num(o.h), qty, sz = null, ms = num(m.min_size) || 0, minUsed = false;
    if (u === 'fixed') { sz = arr(m.sizes).filter(function (x) { return x.label === o.size; })[0]; if (!sz) return { ok: false, error: 'Choose a size' }; qty = 1; }
    else if (u === 'seat') { var nn = num(o.n), nlo = Math.max(1, ms || 1); if (nn == null || nn !== Math.floor(nn) || nn < nlo) return { ok: false, error: 'Choose at least ' + nlo + ' seats' }; qty = nn; }
    else {   /* 238 (owner): no size limits — any size above 0; smaller than the minimum size = charged as the minimum */
      if ((u === 'area' || u === 'length') && !(l > 0)) return { ok: false, error: 'Enter the length' };
      if ((u === 'area' || u === 'face') && !(w > 0)) return { ok: false, error: m.panels ? 'Enter the running length' : 'Enter the width' };
      if (u === 'area' && m.hr && h == null) h = num(m.ht);   /* 204: planters — none sent = the design's height */
      if ((u === 'face' && !(h > 0)) || (h != null && !(h > 0))) return { ok: false, error: 'Enter the height' };
      qty = Math.round((u === 'area' ? l * w : u === 'face' ? w * h : l) * 100) / 100;
      if (ms > 0 && qty < ms) { qty = ms; minUsed = true; }
    }
    var pn = u === 'face' && m.panels ? panels(m, w) : null;
    if (u === 'face' && m.panels) { if (!pn) return { ok: false, error: 'Enter the running length' }; qty = Math.round(pn.width * h * 100) / 100; if (ms > 0 && qty < ms) { qty = ms; minUsed = true; } }
    var mat = arr(m.materials).filter(function (x) { return !o.material || x.name === o.material; })[0];
    if (!mat) return { ok: false, error: 'Choose a material' };
    var rate = num(mat.rate) || 0, col = null;
    if (o.colour) { col = arr(mat.colours).filter(function (x) { return x.name === o.colour; })[0]; if (!col) return { ok: false, error: 'Choose a colour' }; rate += num(col.extra) || 0; }
    var own = u === 'fixed' && mat.prices ? num(mat.prices[sz.label]) : null;   // 147: this finish's own price for this size
    var base = u === 'fixed' ? (own != null ? own + rate - (num(mat.rate) || 0) : (num(sz.price) || 0) + rate) : (num(mat.base) || 0) + rnd(qty * rate + (pn ? pn.width * (num(mat.rate_rft) || 0) + pn.posts * h * (num(mat.rate_postft) || 0) + pn.posts * (num(mat.rate_post) || 0) : 0)), minc = ms > 0 ? 0 : num(m.min_charge) || 0;
    if (u === 'area' && m.hr && num(m.ht) > 0 && l > 0 && w > 0) { var hf = (l * w + 2 * (l + w) * h) / (l * w + 2 * (l + w) * num(m.ht)); base = rnd(base * hf); minc = rnd(minc * Math.min(1, hf)); }   // 204
    if (base < minc) { base = minc; minUsed = true; }
    var picked = arr(o.addons), addons = [];
    arr(m.addons).forEach(function (a) { if (picked.indexOf(a.name) >= 0) addons.push({ name: a.name, amount: rnd((num(a.price) || 0) * (a.charge === 'unit' ? qty : 1)) }); });
    var groups = {}, gs = arr(m.groups), gErr = null;   // 148: one choice per group, fixed + per unit, listed with the add-ons
    gs.forEach(function (g) { if (gErr) return; var c2 = arr(g.options).filter(function (y) { return y.name === (o.groups || {})[g.name]; })[0];
      if (!c2) { gErr = 'Choose ' + String(g.name).toLowerCase(); return; }
      addons.push({ name: g.name + ': ' + c2.name, amount: (num(c2.fixed) || 0) + rnd((num(c2.rate) || 0) * qty + (num(c2.rate_w) || 0) * (w || 0) + (num(c2.rate_p) || 0) * 2 * ((l || 0) + (w || 0))), group: g.name }); groups[g.name] = c2.name; });
    if (gErr) return { ok: false, error: gErr };
    if (pcs > 1) { base *= pcs; addons.forEach(function (a) { a.amount *= pcs; }); }   // 199
    var addT = addons.reduce(function (s, a) { return s + a.amount; }, 0), product = base + addT, install = null, instFee = 0;
    if (m.install && m.install.offered) {
      var c = arr(m.install.cities).filter(function (x) { return pinIn(o.pin, x.pins); })[0], req = !!m.install.required;
      install = { offered: true, available: !!c, city: c ? c.name : null, required: req };
      if (c) install.fee = ((num(c.visit) || 0) + rnd((num(c.rate) || 0) * qty)) * pcs;
      if (req && !c && String(o.pin || '') !== '') return { ok: false, error: 'Not available at this pincode yet', install: install };
      if (c && (o.install || req)) instFee = install.fee;
    }
    var D = m.delivery || {}, delivery = null, dlv = 0;
    if ([D.local, D.state, D.india].some(function (v) { return num(v) != null; })) {
      if (['local', 'state', 'india'].indexOf(o.zone) >= 0) {
        var dr = o.zone === 'local' ? (num(D.local) != null ? num(D.local) : num(D.state) != null ? num(D.state) : num(D.india)) : o.zone === 'state' ? (num(D.state) != null ? num(D.state) : num(D.india)) : num(D.india);
        dlv = rnd((dr || 0) * qty) * pcs; delivery = { zone: o.zone, fee: dlv };
      } else delivery = { zone: null, fee: null };
    }
    var payNow = rnd(product * (payPct == null ? 50 : payPct) / 100);
    return { pcs: pcs, h: h, panels: pn, delivery: delivery, delivery_fee: dlv, seats: u === 'seat' ? qty : null, ok: true, unit: u, qty: qty, rate: rate, base: base, min_charge_used: minUsed, material: mat.name, colour: col ? col.name : null, size: sz ? sz.label : null,
      addons: addons, product: product, install: install, install_fee: instFee, total: product + instFee + dlv, pay_now: payNow, before_dispatch: product - payNow + instFee + dlv };
  }
  window.mtoPrice = price;
  // 147: a finish's price at one size (its own price when set, else size price + extra)
  function fixedAt(m, mat, sz) { var own = mat && mat.prices ? num(mat.prices[sz.label]) : null; return own != null ? own : (num(sz.price) || 0) + (num(mat && mat.rate) || 0); }
  // delivery zone from the maker's pincode (the order is priced again by the database, nearby cities included)
  function zoneOf(from, to) {
    if (!/^[1-9][0-9]{5}$/.test(to || '') || !window.locFromPin) return null;
    var a = locFromPin(from), b = locFromPin(to); if (!a || !b) return 'india';   // T-013: a pincode our list doesn't know (or no ships-from) = the all-India rate, like the server — it used to leave the order button on 'Enter your pincode'
    if (a.city && b.city && a.city === b.city) return 'local';
    if (a.state && b.state && a.state === b.state) return 'state';
    return 'india';
  }
  var hasDlv = function (m) { var D = m.delivery || {}; return [D.local, D.state, D.india].some(function (v) { return num(v) != null; }); };

  // ------------------------------------------------------------ styles
  var css = '' +
    '.pdp-mto .qtyrow,.pdp-mto .cashback,.pdp-mto .etamod,.pdp-mto .delvblock,.pdp-mto #vSec,.pdp-mto #setSec,.pdp-mto .acc.rts-only,.pdp-mto #pdHurry,.pdp-mto #pdSize,.pdp-mto .chips .chip.terra,.pdp-mto #pdDlv,.pdp-mto #pdMto,.pdp-mto #pdEtaLine{display:none!important}' +
    '.mfrom{font-size:14px;font-weight:600;color:#6b665c;margin-right:2px}.mto-pcfg .mto-ph{font-size:15px;margin:0 0 4px}.mto-hint{font-size:12.5px;color:#6b665c;margin:0 0 10px}' +
    '.mto-pks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.mto-pk{display:flex;flex-direction:column;gap:5px;font-size:12px;color:#6b665c;font-weight:600}' +
    '.mto-pk select,.mto-pk input,.mto-note textarea{font:inherit;font-size:14px;font-weight:500;color:#2e2e2e;padding:9px 11px;border:1.5px solid var(--line,#E2D6C4);border-radius:10px;min-height:44px;box-sizing:border-box;width:100%;background:#fff}.mto-pk select:focus,.mto-pk input:focus{border-color:#C26445;outline:none}' +
    '.mto-adds{margin-top:12px}.mto-al{display:block;font-size:12px;color:#6b665c;font-weight:600;margin-bottom:2px}.mto-pcfg .mto-chk{font-size:13.5px}.mto-note{margin-top:8px;font-size:13px}.mto-note summary{cursor:pointer;color:#9C4127;font-weight:600;min-height:32px}' +
    '.mto-sum.lt{background:#FBF6EE;color:#2E2E2E;border:1px solid #E2D6C4;margin-top:14px}.mto-sum.lt .rw span:first-child{color:#6b665c}.mto-sum.lt .tt span:first-child{color:#2E2E2E}.mto-sum.lt .tt{border-color:#E2D6C4}.mto-sum.lt .mto-pay div{background:#fff;border:1px solid #E2D6C4;color:#6b665c}.mto-sum.lt .mto-pay b{color:#2E2E2E}.mto-sum.lt .mto-err{color:#9C4127}.mto-sum.lt p a{color:#9C4127!important}.mto-sum.lt p{color:#6b665c!important}' +
    '.mto-stp{margin:0;padding-left:18px;line-height:1.8;font-size:13.5px}.mto-q{font-size:13.5px;margin:0 0 10px;line-height:1.5}' +
    '@media(max-width:560px){.mto-pks{grid-template-columns:1fr}}' +
    '.mto-ov{position:fixed;inset:0;z-index:80;background:#F6F0E6;overflow-y:auto;display:none}.mto-ov.open{display:block}' +
    '.mto-top{position:sticky;top:0;z-index:2;background:#FFFBF5;border-bottom:1px solid #E2D6C4;display:flex;align-items:center;gap:12px;padding:10px 16px}' +
    '.mto-top b{font-size:15px;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mto-x{border:1px solid #D6CBB9;background:transparent;border-radius:999px;min-width:44px;min-height:44px;font-size:18px;cursor:pointer}' +
    '.mto-wrap{max-width:1240px;margin:0 auto;padding:20px 16px 60px;display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:32px;align-items:start}' +
    '.mto-gal .main{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:16px;background:#E4DACB;display:block}' +
    '.mto-th{display:flex;gap:8px;margin-top:10px;overflow-x:auto}.mto-th button{border:2px solid transparent;padding:0;border-radius:10px;background:none;cursor:pointer;flex:0 0 auto}.mto-th button.on{border-color:#C26445}.mto-th img{width:72px;height:56px;object-fit:cover;border-radius:8px;display:block}' +
    '.mto-facts{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:14px}.mto-facts div{background:#FFFBF5;border:1px solid #E2D6C4;border-radius:12px;padding:10px 12px;font-size:13px;color:#6A6258}.mto-facts b{display:block;color:#2E2E2E;font-size:14px;margin-top:2px}' +
    '.mto-badge{display:inline-block;background:#2E2E2E;color:#FBF6EE;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;padding:5px 10px;border-radius:999px}' +
    '.mto-cfg h1{font-size:30px;line-height:1.15;margin:10px 0 4px}.mto-by{color:#6A6258;font-size:14px;margin:0 0 8px}.mto-from{font-size:15px;color:#6A6258;margin:0 0 14px}.mto-from b{font-size:24px;color:#2E2E2E}' +
    '.mto-box{border:1px solid #E2D6C4;background:#FFFBF5;border-radius:14px;padding:14px;margin:0 0 12px}.mto-box h3{font-size:15px;margin:0 0 10px}' +
    '.mto-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.mto-g label,.mto-f{font-size:12px;color:#4A4640;display:flex;flex-direction:column;gap:5px}' +
    '.mto-box input[type=text],.mto-box input[inputmode],.mto-box select,.mto-box textarea{font:inherit;font-size:16px;padding:9px 11px;border:1px solid #CFC3B1;border-radius:10px;min-height:44px;box-sizing:border-box;width:100%;background:#fff}' +
    '.mto-opt{display:flex;gap:10px;align-items:flex-start;border:1px solid #CFC3B1;border-radius:12px;padding:10px 12px;font-size:14px;cursor:pointer;margin-bottom:8px}.mto-opt.on{border:2px solid #C26445}' +
    '.wz-pic-main{height:210px;background:#F3EEE6;border-radius:16px;padding:12px;box-sizing:border-box;margin-bottom:12px}'+
    '.mto-wrap>section{min-width:0}.wz-views{max-width:100%}'+
    '.pdp-cab .pdp-grid>div:first-child>.gal-main,.pdp-cab .pdp-grid>div:first-child>.thumbs{display:none!important}'+
    '.cb-stage{background:#fff;padding:0 0 8px;z-index:6}.cb-stage .wz-3dv{height:min(42vh,420px);border-radius:16px}.cb-stage .cb-pic{height:min(42vh,420px);border-radius:16px;background:#F3EEE6;overflow:auto;position:relative}'+
    '.cb-pic img{width:100%;height:100%;object-fit:contain;display:block}.cb-pic .cb-plan{padding:6px;box-sizing:border-box;height:100%;background:#fff}.cb-plan svg{width:100%!important;height:100%!important}'+
    '.cb-vw{display:flex;gap:5px;margin-top:8px;flex-wrap:wrap}.cb-vw button{flex:1 1 auto;border:1px solid #E2D6C4;background:#fff;border-radius:99px;padding:6px 8px;min-height:34px;font:inherit;font-size:12px;font-weight:600;cursor:pointer;color:#2E2E2E;white-space:nowrap}.cb-vw button.on{background:#2E2E2E;color:#fff;border-color:#2E2E2E}'+
    '.cb-sides{position:absolute;bottom:8px;right:8px;display:flex;gap:4px;z-index:2}.cb-sides button{border:0;background:rgba(255,255,255,.92);border-radius:8px;min-width:34px;min-height:32px;font:inherit;font-size:12px;font-weight:700;cursor:pointer;box-shadow:0 1px 4px rgba(0,0,0,.15)}.cb-sides button.on{background:#C26445;color:#fff}'+
    '.cb-nav{position:absolute;top:50%;transform:translateY(-50%);border:0;background:rgba(255,255,255,.9);width:36px;height:36px;border-radius:50%;font-size:18px;cursor:pointer}'+
    '@media(max-width:899px){.pdp-cab .pdp-grid>div:first-child{display:contents}.cb-stage{position:sticky;top:var(--cbtop,0px);margin:0 -14px;padding:0 14px 8px;box-shadow:0 6px 10px -8px rgba(0,0,0,.25)}.cb-stage .wz-3dv,.cb-stage .cb-pic{height:30vh;min-height:200px}}'+
    '@media(min-width:900px){.pdp-cab .pdp-grid>div:first-child{position:sticky;top:calc(var(--cbtop,96px) + 12px)}}'+
    '.wz-stc{display:flex;gap:6px;overflow-x:auto;margin:0 0 12px;scrollbar-width:none;padding-bottom:2px}.wz-stc button{flex:none;border:1px solid #E2D6C4;background:#fff;border-radius:99px;padding:6px 12px;min-height:34px;font:inherit;font-size:12.5px;cursor:pointer;color:#6A6258}.wz-stc button.dn{color:#2E2E2E;border-color:#C9BBA6}.wz-stc button.on{background:#C26445;border-color:#C26445;color:#fff;font-weight:700}'+
    '.wz-tpl{display:flex;gap:10px;overflow-x:auto;padding-bottom:4px;scrollbar-width:thin}.wz-tpl .wz-card{flex:0 0 132px}'+
    '.cbbar{display:flex;gap:10px;align-items:center;width:100%}.cbbar .cbp{flex:1;text-align:left;background:none;border:0;font:inherit;cursor:pointer;padding:0;color:#2E2E2E}.cbbar .cbp b{display:block;font-size:19px}.cbbar .cbp small{font-size:12px;color:#9C4127;font-weight:600}'+
    '.cbbar .cbn{flex:1.2;background:#2E2E2E;color:#fff;border:0;border-radius:12px;min-height:48px;font:inherit;font-weight:700;font-size:15px;cursor:pointer}.cbbar .cbn[disabled]{background:#9A958C;cursor:not-allowed}'+
    '.cb-sheet{position:fixed;inset:0;z-index:400;background:rgba(0,0,0,.4);display:none;align-items:flex-end;justify-content:center}.cb-sheet.open{display:flex}.cb-sheet>div{background:#fff;width:min(560px,100%);max-height:80vh;overflow:auto;border-radius:18px 18px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom))}'+
    '.cb-sheet .mto-go{display:none}.cb-sheet h4{margin:0 0 10px;font-size:17px;display:flex;justify-content:space-between;align-items:center}.cb-sheet h4 button{border:0;background:#F3EEE6;border-radius:50%;width:36px;height:36px;font-size:16px;cursor:pointer}'+
    'body.pdp-cab-on .ctas>*:not(.cbbar):not(.cbcta){display:none!important}'+
    '#pdp.pdp-mtofull .speccard{display:none}#pdp.pdp-mtofull .acc:has(#pdRevAvg){display:none}'+
    '.mf{margin:44px 0 0;padding-top:26px;border-top:1px solid #E7DDCF}.mf h2{font-size:26px;margin:0 0 4px}.mf-sub{color:#6A6258;margin:0 0 16px;font-size:14px}'+
    '.mf-parts{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:10px}.mf-part{display:flex;gap:12px;align-items:center;background:#fff;border:1px solid #EADFD0;border-radius:12px;padding:8px}'+
    '.mf-pi{flex:none;width:72px;height:72px;border-radius:9px;overflow:hidden;border:0;padding:0;background:#F3EEE6;cursor:zoom-in;display:grid;place-items:center}.mf-pi img{width:100%;height:100%;object-fit:cover;transition:transform .25s}.mf-pi:hover img{transform:scale(1.08)}'+
    '.mf-noimg{cursor:default;font-size:24px;font-weight:800;color:#C26445;background:#FBEDE7}.mf-part b{display:block;font-size:14px;line-height:1.3}.mf-part small{display:block;font-size:12px;color:#6A6258;line-height:1.4;margin-top:2px}.mf-part .mf-br{color:#9C4127;font-weight:600}'+
    '.mf-spec{display:grid;grid-template-columns:1fr 1fr;column-gap:40px;background:#fff;border:1px solid #EADFD0;border-radius:14px;padding:4px 22px}.mf-spec>div{display:flex;justify-content:space-between;gap:16px;border-bottom:1px solid #F0E8DC;padding:11px 0;font-size:14px}.mf-spec span{color:#6A6258;flex:none;max-width:45%}.mf-spec b{font-weight:600;text-align:right}'+
    '.mf-steps{display:grid;grid-template-columns:repeat(5,1fr);gap:12px}.mf-steps>div{background:#fff;border:1px solid #EADFD0;border-radius:14px;padding:16px}.mf-steps i{font-style:normal;display:inline-grid;place-items:center;width:32px;height:32px;border-radius:50%;background:#C26445;color:#fff;font-weight:700}.mf-steps b{display:block;margin:10px 0 3px}.mf-steps small{font-size:13px;color:#6A6258;line-height:1.5}'+
    '.mf-rv{background:#fff;border:1px solid #EADFD0;border-radius:14px;padding:18px 20px}'+
    '.mf-faq{display:grid;grid-template-columns:300px 1fr;gap:36px}.mf-faq aside{background:#2E2E2E;color:#fff;border-radius:16px;padding:22px;align-self:start;position:sticky;top:110px}.mf-faq aside b{font-size:19px;display:block;margin-bottom:6px}.mf-faq aside p{color:#D8D0C4;font-size:14px;line-height:1.6;margin:0}.mf-faq aside button{margin-top:14px;background:#25D366;color:#fff;border:0;border-radius:10px;padding:12px 16px;font:inherit;font-weight:700;cursor:pointer}'+
    '.mf-cat{font-size:12px;font-weight:700;letter-spacing:1px;color:#9C4127;text-transform:uppercase;margin:18px 0 8px}.mf-cat:first-child{margin-top:0}.mf-faq details{background:#fff;border:1px solid #EADFD0;border-radius:12px;margin-bottom:8px;padding:0 18px}'+
    '.mf-faq summary{list-style:none;cursor:pointer;padding:16px 0;font-weight:600;font-size:15.5px;display:flex;justify-content:space-between;gap:12px}.mf-faq summary::-webkit-details-marker{display:none}.mf-faq summary::after{content:"+";font-size:22px;color:#C26445;line-height:1}.mf-faq details[open] summary::after{content:"−"}.mf-faq details p{margin:0 0 16px;color:#4A4640;line-height:1.7;font-size:14.5px}'+
    '@media(max-width:760px){.mf h2{font-size:21px}.mf-parts{grid-template-columns:1fr}.mf-pi{width:60px;height:60px}.mf-spec{grid-template-columns:1fr;padding:4px 14px}.mf-steps{grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:62%;overflow-x:auto;scroll-snap-type:x mandatory;margin:0 -14px;padding:0 14px 4px}.mf-steps>div{scroll-snap-align:start;padding:12px}.mf-faq{grid-template-columns:1fr;gap:16px}.mf-faq aside{position:static;order:2}}'+
    'body.pdp-cab-on:not(.cb-studio) #cbStage,body.pdp-cab-on:not(.cb-studio) #mtoCfg,body.pdp-cab-on:not(.cb-studio) .ctas .cbbar{display:none!important}'+
    'body.pdp-cab-on:not(.cb-studio) .pdp-cab .pdp-grid>div:first-child>.gal-main{display:block!important}body.pdp-cab-on:not(.cb-studio) .pdp-cab .pdp-grid>div:first-child>.thumbs{display:flex!important}'+
    '@media(max-width:899px){body.pdp-cab-on:not(.cb-studio) .pdp-cab .pdp-grid>div:first-child{display:block}}'+
    '.cbcta{display:flex;flex-direction:column;gap:10px;width:100%}.cbcta button{min-height:52px;border-radius:12px;font:inherit;font-weight:700;font-size:16px;cursor:pointer;width:100%}'+
    '.cbc-main{background:#C26445;color:#fff;border:0;box-shadow:0 6px 18px -6px rgba(194,100,69,.65);animation:cbpulse 2.4s ease-in-out 3}.cbc-main:hover{background:#A84F33}.cbc-sec{background:#fff;color:#2E2E2E;border:1.5px solid #2E2E2E}'+
    '@keyframes cbpulse{0%,100%{box-shadow:0 6px 18px -6px rgba(194,100,69,.65)}50%{box-shadow:0 0 0 6px rgba(194,100,69,.18)}}'+
    '.cb-avg{position:fixed;inset:0;z-index:960;background:rgba(0,0,0,.45);display:none;align-items:center;justify-content:center;padding:14px}.cb-avg.open{display:flex}'+
    '.cb-avgb{background:#fff;border-radius:18px;width:min(980px,100%);max-height:92vh;overflow:auto;padding:18px}.cb-avgb h4{margin:0;font-size:20px;display:flex;justify-content:space-between;align-items:center}.cb-avgb h4 button{border:0;background:#F3EEE6;border-radius:50%;width:38px;height:38px;font-size:16px;cursor:pointer}'+
    '.cb-avgs{font-size:13px;color:#6A6258;margin:4px 0 14px}.cb-avgg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.cb-avgc{border:1px solid #E2D6C4;border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:4px;background:#FFFBF5}.cb-avgc.on{border:2px solid #C26445}'+
    '.cb-avgc img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:10px;margin-bottom:6px}.cb-avgc>b{font-size:16px}.cb-avgc>small{color:#6A6258;font-size:12px}.cb-avgp{display:flex;align-items:baseline;gap:8px;margin-top:6px}.cb-avgp span{font-size:12px;color:#6A6258}.cb-avgp b{font-size:24px}'+
    '.cb-avgr{font-size:12px;color:#4A4640}.cb-avgc button{margin-top:auto;background:#2E2E2E;color:#fff;border:0;border-radius:10px;min-height:44px;font:inherit;font-weight:700;font-size:13.5px;cursor:pointer;margin-top:10px}.cb-avgc.on button{background:#C26445}'+
    '@media(max-width:760px){.cb-avg{align-items:flex-end;padding:0}.cb-avgb{border-radius:18px 18px 0 0;max-height:88vh}.cb-avgg{grid-template-columns:1fr}.cb-avgc{display:grid;grid-template-columns:110px 1fr;column-gap:12px}.cb-avgc img{grid-row:span 5;margin:0;height:100%;aspect-ratio:auto}.cb-avgc button{grid-column:1/-1}}'+
    '.cbs-ov{position:fixed;inset:0;z-index:900;background:#F6F1E9;display:none}.cbs-ov.open{display:block}'+
    '.cbs-hd{height:56px;display:flex;align-items:center;gap:10px;padding:0 12px;background:#fff;border-bottom:1px solid #E7DDCF;box-sizing:border-box}.cbs-hd>div{flex:1;min-width:0;text-align:center}.cbs-hd b{display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cbs-hd small{font-size:12px;color:#9C4127;font-weight:600}'+
    '.cbs-x{border:0;background:#F3EEE6;border-radius:50%;width:40px;height:40px;font-size:18px;cursor:pointer;flex:none}.cbs-sp{flex:none;border:1px solid #C26445;background:#FBF1EC;color:#9C4127;border-radius:999px;padding:8px 12px;font:600 13px/1 inherit;cursor:pointer;white-space:nowrap}.wz-pmi{font-size:18px!important}.wz-hin{width:72px;text-align:center;font:600 15px/1 inherit;padding:8px 4px;border:1px solid #CFC4B4;border-radius:8px;background:#fff}.wz-hv{min-width:56px;text-align:center;font-size:15px}.wz-win{border:1px solid #E7DDCF;border-radius:12px;padding:10px;margin-top:8px;background:#FCFAF6}.wz-wh{display:flex;align-items:center;gap:8px;margin-bottom:6px}.wz-wh>span:first-of-type{flex:1;font-size:12px;color:#6A6258}.wz-wg{display:grid;gap:6px}.wz-wz{display:flex;align-items:center;justify-content:space-between;gap:8px}.wz-wz small{font-size:12.5px;color:#4A4640}'+
    'body.cb-studio{overflow:hidden;--cbsh:60px;--cbsp:214px;--cbs3d:calc(100vh - var(--cbsh) - var(--cbsp))}body.cb-studio.cbs-big{--cbsp:0px}'+
    '.cbs-hd{height:var(--cbsh)!important}.cbs-tt{flex:0 0 auto!important;text-align:left!important;max-width:220px}.cbs-st{flex:1;min-width:0;display:flex;justify-content:center}.cbs-st .wz-stc{margin:0;padding:0}'+
    'body.cb-studio #cbStage{position:fixed!important;top:var(--cbsh)!important;left:0;right:0;height:var(--cbs3d);margin:0!important;padding:8px 12px!important;box-shadow:none!important;background:transparent!important;z-index:901;box-sizing:border-box;display:flex;flex-direction:column}'+
    '.cbs-v{position:relative;flex:1;min-height:0;width:100%;margin:0 auto}.cbs-v .wz-3dv{height:100%!important;border-radius:16px}.cbs-v .wz-3dv>svg{padding:24px}'+
    '.cbs-z button[disabled]{opacity:.35;cursor:default}.cbs-z{position:absolute;right:10px;top:10px;display:flex;flex-direction:column;gap:6px;z-index:2}.cbs-z button{border:0;background:rgba(255,255,255,.95);width:40px;height:40px;border-radius:10px;font-size:19px;font-weight:700;cursor:pointer;box-shadow:0 1px 5px rgba(0,0,0,.18)}.cbs-z button.on{background:#C26445;color:#fff}'+
    '.cbs-hint{position:absolute;left:50%;transform:translateX(-50%);bottom:10px;margin:0;font-size:11.5px;color:#fff;background:rgba(46,46,46,.62);padding:4px 10px;border-radius:99px;pointer-events:none;white-space:nowrap;max-width:94%;overflow:hidden;text-overflow:ellipsis}'+
    '.cbs-ed{position:absolute;left:10px;right:60px;bottom:10px;z-index:2;background:rgba(255,255,255,.93);border-radius:12px;padding:6px 8px;box-shadow:0 2px 10px rgba(0,0,0,.15)}.cbs-ed .cb-ed{margin:0}'+
    'body.cb-studio #mtoCfg{position:fixed!important;left:0;right:0;bottom:0;height:var(--cbsp);overflow:hidden;z-index:901;margin:0!important;border:0!important;border-top:1px solid #E7DDCF!important;border-radius:0!important;background:#fff!important;padding:14px 300px 14px 20px!important;box-sizing:border-box;display:flex;gap:22px}'+
    'body.cb-studio.cbs-big #mtoCfg{display:none!important}'+
    '.cbs-t{flex:0 0 210px}.cbs-t .wz-h{font-size:18px}.cbs-t .wz-sub{font-size:12.5px;margin:4px 0 0}'+
    '.cbs-o{flex:1;min-width:0;height:100%;overflow-x:auto;overflow-y:hidden;display:flex;flex-direction:column;flex-wrap:wrap;align-content:flex-start;column-gap:26px;scrollbar-width:thin}'+
    '.cbs-o>*{flex:none;max-width:560px}.cbs-g{margin:0 0 6px}.cbs-g .wz-lbl{margin:0 0 6px!important}.cbs-o .wz-lbl{margin:0 0 6px;font-size:12px}.cbs-o .wz-lbl:not(:first-child){margin-top:8px}'+
    '.cbs-o .wz-cards{display:flex;gap:8px;overflow:visible;max-width:none}.cbs-o .wz-card{flex:0 0 128px;min-height:0;padding:7px}.cbs-o .wz-card .wz-pic{height:54px}.cbs-o .wz-card b{font-size:13px}.cbs-o .wz-card small{font-size:11px}'+
    '.cbs-o .wz-row{width:330px;box-sizing:border-box;margin:0 0 8px;padding:8px 12px}.cbs-o .wz-note{width:330px;box-sizing:border-box;margin:0 0 8px;font-size:12px;padding:8px 10px}.cbs-o .wz-tabs{margin:0 0 6px}.cbs-o .wz-tpl{max-width:560px}'+
    '.cb-shp button{display:flex;flex-direction:column;align-items:center;gap:2px;flex:1;padding:6px 4px}.cb-shp svg{display:block}'+
    '.cbs-o .wz-cards:has(>:nth-child(4)){display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));overflow:visible!important}.cbs-o .wz-cards:has(>:nth-child(4))>.wz-card{min-width:0;width:auto}'+
    '.cbs-o .wz-sum{width:380px;margin:0}.cbs-o .wz-elev{width:420px}.cbs-o .wz-dims{display:none}'+
    'body.cb-studio .ctas .cbbar{position:fixed;right:0;bottom:0;width:280px;height:var(--cbsp);z-index:902;background:#FBF7F1;border-left:1px solid #E7DDCF;padding:16px;box-sizing:border-box;display:grid;grid-template-columns:auto auto 1fr;grid-template-rows:1fr auto;gap:10px;align-items:end}body.cb-studio .ctas .cbbar .cbb{grid-row:2}body.cb-studio .ctas .cbbar .cbb:first-child{grid-column:1}'+
    'body.cb-studio .ctas .cbbar .cbp{grid-column:1/-1;grid-row:1;align-self:start}body.cb-studio .ctas .cbbar .cbp b{font-size:24px}body.cb-studio .ctas .cbbar .cbn{grid-column:3;grid-row:2;min-height:50px}body.cb-studio .ctas .cbbar .cbn:first-child,body.cb-studio .ctas .cbbar .cbp:first-child+.cbn{grid-column:1/-1}'+
    'body.cb-studio.cbs-big .ctas .cbbar{height:auto;width:auto;left:auto;top:auto;bottom:14px;right:14px;border-radius:14px;border:1px solid #E7DDCF;grid-template-rows:auto;grid-template-columns:auto auto auto;align-items:center}body.cb-studio.cbs-big .ctas .cbbar .cbp{grid-column:auto}body.cb-studio.cbs-big .ctas .cbbar .cbn{grid-column:auto}body.cb-studio.cbs-big .ctas .cbbar .cbn,body.cb-studio.cbs-big .ctas .cbbar .cbp,body.cb-studio.cbs-big .ctas .cbbar .cbb{grid-row:auto}'+
    '.cbbar .cbb{flex:none;width:48px;min-height:48px;border:1.5px solid #2E2E2E;background:#fff;border-radius:12px;font-size:18px;cursor:pointer}'+
    '.cbbar .cb-bk,.cbbar .cb-svp{width:auto;padding:0 14px;font-size:13px;font-weight:600;white-space:nowrap}.cbbar .cb-svp{border-color:#C26445;color:#C26445}.ds-ft .ds-svp{color:#C26445!important;border-color:#C26445!important;white-space:nowrap}'+   /* 388 */
    '@media(max-width:899px){body.cb-studio:has(#cbsSteps:empty){--cbsh:56px}body.cb-studio:has(#cbsSteps:empty) .cbs-st{display:none}body.cb-studio:has(#cbsSteps:empty) .cbs-tt{text-align:left!important}}' + /* 390: no step chips → one row, like the other designers */
    '@media(max-width:899px){body.cb-studio{--cbsh:96px;--cbsp:auto;--cbs3d:52vh;--cbs3d:52dvh}.cbs-hd{flex-wrap:wrap;align-content:center;row-gap:6px;padding:6px 10px!important}.cbs-tt{flex:1!important;max-width:none;text-align:center!important}.cbs-st{order:3;flex:0 0 100%!important;justify-content:flex-start!important;overflow-x:auto}.cbs-x{width:36px;height:36px}'+
    'body.cb-studio #mtoCfg{top:calc(var(--cbsh) + var(--cbs3d));bottom:74px;height:auto;display:block;overflow:auto;padding:10px 14px 14px!important}.cbs-o{display:block;height:auto;overflow:visible}.cbs-o>*{max-width:none}.cbs-o .wz-cards{overflow-x:auto;padding-bottom:4px}.cbs-o .wz-row,.cbs-o .wz-note,.cbs-o .wz-sum,.cbs-o .wz-elev{width:auto}.cbs-t{margin-bottom:8px}'+
    'body.cb-studio .ctas .cbbar{left:0;width:auto;height:auto;min-height:74px;border-left:0;border-top:1px solid #E7DDCF;display:flex;padding:10px 14px calc(10px + env(safe-area-inset-bottom))}body.cb-studio.cbs-big .ctas .cbbar{left:0;right:0;bottom:0;border-radius:0}'+
    '.cbs-hint{white-space:normal;text-align:center;font-size:10.5px;width:86%;line-height:1.3}.cbs-ed{right:56px}'+
    /* 313: the options are a sheet over the 3D with a handle, like the other studios */
    'body.cb-studio{--cbs3d:58dvh}body.cb-studio .ctas{z-index:903!important}'+
    '.cbs-z{max-height:calc(100% - 78px);flex-wrap:wrap-reverse;align-content:flex-start}.cbs-z button{width:36px;height:36px;font-size:17px}'+
    /* 313e (owner: "pergola / planner jaisa smooth"): same build as the pergola studio — one scroller #cbsBd (header → footer), the 3D sticky at its top,
       the options below it; a swipe on the options scrolls the whole thing natively, the white sheet sliding up over the 3D */
    '#cbsBd{position:fixed;top:var(--cbsh);left:0;right:0;bottom:74px;overflow-y:auto;overflow-x:hidden;z-index:901;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;background:#F4EFE7}'+
    '#cbsBd #cbStage{position:sticky!important;top:0!important;left:auto;right:auto;width:100%;height:var(--cbs3d)!important;z-index:1}'+
    '#cbsBd #mtoCfg{position:relative!important;top:auto!important;bottom:auto!important;left:auto!important;right:auto!important;width:auto!important;height:auto!important;overflow:visible!important;z-index:2;margin:-14px 0 0!important;background:#fff!important;border:0!important;border-top:1px solid #E2D6C4!important;border-radius:18px 18px 0 0!important;box-shadow:0 -6px 18px rgba(0,0,0,.08)!important;padding:0 14px 44px!important;min-height:calc(100% - var(--cbs3d) + 14px);box-sizing:border-box}'+
    '#cbsBd #mtoCfg .ds-hdl{display:flex;position:relative;margin:0 -14px 4px;width:calc(100% + 28px)}}'+
    'body.cb-studio .cb-sheet{z-index:950}body.cb-studio .cb-avg{z-index:960}'+
    'body.cb-studio .pdp-cab .pdp-grid>div:first-child{position:static!important}body.cb-studio .ctas{z-index:902!important}body.cb-studio .ctas{background:none!important;box-shadow:none!important;border:0!important;padding:0!important}body.cb-studio .ctas .cbcta{display:none!important}body.cb-studio #nearPill,body.cb-studio .wafab{display:none!important}'+
    'body.cb-studio .pdp-info{position:static!important;top:auto!important}'+   /* a sticky column makes its own layer and hid the options under the studio */
    'body.cb-studio #cbStage{padding:0!important;background:#E9E6E1!important}body.cb-studio .cbs-v .wz-3dv{border-radius:0!important}' + /* 390: the 3D runs edge to edge, like the other designers + planner */
    '@media(min-width:900px){body.cb-studio{--cbsw:400px}body.cb-studio #cbStage{right:var(--cbsw);height:calc(100vh - var(--cbsh));padding:0!important}body.cb-studio.cbs-big #cbStage{right:0}'+
    'body.cb-studio #mtoCfg{top:var(--cbsh);left:auto!important;right:0;width:var(--cbsw);bottom:116px;height:auto;display:block;overflow-y:auto;padding:16px 18px!important;border-top:0!important;border-left:1px solid #E7DDCF!important}'+
    '.cbs-t{margin:0 0 12px}.cbs-o{display:block;height:auto;overflow:visible}.cbs-o>*{max-width:none}.cbs-o .wz-cards{flex-wrap:wrap}.cbs-o .wz-card{flex:1 1 150px}.cbs-o .wz-row,.cbs-o .wz-note,.cbs-o .wz-sum,.cbs-o .wz-elev{width:auto}'+
    'body.cb-studio:not(.cbs-big) .ctas .cbbar{width:var(--cbsw);height:116px;border-top:1px solid #E7DDCF}}'+   /* desktop: big model on the left, every choice in a panel on the right (like the pergola studio) */
    '.cb-mv3{position:absolute;left:50%;bottom:58px;transform:translateX(-50%);z-index:3;display:flex;align-items:center;gap:8px;background:#fff;border-radius:99px;padding:5px 6px 5px 14px;box-shadow:0 4px 16px rgba(0,0,0,.18);font-size:13px;white-space:nowrap}.cb-mv3 span{color:#6B645A;font-size:12px}.cb-mv3 button{border:1px solid #D9D2C6;background:#fff;border-radius:99px;padding:7px 12px;font:inherit;font-size:13px;cursor:pointer}.cb-mv3 button.ok{background:#2E2E2E;color:#fff;border-color:#2E2E2E}' +
    '.cb-ov{position:absolute;top:8px;left:8px;display:flex;gap:6px;z-index:2}.cb-ov button{border:0;background:rgba(255,255,255,.92);border-radius:99px;padding:6px 11px;min-height:32px;font:inherit;font-size:12px;font-weight:600;cursor:pointer;box-shadow:0 1px 4px rgba(0,0,0,.15)}'+
    '.cb-fn{position:absolute;left:10px;bottom:8px;font-size:10.5px;color:#fff;background:rgba(46,46,46,.6);padding:3px 8px;border-radius:99px;pointer-events:none}'+
    '.cb-hint{font-size:12px;color:#6A6258;margin:8px 2px 0}.cb-ed{display:flex;gap:6px;overflow-x:auto;margin-top:8px;align-items:center;padding-bottom:2px;scrollbar-width:none}'+
    '.cb-ed .cb-et{flex:none;font-size:12px;font-weight:700;color:#9C4127;padding-right:2px}.cb-ed button{flex:none;border:1px solid #E2D6C4;background:#fff;border-radius:10px;padding:6px 10px;min-height:36px;font:inherit;font-size:12.5px;cursor:pointer;color:#2E2E2E}'+
    '.cb-ed button small{color:#6A6258;font-size:11px}.cb-ed button.on{border-color:#C26445;background:#FBEDE7;font-weight:700}.cb-ed button.dn{background:#2E2E2E;color:#fff;border-color:#2E2E2E}.cb-ed button[disabled]{opacity:.4}'+
    '.wz-3d{position:sticky;top:52px;z-index:3;background:#FFFBF5;padding-bottom:8px;margin:0 -2px 10px}.wz-3dv{height:260px;background:#F3EEE6;border-radius:16px;overflow:hidden;position:relative}.wz-3dv>svg{padding:12px;box-sizing:border-box}'+
    '.wz-views{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-top:8px}.wz-views button{border:1px solid #E2D6C4;background:#fff;border-radius:99px;padding:5px 4px;min-height:36px;font:inherit;font-size:12.5px;cursor:pointer;color:#2E2E2E}.wz-views button.on{background:#2E2E2E;color:#fff;border-color:#2E2E2E}'+
    '.wz-hint{position:absolute;left:10px;bottom:8px;font-size:11px;color:#6A6258;background:rgba(255,251,245,.85);padding:3px 8px;border-radius:99px;pointer-events:none}'+
    '.wz-dims{background:#fff;border:1px solid #E2D6C4;border-radius:12px;padding:6px;margin-top:12px}.wz-dims h5{font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#6A6258;margin:6px 6px 2px}'+
    '.wz-stp{display:flex;align-items:center;gap:8px}.wz-stp input{width:72px!important;text-align:center;min-height:40px!important}.wz-note{background:#EEF3EA;border:1px solid #CBD8C2;border-radius:12px;padding:10px 12px;font-size:13px;color:#33402B;margin:10px 0}'+
    '.wz-steps{display:flex;gap:5px;margin:0 0 12px}.wz-steps button{flex:1;height:6px;border:0;border-radius:3px;background:#E6DED2;padding:0;cursor:pointer}.wz-steps button.on{background:#C26445}'+
    '.wz-h{font-size:19px;font-weight:800;margin:0}.wz-sub{font-size:13px;color:#6A6258;margin:2px 0 12px}.wz-lbl{font-size:13px;font-weight:700;margin:14px 0 8px}'+
    '.wz-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.wz-card{border:1px solid #E2D6C4;background:#fff;border-radius:14px;padding:10px;text-align:center;font:inherit;color:#2E2E2E;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;min-height:64px}'+
    '.wz-card.on{border:2px solid #C26445;background:#FBEDE7}.wz-card[disabled]{opacity:.45;cursor:not-allowed}.wz-card b{font-size:14px}.wz-card small{font-size:12px;color:#6A6258}.wz-pic{display:block;width:100%;height:70px;margin-bottom:4px}'+
    '.wz-row{display:flex;align-items:center;gap:10px;background:#fff;border:1px solid #E2D6C4;border-radius:14px;padding:12px;margin-bottom:10px;cursor:pointer}.wz-row>span:first-child{flex:1;display:flex;flex-direction:column}.wz-row small{font-size:12px;color:#6A6258}.wz-pr{font-size:12.5px;color:#6A6258;white-space:nowrap}'+
    '.wz-sw{appearance:none;-webkit-appearance:none;width:48px;height:28px;border-radius:99px;background:#D9D4CB;position:relative;cursor:pointer;flex:none;margin:0;transition:background .15s}.wz-sw:checked{background:#C26445}.wz-sw::after{content:"";position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;transition:left .15s}.wz-sw:checked::after{left:23px}'+
    '.ts-h{margin:16px 0 8px;font-size:13px;font-weight:700;color:#2E2E2E}.ts-h span{font-weight:400;color:#7A7268;font-size:12px}.ts-lb{margin:0 0 6px;font-size:12px;color:#6A6258}.ts-big{margin:2px 0 4px!important}.ts-big button{padding:10px 16px!important;font-size:14px!important}.ts-sm button{padding:5px 10px!important;font-size:12px!important}.ts-add{margin-top:6px!important}.ts-add button{border-style:dashed!important}'+
    '.ts-qh{display:flex;align-items:center;gap:10px;margin:0 0 10px;font-size:11.5px;color:#7A7268;font-weight:600}.ts-qh i{display:flex;gap:4px;flex:1}.ts-qh i b{width:18px;height:4px;border-radius:2px;background:#E2D6C4}.ts-qh i b.on{background:#C26445}.ts-qh i b.dn{background:#B9C4AE}.ts-qh .ts-back{margin:0}.ts-col{flex-direction:column;align-items:stretch}.ts-col button,.ts-big button{text-align:left!important;padding:12px 14px!important;font-size:14px!important}' +
    '.cq-one>.wz-lbl:first-child{font-size:16px!important;font-weight:700!important;color:#2E2E2E!important;margin-top:4px!important}' +
    '.ts-tpls{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:12px 0 0}.ts-tpl{display:flex;flex-direction:column;align-items:center;gap:2px;border:1.5px solid #E2D6C4;background:#fff;border-radius:12px;padding:8px 6px;cursor:pointer;font-family:inherit;text-align:center}.ts-tpl svg{max-width:100%;height:auto}.ts-tpl b{font-size:12.5px;color:#2E2E2E}.ts-tpl small{font-size:11px;color:#7A7268}.ts-tpl.on{border-color:#C26445;box-shadow:0 0 0 2px #C2644533;background:#FFF8F3}' +
    '.ts-q{font-size:12.5px;color:#6A6258;margin:12px 0 8px}.ts-full{display:block;width:100%;text-align:left;border:1px dashed #C9B9A2;background:#FFFCF8;border-radius:12px;padding:10px 12px;font:700 13px inherit;font-family:inherit;color:#2E2E2E;cursor:pointer}.ts-full small{display:block;font-weight:500;font-size:11.5px;color:#7A7268;margin-top:2px}.ts-back{border:0;background:none;color:#8a3a1f;font:700 12.5px inherit;font-family:inherit;cursor:pointer;padding:0;margin:6px 0 2px}' +
    '.ts-lk{border:1px solid #D9CDBB;background:#fff;border-radius:999px;padding:4px 10px;font:600 11.5px inherit;font-family:inherit;cursor:pointer;margin-right:6px;color:#4A4640}.ts-lk.on{background:#2E2E2E;border-color:#2E2E2E;color:#fff}' +
    '.ts-row{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;margin:8px 0}.ts-n{display:flex;flex-direction:column;font-size:11px;color:#6A6258;gap:3px;position:relative}.ts-n input{width:80px;height:38px;border:1px solid #D9CDBB;border-radius:10px;padding:0 24px 0 10px;font:600 14px Inter,sans-serif;box-sizing:border-box}.ts-n i{position:absolute;right:9px;bottom:11px;font-style:normal;font-size:12px;color:#8A8276}.ts-x{width:32px;height:32px;border-radius:8px;border:1px solid #E2D6C4;background:#fff;cursor:pointer;flex:none}.ts-c{height:38px;padding:0 12px;border-radius:10px;border:1px solid #2E2E2E;background:#fff;font-weight:600;font-size:12.5px;cursor:pointer}'+
    '.ts-blk{border:1px solid #E7DDCF;border-radius:12px;padding:10px 12px;margin:0 0 8px;background:#FFFCF8}.ts-bh{display:flex;align-items:center;justify-content:space-between;margin:0 0 6px}.ts-bh b{font-size:13.5px}.ts-ck{display:flex;gap:6px;align-items:center;font-size:12.5px;color:#4A4640}'+
    '.wz-more{border:1px solid #E2D6C4;border-radius:12px;padding:8px;margin:6px 0;background:#FBF8F3}.wz-more .wz-tabs{margin:4px 0}.wz-x{margin-left:auto;color:#B3261E!important}' +
    '.wz-pm{width:40px;height:40px;border-radius:50%;border:1px solid #C9BBA6;background:#fff;font-size:20px;cursor:pointer}.wz-tabs{display:flex;gap:8px;flex-wrap:wrap}.wz-tabs button,.wz-chip{border:1px solid #E2D6C4;background:#fff;border-radius:99px;padding:8px 14px;min-height:40px;font:inherit;font-size:13px;cursor:pointer}.wz-tabs button.on{border:2px solid #C26445;font-weight:700}'+
    '.wz-sw-col{width:46px;height:46px;border-radius:50%;border:1px solid #BBB;cursor:pointer}.wz-sw-col.on{outline:3px solid #C26445;outline-offset:2px}.wz-elev{background:#fff;border:1px solid #E2D6C4;border-radius:12px;padding:10px;margin-top:10px}'+
    '.wz-nav{display:flex;justify-content:space-between;align-items:center;margin-top:16px;gap:10px}.wz-next{background:#2E2E2E;color:#fff;border:0;border-radius:12px;padding:13px 22px;font:inherit;font-weight:700;min-height:46px;cursor:pointer}.wz-prev{background:none;border:0;font:inherit;color:#4A4640;cursor:pointer;min-height:44px}'+
    '.plan-card{display:flex!important;align-items:center;gap:12px;width:100%;text-align:left;border:1.5px solid #C26445!important;background:#FFF8F2!important;color:#2E2E2E!important;border-radius:14px;padding:12px 14px!important;margin:0 0 10px;font:inherit;cursor:pointer}.plan-card>span:first-child{font-size:26px}.plan-card b{display:block;font-size:14.5px}.plan-card small{display:block;font-size:12px;color:#6A6258;font-weight:500;margin-top:2px}.plan-card i{margin-left:auto;font-style:normal;font-weight:700;color:#C26445;font-size:18px}'+
    '.wz-back{display:block;margin-top:14px;background:none;border:0;color:#9C4127;font:inherit;font-weight:700;cursor:pointer;min-height:44px;padding:0}.wz-sum{margin:0;padding-left:18px;line-height:1.9;font-size:14px}'+
    '.mto-sw{display:flex;gap:8px;flex-wrap:wrap}.mto-dot{display:inline-block;width:16px;height:16px;border-radius:50%;border:1px solid #CFC3B1;vertical-align:-3px;margin-right:6px}.mto-sw button{border:1px solid #CFC3B1;background:#fff;border-radius:999px;padding:8px 14px;min-height:40px;font:inherit;font-size:13px;cursor:pointer}.mto-sw button.on{border:2px solid #C26445;font-weight:600}' +
    '.mto-chk{display:flex;gap:10px;align-items:flex-start;font-size:14px;padding:6px 0}.mto-chk input{margin-top:3px}.mto-chk span.r{margin-left:auto;white-space:nowrap;color:#6A6258}' +
    '.mto-warn{font-size:13px;background:#F3E3D9;color:#7E3A24;border-radius:10px;padding:10px 12px;margin-top:8px}' +
    '.mto-lock{background:#FBF6EE;border:1px solid #E2D6C4;border-radius:16px;padding:18px}.mto-lock .mto-go{margin-top:10px}' +
    '.mto-prof{position:fixed;inset:0;background:rgba(20,18,15,.55);display:none;align-items:center;justify-content:center;z-index:9999;padding:16px}.mto-prof.open{display:flex}' +
    '.mto-pbox{background:#fff;border-radius:18px;padding:22px;max-width:380px;width:100%;box-shadow:0 20px 60px rgba(0,0,0,.25)}.mto-pbox h3{margin:0 0 4px;font-size:20px}.mto-pbox p{margin:0 0 12px;color:#6A6258;font-size:14px}' +
    '.mto-pbox label{display:block;font-size:12.5px;font-weight:600;color:#4a453e;margin:8px 0}.mto-pbox input{display:block;width:100%;margin-top:4px;padding:11px 12px;border:1px solid #D9CEBD;border-radius:10px;font:inherit;font-size:15px}.mto-pbox .mto-go{margin-top:12px}' +
    '.mto-sum{background:#2E2E2E;color:#FBF6EE;border-radius:16px;padding:16px}.mto-sum .rw{display:flex;justify-content:space-between;gap:12px;font-size:14px;padding:3px 0}.mto-sum .rw span:first-child{color:#CFC8BD}' +
    '.mto-sum .tt{border-top:1px solid #4A4946;margin-top:6px;padding-top:8px;font-weight:700}.mto-sum .tt span:first-child{color:#FBF6EE}' +
    '.mto-pay{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}.mto-pay div{background:#3B3A38;border-radius:10px;padding:10px;font-size:12px;color:#CFC8BD}.mto-pay b{display:block;font-size:18px;color:#FBF6EE;margin-top:2px}' +
    '.mto-go{margin-top:12px;width:100%;min-height:50px;border:none;border-radius:12px;background:#C26445;color:#FFFBF5;font:inherit;font-size:16px;font-weight:700;cursor:pointer}.mto-go[disabled]{opacity:.5;cursor:not-allowed}' +
    '.mto-err{color:#F2B49C;font-size:14px}.mto-steps{grid-column:1/-1;margin-top:20px}.mto-steps h2{font-size:22px;margin:0 0 12px}' +
    '.mto-steps ol{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px}.mto-steps li{background:#FFFBF5;border:1px solid #E2D6C4;border-radius:12px;padding:12px;font-size:13px;color:#6A6258}.mto-steps li b{display:block;color:#2E2E2E;font-size:14px;margin:4px 0 2px}.mto-steps li i{font-style:normal;color:#A34F33;font-weight:700}' +
    '.mto-more{grid-column:1/-1}.mto-more h2{font-size:22px;margin:10px 0 12px}.mto-more .row{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.mto-more a{cursor:pointer;color:#2E2E2E;text-decoration:none;display:flex;flex-direction:column;gap:4px;font-size:14px}.mto-more img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:12px;background:#E4DACB}' +
    '.mto-faq{grid-column:1/-1}.mto-faq details{background:#FFFBF5;border:1px solid #E2D6C4;border-radius:12px;padding:12px 14px;margin-bottom:8px}.mto-faq summary{font-weight:600;cursor:pointer}.mto-faq p{font-size:14px;color:#4A4640;line-height:1.6;margin:8px 0 0}' +
    '.co-mto{font-size:13px;color:#4A4640;line-height:1.55;margin-top:4px}' +
    '@media (max-width:820px){.mto-wrap{grid-template-columns:1fr;gap:18px}.mto-steps ol{grid-template-columns:repeat(2,minmax(0,1fr))}.mto-more .row{grid-template-columns:repeat(2,minmax(0,1fr))}.mto-g{grid-template-columns:repeat(2,minmax(0,1fr))}.mto-cfg h1{font-size:26px}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);


  // ------------------------------------------------------------ 156: cabin builder (layout) — tap a wall bay, choose what goes there; price updates live
  function cbClone(v) { return JSON.parse(JSON.stringify(v)); }
  function cbBay(c, k) { return arr(c.bays).filter(function (b) { return b.key === k; })[0] || null; }
  function cbSpan(c, k) { var b = cbBay(c, k); return b ? Math.max(Math.floor(num(b.span) || 1), 1) : 1; }
  function cbFill(c) { return c.fill && cbBay(c, c.fill) ? c.fill : (arr(c.bays)[0] || {}).key; }
  function cbLen(c, lay, side) { if (side === 'cut') { var g0 = cbCut(c, lay); return g0 ? g0.len : 0; } return side === 'front' || side === 'back' ? num(lay.L) : num(lay.W); }
  function cbCut(c, lay) {   /* 361 / 362 (owner): a corner cut on the slant — lay.cut = {corner fl | fr | bl | br, ax = ft off the front / back, bz = ft off the left / right (1″ steps)}; A / B = the ends of the slanted wall */
    var t = lay && lay.cut; if (!t || ['fl', 'fr', 'bl', 'br'].indexOf(t.corner) < 0 || !lay.L) return null;
    var bay = num(c.bay) || 4, L = num(lay.L), W = num(lay.W), nL = Math.ceil(L / bay), nW = Math.ceil(W / bay), lf = /l$/.test(t.corner), fr = /^f/.test(t.corner), r12 = function (v) { return Math.round(v * 12) / 12; };
    if (t.ax == null && t.a != null) { var a0 = Math.floor(num(t.a) || 1), b0 = Math.floor(num(t.b) || 1); t.ax = lf ? a0 * bay : L - (nL - a0) * bay; t.bz = fr ? b0 * bay : W - (nW - b0) * bay; }   /* old saves: whole panels */
    delete t.a; delete t.b; t.ax = r12(Math.max(1, Math.min(L - 2, num(t.ax) || bay))); t.bz = r12(Math.max(1, Math.min(W - 2, num(t.bz) || bay)));
    var ax = t.ax, bz = t.bz, C = [lf ? 0 : L, fr ? W : 0], A = [lf ? ax : L - ax, C[1]], B = [C[0], fr ? W - bz : bz];
    var xs = fr ? 'front' : 'back', zs = lf ? 'left' : 'right', xc = lf ? [0, ax] : [L - ax, L], zc = fr ? [0, bz] : [W - bz, W];   // u range cut off on the front / back, then on the left / right (u from the front)
    var full = function (n, len, cc) { var o = []; for (var i = 0; i < n; i++) { var a = i * bay, e = Math.min((i + 1) * bay, len); if (a >= cc[0] - 1e-6 && e <= cc[1] + 1e-6) o.push(i); } return o.length ? [o[0], o[o.length - 1] + 1] : [0, 0]; };
    var touch = function (n, len, cc) { var o = []; for (var i = 0; i < n; i++) { var a = i * bay, e = Math.min((i + 1) * bay, len); if (a < cc[1] - 1e-6 && e > cc[0] + 1e-6) o.push(i); } return [o[0], o[o.length - 1] + 1]; };
    return { corner: t.corner, ax: ax, bz: bz, A: A, B: B, C: C, len: Math.hypot(ax, bz), xs: xs, zs: zs, xc: xc, zc: zc, xr: full(nL, L, xc), zr: full(nW, W, zc), xt: touch(nL, L, xc), zt: touch(nW, W, zc) };
  }
  function cbCutU(g, side, a, e) { if (!g) return [a, e]; var cc = side === g.xs ? g.xc : side === g.zs ? g.zc : null; if (!cc) return [a, e]; if (cc[0] <= a + 1e-6) a = Math.max(a, cc[1]); if (cc[1] >= e - 1e-6) e = Math.min(e, cc[0]); return [a, Math.max(a, e)]; }   /* 362: a panel the cut runs through keeps only its uncut part */
  function cbCutHit(c, l, sd, i, sp) { var g = cbCut(c, l), r = !g ? null : sd === g.xs ? g.xt : sd === g.zs ? g.zt : null; return !!r && i < r[1] && i + sp > r[0]; }   /* 362: no door in a panel the cut touches */
  function cbCutOk(lay, k) { var w = lay && lay.wing; if (!w || !w.side) return true; return !(w.side === 'front' && /^f/.test(k) || w.side === 'back' && /^b/.test(k) || w.side === 'left' && /l$/.test(k) || w.side === 'right' && /r$/.test(k)); }   /* 362: a wing and a cut corner on the same cabin — never on the wing's side */
  function cbN(c, lay, side) { return Math.ceil(cbLen(c, lay, side) / (num(c.bay) || 4)); }
  function cbNorm(c, ks, n) {   // whole elements only: orphans and doors cut by the end become plain wall
    var f = cbFill(c), out = ks.slice(0, n), i = 0; while (out.length < n) out.push(f);
    while (i < n) { var k = out[i]; if (k === '-' || !cbBay(c, k)) { out[i] = f; i++; continue; } var sp = cbSpan(c, k); if (i + sp > n) { out[i] = f; i++; continue; } for (var j = 1; j < sp; j++) out[i + j] = '-'; i += sp; }
    return out;
  }
  function cbHead(ks, i) { while (i > 0 && ks[i] === '-') i--; return i; }
  function cbSet(c, lay, side, i, key) {   // put `key` at bay i (wide doors take the next bays)
    var n = cbN(c, lay, side), ks = lay.walls[side].slice(), f = cbFill(c), sp = cbSpan(c, key);
    var clear = function (h) { h = cbHead(ks, h); var s2 = cbSpan(c, ks[h]); for (var j = 0; j < s2 && h + j < n; j++) ks[h + j] = f; };
    var h = cbHead(ks, i); clear(h);
    var st = Math.min(h, n - sp); if (st < 0) return false;
    for (var j = st; j < st + sp; j++) if (ks[j] !== f || cbSpan(c, ks[j]) > 1) clear(j);
    ks[st] = key; for (j = 1; j < sp; j++) ks[st + j] = '-';
    lay.walls[side] = cbNorm(c, ks, n); return true;
  }
  function cbResize(c, lay) { SIDES.forEach(function (sd) { lay.walls[sd] = cbNorm(c, arr(lay.walls[sd]), cbN(c, lay, sd)); }); cbShapeFix(c, lay); }
  function cbPlanSvg(c, lay) {   /* 361: the 2D layout drawing (wing, cut, walls, rooms) for the proposal, with the outer sizes */
    if (!S || !S.o) return ''; var keep = { o: S.o.layout, p: S.psel, s: S.sel3, d: LK2.drag, m: LK2.meas, sl: LK2.sel }, out = '';
    try { S.o.layout = lay; S.psel = null; S.sel3 = null; LK2.drag = null; LK2.meas = false; LK2.sel = null;
      var b = cbBBox(c, lay), wd = b.x1 - b.x0, ht = b.y1 - b.y0, ppf = 520 / Math.max(wd, ht), pad = 3.2;
      var dims = lk2Dim(b.x0, b.y0, b.x1, b.y0, -1.6, fiS(wd), ppf, '#5E574E') + lk2Dim(b.x1, b.y0, b.x1, b.y1, 1.6, fiS(ht), ppf, '#5E574E');   /* 370: outside the walls */
      out = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + (b.x0 - pad) + ' ' + (b.y0 - pad) + ' ' + (wd + 2 * pad) + ' ' + (ht + 2 * pad + 1.5) + '" style="width:100%;height:auto;background:#fff">' + lk2Cabin(ppf) + dims + '</svg>'; } catch (e) { out = ''; }
    S.o.layout = keep.o; S.psel = keep.p; S.sel3 = keep.s; LK2.drag = keep.d; LK2.meas = keep.m; LK2.sel = keep.sl; return out; }
  function cbBBox(c, lay) { var L = num(lay.L) || 12, W = num(lay.W) || 10, g = cbWing(c, lay), b = { x0: 0, y0: 0, x1: L, y1: W }; if (g) { b.x0 = Math.min(0, g.x); b.y0 = Math.min(0, g.y); b.x1 = Math.max(L, g.x + g.L); b.y1 = Math.max(W, g.y + g.W); } return b; }   /* 361: the planner's footprint of an L / T cabin */
  function cbShapeFix(c, lay) {   /* 361: after a resize (planner / studio) the cut corner and the wing's open wall are set again where they belong */
    if (!lay || !lay.walls) return; var sol = cbBay(c, 'puf') ? 'puf' : cbFill(c);
    SIDES.forEach(function (sd) { lay.walls[sd] = arr(lay.walls[sd]).map(function (k) { return k === 'open' || k === 'cutx' ? sol : k; }); });
    var g = cbCut(c, lay); if (g) { [[g.xs, g.xr, g.xt], [g.zs, g.zr, g.zt]].forEach(function (q) { var kq = lay.walls[q[0]]; for (var i = q[2][0]; i < q[2][1] && i < kq.length; i++) { if (kq[i] === '-' || (cbBay(c, kq[i]) || {}).door || cbSpan(c, kq[i]) > 1) { cbSet(c, lay, q[0], cbHead(kq, i), sol); kq = lay.walls[q[0]]; } if (i >= q[1][0] && i < q[1][1]) kq[i] = 'cutx'; else if (kq[i] === 'cutx') kq[i] = sol; } }); lay.walls.cut = cbNorm(c, arr(lay.walls.cut).length ? lay.walls.cut : [], cbN(c, lay, 'cut')).map(function (k) { return k || sol; }); } else delete lay.walls.cut;
    var w = cbWing(c, lay); if (w) { var km = lay.walls[w.side]; for (var j = w.at; j < w.at + w.n && j < km.length; j++) { if (km[j] === '-' || (cbBay(c, km[j]) || {}).door) { cbSet(c, lay, w.side, cbHead(km, j), sol); km = lay.walls[w.side]; } km[j] = 'open'; }
      w.o.walls = w.o.walls || {}; SIDES.forEach(function (sd) { var n = cbN(c, w.o, sd); w.o.walls[sd] = sd === w.shared ? Array.apply(null, Array(n)).map(function () { return 'open'; }) : cbNorm(c, arr(w.o.walls[sd]).map(function (k) { return k === 'open' ? sol : k; }), n); }); }
  }
  function cbColor(b) { return !b ? '#D9D4CB' : b.door ? (b.glass ? '#4E93AD' : '#8C7E6C') : b.glass ? (b.key === 'frost' ? '#B9CDD4' : '#8EC3D6') : '#D9D4CB'; }
  // 157: drag and drop — things placed inside (toilet, WC, pantry, partitions, partition doors) and wall pieces dropped on bays
  var CB_FOOT = { toilet: [4, 6, 'Toilet'], wc: [4, 4, 'WC'], pantry: [6, 2, 'Pantry'], store: [5, 5, 'Storage room'], pdoor: [3, 0.6, 'Door'], gdoorp: [3, 0.6, 'Glass door'] };
  function cbPlaceable(it) { return it && ((it.unit === 'nos' && it.key in CB_FOOT) || it.unit === 'rft'); }
  function cbItem(c, k) { return arr(c.items).filter(function (x) { return x.key === k; })[0] || null; }
  function cbIn(lay) { var t = cbWT(lay); return { l: t, r: t, b: t, f: t }; }   /* 329 (owner): the cabin stands at the parapet's inner edge, so the inside faces are the walls themselves */
  function cbWT(lay) { return /75/.test(String((lay || {}).panel || '')) ? 0.246 : 0.164; }   /* 327 (owner): outer walls 50 mm (75 mm upgrade), in ft, inside the cabin's outer line */
  function cbIT(lay) { lay = lay || (S && S.o && S.o.layout) || {}; return lay.ip75 || num((lay.items || {}).ipanel75) > 0 ? 0.246 : 0.164; }   /* inside walls (partitions, toilet / WC walls) 50 mm, 75 mm upgrade */
  function cbRoomSides(c, lay, pl) {   /* 327: a toilet / WC has its own wall only where it doesn't stand against the cabin wall or a partition — there it shares that wall */
    var d = cbDims(c, pl, lay), I = cbIn(lay), L = num(lay.L), W = num(lay.W), x0 = pl.x, y0 = pl.y, x1 = x0 + d[0], y1 = y0 + d[1], tol = 0.12, S4 = { l: x0 > I.l + tol, r: x1 < L - I.r - tol, b: y0 > I.b + tol, f: y1 < W - I.f - tol };
    arr(lay.places).forEach(function (o) { if (o === pl || !/part$/.test(o.key)) return; var e = cbDims(c, o, lay), ox0 = o.x, oy0 = o.y, ox1 = o.x + e[0], oy1 = o.y + e[1], ovy = Math.min(y1, oy1) - Math.max(y0, oy0), ovx = Math.min(x1, ox1) - Math.max(x0, ox0);
      if (ovy > Math.min(d[1], 2) * 0.8) { if (Math.abs(ox1 - x0) < tol) S4.l = false; if (Math.abs(ox0 - x1) < tol) S4.r = false; }
      if (ovx > Math.min(d[0], 2) * 0.8) { if (Math.abs(oy1 - y0) < tol) S4.b = false; if (Math.abs(oy0 - y1) < tol) S4.f = false; } });
    return S4; }
  function cbInArea(c, lay) {   /* sq ft of inside PUF wall: PUF partitions + the toilet / WC walls that are their own */
    var H = cbH(lay), run = 0;
    arr(lay.places).forEach(function (p) { if (p.key === 'ppart') run += num(p.len) || 0; else if (p.key === 'toilet' || p.key === 'wc') { var d = cbDims(c, p, lay), sd = cbRoomSides(c, lay, p); run += (sd.l ? d[1] : 0) + (sd.r ? d[1] : 0) + (sd.b ? d[0] : 0) + (sd.f ? d[0] : 0); } });
    return Math.ceil(run * H); }
  function cbDims(c, pl, lay) { var it = cbItem(c, pl.key), f0 = CB_FOOT[pl.key] || [3, 3, it ? it.name : ''], f = [num(pl.w) || f0[0], num(pl.d) || f0[1]], ti = cbIT(lay); if (it && it.unit === 'rft') return [pl.rot === 90 ? ti : pl.len, pl.rot === 90 ? pl.len : ti]; return pl.rot === 90 ? [f[1], f[0]] : [f[0], f[1]]; }
  var CB_SHORT = { ppart: 'PUF partition', gpart: 'Glass partition', fpart: 'Frosted partition', pdoor: 'Aluminium glass door', gdoorp: 'Glass door', toilet: 'Toilet pod', wc: 'WC + basin', pantry: 'Pantry', store: 'Storage room' };   // 188: one clear name each (no two "+ Door in a partition")
  // 188: nothing stands in front of a door — the floor a door needs (swing: its width, slide / fold: 2 ft) is kept free
  function cbDoorZones(c, lay) {
    var L = num(lay.L), W = num(lay.W), bay = num(c.bay) || 4, z = [];
    SIDES.forEach(function (side) { var ks = arr(lay.walls && lay.walls[side]), len = cbLen(c, lay, side), i = 0;
      while (i < ks.length) { var k = ks[i], b = cbBay(c, k), sp = cbSpan(c, k), a = i * bay, e = Math.min((i + sp) * bay, len);
        if (b && b.door) { var dp = /^(slide|fold)/.test(k) ? 2 : Math.min(e - a, 3.5);
          z.push(side === 'front' ? [a, W - dp, e, W] : side === 'back' ? [a, 0, e, dp] : side === 'right' ? [L - dp, W - e, L, W - a] : [0, W - e, dp, W - a]); }
        i += sp; } });
    return z;
  }
  function cbFreeOfDoors(c, lay, pl) {
    if (!(pl.key in CB_FOOT) || pl.key === 'pdoor' || pl.key === 'gdoorp') return;
    var ROOM = { toilet: 1, wc: 1, pantry: 1 }, PART = { ppart: 1, gpart: 1, fpart: 1 }, isRoom = !!ROOM[pl.key];
    var L = num(lay.L), W = num(lay.W), I = cbIn(lay), d = cbDims(c, pl, lay), zs = isRoom ? cbDoorZones(c, lay) : [];
    // 192: rooms don't sit on each other or on a partition; a partition doesn't cut through a room
    arr(lay.places).forEach(function (o) { if (o === pl || !(isRoom ? ROOM[o.key] || PART[o.key] : ROOM[o.key])) return; var e = cbDims(c, o); zs.push([o.x, o.y, o.x + e[0], o.y + e[1]]); });
    var hit = function (x, y) { return zs.some(function (r) { return x < r[2] - 0.01 && x + d[0] > r[0] + 0.01 && y < r[3] - 0.01 && y + d[1] > r[1] + 0.01; }); };
    if (!hit(pl.x, pl.y)) return;
    var best = null; zs.forEach(function (r) { [[r[0] - d[0], pl.y], [r[2], pl.y], [pl.x, r[1] - d[1]], [pl.x, r[3]]].forEach(function (q) {
      var x = Math.max(I.l, Math.min(Math.round(q[0] * 12) / 12, L - I.r - d[0])), y = Math.max(I.b, Math.min(Math.round(q[1] * 12) / 12, W - I.f - d[1]));
      if (hit(x, y)) return; var m = Math.abs(x - pl.x) + Math.abs(y - pl.y); if (!best || m < best[2]) best = [x, y, m]; }); });
    if (!best) for (var gx = I.l; gx <= L - I.r - d[0]; gx += 0.5) for (var gy = I.b; gy <= W - I.f - d[1]; gy += 0.5) { if (hit(gx, gy)) continue; var m2 = Math.abs(gx - pl.x) + Math.abs(gy - pl.y); if (!best || m2 < best[2]) best = [gx, gy, m2]; }   // anywhere free
    if (best) { pl.x = best[0]; pl.y = best[1]; }
  }
  function cbPartExt(lay, pl) {   /* 420: how far a partition may run at each end — the inner face, or a joined gap's outer wall where the gap is */
    var XR = cbExt(lay); if (!XR.length) return null; var L = num(lay.L), W = num(lay.W), I = cbIn(lay), WT = cbWT(lay), TI = cbIT(lay), v = pl.rot === 90, uu = v ? num(pl.x) + TI / 2 : W - (num(pl.y) + TI / 2), d0 = cbExtD(XR, v ? 'back' : 'left', uu), d1 = cbExtD(XR, v ? 'front' : 'right', uu);
    return { v: v, lo: d0 > 0.3 ? -(d0 - WT) : (v ? I.b : I.l), hi: d1 > 0.3 ? (v ? W : L) + (d1 - WT) : (v ? W - I.f : L - I.r), e0: d0 > 0.3, e1: d1 > 0.3 }; }
  function cbExtFix(c, lay) {   /* 420 (owner): when a joined gap appears / changes, partitions that met that wall run on to the gap's outer wall — real partitions, same wall, they move / size like any other */
    if (!lay) return; var sig = JSON.stringify(lay.ext || null); if (lay._exs === sig) return; lay._exs = sig; var I = cbIn(lay);
    arr(lay.places).forEach(function (pl) { if (!/part$/.test(pl.key)) return; var E = cbPartExt(lay, pl), v = pl.rot === 90, lim = v ? num(lay.W) : num(lay.L), st = v ? num(pl.y) : num(pl.x), far = st + (num(pl.len) || 1), lo0 = v ? I.b : I.l, hi0 = lim - (v ? I.f : I.r);
      if (E) { if (E.e0 && st <= lo0 + 0.6) st = E.lo; else if (st < E.lo) st = E.lo; if (E.e1 && far >= hi0 - 0.6) far = E.hi; else if (far > E.hi) far = E.hi; }
      else { if (st < lo0) st = lo0; if (far > hi0) far = hi0; }
      if (far - st < 1) return; if (v) pl.y = Math.round(st * 1000) / 1000; else pl.x = Math.round(st * 1000) / 1000; pl.len = Math.round((far - st) * 1000) / 1000; }); }
  try { document.addEventListener('toggle', function (e) { var d = e.target; if (!d || !d.classList || !d.classList.contains('cb-cat') || !S) return; var nm = d.getAttribute('data-cbcg'); if (d.open) { S.cbCatOpen = nm; document.querySelectorAll('details.cb-cat[open]').forEach(function (x) { if (x !== d) x.open = false; }); } else if (S.cbCatOpen === nm) S.cbCatOpen = null; }, true); } catch (e) {}   /* 420: one group open at a time */
  window.mtoCbExtFix = function (c, lay) { try { cbExtFix(c, lay); } catch (e) { if (window.console) console.warn(e); } };
  function cbSync(c, lay) {   // quantities follow what is placed
    try { cbExtFix(c, lay); } catch (e) {}
    arr(lay.places).forEach(function (p) { if (/part$/.test(p.key)) cbJoin(c, lay, p); });   /* 399: partition corners always flush (old plans too) */
    var items = {}, k; for (k in (lay.items || {})) items[k] = lay.items[k];
    arr(c.items).forEach(function (it) { if (!cbPlaceable(it)) return; var v = 0; arr(lay.places).forEach(function (p) { if (p.key === it.key) v += it.unit === 'rft' ? (num(p.len) || 0) : 1; }); if (it.unit === 'rft') v = Math.ceil(v - 0.01); if (v || it.key in items) items[it.key] = v; });
    if (cbItem(c, 'ipanel75')) { if (lay.ip75 == null && num(items.ipanel75) > 0) lay.ip75 = true; items.ipanel75 = lay.ip75 ? cbInArea(c, Object.assign({}, lay, { items: items })) : 0; }   /* 327 */
    if (cbItem(c, 'wproof')) { var wa9 = 0; arr(lay.places).forEach(function (p) { if (p.key !== 'toilet' && p.key !== 'wc') return; var d9 = cbDims(c, p, lay); wa9 += lay.use === 'wash' ? num(lay.L) * num(lay.W) : d9[0] * d9[1]; }); items.wproof = Math.ceil(wa9 - 0.01); }   /* 367 (owner): a washroom is always waterproofed (floor + a floor drain) */
    if (cbItem(c, 'wtile')) { var wt9 = 0, ws9 = (lay.inside && lay.inside.wash) || {}, th9 = (ws9.tiles || '5') === 'full' ? cbH(lay) : (ws9.tiles || '5') === '5' ? 5 : 0; if (th9) arr(lay.places).forEach(function (p) { if (p.key !== 'toilet' && p.key !== 'wc') return; var d9 = lay.use === 'wash' ? [num(lay.L), num(lay.W)] : cbDims(c, p, lay); wt9 += 2 * (d9[0] + d9[1]) * th9 - 3 * Math.min(th9, 7); }); items.wtile = Math.max(0, Math.ceil(wt9 - 0.01)); }   /* 270 (owner): washroom wall tiles laying ₹140 / sq ft — walls to 5 ft or full height, less the door */
    if (cbItem(c, 'pcab')) { var pc9 = 0, pa9 = (lay.inside && lay.inside.pan) || { wall: 2 }; arr(lay.places).forEach(function (p) { if (p.key !== 'pantry') return; var d9 = cbDims(c, p, lay); pc9 += Math.min(Math.floor(Math.max(d9[0], d9[1]) / 2), Math.max(0, +pa9.wall || 0)) * 2 * 2.3; }); items.pcab = Math.ceil(pc9 - 0.01); }   /* 270 (owner): pantry wall cabinets ₹1,450 / sq ft of front (2 ft × 2′ 4″ modules, as drawn) */
    (function () {   /* 271 (owner): shower glass ₹950 / sq ft, chimney + hob setup ₹3,500, fixing the customer's racks ₹100 / sq ft, inside wallpaper / feature wall */
      var IS = lay.inside || {}, ad = IS.adds || {}, az = IS.asz || {}, fon = !!(IS.wfit && IS.wfit.on), n, j;
      if (cbItem(c, 'sglass')) { var sg = 0; n = fon ? Math.round(num(ad.shower)) || 0 : 0; for (j = 1; j <= n; j++) sg += (num(az['A_shower-' + j]) || 3) * 6.5;
        if (!n && IS.wash && IS.wash.shower !== 'none' && IS.wash.glass) arr(lay.places).forEach(function (p) { if (p.key === 'toilet') sg += 3 * 6.5; });
        items.sglass = Math.ceil(sg - 0.01); }
      if (cbItem(c, 'chim')) { var ch = Math.round(num(ad.fchim)) || 0; if (IS.pan && IS.pan.chim) arr(lay.places).forEach(function (p) { if (p.key === 'pantry') ch++; }); items.chim = ch; }
      if (cbItem(c, 'rackfix')) { var rf = 0; arr(lay.racks).forEach(function (r) { rf += (num(r.l) || 3) * 7; }); n = Math.round(num(ad.rack)) || 0; for (j = 1; j <= n; j++) rf += (num(az['A_rack-' + j]) || 4) * 7; items.rackfix = Math.ceil(rf - 0.01); }
      var FK = { fluted: 'ifeat_fl', slats: 'ifeat_sl', stone: 'ifeat_st', wallpaper: 'ifeat_wp', mirror: 'ifeat_mr' }, wl = IS.walls || {}, H = cbH(lay), sol = {}, tot = 0;
      Object.keys(FK).forEach(function (k) { if (cbItem(c, FK[k])) items[FK[k]] = 0; }); if (cbItem(c, 'iwpaper')) items.iwpaper = 0;
      if (!wl.on) return;
      SIDES.forEach(function (sd) { var ks = arr((lay.walls || {})[sd]), bw = ks.length ? cbLen(c, lay, sd) / ks.length : 0, a = 0;
        ks.forEach(function (k, i) { var b = cbBay(c, k); if (!b || b.glass || b.door || k === 'open' || k === 'cutx') return; a += bw * H; if (k === 'window') { var z = (lay.winsz || {})[sd + ':' + i] || [2.5, 3.5]; a -= Math.min(num(z[0]) || 2.5, bw - 0.3) * Math.min(num(z[1]) || 3.5, 7); } });
        sol[sd] = Math.max(0, a); tot += sol[sd]; });
      var ft = wl.feat && wl.feat !== 'none' ? wl.feat : null, fs = !ft ? null : wl.on2 === 'tv' ? 'left' : wl.on2 === 'bed' || wl.on2 === 'gym' ? 'back' : wl.on2, fa = ft && fs ? sol[fs] || 0 : 0;
      if (ft && cbItem(c, FK[ft])) items[FK[ft]] = Math.ceil(fa - 0.01);
      if (wl.fin === 'wallpaper' && cbItem(c, 'iwpaper')) items.iwpaper = Math.ceil(tot - fa - 0.01);
    })();
    ['sglass', 'chim', 'rackfix', 'iwpaper', 'ifeat_fl', 'ifeat_sl', 'ifeat_st', 'ifeat_wp', 'ifeat_mr'].forEach(function (k) { var it = cbItem(c, k); if (it && num(it.max) && items[k] > num(it.max)) items[k] = num(it.max); });
    if (cbItem(c, 'solar') && /glass/i.test(lay.roof || '')) items.solar = 0;   /* 367: no solar panels on a glass roof */
    lay.items = items; try { cbRackFix(c, lay); } catch (e) {}
  }
  function cbRegion(c, lay, pl) {   /* 361: where a room may go — the main room's inner faces, or (its middle in the wing) the strip through the wing */
    var I = cbIn(lay), L = num(lay.L), W = num(lay.W), R = { x0: I.l, x1: L - I.r, y0: I.b, y1: W - I.f }, g = cbWing(c, lay); if (!g || !pl) return R;
    var d = cbDims(c, pl, lay), cx = pl.x + d[0] / 2, cy = pl.y + d[1] / 2, t = cbWT(lay);
    var inW = g.side === 'front' ? cy > W : g.side === 'back' ? cy < 0 : g.side === 'right' ? cx > L : cx < 0; if (!inW) return R;
    if (g.side === 'front' || g.side === 'back') return { x0: Math.max(I.l, g.x + t), x1: Math.min(L - I.r, g.x + g.L - t), y0: g.side === 'front' ? I.b : g.y + t, y1: g.side === 'front' ? g.y + g.W - t : W - I.f };
    return { x0: g.side === 'right' ? I.l : g.x + t, x1: g.side === 'right' ? g.x + g.L - t : L - I.r, y0: Math.max(I.b, g.y + t), y1: Math.min(W - I.f, g.y + g.W - t) };
  }
  function cbWingLay(c, lay) { var g = cbWing(c, lay); if (!g) return lay.wing || {}; return { L: g.L, W: g.W, walls: g.o.walls, panel: lay.panel, places: arr(lay.places).map(function (p) { return Object.assign({}, p, { x: p.x - g.x, y: p.y - g.y }); }) }; }   /* 361: the wing seen as a cabin of its own, with the rooms standing in it */
  function cbPoly(L, W, g) { var P = [[0, 0], [L, 0], [L, W], [0, W]], ci = { bl: 0, br: 1, fr: 2, fl: 3 }[g.corner], o = []; P.forEach(function (q, i) { if (i !== ci) { o.push(q); return; } var pv = P[(i + 3) % 4], same = function (r) { return Math.abs(r[0] - pv[0]) < 1e-6 || Math.abs(r[1] - pv[1]) < 1e-6; }; if (same(g.A)) { o.push(g.A, g.B); } else { o.push(g.B, g.A); } }); return o; }   /* 361: the floor outline with the corner cut */
  function cbCutPush(c, lay, pl, d) {   /* 361: nothing inside stands in the cut-off corner */
    var g = cbCut(c, lay); if (!g) return; var L = num(lay.L), W = num(lay.W), lf = /l$/.test(g.corner), fr = /^f/.test(g.corner), m = 0.35;
    var px = lf ? pl.x : L - (pl.x + d[0]), pz = fr ? W - (pl.y + d[1]) : pl.y, need = 1 + m * Math.hypot(1 / g.ax, 1 / g.bz);
    if (px / g.ax + pz / g.bz >= need) return;
    var dxm = g.ax * (need - pz / g.bz) - px, dzm = g.bz * (need - px / g.ax) - pz, sn = function (v) { return Math.ceil(v * 12) / 12; };
    if (dxm <= dzm) pl.x += (lf ? 1 : -1) * sn(dxm); else pl.y += (fr ? -1 : 1) * sn(dzm);
  }
  function cbDoorSnap(c, lay, pl, keep) {   /* 358 (owner): a door inside always sits in a partition — the nearest one; 380: keep = stay in its own partition (hp), width by its type, never across another wall */
    var TI = cbIT(lay), d = cbDims(c, pl, lay), cx = pl.x + d[0] / 2, cy = pl.y + d[1] / 2, best = null, sn = function (v) { return Math.round(v * 12) / 12; }, PS = arr(lay.places).filter(function (o) { return /part$/.test(o.key); });
    var host = keep && pl.hp ? PS.filter(function (o) { return o.pid === pl.hp; })[0] : null;
    if (host) best = [host, 0]; else PS.forEach(function (o) { var len = num(o.len) || 1, dist = o.rot === 90 ? Math.abs(cx - (o.x + TI / 2)) + Math.max(0, o.y - cy, cy - (o.y + len)) : Math.abs(cy - (o.y + TI / 2)) + Math.max(0, o.x - cx, cx - (o.x + len)); if (!best || dist < best[1]) best = [o, dist]; });
    if (!best) return false; var o = best[0], len = num(o.len) || 1, dw = Math.min(DOOR_W[cbDoorT(pl)] || 3, len); pl.w = dw; pl.rot = o.rot === 90 ? 90 : 0; pl.hp = cbPid(o);
    var bad = PS.filter(function (q) { return q !== o && (q.rot === 90) !== (o.rot === 90); }).map(function (q) { var ql = num(q.len) || 1;
      if (o.rot === 90) { if (q.x > o.x + TI + 0.05 || q.x + ql < o.x - 0.05) return null; return [q.y - o.y - 0.15, q.y + TI - o.y + 0.15]; }
      if (q.y > o.y + TI + 0.05 || q.y + ql < o.y - 0.05) return null; return [q.x - o.x - 0.15, q.x + TI - o.x + 0.15]; }).filter(Boolean);
    var ok = function (u) { return u >= -0.01 && u + dw <= len + 0.01 && !bad.some(function (b) { return u < b[1] && u + dw > b[0]; }); };
    var u0 = Math.max(0, Math.min(sn((o.rot === 90 ? cy - o.y : cx - o.x) - dw / 2), len - dw)), u = u0;
    if (!ok(u0)) { for (var k = 1; k < 600; k++) { var a = sn(u0 + k / 12), b = sn(u0 - k / 12); if (ok(a)) { u = a; break; } if (ok(b)) { u = b; break; } } }
    if (o.rot === 90) { pl.x = o.x + TI / 2 - 0.3; pl.y = o.y + u; } else { pl.y = o.y + TI / 2 - 0.3; pl.x = o.x + u; }
    return true; }
  function cbFrost(pl) { var t = cbDoorT(pl); if (t === 'flush' || t === 'barn') return false; return pl.frost != null ? !!pl.frost : pl.key === 'pdoor'; }
  /* 380 (owner): doors in a partition wall — every kind (rates later; priced as the partition door for now) */
  var DOOR_T = [['swing', 'Aluminium + glass', 'swing door'], ['flush', 'Flush door', 'wooden, laminated'], ['gswing', 'Glass door', 'frameless, swing'], ['slide', 'Sliding door', 'aluminium + glass'], ['gslide', 'Sliding glass', 'frameless, on a top track'], ['double', 'Double door', 'two leaves, 5 ft'], ['barn', 'Barn slider', 'slides on a rail outside the wall']];
  var DOOR_W = { swing: 3, flush: 3, gswing: 3, slide: 4, gslide: 4, double: 5, barn: 3.5 };
  function cbDoorT(pl) { return (pl && pl.t) || (pl && pl.flush ? 'flush' : pl && pl.key === 'gdoorp' ? 'gswing' : 'swing'); }
  function cbIsPD(pl) { return !!pl && (pl.key === 'pdoor' || pl.key === 'gdoorp'); }
  function cbPid(o) { if (!o.pid) o.pid = 'p' + Math.random().toString(36).slice(2, 8); return o.pid; }
  /* 380 (owner): partition walls the customer adds, moves, turns, sizes on the 2D, any door in them; the rooms they make, each with its own use */
  function cbRooms(c, lay) {   // the floor split by the cabin walls, partitions and the washroom / storage rooms — same grid as cabin3d roomsOf
    var L = num(lay.L), W = num(lay.W), G = 0.25, nx = Math.max(1, Math.round(L / G)), nz = Math.max(1, Math.round(W / G)), bl = new Uint8Array(nx * nz), T = cbWT(lay), TI = cbIT(lay);
    var mk = function (x0, z0, x1, z1) { for (var i = Math.max(0, Math.floor(x0 / G)); i < Math.min(nx, Math.ceil(x1 / G)); i++) for (var j = Math.max(0, Math.floor(z0 / G)); j < Math.min(nz, Math.ceil(z1 / G)); j++) bl[j * nx + i] = 1; };
    mk(0, 0, L, T); mk(0, W - T, L, W); mk(0, 0, T, W); mk(L - T, 0, L, W);
    arr(lay.places).forEach(function (p) { if (/part$/.test(p.key)) { var ln = num(p.len) || 1; if (p.rot === 90) mk(p.x - 0.05, p.y, p.x + TI + 0.05, p.y + ln); else mk(p.x, p.y - 0.05, p.x + ln, p.y + TI + 0.05); } else if (p.key === 'toilet' || p.key === 'wc' || p.key === 'store') { var f = cbDims(c, p, lay); mk(p.x, p.y, p.x + f[0], p.y + f[1]); } });
    var id = new Int16Array(nx * nz).fill(-1), R = [];
    for (var s0 = 0; s0 < nx * nz; s0++) { if (bl[s0] || id[s0] >= 0) continue; var q = [s0], n = 0, sx = 0, sz = 0, x0 = 1e9, z0 = 1e9, x1 = -1, z1 = -1, ri = R.length; id[s0] = ri;
      while (q.length) { var k = q.pop(), i = k % nx, j = (k - i) / nx; n++; sx += i; sz += j; if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < z0) z0 = j; if (j > z1) z1 = j;
        [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]].forEach(function (a) { if (a[0] < 0 || a[1] < 0 || a[0] >= nx || a[1] >= nz) return; var kk = a[1] * nx + a[0]; if (bl[kk] || id[kk] >= 0) return; id[kk] = ri; q.push(kk); }); }
      R.push({ n: n, area: n * G * G, cx: (sx / n + 0.5) * G, cy: (sz / n + 0.5) * G, x0: x0 * G, y0: z0 * G, x1: (x1 + 1) * G, y1: (z1 + 1) * G }); }
    var at = function (x, y) { var i = Math.floor(x / G), j = Math.floor(y / G); return i < 0 || j < 0 || i >= nx || j >= nz ? -1 : id[j * nx + i]; };
    var big = R.map(function (r, i) { r.i = i; return r; }).filter(function (r) { return r.area >= 12; });
    big.forEach(function (r) { if (at(r.cx, r.cy) !== r.i) { var b = null; for (var k = 0; k < nx * nz; k++) if (id[k] === r.i) { var i = k % nx, j = (k - i) / nx, d = Math.abs((i + 0.5) * G - r.cx) + Math.abs((j + 0.5) * G - r.cy); if (!b || d < b[0]) b = [d, (i + 0.5) * G, (j + 0.5) * G]; } if (b) { r.cx = b[1]; r.cy = b[2]; } } });
    big.sort(function (a, b) { return b.area - a.area; });
    var IS = lay.inside || {}, st = IS.staff ? arr(lay.places).filter(function (p) { return p._staff && p.rot === 90; })[0] : null;
    big.forEach(function (r) { r.staff = !!(st && at(st.x + 1, W / 2) === r.i); });
    return { rooms: big, at: at }; }
  function cbRoomUse(lay, RM, r) { var e = arr((lay.inside || {}).proom).filter(function (q) { return RM.at(num(q.x), num(q.y)) === r.i; })[0]; return e || null; }
  var RUSE = [['none', 'Empty', 'nothing for now'], ['bed', 'Bedroom', 'bed + wardrobe if it fits'], ['store', 'Storage', 'metal racks on the walls'], ['pantry', 'Pantry', 'counter with cabinets']];
  var ADD_G = [['Seating', [['s1', '1 seater sofa'], ['s2', '2 seater sofa'], ['s3', '3 seater sofa'], ['sofaL', 'L-shape sofa'], ['sofaU', 'U-shape sofa'], ['arm', 'Armchair'], ['ctab', 'Coffee table']]],   /* 385: = cabin3d ADDS */
    ['Bedroom', [['bed_s', 'Single bed'], ['bed_d', 'Double bed'], ['bed_q', 'Queen bed'], ['bed_k', 'King bed'], ['bunk', 'Bunk bed'], ['ward', 'Wardrobe'], ['dress', 'Dressing table']]],
    ['Dining', [['din2', '2 seater dining'], ['din4', '4 seater dining'], ['din6', '6 seater dining']]],
    ['Work', [['desk', 'Study table'], ['odesk', 'Office desk'], ['meet', 'Meeting table'], ['tv', 'TV unit']]],
    ['Storage', [['rack', 'Storage rack'], ['cab', 'Cabinet'], ['book', 'Bookshelf']]],
    ['Kitchen & bar', [['food', 'Pantry counter'], ['fcab', 'Counter + wall cabinets'], ['fchim', 'Counter + hob + chimney'], ['fridge', 'Fridge'], ['bar', 'Bar counter + stools'], ['brack', 'Bottle rack']]],
    ['Games', [['pool', 'Pool table'], ['tt', 'Table tennis'], ['foos', 'Foosball']]],
    ['Gym', [['tread', 'Treadmill'], ['cycle', 'Exercise cycle'], ['weights', 'Weights rack + bench'], ['ymat', 'Yoga mat']]],
    ['Washroom', [['wc', 'WC (floor)'], ['wcw', 'WC (wall-hung)'], ['basin', 'Basin + vanity'], ['shower', 'Shower area + glass'], ['wmach', 'Washing machine'], ['mcab', 'Mirror cabinet'], ['tstore', 'Tall storage']]]];   /* 387: washroom fittings = their own list (own switch) */
  var ADD_N = [].concat.apply([], ADD_G.map(function (g) { return g[1]; }));
  function cbHint(c, lay, k, t) { var it = c && cbItem(c, k), q = num((lay.items || {})[k]); return it && q ? '<p class="wz-sub">' + t + ' ' + rs(it.price) + (it.unit === 'nos' ? ' each · ' + q : ' / sq ft · ' + q + ' sq ft') + '</p>' : ''; }   /* 271 */
  function cbCat(lay, wash) { var AD = cbIns(lay).adds || {}, tot = 0, GG = ADD_G.filter(function (g) { return (g[0] === 'Washroom') === !!wash; });   /* 385 (owner): the furniture catalogue — nothing put in by itself; − n + for each piece */
    var h = '<p class="wz-lbl wz-nb" style="margin-top:14px">' + (wash ? 'Washroom fittings' : 'Furniture') + '</p><p class="wz-sub">' + (wash ? 'Make the washroom with Partition walls, then add its fittings — they go into a free room (else the next one).' : 'Add what you want and how many — each piece goes into a free room (else the next one).') + ' Move, turn, resize or remove it on the <b>2D layout</b>.</p>';
    GG.forEach(function (g) { var n = g[1].reduce(function (q, z) { return q + (Math.round(num(AD[z[0]])) || 0); }, 0); tot += n;
      var selK = (/^U:A_([a-z0-9_]+)-\d+$/.exec(String((typeof LK2 !== 'undefined' && LK2.sel) || '')) || [])[1], opn = S.cbCatOpen === g[0] || (selK && g[1].some(function (z) { return z[0] === selK; }));   /* 420 (owner): a group stays shut unless it is the one being worked on (its + / − tapped, opened, or its piece picked on the 2D) */
      h += '<details class="cb-cat" data-cbcg="' + esc(g[0]) + '"' + (opn ? ' open' : '') + ' style="border:1px solid #E2D6C4;border-radius:10px;margin:6px 0;padding:2px 10px;background:#fff"><summary style="padding:8px 0;font-weight:600;cursor:pointer">' + esc(g[0]) + (n ? ' <span style="color:#C26445">· ' + n + '</span>' : '') + '</summary><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;padding-bottom:8px">' +
        g[1].map(function (z) { var v = Math.max(0, Math.round(num(AD[z[0]]) || 0)); return '<div class="wz-row" style="margin:0;padding:8px 10px' + (v ? ';border-color:#C26445' : '') + '"><span><b style="font-size:13px">' + esc(z[1]) + '</b></span><span style="display:flex;align-items:center;gap:6px"><button type="button" class="ts-back" style="padding:2px 9px" data-cbpt="adds:' + z[0] + ':-1"' + (v ? '' : ' disabled') + ' aria-label="One less">−</button><b>' + v + '</b><button type="button" class="ts-back" style="padding:2px 9px" data-cbpt="adds:' + z[0] + ':1"' + (v >= 9 ? ' disabled' : '') + ' aria-label="One more">+</button></span></div>'; }).join('') + '</div></details>'; });
    var c71 = S.id && PRODS[S.id] && PRODS[S.id].cz && PRODS[S.id].cz.cabin; h += wash ? cbHint(c71, lay, 'sglass', 'Shower glass, supply + fix') : cbHint(c71, lay, 'chim', 'Chimney + hob setup');   /* 271 */
    return h + '<div class="wz-note cb-miss" style="background:#FBEDE7;border-color:#E9B9A6' + (cbMissHtml() ? '' : ';display:none') + '">' + cbMissHtml() + '</div>' + IN_NOTE; }
  function cbParts(lay) { return arr(lay.places).map(function (p, i) { return [p, i]; }).filter(function (q) { return /part$/.test(q[0].key) && !q[0]._staff; }); }
  function cbPartTgl(c, lay) { if (!cbItem(c, 'ppart') && !cbItem(c, 'gpart') && !cbItem(c, 'fpart')) return ''; var on = cbParts(lay).length > 0;   /* 384 (owner): partition walls are an on / off row in the list */
    return '<label class="wz-row"><span><b>Partition walls</b><small>split it into rooms — size, move and add doors on the 2D layout</small></span><span class="wz-pr"></span><input type="checkbox" class="wz-sw" data-wztog="ipart"' + (on ? ' checked' : '') + '></label>'; }
  function cbPartSec(c, lay) {
    if (!cbItem(c, 'ppart') && !cbItem(c, 'gpart') && !cbItem(c, 'fpart')) return ''; var PS = cbParts(lay); if (!PS.length) return '';
    var NM = { ppart: 'Aerocon', gpart: 'Glass', fpart: 'Frosted glass' }, AD = cbIns(lay).adds || {};
    var h = '<p class="wz-lbl wz-nb" style="margin-top:14px">Partition walls</p><p class="wz-sub">Tap a wall on the <b>2D layout</b> to move it, turn it, change it to glass or add a door. Two walls meeting in an L join like one wall.</p>';
    PS.forEach(function (q, n) { var p = q[0], ds = arr(lay.places).filter(function (d) { return cbIsPD(d) && d.hp === p.pid; });
      var ox = S.cbPx === q[1] || S.psel === q[1]; h += '<div class="wz-row" style="flex-wrap:wrap;cursor:pointer" data-cbpt="px:' + q[1] + '"><span><b>' + (ox ? '▾ ' : '▸ ') + 'Wall ' + (n + 1) + ' · ' + NM[p.key] + '</b><small>' + (ds.length ? ds.map(function (d) { return (DOOR_T.filter(function (t) { return t[0] === cbDoorT(d); })[0] || [0, 'Door'])[1]; }).join(', ') : 'no door') + '</small></span><span style="display:flex;gap:6px"><button type="button" class="ts-back" data-cbpt="pick:' + q[1] + '">✎ On 2D</button><button type="button" class="ts-back" data-cbpt="del:' + q[1] + '" aria-label="Remove">🗑</button></span>' +
        (ox ? '<div class="wz-tabs" style="flex-basis:100%;margin-top:6px;align-items:center"><span style="font-size:12px;color:#6F665A;margin-right:4px">Length</span>' + szcHtml('data-cbpt', 'len:' + q[1] + ':li', num(p.len) || 1, { min: 1, cls: 'sm', lbl: 'Length' }) + '</div>' : '') + '</div>'; });
    h += '<button type="button" class="ts-back" style="margin-top:8px" data-cbpt="add">+ Add another partition wall</button>';
    return h; }
  function cbPartClick(c, lay, k) {
    var a = k.split(':');
    if (a[0] === 'add') { var pk = cbItem(c, 'ppart') ? 'ppart' : cbItem(c, 'gpart') ? 'gpart' : 'fpart', n = cbAdd(c, lay, pk); if (n < 0) return; var p = lay.places[n]; cbPid(p);
      var np = lay.places.filter(function (o) { return /part$/.test(o.key); }).length; if (np > 1) { p.x = Math.max(0.5, Math.min(num(lay.L) - 1, num(lay.L) * (np % 2 ? 0.66 : 0.33))); cbClamp(c, lay, p); }
      wzSyncRooms(c, lay); S.psel = n; S.sel3 = null; S.v2 = true; if (typeof LK2 !== 'undefined') LK2.sel = 'P:' + n; cbSync(c, lay); return; }
    if (a[0] === 'px') { S.cbPx = S.cbPx === +a[1] ? null : +a[1]; return; }   /* 388: a partition's row opens when tapped */
    if (a[0] === 'len') { S.psel = +a[1]; S.sel3 = null; cbPAct(a.slice(2).join(':')); wzSyncRooms(c, lay); return; }   /* 384 */
    if (a[0] === 'adds') { var gg = ADD_G.filter(function (g) { return g[1].some(function (z) { return z[0] === a[1]; }); })[0]; if (gg) S.cbCatOpen = gg[0]; var IA = cbIns(lay), n0 = Math.round(num((IA.adds || {})[a[1]])) || 0, n1 = Math.max(0, Math.min(9, n0 + (+a[2] || 0))); IA.adds = Object.assign({}, IA.adds); IA.adds[a[1]] = n1; if (!n1) delete IA.adds[a[1]]; for (var q8 = n1; q8 < n0; q8++) { var k8 = 'A_' + a[1] + '-' + q8; if (IA.fpos) delete IA.fpos[k8]; if (IA.asz) delete IA.asz[k8]; } return; }
    if (a[0] === 'pick') { S.psel = +a[1]; S.sel3 = null; S.v2 = true; if (typeof LK2 !== 'undefined') LK2.sel = 'P:' + a[1]; return; }
    if (a[0] === 'del') { S.psel = +a[1]; cbPAct('del'); wzSyncRooms(c, lay); return; }
    if (a[0] === 'use' || a[0] === 'bed') { var RM = cbRooms(c, lay), r = RM.rooms.filter(function (z) { return z.i === +a[1]; })[0]; if (!r) return; var IS = cbIns(lay), L0 = arr(IS.proom).filter(function (q) { return RM.at(num(q.x), num(q.y)) !== r.i; }), e = cbRoomUse(lay, RM, r) || {};
      e = Object.assign({}, e, { x: Math.round(r.cx * 4) / 4, y: Math.round(r.cy * 4) / 4 }); if (a[0] === 'use') e.use = a[2]; else e.bed = a[2]; IS.proom = L0.concat([e]); } }
  function cbJoin(c, lay, pl) {   /* 380 (owner): two partitions meeting in an L / T join flush like a normal wall — an end within 1 ft of the other wall runs into it */
    var TI = cbIT(lay), P = arr(lay.places).filter(function (o) { return /part$/.test(o.key); }); if (P.length < 2) return;
    var ext = function (a, b) { if ((a.rot === 90) === (b.rot === 90)) return; var av = a.rot === 90, al = num(a.len) || 1, aP = av ? a.x : a.y, a0 = av ? a.y : a.x, bP = av ? b.y : b.x, b0 = av ? b.x : b.y, bl = num(b.len) || 1, a1 = a0 + al, ch = false;
      if (aP + TI < b0 - 1 || aP > b0 + bl + 1) return;
      var inB = aP >= b0 - 0.05 && aP + TI <= b0 + bl + 0.05;   /* 399 (owner): an end that runs past the other wall by a little (≤ 7 in — e.g. after 75 mm → 50 mm) is trimmed flush, no stub sticking out */
      if (a0 < bP && a1 > bP - 1 && (a1 <= bP + TI + 0.01 || (inB && a1 <= bP + TI + 0.6)) && Math.abs(a1 - (bP + TI)) > 0.004) { al = bP + TI - a0; ch = true; }
      else if (a1 > bP + TI && a0 < bP + TI + 1 && (a0 >= bP - 0.01 || (inB && a0 >= bP - 0.6)) && Math.abs(a0 - bP) > 0.004) { al = a1 - bP; a0 = bP; ch = true; }
      if (!ch || al < 1) return; if (av) a.y = a0; else a.x = a0; a.len = Math.round(al * 1000) / 1000; };   /* 399: exact, so the corner is flush (1/12 rounding left a stub) */
    P.forEach(function (o) { if (o === pl) return; ext(pl, o); ext(o, pl); }); }
  var CB_FIX = { wc: [1.3, 2.2, 'WC'], sink: [1.8, 1.5, 'Basin'] };   /* 358: what stands in a toilet / WC room — width along its wall, depth out of it */
  function cbFixes(pl, lay) {   /* 358: the WC and basin of a toilet: centre (from the room's corner) + the wall its back is on; moved by hand on the 2D (pl.fx) */
    var f0 = CB_FOOT[pl.key], w = pl.rot === 90 ? num(pl.d) || f0[1] : num(pl.w) || f0[0], d = pl.rot === 90 ? num(pl.w) || f0[0] : num(pl.d) || f0[1], t = cbIT(lay), fx = pl.fx || {}, out = [];
    ['wc', 'sink'].forEach(function (k, j) { var F = CB_FIX[k], q = fx[k] || { f: 'b', x: j ? w - 0.25 - F[0] / 2 : 0.25 + F[0] / 2 }, o = cbFixAt(k, q.x, q.y == null ? 0 : q.y, w, d, t, q.f); out.push(o); });
    return { w: w, d: d, list: out }; }
  function cbFixAt(k, x, y, w, d, t, f) {   // put a fixture with its back on the nearest wall of the room (or wall f)
    var F = CB_FIX[k]; if (!f) { var ds = { b: y, f: d - y, l: x, r: w - x }; f = 'b'; Object.keys(ds).forEach(function (s2) { if (ds[s2] < ds[f]) f = s2; }); }
    var hz = f === 'b' || f === 'f', fw = hz ? F[0] : F[1], fd = hz ? F[1] : F[0];
    if (f === 'b') y = t + fd / 2; else if (f === 'f') y = d - t - fd / 2; else if (f === 'l') x = t + fw / 2; else x = w - t - fw / 2;
    x = Math.max(t + fw / 2, Math.min(w - t - fw / 2, x)); y = Math.max(t + fd / 2, Math.min(d - t - fd / 2, y));
    return { k: k, x: Math.round(x * 12) / 12, y: Math.round(y * 12) / 12, f: f, fw: fw, fd: fd }; }
  function cbClamp(c, lay, pl, noJoin) {
    if ((pl.key === 'pdoor' || pl.key === 'gdoorp') && cbDoorSnap(c, lay, pl)) return; var I = cbIn(lay), L = num(lay.L), W = num(lay.W), d, sn = function (v) { return Math.round(v * 12) / 12; };   /* 327 (owner): rooms / partitions stay inside the walls (inner face), inch steps, snap to the walls and partitions near them */
    var RG = cbRegion(c, lay, pl);   /* 361: the main room, or the wing (rooms may stand in it) */
    if (/part$/.test(pl.key)) { var XE = cbPartExt(lay, pl); if (XE) RG = { x0: XE.v ? RG.x0 : XE.lo, x1: XE.v ? RG.x1 : XE.hi, y0: XE.v ? XE.lo : RG.y0, y1: XE.v ? XE.hi : RG.y1 }; }   /* 420 (owner: one unit): a partition may run on into a joined gap, up to its outer wall */
    if (pl.len != null) { var mx = pl.rot === 90 ? RG.y1 - RG.y0 : RG.x1 - RG.x0; pl.len = Math.max(1, Math.min(pl.len, mx)); if (!noJoin && mx - pl.len < 0.5) pl.len = mx; }   /* 394: sized by hand (−1″) it stays — no snap back to full */ d = cbDims(c, pl, lay);
    var fx = [I.l, L - I.r, RG.x0, RG.x1], fy = [I.b, W - I.f, RG.y0, RG.y1]; arr(lay.places).forEach(function (o) { if (o === pl || !(o.key in CB_FOOT || /part$/.test(o.key))) return; var e = cbDims(c, o, lay); fx.push(o.x, o.x + e[0]); fy.push(o.y, o.y + e[1]); });
    var mag = function (v, sz, fs) { var b = null; fs.forEach(function (f) { [f, f - sz].forEach(function (q) { if (Math.abs(q - v) < 0.6 && (b == null || Math.abs(q - v) < Math.abs(b - v))) b = q; }); }); return b == null ? sn(v) : b; };
    pl.x = Math.max(RG.x0, Math.min(mag(pl.x, d[0], fx), RG.x1 - d[0])); pl.y = Math.max(RG.y0, Math.min(mag(pl.y, d[1], fy), RG.y1 - d[1])); cbCutPush(c, lay, pl, d); cbFreeOfDoors(c, lay, pl);
    if (/part$/.test(pl.key)) { cbPid(pl); if (!noJoin) cbJoin(c, lay, pl); arr(lay.places).forEach(function (o) { if (o.key === 'pdoor' || o.key === 'gdoorp') cbDoorSnap(c, lay, o, true); }); }   /* 358: doors stay in their partition; 380: L / T joins flush */
    if ((pl.key === 'toilet' || pl.key === 'wc') && pl.fx) { var fs = cbFixes(pl, lay); pl.fx = {}; fs.list.forEach(function (q) { pl.fx[q.k] = { x: q.x, y: q.y, f: q.f }; }); } }
  function cbAdd(c, lay, key, x, y) { var it = cbItem(c, key); if (!cbPlaceable(it)) return -1;
    if ((key === 'pdoor' || key === 'gdoorp') && !arr(lay.places).some(function (o) { return /part$/.test(o.key); })) { var pk = key === 'gdoorp' && cbItem(c, 'gpart') ? 'gpart' : cbItem(c, 'ppart') ? 'ppart' : cbItem(c, 'gpart') ? 'gpart' : 'fpart'; if (cbPlaceable(cbItem(c, pk))) cbAdd(c, lay, pk); }   /* 358: a door brings its partition */
    var pl = { key: key, x: 0, y: 0, rot: it.unit === 'rft' ? 90 : 0, len: it.unit === 'rft' ? num(lay.W) : null }, d = cbDims(c, pl);
    pl.x = x == null ? num(lay.L) / 2 - d[0] / 2 : x - d[0] / 2; pl.y = x == null ? num(lay.W) / 2 - d[1] / 2 : y - d[1] / 2;
    lay.places = arr(lay.places).concat([pl]); cbClamp(c, lay, pl); cbSync(c, lay); return lay.places.length - 1; }
  function cbDefaults(c, lay) {   // a preset without positions: put its items in sensible places
    if (Array.isArray(lay.places)) return; lay.places = []; var L = num(lay.L), W = num(lay.W), cx = 0, its = lay.items || {};
    ['toilet', 'wc'].forEach(function (k) { for (var i = 0; i < (num(its[k]) || 0); i++) { var f = CB_FOOT[k]; lay.places.push({ key: k, x: cx, y: 0, rot: 0, len: null }); cx += f[0]; } });
    if (num(its.pantry)) lay.places.push({ key: 'pantry', x: L - 6, y: 0, rot: 0, len: null });
    var px = Math.max(cx + 2, Math.min(8, L / 2));
    ['ppart', 'gpart', 'fpart'].forEach(function (k) { var v = num(its[k]) || 0; if (v) { lay.places.push({ key: k, x: px, y: 0, rot: 90, len: Math.min(v, W) }); px = Math.min(L - 1, px + 6); } });
    ['pdoor', 'gdoorp'].forEach(function (k) { for (var i = 0; i < (num(its[k]) || 0); i++) { var pt = lay.places.filter(function (p) { return p.rot === 90 && p.len; })[i]; lay.places.push({ key: k, x: pt ? Math.max(0, pt.x - 0.1) : L / 2, y: W - 4, rot: 90, len: null }); } });
    lay.places.forEach(function (p) { cbClamp(c, lay, p); });
  }
  function cbPlan(c, lay, sel, psel, only) {   // only: arrange things inside (158)
    var L = num(lay.L), W = num(lay.W), bay = num(c.bay) || 4, s = Math.min(560 / L, 330 / W, 34), ox = 30, oy = 30, t = 12, o = '';
    o += '<rect x="' + ox + '" y="' + oy + '" width="' + L * s + '" height="' + W * s + '" fill="#FBF8F3" stroke="#E2D6C4" data-floor="1"/>';
    for (var gx = 1; gx < L; gx++) o += '<line x1="' + (ox + gx * s) + '" y1="' + oy + '" x2="' + (ox + gx * s) + '" y2="' + (oy + W * s) + '" stroke="#F0EAE0" pointer-events="none"/>';
    for (var gy = 1; gy < W; gy++) o += '<line x1="' + ox + '" y1="' + (oy + gy * s) + '" x2="' + (ox + L * s) + '" y2="' + (oy + gy * s) + '" stroke="#F0EAE0" pointer-events="none"/>';
    // things inside
    arr(lay.places).forEach(function (pl, n) {
      var it = cbItem(c, pl.key), d = cbDims(c, pl), x = ox + pl.x * s, y = oy + pl.y * s, w = d[0] * s, h = d[1] * s, on = psel === n, sh = '';
      if (it && it.unit === 'rft') { var col = pl.key === 'gpart' ? '#8EC3D6' : pl.key === 'fpart' ? '#B9CDD4' : '#B9B2A6';
        sh = '<rect x="' + (x - 8) + '" y="' + (y - 8) + '" width="' + (w + 16) + '" height="' + (h + 16) + '" fill="' + (on ? '#F7DDD2' : 'transparent') + '" rx="4"/>' + '<rect x="' + x + '" y="' + y + '" width="' + Math.max(w, 5) + '" height="' + Math.max(h, 5) + '" fill="' + col + '"/>';
      } else if (pl.key === 'pdoor' || pl.key === 'gdoorp') {
        sh = '<rect x="' + (x - 4) + '" y="' + (y - 4) + '" width="' + (w + 8) + '" height="' + (h + 8) + '" fill="' + (on ? '#F7DDD2' : '#FFFFFF') + '" stroke="' + (pl.key === 'gdoorp' ? '#4E93AD' : '#8C7E6C') + '" stroke-width="2" rx="2"/>';
      } else {
        sh = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + (pl.key === 'pantry' ? '#EFE6D6' : '#EAF3F6') + '" stroke="' + (on ? '#C26445' : '#8EC3D6') + '" stroke-width="' + (on ? 3 : 1.5) + '" rx="3"/>' +
          '<text x="' + (x + w / 2) + '" y="' + (y + h / 2 + 4) + '" font-size="11" text-anchor="middle" fill="#2E2E2E" pointer-events="none">' + esc(CB_SHORT[pl.key] || (CB_FOOT[pl.key] || [0, 0, ''])[2]) + '</text>';
      }
      o += '<g data-pl="' + n + '" style="cursor:grab;touch-action:none"><title>' + esc((it ? it.name : pl.key) + (pl.len ? ' · ' + pl.len + ' ft' : '') + ' — drag to move, tap for options') + '</title>' + sh + '</g>';
    });
    // walls
    SIDES.forEach(function (side) {
      var ks = lay.walls[side], n = ks.length, len = cbLen(c, lay, side), i = 0;
      while (i < n) {
        var k = ks[i], b = cbBay(c, k), sp = cbSpan(c, k), a = i * bay, e = Math.min((i + sp) * bay, len), x1, y1, x2, y2;
        if (side === 'front') { x1 = ox + a * s; x2 = ox + e * s; y1 = y2 = oy + W * s; }
        else if (side === 'back') { x1 = ox + a * s; x2 = ox + e * s; y1 = y2 = oy; }
        else if (side === 'right') { x1 = x2 = ox + L * s; y1 = oy + W * s - a * s; y2 = oy + W * s - e * s; }
        else { x1 = x2 = ox; y1 = oy + W * s - a * s; y2 = oy + W * s - e * s; }
        var on = sel && sel.side === side && cbHead(ks, sel.i) === i, hx = Math.min(x1, x2) - 11, hy = Math.min(y1, y2) - 11, hw = Math.abs(x2 - x1) + 22, hh = Math.abs(y2 - y1) + 22;
        o += '<g' + (only ? '' : ' data-bay="' + side + ':' + i + '"') + ' style="cursor:' + (only ? 'default' : 'pointer') + '"><title>' + esc(side + ' wall, bay ' + (i + 1) + ': ' + (b ? b.name : '')) + '</title>' +
          '<rect x="' + hx + '" y="' + hy + '" width="' + hw + '" height="' + hh + '" fill="' + (on ? '#F7DDD2' : 'transparent') + '" stroke="' + (on ? '#C26445' : 'none') + '" stroke-width="2" rx="4"/>' +
          '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + cbColor(b) + '" stroke-width="' + t + '"/>' +
          (b && b.key === 'window' ? '<line x1="' + (x1 + (x2 - x1) * .2) + '" y1="' + (y1 + (y2 - y1) * .2) + '" x2="' + (x1 + (x2 - x1) * .8) + '" y2="' + (y1 + (y2 - y1) * .8) + '" stroke="#8EC3D6" stroke-width="' + (t - 5) + '"/>' : '') +
          (b && b.key === 'vent' ? '<line x1="' + (x1 + (x2 - x1) * .38) + '" y1="' + (y1 + (y2 - y1) * .38) + '" x2="' + (x1 + (x2 - x1) * .62) + '" y2="' + (y1 + (y2 - y1) * .62) + '" stroke="#8EC3D6" stroke-width="' + (t - 5) + '"/>' : '') + '</g>';
        i += sp;
      }
    });
    // resize handle (back-right corner stays, front-right corner drags)
    o += '<rect data-rzbox="1" x="' + ox + '" y="' + oy + '" width="' + L * s + '" height="' + W * s + '" fill="none" stroke="#C26445" stroke-dasharray="6 4" stroke-width="2" style="display:none" pointer-events="none"/>';
    if (!only) o += '<g data-rz="1" style="cursor:nwse-resize;touch-action:none"><title>Drag to change the size</title><circle cx="' + (ox + L * s) + '" cy="' + (oy + W * s) + '" r="14" fill="#C26445"/><path d="M' + (ox + L * s - 5) + ',' + (oy + W * s + 1) + ' l5,5 l5,-5 M' + (ox + L * s + 1) + ',' + (oy + W * s - 5) + ' l5,5 l-5,5" stroke="#fff" stroke-width="2" fill="none" pointer-events="none"/></g>';
    o += '<text x="' + (ox + L * s / 2) + '" y="' + (oy + W * s + 30) + '" font-size="11" fill="#6A6258" text-anchor="middle" letter-spacing="1" pointer-events="none">FRONT · ' + fLW(L, W) + '</text>';
    return '<svg data-plan="' + ox + ',' + oy + ',' + s + '" viewBox="0 0 ' + (L * s + 70) + ' ' + (W * s + 64) + '" style="width:100%;max-height:420px;display:block;touch-action:pan-y;user-select:none" role="img" aria-label="Your cabin plan — drag pieces onto walls or inside, tap a wall bay to change it">' + o + '</svg>';
  }
  // ------------------------------------------------------------ 158: the cabin builder in 6 simple steps (size, glass, door, rooms, look, check) + a simple wall editor
  var WZ_SIZES = [['Small', 10, 8, '1–2 people'], ['Medium', 12, 10, 'office / room'], ['Large', 20, 10, 'studio'], ['Extra large', 20, 12, 'café / stay']];
  var WZ_GLASS = [['solid', 'Mostly solid', 'windows only'], ['front', 'Glass front', 'solid back + sides'], ['most', 'Mostly glass', 'one solid wall'], ['all', 'All glass', 'glass on every wall']];
  var WZ_DOORS = [['single', 'Single door', '3 ft'], ['double', 'Double door', '6 ft'], ['slide', 'Sliding glass', '2+ panels'], ['fold', 'Tilt & fold', 'opens 100% · 3+ panels']];
  var WZ_SPAN = { slide: [2, 4], fold: [3, 6] };   /* 359 (owner): sliding needs at least 2 wall panels, tilt & fold at least 3 (bays slide / slide3 / slide4, fold / fold4…6 — migration 254) */
  function wzSpanKey(c, t, sp) { var R = WZ_SPAN[t]; if (!R) return null; for (var s2 = Math.min(R[1], Math.max(R[0], sp || R[0])); s2 >= R[0]; s2--) { var k = s2 === R[0] ? t : t + s2; if (cbBay(c, k)) return k; } return cbBay(c, t) ? t : null; }
  var WZ_SIDES = [['front', 'Front'], ['right', 'Right side'], ['left', 'Left side'], ['back', 'Back']];
  var WZ_PIECES = [['puf', 'Wall'], ['window', 'Window'], ['vent', 'Small vent'], ['glass', 'Glass'], ['frost', 'Frosted glass'], ['door', 'Door'], ['gdoor', 'Glass door'], ['pdouble', 'Double door'], ['double', 'Glass double door'], ['slide', 'Sliding glass door'], ['fold', 'Tilt & fold glass door']];
  function wzGlassWalls(g) { return { front: g !== 'solid', right: g === 'most' || g === 'all', left: g === 'most' || g === 'all', back: g === 'all' }; }
  function wzDoorKey(c, t, glassWall, sp) { var k = t === 'single' ? (glassWall ? 'gdoor' : 'door') : t === 'double' ? (glassWall ? 'double' : 'pdouble') : wzSpanKey(c, t, sp) || t; return cbBay(c, k) ? k : cbBay(c, 'door') ? 'door' : cbFill(c); }
  /* 364 (owner): what goes inside — one washroom (fittings asked), pantry setup, furniture + inside walls; design only, laid out to standard clearances */
  function cbIns(lay) { var s0 = lay.inside || (lay.inside = {});
    s0.wash = Object.assign({ basin: 'cab', cab: { wall: true, floor: false }, wc: 'wall', shower: 'normal', glass: true, wm: false, tall: false, mirror: true, fan: true, tiles: '5', graf: false, gwall: 'b' }, s0.wash || {});
    s0.pan = Object.assign({ wall: 2, chim: false, tiles: '2', fan: true }, s0.pan || {});
    s0.furn = Object.assign({ on: false, bed: 'queen', stools: true, study: false, ward: true, tv: false }, s0.furn || {});
    s0.walls = Object.assign({ on: false, fin: 'paint', feat: 'none', on2: 'bed' }, s0.walls || {});
    s0.rdoor = Object.assign({ wash: 'alu', store: 'alu', staff: 'alu' }, s0.rdoor || {}); s0.curt = Object.assign({ on: false, kind: 'sheer', col: 'white' }, s0.curt || {}); s0.furn.gym = Object.assign({ tread: false, cycle: false, weights: false, mat: false }, s0.furn.gym || {}); s0.store = Object.assign({ on: false, racks: true }, s0.store || {}); s0.sbed = s0.sbed || 'single'; if (!s0.elec) { var u0 = lay.use; s0.elec = { ac: u0 === 'wash' || u0 === 'store' ? 0 : 1, s6: u0 === 'wash' ? 1 : u0 === 'store' ? 2 : 4, s16: u0 === 'wash' || u0 === 'store' ? 0 : 1, gey: true, tv: false, inv: false }; } return s0; }
  function cbInsSet(c, lay, w, path, v) {   /* data-cbin="wash.basin:cab" (v '!' flips a yes / no) */
    var s0 = cbIns(lay), ks = path.split('.'), o = s0; for (var i = 0; i < ks.length - 1; i++) o = o[ks[i]] = o[ks[i]] || {};
    var k = ks[ks.length - 1]; o[k] = v === '!' ? !o[k] : v === 't' ? true : v === 'f' ? false : /^-?\d+$/.test(v) ? +v : v;
    if (path === 'wash.basin' && v === 'cab' && !s0.wash.cab.wall && !s0.wash.cab.floor) s0.wash.cab.wall = true;
    if (path === 'pan.wall') s0.pan.wall = Math.max(0, Math.min(6, s0.pan.wall));
    if (/^elec\./.test(path)) { var E = s0.elec; E.ac = Math.max(0, Math.min(3, +E.ac || 0)); E.s6 = Math.max(0, Math.min(16, +E.s6 || 0)); E.s16 = Math.max(0, Math.min(6, +E.s16 || 0)); }
    if (/^wash\.cab\./.test(path) && !s0.wash.cab.wall && !s0.wash.cab.floor) s0.wash.basin = 'plain';
    if (path === 'swc' && lay.use === 'staff' && num(lay.W) === 10 && (s0.swc ? num(lay.L) === 10 : num(lay.L) === 13 || num(lay.L) === 14)) { lay.L = s0.swc ? 14 : 10; cbResize(c, lay); if (w.ps) { delete (w.ps.front || {}).win; delete (w.ps.right || {}).win; } }   /* 367 */
    cbInsApply(c, lay, w); }
  /* 367 (owner): what the cabin is for — Multipurpose (lounge, office, bedroom or gym = the full studio) or a pod on its own: washroom (waterproofing always), storage room, staff room */
  var CB_USE = [['multi', 'Multipurpose', 'lounge, office, bedroom or gym'], ['wash', 'Washroom', 'a washroom on its own · waterproofing included'], ['store', 'Storage room', 'racks or an empty room'], ['staff', 'Staff room', 'bed, wardrobe, own washroom if you like'], ['pantry', 'Pantry', 'counter, wall cabinets, chimney']];   /* 387: pantry pod */
  var USE_SZ = { wash: [6, 8], store: [6, 6], staff: [10, 10], pantry: [8, 6] };   /* outside sizes; a staff room with its own washroom grows to 14 × 10 (5 × 7 washroom + single bed + wardrobe, 370) */
  function cbUse(lay) { return (lay && lay.use) || 'multi'; }
  function cbUseApply(c, lay, w, u, size) {
    var p0 = cbUse(lay), s0 = cbIns(lay); if (u !== p0) delete s0.elec;   /* 370: electrical points default per use */
    if (u === 'multi') delete lay.use; else { lay.use = u; if (S && S.o && S.o.layout === lay) S.look = []; if (cbRoofK(c, lay) === 'glass') cbRoofSet(c, lay, 'puf'); }   /* 368: a pod has no Complete the look, no glass roof */
    if (size && u !== p0) { var z = USE_SZ[u] || [12, 10]; lay.L = z[0]; lay.W = z[1]; if (u !== 'multi') { delete lay.wing; delete lay.cut; } cbResize(c, lay); }
    if (u !== 'multi') {
      w.glass = 'solid'; w.gs = null; w.rooms = false; w.pantry = false; w.windows = 0; s0.staff = false; s0.store.on = false; s0.walls.on = false;
      w.ps = { front: { wall: 'solid', door: 'single', pos: 'm' }, right: { wall: u === 'staff' ? 'win' : 'solid' }, back: { wall: 'solid' }, left: { wall: 'solid' } };
      if (u !== 'pantry') w.pantry = false;
      if (u === 'wash') { w.wash = true; s0.furn.on = false; s0.curt.on = false; }
      if (u === 'pantry') { w.wash = false; w.pantry = true; s0.furn.on = false; s0.curt.on = false; s0.pan = Object.assign({}, s0.pan, { wall: Math.max(2, +s0.pan.wall || 0) }); }
      if (u === 'store') { w.wash = false; s0.furn.on = false; s0.curt.on = false; if (s0.racks == null) s0.racks = true; }
      if (u === 'staff') { var f = s0.furn; f.on = true; f.bed = s0.sbed === 'bunk' ? 'bunk' : 'single'; f.stools = false; f.study = false; f.tv = false; if (f.ward == null) f.ward = true; f.gym = { tread: false, cycle: false, weights: false, mat: false }; w.wash = !!s0.swc; }
    } else if (p0 !== 'multi') { w.wash = false; w.pantry = false; s0.furn.on = false; w.glass = 'front'; w.ps = { front: { wall: 'glass', door: 'single', pos: 'm' }, right: { wall: 'solid' }, back: { wall: 'solid' }, left: { wall: 'solid' } }; }
    cbInsApply(c, lay, w); }
  /* 368 (owner): racks are pieces of their own — on the 2D layout, moved / sized / turned / removed / added; lay.racks [{r: 'pod' | 'store', x, y, l, d, rot}] (cabin feet) */
  function cbRackReg(c, lay, r) { if (r === 'pod') { var I = cbIn(lay); return { x: I.l, y: I.b, w: num(lay.L) - I.l - I.r, d: num(lay.W) - I.b - I.f }; }
    var p = arr(lay.places).filter(function (q) { return q.key === 'store'; })[0]; if (!p) return null; var d9 = cbDims(c, p, lay), t = cbIT(lay); return { x: p.x + t, y: p.y + t, w: d9[0] - 2 * t, d: d9[1] - 2 * t, px: p.x, py: p.y }; }
  function cbRackOn(lay) { var s0 = cbIns(lay), o = []; if (lay.use === 'store' && s0.racks !== false) o.push('pod'); if (!lay.use && s0.store.on && s0.store.racks !== false && arr(lay.places).some(function (q) { return q.key === 'store'; })) o.push('store'); return o; }
  function cbRackBox(q) { var v = q.rot === 90; return { w: v ? q.d : q.l, d: v ? q.l : q.d }; }
  function cbRackClamp(c, lay, q) { var R = cbRackReg(c, lay, q.r); if (!R) return; var mx = q.rot === 90 ? R.d : R.w; q.l = Math.max(1, Math.min(mx, Math.round(num(q.l) * 12) / 12)); q.d = Math.max(1, Math.min(2.5, num(q.d) || 1.5)); var b = cbRackBox(q);
    q.x = Math.round(Math.max(R.x, Math.min(R.x + R.w - b.w, num(q.x))) * 12) / 12; q.y = Math.round(Math.max(R.y, Math.min(R.y + R.d - b.d, num(q.y))) * 12) / 12; }
  function cbRackHit(lay, q) { var a = cbRackBox(q); return arr(lay.racks).some(function (o) { if (o === q || o.r !== q.r) return false; var b = cbRackBox(o); return q.x < o.x + b.w - 0.05 && o.x < q.x + a.w - 0.05 && q.y < o.y + b.d - 0.05 && o.y < q.y + a.d - 0.05; }); }
  function cbRackFix(c, lay) { var on = cbRackOn(lay); if (!on.length && !lay.racks) return; var K = arr(lay.racks).filter(function (q) { return on.indexOf(q.r) >= 0; });
    on.forEach(function (r) { var R = cbRackReg(c, lay, r); if (!R) return; if (R.px != null) { var mv = K.filter(function (q) { return q.r === r; })[0]; if (mv && lay._rk && lay._rk[r] && (lay._rk[r][0] !== R.x || lay._rk[r][1] !== R.y)) K.forEach(function (q) { if (q.r === r) { q.x += R.x - lay._rk[r][0]; q.y += R.y - lay._rk[r][1]; } }); }   /* the storage room moved — its racks go with it */
      if (!K.some(function (q) { return q.r === r; })) { K.push({ r: r, x: R.x, y: R.y, l: R.w, d: 1.5, rot: 0 }); if (R.d - 1.6 > 3.7) { var fk = arr((lay.walls || {}).front), bw = num(c.bay) || 4, di = -1; fk.forEach(function (k, i) { var b = cbBay(c, k); if (di < 0 && b && b.door) di = i; }); var dl = r === 'pod' && di >= 0 && (di + 0.5) * bw < num(lay.L) / 2;   /* the side rack goes on the wall away from the door */
        K.push({ r: r, x: dl ? R.x + R.w - 1.5 : R.x, y: R.y + 1.6, l: R.d - 1.6 - (r === 'pod' ? 3.2 : 0.1), d: 1.5, rot: 90 }); } }
      lay._rk = Object.assign({}, lay._rk); lay._rk[r] = [R.x, R.y]; });
    K.forEach(function (q) { cbRackClamp(c, lay, q); }); if (K.length) lay.racks = K; else delete lay.racks; }
  function cbPodFit(c, lay) {   /* 367: a washroom pod = the whole cabin is the washroom (priced as the standard toilet, drawn wall to wall) */
    if (lay.use !== 'wash') return; var R = c.rooms || {};
    arr(lay.places).forEach(function (p) { if (p.key !== 'toilet' && p.key !== 'wc') return; var rr = R[p.key] || {}; p.x = 0; p.y = 0; p.rot = 0; p.w = num(rr.w) || CB_FOOT[p.key][0]; p.d = num(rr.d) || CB_FOOT[p.key][1]; p._std = [p.w, p.d]; p._pod = 1; }); }
  function cbInsApply(c, lay, w) { var s0 = cbIns(lay); if (lay.use === 'wash') w.wash = true; else if (lay.use === 'store') w.wash = false; else if (lay.use === 'staff') { w.wash = !!s0.swc; s0.furn.on = true; s0.furn.bed = s0.sbed === 'bunk' ? 'bunk' : 'single'; } w.toilet = !!w.wash && s0.wash.shower !== 'none' && !!cbItem(c, 'toilet'); w.wc = !!w.wash && !w.toilet && !!cbItem(c, 'wc'); if (w.wash && !w.toilet && !w.wc) w.toilet = !!cbItem(c, 'toilet'); wzBuild(c, lay, w); }
  var IN_NOTE_R = '<div class="wz-note">For design only — racks are not sold by outrr. We help with the setup and leave the space ready for them. Racks you get that are fixed to the wall, we fix at ₹100 / sq ft of rack front.</div>';
  function inDoor(lay, k) { if (lay.use && !(lay.use === 'staff' && k === 'wash')) return ''; var d = cbIns(lay).rdoor[k]; return '<p class="wz-lbl wz-nb">Its door</p>' + inCards([['alu', 'Aluminium + glass', k === 'store' ? 'clear or frosted' : 'frosted glass', 'dr_alu'], ['flush', 'Flush door', 'solid, laminated', 'dr_flush']], d, 'rdoor.' + k); }   /* 368 (owner): a room inside a cabin — aluminium + glass or flush door */
  function inStep(lbl, sub, path, v, lo, hi) { return '<div class="wz-row" style="cursor:default"><span><b>' + esc(lbl) + '</b><small>' + esc(sub) + '</small></span><span class="wz-stp"><button type="button" class="wz-pm" data-cbin="' + path + ':' + (v - 1) + '"' + (v <= lo ? ' disabled' : '') + ' aria-label="Fewer">−</button><b class="wz-hv">' + v + '</b><button type="button" class="wz-pm" data-cbin="' + path + ':' + (v + 1) + '"' + (v >= hi ? ' disabled' : '') + ' aria-label="More">+</button></span></div>'; }
  function elecScreen(c, lay, w) {   /* 370 (owner): electrical points asked for every cabin and pod — design only, the points are left ready */
    var E = cbIns(lay).elec, wet = !!w.wash || lay.use === 'wash', h = '<p class="wz-lbl wz-nb" style="margin-top:18px">Electrical points</p><p class="wz-sub">We leave these points wired and ready. Each one is shown on your layout</p>';
    if (lay.use !== 'wash') h += inStep('Split AC point', E.ac ? E.ac + ' × 1.5 ton indoor unit, shown on a solid wall' : 'no AC', 'elec.ac', E.ac, 0, 3);
    h += inStep('Power sockets (6 A)', 'lights, phone, laptop, fan', 'elec.s6', E.s6, 0, 16) + inStep('Power sockets (16 A)', 'heater, microwave, kettle, iron', 'elec.s16', E.s16, 0, 6);
    if (wet) h += '<p class="wz-lbl wz-nb">Geyser point in the washroom</p>' + inChips([['t', 'Yes'], ['f', 'No']], E.gey ? 't' : 'f', 'elec.gey');
    if (lay.use !== 'wash' && lay.use !== 'store') h += '<p class="wz-lbl wz-nb">Also</p>' + inYes([['tv', 'TV + internet point'], ['inv', 'Inverter / UPS wiring']], E, 'elec');
    return h + '<div class="wz-note">For design only — the AC, geyser, inverter and appliances are not sold by outrr. We leave the points ready for them.</div>'; }
  function cbAsz(k) { var m = /^A_([a-zA-Z0-9_]+)-\d+$/.exec(k || ''); if (!m || !window.Cabin3D || !window.Cabin3D.addDef) return null; var v = num((cbIns(S.o.layout).asz || {})[k]); return v || window.Cabin3D.addDef(m[1]); }
  function cbFN(k) { var a2 = /^A_([a-zA-Z0-9_]+)-(\d+)$/.exec(k || ''); if (a2) { var z2 = ADD_N.filter(function (q) { return q[0] === a2[1]; })[0], sz2 = cbAsz(k), nm2 = z2 ? z2[1] : a2[1]; if (/^bed_/.test(a2[1]) && sz2) nm2 = ({ 3: 'Single', 4.5: 'Double', 5: 'Queen', 6: 'King' })[sz2] + ' bed'; else if (/^din\d$/.test(a2[1]) && sz2) nm2 = sz2 + ' seater dining'; return nm2; } var m = /^R\d+_\d+_([a-z]+?)\d*$/.exec(k || ''); if (m) return (CB_FURN_N[m[1]] || ({ rack: 'Rack', food: 'Pantry counter' })[m[1]] || m[1]) + ' (side room)'; return CB_FURN_N[k] || k; }   /* 380 */
  function cbMissHtml() { var M = (window.Cabin3D && window.Cabin3D.furnMiss) ? window.Cabin3D.furnMiss() : []; if (!M.length) return '';   /* 370: tell the customer what didn't fit */
    var SOL = { tv: 1, ward: 1, brack: 1 }; return '<b>Left out — no room for:</b> ' + M.map(function (k) { return esc(cbFN(k)) + (SOL[k] ? ' (needs a solid wall)' : ''); }).join(', ') + '. Make the cabin bigger, take out a piece or pick a smaller size.'; }
  function cbMissPaint() { var h = cbMissHtml(); [].forEach.call(document.querySelectorAll('.cb-miss'), function (el) { el.innerHTML = h; el.style.display = h ? '' : 'none'; }); }
  var IN_NOTE = '<div class="wz-note">For design only — sanitary fittings, taps, appliances and indoor furniture are not sold by outrr. We help with the setup and installation and leave the plumbing and electrical points ready for them.</div>';
  function inPic(k) { var S9 = function (d) { return '<svg viewBox="0 0 64 40" width="64" height="40" fill="none" stroke="#5E574E" stroke-width="1.6" stroke-linecap="round">' + d + '</svg>'; };
    return S9({ basin_plain: '<ellipse cx="32" cy="12" rx="17" ry="5"/><path d="M29 17v19h6V17"/>', basin_cab: '<ellipse cx="32" cy="8" rx="15" ry="4"/><rect x="13" y="13" width="38" height="21" rx="2"/><path d="M32 13v21M28 24h1M35 24h1"/>',
      cab_wall: '<path d="M8 4h48"/><rect x="13" y="7" width="38" height="17" rx="2"/><path d="M32 7v17"/><path d="M8 37h48" stroke-dasharray="2 3"/>', cab_floor: '<rect x="13" y="4" width="38" height="28" rx="2"/><path d="M32 4v28M16 32v4M48 32v4"/>',
      wc_wall: '<path d="M10 4v32"/><rect x="10" y="10" width="7" height="16"/><path d="M17 14h22a9 9 0 0 1 0 18H24l-7-6"/>', wc_floor: '<rect x="12" y="4" width="12" height="16" rx="2"/><path d="M24 18h16a9 9 0 0 1-2 12l-4 6H26v-6"/>',
      sh_none: '<path d="M14 30h36"/><path d="M26 20l12 12M38 20L26 32"/>', sh_normal: '<path d="M30 4v8"/><circle cx="30" cy="15" r="5"/><path d="M26 23l-2 6M30 23v6M34 23l2 6"/>', sh_div: '<path d="M24 4v8"/><circle cx="24" cy="15" r="5"/><path d="M20 23l-2 6M24 23v6M28 23l2 6"/><rect x="40" y="18" width="6" height="8" rx="2"/><path d="M43 26v6M43 32q0 4 6 4h4"/>',
      dr_alu: '<rect x="22" y="4" width="20" height="32" rx="1"/><rect x="25" y="7" width="14" height="25" fill="#E3EEF2"/><path d="M37 20h2"/>', dr_flush: '<rect x="22" y="4" width="20" height="32" rx="1" fill="#E8DCC6"/><path d="M37 20h2"/>',       sb_single: '<rect x="14" y="14" width="36" height="16" rx="2"/><rect x="14" y="8" width="8" height="6"/>', sb_bunk: '<path d="M12 4v32M52 4v32"/><rect x="12" y="10" width="40" height="7"/><rect x="12" y="26" width="40" height="7"/><path d="M46 4v12" stroke-dasharray="2 2"/>', st_rack: '<rect x="12" y="4" width="40" height="32"/><path d="M12 12h40M12 20h40M12 28h40"/><rect x="16" y="7" width="6" height="5" fill="#D9C7A8"/><rect x="30" y="15" width="8" height="5" fill="#D9C7A8"/><rect x="20" y="23" width="10" height="5" fill="#D9C7A8"/>', st_empty: '<rect x="12" y="4" width="40" height="32"/>',
      use_multi: '<rect x="8" y="6" width="48" height="28" rx="2"/><path d="M14 28h14v-6H14zM34 14h16v14H34z"/><path d="M38 18h8"/>', use_wash: '<rect x="16" y="4" width="32" height="32" rx="2"/><path d="M22 10h6v8h-6zM28 14h8a4 4 0 0 1 0 8h-8"/><circle cx="40" cy="10" r="2.5"/><path d="M38 15l-1 3M40 15v3M42 15l1 3"/>', use_store: '<rect x="16" y="4" width="32" height="32" rx="2"/><path d="M16 13h32M16 22h32M16 31h32"/><rect x="20" y="8" width="6" height="5" fill="#D9C7A8"/><rect x="32" y="17" width="8" height="5" fill="#D9C7A8"/>', use_pantry: '<rect x="10" y="18" width="44" height="16" rx="2"/><path d="M10 24h44"/><rect x="14" y="4" width="36" height="9" rx="1"/><circle cx="24" cy="21" r="1.6"/><circle cx="32" cy="21" r="1.6"/>', use_staff: '<rect x="10" y="4" width="44" height="32" rx="2"/><rect x="14" y="8" width="10" height="22" rx="1"/><rect x="14" y="8" width="10" height="5"/><rect x="42" y="8" width="8" height="14"/>', cu_sheer: '<path d="M8 6h48"/><path d="M12 6v28M16 6v28M20 6v28" stroke="#B9B2A6"/><path d="M44 6v28M48 6v28M52 6v28" stroke="#B9B2A6"/>', cu_black: '<path d="M8 6h48"/><rect x="10" y="6" width="12" height="28" fill="#8C7E6C"/><rect x="42" y="6" width="12" height="28" fill="#8C7E6C"/>', cu_both: '<path d="M8 4h48M8 8h48"/><rect x="10" y="8" width="8" height="26" fill="#8C7E6C"/><path d="M20 8v26M23 8v26" stroke="#B9B2A6"/><rect x="46" y="8" width="8" height="26" fill="#8C7E6C"/><path d="M41 8v26M44 8v26" stroke="#B9B2A6"/>', cu_roll: '<rect x="10" y="4" width="44" height="5" rx="2"/><rect x="12" y="9" width="40" height="14" fill="#D9C7A8"/><rect x="12" y="9" width="40" height="25"/>',
      fin_paint: '<rect x="10" y="6" width="44" height="28" fill="#F1ECE3"/>', fin_wallpaper: '<rect x="10" y="6" width="44" height="28"/><path d="M18 12q4 6 0 10M30 12q4 6 0 10M42 12q4 6 0 10M24 20q4 6 0 10M36 20q4 6 0 10"/>',
      ft_fluted: '<rect x="10" y="6" width="44" height="28"/><path d="M16 6v28M22 6v28M28 6v28M34 6v28M40 6v28M46 6v28"/>', ft_slats: '<rect x="10" y="6" width="44" height="28" stroke="#8A6A4C"/><path d="M15 6v28M20 6v28M25 6v28M30 6v28M35 6v28M40 6v28M45 6v28M50 6v28" stroke="#8A6A4C"/>',
      ft_stone: '<rect x="10" y="6" width="44" height="28"/><path d="M10 13h18M32 13h22M10 20h10M24 20h30M10 27h22M36 27h18M28 6v7M20 13v7M24 20v7M32 27v7"/>', ft_mirror: '<rect x="10" y="6" width="44" height="28" fill="#E3EBEE"/><path d="M18 12l8-4M18 22l18-12M30 28l14-8"/>', ft_wallpaper: '<rect x="10" y="6" width="44" height="28"/><circle cx="20" cy="14" r="3"/><circle cx="32" cy="22" r="3"/><circle cx="44" cy="14" r="3"/><circle cx="20" cy="28" r="2"/><circle cx="44" cy="28" r="2"/>' }[k] || ''); }
  function inCards(list, cur, path, multi) {   /* picture cards; multi = several may be on (cur = {key: true}) */
    return '<div class="wz-cards" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;overflow:visible">' + list.map(function (x) { var on = multi ? !!(cur || {})[x[0]] : x[0] === cur;
      return '<button type="button" data-cbin="' + path + (multi ? '.' + x[0] + ':!' : ':' + x[0]) + '" class="wz-card' + (on ? ' on' : '') + '" aria-pressed="' + on + '">' + (x[3] ? '<span class="wz-pic">' + inPic(x[3]) + '</span>' : '') + '<b>' + esc(x[1]) + '</b><small>' + esc(x[2] || '') + '</small></button>'; }).join('') + '</div>'; }
  function inChips(list, cur, path) { return '<div class="wz-tabs" style="flex-wrap:wrap">' + list.map(function (x) { var on = x[0] === cur; return '<button type="button" data-cbin="' + path + ':' + x[0] + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>'; }
  function inYes(list, o, path) { return '<div class="wz-tabs" style="flex-wrap:wrap">' + list.map(function (x) { var on = !!o[x[0]]; return '<button type="button" data-cbin="' + path + '.' + x[0] + ':!" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '">' + (on ? '✓ ' : '') + esc(x[1]) + '</button>'; }).join('') + '</div>'; }
  function inScreens(c, lay, w) {   /* one screen per room: washroom fittings, washroom finish, pantry, furniture, inside walls */
    var s0 = cbIns(lay), h = '', wa = s0.wash, pa = s0.pan, fu = s0.furn, wl = s0.walls, wr = arr(lay.places).filter(function (p) { return p.key === 'toilet' || p.key === 'wc'; })[0];
    if (w.wash) {
      h += '<p class="wz-lbl">Washroom — the fittings</p><p class="wz-sub">Sized for what you pick: ' + (wr ? fi(cbDims(c, wr, lay)[0]).replace("'-", '′ ').replace('"', '″') + ' × ' + fi(cbDims(c, wr, lay)[1]).replace("'-", '′ ').replace('"', '″') : '') + '</p>';
      h += '<p class="wz-lbl wz-nb">Basin</p>' + inCards([['plain', 'Basin only', 'on a pedestal', 'basin_plain'], ['cab', 'Basin with cabinet', 'storage under it', 'basin_cab']], wa.basin, 'wash.basin');
      if (wa.basin === 'cab') h += '<p class="wz-lbl wz-nb">Cabinet — pick one or both</p>' + inCards([['wall', 'Wall-hung', 'floats, floor stays clear', 'cab_wall'], ['floor', 'Floor-standing', 'on legs, more storage', 'cab_floor']], wa.cab, 'wash.cab', true);
      h += '<p class="wz-lbl wz-nb">WC</p>' + inCards([['wall', 'Wall-hung', 'cistern hidden in the wall', 'wc_wall'], ['floor', 'Floor-mounted', 'cistern on top', 'wc_floor']], wa.wc, 'wash.wc');
      h += '<p class="wz-lbl wz-nb">Shower</p>' + inCards([['none', 'No shower', 'WC and basin only', 'sh_none'], ['normal', 'Shower', 'overhead shower + mixer', 'sh_normal'], ['div', 'Shower with diverter', 'overhead + hand shower', 'sh_div']], wa.shower, 'wash.shower');
      if (wa.shower !== 'none') h += '<p class="wz-lbl wz-nb">Glass partition at the shower</p>' + inChips([['t', 'Yes — keeps the rest dry'], ['f', 'No']], wa.glass ? 't' : 'f', 'wash.glass');  if (cbItem(c, 'sglass')) h += cbHint(c, lay, 'sglass', 'Shower glass, supply + fix');   /* 271 */
      h += inDoor(lay, 'wash') + IN_NOTE;
      h += '<p class="wz-lbl">Washroom — storage and finish</p><p class="wz-lbl wz-nb">Also in the washroom</p>' + inYes([['wm', 'Washing machine space'], ['tall', 'Tall storage cabinet'], ['mirror', 'Mirror cabinet'], ['fan', 'Exhaust fan']], wa, 'wash');
      h += '<p class="wz-lbl wz-nb">Wall tiles</p>' + inChips([['floor', 'Floor tiles only'], ['5', 'Walls up to 5 ft'], ['full', 'Walls full height']], wa.tiles, 'wash.tiles'); if (cbItem(c, 'wtile')) h += '<p class="wz-sub">Wall tiles laying ' + rs(cbItem(c, 'wtile').price) + ' / sq ft' + (num((lay.items || {}).wtile) ? ' · ' + num(lay.items.wtile) + ' sq ft' : '') + ' · tiles by you</p>';   /* 270 */
      h += '<p class="wz-lbl wz-nb">Graffiti on a washroom wall</p>' + inChips([['f', 'No'], ['t', 'Yes']], wa.graf ? 't' : 'f', 'wash.graf');
      if (wa.graf) h += '<p class="wz-lbl wz-nb">On which wall</p>' + inChips([['b', 'Back'], ['l', 'Left'], ['r', 'Right'], ['f', 'Door side']], wa.gwall, 'wash.gwall');
    }
    if (w.pantry) {
      var pp = arr(lay.places).filter(function (p) { return p.key === 'pantry'; })[0], pl0 = pp ? cbDims(c, pp, lay)[pp.rot === 90 ? 1 : 0] : 6, mx = Math.max(1, Math.floor(pl0 / 2));
      if (pa.wall > mx) pa.wall = mx;
      h += '<p class="wz-lbl">Pantry</p><p class="wz-sub">Counter ' + fi(pl0).replace("'-", '′ ').replace('"', '″') + ' long, 2′ deep, 2′ 10″ high — drag it on the 2D layout to move it</p>';
      h += '<p class="wz-lbl wz-nb">Wall-hung cabinets above the counter</p><div class="wz-row" style="cursor:default"><span><b>' + pa.wall + ' of ' + mx + '</b><small>2 ft each, 1′ 2″ deep, 2 ft above the counter</small></span><span class="wz-stp"><button type="button" class="wz-pm" data-cbin="pan.wall:' + (pa.wall - 1) + '"' + (pa.wall <= 0 ? ' disabled' : '') + ' aria-label="Fewer cabinets">−</button><b class="wz-hv">' + pa.wall + '</b><button type="button" class="wz-pm" data-cbin="pan.wall:' + (pa.wall + 1) + '"' + (pa.wall >= mx ? ' disabled' : '') + ' aria-label="More cabinets">+</button></span></div>';
      h += '<p class="wz-lbl wz-nb">Chimney</p>' + inChips([['f', 'No chimney'], ['t', 'Wall chimney — ducted out']], pa.chim ? 't' : 'f', 'pan.chim');  if (cbItem(c, 'chim')) h += cbHint(c, lay, 'chim', 'Chimney + hob setup');   /* 271 */
      if (cbItem(c, 'pcab') && pa.wall) h += '<p class="wz-sub">Cabinets ' + rs(cbItem(c, 'pcab').price) + ' / sq ft of front' + (num((lay.items || {}).pcab) ? ' · ' + num(lay.items.pcab) + ' sq ft' : '') + '</p>';   /* 270 */
      h += '<p class="wz-lbl wz-nb">Tiles above the counter</p>' + inChips([['2', '2 ft (standard)'], ['cab', 'Up to the cabinets'], ['full', 'Full height']], pa.tiles, 'pan.tiles');
      h += '<p class="wz-lbl wz-nb">Exhaust fan in the pantry</p>' + inChips([['t', 'Yes'], ['f', 'No']], pa.fan ? 't' : 'f', 'pan.fan') + IN_NOTE;
    }
    if (fu.on && false) {   /* 385: replaced by the catalogue under the Furniture switch */
      h += '<p class="wz-lbl">Furniture</p><p class="wz-sub">Laid out for you with walking space round each piece. A piece that has no room is left out</p>';
      h += '<p class="wz-lbl wz-nb">Bed</p>' + inChips([['none', 'No bed'], ['single', 'Single'], ['double', 'Double'], ['queen', 'Queen'], ['king', 'King']], fu.bed, 'furn.bed');
      if (fu.bed !== 'none') h += '<p class="wz-sub" style="margin-top:4px">Side stools and lamps come with the bed</p>';
      h += '<p class="wz-lbl wz-nb">Also</p>' + inYes([['study', 'Study table + chair'], ['ward', 'Wardrobe'], ['tv', 'TV wall + unit']], fu, 'furn');
      h += '<p class="wz-lbl wz-nb">Bar and dining</p>' + inYes([['bar', 'Bar counter + stools'], ['brack', 'Bottle rack'], ['food', 'Food counter']], fu, 'furn');   /* 368 (owner) */
      h += '<p class="wz-lbl wz-nb">Gym corner</p>' + inYes([['tread', 'Treadmill'], ['cycle', 'Exercise cycle'], ['weights', 'Weights rack + bench'], ['mat', 'Yoga / workout mat']], fu.gym, 'furn.gym') + '<p class="wz-sub" style="margin-top:4px">For a mirror wall, pick Walls inside → Feature wall → Mirror</p>' + '<div class="wz-note cb-miss" style="background:#FBEDE7;border-color:#E9B9A6' + (cbMissHtml() ? '' : ';display:none') + '">' + cbMissHtml() + '</div>' + IN_NOTE;
    }
    if (s0.staff) h += '<p class="wz-lbl">Staff room</p><p class="wz-sub">8 ft at one end, its own door — move the partition on the 2D layout</p><p class="wz-lbl wz-nb">Bed</p>' + inCards([['single', 'Single bed', 'one person, 3 × 6′ 6″', 'sb_single'], ['bunk', 'Bunk bed', 'two people, same floor space', 'sb_bunk']], s0.sbed, 'sbed') + inDoor(lay, 'staff') + IN_NOTE;   /* 366 */
    if (s0.store.on) h += '<p class="wz-lbl">Storage room</p><p class="wz-sub">5 × 5 ft with its own walls and door — resize or move it on the 2D layout</p><p class="wz-lbl wz-nb">Racks inside</p>' + inCards([['t', 'With racks', 'metal racks on the walls', 'st_rack'], ['f', 'Empty room', 'you keep your own', 'st_empty']], s0.store.racks ? 't' : 'f', 'store.racks') + inDoor(lay, 'store') + (s0.store.racks ? IN_NOTE_R : '');
    if (s0.curt.on) { var cu = s0.curt;   /* 365 (owner): curtains / blinds on every glass wall and window, inside */
      h += '<p class="wz-lbl">Curtains on the glass</p><p class="wz-sub">On every glass wall and window, inside — shown open</p>' + inCards([['sheer', 'Sheer', 'soft light, some privacy', 'cu_sheer'], ['blackout', 'Blackout', 'full privacy, dark room', 'cu_black'], ['both', 'Sheer + blackout', 'two layers, two rods', 'cu_both'], ['roller', 'Roller blinds', 'neat, roll up to the top', 'cu_roll']], cu.kind, 'curt.kind');
      h += '<p class="wz-lbl wz-nb">Colour</p>' + inChips([['white', 'White'], ['beige', 'Beige'], ['grey', 'Grey']], cu.col, 'curt.col') + IN_NOTE.replace('sanitary fittings, taps, appliances and indoor furniture', 'curtains, blinds and indoor furniture'); }
    if (wl.on) {
      h += '<p class="wz-lbl">Walls inside</p><p class="wz-lbl wz-nb">All walls</p>' + inCards([['paint', 'Paint', 'warm white', 'fin_paint'], ['wallpaper', 'Wallpaper', 'soft leaf print', 'fin_wallpaper']], wl.fin, 'walls.fin');
      h += '<p class="wz-lbl wz-nb">Feature wall</p>' + inCards([['none', 'None', '', 'fin_paint'], ['fluted', 'Fluted panels', '', 'ft_fluted'], ['slats', 'Wood slats', '', 'ft_slats'], ['stone', 'Stone cladding', '', 'ft_stone'], ['wallpaper', 'Feature wallpaper', '', 'ft_wallpaper'], ['mirror', 'Mirror wall', 'for a gym / dance corner', 'ft_mirror']], wl.feat, 'walls.feat');
      if (wl.feat !== 'none') h += '<p class="wz-lbl wz-nb">On which wall</p>' + inChips([].concat(fu.on && fu.bed !== 'none' ? [['bed', 'Behind the bed']] : [], fu.on && fu.tv ? [['tv', 'TV wall']] : [], fu.on && (fu.gym.tread || fu.gym.cycle || fu.gym.weights) ? [['gym', 'Gym corner wall']] : [], [['back', 'Back'], ['left', 'Left'], ['right', 'Right']]), wl.on2, 'walls.on2');
      h += cbHint(c, lay, 'iwpaper', 'Wallpaper') + ['ifeat_fl', 'ifeat_sl', 'ifeat_st', 'ifeat_wp', 'ifeat_mr'].map(function (k) { return cbHint(c, lay, k, 'Feature wall'); }).join('');   /* 271 */
    }
    return h; }
  function wzRead(c, lay) {   // what the current layout looks like, in the simple words of the steps
    var gw = {}; SIDES.forEach(function (sd) { var ks = lay.walls[sd], g = 0, n = 0; ks.forEach(function (k) { var b = cbBay(c, k); if (b) { n++; if (b.glass) g++; } }); gw[sd] = n && g * 2 >= n; });
    var g = gw.front && gw.right && gw.left && gw.back ? 'all' : gw.front && (gw.right || gw.left) ? 'most' : gw.front ? 'front' : 'solid', door = 'single', side = 'front', best = 0;
    SIDES.forEach(function (sd) { lay.walls[sd].forEach(function (k) { var b = cbBay(c, k); if (b && b.door && (num(b.price) || 0) > best) { best = num(b.price) || 0; side = sd; door = wzDT(k); } }); });
    var win = 0; SIDES.forEach(function (sd) { lay.walls[sd].forEach(function (k) { if (k === 'window') win++; }); });
    var it = lay.items || {}, more = [], mainSeen = false;   // 188: doors on other walls too
    SIDES.forEach(function (sd) { lay.walls[sd].forEach(function (k) { var b = cbBay(c, k); if (!b || !b.door) return; var t = wzDT(k);
      if (!mainSeen && sd === side && t === door) { mainSeen = true; return; } more.push({ door: t, side: sd }); }); });
    return { more: more, gs: gw, glass: g, door: door, side: side, windows: win, rooms: (num(it.ppart) || 0) + (num(it.gpart) || 0) + (num(it.fpart) || 0) > 0, toilet: (num(it.toilet) || 0) > 0, wc: (num(it.wc) || 0) > 0, pantry: (num(it.pantry) || 0) > 0, exhaust: (num(it.exhaust) || 0) > 0, wash: (num(it.toilet) || 0) + (num(it.wc) || 0) > 0 };
  }
  function cbRoofK(c, lay) { return /glass/i.test(lay.roof || '') ? 'glass' : num((lay.items || {}).ceiling) > 0 ? 'pufc' : 'puf'; }   /* 353: the 3 roofs the customer picks from */
  function cbRoofSet(c, lay, k) { var rs0 = arr(c.roofs), r = rs0.filter(function (x) { return k === 'glass' ? /glass/i.test(x.name) : /puf/i.test(x.name); })[0]; if (!r) return false;
    lay.roof = r.name; lay.items = Object.assign({}, lay.items); if (k === 'glass') lay.items.solar = 0; var ci = (arr(c.items).filter(function (x) { return x.key === 'ceiling'; })[0]);
    if (k === 'pufc') { if (!ci) return false; lay.items.ceiling = 1; if ((!lay.ceiling_type || /gypsum/i.test(lay.ceiling_type)) && arr(c.ceilings).length) lay.ceiling_type = (arr(c.ceilings).filter(function (z) { return !/gypsum/i.test(z.name); })[0] || c.ceilings[0]).name; } else if (ci) lay.items.ceiling = 0; return true; }
  var WZ_ORD = ['front', 'right', 'back', 'left'], WZ_SN = { front: 'Front', right: 'Right side', back: 'Back side', left: 'Left side' };   /* 355 (owner): each side asked on its own — wall, entrance, door type, where on the wall */
  function wzDT(k) { return /^fold/.test(k) ? 'fold' : /^slide/.test(k) ? 'slide' : k === 'double' || k === 'pdouble' ? 'double' : 'single'; }
  function wzPs(c, lay, w) {   // per-side choices read from the layout the first time
    if (w.ps) return w.ps; var ps = {};
    SIDES.forEach(function (sd) { var ks = lay.walls[sd] || [], g = 0, n = 0, wl = [], door = null, pos = 'm', span = 0, ws = lay.winsz || {};
      ks.forEach(function (k, i) { var b = cbBay(c, k); if (!b) return; if (k === 'window') { var z = ws[sd + ':' + i] || []; wl.push({ i: i, w: z[0] || 2.5, h: z[1] || 3.5, s: z[2] || 3 }); } if (b.door) { if (!door) { door = wzDT(k); pos = i; span = cbSpan(c, k); } return; } n++; if (b.glass) g++; });
      ps[sd] = { wall: n && g * 2 >= n ? 'glass' : wl.length ? 'win' : 'solid', door: door, pos: pos }; if (door === 'fold' || door === 'slide') ps[sd].span = span; if (door === 'fold' && n <= 1) ps[sd].wall = 'fold'; if (wl.length) ps[sd].win = wl; });
    w.windows = 0; return (w.ps = ps);
  }
  function wzLook(g, ps) {   // a starting look sets the walls, keeps the entrances
    var gw = wzGlassWalls(g), o = {}; SIDES.forEach(function (sd) { var p = (ps || {})[sd] || {}; o[sd] = { wall: gw[sd] ? 'glass' : g === 'solid' && (sd === 'front' || sd === 'right') ? 'win' : 'solid', door: p.door || null, pos: p.pos == null ? 'm' : p.pos }; });
    if (!SIDES.some(function (sd) { return o[sd].door; })) o.front.door = 'single'; return o;
  }
  function wzPsWith(ps, sd, ch) { var o = JSON.parse(JSON.stringify(ps)); o[sd] = Object.assign({}, o[sd], ch); return o; }
  function cbH(lay) { return +lay.hclear > 6 ? +lay.hclear : /^10/.test(lay.height || '') ? 10 : 8.5; }   /* 355: clear height typed in ft + in (7–11 ft) */
  function cbShapeUI(c, lay, o) {
    var wg = cbWing(c, lay), ct = cbCut(c, lay), sh = wg ? (lay.wing.shape || 'L') : 'rect', bay = num(c.bay) || 4, f = function (v) { return fi(v).replace("'-", '′ ').replace('"', '″'); }, h = '';
    var tb = function (k, on, t, dis) { return '<button type="button" data-cbw="' + k + '" class="' + (on ? 'on' : '') + '"' + (dis ? ' disabled' : '') + '>' + t + '</button>'; };
    var ico = function (k) { var r = k === 'rect' ? '<rect x="4" y="6" width="28" height="18"/>' : k === 'L' ? '<path d="M4 6h28v12H18v8H4z"/>' : k === 'T' ? '<path d="M4 6h28v12H24v8H12v-8H4z"/>' : '<path d="M4 6h28v18H12l-8-8z"/>'; return '<svg viewBox="0 0 36 30" width="34" height="28" fill="#F3EEE6" stroke="#5E574E" stroke-width="1.6">' + r + '</svg>'; };
    h += '<p class="wz-lbl wz-nb">Shape</p><div class="wz-tabs cb-shp">' + [['rect', 'Rectangle'], ['L', 'L-shape'], ['T', 'T-shape']].map(function (x) { return '<button type="button" data-cbw="shape:' + x[0] + '" class="' + (sh === x[0] ? 'on' : '') + '">' + ico(x[0]) + '<span>' + x[1] + '</span></button>'; }).join('') + '</div>';
    var cutH = function () {   /* 362: the cut corner is its own choice (also with a wing), sized in ft + inches */
      var o2 = '<p class="wz-lbl wz-nb">Cut a corner on the slant</p><div class="wz-tabs cb-shp">' + '<button type="button" data-cbw="cut:0" class="' + (ct ? '' : 'on') + '">' + ico('rect') + '<span>No cut</span></button><button type="button" data-cbw="cut:1" class="' + (ct ? 'on' : '') + '">' + ico('cut') + '<span>Cut a corner</span></button></div>';
      if (!ct) return o2;
      var L = num(lay.L), W = num(lay.W), rw = function (k, lbl, v, hi) { var b9 = function (d, t) { var nv = Math.round((v + d / 12) * 12) / 12; return '<button type="button" class="wz-pm" data-cbw="' + k + ':' + d + '" aria-label="' + lbl + ' ' + t + '" style="width:auto;min-width:40px;padding:0 7px;border-radius:18px;font-size:12px"' + (nv < 1 - 1e-6 || nv > hi + 1e-6 ? ' disabled' : '') + '>' + t + '</button>'; };
        return '<div class="wz-row" style="cursor:default;flex-wrap:wrap;gap:6px"><span><b>' + lbl + '</b><small>1 ft to ' + f(hi) + '</small></span>' + szcHtml('data-cbw', k, v, { min: 1, max: hi, lbl: lbl }) + '</div>'; };   /* 412 */
      o2 += '<p class="wz-lbl wz-nb">Which corner</p><div class="wz-tabs" style="flex-wrap:wrap">' + [['fl', 'Front left'], ['fr', 'Front right'], ['bl', 'Back left'], ['br', 'Back right']].map(function (x) { return tb('cc:' + x[0], ct.corner === x[0], x[1], (o.cpar && DS_SOLO && !S.site && x[0] === 'bl') || !cbCutOk(lay, x[0])); }).join('') + '</div>';
      if (wg) o2 += '<p class="wz-sub" style="margin-top:2px">Corners on the wing\'s side can\'t be cut</p>';
      o2 += '<p class="wz-lbl wz-nb">Cut size</p>' + rw('ca', 'Along the ' + ct.xs, ct.ax, L - 2) + rw('cb', 'Along the ' + ct.zs + ' side', ct.bz, W - 2);
      return o2 + '<p class="wz-sub" style="margin-top:6px">Slanted wall ' + f(ct.len) + ' · main room ' + Math.round(L * W - ct.ax * ct.bz / 2) + ' sq ft · its wall is set in Walls &amp; entrances</p>'; };
    if (!wg) return h + '<p class="wz-sub" style="margin-top:4px">An L or T adds a wing on one side — one room, the wall between them open</p>' + cutH();
    var par = o.cpar && DS_SOLO && !S.site;
    h += '<p class="wz-lbl wz-nb">Wing on the</p><div class="wz-tabs">' + WZ_ORD.map(function (s2) { var n0 = cbN(c, lay, s2), bad = n0 < (sh === 'T' ? 4 : 3) || (par && (s2 === 'back' || s2 === 'left')); return tb('side:' + s2, wg.side === s2, WZ_SN[s2].replace(' side', ''), bad); }).join('') + '</div>';
    var n0 = cbN(c, lay, wg.side), row = function (k, lbl, sub, v, lo, hi) { return '<div class="wz-row" style="cursor:default"><span><b>' + lbl + '</b><small>' + sub + '</small></span><span class="wz-stp"><button type="button" class="wz-pm" data-cbw="' + k + ':-1" aria-label="' + lbl + ' less"' + (v <= lo ? ' disabled' : '') + '>−</button><b class="wz-hv">' + v + '</b><button type="button" class="wz-pm" data-cbw="' + k + ':1" aria-label="' + lbl + ' more"' + (v >= hi ? ' disabled' : '') + '>+</button></span></div>'; };
    h += '<p class="wz-lbl wz-nb">Wing size</p>' + row('n', 'Along the ' + WZ_SN[wg.side].replace(' side', '').toLowerCase(), wg.n + ' wall panels · ' + f(wg.u1 - wg.u0), wg.n, 2, n0 - (sh === 'T' ? 2 : 1)) + '<div class="wz-row" style="cursor:default"><span><b>Out from it</b><small>' + (num(c.W && c.W.min) || 8) + '–' + (num(c.W && c.W.max) || 20) + ' ft</small></span>' + szcHtml('data-cbw', 'd', wg.o.d, { mode: 'ft', min: num(c.W && c.W.min) || 8, max: num(c.W && c.W.max) || 20, lbl: 'Out from it' }) + '</div>';   /* 412 */
    if (sh === 'L') h += '<p class="wz-lbl wz-nb">At which end</p><div class="wz-tabs">' + tb('at:l', wg.at === 0, 'Left end') + tb('at:r', wg.at + wg.n >= n0, 'Right end') + '</div><p class="wz-sub" style="margin-top:4px">As seen from outside, facing the ' + WZ_SN[wg.side].replace(' side', '').toLowerCase() + '</p>';
    else h += row('at', 'From the left end', wg.at + ' panel' + (wg.at === 1 ? '' : 's') + ' · ' + f(wg.u0), wg.at, 1, n0 - wg.n - 1);
    return h + '<p class="wz-sub" style="margin-top:6px">Whole floor ' + Math.round(num(lay.L) * num(lay.W) - (ct ? ct.ax * ct.bz / 2 : 0) + wg.L * wg.W) + ' sq ft · the wing gets its own walls in Walls &amp; entrances</p>' + cutH();
  }
  function cbShapeAct(c, lay, w, k) {   /* 360 */
    var q = k.split(':'), wg = lay.wing, n0;
    if (q[0] === 'cut') { if (w.ps) delete w.ps.cut; if (q[1] === '1') lay.cut = { corner: ['fl', 'fr', 'br', 'bl'].filter(function (k2) { return cbCutOk(lay, k2) && !(k2 === 'bl' && o9(lay)); })[0] || 'fr', ax: num(c.bay) || 4, bz: num(c.bay) || 4 }; else delete lay.cut; }
    else if (q[0] === 'shape') { if (q[1] === 'rect') { delete lay.wing; if (w.ps) SIDES.forEach(function (s2) { delete w.ps['w_' + s2]; }); }
      else { var sd = wg && wg.side || 'front'; if (cbN(c, lay, sd) < (q[1] === 'T' ? 4 : 3)) sd = WZ_ORD.filter(function (s2) { return cbN(c, lay, s2) >= (q[1] === 'T' ? 4 : 3); })[0]; if (!sd) { toast('The cabin is too small for a wing — make it longer first'); return; }
        n0 = cbN(c, lay, sd); lay.wing = Object.assign({ n: 2, d: num(c.W && c.W.min) || 8 }, wg || {}, { side: sd, shape: q[1] }); lay.wing.at = q[1] === 'T' ? Math.max(1, Math.floor((n0 - lay.wing.n) / 2)) : 0; if (q[1] === 'T') lay.wing.n = Math.min(lay.wing.n, n0 - 2); } }
    else if (q[0] === 'cc' && lay.cut) { lay.cut.corner = q[1]; if (w.ps) delete w.ps.cut; }
    else if ((q[0] === 'ca' || q[0] === 'cb') && lay.cut) { var kk = q[0] === 'ca' ? 'ax' : 'bz'; lay.cut[kk] = Math.round(((num(lay.cut[kk]) || 4) + (+q[1]) / 12) * 12) / 12; }   /* 362: ±1″ / ±1′ */
    else if (!wg) return;
    else if (q[0] === 'side') { wg.side = q[1]; n0 = cbN(c, lay, q[1]); wg.n = Math.min(wg.n, n0 - (wg.shape === 'T' ? 2 : 1)); wg.at = wg.shape === 'T' ? Math.max(1, Math.floor((n0 - wg.n) / 2)) : 0; if (w.ps) SIDES.forEach(function (s2) { delete w.ps['w_' + s2]; }); }
    else if (q[0] === 'n') { var e0 = wg.at + wg.n; wg.n = Math.max(2, wg.n + (+q[1])); if (wg.shape !== 'T' && wg.at > 0) wg.at = Math.max(0, e0 - wg.n); }
    else if (q[0] === 'd') wg.d = Math.round(((num(wg.d) || 8) + (+q[1])) * 12) / 12;
    else if (q[0] === 'at') { n0 = cbN(c, lay, wg.side); wg.at = q[1] === 'l' ? 0 : q[1] === 'r' ? n0 - wg.n : Math.max(1, Math.min(n0 - wg.n - 1, wg.at + (+q[1]))); }
    if (lay.cut && !cbCutOk(lay, lay.cut.corner)) { lay.cut.corner = ['fl', 'fr', 'br', 'bl'].filter(function (k2) { return cbCutOk(lay, k2) && !(k2 === 'bl' && o9(lay)); })[0]; if (w.ps) delete w.ps.cut; }   /* 362: the wing moved onto the cut's side */
    wzPs(c, lay, w); cbWing(c, lay); cbCut(c, lay); wzBuild(c, lay, w); arr(lay.places).forEach(function (p) { cbClamp(c, lay, p); });
  }
  function o9(lay) { return !!(S && S.o && S.o.cpar && DS_SOLO && !S.site); }   /* against the parapet: back + left are on it — cut the front right by default */
  function wzOrd(lay) { var o = WZ_ORD.slice(), wg = lay && lay.wing; if (lay && lay.cut && lay.walls && lay.walls.cut) o.push('cut'); if (wg && SIDES.indexOf(wg.side) >= 0) WZ_ORD.forEach(function (s2) { if (s2 !== WG_SH[wg.side]) o.push('w_' + s2); }); return o; }   /* 360: the wing's outer sides come after the main ones */
  function wzSN(sd) { if (sd === 'cut') return 'Slanted wall'; return /^w_/.test(sd) ? 'Wing · ' + WZ_SN[sd.slice(2)].replace(/ side$/, '').toLowerCase() + ' side' : WZ_SN[sd]; }
  function wzOpen(c, lay, sd, p) { var bay = num(c.bay) || 4, at = +p.pos || 0, sp = p.span || (WZ_SPAN[p.door] || [1])[0], O = /^w_/.test(sd) ? lay.wing || lay : lay; return Math.max(1, Math.min((at + sp) * bay, cbLen(c, O, sd.replace(/^w_/, ''))) - at * bay - 0.33); }   /* clear opening, less the frame */
  function wzLvOpts(t, O) { var lo = t === 'fold' ? 3 : 2, out = []; for (var n = Math.max(lo, Math.ceil(O / 4.5)); n <= Math.min(t === 'fold' ? 8 : 4, Math.floor(O / 2)); n++) out.push(n); if (!out.length) out.push(lo); return out; }
  function wzLeaves(c, lay, sd, p) { var O = wzOpen(c, lay, sd, p), op = wzLvOpts(p.door, O), v;
    if (p.door === 'slide') { v = parseInt(lay.tracks || '2', 10) || 2; return Math.max(2, v); }
    v = +((lay.leaves || {})[sd]) || 0; if (op.indexOf(v) < 0) v = op.reduce(function (b, n) { return Math.abs(O / n - 3) < Math.abs(O / b - 3) ? n : b; }, op[0]); return v; }
  function wzLeavesUI(c, lay, sd, p, n) {   /* 359 (owner): how many wall panels the sliding / tilt & fold door takes, and how wide each glass panel is */
    var R = WZ_SPAN[p.door], bay = num(c.bay) || 4, sp = p.span || R[0], mx = R[0]; for (var s2 = R[0]; s2 <= Math.min(R[1], n); s2++) if (wzSpanKey(c, p.door, s2) === (s2 === R[0] ? p.door : p.door + s2)) mx = s2;
    var O = wzOpen(c, lay, sd, p), f = function (v) { return fi(v).replace("'-", '′ ').replace('"', '″'); }, h = '';
    h += '<p class="wz-lbl wz-nb">How wide</p><div class="wz-row" style="cursor:default"><span><b>' + sp + ' wall panels</b><small>opening about ' + f(O) + ' · ' + (mx > R[0] ? R[0] + '–' + mx + ' panels on this wall' : 'all this wall takes') + '</small></span><span class="wz-stp"><button type="button" class="wz-pm" data-wzsp="' + sd + ':-1" aria-label="Narrower"' + (sp <= R[0] ? ' disabled' : '') + '>−</button><b class="wz-hv">' + sp + '</b><button type="button" class="wz-pm" data-wzsp="' + sd + ':1" aria-label="Wider"' + (sp >= mx ? ' disabled' : '') + '>+</button></span></div>';
    if (p.door === 'slide') {
      var tr = arr(c.tracks); if (tr.length) h += '<p class="wz-lbl wz-nb">Glass panels · width of each</p>' + wzCards(tr.map(function (t) { var nn = parseInt(t.name, 10) || 2; return [t.name, nn + ' panels × ' + f(O / nn), t.name + ' · all slide']; }), lay.tracks || tr[0].name, 'data-wztrk', function (t) { return wzTry(c, lay, function (l2) { l2.tracks = t[0]; }); });
    } else {
      var lv = wzLeaves(c, lay, sd, p);
      h += '<p class="wz-lbl wz-nb">Glass panels · width of each</p><div class="wz-tabs" style="flex-wrap:wrap">' + wzLvOpts('fold', O).map(function (nn) { return '<button type="button" data-wzlv="' + sd + ':' + nn + '" class="' + (nn === lv ? 'on' : '') + '">' + nn + ' × ' + f(O / nn) + '</button>'; }).join('') + '</div>';
      var fd = (lay.fdir || {})[sd] || 'r';
      h += '<p class="wz-lbl wz-nb">They fold to</p><div class="wz-tabs">' + [['l', 'Left'], ['s', 'Both sides'], ['r', 'Right']].map(function (x) { return '<button type="button" data-wzfd="' + sd + ':' + x[0] + '" class="' + (fd === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div><p class="wz-sub" style="margin-top:4px">The glass stacks there when it is fully open — as seen from outside</p>';
    }
    return h; }
  var WG_SH = { front: 'back', back: 'front', right: 'left', left: 'right' };
  function cbWing(c, lay) {   /* 360 (owner): an L / T shaped cabin = the main box + a wing on one side. lay.wing = {side, at (first bay), n (bays along), d (depth ft), L, W, walls}; wing L / W are its own x / z sizes */
    var o = lay && lay.wing; if (!o || typeof o !== 'object' || SIDES.indexOf(o.side) < 0) return null;
    var bay = num(c.bay) || 4, n0 = cbN(c, lay, o.side), len0 = cbLen(c, lay, o.side); if (n0 < 3) return null;
    o.n = Math.max(2, Math.min(n0 - 1, Math.floor(num(o.n) || 2))); o.at = Math.max(0, Math.min(n0 - o.n, Math.floor(num(o.at) || 0)));
    o.d = Math.max(num(c.W && c.W.min) || 8, Math.min(num(c.W && c.W.max) || 20, Math.round(num(o.d) || 8)));
    var u0 = o.at * bay, u1 = o.at + o.n >= n0 ? len0 : Math.min((o.at + o.n) * bay, len0), ln = u1 - u0, Lm = num(lay.L), Wm = num(lay.W), hz = o.side === 'front' || o.side === 'back';
    if (ln < (num(c.L && c.L.min) || 8)) { o.n = Math.min(n0 - 1, o.n + 1); u1 = o.at + o.n >= n0 ? len0 : Math.min((o.at + o.n) * bay, len0); ln = u1 - u0; }   /* 377: a wing running to the end of its side takes the last (odd-sized) bay too */
    o.L = hz ? ln : o.d; o.W = hz ? o.d : ln;
    var x = o.side === 'front' || o.side === 'back' ? u0 : o.side === 'right' ? Lm : -o.d, y = o.side === 'front' ? Wm : o.side === 'back' ? -o.d : Wm - u1;
    return { o: o, side: o.side, shared: WG_SH[o.side], at: o.at, n: o.n, x: x, y: y, L: o.L, W: o.W, u0: u0, u1: u1 };
  }
  function cbWallBlock(c, lay, sd) { if (lay && lay.use === 'wash') { var nw = cbN(c, lay, sd), zw = []; for (var iw = 0; iw < nw; iw++) zw.push(0); return zw; }   /* 367: a washroom pod — the room is the cabin, every panel is free */   /* 359: wall panels with a toilet / WC / pantry or a partition end right behind them (inside) — no door there */
    var L = num(lay.L), W = num(lay.W), bay = num(c.bay) || 4, n = cbN(c, lay, sd), out = [], I = cbIn(lay), tol = 0.6;
    for (var i = 0; i < n; i++) out.push(false);
    var ct0 = lay.cut && cbCut(c, lay); if (ct0 && (sd === ct0.xs || sd === ct0.zs)) { var r0 = sd === ct0.xs ? ct0.xt : ct0.zt; for (var ic = r0[0]; ic < r0[1] && ic < n; ic++) out[ic] = 'cut'; }
    var wg0 = lay.wing && lay.walls && cbWing(c, lay); if (wg0 && wg0.side === sd) for (var i0 = wg0.at; i0 < wg0.at + wg0.n && i0 < n; i0++) out[i0] = 'wing';
    arr(lay.places).forEach(function (p) { if (!(p.key in CB_FOOT || /part$/.test(p.key)) || p.key === 'pdoor' || p.key === 'gdoorp') return; var d = cbDims(c, p, lay), x0 = p.x, y0 = p.y, x1 = p.x + d[0], y1 = p.y + d[1], u0, u1, on;
      if (sd === 'front') { on = y1 >= W - I.f - tol; u0 = x0; u1 = x1; } else if (sd === 'back') { on = y0 <= I.b + tol; u0 = x0; u1 = x1; } else if (sd === 'right') { on = x1 >= L - I.r - tol; u0 = W - y1; u1 = W - y0; } else { on = x0 <= I.l + tol; u0 = W - y1; u1 = W - y0; }
      if (!on) return; if (/part$/.test(p.key)) { u0 -= 0.4; u1 += 0.4; }
      for (var j = 0; j < n; j++) if (Math.min(u1, (j + 1) * bay) - Math.max(u0, j * bay) > 0.25) out[j] = true; });
    return out; }
  function wzBuild(c, lay, w) {   // walls from the simple choices: glass level, one main door, windows on solid walls, a vent by the toilet
    var gw = w.gs || wzGlassWalls(w.glass), solid = cbBay(c, 'puf') ? 'puf' : cbFill(c), glass = cbBay(c, 'glass') ? 'glass' : solid;
    if (w.ps) {   /* 355: per side */
      gw = {}; var dl = [], WS = {};
      var side1 = function (O, sd, pk) { var p = w.ps[pk] || (w.ps[pk] = { wall: pk === sd ? 'solid' : ((w.ps[sd] || {}).wall === 'fold' ? 'glass' : (w.ps[sd] || {}).wall || 'solid') }), n = cbN(c, O, sd), ks = [], gl = p.wall === 'glass'; if (pk === sd) gw[sd] = gl || p.wall === 'fold';
        for (var i = 0; i < n; i++) ks.push(gl || p.wall === 'fold' ? glass : solid);
        O.walls = O.walls || {}; O.walls[sd] = ks;
        if (p.wall === 'fold') { p.door = 'fold'; if (!p.span) p.span = Math.min(6, n); }   /* 359: a "Tilt & fold" wall = one bi-fold door across it, glass beside it */
        if (lay.use) { if (p.wall !== 'win') p.wall = 'solid'; if (p.door) p.door = 'single'; }   /* 368 (owner): a pod = PUF walls (a staff room / washroom may have a window) + one aluminium glass swing door */
        if (p.door) { var dk = lay.use && cbBay(c, 'gdoor') ? 'gdoor' : wzDoorKey(c, p.door, gl || p.wall === 'fold', Math.min(p.span || 0, n)), sp = cbSpan(c, dk); if (sp > n) { dk = wzDoorKey(c, 'single', gl); sp = 1; } if (WZ_SPAN[p.door] && /^(slide|fold)/.test(dk)) p.span = sp;
          var at = p.pos === 'l' ? 0 : p.pos === 'r' ? n - sp : p.pos === 'm' ? Math.floor((n - sp) / 2) : Math.max(0, Math.min(n - sp, +p.pos || 0));
          var blk = cbWallBlock(c, O === lay ? lay : cbWingLay(c, lay), sd), fits = function (a0) { for (var q = a0; q < a0 + sp; q++) if (blk[q]) return false; return a0 >= 0 && a0 + sp <= n; };   /* 359 (owner): rooms inside come first — no door where a toilet / pantry / partition stands behind the wall */
          if (!fits(at)) { var bst = null; for (var a2 = 0; a2 + sp <= n; a2++) if (fits(a2) && (bst == null || Math.abs(a2 - at) < Math.abs(bst - at))) bst = a2; if (bst != null) at = bst; }
          if (p.pos === 'l' || p.pos === 'r' || p.pos === 'm' || at !== +p.pos) p.pos = at;
          cbSet(c, O, sd, at, dk); if (pk === sd) dl.push({ side: sd, door: p.door }); if (/^fold/.test(dk)) { lay.leaves = Object.assign({}, lay.leaves); lay.leaves[pk] = wzLeaves(c, lay, pk, p); } }
        if (p.wall === 'win' && cbBay(c, 'window')) {   /* 356 (owner): windows only on wall panels (never where the door is), each with its own size and place */
          var k2 = O.walls[sd], fr = [], bw2 = num(c.bay) || 4, ln2 = cbLen(c, O, sd); k2.forEach(function (k, i) { if (k === solid && Math.min((i + 1) * bw2, ln2) - i * bw2 >= 2.4) fr.push(i); });   // never on a narrow end panel
          if (!Array.isArray(p.win)) { p.win = []; fr.forEach(function (i, j) { if (j % 2 === (fr.length > 1 ? 1 : 0)) p.win.push({ i: i, w: 2.5, h: 3.5, s: 3 }); }); }
          var used = {}; p.win = p.win.filter(function (x) { var i = +x.i; if (fr.indexOf(i) < 0 || used[i]) { var nb = fr.filter(function (f) { return !used[f]; }).sort(function (u, v) { return Math.abs(u - i) - Math.abs(v - i); })[0]; if (nb == null) return false; i = nb; } used[i] = 1; x.i = i; k2[i] = 'window'; WS[pk + ':' + i] = [+x.w || 2.5, +x.h || 3.5, +x.s || 3]; return true; });
        } };
      SIDES.forEach(function (sd) { side1(lay, sd, sd); });
      var CT = cbCut(c, lay); if (CT) { side1(lay, 'cut', 'cut'); [[CT.xs, CT.xr], [CT.zs, CT.zr]].forEach(function (q) { var kq = lay.walls[q[0]]; for (var iq = q[1][0]; iq < q[1][1] && iq < kq.length; iq++) kq[iq] = 'cutx'; }); } else if (lay.walls) delete lay.walls.cut;   /* 361 */
      var WG = cbWing(c, lay); if (WG) { SIDES.forEach(function (sd) { if (sd === WG.shared) { var n9 = cbN(c, WG.o, sd), k9 = []; for (var i9 = 0; i9 < n9; i9++) k9.push('open'); WG.o.walls = WG.o.walls || {}; WG.o.walls[sd] = k9; } else side1(WG.o, sd, 'w_' + sd); });
        var km = lay.walls[WG.side]; for (var i8 = WG.at; i8 < WG.at + WG.n && i8 < km.length; i8++) km[i8] = 'open';  if (lay.proj && Array.isArray(lay.proj.sides) && lay.proj.sides.indexOf(WG.side) >= 0) lay.proj = Object.assign({}, lay.proj, { sides: lay.proj.sides.filter(function (x) { return x !== WG.side; }) }); if (lay.proj && !lay.proj.sides.length && c.proj && c.proj.required) { var alt = ['front', 'right', 'left', 'back'].filter(function (x) { return x !== WG.side && !(lay.sill && lay.sill[x] != null); })[0]; if (alt) lay.proj.sides = [alt]; } }   /* a required projection moves to another free side */   /* 360: the wing's own walls; the shared wall is open on both */
      lay.winsz = WS;
      w.gs = gw; if (dl.length) { w.side = dl[0].side; w.door = dl[0].door; w.more = dl.slice(1); }
    } else {
    SIDES.forEach(function (sd) { var n = cbN(c, lay, sd), ks = []; for (var i = 0; i < n; i++) ks.push(gw[sd] ? glass : solid); lay.walls[sd] = ks; });
    var dk = wzDoorKey(c, w.door, gw[w.side]), n0 = cbN(c, lay, w.side), sp = cbSpan(c, dk);
    if (sp > n0) { dk = wzDoorKey(c, 'single', gw[w.side]); sp = 1; }
    cbSet(c, lay, w.side, Math.max(0, Math.floor((n0 - sp) / 2)), dk);
    arr(w.more).forEach(function (md) {   // 188: more doors, each on its wall (middle of the free solid / glass bays)
      var n1 = cbN(c, lay, md.side), k1 = wzDoorKey(c, md.door, gw[md.side]), s1 = cbSpan(c, k1), ks1 = lay.walls[md.side];
      if (s1 > n1) { k1 = wzDoorKey(c, 'single', gw[md.side]); s1 = 1; }
      var free = []; for (var i1 = 0; i1 + s1 <= n1; i1++) { var ok = true; for (var j1 = 0; j1 < s1; j1++) { var b1 = cbBay(c, ks1[i1 + j1]); if (!b1 || b1.door || ks1[i1 + j1] === '-') ok = false; } if (ok) free.push(i1); }
      if (free.length) cbSet(c, lay, md.side, free[Math.floor((free.length - 1) / 2)], k1);
    });
    }
    var left = w.windows || 0, order = ['front', 'right', 'left', 'back'], placed = true;
    if (w.toilet || w.wc) { var lk = lay.walls.left, vi = lk.indexOf(solid); if (vi < 0) { lk = lay.walls.back; vi = lk.indexOf(solid); if (vi >= 0) lay.walls.back[vi] = 'vent'; } else lay.walls.left[vi] = 'vent'; }
    while (left > 0 && placed) { placed = false; for (var oi = 0; oi < order.length && left > 0; oi++) { var ks2 = lay.walls[order[oi]], free = []; ks2.forEach(function (k, i) { if (k === solid) free.push(i); }); if (free.length) { ks2[free[Math.floor(free.length / 2)]] = 'window'; left--; placed = true; } } }
    var it = {}, k0; for (k0 in (lay.items || {})) it[k0] = lay.items[k0];
    // 188: what is already placed stays where it is (and its size); a switch only adds one when there is none, or removes them all
    var has = function (k) { return lay.places.some(function (p) { return p.key === k; }); }, RP = ['ppart', 'gpart', 'fpart', 'pdoor', 'gdoorp'];
    var IS0 = lay.inside, stOn = !!(IS0 && IS0.store && IS0.store.on);   /* 366: storage room */
    lay.places = arr(lay.places).filter(function (p) { return !((p.key === 'store' && !stOn) || (p.key === 'toilet' && !w.toilet) || (p.key === 'wc' && !w.wc) || (p.key === 'pantry' && !w.pantry) || (RP.indexOf(p.key) >= 0 && !w.rooms)); });
    var W = num(lay.W), L = num(lay.L), x = lay.places.filter(function (p) { return p.key === 'toilet' || p.key === 'wc'; }).reduce(function (m, p) { return Math.max(m, p.x + cbDims(c, p)[0]); }, 0);
    if (w.toilet && cbItem(c, 'toilet') && !has('toilet')) { lay.places.push({ key: 'toilet', x: x, y: 0, rot: 0, len: null }); x += 4; }
    if (w.wc && cbItem(c, 'wc') && !has('wc')) { lay.places.push({ key: 'wc', x: x, y: 0, rot: 0, len: null }); x += 4; }
    if (stOn && cbItem(c, 'store') && !has('store')) { lay.places.push({ key: 'store', x: x, y: 0, rot: 0, len: null }); x += 5; }
    if (w.pantry && cbItem(c, 'pantry') && !has('pantry')) lay.places.push({ key: 'pantry', x: Math.max(0, L - 6), y: 0, rot: 0, len: null });
    if (w.rooms && !RP.some(has)) { var pk = w.glass === 'most' || w.glass === 'all' ? 'gpart' : 'ppart', px = Math.max(x + 2, Math.round(L / 3)); lay.places.push({ key: pk, x: px, y: 0, rot: 90, len: W }); lay.places.push({ key: pk === 'gpart' ? 'gdoorp' : 'pdoor', x: Math.max(0, px - 0.1), y: Math.max(0, W - 4), rot: 90, len: null }); }
    ['ppart', 'gpart', 'fpart', 'pdoor', 'gdoorp', 'toilet', 'wc', 'pantry', 'store'].forEach(function (k) { if (k in it || lay.places.some(function (p) { return p.key === k; })) it[k] = 0; });
    var IS = lay.inside;
    if (IS && IS.staff && w.rooms) { var sp9 = lay.places.filter(function (p) { return /part$/.test(p.key) && p.rot === 90; })[0], dr9 = lay.places.filter(function (p) { return p.key === 'pdoor' || p.key === 'gdoorp'; })[0], L9 = num(lay.L), W9 = num(lay.W);   /* 365 (owner): staff room = 8 ft at the right end, its own door; the pantry stays out of it */
      if (sp9 && !sp9._staff) { sp9.x = Math.max(6, L9 - 8.2); sp9.y = 0; sp9.len = W9; sp9._staff = 1; if (dr9) { dr9._staff = 1; dr9.x = Math.max(0, sp9.x - 0.1); dr9.y = Math.max(0, W9 - 4); dr9.rot = 90; } }
      if (sp9) lay.places.forEach(function (p) { if (p.key === 'pantry' && p.x + cbDims(c, p, lay)[0] > sp9.x) p.x = Math.max(0, sp9.x - cbDims(c, p, lay)[0] - 0.3); }); }
    /* 364: the washroom grows 2′ 6″ for a washing machine; one exhaust fan where it is asked (washroom / pantry each) */
    if (IS && IS.wash) lay.places.forEach(function (p) { if (p.key !== 'toilet' && p.key !== 'wc') return; var sh = IS.wash.shower !== 'none', tw = (sh ? 5 : 4) + (IS.wash.wm ? 2.5 : 0), td = sh ? 7 : CB_FOOT[p.key][1];   /* standard: WC + basin 4 × 4 (× 6 with room to move), + shower 5 × 7, + washing machine 2′ 6″ wider; a size set by hand is kept */
      if (p._pod && lay.use === 'wash') return; if (!p._std || (num(p.w) === p._std[0] && num(p.d) === p._std[1])) { p.w = tw; p.d = td; p._std = [tw, td]; } });
    cbPodFit(c, lay); if (lay.use !== 'wash') arr(lay.places).forEach(function (p) { if (p._pod) { delete p._pod; delete p._std; } });
    if (cbItem(c, 'exhaust')) { var wet = lay.places.filter(function (p) { return IS ? ((p.key === 'toilet' || p.key === 'wc') && IS.wash && IS.wash.fan) || (p.key === 'pantry' && IS.pan && IS.pan.fan) : p.key === 'toilet' || p.key === 'wc' || p.key === 'pantry'; }).length; it.exhaust = (IS || w.exhaust) && wet ? Math.min(wet, num(cbItem(c, 'exhaust').max) || 6) : 0; }   // 159: one exhaust fan per wet area
    lay.items = it; lay.places.forEach(function (p) { cbClamp(c, lay, p); }); cbSync(c, lay);
  }
  // 159: feet and inches, the plan with measurements, and the 3D view
  function fLW(L, W) { L = num(L); W = num(W); function f(v) { v = Math.round(v * 12); var a = Math.floor(v / 12), i = v - a * 12; return i ? a + '′ ' + i + '″' : a + '′'; } return L === Math.round(L) && W === Math.round(W) ? L + ' × ' + W + ' ft' : f(L) + ' × ' + f(W); }   /* 396: sizes never as 27.8333 ft */
  function fi(v) { v = Math.round(num(v) * 12); var f = Math.floor(v / 12), i = v - f * 12; return f + "'" + (i ? '-' + i + '"' : '-0"'); }
  function wzDims(c, lay) {   // the layout seen from the top, every size in ft-in
    var L = num(lay.L), W = num(lay.W), bay = num(c.bay) || 4, pj = lay.proj && Array.isArray(lay.proj.sides) ? lay.proj.sides : [], dep = num(c.proj && c.proj.depth) || 1.5;
    var pad = { front: pj.indexOf('front') >= 0 ? dep : 0, back: pj.indexOf('back') >= 0 ? dep : 0, left: pj.indexOf('left') >= 0 ? dep : 0, right: pj.indexOf('right') >= 0 ? dep : 0 };
    var s = Math.min(520 / (L + pad.left + pad.right), 360 / (W + pad.front + pad.back), 30), ox = 58 + pad.left * s, oy = 50 + pad.back * s, o = '', FC = '#2E2E2E', DC = '#9C4127';
    var X = function (x) { return Math.round((ox + x * s) * 10) / 10; }, Y = function (y) { return Math.round((oy + y * s) * 10) / 10; };
    var dim = function (x1, y1, x2, y2, t, off, vert) {   // a dimension line with ticks and its text
      var r = ''; if (vert) { r += '<line x1="' + (x1 + off) + '" y1="' + y1 + '" x2="' + (x1 + off) + '" y2="' + y2 + '" stroke="' + DC + '" stroke-width="1"/>'; [y1, y2].forEach(function (y) { r += '<line x1="' + (x1 + off - 4) + '" y1="' + (y + 4) + '" x2="' + (x1 + off + 4) + '" y2="' + (y - 4) + '" stroke="' + DC + '" stroke-width="1.4"/>'; });
        r += '<text x="' + (x1 + off + (off < 0 ? -4 : 4)) + '" y="' + ((+y1 + +y2) / 2 + 4) + '" font-size="11" fill="' + DC + '" text-anchor="' + (off < 0 ? 'end' : 'start') + '">' + t + '</text>'; }
      else { r += '<line x1="' + x1 + '" y1="' + (y1 + off) + '" x2="' + x2 + '" y2="' + (y1 + off) + '" stroke="' + DC + '" stroke-width="1"/>'; [x1, x2].forEach(function (x) { r += '<line x1="' + (x - 4) + '" y1="' + (y1 + off + 4) + '" x2="' + (+x + 4) + '" y2="' + (y1 + off - 4) + '" stroke="' + DC + '" stroke-width="1.4"/>'; });
        r += '<text x="' + ((+x1 + +x2) / 2) + '" y="' + (y1 + off + (off < 0 ? -4 : 12)) + '" font-size="11" fill="' + DC + '" text-anchor="middle">' + t + '</text>'; }
      return r; };
    // pergola projection (dashed) and gutter
    pj.forEach(function (sd) { var x = sd === 'right' ? L : sd === 'left' ? -dep : 0, y = sd === 'front' ? W : sd === 'back' ? -dep : 0, w = sd === 'front' || sd === 'back' ? L : dep, h = sd === 'front' || sd === 'back' ? dep : W;
      o += '<rect x="' + X(x) + '" y="' + Y(y) + '" width="' + (w * s).toFixed(1) + '" height="' + (h * s).toFixed(1) + '" fill="#F4EFE6" stroke="#8C7E6C" stroke-dasharray="5 4"/>';
      if (sd === 'front') o += dim(X(L), Y(W), X(L), Y(W + dep), fi(dep) + ' pergola', 8, true); });
    if (SIDES.indexOf(lay.gutter) >= 0) { var g = lay.gutter, go = (pad[g] || 0) + 0.6, gx1 = g === 'right' ? L + go : g === 'left' ? -go : 0, gx2 = g === 'right' ? L + go : g === 'left' ? -go : L, gy1 = g === 'front' ? W + go : g === 'back' ? -go : 0, gy2 = g === 'front' ? W + go : g === 'back' ? -go : W;
      o += '<line x1="' + X(gx1) + '" y1="' + Y(gy1) + '" x2="' + X(gx2) + '" y2="' + Y(gy2) + '" stroke="#3C3C3C" stroke-width="4"/><circle cx="' + X(gx2) + '" cy="' + Y(gy2) + '" r="5" fill="#3C3C3C"/>'; }
    o += '<rect x="' + X(0) + '" y="' + Y(0) + '" width="' + (L * s).toFixed(1) + '" height="' + (W * s).toFixed(1) + '" fill="#FBF8F3"/>';
    // things inside, with their sizes
    arr(lay.places).forEach(function (pl) { var it = cbItem(c, pl.key), d = cbDims(c, pl), x = X(pl.x), y = Y(pl.y), w = d[0] * s, h = d[1] * s;
      if (it && it.unit === 'rft') { o += '<rect x="' + x + '" y="' + y + '" width="' + Math.max(w, 4) + '" height="' + Math.max(h, 4) + '" fill="' + (pl.key === 'gpart' ? '#8EC3D6' : pl.key === 'fpart' ? '#B9CDD4' : '#B9B2A6') + '"/>';
        o += '<text x="' + (+x + w / 2 + (pl.rot === 90 ? 8 : 0)) + '" y="' + (+y + h / 2 + (pl.rot === 90 ? 4 : -6)) + '" font-size="10" fill="#4A4640" text-anchor="' + (pl.rot === 90 ? 'start' : 'middle') + '">' + esc((it.name || '').replace(/ — .*$/, '').replace(/ \(.*\)$/, '')) + ' ' + fi(pl.len) + '</text>'; return; }
      if (pl.key === 'pdoor' || pl.key === 'gdoorp') { o += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#fff" stroke="' + (pl.key === 'gdoorp' ? '#4E93AD' : '#8C7E6C') + '" stroke-width="1.5"/>'; return; }
      o += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + (pl.key === 'pantry' ? '#EFE6D6' : '#EAF3F6') + '" stroke="#8EC3D6" stroke-width="1.2"/><text x="' + (+x + w / 2) + '" y="' + (+y + h / 2 - 1) + '" font-size="10.5" font-weight="700" fill="#2E2E2E" text-anchor="middle">' + esc((CB_FOOT[pl.key] || [0, 0, ''])[2]) + '</text><text x="' + (+x + w / 2) + '" y="' + (+y + h / 2 + 11) + '" font-size="9.5" fill="#6A6258" text-anchor="middle">' + fi(d[0]) + ' × ' + fi(d[1]) + '</text>'; });
    // walls, each piece with its width (front and right chains)
    var DH = lay.full_doors === true ? '' : " · 8'-0\" high";
    SIDES.forEach(function (side) { var ks = lay.walls[side] || [], len = cbLen(c, lay, side), i = 0;
      while (i < ks.length) { var k = ks[i], b = cbBay(c, k), sp = cbSpan(c, k), a = i * bay, e = Math.min((i + sp) * bay, len), x1, y1, x2, y2;
        if (side === 'front') { x1 = X(a); x2 = X(e); y1 = y2 = Y(W); } else if (side === 'back') { x1 = X(a); x2 = X(e); y1 = y2 = Y(0); } else if (side === 'right') { x1 = x2 = X(L); y1 = Y(W - a); y2 = Y(W - e); } else { x1 = x2 = X(0); y1 = Y(W - a); y2 = Y(W - e); }
        o += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + cbColor(b) + '" stroke-width="8"/>';
        if (k === 'window' || k === 'vent') o += '<line x1="' + (+x1 + (x2 - x1) * .25) + '" y1="' + (+y1 + (y2 - y1) * .25) + '" x2="' + (+x1 + (x2 - x1) * .75) + '" y2="' + (+y1 + (y2 - y1) * .75) + '" stroke="#8EC3D6" stroke-width="4"/>';
        if (side === 'front') o += dim(x1, y1, x2, y2, fi(e - a), 14 + pad.front * s + (pad.front ? 4 : 0) + (lay.gutter === 'front' ? 12 : 0));
        if (side === 'right') o += dim(x1, y2, x2, y1, fi(e - a), 14 + pad.right * s + (lay.gutter === 'right' ? 12 : 0), true);
        if (b && b.door) { var mx = (+x1 + +x2) / 2, my = (+y1 + +y2) / 2, ins = side === 'front' ? [0, -14] : side === 'back' ? [0, 20] : side === 'right' ? [-8, 0] : [8, 0];
          o += '<text x="' + (mx + ins[0]) + '" y="' + (my + ins[1]) + '" font-size="10" fill="#4A4640" text-anchor="' + (side === 'right' ? 'end' : side === 'left' ? 'start' : 'middle') + '">' + esc((b.name || '').replace(/ \(.*\)$/, '')) + (k === 'slide' && lay.tracks ? ' · ' + esc(lay.tracks) : '') + DH + '</text>'; }
        i += sp; } });
    o += dim(X(0), Y(0), X(L), Y(0), fi(L) + ' outside', -16 - pad.back * s - (lay.gutter === 'back' ? 12 : 0));
    o += dim(X(0), Y(0), X(0), Y(W), fi(W), -16 - pad.left * s - (lay.gutter === 'left' ? 12 : 0), true);
    var H = fi(cbH(lay));
    var vw = (L + pad.left + pad.right) * s + 130, vh = (W + pad.front + pad.back) * s + 110;
    o += '<text x="' + X(L / 2) + '" y="' + (vh - 8) + '" font-size="11" fill="#6A6258" text-anchor="middle" letter-spacing="1">FRONT · clear height ' + H + ' · area ' + (L * W) + ' sq ft</text>';
    return '<svg viewBox="0 0 ' + vw.toFixed(0) + ' ' + vh.toFixed(0) + '" style="width:100%;display:block" role="img" aria-label="Your layout with measurements in feet and inches">' + o + '</svg>';
  }
  var V3 = [['3d', '3D'], ['360', '360°'], ['inside', 'Inside'], ['top', 'Top'], ['front', 'Front'], ['right', 'Right'], ['back', 'Back'], ['left', 'Left']];
  function wzAuto(st, w, lay) { var it = lay.items || {}; return st === 0 ? 'top' : st === 1 ? (w.side || 'front') : st === 2 ? 'inside' : st === 3 ? (C3.st === 2 ? 'cut' : 'top') : st === 4 ? '3d' : st === 5 ? ((num(it.ceiling) || 0) > 0 ? 'inside' : '3d') : '360'; }
  var C3 = { st: 0 };   // 0 not loaded, 1 loading, 2 ready, -1 not possible (no WebGL)
  function mount3d() {
    var el = document.getElementById('cb3d'); if (!el || !S || !S.wz) return;
    var hd = S.pdp && document.querySelector('header'), box = el.parentNode; if (box && box.classList.contains('wz-3d')) box.style.top = (hd ? Math.max(0, Math.round(hd.getBoundingClientRect().height)) : 52) + 'px';   // stay under the store header
    if (C3.st === 2) { try { if (!C3.ev) { C3.ev = 1; window.Cabin3D.onEvent(on3d); }
      arr(S.o.layout.places).forEach(function (p) { if (/part$/.test(p.key)) cbJoin(PRODS[S.id].cz.cabin, S.o.layout, p); });   /* 399: corners flush before every draw (old plans too) */
      window.Cabin3D.show(el, PRODS[S.id].cz.cabin, S.o.layout, S.view3, { sel: S.sel3 ? { bay: S.sel3 } : S.psel != null ? { pl: S.psel } : null, furn: DS_SOLO && S.studio ? (S.o.layout.inside && ((S.o.layout.inside.furn && S.o.layout.inside.furn.on) || S.o.layout.inside.staff) ? 'custom' : 'none') : S.furn || 'none', mvGate: !!(DS_SOLO && S.studio), mv: !!S.mv3c, night: S.night || false, site: S.studio ? tsOpts() : null, studio: !!(DS_SOLO && S.studio && !S.site), look: DS_SOLO && S.studio && !S.site && lookArr().length ? lookNow() : null }); cbMissPaint(); } catch (er) { C3.st = -1; if (window.console) console.warn(er); } return; }
    if (C3.st !== 0) return;
    try { var cv = document.createElement('canvas'); if (!(cv.getContext('webgl2') || cv.getContext('webgl'))) { C3.st = -1; return; } } catch (er) { C3.st = -1; return; }
    C3.st = 1;
    var ready = function () { C3.st = window.Cabin3D ? 2 : -1; if (S && S.pdp && document.getElementById('cbStage')) cbStage(); mount3d(); };   // 3D ready: show its views, furniture and edit bar
    try { new Function('u', 'return import(u)')('/cabin3d.js?v=289').then(ready, function () { C3.st = -1; }); }   // dynamic import: not touched by the page's <head> changes
    catch (er) { var sc = document.createElement('script'); sc.type = 'module'; sc.src = '/cabin3d.js?v=289'; sc.onload = ready; sc.onerror = function () { C3.st = -1; }; document.body.appendChild(sc); }
  }
  function wzIso(c, lay, small) {   // a 3D-looking sketch of the layout (front + right side), like the drawings
    var L = num(lay.L), W = num(lay.W), H = cbH(lay), bay = num(c.bay) || 4, C = 0.866, Sn = 0.5;
    var P = function (x, y, z) { return [(x - y) * C, (x + y) * Sn - z]; }, pts = function (a) { return a.map(function (p) { var q = P(p[0], p[1], p[2]); return q[0].toFixed(2) + ',' + q[1].toFixed(2); }).join(' '); };
    var poly = function (a, f, st, op) { return '<polygon points="' + pts(a) + '" fill="' + f + '" stroke="' + (st || '#2E2E2E') + '" stroke-width="' + (small ? 0.12 : 0.08) + '"' + (op ? ' fill-opacity="' + op + '"' : '') + '/>'; };
    var fr = (lay.frame || '').toLowerCase(), FC = /grey/.test(fr) ? '#8A8A8A' : /white/.test(fr) ? '#CFCFCF' : /wood/.test(fr) ? '#8B5A2B' : '#2E2E2E', o = '';
    o += poly([[-0.4, W + 0.4, -0.8], [L + 0.4, W + 0.4, -0.8], [L + 0.4, W + 0.4, 0], [-0.4, W + 0.4, 0]], '#6E6A63', 'none');
    o += poly([[L + 0.4, -0.4, -0.8], [L + 0.4, W + 0.4, -0.8], [L + 0.4, W + 0.4, 0], [L + 0.4, -0.4, 0]], '#5A564F', 'none');
    var wall = function (side) {
      var ks = lay.walls[side], len = side === 'front' ? L : W, i = 0, r = '';
      var q = function (u, z) { return side === 'front' ? [u, W, z] : [L, W - u, z]; };
      while (i < ks.length) {
        var k = ks[i], b = cbBay(c, k), sp = cbSpan(c, k), a = i * bay, e = Math.min((i + sp) * bay, len), gl = b && b.glass;
        r += poly([q(a, 0), q(e, 0), q(e, H), q(a, H)], gl ? (k === 'frost' ? '#D5E3E8' : '#BFDCE6') : '#F1EFEA', FC, gl ? 0.95 : 1);
        if (k === 'window') r += poly([q(a + (e - a) * .2, 3.2), q(e - (e - a) * .2, 3.2), q(e - (e - a) * .2, 6.4), q(a + (e - a) * .2, 6.4)], '#BFDCE6', FC);
        if (k === 'vent') r += poly([q(a + (e - a) * .3, 6.6), q(e - (e - a) * .3, 6.6), q(e - (e - a) * .3, 7.6), q(a + (e - a) * .3, 7.6)], '#BFDCE6', FC);
        if (b && b.door) { var lv = /^fold/.test(k) ? Math.max(3, sp + 1) : sp > 1 ? 2 : 1; for (var j = 0; j < lv; j++) { var a1 = a + 0.2 + j * (e - a - 0.4) / lv, e1 = a + 0.2 + (j + 1) * (e - a - 0.4) / lv; r += poly([q(a1, 0), q(e1, 0), q(e1, 7.2), q(a1, 7.2)], gl ? '#A9D0DD' : '#D9D4CB', FC); } }
        i += sp;
      }
      return r;
    };
    o += wall('right') + wall('front');
    var rf = /glass/i.test(lay.roof || '') ? '#BFDCE6' : '#E4E1DA';
    o += poly([[-0.5, -0.5, H + 0.5], [L + 0.5, -0.5, H + 0.5], [L + 0.5, W + 0.5, H + 0.5], [-0.5, W + 0.5, H + 0.5]], rf, FC, /glass/i.test(lay.roof || '') ? 0.85 : 1);
    o += poly([[-0.5, W + 0.5, H], [L + 0.5, W + 0.5, H], [L + 0.5, W + 0.5, H + 0.5], [-0.5, W + 0.5, H + 0.5]], FC, FC);
    o += poly([[L + 0.5, -0.5, H], [L + 0.5, W + 0.5, H], [L + 0.5, W + 0.5, H + 0.5], [L + 0.5, -0.5, H + 0.5]], FC, FC);
    var xs = [], ys = []; [[-1, -1, -1], [L + 1, -1, -1], [L + 1, W + 1, -1], [-1, W + 1, -1], [-1, -1, H + 1], [L + 1, -1, H + 1], [L + 1, W + 1, H + 1], [-1, W + 1, H + 1]].forEach(function (p) { var q = P(p[0], p[1], p[2]); xs.push(q[0]); ys.push(q[1]); });
    var x0 = Math.min.apply(null, xs), y0 = Math.min.apply(null, ys);
    return '<svg viewBox="' + x0.toFixed(1) + ' ' + y0.toFixed(1) + ' ' + (Math.max.apply(null, xs) - x0).toFixed(1) + ' ' + (Math.max.apply(null, ys) - y0).toFixed(1) + '" style="width:100%;height:100%;display:block" aria-hidden="true">' + o + '</svg>';
  }
  function wzElev(c, lay, side, selI) {   // one wall, flat: tap a panel to change it
    var ks = lay.walls[side], len = cbLen(c, lay, side), bay = num(c.bay) || 4, H = 8.5, s = 26, o = '', i = 0, FC = '#2E2E2E';
    o += '<rect x="0" y="' + H * s + '" width="' + len * s + '" height="10" fill="#6E6A63"/><rect x="-4" y="-8" width="' + (len * s + 8) + '" height="8" fill="' + FC + '"/>';
    while (i < ks.length) {
      var k = ks[i], b = cbBay(c, k), sp = cbSpan(c, k), a = i * bay * s, e = Math.min((i + sp) * bay, len) * s, w = e - a, gl = b && b.glass, on = selI === i;
      o += '<g data-wp="' + i + '" style="cursor:pointer"><title>' + esc((b ? b.name : '') + ' — tap to change') + '</title><rect x="' + a + '" y="0" width="' + w + '" height="' + H * s + '" fill="' + (gl ? (k === 'frost' ? '#D5E3E8' : '#BFDCE6') : '#F1EFEA') + '" stroke="' + FC + '" stroke-width="2"/>';
      if (k === 'window') o += '<rect x="' + (a + w * .18) + '" y="' + 3 * s + '" width="' + w * .64 + '" height="' + 3.3 * s + '" fill="#BFDCE6" stroke="' + FC + '" stroke-width="2"/>';
      if (k === 'vent') o += '<rect x="' + (a + w * .3) + '" y="' + 6.5 * s + '" width="' + w * .4 + '" height="' + s + '" fill="#BFDCE6" stroke="' + FC + '" stroke-width="2"/>';
      if (b && b.door) { var lv = /^fold/.test(k) ? Math.max(3, sp + 1) : sp > 1 ? 2 : 1; for (var j = 0; j < lv; j++) o += '<rect x="' + (a + 4 + j * (w - 8) / lv) + '" y="' + (H - 7.2) * s + '" width="' + (w - 8) / lv + '" height="' + 7.2 * s + '" fill="none" stroke="' + FC + '" stroke-width="3"/>'; }
      if (on) o += '<rect x="' + (a + 3) + '" y="3" width="' + (w - 6) + '" height="' + (H * s - 6) + '" fill="none" stroke="#C26445" stroke-width="6" rx="4"/>';
      o += '</g>'; i += sp;
    }
    return '<svg viewBox="-6 -12 ' + (len * s + 12) + ' ' + (H * s + 26) + '" style="width:100%;max-height:230px;display:block" role="img" aria-label="' + esc(side) + ' wall — tap a panel to change it">' + o + '</svg>';
  }
  function wzCards(list, cur, attr, priceOf, pic) {   // picture cards; price shown as +₹ over the cheapest choice
    var tot = list.map(function (x) { return priceOf(x); }), ok = tot.filter(function (t) { return t != null; }), lo = ok.length ? Math.min.apply(null, ok) : 0;
    return '<div class="wz-cards">' + list.map(function (x, i) {
      var t = tot[i], tag = t == null ? 'not possible here' : t === lo ? 'included' : '+' + rs(t - lo);
      return '<button type="button" ' + attr + '="' + esc(x[0]) + '" class="wz-card' + (x[0] === cur ? ' on' : '') + '"' + (t == null ? ' disabled' : '') + '>' + (pic ? '<span class="wz-pic">' + pic(x) + '</span>' : '') + '<b>' + esc(x[1]) + '</b><small>' + esc(x[2] ? x[2] + ' · ' + tag : tag) + '</small></button>';
    }).join('') + '</div>';
  }
  function wzTry(c, lay, f) { var l2 = cbClone(lay); f(l2); var q = cabin(c, l2); return q.ok ? q.total : null; }
  // ---- 2026-11-18 step 1 "Where": lawn or a Delhi builder-floor terrace (looks only — never changes the price or the order).
  // A terrace: plot size, corner plot (road left / right), parapet, higher neighbour walls, what is already on the roof
  // (mumty, lift room, shafts, rooms — each on a wall or free, sized, dragged in 3D, never on top of each other), and the
  // cabin placed on it (drag it, turn its front). Plot coords: x from the left, z from the back (pd = front / road).
  var TS_PLOTS = [['100', 20, 45], ['125', 25, 45], ['200', 30, 60], ['300', 40, 67], ['400', 40, 90], ['500', 50, 90]];
  var AU = function () { try { return localStorage.getItem('outrr_area_unit') === 'm' ? 'm' : 'yd'; } catch (e) { return 'yd'; } }, plotLab = function (g) { return AU() === 'm' ? Math.round(+g * 0.836127) + ' sq m' : g + ' sq yd'; };   // plot size in sq yd (gaj) or sq m
  // 201: Quick setup (3 questions) for customers; Detailed for staff / CSP (Sales mode), ?pro=1, or anyone who opened it once
  window.tsFull = function () { try { if (/[?&]pro=1\b/.test(location.search)) localStorage.setItem('outrr_ts_mode', 'full'); } catch (e) {} if (window.ASSIST && window.ASSIST.name) return true; try { return localStorage.getItem('outrr_ts_mode') === 'full'; } catch (e) { return false; } };
  var TS_KIND = { mumty: ['Mumty (staircase room)', 'Mumty'], lift: ['Lift room', 'Lift room'], shaft: ['Shaft (open duct)', 'Shaft'], room: ['Room already built', 'Room'], ac: ['AC outdoor unit', 'AC unit'], troom: ['Temporary room (net / PVC sheet)', 'Temp room'] };
  var TS_BH = { mumty: 9, lift: 11, shaft: 3, room: 9, troom: 8 };   // = cabin3d.js BH_: a block's height when not typed
  var TS_CUTS = [['bl', 'Back-left'], ['br', 'Back-right'], ['fl', 'Front-left'], ['fr', 'Front-right']];   // 193: corners cut (front = road side)
  var TS_WALLS = [['left', 'Left wall'], ['right', 'Right wall'], ['back', 'Back wall'], ['front', 'Front wall'], ['free', 'Free']];
  var TS_ROT = [[0, 'Road side'], [90, 'Right'], [180, 'Back'], [270, 'Left']];
  function tsNew(lay) { var t = { kind: 'terrace', plot: '200', pw: 30, pd: 60, corner: '', par: 3, tanks: true, rot: 0, high: {}, blocks: [] }; tsPlot(t, 30, 60, lay, true); return t; }
  function tsDims(t, lay) { return (num(t.rot) || 0) % 180 ? [num(lay.W), num(lay.L)] : [num(lay.L), num(lay.W)]; }
  function tsWall(t, b, side) {   // put a block against a wall (keeps its place along that wall)
    var P = 0.75; b.side = side;
    if (side === 'left') b.x = P; else if (side === 'right') b.x = t.pw - P - b.w; else if (side === 'back') b.z = P; else if (side === 'front') b.z = t.pd - P - b.d;
    b.x = Math.max(P, Math.min(t.pw - P - b.w, b.x)); b.z = Math.max(P, Math.min(t.pd - P - b.d, b.z));
  }
  // 244: a roof of any shape — t.outline [[x, z], …] ft (= cabin3d olPts / olRectOut); it wins over the 4 corner cuts
  function olGet(t) { var O = t && t.outline; if (!O || O.length < 3) return null; var P = O.map(function (q) { return [num(q[0]), num(q[1])]; }), a = 0;
    P.forEach(function (q, i) { var n = P[(i + 1) % P.length]; a += q[0] * n[1] - n[0] * q[1]; }); return a < 0 ? P.reverse() : P; }
  function olIn(P, x, z) { var c = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++) { var xi = P[i][0], zi = P[i][1], xj = P[j][0], zj = P[j][1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; }
  function olOut(P, r, M) { var x0 = r.x - M + 0.02, x1 = r.x + r.w + M - 0.02, z0 = r.z - M + 0.02, z1 = r.z + r.d + M - 0.02;
    for (var i = 0; i <= 4; i++) for (var j = 0; j <= 4; j++) if (!olIn(P, x0 + (x1 - x0) * i / 4, z0 + (z1 - z0) * j / 4)) return true;
    return P.some(function (q) { return q[0] > x0 && q[0] < x1 && q[1] > z0 && q[1] < z1; }); }
  function olFromCuts(t) { var C = t.cuts || {}, pw = num(t.pw), pd = num(t.pd), P = [], q, c = function (k) { var x = C[k]; return x && (x.type === 'notch' || x.type === 'slant') ? { type: x.type, a: num(x.a), b: num(x.b) } : null; };
    q = c('bl'); P = P.concat(!q ? [[0, 0]] : q.type === 'notch' ? [[0, q.b], [q.a, q.b], [q.a, 0]] : [[0, q.b], [q.a, 0]]);
    q = c('br'); P = P.concat(!q ? [[pw, 0]] : q.type === 'notch' ? [[pw - q.a, 0], [pw - q.a, q.b], [pw, q.b]] : [[pw - q.a, 0], [pw, q.b]]);
    q = c('fr'); P = P.concat(!q ? [[pw, pd]] : q.type === 'notch' ? [[pw, pd - q.b], [pw - q.a, pd - q.b], [pw - q.a, pd]] : [[pw, pd - q.b], [pw - q.a, pd]]);
    q = c('fl'); P = P.concat(!q ? [[0, pd]] : q.type === 'notch' ? [[q.a, pd], [q.a, pd - q.b], [0, pd - q.b]] : [[q.a, pd], [0, pd - q.b]]);
    return P; }
  function olNorm(P) { var r = function (v) { return Math.round(v * 2) / 2; }, L = P.map(function (q) { return [r(q[0]), r(q[1])]; }), ch = true;
    while (ch && L.length > 3) { ch = false; for (var i = 0; i < L.length; i++) { var a = L[(i + L.length - 1) % L.length], b = L[i], c = L[(i + 1) % L.length];
      if ((a[0] === b[0] && a[1] === b[1]) || Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) < 0.01) { L.splice(i, 1); ch = true; break; } } }
    return L; }
  function olArea(P) { var a = 0; P.forEach(function (q, i) { var n = P[(i + 1) % P.length]; a += q[0] * n[1] - n[0] * q[1]; }); return Math.abs(a / 2); }
  function tsCut(t, r) {   // = cabin3d.js cutHit: does rect r reach into a cut corner (with the parapet)?
    var OP = olGet(t); if (OP) return olOut(OP, r, 0.75);
    var C = t && t.cuts, P = 0.75; if (!C) return false;
    return ['bl', 'br', 'fl', 'fr'].some(function (k) { var c = C[k]; if (!c || (c.type !== 'notch' && c.type !== 'slant')) return false; var a = num(c.a) || 0, b = num(c.b) || 0; if (!(a > 0 && b > 0)) return false;
      var x0 = k[1] === 'r' ? t.pw - (r.x + r.w) : r.x, z0 = k[0] === 'f' ? t.pd - (r.z + r.d) : r.z;
      return c.type === 'notch' ? x0 < a + P - 0.01 && z0 < b + P - 0.01 : x0 / a + z0 / b < 1 + P * Math.hypot(1 / a, 1 / b) - 0.001; });
  }
  function tsHit(a, b) { return a.x < b.x + b.w - 0.01 && a.x + a.w > b.x + 0.01 && a.z < b.z + b.d - 0.01 && a.z + a.d > b.z + 0.01; }
  function tsFree(t, i) {   // block i sits on another one: slide it along its wall (or anywhere when free) to the nearest clear spot
    var b = t.blocks[i], P = 0.75, others = t.blocks.filter(function (o, j) { return j !== i; });
    if (!others.some(function (o) { return tsHit(b, o); }) && !tsCut(t, b)) return true;
    var alongZ = b.side === 'left' || b.side === 'right', alongX = b.side === 'back' || b.side === 'front', best = null;
    for (var dd = 0.5; dd < Math.max(t.pw, t.pd) && !best; dd += 0.5) [-dd, dd].forEach(function (s0) { if (best) return;
      var tries = alongZ ? [[b.x, b.z + s0]] : alongX ? [[b.x + s0, b.z]] : [[b.x + s0, b.z], [b.x, b.z + s0]];
      tries.forEach(function (q) { if (best || q[0] < P || q[1] < P || q[0] > t.pw - P - b.w || q[1] > t.pd - P - b.d) return; var c2 = { x: q[0], z: q[1], w: b.w, d: b.d }; if (!others.some(function (o) { return tsHit(c2, o); }) && !tsCut(t, c2)) best = q; }); });
    if (!best) return false; b.x = best[0]; b.z = best[1]; return true;
  }
  function tsAdd(t, type, side, w, d, at) {   // a new block on a wall, at a clear spot
    var b = { type: type, side: side, w: w, d: d, x: 0, z: 0 }; b.x = at && at[0] != null ? at[0] : (t.pw - w) / 2; b.z = at && at[1] != null ? at[1] : (t.pd - d) / 2;
    tsWall(t, b, side); t.blocks.push(b); if (!tsFree(t, t.blocks.length - 1)) { t.blocks.pop(); return false; } return true;
  }
  function tsPlot(t, pw, pd, lay, fresh) {   // a new plot size: everything keeps its wall and its place in proportion
    var opw = t.pw, opd = t.pd; t.pw = Math.max(15, Math.min(120, Math.round(pw))); t.pd = Math.max(20, Math.min(150, Math.round(pd)));
    if (fresh) { var sm = t.pw <= 25; t.blocks = []; tsAdd(t, 'mumty', 'left', sm ? 8 : 10, sm ? 16 : 18); var m = t.blocks[0]; tsAdd(t, 'lift', 'left', 6, 6, [0, m.z - 6]); tsAdd(t, 'shaft', 'right', 3, 4); }
    else t.blocks.forEach(function (b, i) { b.w = Math.min(b.w, t.pw - 3); b.d = Math.min(b.d, t.pd - 3); tsWall(t, b, b.side); tsFree(t, i); });   // blocks keep their place (mumty + lift stay together), only pulled in to fit
    tsCentre(t, lay);
  }
  function tsFoot(t, lay) {   // the cabin + its pergola projection, on the plot (its front turned by t.rot)
    var pj = lay.proj ? arr(lay.proj.sides) : [], dep = 1.5, SD = ['front', 'right', 'back', 'left'], k = Math.round((num(t.rot) || 0) / 90) % 4, e = { front: 0, right: 0, back: 0, left: 0 };
    pj.forEach(function (sd) { var j = SD.indexOf(sd); if (j >= 0) e[SD[(j + k) % 4]] = dep; });
    var d = tsDims(t, lay); return { L: d[0], W: d[1], e: { l: e.left, r: e.right, b: e.back, f: e.front } };
  }
  function tsWord() { return S && isPg(S.id) ? 'pergola' : 'cabin'; }
  function tsLay() { return S && isPg(S.id) ? pgLay() : S.o.layout; }   // 193f: the pergola uses the same terrace (its length × width, no projections)
  function tsClash(t, lay) {   // why it doesn't fit there, or ''
    var F = tsFoot(t, lay), r = { x: t.cx - F.e.l, z: t.cz - F.e.b, w: F.L + F.e.l + F.e.r, d: F.W + F.e.b + F.e.f };
    if (r.w > t.pw - 1.5 || r.d > t.pd - 1.5) return 'The ' + tsWord() + ' is bigger than this terrace — make it smaller';
    if (r.x < 0.75 || r.z < 0.75 || r.x + r.w > t.pw - 0.75 || r.z + r.d > t.pd - 0.75) return 'The ' + tsWord() + ' goes over the parapet — drag it in';
    if (tsCut(t, r)) return 'The ' + tsWord() + ' reaches into a cut corner — drag it in';
    var b = arr(t.blocks).filter(function (o) { return tsHit(r, o); })[0];
    if (!b && S && S.pl && S.plFor === S.id && t === S.site) { var ai = arRects().filter(function (o) { return tsHit(r, o) && (!isPg(S.id) || o.cat === 'cabin' || o.cat === 'pergola'); })[0];   /* 203: things can stand under a pergola */ if (ai) return 'The ' + tsWord() + ' sits on the ' + String(ai.label).toLowerCase() + ' — drag one of them'; }
    return b ? 'The ' + tsWord() + ' sits on the ' + TS_KIND[b.type][1].toLowerCase() + ' — drag one of them' : '';
  }
  function tsCentre(t, lay) {   // the best free spot: near the front and the middle first
    var F = tsFoot(t, lay), x0 = Math.max(0.75 + F.e.l, Math.round((t.pw - F.L) / 2 * 2) / 2), z0 = Math.max(0.75 + F.e.b, t.pd - 0.75 - F.W - F.e.f - 3), best = null;
    for (var z = z0; z >= 0.75 + F.e.b && !best; z -= 0.5) for (var dx = 0; dx <= t.pw && !best; dx += 0.5) [x0 - dx, x0 + dx].forEach(function (x) { if (best) return; t.cx = x; t.cz = z; if (!tsClash(t, lay)) best = [x, z]; });
    t.cx = best ? best[0] : x0; t.cz = best ? best[1] : z0;
  }
  function tsOpts() { var t = S.site; if (!t || t.kind !== 'terrace') return null; keepSite(); if (!AR.st) arLoad(); var o2 = JSON.parse(JSON.stringify(t)); o2.clash = !!tsClash(t, tsLay()); o2.place = isPg(S.id) ? !!S.pgW : !!S.siteEd; o2.whole = !!S.whole; var ar = arAround(); if (ar) { o2.around = ar.list; o2.asel = ar.sel; } return o2; }
  // 202: the terrace one kind of question at a time — Quick: Space → Road → Staircase room; Detailed: Space → Roads → Boundary wall → Corners → On the roof
  // 216: closest real terraces (as built) for the answers so far, fitted live — terrace-match.js (same as the planner)
  var TMM = null, TMP = null;
  var P2M = null; function p2Get(cb) { if (P2M) return P2M; new Function('u', 'return import(u)')('/plan2d.js?v=57').then(function (m) { P2M = m; if (cb) cb(); }, function () {}); return null; }   // 234: the 2D plan / CAD dimensions
  function tmGet() { if (!TMP) TMP = new Function('u', 'return import(u)')('/terrace-match.js?v=5').then(function (m) { return m.load().then(function () { TMM = m; }); }).catch(function () {}); return TMM; }
  function tsTpl() {
    var t = S.site, M = tmGet(), btn = function (attr, isOn, txt) { return '<button type="button" ' + attr + ' class="' + (isOn ? 'on' : '') + '" aria-pressed="' + !!isOn + '">' + txt + '</button>'; };
    var body = '<p class="ts-h">Lift room on the roof?</p><div class="wz-tabs">' + btn('data-ts="tlift:1"', S.tplLift === true, 'Yes') + btn('data-ts="tlift:0"', S.tplLift === false, 'No') + btn('data-ts="tlift:"', S.tplLift == null, 'Not sure') + '</div>';
    if (!M) body += '<p class="ts-q">Loading real terraces… <button type="button" class="ts-back" data-ts="tsq:0">Show</button></p>';
    else { var ms = M.mumtySide(t), A = { pw: t.pw, pd: t.pd, mumty: ms === 'mid' || ms === 'front' ? 'back' : ms, lift: S.tplLift == null ? null : S.tplLift };
      body += '<div class="ts-tpls">' + M.match(A, 4).map(function (m) { var f = M.fit(m.t, m.mir, t), id = m.t.id + (m.mir ? 'm' : ''), on = t.tpl === id;
        return '<button type="button" class="ts-tpl' + (on ? ' on' : '') + '" data-ts="tpl:' + m.t.id + ':' + (m.mir ? 1 : 0) + '" aria-pressed="' + on + '">' + M.svg(f, 150, 118) + '<b>' + esc(m.t.city || 'Real terrace') + '</b><small>' + (on ? '✓ Using this' : 'Was ' + Math.round(m.t.site.pw) + ' × ' + Math.round(m.t.site.pd) + ' ft' + (m.mir ? ', mirrored' : '')) + '</small></button>'; }).join('') + '</div>' +
        '<p class="ts-q" style="margin:8px 0 0">' + M.LEGEND + '</p><p class="ts-q" style="margin:6px 0 0">Real terraces we have built on, fitted to your ' + Math.round(t.pw) + ' × ' + Math.round(t.pd) + ' ft plot. Pick the one closest to yours — you can move or resize everything after. Or skip and keep your own.</p>' +
        (t.tpl ? btn('data-ts="tpl:"', false, '↺ Back to my own setup') : ''); }
    return ['Closest real terraces', 'Like yours? Start from it', body];
  }
  function tsSecs(lay) {
    var t = S.site || { kind: 'ground' }, on = t.kind === 'terrace', L = [];
    var btn = function (attr, isOn, txt) { return '<button type="button" ' + attr + ' class="' + (isOn ? 'on' : '') + '" aria-pressed="' + !!isOn + '">' + txt + '</button>'; };
    var nIn = function (key, val, lbl, min, max) { return '<label class="ts-n"><span>' + lbl + '</span><input type="number" inputmode="decimal" min="' + min + '" max="' + max + '" step="0.5" data-tsin="' + key + '" value="' + val + '"><i>ft</i></label>'; };
    var sec = function (title, sub) { return '<p class="ts-h">' + title + (sub ? ' <span>' + sub + '</span>' : '') + '</p>'; };
    var kind = '<div class="wz-tabs ts-big">' + btn('data-ts="kind:terrace"', on, '🏙 Terrace / rooftop') + btn('data-ts="kind:ground"', !on, '🌳 Lawn / garden') + '</div>';
    if (!on) { L.push(['Where will it go?', 'A lawn or a terrace — we show your ' + tsWord() + ' there. Doesn\'t change the price.', kind]); return L; }
    var UNIT = '<div class="wz-tabs ts-col">' + btn('data-ts="unit:yd"', AU() === 'yd', 'Square yards (gaj)') + btn('data-ts="unit:m"', AU() === 'm', 'Square metres') + '</div>';
    var PLOTC = '<div class="wz-tabs">' + TS_PLOTS.map(function (p) { return btn('data-ts="plot:' + p[0] + '"', t.plot === p[0], plotLab(p[0])); }).join('') + '</div>';
    var ROOMS = arr(t.blocks).map(function (b0, i0) { return b0.type === 'ac' ? '' : '<div class="ts-blk"><div class="ts-bh"><b>' + esc(TS_KIND[b0.type][0]) + '</b></div><div class="ts-row">' + nIn('w:' + i0, b0.w, 'Width', 1, 40) + nIn('d:' + i0, b0.d, 'Length', 1, 40) + nIn('h:' + i0, num(b0.h) || TS_BH[b0.type] || 9, 'Height', 2, 30) + '</div></div>'; }).join('');
    var full = window.tsFull(), mu = arr(t.blocks).filter(function (b0) { return b0.type === 'mumty'; })[0], rq = t.road_back ? 'back' : t.corner || 'front';
    if (!full) {
      L.push(['Terrace or lawn?', 'Where it goes — we show your ' + tsWord() + ' there', kind]);
      L.push(['Measure in', 'How you know your plot size', UNIT]);
      L.push(['How big is the plot?', 'Roughly — close is enough', PLOTC]);
      L.push(['Where is the road?', 'The side facing the road is the front', (sec('Where is the road?', 'the side facing the road is the front') + '<div class="wz-tabs">' + [['front', 'In front'], ['left', 'Front + left (corner plot)'], ['right', 'Front + right (corner plot)'], ['back', 'Front + back']].map(function (r0) { return btn('data-ts="qroad:' + r0[0] + '"', rq === r0[0], r0[1]); }).join('') + '</div>').replace(sec('Where is the road?', 'the side facing the road is the front'), '').replace('"wz-tabs"', '"wz-tabs ts-col"')]);
      L.push(['Staircase room (mumty)?', 'Standing at the road, looking in', (sec('Staircase room (mumty) on the roof?', 'standing at the road, looking in') + '<div class="wz-tabs">' + [['left', 'On the left'], ['right', 'On the right'], ['back', 'At the back'], ['none', 'None']].map(function (r0) { return btn('data-ts="qmumty:' + r0[0] + '"', r0[0] === 'none' ? !mu : mu && mu.side === r0[0], r0[1]); }).join('') + '</div>').replace(sec('Staircase room (mumty) on the roof?', 'standing at the road, looking in'), '').replace('"wz-tabs"', '"wz-tabs ts-col"') +
        '<p class="ts-q">We add the usual lift room, water tanks and 3 ft boundary wall — next you can set their sizes.</p>']);
      L.push(tsTpl());
      if (arr(t.blocks).length) L.push(['Sizes of the rooms', 'Roughly — width × length × height in feet', ROOMS +
        '<p class="ts-q">We add the usual lift room, water tanks and 3 ft boundary wall — close is enough, it only sets the scene and never changes the price.</p><button type="button" class="ts-full" data-ts="mode:full">⚙ Detailed setup<small>lift, shafts, heights, corner cuts, exact sizes</small></button>']);
      return L;
    }
    L.push(['Terrace or lawn?', 'Where it goes — we show your ' + tsWord() + ' there', kind]);
    L.push(['Measure in', 'How you know your plot size', UNIT]);
    L.push(['Plot size', 'Pick one, or type the exact width and depth', '<div class="wz-tabs">' + TS_PLOTS.map(function (p) { return btn('data-ts="plot:' + p[0] + '"', t.plot === p[0], plotLab(p[0])); }).join('') + '</div>' + '<div class="ts-row">' + nIn('pw', t.pw, 'Width', 15, 120) + nIn('pd', t.pd, 'Depth', 20, 150) + '</div>']);
    L.push(['Roads', 'Which sides of the plot face a road', sec('Corner plot?', 'road on which side') + '<div class="wz-tabs">' + btn('data-ts="corner:"', !t.corner, 'No') + btn('data-ts="corner:left"', t.corner === 'left', 'Road on the left') + btn('data-ts="corner:right"', t.corner === 'right', 'Road on the right') + '</div>' + sec('Road in front / at the back?') + '<div class="wz-tabs">' + btn('data-ts="rfront"', t.road_front !== false, (t.road_front !== false ? '✓ ' : '') + 'Road in front') + btn('data-ts="rback"', !!t.road_back, (t.road_back ? '✓ ' : '') + 'Road at the back') + '</div>']);
    L.push(['Boundary wall', 'The low wall round the roof, and the neighbours', sec('Parapet', 'the low boundary wall round the roof') + '<div class="wz-tabs">' + btn('data-ts="par:3"', t.par === 3, '3 ft') + btn('data-ts="par:4"', t.par === 4, '4 ft') + '</div>' + sec('Neighbour\'s wall higher than yours?') + '<div class="wz-tabs">' + [['left', 'Left'], ['right', 'Right'], ['back', 'Back']].filter(function (s0) { return s0[0] !== t.corner && !(s0[0] === 'back' && t.road_back); }).map(function (s0) { var hi = t.high && t.high[s0[0]]; return btn('data-ts="high:' + s0[0] + '"', hi, (hi ? '✓ ' : '') + s0[1]); }).join('') + '</div>']);
      var CU = t.cuts || {};
      var cuts = TS_CUTS.map(function (ck) { var c = CU[ck[0]] || {}, cOn = c.type === 'notch' || c.type === 'slant';
        return '<div class="ts-blk"><div class="ts-bh"><b>' + ck[1] + '</b></div><div class="wz-tabs ts-sm">' + btn('data-ts="cut:' + ck[0] + ':"', !cOn, 'No cut') + btn('data-ts="cut:' + ck[0] + ':notch"', c.type === 'notch', '⌐ Straight') + btn('data-ts="cut:' + ck[0] + ':slant"', c.type === 'slant', '◸ Slant') + '</div>' +
          (cOn ? '<div class="ts-row">' + nIn('ca:' + ck[0], c.a, 'Across', 1, t.pw - 4) + nIn('cb:' + ck[0], c.b, 'Deep', 1, t.pd - 4) + '</div>' : '') + '</div>'; }).join('');
    L.push(['Corners cut?', 'Front = the road side', cuts]);
      var blk = arr(t.blocks).map(function (b, i) {
        return '<div class="ts-blk"><div class="ts-bh"><b>' + esc(TS_KIND[b.type][0]) + '</b><button type="button" class="ts-lk' + (b.lock ? ' on' : '') + '" data-ts="lock:' + i + '" aria-pressed="' + !!b.lock + '">' + (b.lock ? '🔒 Locked' : '🔓 Lock') + '</button><button type="button" class="ts-x" data-ts="del:' + i + '" aria-label="Remove">✕</button></div>' +
          '<div class="wz-tabs ts-sm">' + TS_WALLS.map(function (wl) { return btn('data-ts="wall:' + i + ':' + wl[0] + '"', b.side === wl[0], wl[1]); }).join('') + '</div>' +
          '<div class="ts-row">' + nIn('w:' + i, b.w, 'Width', 1, 40) + nIn('d:' + i, b.d, 'Length', 1, 40) + nIn('l:' + i, Math.round(b.x * 2) / 2, 'From left', 0.75, t.pw) + nIn('f:' + i, Math.round((t.pd - b.z - b.d) * 2) / 2, 'From front', 0.75, t.pd) + (b.type !== 'ac' ? nIn('h:' + i, num(b.h) || TS_BH[b.type] || 9, 'Height', 2, 30) : '') + '</div>' +
          (b.type === 'mumty' ? '<label class="ts-ck"><input type="checkbox" data-ts="tanks"' + (t.tanks !== false ? ' checked' : '') + '> Water tanks on top</label>' : '') + '</div>';
      }).join('');
      blk += '<div class="wz-tabs ts-add">' + ['mumty', 'lift', 'shaft', 'room', 'ac'].map(function (k) { return '<button type="button" data-ts="add:' + k + '">+ ' + TS_KIND[k][1] + '</button>'; }).join('') + '</div>';
    L.push(tsTpl());
    L.push(['Already on the roof', 'Drag them on the 3D — a wall picked keeps them on it', blk]);
    return L;
  }
  function tsLast() { var n = tsSecs(tsLay()).length; return (S.tsq || 0) >= n - 1; }
  function terraceUI(lay) {
    var L = tsSecs(lay), n = L.length, full = S.site && S.site.kind === 'terrace' && window.tsFull(); S.tsq = Math.max(0, Math.min(n - 1, S.tsq || 0)); var c = L[S.tsq];
    var h = '<div class="ts-qh"><span>' + (S.tsq + 1) + ' of ' + n + '</span><i>' + L.map(function (x, i) { return '<b class="' + (i === S.tsq ? 'on' : i < S.tsq ? 'dn' : '') + '"></b>'; }).join('') + '</i>' + (full ? '<button type="button" class="ts-back" data-ts="mode:quick">Quick setup</button>' : '') + '</div>';
    h += '<div class="cbs-t"><h4 class="wz-h">' + c[0] + '</h4><p class="wz-sub">' + c[1] + '</p></div><div class="cbs-o">' + c[2];
    if (S.tsMsg) h += '<div class="wz-note" style="background:#FFF4E5;border-color:#F1D3A8">' + esc(S.tsMsg) + '</div>';
    if (S.tsq > 0) h += '<button type="button" class="ts-back" style="margin-top:14px" data-ts="tsq:-1">← Back</button>';
    return h + '</div>';
  }
  function placeBox(lay) {   // 193f: where the cabin / pergola stands — shown once the terrace is set up
    var t = S.site, h = '', W = tsWord(); if (!t || t.kind !== 'terrace') return '';
    var btn = function (attr, isOn, txt) { return '<button type="button" ' + attr + ' class="' + (isOn ? 'on' : '') + '" aria-pressed="' + !!isOn + '">' + txt + '</button>'; };
    var nIn = function (key, val, lbl, min, max) { return '<label class="ts-n"><span>' + lbl + '</span><input type="number" inputmode="decimal" min="' + min + '" max="' + max + '" step="0.5" data-tsin="' + key + '" value="' + val + '"><i>ft</i></label>'; };
    var sec = function (title, sub) { return '<p class="ts-h">' + title + (sub ? ' <span>' + sub + '</span>' : '') + '</p>'; };
    if (true) {
      h += sec('Place the ' + W, 'drag it on the 3D') + '<p class="ts-lb">Its front faces</p><div class="wz-tabs">' + TS_ROT.map(function (r) { return btn('data-ts="rot:' + r[0] + '"', (num(t.rot) || 0) === r[0], r[1]); }).join('') + '</div>';
      h += '<div class="ts-row">' + nIn('cx', t.cx, 'From left', 0, t.pw) + nIn('cf', Math.round((t.pd - t.cz - tsDims(t, lay)[1]) * 2) / 2, 'From front', 0, t.pd) + '<button type="button" class="ts-c" data-ts="centre">Find a free spot</button></div>';
      h += '<div class="wz-tabs ts-sm">' + btn('data-ts="view:3d"', S.view3 !== 'top', 'See in 3D') + btn('data-ts="view:top"', S.view3 === 'top', 'See from the top') + '</div>';
      var cl = tsClash(t, lay); h += cl ? '<div class="wz-note" style="background:#FDECEA;border-color:#F3B8B0;color:#9B2C22">⚠ ' + esc(cl) + '</div>' : '<div class="wz-note">✓ It fits here.</div>';
    }
    return h;
  }
  function tsClick(t) {
    var k = t.getAttribute('data-ts'); if (k == null) return false; var lay = tsLay(), x = S.site, a = k.split(':'); S.tsMsg = '';
    if (a[0] === 'open') { S.tsq = 0; S.siteEd = true; S.sel3 = null; S.psel = null; return true; }
    if (a[0] === 'kind') { if (a[1] === 'terrace') { S.site = x && x.pw ? x : (sharedSite() || tsNew(lay)); S.site.kind = 'terrace'; if (S.site.cx == null) tsCentre(S.site, lay); } else if (x) x.kind = 'ground'; S.v3 = S.view3 = '3d'; return true; }
    if (a[0] === 'view') { S.v3 = S.view3 = a[1]; return true; }
    if (!x) return true;
    var b = a[1] != null && /^\d+$/.test(a[1]) ? x.blocks[+a[1]] : null, keep = b ? { x: b.x, z: b.z, side: b.side } : null;
    if (a[0] === 'tsq') { S.tsq = Math.max(0, (S.tsq || 0) + (+a[1] || 0)); return true; }
    if (a[0] === 'mode') { S.tsq = 0; try { localStorage.setItem('outrr_ts_mode', a[1] === 'full' ? 'full' : 'quick'); } catch (e) {} return true; }
    if (a[0] === 'qroad') { x.road_front = true; x.road_back = a[1] === 'back'; x.corner = a[1] === 'left' || a[1] === 'right' ? a[1] : ''; x.high = x.high || {}; if (x.corner) x.high[x.corner] = false; if (x.road_back) x.high.back = false; return true; }
    if (a[0] === 'tlift') { S.tplLift = a[1] === '' ? null : a[1] === '1'; return true; }
    if (a[0] === 'tpl') { if (!a[1]) { if (x.tpl && S.tplBase) { S.site = S.tplBase; S.tplBase = null; } else delete x.tpl; return true; }
      var tp = TMM && TMM.get(a[1]); if (!tp) return true; if (!x.tpl) S.tplBase = JSON.parse(JSON.stringify(x)); S.site = TMM.fit(tp, a[2] === '1', x); tsCentre(S.site, lay); try { if (window.otrack) window.otrack('plan_tpl', { ref: S.site.tpl }); } catch (e) {} return true; }
    if (a[0] === 'qmumty') { delete x.tpl; var mi = x.blocks.map(function (b0) { return b0.type; }).indexOf('mumty'), li = x.blocks.map(function (b0) { return b0.type; }).indexOf('lift');
      if (a[1] === 'none') { if (mi >= 0) x.blocks.splice(mi, 1); return true; }
      if (mi < 0) { var sm = x.pw <= 25; if (!tsAdd(x, 'mumty', a[1], sm ? 8 : 10, sm ? 16 : 18)) S.tsMsg = 'No free room for it on that side'; return true; }
      var mb = x.blocks[mi], mk = JSON.stringify(mb); if (a[1] === 'back' && mb.side !== 'back') { var tw = mb.w; mb.w = mb.d; mb.d = tw; } else if (a[1] !== 'back' && mb.side === 'back') { var tw2 = mb.w; mb.w = mb.d; mb.d = tw2; }   // its long side along the wall
      tsWall(x, mb, a[1]); if (!tsFree(x, mi)) { var o0 = JSON.parse(mk); Object.keys(o0).forEach(function (kk) { mb[kk] = o0[kk]; }); S.tsMsg = 'No free room for it on that side'; return true; }
      if (li >= 0) { var lb = x.blocks[li]; tsWall(x, lb, a[1]); if (!tsFree(x, li)) tsFree(x, li); }   // the lift room goes along with it
      return true; }
    if (a[0] === 'unit') { try { localStorage.setItem('outrr_area_unit', a[1] === 'm' ? 'm' : 'yd'); } catch (e) {} return true; }
    if (a[0] === 'plot') { delete x.tpl; var p = TS_PLOTS.filter(function (z) { return z[0] === a[1]; })[0]; x.plot = a[1]; tsPlot(x, p[1], p[2], lay); }
    else if (a[0] === 'corner') { x.corner = a[1] || ''; if (x.high && x.corner) x.high[x.corner] = false; }
    else if (a[0] === 'par') x.par = +a[1];
    else if (a[0] === 'rfront') x.road_front = x.road_front === false;
    else if (a[0] === 'rback') { x.road_back = !x.road_back; if (x.road_back && x.high) x.high.back = false; }
    else if (a[0] === 'cut') { x.cuts = x.cuts || {}; if (!a[2]) delete x.cuts[a[1]]; else x.cuts[a[1]] = Object.assign({ a: Math.min(8, Math.round(x.pw / 4)), b: Math.min(8, Math.round(x.pd / 6)) }, x.cuts[a[1]] || {}, { type: a[2] }); x.blocks.forEach(function (bb, i) { tsFree(x, i); }); if (tsClash(x, lay)) tsCentre(x, lay); }
    else if (a[0] === 'high') { x.high = x.high || {}; x.high[a[1]] = !x.high[a[1]]; }
    else if (a[0] === 'tanks') x.tanks = x.tanks === false;
    else if (a[0] === 'lock' && b) b.lock = !b.lock;
    else if (a[0] === 'del' && b) x.blocks.splice(+a[1], 1);
    else if (a[0] === 'wall' && b) { tsWall(x, b, a[2]); if (!tsFree(x, +a[1])) { b.x = keep.x; b.z = keep.z; b.side = keep.side; S.tsMsg = 'No free room on that wall'; } }
    else if (a[0] === 'add') { var D = { mumty: [10, 18], lift: [6, 6], shaft: [3, 4], room: [10, 12], ac: [3, 1.2] }[a[1]]; if (!tsAdd(x, a[1], a[1] === 'room' ? 'back' : 'right', D[0], D[1])) S.tsMsg = 'No free room for it — make the others smaller or move them'; }
    else if (a[0] === 'rot') { var d0 = tsDims(x, lay), mx = x.cx + d0[0] / 2, mz = x.cz + d0[1] / 2; x.rot = +a[1]; var d1 = tsDims(x, lay); x.cx = Math.round((mx - d1[0] / 2) * 2) / 2; x.cz = Math.round((mz - d1[1] / 2) * 2) / 2; }
    else if (a[0] === 'centre') tsCentre(x, lay);
    return true;
  }
  function tsInput(el) {   // the exact sizes typed in
    var k = el.getAttribute('data-tsin'), x = S.site, lay = tsLay(), v = parseFloat(el.value); if (!k || !x || !(v >= 0)) return false; var a = k.split(':'), b = a[1] != null ? x.blocks[+a[1]] : null; S.tsMsg = '';
    if (a[0] === 'pw' || a[0] === 'pd') { x.plot = ''; tsPlot(x, a[0] === 'pw' ? v : x.pw, a[0] === 'pd' ? v : x.pd, lay); return true; }
    if (a[0] === 'ca' || a[0] === 'cb') { var cu = x.cuts && x.cuts[a[1]]; if (!cu) return false; cu[a[0] === 'ca' ? 'a' : 'b'] = Math.max(1, Math.min(a[0] === 'ca' ? x.pw - 4 : x.pd - 4, Math.round(v * 2) / 2)); x.blocks.forEach(function (bb, i) { tsFree(x, i); }); if (tsClash(x, lay)) tsCentre(x, lay); return true; }
    if (a[0] === 'cx') { x.cx = Math.max(0, Math.min(x.pw, v)); return true; }
    if (a[0] === 'cf') { x.cz = Math.max(0, x.pd - v - tsDims(x, lay)[1]); return true; }
    if (!b) return false; if (a[0] === 'h') { b.h = Math.max(2, Math.min(30, Math.round(v * 2) / 2)); return true; } var keep = JSON.stringify(b);
    if (a[0] === 'w') b.w = Math.max(1, Math.min(x.pw - 1.5, v)); else if (a[0] === 'd') b.d = Math.max(1, Math.min(x.pd - 1.5, v));
    else if (a[0] === 'l') { b.x = v; if (b.side === 'left' || b.side === 'right') b.side = 'free'; } else if (a[0] === 'f') { b.z = x.pd - v - b.d; if (b.side === 'back' || b.side === 'front') b.side = 'free'; }   // along its wall it stays on the wall
    tsWall(x, b, b.side); var i0 = +a[1]; if (x.blocks.some(function (o2, j) { return j !== i0 && tsHit(b, o2); }) || tsCut(x, b)) { var o = JSON.parse(keep); Object.keys(o).forEach(function (kk) { b[kk] = o[kk]; }); S.tsMsg = 'That would touch another one — move or shrink that first'; }
    return true;
  }
  function tsDrop(ev) {   // a block dragged in 3D: snaps to a wall within 1 ft; never on another block
    var x = S.site, b = x && arr(x.blocks)[ev.i]; if (!b || b.lock) return; var keep = { x: b.x, z: b.z, side: b.side }, P = 0.75; b.x = ev.x; b.z = ev.z;
    if (keep.side && keep.side !== 'free') b.side = keep.side; else b.side = b.x <= P + 1 ? 'left' : b.x + b.w >= x.pw - P - 1 ? 'right' : b.z <= P + 1 ? 'back' : b.z + b.d >= x.pd - P - 1 ? 'front' : 'free'; tsWall(x, b, b.side);
    S.tsMsg = ''; if (x.blocks.some(function (o, j) { return j !== ev.i && tsHit(b, o); })) { b.x = keep.x; b.z = keep.z; b.side = keep.side; S.tsMsg = 'It can\'t go on top of another one — try a clear spot'; }
    else if (tsCut(x, b)) { b.x = keep.x; b.z = keep.z; b.side = keep.side; S.tsMsg = 'That corner is cut — it can\'t go there'; }
  }
  var CBORD = [7, 0, 3, 1, 4, 5, 6];   /* 391 (owner approved mockups): Your cabin → Size & shape → Rooms inside → Walls & doors → Roof & outside (roof 2 is drawn inside 4) → Finish → Complete the look */   /* 359 (owner): step order Size → Roof → Rooms inside → Walls & entrances → … (position → content: 0 size, 1 walls, 2 roof, 3 rooms) */
  function cbSc(st) { return CBORD[st] == null ? st : CBORD[st]; }
  /* 388 (owner): a Multipurpose cabin has no washroom / pantry / staff / storage room setups — an old plan's ones become partition walls + a door + items (they stay where they were) */
  function cbOldRooms(c, lay, w) { var IS = cbIns(lay), P = arr(lay.places), L = num(lay.L), W = num(lay.W), pk = cbItem(c, 'ppart') ? 'ppart' : cbItem(c, 'gpart') ? 'gpart' : null, AD = IS.adds = Object.assign({}, IS.adds), ad = function (k, n) { AD[k] = (num(AD[k]) || 0) + (n || 1); }, any = false;
    P.forEach(function (p) { if (!/^(toilet|wc|store)$/.test(p.key)) return; any = true; var d = cbDims(c, p, lay), x0 = p.x, y0 = p.y, x1 = x0 + d[0], y1 = y0 + d[1], E = 1.2, nw = []; if (x0 < E) x0 = 0; if (y0 < E) y0 = 0; if (x1 > L - E) x1 = L; if (y1 > W - E) y1 = W; d = [x1 - x0, y1 - y0];   /* a room within 1′ 2″ of the cabin wall runs to it, so it closes */
      if (pk) { if (y0 > E) nw.push({ key: pk, x: x0, y: y0, rot: 0, len: d[0] }); if (y1 < W - E) nw.push({ key: pk, x: x0, y: y1, rot: 0, len: d[0] }); if (x0 > E) nw.push({ key: pk, x: x0, y: y0, rot: 90, len: d[1] }); if (x1 < L - E) nw.push({ key: pk, x: x1, y: y0, rot: 90, len: d[1] });
        nw.forEach(function (q) { cbPid(q); lay.places.push(q); }); var fr = nw.filter(function (q) { return q.rot === 0 && q.y > y0; })[0] || nw[0];
        if (fr && cbItem(c, 'pdoor')) { var di = cbAdd(c, lay, 'pdoor', fr.rot === 90 ? fr.x : fr.x + fr.len / 2, fr.rot === 90 ? fr.y + fr.len / 2 : fr.y); var dp = lay.places[di]; if (dp) { dp.hp = fr.pid; dp.frost = true; } } }
      if (p.key === 'store') { ad('rack', 2); IS.furn = Object.assign({}, IS.furn, { on: true }); }
      else { var wa = IS.wash || {}; ad(wa.wc === 'wall' ? 'wcw' : 'wc'); ad('basin'); if (p.key === 'toilet' && wa.shower !== 'none') ad('shower'); if (wa.wm) ad('wmach'); if (wa.tall) ad('tstore'); IS.wfit = { on: true }; } });
    if (P.some(function (p) { return p.key === 'pantry'; })) { any = true; var pa = IS.pan || {}; ad(pa.chim ? 'fchim' : num(pa.wall) ? 'fcab' : 'food'); IS.furn = Object.assign({}, IS.furn, { on: true }); }
    if (IS.staff) { any = true; arr(lay.places).forEach(function (p) { if (p._staff) delete p._staff; }); ad(IS.sbed === 'bunk' ? 'bunk' : 'bed_s'); ad('ward'); IS.furn = Object.assign({}, IS.furn, { on: true }); }
    if (!any && !w.wash && !w.pantry && !(IS.store && IS.store.on)) return;
    w.wash = false; w.pantry = false; IS.staff = false; w.rooms = arr(lay.places).some(function (p) { return /part$/.test(p.key); }); if (IS.store) IS.store.on = false; lay.places = arr(lay.places).filter(function (p) { return !/^(toilet|wc|store|pantry)$/.test(p.key); });
    cbInsApply(c, lay, w); }
  function cabinUI(m, o) { try { if (window.Cabin3D && window.Cabin3D.furnMig && o && o.layout) window.Cabin3D.furnMig(o.layout); } catch (e) {}   /* 385 */
    if (S.studio && /metal/i.test((o.layout || {}).roof || '') && !num(((o.layout || {}).items || {}).ceiling)) cbRoofSet(m.cabin, o.layout, 'puf');   /* 353: the studio offers PUF / PUF + false ceiling / glass only */
    try { if (S.wz && o.layout && !o.layout.use) cbOldRooms(m.cabin, o.layout, S.wz); } catch (e) { if (window.console) console.warn('[mto] old rooms', e); }   /* 388 */
    var c = m.cabin, lay = o.layout, w = S.wz, q0 = cabin(c, lay), st = w.step, sc = cbSc(st), TITLES = ['Size & shape', 'Walls & doors', 'Roof', 'Rooms inside', 'Roof & outside', 'Finish', o.layout && o.layout.use ? 'Your pod' : 'Complete the look', 'What is this cabin for?'];   /* 353 (owner): size first, then walls + entrances, then the roof */
    var SUBS = ['Outside size of the cabin, and where it stands', 'Start with a look, then fine-tune each side', 'How the roof looks from inside', 'Switch on what you need — each one opens its own choices here', 'Roof first, then what goes outside the walls', 'Floor, walls and frame colour', (o.layout && o.layout.use ? 'Check it, then order — final drawings come to you for approval first' : ''), 'This decides the rooms and doors we suggest. You can change it later'];
    var v3 = S.view3 = S.studio ? (S.v3 || (sc === 3 && !w.adv ? 'cut' : sc === 2 && !w.adv ? 'ceil' : sc === 1 && !w.adv && DS_SOLO && S.wzTab ? String(S.wzTab).replace(/^w_|^cut$/, '') || '3d' : sc === 1 && !w.adv && S.cqSt === st && (S.cq || 0) > 0 ? String(wzOrd(lay)[(S.cq || 1) - 1] || '3d').replace(/^w_/, '') : '3d')) : S.v3 || (w.adv ? (w.aside || 'front') : wzAuto(sc, w, lay));
    var h = S.pdp ? '' : '<div class="wz-3d"><div class="wz-3dv" id="cb3d">' + (C3.st === 2 ? '' : wzIso(c, lay)) + '</div>' + (C3.st === -1 ? '' : '<div class="wz-views" role="tablist" aria-label="Views">' + V3.map(function (v) { return '<button type="button" role="tab" data-wzv="' + v[0] + '" class="' + (v[0] === v3 ? 'on' : '') + '" aria-selected="' + (v[0] === v3) + '">' + v[1] + '</button>'; }).join('') + '</div>') + '</div>';
    var SHORT = ['Size', 'Walls', 'Roof', 'Rooms', 'Outside', 'Finish', 'Done', 'Your cabin']; SHORT = CBORD.map(function (j) { return SHORT[j]; });
    var off = S.studio && !DS_SOLO ? 1 : 0, sE = S.studio && S.siteEd;   // studio: step 1 is "Where" (lawn / terrace)
    var chips = '<div class="wz-stc" role="tablist" aria-label="Steps">' + (off ? '<button type="button" role="tab" data-ts="open" class="' + (sE ? 'on' : 'dn') + '" aria-selected="' + sE + '">' + (sE ? '' : '✓ ') + '1 · Where</button>' : '') + SHORT.map(function (t, i) { var mx = Math.max(w.max || 0, st), cur = i === st && !w.adv && !sE; return '<button type="button" role="tab" data-wzgo="' + i + '" class="' + (cur ? 'on' : i <= mx && !(sE && !S.siteDone) ? 'dn' : '') + '" aria-selected="' + cur + '"' + (i > mx || (sE && !S.siteDone && i > 0) ? ' disabled' : '') + '>' + ((i < st || (i <= mx && i !== st)) && !(sE && !S.siteDone) ? '✓ ' : '') + (i + 1 + off) + ' · ' + t + '</button>'; }).join('') + '</div>';
    if (S.studio) { var hc = document.getElementById('cbsSteps'); if (hc && DS_SOLO) hc.innerHTML = ''; else if (hc) { hc.innerHTML = chips; var on = hc.querySelector('.on'), sc = hc.querySelector('.wz-stc'); [hc, sc].forEach(function (b) { if (b && on && b.scrollWidth > b.clientWidth) b.scrollLeft = Math.max(0, on.offsetLeft - b.clientWidth / 2 + on.offsetWidth / 2); }); } }
    if (S.studio && S.siteEd) return terraceUI(lay);   // step 1: where it goes (the terrace only — 193e)
    if (S.studio && S.whole && S.site && S.site.kind === 'terrace') h += '<div class="cbs-t ts-place">' + placeBox(lay) + arUI() + '</div>';   // 193f: ▦ Whole terrace = where the cabin stands
    h += S.studio ? '' : S.pdp ? chips
      : '<div class="wz-steps">' + TITLES.map(function (t, i) { return '<button type="button" data-wzgo="' + i + '" class="' + (i <= st ? 'on' : '') + '" aria-label="Step ' + (i + 1) + ': ' + t + '"></button>'; }).join('') + '</div>';
    h += (S.studio ? '<div class="cbs-t">' : '') +
      '<h4 class="wz-h">' + (w.adv ? 'Edit each wall' : TITLES[sc]) + '</h4><p class="wz-sub">' + (w.adv ? 'Pick a wall, tap a panel, choose what it should be' : SUBS[sc]) + '</p>' + (S.studio ? '</div><div class="cbs-o">' : '');
    var mini = function (lay2) { return wzIso(c, lay2, true); };
    var dimsBox = S.pdp ? '' : '<div class="wz-dims"><h5>Your layout · sizes in ft-in</h5>' + wzDims(c, lay) + '</div>';
    var tgl = function (attr, on, name, sub, pr) { return '<label class="wz-row"><span><b>' + esc(name) + '</b><small>' + esc(sub) + '</small></span><span class="wz-pr">' + (pr || '') + '</span><input type="checkbox" class="wz-sw" ' + attr + (on ? ' checked' : '') + '></label>'; };
    var dif = function (f1, f0) { var a1 = wzTry(c, lay, f1), a0 = wzTry(c, lay, f0); return a1 != null && a0 != null ? (a1 - a0 ? '+' + rs(a1 - a0) : 'included') : ''; };
    var withW = function (ch) { var w2 = {}, k; for (k in w) w2[k] = w[k]; for (k in ch) w2[k] = ch[k]; return w2; };
    if (w.adv) {
      var side = w.aside || 'front', ks = lay.walls[side], hi = cbHead(ks, Math.min(w.ai || 0, ks.length - 1)), cur = ks[hi];
      h += '<div class="wz-tabs">' + WZ_SIDES.map(function (sd) { return '<button type="button" data-wzside="' + sd[0] + '" class="' + (sd[0] === side ? 'on' : '') + '">' + sd[1] + '</button>'; }).join('') + '</div>';
      h += '<div class="wz-elev">' + wzElev(c, lay, side, hi) + '</div><p class="wz-sub" style="margin-top:6px">Selected: panel ' + (hi + 1) + ' of the ' + esc(side) + ' wall</p>';
      var pieces = WZ_PIECES.filter(function (p) { return cbBay(c, p[0]); }).map(function (p) { var b = cbBay(c, p[0]); return [p[0], p[1], cbSpan(c, p[0]) > 1 ? (cbSpan(c, p[0]) * (num(c.bay) || 4)) + ' ft wide' : '']; });
      h += '<div class="wz-cards">' + pieces.map(function (p) { var b = cbBay(c, p[0]), okk = cbSet(c, cbClone(lay), side, hi, p[0]);   // each piece with its own price
        return '<button type="button" data-wzpiece="' + esc(p[0]) + '" class="wz-card' + (p[0] === cur ? ' on' : '') + '"' + (okk ? '' : ' disabled') + '><b>' + esc(p[1]) + '</b><small>' + rs(num(b.price) || 0) + (p[2] ? ' · ' + esc(p[2]) : '') + '</small></button>'; }).join('') + '</div>';
      h += '<button type="button" class="wz-back" data-wzadv="0">← Back to the simple steps</button>' + dimsBox;
      return S.studio ? h + '</div>' : h;
    }
    if (sc === 7) {   /* 391: its own first step */
      var US = !S.planLock && cbItem(c, 'toilet');   /* 367 (owner): first — what the cabin is for */
      if (US) h += '<div class="wz-cards" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;overflow:visible">' + CB_USE.map(function (x) { var on = cbUse(lay) === x[0]; return '<button type="button" data-cbuse="' + x[0] + '" class="wz-card' + (on ? ' on' : '') + '" aria-pressed="' + on + '"><span class="wz-pic">' + inPic('use_' + x[0]) + '</span><b>' + esc(x[1]) + '</b><small>' + esc(x[2]) + '</small></button>'; }).join('') + '</div>' + (cbUse(lay) === 'multi' ? '' : '<p class="wz-sub" style="margin-top:6px">Solid Aerocon walls and one door to start with — change the walls, size and fittings on the next steps</p>');
      if (!US) h += '<div class="wz-note">' + (S.planLock ? 'Set on your plan: ' : '') + esc((CB_USE.filter(function (x) { return x[0] === cbUse(lay); })[0] || ['', 'Multipurpose'])[1]) + '</div>';
    } else if (sc === 0) {
      if (DS_SOLO && S.studio && !S.site && S.fromPlan == null) h += '<p class="wz-lbl wz-nb">Where it stands</p><div class="wz-tabs"><button type="button" data-cbpar="1" class="' + (o.cpar ? 'on' : '') + '">Against the parapet</button><button type="button" data-cbpar="0" class="' + (o.cpar ? '' : 'on') + '">Away from the parapet</button></div><p class="wz-sub" style="margin-top:4px">' + (o.cpar ? 'Back and left walls stand on the 3 ft parapet — glass and walls start at its top, no door on those sides, no projection there' : 'A walkway is left between the cabin and the parapet') + '</p>';   /* 314; 327: first thing asked (owner couldn't find it on the Size step) */
      var tps = S.studio ? [] : arr(c.templates);   // studio: no ready layouts here — they would undo the glass / roof picked first
      if (tps.length) h += '<p class="wz-lbl" style="margin-top:0">Start from a ready layout <span style="font-weight:400;color:#6A6258">— or just change things below</span></p><div class="wz-tpl">' + tps.map(function (t) { var tt = wzTry(c, lay, function (l2) { var k; for (k in l2) delete l2[k]; var t2 = cbClone(t.layout); for (k in t2) l2[k] = t2[k]; cbDefaults(c, l2); });
        return '<button type="button" data-wztpl="' + esc(t.code) + '" class="wz-card' + (S.tpl === t.code ? ' on' : '') + '"><span class="wz-pic">' + wzIso(c, t.layout, true) + '</span><b>' + esc(t.name) + '</b><small>' + num(t.layout.L) + ' × ' + num(t.layout.W) + ' ft' + (tt != null ? ' · ' + rs(tt) : '') + '</small></button>'; }).join('') + '</div><p class="wz-lbl">Size</p>';
      var stp = function (key, lbl, lo, hi2) { var v0 = num(lay[key]), vt = fi(v0).replace("'-", '′ ').replace('"', '″'), bt = function (d, t) { var v = v0 + d / 12; return '<button type="button" class="wz-pm wz-pmi" data-cstep="' + key + ':' + d + '" aria-label="' + lbl + ' ' + t + '"' + (v < lo - 1e-6 || v > hi2 + 1e-6 ? ' disabled' : '') + '>' + t + '</button>'; };   /* 394 (owner): feet + inches */
        return '<div class="wz-row" style="cursor:default"><span><b>' + lbl + '</b><small>' + szTxt(lo) + ' to ' + szTxt(hi2) + '</small></span>' + szcHtml('data-cstep', key, v0, { min: lo, max: hi2, lbl: lbl }) + '</div>'; };   /* 412 */
      var Hc = cbH(lay), hb = function (d, t, lbl) { var v = Math.round((Hc + d / 12) * 12) / 12; return '<button type="button" class="wz-pm wz-pmi" data-cstep="H:' + d + '" aria-label="' + lbl + '"' + (v < 7 - 1e-6 || v > 11 + 1e-6 ? ' disabled' : '') + '>' + t + '</button>'; };   /* 355 (owner): L × W × clear height on one screen, no Small / Medium / Large */
      h += '<p class="wz-lbl wz-nb">Size · outside</p>' + stp('L', 'Length', lay.use ? 4 : Math.max(8, num(c.L && c.L.min) || 8), num(c.L && c.L.max) || 40) + stp('W', 'Width', lay.use ? 4 : Math.max(8, num(c.W && c.W.min) || 8), num(c.W && c.W.max) || 20);
      var hv2 = fi(Hc).replace("'-", '′ ').replace('"', '″');   /* 357 (owner): one − / + (1 inch) and a box you can type in, like Length / Width */
      h += '<div class="wz-row" style="cursor:default"><span><b>Clear height</b><small>floor to ceiling inside · 7–11 ft</small></span>' + szcHtml('data-cstep', 'H', Hc, { min: 7, max: 11, lbl: 'Clear height' }) + '</div>';
      if (S.studio && cbBay(c, 'open') && !lay.use) h += cbShapeUI(c, lay, o);   /* 360 (owner): Rectangle / L / T, like the planner's roof cuts */
    } else if (sc === 1) {   /* 355 (owner): a starting look, then Front → Right → Back → Left, each with its wall, entrance, door type and where on the wall */
      var ps = wzPs(c, lay, w), pk = o.cpar && DS_SOLO && S.studio, psW = function (ps2) { var w2 = withW({ ps: ps2 }); return w2; };
      if (!lay.use) h += '<p class="wz-lbl wz-nb">Look</p>' + wzCards(WZ_GLASS, w.glass, 'data-wzglass', function (g) { return wzTry(c, lay, function (l2) { wzBuild(c, l2, psW(wzLook(g[0], ps))); }); },
        function (g) { var l2 = cbClone(lay); l2.L = 12; l2.W = 10; wzBuild(c, l2, withW({ ps: wzLook(g[0], { front: { door: 'single', pos: 'm' } }), windows: 0, rooms: false, toilet: false, wc: false, pantry: false })); return mini(l2); });
      var bayW = num(c.bay) || 4, WALLS = [['solid', 'Solid'], ['win', 'Solid + window'], ['glass', 'Glass'], ['fold', 'Tilt & fold']].filter(function (x) { return (x[0] !== 'win' || cbBay(c, 'window')) && (x[0] !== 'fold' || cbBay(c, 'fold')) && (!lay.use || x[0] === 'solid' || (x[0] === 'win' && lay.use !== 'store')); });   /* 368: pods — PUF only (storage: solid; staff room / washroom: + window) */
      var OD = wzOrd(lay), TB = S.studio && DS_SOLO ? (OD.indexOf(S.wzTab) >= 0 ? S.wzTab : OD[0]) : null;   /* 391 (owner): each side on one screen — side tabs, not one screen per side */
      if (TB) { var pl0 = function (sd) { return { front: 'M14 80H106', back: 'M14 10H106', left: 'M14 10V80', right: 'M106 10V80' }[sd] || ''; };
        h += '<p class="wz-lbl wz-nb">Each side</p><div class="wz-sidepick"><svg viewBox="0 0 120 96" width="104" height="84" role="img" aria-label="Cabin plan, ' + esc(wzSN(TB)) + ' picked"><rect x="14" y="10" width="92" height="70" fill="#F7F3EE" stroke="#BDB4A8" stroke-width="3"/>' + (pl0(TB) ? '<path d="' + pl0(TB) + '" stroke="#C26445" stroke-width="7" stroke-linecap="round"/>' : '') + '<text x="60" y="94" text-anchor="middle" font-size="10" font-family="Inter,sans-serif" fill="#8A857C">FRONT</text></svg><small>Tap a side to change its wall, door and windows</small></div>' +
          '<div class="wz-tabs wz-sidetabs" role="tablist">' + OD.map(function (sd) { var on = sd === TB, dr = (ps[sd] || {}).door; return '<button type="button" role="tab" data-wztab="' + sd + '" class="' + (on ? 'on' : '') + '" aria-selected="' + on + '">' + esc(wzSN(sd).replace(/ side$/, '').replace(/^Wing · /, 'Wing ')) + (dr ? ' <i aria-hidden="true">•</i>' : '') + '</button>'; }).join('') + '</div>'; }
      OD.forEach(function (sd) { if (TB && sd !== TB) return;
        var s0 = sd.replace(/^w_/, ''), O = s0 === sd ? lay : lay.wing, p = ps[sd] || { wall: 'solid' }, n = cbN(c, O, s0), par = pk && O === lay && (s0 === 'back' || s0 === 'left'), ks = (O.walls || {})[s0] || [];
        h += '<p class="wz-lbl' + (TB ? ' wz-nb' : '') + '">' + wzSN(sd) + ' · ' + fi(cbLen(c, O, s0)).replace("'-", '′ ').replace('"', '″') + ' long' + (par ? ' · on the parapet' : '') + '</p>';
        h += '<p class="wz-lbl wz-nb">Wall</p>' + wzCards(WALLS.map(function (x) { return [x[0], par && x[0] === 'glass' ? 'Glass above the parapet' : x[1], x[0] === 'win' ? 'windows in the wall' : x[0] === 'glass' ? 'full glass panels' : x[0] === 'fold' ? 'glass that folds away · opens 100%' : 'Aerocon wall']; }).filter(function (x) { return x[0] !== 'fold' || (!par && n >= 3); }), p.wall, 'data-wzw="' + sd + '" data-v',
          function (x) { return wzTry(c, lay, function (l2) { wzBuild(c, l2, psW(wzPsWith(ps, sd, { wall: x[0] }))); }); });
        if (p.wall === 'win' && cbBay(c, 'window')) {   /* 356: how many windows, where, and their size */
          var wl = arr(p.win), fr2 = ks.filter(function (k, i) { var b = cbBay(c, k); return !(b && b.door) && k !== '-' && !(b && b.glass) && Math.min((i + 1) * bayW, cbLen(c, O, s0)) - i * bayW >= 2.4; }).length, Hc2 = cbH(lay);
          var stp2 = function (k, key, lbl, v, lo, hi) { return '<span class="wz-wz"><small>' + lbl + '</small>' + szcHtml('data-wzwz', sd + ':' + k + ':' + key, v, { mode: 'ft', min: lo, max: hi, cls: 'sm', lbl: lbl }) + '</span>'; };   /* 412 */
          h += '<p class="wz-lbl wz-nb">Windows</p><div class="wz-row" style="cursor:default"><span><b>How many</b><small>on this side · ' + rs(num((cbBay(c, 'window') || {}).price) || 0) + ' each</small></span><span class="wz-stp"><button type="button" class="wz-pm" data-wzwn="' + sd + ':-1" aria-label="Fewer windows"' + (wl.length <= 0 ? ' disabled' : '') + '>−</button><b class="wz-hv">' + wl.length + '</b><button type="button" class="wz-pm" data-wzwn="' + sd + ':1" aria-label="More windows"' + (wl.length >= fr2 ? ' disabled' : '') + '>+</button></span></div>';
          wl.forEach(function (x, k) { var wmax = bayW - 0.5, smax = Hc2 - 0.5 - x.h, hmax = Math.min(6, Hc2 - 0.5 - x.s);
            h += '<div class="wz-win"><div class="wz-wh"><b>Window ' + (k + 1) + '</b><span>panel ' + (x.i + 1) + ' of ' + n + '</span><span class="wz-stp"><button type="button" class="wz-pm" data-wzwm="' + sd + ':' + k + ':-1" aria-label="Move left">‹</button><button type="button" class="wz-pm" data-wzwm="' + sd + ':' + k + ':1" aria-label="Move right">›</button></span></div>' +
              '<div class="wz-wg">' + stp2(k, 'w', 'Width', x.w, 1.5, wmax) + stp2(k, 'h', 'Height', x.h, 1, hmax) + stp2(k, 's', 'From the floor', x.s, 0.5, smax) + '</div></div>'; });
        }
        if (par) { h += '<p class="wz-sub" style="margin-top:8px">No entrance on this side — the parapet is in the way.</p>'; return; }
        var blk = cbWallBlock(c, O === lay ? lay : cbWingLay(c, lay), s0), nfree = blk.filter(function (z) { return !z; }).length;
        if (!nfree) { h += '<p class="wz-sub" style="margin-top:8px">No entrance on this side — rooms inside stand right behind this wall.</p>'; return; }
        if (p.wall !== 'fold') h += '<p class="wz-lbl wz-nb">Entrance on this side?</p><div class="wz-tabs"><button type="button" data-wzdo="' + sd + ':0" class="' + (p.door ? '' : 'on') + '">No</button><button type="button" data-wzdo="' + sd + ':1" class="' + (p.door ? 'on' : '') + '">Yes</button></div>';
        if (!p.door) return;
        var gl = p.wall === 'glass', DT = lay.use ? [['single', 'Aluminium glass door', '3 ft · single swing' + (lay.use === 'wash' ? ' · frosted glass' : '')]] : WZ_DOORS.filter(function (d) { return cbSpan(c, wzDoorKey(c, d[0], gl)) <= n; });
        if (p.wall !== 'fold') h += '<p class="wz-lbl wz-nb">Door type</p>' + wzCards(DT, p.door, 'data-wzdt="' + sd + '" data-v', function (d) { return wzTry(c, lay, function (l2) { wzBuild(c, l2, psW(wzPsWith(ps, sd, { door: d[0] }))); }); },
          function (d) { var l2 = cbClone(lay); l2.L = 12; l2.W = 10; wzBuild(c, l2, withW({ ps: { front: { wall: gl ? 'glass' : 'solid', door: d[0], pos: 'm' }, right: { wall: 'solid' }, back: { wall: 'solid' }, left: { wall: 'solid' } }, windows: 0, rooms: false, toilet: false, wc: false, pantry: false })); return mini(l2); });
        if (!gl && !lay.use && (p.door === 'single' || p.door === 'double') && arr(c.sdoors).length > 1) h += '<p class="wz-lbl wz-nb">Door material</p>' + wzCards(arr(c.sdoors).map(function (x) { return [x.name, x.name, /wpc/i.test(x.name) ? 'waterproof, termite-proof' + (/32/.test(x.name) ? ' · thicker, solid feel' : '') : 'standard']; }), lay.sdoor || arr(c.sdoors)[0].name, 'data-cchk="sdoor" data-v', function (x) { return wzTry(c, lay, function (l2) { l2.sdoor = x[0]; }); });   /* 264 (owner): flush / WPC 24 / WPC 32 */
        if (WZ_SPAN[p.door]) h += wzLeavesUI(c, lay, sd, p, n);
        var sc9 = 300 / Math.max(1, n), at = +p.pos || 0, sp = 1, o2 = '';
        ks.forEach(function (k, i) { var b = cbBay(c, k); if (b && b.door) { if (cbSpan(c, k) > 1 && at === i) sp = cbSpan(c, k); } });
        for (var i = 0; i < n; i++) { var k = ks[i], b = cbBay(c, k), dr = b && b.door, cont = k === '-';
          if (blk[i] && !dr && !(cont && i > at && i < at + sp)) { o2 += '<rect x="' + (10 + i * sc9 + 1) + '" y="8" width="' + (sc9 - 2) + '" height="34" rx="3" fill="#E4E0DA" stroke="#C9C2B6" stroke-dasharray="3 2"/><text x="' + (10 + i * sc9 + sc9 / 2) + '" y="30" text-anchor="middle" font-size="9" fill="#8A8378" pointer-events="none">' + (blk[i] === 'wing' ? 'Wing' : 'Room') + '</text>'; continue; }
          o2 += '<rect data-wzpos="' + sd + ':' + i + '" x="' + (10 + i * sc9 + 1) + '" y="8" width="' + (sc9 - 2) + '" height="34" rx="3" fill="' + (dr || (cont && i > at && i < at + sp) ? '#F0997B' : b && b.glass ? '#CFE6EE' : k === 'window' ? '#E3EEF2' : '#EFE9DF') + '" stroke="#B9AE9C" style="cursor:pointer"/>';
          o2 += '<text x="' + (10 + i * sc9 + sc9 / 2) + '" y="30" text-anchor="middle" font-size="10" fill="#4A4640" pointer-events="none">' + (dr ? 'Door' : cont ? '' : b && b.glass ? 'Glass' : k === 'window' ? 'Window' : 'Wall') + '</text>'; }
        h += '<p class="wz-lbl wz-nb">Where on the wall · tap a panel</p><svg viewBox="0 0 320 50" style="width:100%;display:block" role="img" aria-label="' + wzSN(sd) + ' wall, ' + n + ' panels of ' + bayW + ' ft">' + o2 + '</svg>';
        h += '<p class="wz-sub" style="margin-top:4px">Tap the panel where the door should start · left and right as seen from outside</p>';   /* 360 (owner): no Left end / Middle / Right end — tapping the panel does it */
        if (false) h += '<p class="wz-lbl wz-nb">Sliding door tracks</p>' + wzCards(arr(c.tracks).map(function (t) { return [t.name, t.name, t.name.charAt(0) + ' glass panels slide']; }), lay.tracks || arr(c.tracks)[0].name, 'data-wztrk', function (t) { return wzTry(c, lay, function (l2) { l2.tracks = t[0]; }); });
        if (num(c.full_door) && !lay.use) h += tgl('data-wzfull="1"', lay.full_doors === true, 'Full-height doors', 'doors are 8 ft high with wall above — this takes them up to the roof (all doors)', dif(function (l2) { l2.full_doors = true; }, function (l2) { l2.full_doors = false; }));
      });
    } else if (sc === 2) {   /* 353 (owner): PUF roof (white underside, MS frame shows) / PUF + false ceiling / glass */
      var rf = cbRoofK(c, lay), RF = [['puf', 'PUF roof', 'plain white PUF underside — the MS frame shows below it'], ['pufc', 'PUF + false ceiling', 'flat ceiling with LED lights hides the frame'], ['glass', 'Glass roof', '10.38 laminated glass on slim MS members']].filter(function (r) { return cbRoofSet(c, cbClone(lay), r[0]) && !(r[0] === 'glass' && lay.use); });   /* 368: pods have a PUF roof */
      h += wzCards(RF, rf, 'data-wzroof', function (r) { return wzTry(c, lay, function (l2) { cbRoofSet(c, l2, r[0]); }); });
      if (cbItem(c, 'solar') && rf !== 'glass') { var so = num((lay.items || {}).solar) > 0;   /* 367 (owner): solar panels on the roof? the roof frame is made stronger for them — rate added later */
        h += '<p class="wz-lbl">Solar panels on the roof?</p><div class="wz-tabs"><button type="button" data-cbsolar="0" class="' + (so ? '' : 'on') + '">No</button><button type="button" data-cbsolar="1" class="' + (so ? 'on' : '') + '">Yes</button></div><p class="wz-sub" style="margin-top:4px">' + (so ? 'The roof frame is made stronger to carry the panels and their stand. Its rate is added when our team confirms the panel size.' : 'Pick Yes if you want solar panels later — the roof is built stronger for them now') + '</p>'; }
      var CEI = arr(c.ceilings).filter(function (z) { return !/gypsum/i.test(z.name); });   /* 356 (owner): no gypsum false ceiling */
      if (rf === 'pufc' && CEI.length) { if (/gypsum/i.test(lay.ceiling_type || '')) lay.ceiling_type = CEI[0].name; var ct3 = CEI.filter(function (z) { return z.name === lay.ceiling_type; })[0] || CEI[0]; h += '<p class="wz-lbl">False ceiling</p>' + wzCards(CEI.map(function (z) { return [z.name, z.name, rs(z.rate) + ' / sq ft']; }), ct3.name, 'data-cchk="ceiling_type" data-v', function (z) { return wzTry(c, lay, function (l2) { l2.ceiling_type = z[0]; }); }); }
    } else if (sc === 3) {
      var tg = function (key, name, sub, item) { var it = cbItem(c, item); if (!it) return ''; var on = !!w[key], t1 = wzTry(c, lay, function (l2) { var ch = {}; ch[key] = true; wzBuild(c, l2, withW(ch)); }), t0 = wzTry(c, lay, function (l2) { var ch = {}; ch[key] = false; wzBuild(c, l2, withW(ch)); });
        return '<label class="wz-row"><span><b>' + esc(name) + '</b><small>' + esc(sub) + '</small></span><span class="wz-pr">' + (t1 != null && t0 != null ? '+' + rs(t1 - t0) : '') + '</span><input type="checkbox" class="wz-sw" data-wztog="' + key + '"' + (on ? ' checked' : '') + '></label>'; };
      var IS3 = cbIns(lay), wsh = function (on) { return wzTry(c, lay, function (l2) { var w2 = withW({ wash: on }); l2.inside = JSON.parse(JSON.stringify(IS3)); cbInsApply(c, l2, w2); }); }, wd = wsh(true), wn = wsh(false);   /* 364 (owner): one washroom, one question screen per room after this */
      if (lay.use) { var IU = IS3;   /* 367: a pod — only what that room needs */
        if (lay.use === 'pantry') h += '<div class="wz-note">A pantry on its own — counter along the back wall.</div>' + inScreens(c, lay, withW({ wash: false, pantry: true }));
        else if (lay.use === 'wash') h += '<div class="wz-note">The whole cabin is the washroom. Waterproofing with a floor drain is always included.</div>' + inScreens(c, lay, withW({ wash: true, pantry: false }));
        else if (lay.use === 'store') h += '<p class="wz-lbl">Racks inside</p>' + inCards([['t', 'With racks', 'metal racks on the walls', 'st_rack'], ['f', 'Empty room', 'you keep your own', 'st_empty']], IU.racks !== false ? 't' : 'f', 'racks') + (IU.racks !== false ? IN_NOTE_R : '');
        else { h += '<p class="wz-lbl">Staff room</p><p class="wz-lbl wz-nb">Bed</p>' + inCards([['single', 'Single bed', 'one person, 3 × 6′ 6″', 'sb_single'], ['bunk', 'Bunk bed', 'two people, same floor space', 'sb_bunk']], IU.sbed, 'sbed') + '<p class="wz-lbl wz-nb">Also</p>' + inYes([['ward', 'Wardrobe']], IU.furn, 'furn') + '<div class="wz-note cb-miss" style="background:#FBEDE7;border-color:#E9B9A6' + (cbMissHtml() ? '' : ';display:none') + '">' + cbMissHtml() + '</div>' + IN_NOTE;
          h += '<p class="wz-lbl">Own washroom</p>' + inChips([['f', 'No'], ['t', 'Yes — waterproofing included']], IU.swc ? 't' : 'f', 'swc') + (IU.swc ? inScreens(c, lay, withW({ wash: true, pantry: false })) : '') + '<p class="wz-lbl">Curtains or blinds</p>' + inChips([['f', 'No'], ['t', 'Yes']], IU.curt.on ? 't' : 'f', 'curt.on') + (IU.curt.on ? inCards([['sheer', 'Sheer', 'soft light, some privacy', 'cu_sheer'], ['blackout', 'Blackout', 'full privacy, dark room', 'cu_black'], ['roller', 'Roller blinds', 'neat, roll up to the top', 'cu_roll']], IU.curt.kind, 'curt.kind') : ''); }
      } else {
      h += '<p class="wz-lbl">What goes inside?</p>' +
        (w.wash || w.pantry || IS3.staff || IS3.store.on ? '<div class="wz-note">Washroom, pantry, staff and storage rooms are now made with <b>Partition walls</b> + the items below (or as their own pod). Switch the old one off to use the new way.</div>' : '') +   /* 387 (owner) */
        (w.wash && (cbItem(c, 'toilet') || cbItem(c, 'wc')) ? '<label class="wz-row"><span><b>Washroom</b><small>you pick the fittings next</small></span><span class="wz-pr">' + (wd != null && wn != null ? '+' + rs(wd - wn) : '') + '</span><input type="checkbox" class="wz-sw" data-wztog="wash"' + (w.wash ? ' checked' : '') + '></label>' : '') +
        (w.pantry ? tg('pantry', 'Pantry', 'counter, cabinets, chimney', 'pantry') : '') +
        (IS3.staff && cbItem(c, 'ppart') ? tgl('data-wztog="istaff"', !!IS3.staff, 'Staff room', 'an 8 ft room at one end with its own door, single bed + wardrobe', '') : '') +
        (IS3.store.on && cbItem(c, 'store') ? tgl('data-wztog="istore"', !!IS3.store.on, 'Storage room', '5 × 5 ft with its own walls and door', '+' + rs(cbItem(c, 'store').price)) : '') +
        cbPartTgl(c, lay) + tgl('data-wztog="icurt"', !!IS3.curt.on, 'Curtains or blinds', 'on the glass walls and windows', '') +
        tgl('data-wztog="ifurn"', !!IS3.furn.on, 'Furniture', 'sofas, beds, dining, desks, storage, bar, games, gym — for design', '') + (IS3.furn.on ? cbCat(lay) : '') +
        tgl('data-wztog="iwfit"', !!(IS3.wfit && IS3.wfit.on), 'Washroom fittings', 'WC, basin, shower, washing machine — for design', '') + (IS3.wfit && IS3.wfit.on ? cbCat(lay, true) : '') +
        tgl('data-wztog="iwall"', !!IS3.walls.on, 'Walls inside', 'paint, wallpaper or a feature wall', '');
      h += cbPartSec(c, lay);   /* 380 (owner): partition walls instead of 'split into 2 rooms' + what each room they make is for */
      h += '<div class="wz-note">Sizes and places follow standard clearances. You can still move things on the 2D layout.</div>' + inScreens(c, lay, w); }
      h += elecScreen(c, lay, w);   /* 370 */
      if (false) h += '';
      else if (arr(lay.places).length && lay.use !== 'wash' && lay.use !== 'store') h += '<p class="wz-lbl">Move things if you like (drag on the plan)</p><div id="cbPlanBox" style="background:#fff;border:1px solid #E2D6C4;border-radius:12px;padding:6px">' + cbPlan(c, lay, null, S.psel, true) + '</div>' + (S.psel != null && lay.places[S.psel] ? '<div style="display:flex;gap:8px;margin-top:8px"><button type="button" class="wz-chip" data-pact="rot">Turn</button><button type="button" class="wz-chip" data-pact="done">Done</button></div>' : '');
    } else if (sc === 4) {   // 159: pergola projection (always, like a pergola — never a PUF box) and the rain gutter · 391: the roof comes first on this step
      var rf = cbRoofK(c, lay), RF = [['puf', 'PUF roof', 'plain white PUF underside — the MS frame shows below it'], ['pufc', 'PUF + false ceiling', 'flat ceiling with LED lights hides the frame'], ['glass', 'Glass roof', '10.38 laminated glass on slim MS members']].filter(function (r) { return cbRoofSet(c, cbClone(lay), r[0]) && !(r[0] === 'glass' && lay.use); });   /* 368: pods have a PUF roof */
      h += '<p class="wz-lbl wz-nb">Roof</p>' + wzCards(RF, rf, 'data-wzroof', function (r) { return wzTry(c, lay, function (l2) { cbRoofSet(c, l2, r[0]); }); });
      if (cbItem(c, 'solar') && rf !== 'glass') { var so = num((lay.items || {}).solar) > 0;   /* 367 (owner): solar panels on the roof? the roof frame is made stronger for them — rate added later */
        h += '<p class="wz-lbl wz-nb">Solar panels on the roof?</p><div class="wz-tabs"><button type="button" data-cbsolar="0" class="' + (so ? '' : 'on') + '">No</button><button type="button" data-cbsolar="1" class="' + (so ? 'on' : '') + '">Yes</button></div><p class="wz-sub" style="margin-top:4px">' + (so ? 'The roof frame is made stronger to carry the panels and their stand. Its rate is added when our team confirms the panel size.' : 'Pick Yes if you want solar panels later — the roof is built stronger for them now') + '</p>'; }
      var CEI = arr(c.ceilings).filter(function (z) { return !/gypsum/i.test(z.name); });   /* 356 (owner): no gypsum false ceiling */
      if (rf === 'pufc' && CEI.length) { if (/gypsum/i.test(lay.ceiling_type || '')) lay.ceiling_type = CEI[0].name; var ct3 = CEI.filter(function (z) { return z.name === lay.ceiling_type; })[0] || CEI[0]; h += '<p class="wz-lbl wz-nb">False ceiling</p>' + wzCards(CEI.map(function (z) { return [z.name, z.name, rs(z.rate) + ' / sq ft']; }), ct3.name, 'data-cchk="ceiling_type" data-v', function (z) { return wzTry(c, lay, function (l2) { l2.ceiling_type = z[0]; }); }); }
      if (c.proj || num(c.deck_light) || num(c.gutter)) h += '<p class="wz-lbl wz-nb" style="margin-top:18px">Outside</p>';
      var P = c.proj, lp = lay.proj || {}, sides = arr(lp.sides);
      if (P) {
        h += '<p class="wz-lbl wz-nb">Projection over the walls · ' + fi(num(P.depth) || 1.5).replace("'-", '′ ').replace('"', '″') + ' deep — on which walls?</p><div class="wz-tabs">' + WZ_SIDES.map(function (sd) { var on = sides.indexOf(sd[0]) >= 0; return '<button type="button" data-wzpj="' + sd[0] + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '">' + (on ? '✓ ' : '') + sd[1] + '</button>'; }).join('') + '</div>';
        var pset = function (key, list, lbl, attr) { list = arr(list); if (!list.length) return ''; return '<p class="wz-lbl wz-nb">' + lbl + '</p>' + wzCards(list.map(function (x) { return [x.name, x.name, '']; }), lp[key] || list[0].name, attr, function (x) { return wzTry(c, lay, function (l2) { l2.proj = Object.assign({}, l2.proj); l2.proj[key] = x[0]; }); }); };
        if (!lay.use && sides.length) h += pset('design', P.designs, 'Pergola design', 'data-wzpd') + pset('top', P.tops, 'Cover on top', 'data-wzpt') + pset('under', P.unders, 'Underneath', 'data-wzpu');   /* 368: a pod keeps only a small projection over the door */
        if (sides.length && P.deck && typeof P.deck === 'object' && arr(c.floors).length) { var FLP = arr(c.floors); h += '<p class="wz-lbl wz-nb">Deck under the projection — its floor</p>' + wzCards(FLP.map(function (x) { return [x.name, x.name, rs(num(P.deck.rate) + num(x.rate)) + ' / sq ft']; }), lp.floor || lay.floor || FLP[0].name, 'data-wzpf', function (x) { return wzTry(c, lay, function (l2) { l2.proj = Object.assign({}, l2.proj); l2.proj.floor = x[0]; }); }) + '<p class="wz-sub" style="margin-top:4px">Factory-made MS frame + 18 mm cement board, level with the cabin floor</p>'; }   /* 428 */
        h += '<div class="wz-note">💡 Lights under the projection are always included.</div>';
      }
      if (num(c.deck_light) && !lay.use) {   // 188 · 368: not on pods
        var dl = arr(lay.deck_lights);
        h += '<p class="wz-lbl wz-nb">Deck edge light <span style="font-weight:400;color:#8A857C">· glowing strip · ' + rs(c.deck_light) + ' / ft</span></p><div class="wz-tabs">' + WZ_SIDES.map(function (sd) { var on = dl.indexOf(sd[0]) >= 0, ln = sd[0] === 'front' || sd[0] === 'back' ? num(lay.L) : num(lay.W); return '<button type="button" data-wzdl="' + sd[0] + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '">' + (on ? '✓ ' : '') + sd[1] + ' <small>+' + rs(ln * num(c.deck_light)) + '</small></button>'; }).join('') + '</div>';
      }
      if (num(c.gutter)) {
        h += tgl('data-wzgon="1"', SIDES.indexOf(lay.gutter) >= 0, 'Rain gutter + downpipe', 'collects roof water and drains it on one side', SIDES.indexOf(lay.gutter) >= 0 ? '' : '+' + rs(num(c.gutter) * num(lay.L)));
        if (SIDES.indexOf(lay.gutter) >= 0) h += '<p class="wz-lbl wz-nb">Roof slope — water drains to the</p><div class="wz-tabs">' + WZ_SIDES.map(function (sd) { return '<button type="button" data-wzgut="' + sd[0] + '" class="' + (sd[0] === lay.gutter ? 'on' : '') + '">' + sd[1] + '</button>'; }).join('') + '</div>';
      }
    } else if (sc === 5) {
      var row = function (key, list, lbl) { list = arr(list); if (list.length < 2) return ''; return '<p class="wz-lbl">' + lbl + '</p>' + wzCards(list.map(function (x) { return [x.name, x.name.replace(/ — .*$/, '').replace(/ \(.*\)$/, ''), '']; }), lay[key], 'data-cchk="' + key + '" data-v', function (x) { return wzTry(c, lay, function (l2) { l2[key] = x[0]; }); }); };
      h += '<div class="wz-note">💡 LED lights inside are always included.</div>';
      // 188: floor finish (always one), wall finish + shade per wall, false ceiling type
      if (lay.use === 'wash') h += '<div class="wz-note">The floor is tiled with the washroom — no vinyl or wood in a wet room.</div>';
      if (arr(c.floors).length && lay.use !== 'wash') h += '<p class="wz-lbl wz-nb">Floor</p>' + wzCards(arr(c.floors).map(function (x) { return [x.name, x.name.replace(/ — .*$/, '').replace(/ \(.*\)$/, ''), /client/i.test(x.name) ? 'floor by you' : /plank|wood/i.test(x.name) ? 'real wood-grain laminate' : /vinyl/i.test(x.name) ? 'wood-look vinyl planks' : '']; }), lay.floor || arr(c.floors)[0].name, 'data-cchk="floor" data-v', function (x) { return wzTry(c, lay, function (l2) { l2.floor = x[0]; }); });
      if (arr(c.wall_fins).length) {
        var WSM = w.wsame !== false && (w.wsame === true || SIDES.every(function (x) { return JSON.stringify((lay.wall_fin || {})[x] || {}) === JSON.stringify((lay.wall_fin || {}).front || {}); })); w.wsame = WSM; if (WSM) w.wside = 'front';   /* 391 (owner): same finish on all walls unless switched off */
        var ws2 = w.wside || 'front', wf2 = (lay.wall_fin || {})[ws2] || {}, fin2 = wf2.fin || arr(c.wall_fins)[0].name, sh2 = wf2.shade || (arr(c.shades)[0] || {}).name;
        h += '<p class="wz-lbl wz-nb">Walls</p>' + tgl('data-wzsame="1"', WSM, 'Same finish on all walls', 'switch off to pick each wall', '') + (WSM ? '' : '<div class="wz-tabs">' + WZ_SIDES.map(function (sd) { var f3 = ((lay.wall_fin || {})[sd[0]] || {}), hx = (arr(c.shades).filter(function (z) { return z.name === f3.shade; })[0] || arr(c.shades)[0] || {}).hex; return '<button type="button" data-wzws="' + sd[0] + '" class="' + (sd[0] === ws2 ? 'on' : '') + '"><i style="display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:5px;vertical-align:-1px;border:1px solid #0002;background:' + (/wpc|laminate|wood/i.test(f3.fin || '') ? '#7A5537' : hx || '#F2EFE8') + '"></i>' + sd[1] + '</button>'; }).join('') + '</div>');
        h += wzCards(arr(c.wall_fins).map(function (x) { return [x.name, x.name, x.rate ? rs(x.rate) + ' / sq ft of wall' : '']; }), fin2, 'data-wzwf', function (x) { return wzTry(c, lay, function (l2) { var o3 = Object.assign({}, l2.wall_fin); o3[ws2] = { fin: x[0], shade: sh2 }; l2.wall_fin = o3; }); });
        if (arr(c.shades).length && !/wpc|laminate|wood/i.test(fin2)) h += '<p class="wz-lbl wz-nb">Shade' + (WSM ? '' : ' — ' + esc(ws2) + ' wall') + ': ' + esc(sh2 || '') + '</p><div style="display:flex;gap:8px;flex-wrap:wrap">' + arr(c.shades).map(function (z) { return '<button type="button" data-wzsh="' + esc(z.name) + '" class="wz-sw-col' + (z.name === sh2 ? ' on' : '') + '" style="background:' + esc(z.hex) + '" title="' + esc(z.name) + '" aria-label="' + esc(z.name) + '"></button>'; }).join('') + '</div>' + (WSM ? '' : '<button type="button" class="wz-chip" data-wzshall="1" style="margin-top:8px">Use this finish on all walls</button>');
      }
      var frames = arr(c.frames), fcol = function (n) { n = n.toLowerCase(); return /grey/.test(n) ? '#8A8A8A' : /white/.test(n) ? '#FFFFFF' : /wood/.test(n) ? '#8B5A2B' : '#2E2E2E'; };
      if (frames.length > 1) h += '<p class="wz-lbl wz-nb">Frame colour</p><div style="display:flex;gap:12px;flex-wrap:wrap">' + frames.map(function (f) { var t = wzTry(c, lay, function (l2) { l2.frame = f.name; }); return '<button type="button" data-cch="frame" data-v="' + esc(f.name) + '" class="wz-sw-col' + (lay.frame === f.name ? ' on' : '') + '" style="background:' + fcol(f.name) + '" aria-label="' + esc(f.name) + '" title="' + esc(f.name) + (t != null && t > q0.total ? ' +' + rs(t - q0.total) : '') + '"></button>'; }).join('') + '</div><p class="wz-sub" style="margin-top:4px">' + esc(lay.frame || '') + '</p>';
      var up = function (key, list, name, sub) { list = arr(list); if (list.length < 2) return ''; var on = lay[key] && lay[key] !== list[0].name, t1 = wzTry(c, lay, function (l2) { l2[key] = list[1].name; }), t0 = wzTry(c, lay, function (l2) { l2[key] = list[0].name; });
        return '<label class="wz-row"><span><b>' + esc(name) + '</b><small>' + esc(sub) + '</small></span><span class="wz-pr">' + (t1 != null && t0 != null ? '+' + rs(t1 - t0) : '') + '</span><input type="checkbox" class="wz-sw" data-wzup="' + key + '"' + (on ? ' checked' : '') + '></label>'; };
      var hasG = cbRoofK(c, lay) === 'glass' || SIDES.some(function (sd) { return arr((lay.walls || {})[sd]).some(function (k) { var b = cbBay(c, k); return b && b.glass; }); });   /* 368 (owner): glass type on proper cabins — clear toughened / DGU / security (laminated) / DGU + security; none on a cabin without glass */
      if (hasG && arr(c.glasses).length > 1 && !lay.use) h += '<p class="wz-lbl wz-nb">Glass</p>' + wzCards(arr(c.glasses).map(function (g) { return [g.name, g.name.replace(/ — .*$/, ''), /dgu|double/i.test(g.name) && /secur|lamin/i.test(g.name) ? 'cooler + safer' : /dgu|double/i.test(g.name) ? 'cooler, quieter inside' : /secur|lamin/i.test(g.name) ? 'holds together if broken' : /tint|reflect/i.test(g.name) ? 'less glare from outside' : /frost/i.test(g.name) ? 'light in, no view in' : 'standard']; }), lay.glass || arr(c.glasses)[0].name, 'data-cchk="glass" data-v', function (g) { return wzTry(c, lay, function (l2) { l2.glass = g[0]; }); });
      h += '<p class="wz-lbl wz-nb">Upgrades</p>' + up('panel', c.panels, 'Outer walls 75 mm', 'instead of 50 mm Aerocon — better insulation');
      if (cbItem(c, 'ipanel75')) { var ia = cbInArea(c, lay); if (ia) { var ip = cbItem(c, 'ipanel75');   /* 327 (owner): inside walls 50 mm, 75 mm as an upgrade */
        h += '<label class="wz-row"><span><b>Inside walls 75 mm</b><small>partitions and toilet walls · ' + ia + ' sq ft · instead of 50 mm</small></span><span class="wz-pr">+' + rs(Math.round(ia * num(ip.price))) + '</span><input type="checkbox" class="wz-sw" data-wzip="1"' + (lay.ip75 ? ' checked' : '') + '></label>'; } }
      var ceilOn = num((lay.items || {}).ceiling) > 0;
      arr(c.items).filter(function (it) { return !cbPlaceable(it); }).forEach(function (it) { if (it.unit === 'floor' && (it.key === 'ceiling' || it.key === 'solar')) return;   /* 353: asked on the Roof step */
        if (it.unit === 'floor' && it.key === 'ceiling' && arr(c.ceilings).length) { var ct2 = arr(c.ceilings).filter(function (z) { return z.name === lay.ceiling_type; })[0] || arr(c.ceilings)[0];
        h += '<label class="wz-row"><span><b>False ceiling with LED</b><small>whole floor</small></span><span class="wz-pr">' + (ceilOn ? '' : '+' + rs(Math.round(num(ct2.rate) * num(lay.L) * num(lay.W)))) + '</span><input type="checkbox" class="wz-sw" data-citc="ceiling"' + (ceilOn ? ' checked' : '') + '></label>';
        if (ceilOn) h += wzCards(arr(c.ceilings).map(function (z) { return [z.name, z.name, rs(z.rate) + ' / sq ft']; }), ct2.name, 'data-cchk="ceiling_type" data-v', function (z) { return wzTry(c, lay, function (l2) { l2.ceiling_type = z[0]; }); }); return; }
        if (it.unit === 'floor') h += '<label class="wz-row"><span><b>' + esc(it.name.replace(/ \(.*\)$/, '')) + '</b><small>' + rs(it.price) + ' / sq ft</small></span><span class="wz-pr">+' + rs(Math.round(it.price * num(lay.L) * num(lay.W))) + '</span><input type="checkbox" class="wz-sw" data-citc="' + esc(it.key) + '"' + ((num((lay.items || {})[it.key]) || 0) ? ' checked' : '') + '></label>'; });
    } else {
      var gname = (WZ_GLASS.filter(function (g) { return g[0] === w.glass; })[0] || ['', ''])[1], dname = (WZ_DOORS.filter(function (d) { return d[0] === w.door; })[0] || ['', ''])[1];
      var ins = []; if (w.rooms) ins.push('2 rooms'); if (w.toilet || w.wc) ins.push('washroom'); if (w.pantry) ins.push('pantry'); if (w.windows) ins.push(w.windows + ' window' + (w.windows > 1 ? 's' : ''));
      if (w.exhaust) ins.push('exhaust fans');
      var pj2 = lay.proj && arr(lay.proj.sides).length ? 'Pergola projection (' + arr(lay.proj.sides).join(', ') + ') · ' + [lay.proj.design, lay.proj.top, lay.proj.under].filter(Boolean).join(' · ') : '';
      if (S.pdp && S.studio && DS_SOLO && !S.site && !lay.use) h += lookPanel();   /* 391: the step's own heading says it */   // 299 · 368: not for pods
      h += '<ul class="wz-sum"><li><b>' + fi(lay.L) + ' × ' + fi(lay.W) + '</b> · ' + (num(lay.L) * num(lay.W)) + ' sq ft</li><li>' + esc(gname) + ' · ' + esc(dname) + ' (' + esc(w.side) + ')' + (lay.full_doors === true ? ' · full-height doors' : ' · 8 ft doors') + (SIDES.some(function (sd) { return lay.walls[sd].indexOf('slide') >= 0; }) && lay.tracks ? ' · ' + esc(lay.tracks) : '') + '</li><li>' + esc(ins.join(' · ') || 'open inside') + '</li>' + (pj2 ? '<li>' + esc(pj2) + '</li>' : '') + (SIDES.indexOf(lay.gutter) >= 0 ? '<li>Rain gutter, slope to the ' + esc(lay.gutter) + '</li>' : '') + '<li>' + esc([lay.roof, lay.frame, lay.height].filter(Boolean).join(' · ')) + ' · LED lights included</li></ul>';
      h += '<div class="wz-note"><b>Before we make it:</b> final drawings of your cabin are sent to you for approval. Making starts only after you approve them.</div>';
      if (S.studio && S.site && S.site.kind === 'terrace') h += '<button type="button" class="plan-card" data-ar="open"><span>🛋️</span><span><b>Add things around it — here</b><small>Seating, planters, a pergola, a bar… on your terrace with this cabin, in this 3D</small></span><i>→</i></button>';   // 193j
      if (S.fromPlan == null) h += '<button type="button" class="plan-card" onclick="mtoPlanFrom()"><span>🗺️</span><span><b>Add more around it</b><small>Put a pergola, seating, planters, a bar… on your ' + (S.site && S.site.kind === 'terrace' ? 'terrace' : 'lawn') + ' with this cabin — see it all in 3D</small></span><i>→</i></button>';   // 193f
      if (S.pdp) h += pdpTail(PRODS[S.id], m, o);
      h += partsMini();
      if (S && !S.cabDone) { S.cabDone = true; setTimeout(function () { try { var x0 = PRODS[S.id]; if (x0 && document.getElementById('mtoFull') && !document.getElementById('mfParts')) window.mtoShowParts(); } catch (e) {} }, 0); }
      if (!DS_SOLO) h += '<button type="button" class="wz-back" data-wzadv="1">✎ Edit each wall yourself</button>';   // 283 (owner): no wall-by-wall editing in the studio
    }
    if (S.studio && !w.adv && st < 6) h = cqSplit(h, st);   // 202: one kind of choice at a time inside the step
    if (S.pdp && S.studio && DS_SOLO && !w.adv) {   // 283: the design studio's stage panel (same base as the pergola)
      var gz = function (re) { var x = (lay.walls || {}), n = 0; SIDES.forEach(function (sd) { arr(x[sd]).forEach(function (k) { if (re.test(String(k))) n++; }); }); return n; };
      var SM = [(lay.use ? (CB_USE.filter(function (x) { return x[0] === lay.use; })[0] || ['', ''])[1] + ' · ' : '') + fLW(lay.L, lay.W) + (lay.wing && cbWing(c, lay) ? ' + wing ' + lay.wing.L + ' × ' + lay.wing.W + ' (' + (lay.wing.shape || 'L') + '-shape)' : '') + ' · ' + esc(String(lay.height || '8.5 ft').replace(/ clear height$/i, '')) + ' clear', esc((WZ_GLASS.filter(function (g) { return g[0] === w.glass; })[0] || ['', ''])[1]) + ' · ' + (gz(/door|slide|fold|double/) || 1) + ' entrance' + (gz(/door|slide|fold|double/) > 1 ? 's' : ''), (({ puf: 'PUF roof', pufc: 'PUF + false ceiling', glass: 'Glass roof' })[cbRoofK(c, lay)] || '') + (num((lay.items || {}).solar) > 0 ? ' · solar-ready' : ''), lay.use === 'store' ? (cbIns(lay).racks !== false ? 'Racks' : 'Empty room') : lay.use === 'staff' ? (cbIns(lay).sbed === 'bunk' ? 'Bunk bed' : 'Single bed') + (cbIns(lay).swc ? ' + washroom' : '') : lay.use === 'wash' ? 'Washroom fittings' :  arr(lay.places).length ? arr(lay.places).map(function (p) { return CB_SHORT[p.key] || ''; }).filter(function (v, i, a) { return v && a.indexOf(v) === i; }).join(', ') : 'Open room', lay.proj && arr(lay.proj.sides).length ? 'Projection on ' + arr(lay.proj.sides).join(', ') : 'No projection', ''];
      SM[7] = (CB_USE.filter(function (x) { return x[0] === cbUse(lay); })[0] || ['', 'Multipurpose'])[1]; SM[0] = SM[0].replace(/^[^·]* · (?=\d)/, ''); SM[4] = [SM[2], SM[4]].filter(Boolean).join(' · '); SM[6] = lay.use ? 'Review' : lookSum(); var T7 = ['Size & shape', 'Walls & doors', 'Roof', 'Rooms inside', 'Roof & outside', 'Finish', lay.use ? 'Your pod' : 'Complete the look', 'Your cabin']; return dsStages(CBORD.map(function (j, i) { return { k: String(i), t: T7[j], sum: SM[j] || '' }; }), st, h + '</div>', 'wzgo');
    }
    if (S.pdp) return S.studio ? h + '</div>' : h;
    h += dimsBox + '<div class="wz-nav">' + (st > 0 ? '<button type="button" class="wz-prev" data-wzgo="' + (st - 1) + '">← Back</button>' : '<span></span>') + (st < 6 ? '<button type="button" class="wz-next" data-wzgo="' + (st + 1) + '">Next →</button>' : '') + '</div>';
    return h;
  }
  // 202: the cabin studio's step body cut at its labels — one kind of choice per screen (Next / Back walk through them, then the next step)
  function cqSplit(h, st) {
    var mk = '<div class="cbs-o">', at = h.indexOf(mk); if (at < 0) return h; var head = h.slice(0, at + mk.length), body = h.slice(at + mk.length);
    var parts = body.split('<p class="wz-lbl"'), ch = [], act = function (x) { return /<button|<input|<select/.test(x); };
    parts.forEach(function (x, i) { var c = i ? '<p class="wz-lbl"' + x : x; if (!c.replace(/<[^>]*>|\s/g, '')) return; if (!act(c) && ch.length) ch[ch.length - 1] += c; else ch.push(c); });
    for (var i = ch.length - 1; i > 0; i--) if (!act(ch[i - 1]) && !/wz-lbl/.test(ch[i - 1])) { ch[i] = ch[i - 1] + ch[i]; ch.splice(i - 1, 1); }   // a lone note goes with what follows
    if (S.cqSt !== st) { S.cqSt = st; S.cq = 0; } S.cqN = ch.length; if (ch.length < 2) { S.cq = 0; return h; }
    S.cq = Math.max(0, Math.min(ch.length - 1, S.cq || 0));
    return head + '<div class="ts-qh cq-qh"><span>' + (S.cq + 1) + ' of ' + ch.length + '</span><i>' + ch.map(function (z, i) { return '<b class="' + (i === S.cq ? 'on' : i < S.cq ? 'dn' : '') + '"></b>'; }).join('') + '</i></div><div class="cq-one">' + ch[S.cq] + '</div>' +
      '';   /* 391: Back only in the footer */
  }
  function cqMore() { return S && S.studio && !S.siteEd && S.wz && !S.wz.adv && S.wz.step < 6 && S.cqSt === S.wz.step && (S.cqN || 0) > 1 && (S.cq || 0) < S.cqN - 1; }
  function wzClick(t) {   // returns true when it handled the click
    var c = PRODS[S.id].cz.cabin, lay = S.o.layout, w = S.wz, k;
    if ((k = t.getAttribute('data-cbpar')) != null) { S.o.cpar = k === '1'; S.v3 = null; return true; }   /* 314: against the parapet / away from it */
    if ((k = t.getAttribute('data-cbuse')) != null) { if (cbUse(lay) !== k) { cbUseApply(c, lay, w, k, true); S.psel = null; S.sel3 = null; S.v3 = null; } return true; }   /* 367 */
    if ((k = t.getAttribute('data-cbpt')) != null) { cbPartClick(c, lay, k); return true; }   /* 380 */
    if ((k = t.getAttribute('data-cbsolar')) != null) { lay.items = Object.assign({}, lay.items); lay.items.solar = k === '1' ? 1 : 0; return true; }   /* 367 */
    if ((k = t.getAttribute('data-wzgo')) != null) { if (cbParkStop()) return true; if (S.studio && +k > Math.max(w.max || 0, w.step)) return true; if (S.planLock && S.fromPlan != null && +k < 1) return true;   /* 397 (owner): size / shape can change from the plan too — the plan finds it room */ if (S.siteEd) { S.siteEd = false; S.siteDone = true; } w.step = +k; w.adv = false; S.psel = null; S.v3 = null; return true; }
    if ((k = t.getAttribute('data-wzv')) != null) { S.v3 = k; return true; }
    if ((k = t.getAttribute('data-wztpl')) != null) { var tp = arr(c.templates).filter(function (x) { return x.code === k; })[0]; if (tp) { var keep = { step: w.step }; S.o.layout = lay = cbClone(tp.layout); cbDefaults(c, lay); S.wz = wzRead(c, lay); S.wz.step = keep.step; S.wz.adv = false; S.tpl = k; S.v3 = '3d'; S.sel3 = null; S.psel = null; if (S.pdp) S.furn = furnGuess(PRODS[S.id]); } return true; }
    if ((k = t.getAttribute('data-cstep')) != null) { var cs = k.split(':'); if (cs[0] === 'H') setDim('H', cbH(lay) + (+cs[1]) / 12); else setDim(cs[0], num(lay[cs[0]]) + (+cs[1]) / 12);   /* 394: inches */ return true; }
    if ((k = t.getAttribute('data-wztrk')) != null) { lay.tracks = k; return true; }
    if ((k = t.getAttribute('data-wzpj')) != null) { var pj = Object.assign({}, lay.proj), sd0 = arr(pj.sides).slice(), ix = sd0.indexOf(k); if (ix >= 0) { if (sd0.length > 1 || !(c.proj && c.proj.required)) sd0.splice(ix, 1); } else sd0.push(k); pj.sides = SIDES.filter(function (x) { return sd0.indexOf(x) >= 0; }); lay.proj = pj; return true; }
    if ((k = t.getAttribute('data-wzpd')) != null || (k = t.getAttribute('data-wzpt')) != null || (k = t.getAttribute('data-wzpu')) != null || (k = t.getAttribute('data-wzpf')) != null) { var pk = t.hasAttribute('data-wzpd') ? 'design' : t.hasAttribute('data-wzpt') ? 'top' : t.hasAttribute('data-wzpf') ? 'floor' : 'under'; lay.proj = Object.assign({}, lay.proj); lay.proj[pk] = k; return true; }
    if ((k = t.getAttribute('data-wzgut')) != null) { lay.gutter = k; return true; }
    // 188: more doors, deck lights, wall finishes
    if (t.getAttribute('data-wzmadd') != null) { var used = [w.side].concat(arr(w.more).map(function (x) { return x.side; })), fs = SIDES.filter(function (x) { return used.indexOf(x) < 0; })[0] || 'back'; w.more = arr(w.more).concat([{ door: 'single', side: fs }]); wzBuild(c, lay, w); return true; }
    if ((k = t.getAttribute('data-wzmd')) != null) { var q1 = k.split(':'); w.more = arr(w.more).slice(); w.more[+q1[0]] = Object.assign({}, w.more[+q1[0]], { door: q1[1] }); wzBuild(c, lay, w); return true; }
    if ((k = t.getAttribute('data-wzms')) != null) { var q2 = k.split(':'); w.more = arr(w.more).slice(); w.more[+q2[0]] = Object.assign({}, w.more[+q2[0]], { side: q2[1] }); wzBuild(c, lay, w); return true; }
    if ((k = t.getAttribute('data-wzmx')) != null) { w.more = arr(w.more).filter(function (z, zi) { return zi !== +k; }); wzBuild(c, lay, w); return true; }
    if ((k = t.getAttribute('data-wzdl')) != null) { var dl0 = arr(lay.deck_lights).slice(), di = dl0.indexOf(k); if (di >= 0) dl0.splice(di, 1); else dl0.push(k); lay.deck_lights = SIDES.filter(function (x) { return dl0.indexOf(x) >= 0; }); return true; }
    if ((k = t.getAttribute('data-wztab')) != null) { S.wzTab = k; S.v3 = null; return true; }   // 391
    if (t.getAttribute('data-wzsame') != null) { w.wsame = !(w.wsame !== false); if (w.wsame) { var src0 = Object.assign({}, (lay.wall_fin || {})[w.wside || 'front']), o6 = {}; SIDES.forEach(function (x) { o6[x] = Object.assign({}, src0); }); lay.wall_fin = o6; } return true; }   // 391: same finish on all walls (default)
    if ((k = t.getAttribute('data-wzws')) != null) { w.wside = k; return true; }
    if ((k = t.getAttribute('data-wzwf')) != null || (k = t.getAttribute('data-wzsh')) != null) { var sd3 = w.wside || 'front', o4 = Object.assign({}, lay.wall_fin), cur3 = Object.assign({ fin: arr(c.wall_fins)[0] && c.wall_fins[0].name, shade: (arr(c.shades)[0] || {}).name }, o4[sd3]);
      if (t.hasAttribute('data-wzwf')) cur3.fin = k; else cur3.shade = k; o4[sd3] = cur3; if (w.wsame !== false) SIDES.forEach(function (x) { o4[x] = Object.assign({}, cur3); }); lay.wall_fin = o4; return true; }
    if (t.getAttribute('data-wzshall') != null) { var src = Object.assign({}, (lay.wall_fin || {})[w.wside || 'front']), o5 = {}; SIDES.forEach(function (x) { o5[x] = Object.assign({}, src); }); lay.wall_fin = o5; return true; }
    if ((k = t.getAttribute('data-wzadv')) != null) { w.adv = k === '1'; w.aside = w.aside || 'front'; w.ai = 0; return true; }
    if ((k = t.getAttribute('data-wzside')) != null) { w.aside = k; w.ai = 0; return true; }
    if ((k = t.getAttribute('data-wp')) != null) { w.ai = +k; return true; }
    if ((k = t.getAttribute('data-wzpiece')) != null) { var ks = lay.walls[w.aside], hi = cbHead(ks, Math.min(w.ai, ks.length - 1)); if (cbSet(c, lay, w.aside, hi, k)) w.ai = Math.max(0, Math.min(hi, ks.length - cbSpan(c, k))); w.custom = true; return true; }
    if ((k = t.getAttribute('data-wzsize')) != null) { var z = WZ_SIZES.filter(function (y) { return y[0] === k; })[0]; lay.L = z[1]; lay.W = z[2]; wzBuild(c, lay, w); return true; }
    if ((k = t.getAttribute('data-wzglass')) != null) { w.glass = k; w.gs = null; if (cbSc(w.step) === 1 || w.ps) w.ps = wzLook(k, wzPs(c, lay, w)); wzBuild(c, lay, w); return true; }
    if ((k = t.getAttribute('data-wzw')) != null) { var p5 = wzPs(c, lay, w); var wv = t.getAttribute('data-v'), wo = (p5[k] || {}).wall; p5[k] = Object.assign({}, p5[k], { wall: wv }); if (wv === 'fold') { p5[k].door = 'fold'; p5[k].span = null; p5[k].pos = 'm'; } else if (wo === 'fold') { p5[k].door = SIDES.some(function (sd) { return sd !== k && p5[sd] && p5[sd].door; }) ? null : 'single'; p5[k].span = null; } wzBuild(c, lay, w); return true; }   /* 355 */
    if ((k = t.getAttribute('data-wzdo')) != null) { var q5 = k.split(':'), p6 = wzPs(c, lay, w); if (q5[1] === '0') { if (!SIDES.some(function (sd) { return sd !== q5[0] && p6[sd] && p6[sd].door; })) { toast('Keep at least one entrance'); return true; } p6[q5[0]] = Object.assign({}, p6[q5[0]], { door: null }); } else p6[q5[0]] = Object.assign({}, p6[q5[0]], { door: (p6[q5[0]] || {}).door || 'single', pos: 'm' }); wzBuild(c, lay, w); return true; }
    if ((k = t.getAttribute('data-wzwn')) != null) { var q9 = k.split(':'), p9 = wzPs(c, lay, w), s9 = q9[0], wl9 = arr(p9[s9].win).slice(); if (+q9[1] > 0) { var tk = {}; wl9.forEach(function (x) { tk[x.i] = 1; }); var ks9 = lay.walls[s9], fi9 = -1; ks9.forEach(function (kk, i) { var b = cbBay(c, kk); if (fi9 < 0 && !tk[i] && kk !== '-' && !(b && b.door)) fi9 = i; }); if (fi9 >= 0) wl9.push({ i: fi9, w: 2.5, h: 3.5, s: 3 }); } else if (wl9.length > 0) wl9.pop();   /* 386: 0 windows allowed */ p9[s9] = Object.assign({}, p9[s9], { win: wl9 }); wzBuild(c, lay, w); return true; }   /* 356 */
    if ((k = t.getAttribute('data-wzwm')) != null) { var qa = k.split(':'), pa = wzPs(c, lay, w), wa = arr(pa[qa[0]].win), xa = wa[+qa[1]]; if (xa) { var ksa = lay.walls[qa[0]], tka = {}; wa.forEach(function (x) { if (x !== xa) tka[x.i] = 1; }); for (var ia = xa.i + (+qa[2]); ia >= 0 && ia < ksa.length; ia += +qa[2]) { var ba = cbBay(c, ksa[ia]); if (!tka[ia] && ksa[ia] !== '-' && !(ba && ba.door)) { xa.i = ia; break; } } } wzBuild(c, lay, w); return true; }
    if ((k = t.getAttribute('data-wzwz')) != null) { var qb = k.split(':'), pb = wzPs(c, lay, w), xb = arr(pb[qb[0]].win)[+qb[1]]; if (xb) { var Hb = cbH(lay), bw = (num(c.bay) || 4) - 0.5, v = Math.round((+xb[qb[2]] + (+qb[3])) * 12) / 12, lim = qb[2] === 'w' ? [1.5, bw] : qb[2] === 'h' ? [1, Math.min(6, Hb - 0.5 - xb.s)] : [0.5, Hb - 0.5 - xb.h]; xb[qb[2]] = Math.max(lim[0], Math.min(lim[1], v)); } wzBuild(c, lay, w); return true; }
    if ((k = t.getAttribute('data-wzdt')) != null) { var p7 = wzPs(c, lay, w); p7[k] = Object.assign({}, p7[k], { door: t.getAttribute('data-v') }); wzBuild(c, lay, w); return true; }
    if ((k = t.getAttribute('data-cbw')) != null) { cbShapeAct(c, lay, w, k); return true; }
    if ((k = t.getAttribute('data-wzsp')) != null) { var q9 = k.split(':'), p9 = wzPs(c, lay, w), R9 = WZ_SPAN[(p9[q9[0]] || {}).door]; if (R9) { var o9 = p9[q9[0]].span || R9[0]; p9[q9[0]] = Object.assign({}, p9[q9[0]], { span: Math.max(R9[0], Math.min(R9[1], o9 + (+q9[1]))) }); wzBuild(c, lay, w); } return true; }   /* 359 */
    if ((k = t.getAttribute('data-wzlv')) != null) { var qa = k.split(':'); lay.leaves = Object.assign({}, lay.leaves); lay.leaves[qa[0]] = +qa[1]; return true; }
    if ((k = t.getAttribute('data-wzfd')) != null) { var qb = k.split(':'); lay.fdir = Object.assign({}, lay.fdir); lay.fdir[qb[0]] = qb[1]; return true; }
    if ((k = t.getAttribute('data-wzpos')) != null) { var q8 = k.split(':'), p8 = wzPs(c, lay, w); p8[q8[0]] = Object.assign({}, p8[q8[0]], { pos: /^\d+$/.test(q8[1]) ? +q8[1] : q8[1] }); wzBuild(c, lay, w); return true; }
    if ((k = t.getAttribute('data-wzgs')) != null) { var g5 = Object.assign({}, w.gs || wzGlassWalls(w.glass)); g5[k] = !g5[k]; w.gs = g5; wzBuild(c, lay, w); return true; }   /* 353 */
    if ((k = t.getAttribute('data-wzent')) != null) { var e5 = [w.side].concat(arr(w.more).map(function (x) { return x.side; })), i5 = e5.indexOf(k); if (i5 >= 0) { if (e5.length > 1) e5.splice(i5, 1); } else e5.push(k); w.side = e5[0]; w.more = e5.slice(1).map(function (sd) { return { door: w.door, side: sd }; }); wzBuild(c, lay, w); return true; }
    if ((k = t.getAttribute('data-wzroof')) != null) { cbRoofSet(c, lay, k); return true; }
    if ((k = t.getAttribute('data-wzdoor')) != null) { w.door = k; w.more = arr(w.more).map(function (x) { return { door: k, side: x.side }; }); wzBuild(c, lay, w); if (/^slide/.test(k) && !lay.tracks && arr(c.tracks).length) lay.tracks = c.tracks[0].name; return true; }
    if ((k = t.getAttribute('data-wzdside')) != null) { w.side = k; wzBuild(c, lay, w); if (S.v3 && ['front', 'right', 'back', 'left'].indexOf(S.v3) >= 0) S.v3 = k; return true; }
    if ((k = t.getAttribute('data-cbin')) != null) { var q9 = k.split(':'); cbInsSet(c, lay, w, q9[0], q9[1]); try { cbSync(c, lay); } catch (e9) {} return true; }   /* 364 · 270: tiles / cabinets re-counted */
    if ((k = t.getAttribute('data-wzwin')) != null) { w.windows = Math.max(0, Math.min(12, w.windows + (+k))); wzBuild(c, lay, w); return true; }
    if ((k = t.getAttribute('data-cchk')) != null) { lay[k] = t.getAttribute('data-v'); if (k === 'floor') S.o._flU = true; return true; }
    return false;
  }
  // pointer drag: palette → wall / floor, move a placed piece, resize from the corner
  var DR = null;
  function cbFt(svg, cx, cy) { var a = svg.getAttribute('data-plan').split(',').map(Number), pt = svg.createSVGPoint(); pt.x = cx; pt.y = cy; var p = pt.matrixTransform(svg.getScreenCTM().inverse()); return { x: (p.x - a[0]) / a[2], y: (p.y - a[1]) / a[2], s: a[2] }; }
  function cbWallAt(c, lay, f) { var L = num(lay.L), W = num(lay.W), bay = num(c.bay) || 4, best = null, cand = [['front', Math.abs(f.y - W), f.x >= -1 && f.x <= L + 1], ['back', Math.abs(f.y), f.x >= -1 && f.x <= L + 1], ['right', Math.abs(f.x - L), f.y >= -1 && f.y <= W + 1], ['left', Math.abs(f.x), f.y >= -1 && f.y <= W + 1]];
    cand.forEach(function (z) { if (z[2] && z[1] < 2.2 && (!best || z[1] < best[1])) best = z; }); if (!best) return null;
    var along = best[0] === 'front' || best[0] === 'back' ? f.x : W - f.y, len = best[0] === 'front' || best[0] === 'back' ? L : W;
    return { side: best[0], i: Math.floor(Math.max(0, Math.min(along, len - 0.01)) / bay) }; }
  function cbDown(e) {
    if (!S || !PRODS[S.id] || !PRODS[S.id].cz || PRODS[S.id].cz.unit !== 'cabin') return;
    var t = e.target.closest && e.target.closest('[data-dragbay],[data-dragpl],[data-pl],[data-rz]'); if (!t || (e.button != null && e.button > 0)) return;
    if (e.pointerType === 'mouse') e.preventDefault();   // no native drag / text selection taking the pointer away (a tap still clicks)
    DR = { t: t, x0: e.clientX, y0: e.clientY, moved: false, ghost: null, id: e.pointerId };
  }
  function cbMove(e) {
    if (!DR || e.pointerId !== DR.id) return;
    var dx = e.clientX - DR.x0, dy = e.clientY - DR.y0; if (!DR.moved && Math.abs(dx) + Math.abs(dy) < 7) return;
    if (!DR.moved) { DR.moved = true; if (DR.t.hasAttribute('data-dragbay') || DR.t.hasAttribute('data-dragpl')) { var g = document.createElement('div'); g.textContent = DR.t.textContent.replace(/[+−].*$/, '').trim() || DR.t.textContent; g.style.cssText = 'position:fixed;z-index:10000;pointer-events:none;background:#2E2E2E;color:#fff;padding:6px 10px;border-radius:8px;font:600 13px Inter,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.25)'; document.body.appendChild(g); DR.ghost = g; } }
    e.preventDefault();
    if (DR.ghost) { DR.ghost.style.left = (e.clientX + 12) + 'px'; DR.ghost.style.top = (e.clientY + 12) + 'px'; return; }
    var svg = document.querySelector('#cbPlanBox svg'); if (!svg) return; var a = svg.getAttribute('data-plan').split(',').map(Number), f0 = cbFt(svg, DR.x0, DR.y0), f1 = cbFt(svg, e.clientX, e.clientY);
    if (DR.t.hasAttribute('data-pl')) DR.t.setAttribute('transform', 'translate(' + (f1.x - f0.x) * a[2] + ',' + (f1.y - f0.y) * a[2] + ')');
    if (DR.t.hasAttribute('data-rz')) { var c = PRODS[S.id].cz.cabin, lay = S.o.layout, L = Math.max(num(c.L && c.L.min) || 8, Math.min(num(c.L && c.L.max) || 40, Math.round(f1.x))), W = Math.max(num(c.W && c.W.min) || 8, Math.min(num(c.W && c.W.max) || 20, Math.round(f1.y)));
      var bx = svg.querySelector('[data-rzbox]'); bx.style.display = ''; bx.setAttribute('width', L * a[2]); bx.setAttribute('height', W * a[2]); DR.L = L; DR.W = W; }
  }
  function cbUp(e) {
    if (!DR || e.pointerId !== DR.id) return; var d = DR; DR = null; if (d.ghost) d.ghost.remove(); if (!d.moved) return;   // a tap: the click handler does it
    var c = PRODS[S.id].cz.cabin, lay = S.o.layout, svg = document.querySelector('#cbPlanBox svg'); d.t.setAttribute('data-dragged', '1');
    if (!svg) return; var f = cbFt(svg, e.clientX, e.clientY);
    if (d.t.hasAttribute('data-dragbay')) { var w = cbWallAt(c, lay, f); if (w && cbSet(c, lay, w.side, w.i, d.t.getAttribute('data-dragbay'))) { var ks = lay.walls[w.side]; S.sel = { side: w.side, i: cbHead(ks, Math.min(w.i, ks.length - 1)) }; } }
    else if (d.t.hasAttribute('data-dragpl')) { if (f.x > -0.5 && f.y > -0.5 && f.x < num(lay.L) + 0.5 && f.y < num(lay.W) + 0.5) S.psel = cbAdd(c, lay, d.t.getAttribute('data-dragpl'), f.x, f.y); }
    else if (d.t.hasAttribute('data-pl')) { var n = +d.t.getAttribute('data-pl'), f0 = cbFt(svg, d.x0, d.y0), pl = lay.places[n]; pl.x += f.x - f0.x; pl.y += f.y - f0.y; cbClamp(c, lay, pl); S.psel = n; }
    else if (d.t.hasAttribute('data-rz') && d.L) { lay.L = d.L; lay.W = d.W; cbResize(c, lay); arr(lay.places).forEach(function (p) { cbClamp(c, lay, p); }); cbSync(c, lay); S.sel = { side: S.sel.side, i: 0 }; }
    draw();
  }
  document.addEventListener('pointerdown', cbDown); document.addEventListener('pointermove', cbMove, { passive: false }); document.addEventListener('pointerup', cbUp); document.addEventListener('pointercancel', function () { if (DR && DR.ghost) DR.ghost.remove(); DR = null; });
  document.addEventListener('dragstart', function (e) { if (DR) e.preventDefault(); });

  // ------------------------------------------------------------ product page
  var S = null;   // {id, o, img}
  function daysTxt(d) { d = arr(d).map(num).filter(function (x) { return x != null; }); return d.length ? (d.length > 1 && d[0] !== d[1] ? d[0] + '–' + d[1] : d[d.length - 1]) + ' days' : ''; }
  function lastPin() { try { return (JSON.parse(localStorage.getItem('outrr_addr') || '{}').pincode) || ''; } catch (e) { return ''; } }

  window.mtoOpen = function (id) { if (window.openProduct) return window.openProduct(id); };   // 159: one product page for every product
  function mtoInit(id) {
    var x = PRODS[id]; if (!x || !x.cz) return;
    var m = x.cz;
    S = { id: id, img: 0, o: { n: m.unit === 'seat' ? seatLo(m) : '', l: '', w: '', h: arr(m.h && m.h.options)[0] || '', size: m.unit === 'fixed' && arr(m.sizes).length === 1 ? m.sizes[0].label : '', material: (arr(m.materials)[0] || {}).name || '', colour: (arr((arr(m.materials)[0] || {}).colours)[0] || {}).name || '',   // 175: one size / the photo's finish preselected
     
      addons: arr(m.addons).filter(function (a) { return a.on; }).map(function (a) { return a.name; }), install: !!(m.install && (m.install.required || (isPg(id) && m.install.offered))), pin: lastPin(),   // pergolas: our installer first, install-yourself on the proposal
     
      groups: arr(m.groups).reduce(function (g, x) { var f = arr(x.options).filter(function (y) { return String(y.name || '').trim(); })[0]; if (f) g[x.name] = f.name; return g; }, {}),
      drawing: m.drawing !== 'no', size_ok: false, note: '' } };
    S.o0 = JSON.parse(JSON.stringify(S.o)); czLoad();   // 246: the fresh choices kept for "+ New design" · 298: the customer's last choices for this design come back (a re-opened page / reload used to reset them)
    if (!window.__ad3d && /[?&]3d(=|&|$)/.test(location.search)) {   // ad links: /p/<design>/?3d opens the 3D designer / cabin studio straight away
      window.__ad3d = true; try { if (window.otrack) otrack('customise_start', { sku: id, ref: 'ad3d' }); } catch (e) {}
      if (m.unit === 'cabin') window.__cbsOpen = id; else if (/^MTO-PG-/.test(id)) window.__mtoPre = Object.assign({}, window.__mtoPre && window.__mtoPre.id === id ? window.__mtoPre : { id: id }, { open3d: true });
    }
    var pre = window.__mtoPre;   // home "Design it yourself": size / roof / finish picked there carry over (only valid choices)
    if (pre && pre.id !== id) window.__mtoPre = null;   // kept for this product (also after signing in to see the price)
    if (pre && pre.id === id) {
      if (pre.open3d) { pre.open3d = false; setTimeout(function () { try { window.pg3Open(true); } catch (e) {} }, 400); }
      var inR = function (v, k) { v = num(v); return v != null && v >= (num(m[k] && m[k].min) || 0) && (num(m[k] && m[k].max) == null || v <= num(m[k].max)); };
      if (inR(pre.l, 'l')) S.o.l = pre.l; if (inR(pre.w, 'w')) S.o.w = pre.w;
      var mt = arr(m.materials).filter(function (x) { return x.name === pre.material; })[0];
      if (mt) { S.o.material = mt.name; if (arr(mt.colours).some(function (c) { return c.name === pre.colour; })) S.o.colour = pre.colour; else S.o.colour = (arr(mt.colours)[0] || {}).name || ''; }
      Object.keys(pre.groups || {}).forEach(function (k) { if (arr(m.groups).some(function (g) { return g.name === k && arr(g.options).some(function (y) { return y.name === pre.groups[k]; }); })) S.o.groups[k] = pre.groups[k]; });
    }
    if (m.unit === 'cabin' && m.cabin && m.cabin.layout) { S.o.layout = cbClone(m.cabin.layout); cbDefaults(m.cabin, S.o.layout); S.o.material = ''; S.sel = { side: 'front', i: 0 }; S.psel = null; S.wz = wzRead(m.cabin, S.o.layout); S.wz.step = 0; S.wz.adv = false; }   // 156, 157, 158
    var ed = window.__mtoEdit;   // 190: "Edit design" from the cart — the saved choices come back; saving updates that cart line
    if (ed && ed.id === id) { window.__mtoEdit = null; Object.keys(ed.o || {}).forEach(function (k) { if (ed.o[k] !== undefined) S.o[k] = k === 'layout' ? cbClone(ed.o[k]) : k === 'addons' ? arr(ed.o[k]).slice() : k === 'groups' ? Object.assign({}, ed.o[k]) : ed.o[k]; });
      if (ed.pin) S.o.pin = ed.pin; S.editK = ed.k; if (S.o.layout && m.cabin) { cbDefaults(m.cabin, S.o.layout); S.wz = wzRead(m.cabin, S.o.layout); S.wz.step = 0; S.wz.adv = false; S.cbsInit = true; } }
    return S;
  }
  window.mtoOpenOverlay = function (id) {
    if (!mtoInit(id)) return; var x = PRODS[id];
    try { curPid = id; } catch (e) {}
    var ov = document.getElementById('mtoOv');
    if (!ov) { ov = document.createElement('div'); ov.id = 'mtoOv'; ov.className = 'mto-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); document.body.appendChild(ov);
      ov.addEventListener('input', onInput); ov.addEventListener('change', onChange); ov.addEventListener('click', onClick); }
    ov.setAttribute('aria-label', x.n);
    draw(); ov.classList.add('open'); ov.scrollTop = 0; document.body.classList.add('flt-open');
    try { history.pushState({ v: 'modal' }, '', location.pathname + location.search) } catch (e) {}   // back closes the builder
    try { if (window.otrack) otrack('view_item', { sku: id, value: x.p }); } catch (e) {}
  };
  window.mtoClose = function () { var ov = document.getElementById('mtoOv'); if (ov) ov.classList.remove('open'); document.body.classList.remove('flt-open'); };


  // ------------------------------------------------------------ 159: Made to Order on the regular product page (same layout as ready-to-ship)
  function pdpWire() {
    if (pdpWire.done) return; pdpWire.done = true;
    var inCfg = function (f) { return function (e) { if (S && S.pdp && e.target.closest && e.target.closest('#mtoCfg')) f(e); }; };
    document.addEventListener('input', inCfg(onInput)); document.addEventListener('change', inCfg(onChange)); document.addEventListener('click', inCfg(onClick));
    var _bn = window.buyNow, _ac = window.addCart;
    window.buyNow = function () { if (S && S.pdp && PRODS[S.id] && PRODS[S.id].cz) return pdpOrder(); return _bn.apply(this, arguments); };
    window.addCart = function (id) { if (S && S.pdp && (!id || id === S.id) && PRODS[S.id] && PRODS[S.id].cz) return pdpOrder(true); return _ac.apply(this, arguments); };   // 190: into the cart
  }
  function pdpOrder(add) { if (isPg(S.id) && !S.pgLegacy) return dsGate(function () { window.pg3Open(true); }); if (isProp(S.id) && PRODS[S.id].cz.unit !== 'cabin' && !S.pgLegacy) return dsGate(function () { window.cuOpen(true); }); if (!mtoOk() && PRODS[S.id].cz.unit !== 'cabin') return window.mtoUnlock(S.id); var c = document.getElementById('mtoCfg'), q = priceR(S.id, PRODS[S.id].cz, S.o, PCT); if (!q.ok || PRODS[S.id].oo === false) { if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); return toast(PRODS[S.id].oo === false ? 'Coming soon — orders open soon' : q.error); } if (add) return addM(false); order(); }
  // 160: the cabin builder on the product page — the 3D model takes the photo's place, a sticky bar carries the price and Next
  var CBV = [['3d', '3D'], ['cut', 'Roof off'], ['360', '360°'], ['inside', 'Inside'], ['top', 'Top'], ['plan', 'Plan'], ['front', 'Sides'], ['photos', 'Photos']];
  var FURN = [['lounge', 'Lounge'], ['office', 'Office'], ['cafe', 'Café'], ['stay', 'Stay'], ['none', 'No furniture']];
  function furnGuess(x) {   // 160: furniture to show, from the layout it started from
    var t = (arr(x.cz.cabin.templates).filter(function (z) { return z.code === S.tpl; })[0] || {}).name || x.n || '';
    return /caf|dining/i.test(t) ? 'cafe' : /quarter|cottage|farm|stay|cabana/i.test(t) ? 'stay' : /office|site|guard|kiosk|store|showroom|pod|porta|hybrid/i.test(t) ? 'office' : 'lounge';
  }
  function wzSyncRooms(c, lay) { var r = wzRead(c, lay); ['rooms', 'toilet', 'wc', 'pantry', 'exhaust', 'wash'].forEach(function (k) { S.wz[k] = r[k]; }); }
  function cbMvBar(c, lay, v) {   /* 363 (owner): like the planner — tap a thing inside, ✥ Move, then drag it; turning the view never moves it */
    if (DS_SOLO && S.studio) return '';   /* 394 (owner): moving is on the 2D layout only — the 3D just shows */
    var p = S.psel != null && v === 'cut' ? arr(lay.places)[S.psel] : null; if (!p) return '';
    var it = arr(c.items).filter(function (x) { return x && x.key === p.key; })[0], nm = String((it && it.name) || p.key).replace(/ — .*$/, '').replace(/ \(.*\)$/, '').replace(/ \d.*$/, '');
    return '<div class="cb-mv3"><b>' + esc(nm) + '</b>' + (S.mv3c ? '<span>Drag it to where it goes</span>' : '<button type="button" data-cbmv="on">✥ Move</button>') + '<button type="button" data-cbmv="done" class="ok">✓ Done</button></div>'; }
  function on3d(ev) {   // taps and drags in the 3D model
    if (!S || !S.wz) return; var c = PRODS[S.id].cz.cabin, lay = S.o.layout;
    if (DS_SOLO && S.studio && (ev.t === 'selbay' || ev.t === 'selpl' || ev.t === 'movepl')) return;   // 305: walls and doors change on the 2D layout   /* 394: rooms / partitions too */
    if (DS_SOLO && S.studio && ev.t === 'none' && S.mv3c) return;   /* 363: a tap on the floor while moving keeps the pick */
    if (ev.t === 'selpl' && ev.i !== S.psel) S.mv3c = false;
    if (ev.t === 'none') S.mv3c = false;
    if (ev.t === 'none') { if (!S.sel3 && S.psel == null) return; S.sel3 = null; S.psel = null; }
    else if (ev.t === 'selbay') { S.sel3 = { side: ev.side, i: cbHead(lay.walls[ev.side], ev.i) }; S.psel = null; }
    else if (ev.t === 'selpl') { S.psel = ev.i; S.sel3 = null; }
    else if (ev.t === 'movesite') tsDrop(ev);
    else if (ev.t === 'movecab') tsMoveTo(ev, S.o.layout);
    else if (ev.t === 'selitem' || ev.t === 'moveitem') return arEv(ev);
    else if (ev.t === 'movepl') { var p = arr(lay.places)[ev.i]; if (!p) return; p.x = ev.x; p.y = ev.y; cbClamp(c, lay, p); S.psel = ev.i; S.sel3 = null; }
    draw();
  }
  function tsMoveTo(ev, LAY) { if (!S.site) return; var k0 = [S.site.cx, S.site.cz]; S.site.cx = ev.cx; S.site.cz = ev.cz;   // 192: never over the parapet or on a block (cabin + pergola)
      if (tsClash(S.site, LAY)) { var bst = null; for (var r9 = 0.5; r9 <= 12 && !bst; r9 += 0.5) for (var a9 = 0; a9 < 16 && !bst; a9++) { var cx9 = Math.round((ev.cx + r9 * Math.cos(a9 * Math.PI / 8)) * 2) / 2, cz9 = Math.round((ev.cz + r9 * Math.sin(a9 * Math.PI / 8)) * 2) / 2; S.site.cx = cx9; S.site.cz = cz9; if (!tsClash(S.site, LAY)) bst = [cx9, cz9]; }
        if (bst) { S.site.cx = bst[0]; S.site.cz = bst[1]; } else { S.site.cx = k0[0]; S.site.cz = k0[1]; S.tsMsg = 'It doesn\'t fit there — try a clear spot'; } }
  }
  function cbEditBar(c, lay, v) {   // what you can do with what is selected in the 3D model
    var short = function (n) { return String(n || '').replace(/ — .*$/, '').replace(/ \(.*\)$/, ''); }, h = '';
    if (S.sel3 && lay.walls[S.sel3.side]) {
      var ks = lay.walls[S.sel3.side], hi = cbHead(ks, Math.min(S.sel3.i, ks.length - 1)), cur = ks[hi];
      h = '<span class="cb-et">' + esc(S.sel3.side.charAt(0).toUpperCase() + S.sel3.side.slice(1)) + ' wall · panel ' + (hi + 1) + '</span>' + WZ_PIECES.filter(function (x) { return cbBay(c, x[0]); }).map(function (x) { var b = cbBay(c, x[0]), ok = cbSet(c, cbClone(lay), S.sel3.side, hi, x[0]);
        return '<button type="button" data-e3k="' + esc(x[0]) + '" class="' + (x[0] === cur ? 'on' : '') + '"' + (ok ? '' : ' disabled') + '>' + esc(x[1]) + ' <small>' + rs(num(b.price) || 0) + '</small></button>'; }).join('') + '<button type="button" data-e3x="1" class="dn">Done</button>';
    } else if (S.psel != null && arr(lay.places)[S.psel]) {
      var pl = lay.places[S.psel], it = cbItem(c, pl.key) || {}, rft = it.unit === 'rft', rm = c.rooms && c.rooms[pl.key], dd = cbDims(c, Object.assign({}, pl, { rot: 0 }));
      h = '<span class="cb-et">' + esc(CB_SHORT[pl.key] || short(it.name || (CB_FOOT[pl.key] || [])[2])) + (rft ? ' · ' + fi(pl.len) : rm ? ' · ' + fi(dd[0]) + ' × ' + fi(dd[1]) : '') + '</span>' + (rft ? '<button type="button" data-e3p="less">− Shorter</button><button type="button" data-e3p="more">Longer +</button>' : '')
        + (rm ? '<button type="button" data-e3p="w-"' + (dd[0] <= num(rm.w) ? ' disabled' : '') + '>− Narrower</button><button type="button" data-e3p="w+">Wider +</button>' + (num(rm.rate_rft) ? '' : '<button type="button" data-e3p="d-"' + (dd[1] <= num(rm.d) ? ' disabled' : '') + '>− Shallower</button><button type="button" data-e3p="d+">Deeper +</button>') : '') + (pl.key === 'pdoor' || pl.key === 'gdoorp' ? '<button type="button" data-e3p="rot">⇄ Swing</button><button type="button" data-e3p="frost">Frosted ' + (cbFrost(pl) ? 'on' : 'off') + '</button>' : '<button type="button" data-e3p="rot">↻ Turn</button>') + '<button type="button" data-e3p="del">Remove</button><button type="button" data-e3x="1" class="dn">Done</button>';
    } else if (v === 'cut' || v === 'top') {
      h = '<span class="cb-et">Add inside</span>' + arr(c.items).filter(cbPlaceable).map(function (it) { return '<button type="button" data-e3add="' + esc(it.key) + '">+ ' + esc(CB_SHORT[it.key] || short(it.name)) + '</button>'; }).join('');
    }
    var hint = v === 'inside' ? 'Drag to look around · tap the floor to walk there' : v === 'cut' || v === 'top' ? 'Tap a wall panel or a room to change it · drag rooms and partitions to move them' : ['3d', 'front', 'right', 'back', 'left'].indexOf(v) >= 0 ? 'Tap any wall panel to change it — door, window, glass…' : '';
    return (hint && !S.sel3 && S.psel == null ? '<p class="cb-hint">' + hint + '</p>' : '') + (h ? '<div class="cb-ed">' + h + '</div>' : '');
  }
  // 192: undo / redo in the studio — every change to the layout or the terrace is a step (60 kept)
  function cbHist() {
    if (!S || !S.studio || !S.o || !S.o.layout) return;
    var k = JSON.stringify([S.o.layout, S.site || null]);
    if (S.histId !== S.id) { S.histId = S.id; S.hist = []; S.hi = -1; }
    if (S.hist[S.hi] === k) return;
    S.hist = S.hist.slice(0, S.hi + 1); S.hist.push(k); if (S.hist.length > 60) S.hist.shift(); S.hi = S.hist.length - 1;
  }
  function cbUndo(dir) {
    var j = S.hi + dir; if (!S.hist || j < 0 || j >= S.hist.length) return; S.hi = j;
    var v = JSON.parse(S.hist[j]), c = PRODS[S.id].cz.cabin; S.o.layout = v[0]; S.site = v[1]; S.psel = null; S.sel3 = null; S.tsMsg = '';
    S.wz = Object.assign({}, S.wz, wzRead(c, S.o.layout));
  }
  document.addEventListener('keydown', function (e) {
    if (!S || !S.studio || !(e.ctrlKey || e.metaKey) || /input|textarea|select/i.test((e.target && e.target.tagName) || '')) return;
    var k = String(e.key).toLowerCase(); if (k === 'z' || k === 'y') { e.preventDefault(); cbUndo(k === 'y' || e.shiftKey ? 1 : -1); draw(); }
  });
  function cbStage() {
    var col = document.querySelector('#pdp .pdp-grid > div:first-child'); if (!col) return;
    var st = document.getElementById('cbStage'); if (!st) { st = document.createElement('div'); st.id = 'cbStage'; st.className = 'cb-stage'; col.insertBefore(st, col.firstChild); st.addEventListener('click', stageClick); }
    if (S.studio) {
      var cS = PRODS[S.id].cz.cabin, vS = S.view3 === 'cut' ? 'cut' : '3d', flS = (FURN.filter(function (f) { return f[0] === (S.furn || 'none'); })[0] || FURN[4])[1], ok3 = C3.st !== -1;
      st.innerHTML = '<div class="cbs-v"><div class="wz-3dv" id="cb3d">' + (C3.st === 2 ? '' : wzIso(cS, S.o.layout)) + '</div>' +
        (C3.st === 2 ? '<div class="cb-ov"><button type="button" data-cbroof="1" aria-pressed="' + (vS === 'cut') + '">' + (vS === 'cut' ? '⌂ Roof on' : '⌂ Roof off') + '</button><button type="button" data-e3night="1" aria-pressed="' + !!S.night + '">' + todT(S.night) + '</button>' + (DS_SOLO ? '' : '<button type="button" data-cbsite="1" aria-pressed="' + !!S.siteEd + '">' + (S.site && S.site.kind === 'terrace' ? '🏙 Terrace' : '🌳 Lawn') + '</button>') + '</div>' +
          '<div class="cbs-z">' + (DS_SOLO ? '' : '<button type="button" data-cbz="undo" aria-label="Undo" title="Undo (Ctrl+Z)"' + (S.hi > 0 ? '' : ' disabled') + '>↶</button><button type="button" data-cbz="redo" aria-label="Redo" title="Redo (Ctrl+Y)"' + (S.hist && S.hi < S.hist.length - 1 ? '' : ' disabled') + '>↷</button>') +
          (S.site && S.site.kind === 'terrace' && !S.siteEd ? '<button type="button" data-cbz="whole" class="' + (S.whole ? 'on' : '') + '" aria-pressed="' + !!S.whole + '" aria-label="' + (S.whole ? 'Back to the cabin' : 'See the whole terrace') + '" title="' + (S.whole ? 'Back to the cabin' : 'Whole terrace') + '">' + (S.whole ? '◎' : '▦') + '</button>' : '') +
          '<button type="button" data-cbz="in" aria-label="Zoom in">+</button><button type="button" data-cbz="out" aria-label="Zoom out">−</button>' +
          '<button type="button" data-cbz="pan" class="' + (S.pan ? 'on' : '') + '" aria-pressed="' + !!S.pan + '" aria-label="Move mode: drag to move the model" title="Move: drag to slide the model">✋</button>' +
          '<button type="button" data-cbz="home" aria-label="Back to the start view" title="Centre the model">⌖</button>' +
          '<button type="button" data-cbz="big" aria-label="' + (S.big ? 'Smaller view' : 'Bigger view') + '">' + (S.big ? '⤡' : '⤢') + '</button></div>' : '') +
        (ok3 ? (function (eb) { eb = eb.replace(/<p class="cb-hint">[\s\S]*?<\/p>/, ''); if (DS_SOLO) return C3.st === 2 ? (cbMvBar(cS, S.o.layout, vS) || '<p class="cbs-hint">Drag to turn it 360° · pinch to zoom' + (vS === 'cut' ? ' · tap a room or partition to move it' : ' · Roof off to move rooms inside') + '</p>') : ''; return eb ? '<div class="cbs-ed">' + eb + '</div>' : (C3.st === 2 ? '<p class="cbs-hint">' + (S.pan ? '✋ Drag to move the model · tap ✋ again to turn it' : S.whole && !S.siteEd && S.site && S.site.kind === 'terrace' ? 'Drag the cabin to move it on your terrace · drag elsewhere to turn' : S.siteEd && S.site && S.site.kind === 'terrace' ? 'Drag the mumty, lift room, shafts or AC units to move them · drag elsewhere to turn — your cabin comes next' : 'Drag to turn it 360° · two fingers / right-drag to move · pinch to zoom') + '</p>' : ''); })(cbEditBar(cS, S.o.layout, vS === 'cut' ? 'cut' : '360')) : '') + '</div>';
      lk2Sync();   /* 305 */
      return;
    }
    cbTop(); if (!cbStage.on) { cbStage.on = true; window.addEventListener('scroll', cbTop, { passive: true }); window.addEventListener('resize', cbTop); }
    var c = PRODS[S.id].cz.cabin, v = S.view3, side = ['front', 'right', 'back', 'left'].indexOf(v) >= 0, imgs = gal(S.id), h = '';
    if (v === 'plan') h = '<div class="cb-pic"><div class="cb-plan">' + wzDims(c, S.o.layout) + '</div></div>';
    else if (v === 'photos') { var gi = Math.min(S.img || 0, imgs.length - 1); h = '<div class="cb-pic"><img src="' + esc(imgs[gi] || '') + '" alt="' + esc(PRODS[S.id].n) + '">' + (imgs.length > 1 ? '<button type="button" class="cb-nav" style="left:8px" data-gi="' + ((gi + imgs.length - 1) % imgs.length) + '" aria-label="Previous photo">‹</button><button type="button" class="cb-nav" style="right:8px" data-gi="' + ((gi + 1) % imgs.length) + '" aria-label="Next photo">›</button>' : '') + '</div>'; }
    else h = '<div class="wz-3dv" id="cb3d" style="position:relative">' + (C3.st === 2 ? '' : wzIso(c, S.o.layout)) + '</div>';
    if (side) h = h.replace('id="cb3d" style="position:relative">', 'id="cb3d" style="position:relative">');
    var sides = side ? '<div class="cb-sides">' + [['front', 'F'], ['right', 'R'], ['back', 'B'], ['left', 'L']].map(function (x) { return '<button type="button" data-wzv="' + x[0] + '" class="' + (x[0] === v ? 'on' : '') + '" aria-label="' + x[0] + ' side">' + x[1] + '</button>'; }).join('') + '</div>' : '';
    var persp = ['3d', 'cut', 'inside', '360'].indexOf(v) >= 0 && C3.st === 2, fl = (FURN.filter(function (f) { return f[0] === (S.furn || 'none'); })[0] || FURN[4])[1];
    var ov = persp ? '<div class="cb-ov"><button type="button" data-e3furn="1" aria-label="Furniture to show: ' + esc(fl) + '">🛋 ' + esc(fl) + '</button><button type="button" data-e3night="1" aria-pressed="' + !!S.night + '">' + todT(S.night) + '</button></div>' + (S.furn && S.furn !== 'none' ? '<span class="cb-fn">Furniture is shown for ideas — not included</span>' : '') : '';
    st.innerHTML = '<div style="position:relative">' + h + sides + ov + '</div><div class="cb-vw" role="tablist" aria-label="Views">' + CBV.filter(function (x) { return C3.st === 2 || ['plan', 'photos'].indexOf(x[0]) >= 0 || (C3.st !== -1 && x[0] !== 'cut'); }).map(function (x) { var on = x[0] === v || (x[0] === 'front' && side); return '<button type="button" role="tab" data-wzv="' + x[0] + '" class="' + (on ? 'on' : '') + '" aria-selected="' + on + '">' + x[1] + '</button>'; }).join('') + '</div>' + (C3.st === 2 ? cbEditBar(c, S.o.layout, v) : '');
    if (side) { var cv = st.querySelector('#cb3d'); if (cv) cv.parentNode.style.position = 'relative'; }
  }
  function cbTop() {   // the stage sticks right under whatever part of the store header is showing
    var hd = document.querySelector('.stickytop') || document.querySelector('header'), b = 0; if (hd) { var r = hd.getBoundingClientRect(); b = Math.max(0, Math.round(r.bottom)); }
    document.documentElement.style.setProperty('--cbtop', b + 'px');
  }
  function cbKAct(k) {   // the selected wall panel becomes k (door, window, glass…) — 3D edit bar / 2D layout
    var c = PRODS[S.id].cz.cabin, lay = S.o.layout; if (!S.sel3 || !lay.walls[S.sel3.side]) return false; var ks = lay.walls[S.sel3.side], hi = cbHead(ks, Math.min(S.sel3.i, ks.length - 1));
    var ok = cbSet(c, lay, S.sel3.side, hi, k); if (ok) S.sel3.i = Math.max(0, Math.min(hi, lay.walls[S.sel3.side].length - cbSpan(c, k))); S.wz.custom = true; return ok; }
  function cbPAct(k) {   // the selected room / partition / door inside: turn, size, remove
    var c = PRODS[S.id].cz.cabin, lay = S.o.layout, pl = arr(lay.places)[S.psel]; if (!pl) return;
    if (k === 'del') { var gone = /part$/.test(pl.key) ? pl.pid : null; lay.places = lay.places.filter(function (z, zi) { return zi !== S.psel && !(gone && cbIsPD(z) && z.hp === gone); }); S.psel = null;
      if (gone) { if (!lay.places.some(function (z) { return /part$/.test(z.key); })) lay.places = lay.places.filter(function (z) { return !cbIsPD(z); }); else lay.places.forEach(function (z) { if (cbIsPD(z)) cbDoorSnap(c, lay, z, true); }); } }   /* 380: a wall's doors go with it */
    else if (/^pk:/.test(k)) { var nk = k.slice(3); if (cbItem(c, nk) && /part$/.test(pl.key)) pl.key = nk; }   /* 380: PUF / glass / frosted */
    else if (k === 'door') { var dk = cbItem(c, 'pdoor') ? 'pdoor' : 'gdoorp'; if (!cbItem(c, dk) || !/part$/.test(pl.key)) return; var dd0 = cbDims(c, pl, lay), nd = { key: dk, x: pl.x + dd0[0] / 2 - 1.5, y: pl.y + dd0[1] / 2 - 1.5, rot: pl.rot, len: null, t: 'swing', hp: cbPid(pl) };
      lay.places.push(nd); cbDoorSnap(c, lay, nd, true); S.psel = lay.places.length - 1; if (typeof LK2 !== 'undefined') LK2.sel = 'P:' + S.psel; }
    else if (/^dt:/.test(k)) { var tt = k.slice(3); pl.t = tt; delete pl.flush; pl.key = /^g/.test(tt) && cbItem(c, 'gdoorp') ? 'gdoorp' : cbItem(c, 'pdoor') ? 'pdoor' : 'gdoorp'; cbDoorSnap(c, lay, pl, true); }
    else if (k === 'rot' && /part$/.test(pl.key)) { var d1 = cbDims(c, pl, lay), cx1 = pl.x + d1[0] / 2, cy1 = pl.y + d1[1] / 2; pl.rot = pl.rot === 90 ? 0 : 90; var d2 = cbDims(c, pl, lay); pl.x = cx1 - d2[0] / 2; pl.y = cy1 - d2[1] / 2; cbClamp(c, lay, pl); }   /* 380: a wall turns round its middle */
    else if (/^li:-?\d+$/.test(k)) { pl.len = Math.max(1, Math.round(((num(pl.len) || 1) + (+k.slice(3)) / 12) * 12) / 12); cbClamp(c, lay, pl, true); }   /* 412: − 7′ 11″ + */
    else if (/^li[+-]$/.test(k)) { pl.len = Math.max(1, Math.round(((num(pl.len) || 1) + (k.charAt(2) === '+' ? 1 : -1) / 12) * 12) / 12); cbClamp(c, lay, pl, true); }
    else if (/^(hg|op):[01]$/.test(k) && cbIsPD(pl)) { var sw0 = +pl.sw || 0, bit = k[0] === 'h' ? 1 : 2; pl.sw = +k.slice(3) ? sw0 | bit : sw0 & ~bit; }   /* 387 (owner): which side the door hinges / slides and which way it opens */
    else if (k === 'rot' && (pl.key === 'pdoor' || pl.key === 'gdoorp')) { pl.sw = ((+pl.sw || 0) + 1) % 4; }   /* 358: a partition door turns its swing: hinge side × which way it opens */
    else if (k === 'frost') { pl.frost = !cbFrost(pl); }
    else if (k === 'rot') { pl.rot = pl.rot === 90 ? 0 : 90; pl.fx = null; cbClamp(c, lay, pl); }
    else if (/^[wd]:-?\d+$/.test(k)) { var rm3 = (c.rooms || {})[pl.key]; if (rm3) { var f8 = CB_FOOT[pl.key], ax3 = k.charAt(0), cur8 = num(pl[ax3]) || (ax3 === 'w' ? f8[0] : f8[1]), mn3 = num(rm3[ax3]) || cur8; pl[ax3] = Math.max(mn3, Math.min(Math.max(num(lay.L), num(lay.W)), Math.round((cur8 + (+k.slice(2)) / 12) * 12) / 12)); cbClamp(c, lay, pl); } }   /* 412 */
    else if (/^[wd][+-]$/.test(k)) { var rm2 = (c.rooms || {})[pl.key]; if (rm2) { var f9 = CB_FOOT[pl.key], ax = k.charAt(0), cur9 = num(pl[ax]) || (ax === 'w' ? f9[0] : f9[1]), mn = num(rm2[ax]) || cur9, mx9 = Math.max(num(lay.L), num(lay.W));   // 188: never below standard
        pl[ax] = Math.max(mn, Math.min(mx9, cur9 + (k.charAt(1) === '+' ? 1 : -1))); cbClamp(c, lay, pl); } }
    else { var t12 = Math.round((num(pl.len) || 1) * 12); t12 = k === 'more' ? (Math.floor(t12 / 12) + 1) * 12 : (Math.ceil(t12 / 12) - 1) * 12; pl.len = Math.max(1, t12 / 12); cbClamp(c, lay, pl, true); }
    cbSync(c, lay); wzSyncRooms(c, lay);
  }
  function stageClick(e) {
    var t = e.target.closest('[data-wzv],[data-gi],[data-e3k],[data-e3x],[data-e3p],[data-e3add],[data-e3furn],[data-e3night],[data-cbz],[data-cbroof],[data-cbsite],[data-cbmv]'); if (!t || !S || t.disabled) return;
    if (t.hasAttribute('data-cbsite')) { S.siteEd = true; S.sel3 = null; S.psel = null; return draw(); }
    if (t.hasAttribute('data-cbz') && /^(undo|redo)$/.test(t.getAttribute('data-cbz'))) { cbUndo(t.getAttribute('data-cbz') === 'undo' ? -1 : 1); return draw(); }   // 192
    if (t.getAttribute('data-cbz') === 'whole') { S.whole = !S.whole; return draw(); }   // 193f: the panel shows where the cabin stands
    if (t.hasAttribute('data-cbz')) { var zk = t.getAttribute('data-cbz'); if (zk === 'pan') { S.pan = !S.pan; try { window.Cabin3D.panMode(S.pan); } catch (er) {} cbStage(); return mount3d(); } if (zk === 'home') { try { window.Cabin3D.home(); } catch (er) {} return; } if (zk === 'big') { S.big = !S.big; document.body.classList.toggle('cbs-big', S.big); cbStage(); mount3d(); setTimeout(function () { try { window.Cabin3D.resize(); } catch (er) {} }, 60); } else try { window.Cabin3D.zoom(zk === 'in' ? 0.8 : 1.25); } catch (er) {} return; }
    if (t.hasAttribute('data-cbmv')) { if (t.getAttribute('data-cbmv') === 'on') S.mv3c = true; else { S.mv3c = false; S.psel = null; } return draw(); }   /* 363 */
    if (t.hasAttribute('data-cbroof')) { S.v3 = S.view3 = S.view3 === 'cut' ? '3d' : 'cut'; if (S.view3 !== 'cut') { S.psel = null; S.mv3c = false; } cbStage(); return mount3d(); }
    var c = PRODS[S.id].cz.cabin, lay = S.o.layout, k;
    if ((k = t.getAttribute('data-e3k')) != null && S.sel3) { cbKAct(k); return draw(); }
    if (t.hasAttribute('data-e3x')) { S.sel3 = null; S.psel = null; return draw(); }
    if ((k = t.getAttribute('data-e3p')) != null) { if (!arr(lay.places)[S.psel]) return; cbPAct(k); return draw(); }
    if ((k = t.getAttribute('data-e3add')) != null) { S.psel = cbAdd(c, lay, k); S.sel3 = null; wzSyncRooms(c, lay); if (['cut', 'top'].indexOf(S.view3) < 0) S.v3 = S.view3 = 'cut'; return draw(); }
    if (t.hasAttribute('data-e3furn')) { var fi0 = FURN.map(function (f) { return f[0]; }).indexOf(S.furn || 'none'); S.furn = FURN[(fi0 + 1) % FURN.length][0]; cbStage(); return mount3d(); }
    if (t.hasAttribute('data-e3night')) { S.night = todN(S.night); cbStage(); return mount3d(); }
    if (t.hasAttribute('data-gi')) S.img = +t.getAttribute('data-gi'); else { S.v3 = S.view3 = t.getAttribute('data-wzv'); if (['cut', 'top'].indexOf(S.v3) < 0) S.psel = null; }
    cbStage(); mount3d();
  }
  function cbSheet() {
    var sh = document.getElementById('cbSheet'); if (sh) return;
    sh = document.createElement('div'); sh.id = 'cbSheet'; sh.className = 'cb-sheet'; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-label', 'Price details');
    sh.innerHTML = '<div><h4>Price details <button type="button" aria-label="Close" data-x="1">✕</button></h4><div class="mto-sum lt" id="mtoSum" style="margin-top:0"></div></div>';
    sh.addEventListener('click', function (e) { if (e.target === sh || e.target.closest('[data-x]')) sh.classList.remove('open'); });
    document.body.appendChild(sh);
  }
  window.mtoState = function () { return S; };   // for tests
  window.mtoLookNow = function () { return lookNow(); };   // for tests
  window.cbOpenSheet = function () { var sh = document.getElementById('cbSheet'); if (sh) sh.classList.add('open'); };
  window.cbNext = function () {
    if (!S || !S.wz) return; var w = S.wz; if (cbParkStop()) return;
    if (cqMore()) { S.cq++; if (cbSc(w.step) === 1) S.v3 = null; draw(); var cq0 = document.getElementById('mtoCfg'); if (cq0) cq0.scrollTop = 0; return; }   // 202: next choice inside the step
    if (S.studio && S.siteEd && !tsLast()) { S.tsq = (S.tsq || 0) + 1; draw(); var cq = document.getElementById('mtoCfg'); if (cq) cq.scrollTop = 0; return; }   // 202: the terrace one question at a time
    if (S.studio && S.siteEd) { S.siteEd = false; S.siteDone = true; S.v3 = null; if (S.site && S.site.kind === 'terrace' && tsClash(S.site, S.o.layout)) tsCentre(S.site, S.o.layout); }   /* 193e: the cabin appears now, on a free spot */ else if (w.adv) { w.adv = false; } else if (w.step < 6) { w.step++; w.max = Math.max(w.max || 0, w.step); S.v3 = null; S.psel = null; } else return pdpOrder();
    draw(); if (S.studio) { var cf0 = document.getElementById('mtoCfg'); if (cf0) cf0.scrollTop = 0; var sc0 = cf0 && cf0.querySelector('.wz-stc .on'); if (sc0 && sc0.scrollIntoView) sc0.scrollIntoView({ block: 'nearest', inline: 'center' }); return; } var cfg = document.getElementById('mtoCfg'), stg = document.getElementById('cbStage'), hd = document.querySelector('.stickytop') || document.querySelector('header');
    if (cfg) { var off = (window.innerWidth < 900 && stg ? stg.offsetHeight : 0) + (hd ? Math.max(0, hd.getBoundingClientRect().bottom) : 0) + 8; window.scrollTo({ top: cfg.getBoundingClientRect().top + window.scrollY - off, behavior: 'smooth' }); }
  };
  function cbBar(q) {
    var ct = document.querySelector('.ctas'); if (!ct) return; var b = ct.querySelector('.cbbar'); if (!b) { b = document.createElement('div'); b.className = 'cbbar'; ct.appendChild(b); }
    var x = PRODS[S.id], last = S.wz.step >= 6 && !S.wz.adv, closed = x.oo === false, o = S.o, needPin = !(q.ok && q.install && q.install.available);
    var NX = ['Size & shape', 'Rooms', 'Walls & doors', 'Roof & outside', 'Finish', 'Review'], hs = document.getElementById('cbsStep'), sE = S.studio && S.siteEd; if (hs) hs.textContent = S.wz.adv ? 'Edit each wall' : S.studio ? (DS_SOLO ? 'Step ' + (S.wz.step + 1) + ' of 7' : 'Step ' + (sE ? 1 : S.wz.step + 2) + ' of 8') : 'Step ' + (S.wz.step + 1) + ' of 7';
    if (sE) last = false; if (hs && DS_SOLO && S.studio && !S.wz.adv && !sE && DS_HS.indexOf('Step ' + (S.wz.step + 1) + ' of ') === 0) hs.textContent = DS_HS;   // 390: + the stage's name, like the other designers
    b.innerHTML = (S.studio && !sE ? '<button type="button" class="cbb cb-bk" onclick="cbPrev()">Back</button>' : '') + 
      (last && S.fromPlan == null && !closed && !needPin && q.ok && !isProp(S.id) ? '<button type="button" class="cbb" style="width:auto;padding:0 12px;font-size:13px;font-weight:600" onclick="mtoAddCart()">' + (S.editK ? 'Update cart' : '+ Cart') + '</button>' : '') + '<button type="button" class="cbp" onclick="cbOpenSheet()">' + (q.ok ? (function (lt) { return '<b>' + rs(q.total + lt) + '</b><small>' + (lt ? 'cabin ' + rs(q.total) + ' + look ' + rs(lt) + ' ▴' : 'Price details ▴') + '</small>'; })(S.studio && DS_SOLO && !S.lkChild ? lookTot() : 0) : '<small>' + esc(q.error) + '</small>') + '</button>' +
      '<button type="button" class="cbn" onclick="' + (last && S.fromPlan != null ? 'mtoBackToPlan()' : last && isProp(S.id) ? 'mtoProposal(true)' : 'cbNext()') + '"' + (last && S.fromPlan == null && (isProp(S.id) ? !q.ok : (closed || needPin || !q.ok)) ? ' disabled' : '') + '>' + (!last ? (sE ? (tsLast() ? 'Next: Size →' : 'Next →') : cqMore() ? (cbSc(S.wz.step) === 1 && wzOrd(S.o.layout)[S.cq || 0] ? 'Next: ' + wzSN(wzOrd(S.o.layout)[S.cq || 0]) + ' →' : 'Next →') : S.studio && !S.wz.adv ? 'Next: ' + NX[S.wz.step] + ' →' : 'Next →') : S.fromPlan != null ? '✓ Done — back to my plan' : isProp(S.id) ? 'See my proposal →' : closed ? 'Coming soon' : needPin ? 'Enter your pincode' : 'Order · pay ' + rs(q.pay_now)) + '</button>';
    if (DS_SOLO && S.studio && isProp(S.id) && S.fromPlan == null) { var nb7 = b.querySelector('.cbn'); if (nb7 && !nb7.disabled) { if (last) nb7.textContent = lookArr().length || S.o.layout.use ? 'See my proposal →' : 'Skip & see my proposal →'; else if (S.wz.step === 5 && !cqMore() && !S.wz.adv) nb7.textContent = S.o.layout.use ? 'Next: Review →' : 'Next: Complete the look →'; } }   /* 307 */
    if (S.studio && DS_SOLO) { b.classList.add('dsf'); var pb = b.querySelector('.cbp'), nb = b.querySelector('.cbn'), ft = document.createElement('div'); ft.className = 'ds-ft';   // 305: price line + Back | Next, like the pergola / customisers
      b.querySelectorAll('.cbb').forEach(function (z) { if (z.getAttribute('aria-label') === 'Back' || z.classList.contains('cb-bk')) { if ((!S.wz.step || (S.planLock && S.fromPlan != null && S.wz.step === 1)) && !S.wz.adv && !(S.cq > 0 && S.cqSt === S.wz.step)) return z.remove(); z.textContent = 'Back'; z.classList.add('ds-bk'); } ft.appendChild(z); });   /* no Back on the first question (it opened the old terrace step) */ if (nb) ft.appendChild(nb); b.appendChild(ft);
      if (pb && q.ok) pb.insertAdjacentHTML('afterbegin', '<span>' + (lookTot() && !S.lkChild ? 'Cabin + look' : 'Your price so far') + '</span>'); }
    else b.classList.remove('dsf');
    var pr = document.getElementById('pdPrice'); if (pr && q.ok && x.oo !== false && S.studio) pr.innerHTML = rs(q.total) + '<span class="mrplab">your design, incl. GST</span>';
  }
  // 175: cabins — the product page shows photos, a highlighted Customise button and Check price (average cost of the three types);
  // the builder opens full screen: big 360 model in the middle, the steps one after another underneath
  function cbAvg(id) {   // average / range of a cabin type over its ready layouts
    var x = PRODS[id], c = x && x.cz && x.cz.cabin; if (!c) return null;
    var t = arr(c.templates).map(function (tp) { var l2 = cbClone(tp.layout); cbDefaults(c, l2); var q = cabin(c, l2); return q.ok ? { v: q.total, a: num(l2.L) * num(l2.W) } : null; }).filter(Boolean);
    if (!t.length) { var l0 = cbClone(c.layout); cbDefaults(c, l0); var q0 = cabin(c, l0); if (!q0.ok) return null; t = [{ v: q0.total, a: num(l0.L) * num(l0.W) }]; }
    var vs = t.map(function (z) { return z.v; }), sum = vs.reduce(function (a, b) { return a + b; }, 0), as = t.map(function (z) { return z.a; });
    return { avg: Math.round(sum / vs.length / 1000) * 1000, lo: Math.min.apply(null, vs), hi: Math.max.apply(null, vs), sqft: Math.round(sum / as.reduce(function (a, b) { return a + b; }, 0) / 50) * 50, amin: Math.min.apply(null, as), amax: Math.max.apply(null, as) };
  }
  function lakh(v) { return v >= 100000 ? '₹' + (v / 100000).toFixed(v >= 1000000 ? 1 : 2).replace(/\.?0+$/, '') + ' L' : rs(v); }
  function cbCtas() {
    var ct = document.querySelector('.ctas'); if (!ct) return; var b = ct.querySelector('.cbcta'); if (!b) { b = document.createElement('div'); b.className = 'cbcta'; ct.insertBefore(b, ct.firstChild); }
    b.innerHTML = '<button type="button" class="cbc-main" onclick="mtoCustomise()">✦ Customise your cabin</button><button type="button" class="cbc-sec" onclick="cbPrices()">Check price</button>';
  }
  window.cbPrices = function () {
    var ids = Object.keys(PRODS).filter(function (i) { var z = PRODS[i]; return z.cz && z.cz.unit === 'cabin' && z.cz.cabin; });
    var ord = function (i) { var n = (PRODS[i].n || '').toLowerCase(); return /glass/.test(n) ? 0 : /hybrid/.test(n) ? 1 : 2; }; ids.sort(function (a, b) { return ord(a) - ord(b); });
    var el = document.getElementById('cbAvg'); if (!el) { el = document.createElement('div'); el.id = 'cbAvg'; el.className = 'cb-avg'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Cabin prices'); document.body.appendChild(el);
      el.addEventListener('click', function (e) { if (e.target === el || e.target.closest('[data-x]')) return window.cbPricesClose(); var g = e.target.closest('[data-cbgo]'); if (g) { var gid = g.getAttribute('data-cbgo'); el.classList.remove('open'); document.body.classList.remove('flt-open'); if (S && S.id === gid) return window.cbStudio(true, true); window.__cbsOpen = gid; if (window.openProduct) window.openProduct(gid); } }); }
    el.innerHTML = '<div class="cb-avgb"><h4>What a cabin costs <button type="button" data-x="1" aria-label="Close">✕</button></h4><p class="cb-avgs">Average prices of our ready layouts, incl. GST. Your exact cost depends on the size, glass, doors and rooms you choose.</p><div class="cb-avgg">' +
      ids.map(function (i) { var a = cbAvg(i), z = PRODS[i], im = gal(i)[0]; if (!a) return '';
        return '<div class="cb-avgc' + (S && S.id === i ? ' on' : '') + '">' + (im ? '<img src="' + esc(im) + '" alt="" loading="lazy">' : '') + '<b>' + esc(String(z.n).replace(/ — .*$/, '')) + '</b><small>' + esc(z.mat || '') + '</small>' +
          '<div class="cb-avgp"><span>Average</span><b>' + lakh(a.avg) + '</b></div><div class="cb-avgr">' + lakh(a.lo) + ' – ' + lakh(a.hi) + ' · ' + a.amin + '–' + a.amax + ' sq ft · about ' + rs(a.sqft) + ' / sq ft</div>' +
          '<button type="button" data-cbgo="' + esc(i) + '">Customise &amp; know the exact cost →</button></div>'; }).join('') + '</div></div>';
    el.classList.add('open'); document.body.classList.add('flt-open');
    try { history.pushState({ v: 'modal' }, '', location.pathname + location.search); } catch (e) {}
  };
  window.cbPricesClose = function (fromPop) { var el = document.getElementById('cbAvg'); if (!el || !el.classList.contains('open')) return; if (!fromPop && history.state && history.state.v === 'modal') return history.back(); el.classList.remove('open'); document.body.classList.remove('flt-open'); };
  function cbCheap() {   // the studio starts from the lowest price: smallest size, one door, no rooms, no extras — every choice after only adds
    var c = PRODS[S.id].cz.cabin, lay = S.o.layout, w = S.wz, lo = function (list, key) { list = arr(list); if (!list.length) return; var best = null; list.forEach(function (x) { var t = wzTry(c, lay, function (l2) { l2[key] = x.name; }); if (t != null && (!best || t < best[0])) best = [t, x.name]; }); if (best) lay[key] = best[1]; };
    var Lmin = num(c.L && c.L.min) || 8, Wmin = num(c.W && c.W.min) || 8, Lmax = num(c.L && c.L.max) || 40, Wmax = num(c.W && c.W.max) || 20;
    var z = WZ_SIZES.filter(function (y) { return y[1] >= Lmin && y[2] >= Wmin && y[1] <= Lmax && y[2] <= Wmax; })[0]; lay.L = z ? z[1] : Lmin; lay.W = z ? z[2] : Wmin;
    lay.items = {}; lay.places = []; lay.full_doors = false; lay.gutter = null;
    if (c.proj) { var P = c.proj, f0 = function (l) { return (arr(l)[0] || {}).name; }; lay.proj = { sides: P.required ? ['front'] : [], design: f0(P.designs), top: f0(P.tops), under: f0(P.unders) }; }
    ['rooms', 'toilet', 'wc', 'pantry', 'exhaust', 'wash'].forEach(function (k) { w[k] = false; }); delete lay.inside; w.more = []; w.door = 'single'; w.side = 'front'; w.ps = null; w.windows = Math.min(w.windows || 0, 2);
    ['height', 'panel', 'glass'].forEach(function (k) { var l = arr(c[k === 'height' ? 'heights' : k === 'panel' ? 'panels' : 'glasses']); if (l.length) lay[k] = l[0].name; });
    if (arr(c.tracks).length) lay.tracks = c.tracks[0].name;
    wzBuild(c, lay, w); lo(c.roofs, 'roof'); lo(c.frames, 'frame'); if (w.glass === 'all') { var gr = arr(c.roofs).filter(function (r) { return /glass/i.test(r.name); })[0]; if (gr) lay.roof = gr.name; }
    w.step = 0; w.max = 0; w.adv = false; S.tpl = null; S.v3 = null; S.sel3 = null; S.psel = null; S.furn = furnGuess(PRODS[S.id]);
  }
  window.cbStudio = function (on, fresh) {
    if (!S || !S.pdp || !S.wz) return;
    if (on && DS_SOLO && S.fromPlan == null) { S.site = null; S.siteDone = true; S.siteEd = false; S.spaceDone = true; }   // 283: straight onto the studio floor (a terrace corner)
    if (on && S.fromPlan == null && !S.spaceDone && !S.siteDone) return window.mtoSpaceAsk('cabin', function (r) { spaceApply(r, S.o.layout).then(function () { if (S.site && (S.site.kind === 'ground' || r.site)) { S.siteDone = true; S.siteEd = false; } window.cbStudio(true, fresh); }); });   // 199
    var el = document.getElementById('cbStudio');
    if (on) {
      if (!el) { el = document.createElement('div'); el.id = 'cbStudio'; el.className = 'cbs-ov'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); document.body.appendChild(el); }
      el.innerHTML = '<div class="cbs-hd"><button type="button" class="cbs-x" onclick="cbStudioX()" aria-label="Back to the product">←</button><div class="cbs-tt"><b>' + esc(String(PRODS[S.id].n).replace(/ — .*$/, '')) + '</b><small id="cbsStep">Step 1 of 7</small></div><div class="cbs-st" id="cbsSteps"></div>' + (S.lkChild ? '' : uBtnHtml()) + (S.lkChild ? '' : '<button type="button" class="ds-hsv" data-dsmy="1" aria-label="Save this design"><svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 3h12v18l-6-4-6 4z"/></svg><span>Save</span></button>') + (S.fromPlan != null ? '' : '<button type="button" class="cbs-sp" onclick="cbSpace()">📍 <span>See it in my space</span><span class="ds-hsm">My space</span></button>') + '<button type="button" class="cbs-x" onclick="cbStudioX()" aria-label="Close">✕</button></div>';
      if (!el.dataset.w) { el.dataset.w = 1; el.addEventListener('click', function (e) { var t = e.target.closest('[data-wzgo],[data-ts],[data-cq]'); if (!t || t.disabled || !S || !S.studio) return; if (t.hasAttribute('data-cq')) { S.cq = Math.max(0, (S.cq || 0) + (+t.getAttribute('data-cq') || 0)); draw(); return; } if (t.hasAttribute('data-ts')) { tsClick(t); draw(); return; } if (wzClick(t)) { draw(); var cf = document.getElementById('mtoCfg'); if (cf) cf.scrollTop = 0; } }); }
      if (!S.cbsInit || fresh) { cbCheap(); S.cbsInit = true; }
      var pz = window.__cbsSize; if (pz) { window.__cbsSize = null; var c0 = PRODS[S.id].cz.cabin;   // home "Design it yourself": the size picked there
        if (pz[0] >= (num(c0.L && c0.L.min) || 8) && pz[0] <= (num(c0.L && c0.L.max) || 40) && pz[1] >= (num(c0.W && c0.W.min) || 8) && pz[1] <= (num(c0.W && c0.W.max) || 20)) { S.o.layout.L = pz[0]; S.o.layout.W = pz[1]; wzBuild(c0, S.o.layout, S.wz); } }
      S.studio = true; if (!S.siteDone) { S.siteEd = true; S.sel3 = null; S.psel = null; } el.classList.add('open'); document.body.classList.add('cb-studio');
      try { history.pushState({ v: 'modal' }, '', location.pathname + location.search); } catch (e) {}
      draw(); var cf = document.getElementById('mtoCfg'); if (cf) cf.scrollTop = 0; cbsWrap(true);
      setTimeout(function () { try { window.Cabin3D && window.Cabin3D.resize(); } catch (er) {} }, 80);
      try { if (window.otrack) otrack('customise_start', { sku: S.id }); } catch (e) {}
    } else {
      if (!el || !el.classList.contains('open')) return;
      if (on !== null && history.state && history.state.v === 'modal') return history.back();   // back closes it (popstate → closeModals)
      if (S.fromPlan != null) { S.fromPlan = null; S.planLock = false; setTimeout(function () { if (window.outrrPlan) window.outrrPlan({ reload: true }); }, 150); }   // 193g: closed without saving — back to the plan as it was
      cbsWrap(false); el.classList.remove('open'); document.body.classList.remove('cb-studio', 'cbs-big'); S.studio = false; S.big = false; if (S.pan) { S.pan = false; try { window.Cabin3D.panMode(false); } catch (er) {} } S.v3 = null; draw(); window.scrollTo(0, 0);
    }
  };
  function cbsGroup(el) {   // studio panel: a label and what it labels stay together in one column
    var o = el.querySelector('.cbs-o'); if (!o) return;
    [].slice.call(o.querySelectorAll(':scope > .wz-lbl')).forEach(function (l) { var n = l.nextElementSibling, g = document.createElement('div'); g.className = 'cbs-g'; o.insertBefore(g, l); g.appendChild(l); if (n && !n.classList.contains('wz-lbl')) g.appendChild(n); });
  }
  window.cbStudioClose = function () { window.cbStudio(null); };
  window.cbStudioX = function () { if (S && S.fromPlan == null) { S.spaceDone = false; S.siteDone = false; } window.cbStudio(false); };   // closed by the customer: opened again → which space? asked again   // from the store's back-button handler
  window.cbPrev = function () { if (!S || !S.wz) return; if (cbParkStop()) return; var w = S.wz; if (S.studio && S.siteEd && (S.tsq || 0) > 0) { S.tsq--; return draw(); } if (S.studio && !S.siteEd && !w.adv && (S.cq || 0) > 0 && S.cqSt === w.step) { S.cq--; if (cbSc(w.step) === 1) S.v3 = null; return draw(); } if (w.adv) w.adv = false; else if (S.studio && w.step === 0) { S.siteEd = true; S.sel3 = null; S.psel = null; } else if (S.planLock && S.fromPlan != null && w.step <= 1) { } else if (w.step > 0) { w.step--; S.v3 = null; S.psel = null; } draw(); var cf = document.getElementById('mtoCfg'); if (cf) cf.scrollTop = 0; };
  // 176: Made to Order — full-width sections under the product: what goes into it (parts with photos), specs, how it's made, reviews, questions
  var PART_IMG = window.OUTRR_PART_IMG || {"frame-ms":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-1/MTO-PL-1_01_hero_v1.jpg?width=500&resize=contain&quality=75","frame-alu":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-1/MTO-PL-1_02_side_v1.jpg?width=500&resize=contain&quality=75","base-gi":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-1/MTO-PL-1_03_front_v1.jpg?width=500&resize=contain&quality=75","puf":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-1/MTO-PL-1_04_closeup_v1.jpg?width=500&resize=contain&quality=75","glass":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-1/MTO-PL-1_06_scene2_v1.jpg?width=500&resize=contain&quality=75","dgu":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-2/MTO-PL-2_01_hero_v1.jpg?width=500&resize=contain&quality=75","glassroof":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-2/MTO-PL-2_02_side_v1.jpg?width=500&resize=contain&quality=75","frosted":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-2/MTO-PL-2_03_front_v1.jpg?width=500&resize=contain&quality=75","slidedoor":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-2/MTO-PL-2_04_closeup_v1.jpg?width=500&resize=contain&quality=75","door":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-2/MTO-PL-2_06_scene2_v1.jpg?width=500&resize=contain&quality=75","window":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-3/MTO-PL-3_01_hero_v1.jpg?width=500&resize=contain&quality=75","ledpanel":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-3/MTO-PL-3_02_side_v1.jpg?width=500&resize=contain&quality=75","ledstrip":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-3/MTO-PL-3_03_front_v1.jpg?width=500&resize=contain&quality=75","switch":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-3/MTO-PL-3_04_closeup_v1.jpg?width=500&resize=contain&quality=75","metalroof":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-3/MTO-PL-3_06_scene2_v1.jpg?width=500&resize=contain&quality=75","gutter":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-4/MTO-PL-4_01_hero_v1.jpg?width=500&resize=contain&quality=75","louver":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-4/MTO-PL-4_02_side_v1.jpg?width=500&resize=contain&quality=75","wpcdeck":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-4/MTO-PL-4_03_front_v1.jpg?width=500&resize=contain&quality=75","wpcslat":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-4/MTO-PL-4_04_closeup_v1.jpg?width=500&resize=contain&quality=75","hpl":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-4/MTO-PL-4_06_scene2_v1.jpg?width=500&resize=contain&quality=75","jali":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-5/MTO-PL-5_01_hero_v1.jpg?width=500&resize=contain&quality=75","powder":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-5/MTO-PL-5_02_side_v1.jpg?width=500&resize=contain&quality=75","teak":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-5/MTO-PL-5_03_front_v1.jpg?width=500&resize=contain&quality=75","acacia":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-5/MTO-PL-5_04_closeup_v1.jpg?width=500&resize=contain&quality=75","rattan":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-5/MTO-PL-5_06_scene2_v1.jpg?width=500&resize=contain&quality=75","fabric":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-6/MTO-PL-6_01_hero_v1.jpg?width=500&resize=contain&quality=75","ss":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-6/MTO-PL-6_02_side_v1.jpg?width=500&resize=contain&quality=75","anchor":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-6/MTO-PL-6_03_front_v1.jpg?width=500&resize=contain&quality=75","granite":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-6/MTO-PL-6_04_closeup_v1.jpg?width=500&resize=contain&quality=75","onyx":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-6/MTO-PL-6_06_scene2_v1.jpg?width=500&resize=contain&quality=75","pustone":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-7/MTO-PL-7_01_hero_v1.jpg?width=500&resize=contain&quality=75","mosaic":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-7/MTO-PL-7_02_side_v1.jpg?width=500&resize=contain&quality=75","hedge":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-7/MTO-PL-7_03_front_v1.jpg?width=500&resize=contain&quality=75","polycarb":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-7/MTO-PL-7_04_closeup_v1.jpg?width=500&resize=contain&quality=75","corten":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-7/MTO-PL-7_06_scene2_v1.jpg?width=500&resize=contain&quality=75","stone":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-8/MTO-PL-8_01_hero_v1.jpg?width=500&resize=contain&quality=75","frp":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-8/MTO-PL-8_02_side_v1.jpg?width=500&resize=contain&quality=75","pump":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-8/MTO-PL-8_03_front_v1.jpg?width=500&resize=contain&quality=75","rafter":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-8/MTO-PL-8_04_closeup_v1.jpg?width=500&resize=contain&quality=75","bamboo":"https://ewgpvclqbnaeucvjnuch.supabase.co/storage/v1/render/image/public/product-images/ai/MTO-PL-8/MTO-PL-8_06_scene2_v1.jpg?width=500&resize=contain&quality=75"};   // 176: the parts photo library (Runway, MTO-PL-1..8 in the admin — drafts, not for sale)
  window.OUTRR_PART_IMG = PART_IMG;   /* 411: the proposal's "What it is made of" photos */
  var PART_RE = [[/^(pergola|projection)/i, 'louver'], [/^floor/i, 'wpcdeck'], [/^doors?\b/i, 'door'], [/^windows?\b/i, 'window'], [/^(lighting|lights)\b/i, 'ledpanel'], [/^electrical/i, 'switch'], [/^base\b/i, 'base-gi'], [/^frame\b[\s\S]*alumin/i, 'frame-alu'], [/^frame\b/i, 'frame-ms'], [/^roof\b[\s\S]*glass/i, 'glassroof'], [/^walls?\b[\s\S]*puf/i, 'puf'], [/glass roof|laminated glass|purlin/i, 'glassroof'], [/dgu|double glass|double glaz/i, 'dgu'], [/flut.*glass|frost|reeded/i, 'frosted'], [/toughened|glass/i, 'glass'],
    [/puf|sandwich|insulated panel/i, 'puf'], [/alumin.*(louver|louvre)|louver|louvre/i, 'louver'], [/rafter/i, 'rafter'], [/alumin/i, 'frame-alu'], [/galvan|gi |base frame|levelling|adjustable feet|deck on/i, 'base-gi'],
    [/ms |mild steel|shs|rhs|steel tube|steel frame|ms\b/i, 'frame-ms'], [/sliding door|slide/i, 'slidedoor'], [/door/i, 'door'], [/window/i, 'window'], [/led strip|strip light/i, 'ledstrip'], [/led|light/i, 'ledpanel'],
    [/switch|socket|wiring|electrical/i, 'switch'], [/metal sheet|false ceiling/i, 'metalroof'], [/gutter|downpipe/i, 'gutter'], [/wpc.*(deck|floor)|decking/i, 'wpcdeck'], [/wpc|fluted panel/i, 'wpcslat'], [/hpl/i, 'hpl'],
    [/jali|jaali|laser/i, 'jali'], [/powder coat/i, 'powder'], [/teak/i, 'teak'], [/acacia|hardwood|wood/i, 'acacia'], [/rattan|wicker|weave/i, 'rattan'], [/cushion|fabric/i, 'fabric'], [/stainless|ss 304|ss304|bolt|screw/i, 'ss'],
    [/anchor|fastener/i, 'anchor'], [/granite|quartz/i, 'granite'], [/onyx/i, 'onyx'], [/pu stone|pu-stone/i, 'pustone'], [/mosaic|tile/i, 'mosaic'], [/hedge|artificial grass|green wall/i, 'hedge'], [/polycarbonate/i, 'polycarb'],
    [/corten|patina|rust/i, 'corten'], [/stone|cladding|marble/i, 'stone'], [/frp|fibreglass|fiberglass/i, 'frp'], [/pump|nozzle/i, 'pump'], [/bamboo/i, 'bamboo']];
  var NOT_PART = /open area|shown|^heights?$|^widths?$|^sizes?$|detail|options|weight|clear height/i;
  var PART_GROUPS = /^(construction|build|structure|finish|mounting|fittings|pots|design|materials?|frame|roof|walls?|doors?|what's included)$/i, PART_LABEL = /^(walls?|roof|floor|frame|lighting|lights|electrical|doors?|windows?|glass|pergola projection|posts|panels?|panel frame|top|body|cladding|hardware|base|deck|cushions?|fabric|materials?|structure)$/i;
  function isPart(sp) { return (PART_GROUPS.test(String(sp.group || '').trim()) || PART_LABEL.test(String(sp.label || '').trim())) && !NOT_PART.test(sp.label); }
  function partImg(t) { for (var i = 0; i < PART_RE.length; i++) if (PART_RE[i][0].test(t) && PART_IMG[PART_RE[i][1]]) return PART_IMG[PART_RE[i][1]]; return ''; }
  // 177: thin line icons for the order steps, picked from each step's title
  var SI = {
    pay: '<path d="M3 7h18v10H3z"/><path d="M3 10h18"/><path d="M7 14h3"/>',
    draw: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
    make: '<path d="M3 20h18"/><path d="M5 20V10l5 3V10l5 3V7l4 2v11"/>',
    ship: '<path d="M3 7h11v9H3z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.6"/><circle cx="17" cy="17.5" r="1.6"/>',
    fit: '<path d="M14 6a4 4 0 0 0-5 5l-6 6 3 3 6-6a4 4 0 0 0 5-5l-3 3-2-2z"/>',
    ok: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
    measure: '<path d="M3 15l12-12 6 6-12 12z"/><path d="M7 11l2 2M10 8l2 2M13 5l2 2"/>',
    home: '<path d="M4 11l8-6 8 6v9H4z"/><path d="M10 20v-5h4v5"/>'
  };
  function stepIcon(t) { t = String(t || '').toLowerCase();
    var k = /pay|order|advance|balance|book/.test(t) ? 'pay' : /draw|design|approve/.test(t) ? 'draw' : /measure|site|visit|survey/.test(t) ? 'measure' : /mak|build|craft|factory|product/.test(t) ? 'make'
      : /dispatch|deliver|ship|transit/.test(t) ? 'ship' : /install|fit|assembl/.test(t) ? 'fit' : /hand|done|complete|enjoy/.test(t) ? 'home' : 'ok';
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' + SI[k] + '</svg>'; }
  // 177: the parts list, for the customised cabin's last step (next to its price)
  // ------------------------------------------------------------ "Factory-made. Installed in 2 days." — what every pergola order gets (the same for every design)
  var TRUST_IMG = ['/img/trust/pg-weld.jpg', '/img/trust/pg-coat.jpg', '/img/trust/pg-pack.jpg', '/img/trust/pg-fit.jpg'];
  var TRUST_CB = ['/img/trust/cb-panel.jpg', '/img/trust/cb-glass.jpg', '/img/trust/cb-kit.jpg', '/img/trust/cb-fit.jpg'];
  function isCab(id) { return /^MTO-CB-(GLASS|HYBRID|PORTA)$/.test(String(id || '')); }
  function trustSec(m) {
    if (!S || !isProp(S.id)) return '';
    var cab = isCab(S.id);
    if (!document.getElementById('trustCss')) { var st = document.createElement('style'); st.id = 'trustCss';
      st.textContent = '.tr-cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-top:14px}.tr-c{background:#fff;border:1px solid var(--line,#e8e2d8);border-radius:14px;overflow:hidden;display:flex;flex-direction:column}' +
        '.tr-c img{width:100%;aspect-ratio:4/3;object-fit:cover;display:block;background:#efe9df}.tr-c div{padding:12px 13px 14px}.tr-c b{display:flex;align-items:center;gap:8px;font-size:14.5px;margin-bottom:4px}.tr-c b svg{flex:none;color:var(--terra,#BE5633)}.tr-c p{margin:0;font-size:12.5px;line-height:1.5;color:#5d574e}' +
        '.tr-line{display:flex;flex-wrap:wrap;gap:8px 18px;margin-top:14px;font-size:12.5px;color:#3c3a36}.tr-line span{display:inline-flex;align-items:center;gap:6px}.tr-line em{font-style:normal;width:20px;height:20px;border-radius:50%;background:var(--terra,#BE5633);color:#fff;font-size:11px;font-weight:700;display:inline-flex;align-items:center;justify-content:center}' +
        '@media(max-width:760px){.tr-cards{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.tr-c p{font-size:11.5px}}';
      document.head.appendChild(st); }
    if (!(isPg(S.id) || isCab(S.id))) return trustGen(m);
    var ic = function (d) { return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
    var C = cab ? [
      [ic('<path d="M3 21h18M5 21V9l7-5 7 5v12"/><path d="M9 21v-6h6v6"/>'), 'Made in the factory', 'Steel frame, Aerocon wall panels and glass units are made in the factory to your approved drawing.'],
      [ic('<path d="M4 4h16v16H4z"/><path d="M4 12h16M12 4v16"/>'), 'Factory finish', 'Powder-coated frame and ready-finished panels; doors, windows and glass come fitted in their frames.'],
      [ic('<path d="M3 7l9-4 9 4-9 4z"/><path d="M3 7v10l9 4 9-4V7"/>'), 'Delivered as a kit', 'Frame, panels, glass and doors are packed, numbered and delivered together on one truck.'],
      [ic('<path d="M14 7l3-3 3 3-3 3M17 4v7"/><path d="M4 20l8-8M9 13l2 2"/>'), 'Assembled in 2–5 days', 'Male–female panels lock into each other and are screwed tight to the frame. No welding, no civil work by us.']] : [
      [ic('<path d="M3 21h18M5 21V9l7-5 7 5v12"/><path d="M9 21v-6h6v6"/>'), 'Made in the factory', 'Cut, welded and drilled in the factory to your approved drawing, in frames sized to travel.'],
      [ic('<path d="M4 7h16v4H4zM6 11v9M18 11v9M9 15h6"/>'), 'Factory finish', 'Zinc primer and powder coat, baked in an oven: an even colour with no brush marks.'],
      [ic('<path d="M3 7l9-4 9 4-9 4z"/><path d="M3 7v10l9 4 9-4V7"/>'), 'Packed & numbered', 'Every part is pre-drilled, tagged and wrapped, packed with its bolts and base plates.'],
      [ic('<path d="M14 7l3-3 3 3-3 3M17 4v7"/><path d="M4 20l8-8M9 13l2 2"/>'), 'Installed in 2 days', 'The factory frames bolt together at your home, with small touch-up welds only. Up to 12 × 10 ft is installed in 2 days.']];
    var days = daysTxt(m.make_days) || (cab ? '20–30 days' : '15–25 days'), IMG = cab ? TRUST_CB : TRUST_IMG;
    return '<section class="mf" id="mfTrust"><h2>' + (cab ? 'Factory-made. Assembled in 2–5 days.' : 'Factory-made. Installed in 2 days.') + '</h2><p class="mf-sub">' + (cab ? 'Every cabin is made in the factory and put together at your site — built for Indian heat, monsoon rain and strong winds' : 'Every pergola is made in the factory and bolted together at your home') + '</p><div class="tr-cards">' +
      C.map(function (c, i) { return '<div class="tr-c"><img src="' + IMG[i] + '" alt="" loading="lazy" onerror="this.remove()"><div><b>' + c[0] + esc(c[1]) + '</b><p>' + esc(c[2]) + '</p></div></div>'; }).join('') + '</div>' +
      (cab ? '<div class="tr-line" style="font-weight:600"><span><em>✓</em>10-year warranty on all items</span><span><em>✓</em>Built for Indian weather — heat, monsoon, strong winds</span><span><em>✓</em>No civil work by us — sits on our steel deck</span><span><em>✓</em>Electrical + LED lights included</span><span><em>✓</em>Damage in delivery or assembly is ours to fix</span></div>' +
        '</section>'
      : '<div class="tr-line" style="font-weight:600"><span><em>✓</em>10-year warranty on the steel frame</span><span><em>✓</em>Built for Indian weather and Delhi wind loads</span><span><em>✓</em>Damage in delivery or fitting is ours to fix</span><span><em>✓</em>Fixed on steel base plates with chemical anchors</span></div>' +
        '</section>');   // 8: the steps are in "How your order is made" just below
  }
  function partsMini() { var ps = arr(mtoFull.parts); if (!ps.length) return '';
    return '<div class="wz-parts"><b>What goes into it</b><ul>' + ps.map(function (p) { return '<li><span>' + esc(p.name) + '</span><small>' + esc(p.spec) + '</small></li>'; }).join('') + '</ul></div>'; }
  function mtoFull(x, m, stp, faqs, own) {
    mtoFull.args = [x, m, stp, faqs, own];
    var pdp = document.getElementById('pdp'), cmp = document.getElementById('cmpSec'); if (!pdp || !cmp) return;
    var el = document.getElementById('mtoFull'); if (!el) { el = document.createElement('div'); el.id = 'mtoFull'; var at = document.getElementById('pdMore') || cmp; at.parentNode.insertBefore(el, at); el.addEventListener('click', function (e) { var t = e.target.closest('[data-pimg]'); if (t && window.lbxOne) window.lbxOne(t.getAttribute('data-pimg')); }); }
    var specs = arr(m.specs).filter(function (s) { return s && s.label && s.value; }), parts = arr(m.parts).length ? arr(m.parts) : specs.filter(isPart).map(function (s) { return { name: s.label, spec: s.value }; });
    var rest = arr(m.parts).length ? specs : specs.filter(function (s) { return !isPart(s); });
    var nm = String(x.n || '').replace(/ — .*$/, '');
    var h = '';
    var seen = m.unit === 'cabin' ? !!(S && S.cabDone) : mtoOk();   // 177: shown with the price, not before
    mtoFull.parts = parts; mtoFull.nm = nm;
    h += trustSec(m);   // pergolas: factory-made, finish, 2-day install, warranty
    if (parts.length && seen && !isProp(S.id)) h += '<section class="mf" id="mfParts"><h2>What goes into it</h2><p class="mf-sub">Every part of your ' + esc(nm.toLowerCase()) + ' — the same parts as on your drawing</p><div class="mf-parts">' +
      parts.map(function (p) { var im = p.img || partImg(p.name + ' ' + p.spec); return '<div class="mf-part">' + (im ? '<button type="button" class="mf-pi" data-pimg="' + esc(im) + '" aria-label="See the photo of ' + esc(p.name) + '"><img src="' + esc(im) + '" alt="' + esc(p.name) + '" loading="lazy"></button>' : '<span class="mf-pi mf-noimg">' + esc(String(p.name).charAt(0)) + '</span>') +
        '<div><b>' + esc(p.name) + '</b>' + (p.brand ? '<small class="mf-br">' + esc(p.brand) + '</small>' : '') + '<small>' + esc(p.spec) + '</small></div></div>'; }).join('') + '</div></section>';
    if (isProp(S.id)) rest = rest.filter(function (s) { return !/^installation$/i.test(s.label); });   // said once below, with the install-yourself choice
    var kv = rest.map(function (s) { return '<div><span>' + esc(s.label) + (s.group && rest.filter(function (z) { return z.label === s.label; }).length > 1 ? ' · ' + esc(s.group) : '') + '</span><b>' + esc(s.value) + '</b></div>'; }).join('') +
      '<div><span>Made in</span><b>' + esc(daysTxt(m.make_days) || '—') + ' after you order' + (m.drawing !== 'no' ? ' (and approve the drawing)' : '') + '</b></div><div><span>Installation</span><b>' + (isProp(S.id) && m.install && m.install.offered ? (m.install.required ? 'Included — by your nearest outrr installer' : 'By your nearest outrr installer, or by you (assembly guide + all hardware in the package)') : m.install && m.install.required ? 'Included' : m.install && m.install.offered ? 'Optional — priced for your city' : 'By you, with the fixing guide') + '</b></div><div><span>SKU</span><b>' + esc(x.sku || S.id) + ' · Made in India</b></div>';
    h += '<section class="mf"><h2>Specifications</h2><div class="mf-spec">' + kv + '</div></section>';
    h += '<section class="mf"><h2>How your order is made</h2><p class="mf-sub">You see and approve everything before making starts</p><div class="mf-steps">' + stp.map(function (t, i) { var q = t.split('|'); return '<div><i class="mf-ic" aria-hidden="true">' + stepIcon(q[0]) + '<em>' + (i + 1) + '</em></i><b>' + esc(q[0]) + '</b><small>' + esc(q[1]) + '</small></div>'; }).join('') + '</div></section>';
    h += '<section class="mf" id="mfRev"><h2>Reviews</h2><p class="mf-sub">Only verified buyers can review, after delivery — with photos of their own</p><div class="mf-rv"></div></section>';
    var mine = faqs.slice(0, own), seen = mine.map(function (f) { return String(f.q).toLowerCase().trim(); }), ours = faqs.slice(own).filter(function (f) { return seen.indexOf(String(f.q).toLowerCase().trim()) < 0; });
    var qa = function (f, i) { return '<details' + (i === 0 ? ' open' : '') + '><summary>' + esc(f.q) + '</summary><p>' + esc(f.a) + '</p></details>'; };
    h += '<section class="mf"><h2>Questions, answered</h2><p class="mf-sub">What people ask before ordering</p><div class="mf-faq"><aside><b>Still have a question?</b><p>Talk to our design team on WhatsApp — send your site photos and size, we reply within a few hours.</p><button type="button" onclick="var w=document.querySelector(\'.wafab\');if(w)w.click()">💬 Ask on WhatsApp</button></aside><div>' +
      (mine.length ? '<div class="mf-cat">About this ' + esc(nm.toLowerCase()) + '</div>' + mine.map(qa).join('') : '') + '<div class="mf-cat">Order, payment &amp; delivery</div>' + ours.map(function (f, i) { return qa(f, mine.length ? 1 : i); }).join('') + '</div></div></section>';
    el.innerHTML = h;
    var rl = document.getElementById('pdRevList'); if (rl) { if (!mtoFull.home) mtoFull.home = rl.parentNode; el.querySelector('.mf-rv').appendChild(rl); }
    pdp.classList.add('pdp-mtofull');
  }
  window.mtoShowParts = function () { if (mtoFull.args) mtoFull.apply(null, mtoFull.args); };
  window.mtoPdpReset = function () {
    try { var mf = document.getElementById('mtoFull'), rl = document.getElementById('pdRevList'); if (rl && mtoFull.home && rl.parentNode !== mtoFull.home) mtoFull.home.insertBefore(rl, mtoFull.home.firstChild); if (mf) mf.remove(); var pp = document.getElementById('pdp'); if (pp) pp.classList.remove('pdp-mtofull'); } catch (e) {}
    try { cbsWrap(false); var sd = document.getElementById('cbStudio'); if (sd) sd.classList.remove('open'); document.body.classList.remove('cb-studio', 'cbs-big'); var cc = document.querySelector('.ctas .cbcta'); if (cc) cc.remove(); var cm = document.getElementById('cmpSec'); if (cm) cm.style.display = ''; } catch (e) {}
    if (S) { S.studio = false; S.big = false; }
    var p = document.getElementById('pdp'); if (p) p.classList.remove('pdp-mto', 'pdp-cab'); document.body.classList.remove('pdp-mto-on', 'pdp-cab-on');
    ['cbStage', 'cbSheet'].forEach(function (k) { var e = document.getElementById(k); if (e) e.remove(); }); var cb = document.querySelector('.ctas .cbbar'); if (cb) cb.remove();
    ['mtoCfg', 'mtoAccs', 'mtoChip', 'mtoChip2'].forEach(function (k) { var e = document.getElementById(k); if (e) e.remove(); });
    try { var dh = window.mtoPdp.descHome; if (dh) { dh[0].classList.remove('mto-desc'); dh[1].insertBefore(dh[0], dh[2] && dh[2].parentNode === dh[1] ? dh[2] : null); window.mtoPdp.descHome = null; } } catch (e) {}
    try { window.mtoProposal(false); } catch (e) {}
    try { var pc0 = document.getElementById('ppCard'); if (pc0) pc0.remove(); ppStick(false); } catch (e) {}
    if (S) S.pdp = false;
  };
  window.mtoPdp = function (id) {
    if (!mtoInit(id)) return; S.pdp = true; pdpWire();
    var x = PRODS[id], m = x.cz, u = m.unit, uw = UW(u), pdp = document.getElementById('pdp'); pdp.classList.add('pdp-mto'); document.body.classList.add('pdp-mto-on');
    if (u === 'cabin') { pdp.classList.add('pdp-cab'); document.body.classList.add('pdp-cab-on'); S.v3 = null; var j0 = JSON.stringify(m.cabin.layout); S.tpl = (arr(m.cabin.templates).filter(function (t) { return JSON.stringify(t.layout) === j0; })[0] || {}).code || null; S.furn = furnGuess(x); S.night = false; S.sel3 = null; }
    var c0 = arr((arr(m.materials)[0] || {}).colours)[0]; if (c0 && !S.o.colour) S.o.colour = c0.name;
    setTimeout(function () { try { colGal(); } catch (e) {} }, 0);   // 187
    var mats = arr(m.materials).filter(function (y) { return String(y.name || '').trim(); }), lo = mats.length ? Math.min.apply(null, mats.map(function (y) { return +y.rate || 0; })) : 0;
    var pr = document.getElementById('pdPrice'); if (pr && isProp(id)) window.mtoPdpPrice(id, pr, document.getElementById('pdBreak'));
    else var pr = document.getElementById('pdPrice'); if (pr && x.oo !== false) pr.innerHTML = '<span class="mfrom">From</span> ' + rs(x.p) + (u !== 'fixed' && u !== 'cabin' && u !== 'seat' && lo ? '<span class="mrplab">' + rs(lo) + ' / ' + uw + '</span>' : '');
    var tl = document.querySelector('#pdp .taxline'); if (tl) { tl.style.display = ''; tl.textContent = 'Inclusive of GST · priced for your size and options below'; }
    var sk = document.getElementById('pdSku'); if (sk) sk.textContent = 'SKU ' + id + ' · ' + ((window.COLS_T && COLS_T(x.col)) || '') + ' · Made to Order';
    var own = /^MTO-/.test(id), instOn = m.install && (m.install.offered || m.install.required);
    var mt = document.getElementById('pdMat'); if (mt) mt.textContent = own ? 'outrr in-house design' + (instOn ? ' · installed by your nearest outrr installer' : '') : (x.mat || '');   // 7
    var mf0 = document.getElementById('pdMfr'); if (mf0 && own) mf0.innerHTML = 'Designed in-house by <b>outrr</b> (a LifeWall Group company). Made in India by a verified outrr factory partner, to the drawing you approve.' + (instOn ? ' Installed by your nearest verified outrr installer' + (isPg(id) ? ' — or by you, with the assembly guide and all hardware in the package.' : '.') : '') + ' GST invoice on every order.';
    if (own) { var cm0 = document.getElementById('cmpSec'); if (cm0) cm0.style.display = 'none'; }   // 19: compare only for branded designs
    if (isProp(id)) propCss();
    if (isProp(id)) { var dsc = document.getElementById('pdDesc'), dc = dsc && dsc.closest('.pcard'), tc = document.querySelector('#pdp .pdp-info .pcard');   // 3: the description + its tags right under the title
      if (dc && tc && dc !== tc && tc.nextSibling !== dc) { window.mtoPdp.descHome = [dc, dc.parentNode, dc.nextSibling]; tc.parentNode.insertBefore(dc, tc.nextSibling); } dc && dc.classList.add('mto-desc'); }
    // the configurator card: right under the title card
    var first = document.querySelector('#pdp .pdp-info .pcard'), cfg = document.createElement('div'); cfg.id = 'mtoCfg'; cfg.className = 'pcard mto-pcfg';
    if (isProp(id) && m.unit === 'cabin') { var pc = document.createElement('div'); pc.id = 'ppCard'; pc.className = 'pcard pp-card'; first.parentNode.insertBefore(pc, first.nextSibling); pc.innerHTML = cabCard(x, m); pc.addEventListener('click', function (e) { var t = e.target.closest('[data-act]'); if (t && t.getAttribute('data-act') === 'cab') dsGate(function () { window.cbStudio(true); }); }); first = pc; }
    first.parentNode.insertBefore(cfg, first.nextSibling);
    if (isProp(id)) { if (m.unit !== 'cabin') cfg.classList.add('pp-card'); var dc2 = document.querySelector('#pdp .mto-desc'); if (dc2) cfg.parentNode.insertBefore(dc2, cfg.nextSibling); ppStick(true); }
    // details: the design's own specifications
    var kv = document.getElementById('pdKV');
    if (kv) kv.innerHTML = arr(m.specs).map(function (sp) { return '<div class="k">' + esc(sp.label) + '</div><div class="v">' + esc(sp.value) + '</div>'; }).join('') +
      '<div class="k">Made in</div><div class="v">' + esc(daysTxt(m.make_days) || '—') + ' after you order' + (m.drawing !== 'no' ? ' (and approve the drawing)' : '') + '</div>' +
      '<div class="k">Installation</div><div class="v">' + (m.install && m.install.required ? 'Included — by ' + (m.install.by === 'brand' ? esc(x.br || 'the maker') : 'a verified outrr partner') : m.install && m.install.offered ? 'Optional' : 'By you, with a fixing guide') + '</div>' +
      '<div class="k">SKU</div><div class="v">' + esc(id) + ' · Made in India</div>';
    var sz = document.getElementById('pdSize'); if (sz) sz.innerHTML = '';
    var ch = document.getElementById('pdShip'); if (ch) { var c1 = document.createElement('span'); c1.id = 'mtoChip'; c1.className = 'chip'; c1.textContent = isProp(id) && m.install && m.install.offered && !m.install.required ? 'Installed by outrr — or by you' : m.install && m.install.required ? 'Installed by outrr' : m.install && m.install.offered ? 'Installation available' : 'Fixing guide included'; ch.parentNode.insertBefore(c1, ch.nextSibling); var c2 = document.createElement('span'); c2.className = 'chip'; c2.textContent = 'Made to order · returns only for defects'; c1.appendChild(document.createTextNode('')); ch.parentNode.insertBefore(c2, c1.nextSibling); c2.id = 'mtoChip2'; }
    // accordions: how it's made + questions (the ready-to-ship delivery / returns one is hidden)
    var acc = document.createElement('div'); acc.id = 'mtoAccs';
    var stp = ['Order & pay ' + PCT + '%|Size and options locked · ' + fullTxt() + ': 100%', 'Drawing|' + (m.drawing === 'no' ? 'Not needed' : 'Approve it online'), 'Making|' + (daysTxt(m.make_days) || 'Made for you'), 'Balance|Pay the rest before dispatch', (m.install && m.install.offered ? 'Installation|By our partner, OTP on completion' : 'Delivery|Tracking shared')];
    var faqs = arr(m.faqs).concat([{ q: 'How do I measure?', a: (u === 'area' ? 'Measure the floor area it should cover, post to post, in feet.' : u === 'face' ? 'Measure the width and height of the wall or opening, in feet.' : u === 'length' ? 'Measure the total running length, in feet.' : 'Pick the size that fits your space.') + ' Not sure? We check it with you on the drawing.' },
      { q: 'When do I pay the rest?', a: 'You pay ' + PCT + '% now. The rest is paid when it is ready, before dispatch: we email you the link. Orders with Made to Order ' + fullTxt() + ' (with delivery and installation) are paid in full when you order.' },
      { q: 'Can I cancel or return it?', a: 'It is made for you, so it can’t be cancelled once production starts or returned for a change of mind. A defect or damage in delivery is fixed by the maker.' }]);
    acc.innerHTML = '<div class="acc"><div class="acc-h" onclick="accT(this)">How your order is made<span class="pm">+</span></div><div class="acc-b"><ol class="mto-stp">' + stp.map(function (t) { var p = t.split('|'); return '<li><b>' + esc(p[0]) + '</b> — ' + esc(p[1]) + '</li>'; }).join('') + '</ol></div></div>' +
      '<div class="acc"><div class="acc-h" onclick="accT(this)">Questions<span class="pm">+</span></div><div class="acc-b">' + faqs.map(function (f) { return '<p class="mto-q"><b>' + esc(f.q) + '</b><br>' + esc(f.a) + '</p>'; }).join('') + '</div></div>';
    var why = [].slice.call(document.querySelectorAll('#pdp .acc')).filter(function (a) { return /Why outrr/.test(a.textContent); })[0];
    mtoFull(x, m, stp, faqs, arr(m.faqs).length);   // 176: details, how it's made, reviews and questions — full width under the product
    [].slice.call(document.querySelectorAll('#pdp .acc')).forEach(function (a) { if (/Delivery, assembly/.test((a.querySelector('.acc-h') || {}).textContent || '')) a.classList.add('rts-only'); });
    try { if (window.otrack) otrack('view_item', { sku: id, value: x.p }); } catch (e) {}
    drawPdp();
    if (u === 'cabin') { cbCtas(); var cm = document.getElementById('cmpSec'); if (cm) cm.style.display = 'none'; if (window.__cbsOpen === id) { window.__cbsOpen = null; setTimeout(function () { window.cbStudio(true); }, 50); } }
  };
  function selC(attr, list, cur, lab) {   /* 390 (owner): a short list in a designer = cards to tap, like the planner (the hidden select keeps the old change handling) */
    var L = list.filter(function (v) { return String(v[0]) !== ''; }); if (!L.length || L.length > 16) return sel(attr, list, cur, lab);
    return '<div class="mto-pk cu-cds" style="grid-column:1/-1"><span>' + lab + '</span><div class="pq-cards">' + L.map(function (v) { var t = String(v[1]), nm = t.split(/ — | \(\+/)[0], rest = t.slice(nm.length).replace(/^ — /, '').replace(/^ /, '');
      return '<button type="button" data-selv="' + esc(v[0]) + '" class="' + (String(v[0]) === String(cur) ? 'on' : '') + '" aria-pressed="' + (String(v[0]) === String(cur)) + '"><b>' + esc(nm) + '</b>' + (rest ? '<small>' + esc(rest) + '</small>' : '') + '</button>'; }).join('') + '</div>' +
      '<select ' + attr + ' hidden>' + list.map(function (v) { return '<option value="' + esc(v[0]) + '"' + (String(v[0]) === String(cur) ? ' selected' : '') + '>' + esc(v[1]) + '</option>'; }).join('') + '</select></div>'; }
  function sel(attr, list, cur, lab) {   // a picklist; list = [[value, label]]
    return '<label class="mto-pk"><span>' + lab + '</span><select ' + attr + '>' + list.map(function (v) { return '<option value="' + esc(v[0]) + '"' + (String(v[0]) === String(cur) ? ' selected' : '') + '>' + esc(v[1]) + '</option>'; }).join('') + '</select></label>';
  }
  function drawPdp() {
    var x = PRODS[S.id], m = x.cz, o = S.o, u = m.unit, uw = UW(u), el = document.getElementById('mtoCfg'); if (!el) return;
    var mats = arr(m.materials).filter(function (y) { return String(y.name || '').trim(); }), mat = mats.filter(function (y) { return y.name === o.material; })[0] || mats[0];
    var hOpts = [], f = [];   /* 238: no height list — any height */
    if (u === 'cabin') { cbHist(); el.innerHTML = cabinUI(m, o); if (S.studio) cbsGroup(el); cbStage(); cbSheet(); paint(); return mount3d(); }
    var np = !mtoOk();   // 172: before sign-in every variant shows (to see the finishes / colours / photos), only the prices wait
    if (u === 'seat') { var sv = []; for (var i = seatLo(m); i <= seatLo(m) + 10; i++) sv.push([i, i + ' seats']); f.push(sel('data-pick="n"', sv, o.n, 'Seats')); }
    else if (u === 'fixed') f.push(sel('data-pick="size"', [['', 'Choose a size']].concat(arr(m.sizes).map(function (z) { return [z.label, z.label + (np ? '' : ' — ' + rs(fixedAt(m, mat, z)))]; })), o.size, 'Size'));
    else {
      if (u === 'area' || u === 'length') f.push('<label class="mto-pk"><span>Length (ft)</span><input inputmode="decimal" data-k="l" value="' + esc(o.l) + '" placeholder="' + 'Any size' + '"></label>');
      if (u === 'area' || u === 'face') f.push('<div class="cu-szr"><span>' + (m.panels ? 'Running length' : 'Width') + '</span>' + szcHtml('data-custep', 'w', num(o.w) || 0, { mode: 'set', min: 0.25 }) + '<input data-k="w" value="' + esc(o.w) + '" style="display:none"></div>');
      if (hOpts.length) f.push(sel('data-k="h"', hOpts.map(function (h) { return [h, h + ' ft']; }), o.h, 'Height'));
      else if (u === 'face') f.push('<div class="cu-szr"><span>' + 'Height' + '</span>' + szcHtml('data-custep', 'h', num(o.h) || 0, { mode: 'set', min: 0.25 }) + '<input data-k="h" value="' + esc(o.h) + '" style="display:none"></div>');
    }
    if (mats.length > 1) f.push(sel('data-pick="material"', mats.map(function (y) { return [y.name, y.name + (np ? '' : u === 'fixed' ? (+y.rate ? ' (+' + rs(y.rate) + ')' : '') : m.panels ? '' : ' — ' + rs(y.rate) + ' / ' + uw)]; }), mat && mat.name, esc((m.labels && m.labels.material) || 'Finish')));
    var cols = arr(mat && mat.colours);
    if (cols.length) f.push(sel('data-pick="colour"', [].concat(cols.map(function (c) { return [c.name, c.name + (!np && +c.extra ? ' (+' + rs(c.extra) + ' / ' + uw + ')' : '')]; })), o.colour, esc((m.labels && m.labels.colour) || 'Colour')));
    arr(m.groups).filter(function (g) { return g.name && arr(g.options).length; }).forEach(function (g) {
      f.push(sel('data-grp="' + esc(g.name) + '"', arr(g.options).filter(function (y) { return y.name; }).map(function (y) {
        var pr = [+y.fixed ? (+y.fixed > 0 ? '+' : '−') + rs(Math.abs(y.fixed)) : '', +y.rate ? '+' + rs(y.rate) + ' / ' + uw : '', +y.rate_w ? '+' + rs(y.rate_w) + ' / ft width' : ''].filter(Boolean).join(' ');
        return [y.name, y.name + (pr && !np ? ' (' + pr + ')' : '')]; }), (o.groups || {})[g.name], esc(g.name)));
    });
    var adds = arr(m.addons).filter(function (a) { return a.name; });
    if (isPg(S.id)) {   // pergolas: every choice is made in the 3D customiser; price, drawings and site details are on the proposal after it
      var pq0 = pgOpts(); if (!num(o.l)) o.l = pq0.l; if (!num(o.w)) o.w = pq0.w;
      if (!S.pgLegacy) { el.innerHTML = propInfo(x, m, p3Btn()); ctaPaint(null); return; }
      var rows = [['Size', o.l + ' × ' + o.w + ' ft']]; if (mats.length > 1 && mat) rows.push([(m.labels && m.labels.material) || 'Finish', mat.name]); if (o.colour) rows.push([(m.labels && m.labels.colour) || 'Colour', o.colour]);
      arr(m.groups).filter(function (g) { return g.name && arr(g.options).length; }).forEach(function (g) { var v = (o.groups || {})[g.name] || (arr(g.options)[0] || {}).name; if (v) rows.push([g.name, String(v).split(' (')[0]]); });
      if (adds.length) rows.push(['Add-ons', arr(o.addons).length ? o.addons.join(', ') : 'None']);
      el.innerHTML = p3Btn() + '<div class="pg-sum"><div class="pg-sum-h"><b>Your pergola</b><button type="button" data-act="pg3">Change in 3D</button></div>' + rows.map(function (r) { return '<div class="pg-sum-r"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>'; }).join('') + '</div>' +
        (np ? lockHTML(x, true) : pdpTail(x, m, o) + '<div class="mto-sum lt" id="mtoSum"></div>');
      if (np) { ctaPaint(null); return; }
      return paint();
    }
    if (isProp(S.id) && !S.pgLegacy) { el.innerHTML = propInfo(x, m, cuBtn()); ctaPaint(null); if (CU.open) cuDraw(); return; }   // 198
    var hint = u === 'area' ? 'Length × width of the floor it covers, in feet.' : u === 'face' && m.panels ? 'Total length to cover — made in ' + panelSizes(m).join(' / ') + ' ft panels.' : u === 'face' ? 'Width × height of the wall or opening, in feet.' : u === 'length' ? 'Total running length, in feet.' : '';
    el.innerHTML = p3Btn() + '<h3 class="mto-ph">' + (m.labels ? 'Choose your options' : 'Choose your size &amp; options') + '</h3>' + (m.photo_note ? '<p class="mto-hint">Photo shows: ' + esc(m.photo_note) + '</p>' : '') + (hint ? '<p class="mto-hint">' + hint + '</p>' : '') + '<div class="mto-pks">' + f.join('') + '</div>' +
      (adds.length ? '<div class="mto-adds"><span class="mto-al">Add-ons</span>' + adds.map(function (a) { return '<label class="mto-chk"><input type="checkbox" data-add="' + esc(a.name) + '"' + (o.addons.indexOf(a.name) >= 0 ? ' checked' : '') + '><span>' + esc(a.name) + '</span>' + (np ? '' : '<span class="r">+' + rs(a.price) + (a.charge === 'unit' ? ' / ' + uw : '') + '</span>') + '</label>'; }).join('') + '</div>' : '') +
      (np ? lockHTML(x, true) : pdpTail(x, m, o) + '<div class="mto-sum lt" id="mtoSum"></div>');
    if (np) { ctaPaint(null); return; }
    paint();
  }
  function pdpTail(x, m, o, noInst) {   // pincode (installation / delivery), drawing, note
    var inst = m.install && m.install.offered, instReq = inst && m.install.required, drw = m.drawing || 'choose', h = '';
    if (inst || hasDlv(m)) h += '<div class="mto-pks" style="margin-top:10px"><label class="mto-pk"><span>Your pincode</span><input inputmode="numeric" maxlength="6" data-k="pin" value="' + esc(o.pin) + '" placeholder="e.g. 110001"></label>' +
      (drw === 'choose' ? sel('data-pick="drawing"', [['1', 'Yes — send me a drawing to approve'], ['0', 'No — make it to my size']], o.drawing ? '1' : '0', 'Drawing before making?') : '') + '</div>';
    else if (drw === 'choose') h += '<div class="mto-pks" style="margin-top:10px">' + sel('data-pick="drawing"', [['1', 'Yes — send me a drawing to approve'], ['0', 'No — make it to my size']], o.drawing ? '1' : '0', 'Drawing before making?') + '</div>';
    if (inst && !noInst) h += instReq ? '<p class="mto-hint" style="margin-top:8px">Installation included · <span id="mtoInstTxt"></span></p>' : '<label class="mto-chk"><input type="checkbox" data-k="install"' + (o.install ? ' checked' : '') + '><span><b>Add installation</b> · <span id="mtoInstTxt"></span></span></label>';
    if (drw === 'always') h += '<p class="mto-hint">We send you a drawing to approve before making it' + (daysTxt(m.drawing_days) ? ' (' + daysTxt(m.drawing_days) + ')' : '') + '.</p>';
    if (!o.drawing || drw === 'no') h += '<div class="mto-warn">Made exactly to the size you enter — please check it.</div><label class="mto-chk"><input type="checkbox" data-k="size_ok"' + (o.size_ok ? ' checked' : '') + '><span>I have checked my size and I take responsibility for it.</span></label>';
    h += '<details class="mto-note"><summary>Add a note for the maker</summary><textarea rows="2" data-k="note" maxlength="500">' + esc(o.note) + '</textarea></details>';
    return h;
  }
  function ctaPaint(q) {   // the page's own Buy button (and the sticky bar) follow the configuration
    var x = PRODS[S.id], closed = x.oo === false;
    if (isProp(S.id) && x.cz.unit !== 'cabin' && !S.pgLegacy) { document.querySelectorAll('button[onclick="buyNow()"]').forEach(function (b) { b.style.display = ''; b.disabled = false; b.classList.remove('soonbtn'); b.title = ''; b.textContent = 'Customise & check price'; });
      document.querySelectorAll('button[onclick="addCart()"]').forEach(function (b) { b.style.display = 'none'; }); return; }
    document.querySelectorAll('button[onclick="buyNow()"]').forEach(function (b) { b.style.display = ''; var o = S.o, needPin = q && q.ok && q.delivery && q.delivery.fee == null, noInst = q && q.ok && o.install && q.install && !q.install.available, needOk = !o.drawing && !o.size_ok;
      if (!mtoOk() && x.cz.unit !== 'cabin') { b.disabled = false; b.textContent = 'Check price'; return; }   // 172
      b.disabled = closed; b.textContent = closed ? 'Coming soon' : !(q && q.ok) ? 'Choose your size' : needPin ? 'Enter your pincode' : noInst ? 'No installation at this pincode — pick Install it yourself' : needOk ? 'Confirm your size' : 'Order now · pay ' + rs(q.pay_now); });
    document.querySelectorAll('button[onclick="addCart()"]').forEach(function (b) { b.style.display = closed ? 'none' : ''; b.disabled = closed; b.textContent = S.editK ? 'Update cart' : 'Add to cart'; });   // 190
  }

  // a colour with its own photo (pergola finishes): picking the colour shows that photo
  window.mtoColourOf = function (id) { return S && S.id === id ? S.o.colour : null; };   // 187: the product page shows the picked finish's photos
  function colGal() { if (!S || !window.GALC || !(GALC[S.id] || []).length || !window.pdThumbs) return false;
    var G = window.PDG; if (!G || G.id !== S.id) return false; window.pdThumbs(S.id);   // a finish without its own photos: every photo again
    if (!GALC[S.id].some(function (g) { return g[1] === S.o.colour; })) return false; if (window.pdGo) window.pdGo(0); return true; }
  function colPic(name) { if (colGal()) return; var x = PRODS[S.id], c = null; arr(x && x.cz && x.cz.materials).forEach(function (mm) { arr(mm.colours).forEach(function (cc) { if (cc.name === name) c = cc; }); }); if (!c || !c.img) return;
    var key = function (u) { u = String(u || '').split('?')[0]; return u.split('product-images/')[1] || u; }, g = gal(S.id).map(key), k = g.indexOf(key(c.img)); if (k >= 0) S.img = k;
    var G = window.PDG; if (G && G.id === S.id && window.pdGo) { var j = G.list.map(key).indexOf(key(c.img)); if (j >= 0) window.pdGo(j); } }   // the product page's own gallery
  function gal(id) { var x = PRODS[id]; return [IMGS[x.img]].concat((window.GAL && GAL[id]) || []).filter(Boolean).filter(function (u, i, a) { return a.indexOf(u) === i; }); }

  function draw() {
    if (S.lkChild) { if (CU.open) cuDraw(); return; }   // 299: a Complete the look piece's own customiser — never the product page under it
    if (PRODS[S.id] && PRODS[S.id].cz && PRODS[S.id].cz.unit === 'cabin') cbParFix(PRODS[S.id].cz, S.o);   /* 314 */
    if (S.pdp) return drawPdp();   // 159: Made to Order on the regular product page
    var x = PRODS[S.id], m = x.cz, o = S.o, u = m.unit, uw = UW(u), imgs = gal(S.id);
    var mats = arr(m.materials).filter(function (y) { return String(y.name || '').trim(); }), mat = mats.filter(function (y) { return y.name === o.material; })[0] || mats[0];
    var hOpts = [];   /* 238 */
    var size = u === 'cabin' ? cabinUI(m, o) : u === 'seat'
      ? '<p style="font-size:13px;color:#4A4640;margin:0 0 8px">How many seats?</p><div class="mto-sw">' + (function () { var b = []; for (var i = seatLo(m); i <= seatLo(m) + 10; i++) b.push('<button type="button" data-n="' + i + '" class="' + (String(o.n) === String(i) ? 'on' : '') + '">' + i + '</button>'); return b.join(''); })() + '</div>'
      : u === 'fixed'
      ? '<div class="mto-sw">' + arr(m.sizes).map(function (s) { return '<button type="button" data-size="' + esc(s.label) + '" class="' + (o.size === s.label ? 'on' : '') + '">' + esc(s.label) + ' · ' + rs(fixedAt(m, mat, s)) + '</button>'; }).join('') + '</div>'
      : '<div class="mto-g">' +
        ((u === 'area' || u === 'length') ? '<label>Length (ft)<input inputmode="decimal" data-k="l" value="' + esc(o.l) + '" placeholder="' + 'Any size' + '"></label>' : '') +
        ((u === 'area' || u === 'face') ? '<label>' + (m.panels ? 'Running length (ft)' : 'Width (ft)') + '<input inputmode="decimal" data-k="w" value="' + esc(o.w) + '" placeholder="' + 'Any size' + '"></label>' : '') +
        (hOpts.length ? '<label>Height (ft)<select data-k="h">' + hOpts.map(function (h) { return '<option' + (String(h) === String(o.h) ? ' selected' : '') + '>' + esc(h) + '</option>'; }).join('') + '</select></label>'
          : u === 'face' ? '<label>Height (ft)<input inputmode="decimal" data-k="h" value="' + esc(o.h) + '" placeholder="' + 'Any size' + '"></label>' : '') +
        '</div><p style="font-size:13px;color:#6A6258;margin:8px 0 0">Measure the space in feet. ' + (u === 'area' ? 'Length × width is the area it covers.' : u === 'face' && m.panels ? 'Total length of the wall or parapet to cover. It is made in standard ' + panelSizes(m).join(' / ') + ' ft panels, rounded up to the next foot.' : u === 'face' ? 'Width × height of the opening or wall.' : 'Total running length.') + '</p>';
    var matHtml = u === 'cabin' || !mat ? '' : mats.length > 1 ? mats.map(function (y) { return '<label class="mto-opt' + (y === mat ? ' on' : '') + '"><input type="radio" name="mtoMat" data-mat="' + esc(y.name) + '"' + (y === mat ? ' checked' : '') + '><span><b>' + esc(y.name) + '</b><br><span style="color:#6A6258">' + (u === 'fixed' ? (y.prices && Object.keys(y.prices).length ? 'From ' + rs(Math.min.apply(null, arr(m.sizes).map(function (z) { return fixedAt(m, y, z); }))) : +y.rate ? '+ ' + rs(y.rate) : 'Standard') : m.panels ? 'Panels, frame and posts' : rs(y.rate) + ' / ' + uw) + '</span></span></label>'; }).join('') : '<p style="margin:0 0 8px;font-size:14px"><b>' + esc(mat.name) + '</b></p>';
    var cols = arr(mat && mat.colours);
    var colHtml = cols.length ? '<p style="font-size:13px;color:#4A4640;margin:6px 0">' + esc((m.labels && m.labels.colour) || 'Colour') + '</p><div class="mto-sw">' + cols.map(function (c) { return '<button type="button" data-col="' + esc(c.name) + '" class="' + (o.colour === c.name ? 'on' : '') + '">' + (c.hex ? '<i class="mto-dot" style="background:' + (c.hex2 ? 'linear-gradient(135deg,' + esc(c.hex) + ' 50%,' + esc(c.hex2) + ' 50%)' : esc(c.hex)) + '"></i>' : '') + esc(c.name) + (+c.extra ? ' (+' + rs(c.extra) + '/' + uw + ')' : '') + '</button>'; }).join('') + '</div>' : '';
    var adds = arr(m.addons).filter(function (a) { return a.name; });
    var addHtml = adds.length ? '<div class="mto-box"><h3>3 · Add-ons</h3>' + adds.map(function (a) { return '<label class="mto-chk"><input type="checkbox" data-add="' + esc(a.name) + '"' + (o.addons.indexOf(a.name) >= 0 ? ' checked' : '') + '><span>' + esc(a.name) + '</span><span class="r">+ ' + rs(a.price) + (a.charge === 'unit' ? ' / ' + uw : '') + '</span></label>'; }).join('') + '</div>' : '';
    var gs = arr(m.groups).filter(function (g) { return g.name && arr(g.options).length; });
    var grpHtml = gs.map(function (g) { return '<div class="mto-box"><h3>' + esc(g.name) + '</h3>' + arr(g.options).filter(function (y) { return y.name; }).map(function (y) {
      var on = (o.groups || {})[g.name] === y.name, pr = [+y.fixed ? rs(y.fixed) : '', +y.rate ? rs(y.rate) + ' / ' + uw : '', +y.rate_w ? rs(y.rate_w) + ' / ft width' : ''].filter(Boolean).join(' + ');
      return '<label class="mto-chk"><input type="radio" name="mtoG_' + esc(g.name) + '" data-grp="' + esc(g.name) + '" value="' + esc(y.name) + '"' + (on ? ' checked' : '') + '><span>' + esc(y.name) + '</span><span class="r">' + (pr ? '+ ' + pr : 'Included') + '</span></label>'; }).join('') + '</div>'; }).join('');
    addHtml += grpHtml;
    var inst = m.install && m.install.offered, instReq = inst && m.install.required;
    var drw = m.drawing || 'choose';
    var instHtml = '<div class="mto-box"><h3>' + (u === 'cabin' ? '2' : adds.length ? '4' : '3') + ' · ' + (inst ? 'Installation &amp; drawing' : 'Drawing') + '</h3>' +
      (inst ? '<label class="mto-chk"><input type="checkbox" data-k="install"' + (o.install || instReq ? ' checked' : '') + (instReq ? ' disabled' : '') + '><span><b>' + (instReq ? 'Installation included (required)' : 'Add installation') + '</b> by ' + (m.install.by === 'brand' ? esc(x.br || 'the maker') : 'a verified outrr partner') + '<br><span id="mtoInstTxt" style="color:#6A6258"></span></span></label>' +
        '' : '') +
      (inst || hasDlv(m) ? '<label class="mto-f" style="max-width:220px;margin:4px 0 10px">Your pincode' + (hasDlv(m) ? ' (for delivery)' : '') + '<input inputmode="numeric" maxlength="6" data-k="pin" value="' + esc(o.pin) + '" placeholder="122002"></label>' : '') +
      (drw === 'choose' ? '<p style="margin:6px 0;font-size:14px;font-weight:600">Approve a drawing before we make it?</p>' +
        '<label class="mto-chk"><input type="radio" name="mtoDrw" data-drw="1"' + (o.drawing ? ' checked' : '') + '><span><b>Yes, send me a drawing</b>' + (daysTxt(m.drawing_days) ? ' (adds ' + daysTxt(m.drawing_days) + ')' : '') + '. Production starts after you approve it.</span></label>' +
        '<label class="mto-chk"><input type="radio" name="mtoDrw" data-drw="0"' + (!o.drawing ? ' checked' : '') + '><span><b>No, make it to my size</b></span></label>'
        : drw === 'always' ? '<p style="font-size:14px;margin:4px 0">We send you a drawing to approve before production' + (daysTxt(m.drawing_days) ? ' (' + daysTxt(m.drawing_days) + ')' : '') + '.</p>' : '') +
      (!o.drawing || drw === 'no' ? '<div class="mto-warn">Without a drawing, it is made exactly to the size you enter. outrr and the maker are not responsible for a wrong size.</div>' +
        '<label class="mto-chk"><input type="checkbox" data-k="size_ok"' + (o.size_ok ? ' checked' : '') + '><span>I have checked my size and I take responsibility for it.</span></label>' : '') +
      '<label class="mto-f" style="margin-top:8px">Anything the maker should know? <span style="color:#6A6258">(optional)</span><textarea rows="2" data-k="note" maxlength="500">' + esc(o.note) + '</textarea></label></div>';
    var more = Object.keys(PRODS).filter(function (k) { return k !== S.id && PRODS[k].cz && PRODS[k].col === x.col; }).slice(0, 4);
    var ov = document.getElementById('mtoOv');
    ov.innerHTML = '<div class="mto-top"><button class="mto-x" type="button" data-act="close" aria-label="Back">←</button><b>' + esc(x.n) + '</b><button class="mto-x" type="button" data-act="close" aria-label="Close">✕</button></div>' +
      '<div class="mto-wrap"><section class="mto-gal" aria-label="Photos"><img class="main" src="' + esc(imgs[S.img] || '') + '" alt="' + esc(x.alt || x.n) + '">' +
      (imgs.length > 1 ? '<div class="mto-th">' + imgs.map(function (g, i) { return '<button type="button" data-img="' + i + '" class="' + (i === S.img ? 'on' : '') + '" aria-label="Photo ' + (i + 1) + '"><img src="' + esc(g) + '" alt=""></button>'; }).join('') + '</div>' : '') +
      '<div class="mto-facts"><div>Made in<b>' + esc(daysTxt(m.make_days) || '—') + '</b></div><div>Delivery<b>' + (hasDlv(m) ? 'By pincode' : 'Included in the price') + '</b></div><div>Installation<b>' + (instReq ? 'Included' : inst ? 'Optional add-on' : 'By you') + '</b></div></div>' +
      (x.ds ? '<p style="font-size:15px;line-height:1.65;color:#4A4640;margin-top:16px">' + esc(x.ds) + '</p>' : '') + '</section>' +
      '<section class="mto-cfg" aria-label="Build your design"><span class="mto-badge">Made to Order</span><h1>' + esc(x.n) + '</h1>' +
      '<p class="mto-by">by <b>' + esc(x.br || 'outrr') + '</b>' + (x.mat ? ' · ' + esc(x.mat) : '') + '</p>' +
      (x.oo === false ? '' : '<p class="mto-from">From <b>' + rs(x.p) + '</b>' + (u === 'cabin' ? ' · this preset as shown' : u !== 'fixed' ? ' · ' + rs(Math.min.apply(null, mats.map(function (y) { return +y.rate || 0; }))) + ' / ' + uw : '') + ' · incl. GST</p>') +
      (u === 'cabin' ? '<div class="mto-box"><h3>1 · Customise your cabin</h3>' + size + '</div>' + instHtml :
      '<div class="mto-box"><h3>1 · Your size</h3>' + size + '</div>' +
      '<div class="mto-box"><h3>2 · ' + (m.labels ? 'Frame &amp; finish' : 'Material &amp; finish') + '</h3>' + (m.photo_note ? '<p style="font-size:13px;color:#6A6258;margin:0 0 8px">Photo shows: ' + esc(m.photo_note) + '</p>' : '') + matHtml + colHtml + '</div>' + addHtml + instHtml) +
      '<div class="mto-sum" id="mtoSum"></div></section>' +
      '<section class="mto-steps" aria-label="How it is made"><h2>How your order is made</h2><ol>' +
      ['Order & ' + PCT + '%|Size and options locked · ' + fullTxt() + ': 100%', u === 'cabin' ? 'Final drawings|Sent to you for approval — making starts only after you approve' : 'Drawing|If you chose it: approve online', 'Production|' + (daysTxt(m.make_days) || 'Made for you'), 'Balance|Pay the rest' + (inst ? ' + installation' : '') + ' before dispatch', 'Dispatch|Tracking shared', 'Installation|If added: OTP on completion']
        .map(function (s, i) { var p = s.split('|'); return '<li><i>' + (i + 1) + '</i><b>' + esc(p[0]) + '</b>' + esc(p[1]) + '</li>'; }).join('') + '</ol></section>' +
      (more.length ? '<section class="mto-more"><h2>More designs</h2><div class="row">' + more.map(function (k) { var y = PRODS[k]; return '<a data-open="' + esc(k) + '"><img src="' + esc(IMGS[y.img] || '') + '" alt=""><span style="color:#6A6258;font-size:12px">by ' + esc(y.br || 'outrr') + '</span><b>' + esc(y.n) + '</b><span>From ' + rs(y.p) + '</span></a>'; }).join('') + '</div></section>' : '') +
      (arr(m.specs).length ? '<section class="mto-faq" aria-label="Specifications"><h2 style="font-size:22px;margin:10px 0 12px">Specifications</h2><div style="background:#FFFBF5;border:1px solid #E2D6C4;border-radius:12px;overflow:hidden">' +
        arr(m.specs).map(function (sp, i, a) { var g = i === 0 || a[i - 1].group !== sp.group; return (g ? '<div style="padding:10px 14px;background:#EADCC8;font-weight:700;font-size:13px">' + esc(sp.group) + '</div>' : '') +
          '<div style="display:grid;grid-template-columns:minmax(0,0.8fr) minmax(0,1.6fr);gap:12px;padding:10px 14px;border-top:1px solid #EDE3D4;font-size:14px"><span style="color:#6A6258">' + esc(sp.label) + '</span><span>' + esc(sp.value) + '</span></div>'; }).join('') + '</div></section>' : '') +
      '<section class="mto-faq"><h2 style="font-size:22px;margin:10px 0 12px">Questions</h2>' +
      arr(m.faqs).map(function (f) { return '<details><summary>' + esc(f.q) + '</summary><p>' + esc(f.a) + '</p></details>'; }).join('') +
      '<details><summary>How do I measure?</summary><p>' + (u === 'area' ? 'Measure the floor area it should cover, post to post, in feet.' : u === 'face' ? 'Measure the width and height of the wall or opening, in feet.' : u === 'length' ? 'Measure the total running length, in feet.' : 'Pick the size that fits your space; the sizes are in the size chart photo.') + ' Not sure? Choose the drawing option and we check it with you.</p></details>' +
      '<details><summary>When do I pay the rest?</summary><p>Orders with Made to Order ' + fullTxt() + ' are paid in full when you order. Otherwise you pay ' + PCT + '% now. The rest' + (inst ? ' and the installation charge are' : ' is') + ' paid when it is ready, before it is dispatched: we email you the link.</p></details>' +
      '<details><summary>Can I cancel or return it?</summary><p>It is made for you, so it can’t be cancelled once production starts or returned for a change of mind. A defect or damage in delivery is fixed by the maker.</p></details>' +
      (inst && !instReq ? '<details><summary>Can I install it myself?</summary><p>Yes. Without installation, fixing is yours: a fixing guide comes with it.</p></details>' : '') +
      '</section></div>';
    paint();
    if (u === 'cabin') mount3d();   // 159
  }

  // ------------------------------------------------------------ 185: installation from the server — installer rate + travel + stay + lifting
  // (installer rates are private, so the store asks mto_quote; the local price() still gives the design price instantly)
  var RQ = {};
  function rqKey(id, o) { return id + '|' + JSON.stringify([o.l, o.w, o.h, o.n, o.size, o.material, o.colour, o.groups, o.addons, o.layout || null, o.pin, !!o.install, !!o.lift, +o.floor || 0, o.lift_type || 'none', o.lift_w || '', o.lift_h || '', o.lift_d || '', o.lift_by || '']); }
  function siteOn(m, o) { return /^\d{6}$/.test(o.pin || '') && ((m.install && m.install.offered && (o.install || m.install.required)) || (+o.floor > 0 && !!o.lift)); }
  function rqOpts(o) { var r = {}, k; for (k in o) if (o[k] !== undefined && o[k] !== '') r[k] = o[k]; r.floor = +o.floor || 0; return r; }
  function fetchRQ(id, o, key) {
    var x = PRODS[id], call = window._supaRpc;
    if (!x || !x.pid || !call) { RQ[key] = false; return; }
    call('mto_quote', { p_product: x.pid, p_opts: rqOpts(o) }).then(function (r) { RQ[key] = r || false; }, function () { RQ[key] = false; })
      .then(function () { try { if (S && S.id === id) paint(); mRepaint(id); } catch (e) {} });
  }
  function priceR(id, m, o, pct) {
    var q = price(m, o, pct); if (!q.ok || !siteOn(m, o)) return q;
    var key = rqKey(id, o), r = RQ[key];
    if (r === undefined) { RQ[key] = null; fetchRQ(id, o, key); }
    if (r === false) return q;   // no server (preview): the design's own city price
    if (!r) { q.install = Object.assign({}, q.install || {}, { pending: true }); return q; }
    if (!r.ok) return r;
    q.install = r.install; q.install_fee = r.install_fee; q.total = r.total; q.before_dispatch = r.before_dispatch; return q;
  }
  // the installation / lifting rows of the summary (cls = row class: 'rw' on the design page, 'r' at checkout)
  function instRows(q, cls) {
    var i = q.install || {}, pt = i.parts, R = function (a, b, st) { return '<div class="' + cls + '"' + (st ? ' style="' + st + '"' : '') + '><span>' + a + '</span><span>' + b + '</span></div>'; };
    if (i.pending) return R('Installation', 'Working it out…');
    if (!pt) return i.available ? R('Installation' + (i.city ? ' (' + esc(i.city) + ')' : ''), rs(q.install_fee)) : '';
    if (!pt.available) return R(pt.install ? 'Installation' : 'Lifting', 'Not available here');
    var sm = 'font-size:12.5px;color:#8A8278', h = '';
    if (pt.install) h += R('Installation work' + (pt.region ? ' (' + esc(pt.region) + ')' : ''), rs(pt.work));
    if (pt.travel && pt.travel.amount) { h += R('Team travel & stay', rs(pt.travel.amount)); h += (pt.travel.lines || []).map(function (l) { return R('· ' + esc(l.name), rs(l.amount), sm); }).join(''); }
    if (pt.lifting) { var lf = pt.lifting, how = { lift: 'fits your lift', labour: 'by labour', hydra: 'by hydra', chain: 'by chain pulley' }[lf.method] || lf.method;
      h += R('Lifting to floor ' + lf.floor + ' (' + how + ')', lf.amount ? rs(lf.amount) : 'Free');
      if ((lf.outside || []).length) h += R('· Outside the lift: ' + esc(lf.outside.join(', ')), '', sm); }
    if ((pt.to_confirm || []).length) h += R('Our team confirms: ' + esc(pt.to_confirm.join(', ')), '', sm);
    return h;
  }

  function paint() {
    var x = PRODS[S.id], m = x.cz, o = S.o; o.zone = zoneOf(m.ships_from, o.pin); var q = priceR(S.id, m, o, PCT), el = document.getElementById('mtoSum'), it = document.getElementById('mtoInstTxt');
    if (CU.open) cuPrice(q); if (S.lkChild) return;
    if (!mtoOk() && m.unit !== 'cabin') { if (el) el.innerHTML = S.pdp ? '' : lockHTML(x); if (S.pdp) ctaPaint(null); return; }   // 172
    if (q.ok && m.unit !== 'cabin') logPrice(S.id, o, q);
    if (S.pdp) { if (m.unit === 'cabin' && S.wz) cbBar(q); else ctaPaint(q); }
    if (it) it.textContent = !/^\d{6}$/.test(o.pin) ? 'Enter your pincode to see the installation charge' : q.ok && q.install ? (q.install.available ? q.install.city + ': ' + rs(q.install.fee) : 'Not available at this pincode yet: delivery only, with a fixing guide') : '';
    if (!el) return;
    if (!q.ok) { el.innerHTML = '<p class="mto-err" style="margin:0">' + esc(q.error) + '</p>' + (S.prop ? '' : '<button class="mto-go" type="button" disabled>Enter your size</button>'); if (S.prop) propCta(q); return; }
    var ins = o.install && q.install && q.install.available;
    var needOk = !o.drawing && !o.size_ok, closed = x.oo === false, needPin = q.delivery && q.delivery.fee == null;
    if (m.unit === 'cabin') {   // 156
      el.innerHTML = q.addons.filter(function (a) { return a.name !== 'Layout'; }).map(function (a) { return a.amount ? '<div class="rw"><span>' + esc(a.name) + '</span><span>' + rs(a.amount) + '</span></div>' : '<div class="rw" style="font-size:12.5px"><span>' + esc(a.name) + '</span><span></span></div>'; }).join('') +
        (q.install && (q.install.available || q.install.pending) ? instRows(q, 'rw') : '<div class="rw"><span>Installation + transport</span><span>' + (/^\d{6}$/.test(o.pin) ? 'Not available' : 'Enter your pincode') + '</span></div>') +
        '<div class="rw tt"><span>Total</span><span>' + rs(q.total) + '</span></div>' +
        (fullPay(q.total) ? '<div class="mto-pay"><div>Pay now (in full)<b>' + rs(q.total) + '</b></div><div>Later<b>Nothing</b></div></div><p class="mto-note" style="margin:4px 0 0;font-size:12px;color:#7A7268">Made to Order ' + fullTxt() + ' is paid in full when you order.</p>' : '<div class="mto-pay"><div>Pay now (' + PCT + '%)<b>' + rs(q.pay_now) + '</b></div><div>Later (dispatch + delivery)<b>' + rs(q.before_dispatch) + '</b></div></div>') +
        (S.prop ? '' : '<button class="mto-go" type="button" data-act="order"' + (closed || !q.install || !q.install.available ? ' disabled' : '') + '>' + (closed ? 'Orders open soon' : !(q.install && q.install.available) ? 'Enter your pincode' : 'Order now · pay ' + rs(q.pay_now)) + '</button>' + addBtn(closed || !q.install || !q.install.available));
      if (S.prop) propCta(q);
      return;
    }
    el.innerHTML = '<div class="rw"><span>' + (m.unit === 'fixed' ? esc(q.size) + (q.rate || arr(m.materials).length > 1 ? ' + ' + esc(q.material) : '') : m.unit === 'seat' ? q.qty + '-seat bench' : q.panels ? q.panels.width + ' ft × ' + esc(o.h) + ' ft high, ' + esc(q.material) : q.qty + ' ' + UW(m.unit) + ' × ' + rs(q.rate)) + (q.min_charge_used ? ' (minimum)' : '') + '</span><span>' + rs(q.base) + '</span></div>' +
      (q.panels ? '<div class="rw" style="font-size:12.5px;color:#6A6258"><span>' + esc(panelsText(q.panels)) + '</span><span></span></div>' : '') +
      q.addons.map(function (a) { return '<div class="rw"><span>' + esc(a.name) + '</span><span>' + (a.amount ? rs(a.amount) : 'Included') + '</span></div>'; }).join('') +
      (ins || (q.install && q.install.pending) ? instRows(q, 'rw') : '') +
      '<div class="rw"><span>Delivery</span><span>' + (!q.delivery ? 'Included' : q.delivery.fee == null ? 'Enter your pincode' : rs(q.delivery_fee)) + '</span></div>' +
      '<div class="rw tt"><span>Total</span><span>' + rs(q.total) + '</span></div>' +
      (fullPay(q.total) ? '<div class="mto-pay"><div>Pay now (in full)<b>' + rs(q.total) + '</b></div><div>Later<b>Nothing</b></div></div><p class="mto-note" style="margin:4px 0 0;font-size:12px;color:#7A7268">Made to Order ' + fullTxt() + ' is paid in full when you order.</p>' : '<div class="mto-pay"><div>Pay now (' + PCT + '%)<b>' + rs(q.pay_now) + '</b></div><div>Before dispatch' + (ins ? ' (rest + installation)' : '') + '<b>' + rs(q.before_dispatch) + '</b></div></div>') +
      (o.install && q.install && !q.install.available && /^\d{6}$/.test(o.pin) ? '<p class="mto-err" style="margin:10px 0 0">Installation isn’t available at ' + esc(o.pin) + ' yet: untick it to order without.</p>' : '') +
      (S.prop ? '' : '<button class="mto-go" type="button" data-act="order"' + (needOk || closed || needPin || (o.install && q.install && !q.install.available) ? ' disabled' : '') + '>' + (closed ? 'Orders open soon' : needPin ? 'Enter your pincode' : needOk ? 'Confirm your size above' : 'Order now · pay ' + rs(q.pay_now)) + '</button>' + addBtn(needOk || closed || needPin || (o.install && q.install && !q.install.available)) +
      '<p style="text-align:center;font-size:13px;color:#CFC8BD;margin:10px 0 0">Buying for a project or 5+ pieces? <a style="color:#F2B49C;cursor:pointer" data-act="bulk">Get a bulk quote</a></p>');
    if (S.prop) propCta(q);
  }

  function addBtn(off) {   // 190: keep shopping — the design goes into the cart with ready-to-ship items
    return '<button class="mto-go mto-go2" type="button" data-act="addcart"' + (off ? ' disabled' : '') + ' style="margin-top:8px;background:transparent;border:1.5px solid currentColor">' + (S.editK ? 'Update cart' : 'Add to cart') + '</button>';
  }
  function setDim(key, v) {   // 159: size from − / + or typed, kept inside the limits
    var cz = PRODS[S.id].cz, c = cz.cabin, lay = S.o.layout, lim = c[key] || {}, lo = lay.use ? 4 : Math.max(8, num(lim.min) || 8), hi = num(lim.max) || (key === 'L' ? 40 : 20);
    if (key === 'H') { var hv = Math.max(7, Math.min(11, Math.round(num(v) * 12) / 12)), hs = arr(c.heights); lay.hclear = hv; if (hs.length) lay.height = ((hv > 8.5 + 1e-6 ? hs.filter(function (x) { return /^10/.test(x.name); })[0] : null) || hs[0] || {}).name || lay.height; return; }   /* 355: 7–11 ft; up to 8′ 6″ = standard rate, above = the 10 ft rate (rates for 10–11 ft later) */
    lay[key] = Math.max(lo, Math.min(hi, Math.round((num(v) || lo) * 12) / 12));   /* 394 (owner): feet + inches (the last bay takes the odd inches, like the planner) */
    if (S.wz && !S.wz.custom) wzBuild(c, lay, S.wz); else cbResize(c, lay); arr(lay.places).forEach(function (p) { cbClamp(c, lay, p); }); cbSync(c, lay); S.sel = { side: (S.sel || {}).side || 'front', i: 0 };
  }
  function onInput(e) { var k = e.target.getAttribute('data-k'); if (!k || !S) return; if (k === 'pin') e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6); S.o[k] = e.target.value; paint(); if (document.getElementById('cu3d')) cu3dDraw(); }   // 199b: the 3D follows the size as it is typed
  function onChange(e) {
    var t = e.target, k = t.getAttribute('data-k'); if (!S) return;
    if (t.hasAttribute('data-tsin')) { if (tsInput(t)) draw(); return; }
    var pk = t.getAttribute('data-pick');   // 159 picklists
    if (pk === 'n') { S.o.n = +t.value; return draw(); }
    if (pk === 'size') { S.o.size = t.value; return draw(); }
    if (pk === 'material') { S.o.material = t.value; var mm1 = arr(PRODS[S.id].cz.materials).filter(function (y) { return y.name === t.value; })[0]; S.o.colour = (arr(mm1 && mm1.colours)[0] || {}).name || ''; if (S.o.colour) colPic(S.o.colour); return draw(); }
    if (pk === 'colour') { S.o.colour = t.value; colPic(t.value); return draw(); }
    if (pk === 'drawing') { S.o.drawing = t.value === '1'; return draw(); }
    if (k === 'install' || k === 'size_ok') { S.o[k] = t.checked; var mm = (PRODS[S.id] || {}).cz; if (k === 'install' && mm && mm.install && mm.install.required) S.o.install = true; return paint(); }
    if (t.hasAttribute('data-grp')) { S.o.groups = Object.assign({}, S.o.groups); S.o.groups[t.getAttribute('data-grp')] = t.value; return paint(); }
    if (t.hasAttribute('data-cdimh')) { var hs3 = String(t.value || '').replace(/[″"]/g, ' ').replace(/[′']/g, ' ').trim().split(/[^0-9.]+/).filter(Boolean).map(Number); if (hs3.length) setDim('H', hs3.length > 1 ? hs3[0] + hs3[1] / 12 : hs3[0]); return draw(); }   /* 357: 8' 6", 8 6 or 8.5 */
    if (t.hasAttribute('data-cdimfi')) { var fz = String(t.value || '').replace(/[″"]/g, ' ').replace(/[′']/g, ' ').trim().split(/[^0-9.]+/).filter(Boolean).map(Number); if (fz.length) setDim(t.getAttribute('data-cdimfi'), fz.length > 1 ? fz[0] + fz[1] / 12 : fz[0]); return draw(); }   /* 394 */
    if (t.hasAttribute('data-cdim')) { setDim(t.getAttribute('data-cdim'), Math.round(+t.value || 0)); return draw(); }   // 156
    if (t.hasAttribute('data-wzfull')) { S.o.layout.full_doors = t.checked; return draw(); }   // 159
    if (t.hasAttribute('data-wzgon')) { S.o.layout.gutter = t.checked ? (S.o.layout.gutter && SIDES.indexOf(S.o.layout.gutter) >= 0 ? S.o.layout.gutter : 'back') : null; return draw(); }
    if (t.hasAttribute('data-wztog')) { var czw = PRODS[S.id].cz.cabin, tk = t.getAttribute('data-wztog'), IS4 = cbIns(S.o.layout);   // 158
      if (tk === 'istaff') { IS4.staff = t.checked; S.wz.rooms = t.checked; arr(S.o.layout.places).forEach(function (p) { if (!t.checked && p._staff) delete p._staff; }); if (!t.checked) S.o.layout.places = arr(S.o.layout.places).filter(function (p) { return ['ppart', 'gpart', 'fpart', 'pdoor', 'gdoorp'].indexOf(p.key) < 0; }); wzBuild(czw, S.o.layout, S.wz); return draw(); }   /* 365 */
      if (tk === 'istore') { IS4.store.on = t.checked; wzBuild(czw, S.o.layout, S.wz); return draw(); }   /* 366 */
      if (tk === 'ipart') { var LP = S.o.layout;   /* 384: partition walls on / off */
        if (t.checked) { if (!cbParts(LP).length) cbPartClick(czw, LP, 'add'); }
        else { var pids = cbParts(LP).map(function (q) { return cbPid(q[0]); }); LP.places = arr(LP.places).filter(function (p) { return !(/part$/.test(p.key) && !p._staff) && !(cbIsPD(p) && pids.indexOf(p.hp) >= 0); }); S.psel = null; cbSync(czw, LP); }
        return draw(); }
      if (tk === 'icurt') IS4.curt.on = t.checked; else if (tk === 'ifurn') IS4.furn.on = t.checked; else if (tk === 'iwfit') IS4.wfit = Object.assign({}, IS4.wfit, { on: t.checked }); else if (tk === 'iwall') IS4.walls.on = t.checked; else { S.wz[tk] = t.checked; if (tk === 'wash') return cbInsApply(czw, S.o.layout, S.wz), draw(); }   /* 364 */
      if (tk !== 'ifurn' && tk !== 'iwfit' && tk !== 'iwall' && tk !== 'icurt') wzBuild(czw, S.o.layout, S.wz); return draw(); }
    if (t.hasAttribute('data-wzip')) { var czi = PRODS[S.id].cz.cabin; S.o.layout.ip75 = t.checked; arr(S.o.layout.places).forEach(function (p) { cbClamp(czi, S.o.layout, p); }); cbSync(czi, S.o.layout); return draw(); }   /* 327 */
    if (t.hasAttribute('data-wzup')) { var czu = PRODS[S.id].cz.cabin, lu = arr(czu[{ height: 'heights', glass: 'glasses', panel: 'panels' }[t.getAttribute('data-wzup')]]); S.o.layout[t.getAttribute('data-wzup')] = lu[t.checked ? 1 : 0].name; arr(S.o.layout.places).forEach(function (p) { cbClamp(czu, S.o.layout, p); }); cbSync(czu, S.o.layout); return draw(); }
    if (t.hasAttribute('data-citc')) { S.o.layout.items = Object.assign({}, S.o.layout.items); S.o.layout.items[t.getAttribute('data-citc')] = t.checked ? 1 : 0; return draw(); }
    if (k === 'h') { S.o.h = t.value; return paint(); }
    if (t.hasAttribute('data-mat')) { S.o.material = t.getAttribute('data-mat'); S.o.colour = ''; var mm2 = arr(PRODS[S.id].cz.materials).filter(function (y) { return y.name === S.o.material; })[0], c2 = arr(mm2 && mm2.colours)[0]; if (c2 && c2.img) { S.o.colour = c2.name; colPic(c2.name); } return draw(); }
    if (t.hasAttribute('data-drw')) { S.o.drawing = t.getAttribute('data-drw') === '1'; return draw(); }
    if (t.hasAttribute('data-add')) { var n = t.getAttribute('data-add'); S.o.addons = S.o.addons.filter(function (a) { return a !== n; }); if (t.checked) S.o.addons.push(n); return paint(); }
  }
  function onClick(e) {
    var lt = e.target.closest && e.target.closest('[data-lko],[data-lkr],[data-lkn],[data-lks],[data-lke]'); if (lt && S && !S.lkChild && lookClick(lt)) return;   // 299: Complete the look in the cabin studio
    var t = e.target.closest('[data-act],[data-size],[data-col],[data-img],[data-open],[data-n],[data-bay],[data-bk],[data-cch],[data-cit],[data-pl],[data-dragpl],[data-pact],[data-wzgo],[data-wzadv],[data-wzside],[data-wztab],[data-wzsame],[data-wp],[data-wzpiece],[data-wzsize],[data-wzglass],[data-wzgs],[data-wzent],[data-wzroof],[data-wzw],[data-wzdo],[data-wzdt],[data-wzpos],[data-wzwn],[data-wzwm],[data-wzwz],[data-wzsp],[data-wzlv],[data-wzfd],[data-cbw],[data-wzdoor],[data-wzdside],[data-wzwin],[data-cchk],[data-wzv],[data-cstep],[data-wztrk],[data-wzpj],[data-wzpd],[data-wzpt],[data-wzpu],[data-wzpf],[data-wzgut],[data-wztpl],[data-ts],[data-wzmadd],[data-wzmd],[data-wzms],[data-wzmx],[data-wzdl],[data-wzws],[data-wzwf],[data-wzsh],[data-wzshall],[data-cbpar],[data-cbin],[data-cbuse],[data-cbsolar],[data-cbpt]'); if (!t || !S) return;
    if (t.hasAttribute('data-ts')) { if (tsClick(t)) draw(); return; }
    var cz0 = (PRODS[S.id] || {}).cz;   // 156: cabin builder
    if (t.getAttribute && t.getAttribute('data-dragged')) { t.removeAttribute('data-dragged'); return; }
    if (cz0 && cz0.unit === 'cabin' && S.wz && wzClick(t)) return draw();   // 158
    if (t.hasAttribute('data-pl')) { S.psel = +t.getAttribute('data-pl'); return draw(); }   // 157
    if (t.hasAttribute('data-dragpl')) { S.psel = cbAdd(cz0.cabin, S.o.layout, t.getAttribute('data-dragpl')); return draw(); }
    if (t.hasAttribute('data-pact')) { var pa = t.getAttribute('data-pact'), lay0 = S.o.layout, pl0 = arr(lay0.places)[S.psel];
      if (pa === 'done' || !pl0) S.psel = null;
      else if (pa === 'del') { lay0.places = lay0.places.filter(function (z, zi) { return zi !== S.psel; }); S.psel = null; }
      else if (pa === 'rot') { pl0.rot = pl0.rot === 90 ? 0 : 90; cbClamp(cz0.cabin, lay0, pl0); }
      else { pl0.len = Math.max(1, (num(pl0.len) || 1) + (pa === 'more' ? 1 : -1)); cbClamp(cz0.cabin, lay0, pl0); }
      cbSync(cz0.cabin, lay0); return draw(); }
    if (t.hasAttribute('data-bay')) { var bp = t.getAttribute('data-bay').split(':'); S.sel = { side: bp[0], i: +bp[1] }; return draw(); }
    if (t.hasAttribute('data-bk')) { var ks0 = S.o.layout.walls[S.sel.side], h0 = cbHead(ks0, Math.min(S.sel.i, ks0.length - 1)), nk = t.getAttribute('data-bk'); if (cbSet(cz0.cabin, S.o.layout, S.sel.side, h0, nk)) S.sel.i = Math.max(0, Math.min(h0, ks0.length - cbSpan(cz0.cabin, nk))); return draw(); }
    if (t.hasAttribute('data-cch')) { S.o.layout[t.getAttribute('data-cch')] = t.getAttribute('data-v'); return draw(); }
    if (t.hasAttribute('data-cit')) { var ik = t.getAttribute('data-cit'), itd = arr(cz0.cabin.items).filter(function (z) { return z.key === ik; })[0]; S.o.layout.items = Object.assign({}, S.o.layout.items); S.o.layout.items[ik] = Math.max(0, Math.min(num(itd && itd.max) || 100, (num(S.o.layout.items[ik]) || 0) + (+t.getAttribute('data-d')))); return draw(); }
    if (t.hasAttribute('data-n')) { S.o.n = +t.getAttribute('data-n'); return draw(); }
    if (t.hasAttribute('data-size')) { S.o.size = t.getAttribute('data-size'); return draw(); }
    if (t.hasAttribute('data-col')) { var c = t.getAttribute('data-col'); S.o.colour = S.o.colour === c ? '' : c; if (S.o.colour) colPic(c); return draw(); }
    if (t.hasAttribute('data-img')) { S.img = +t.getAttribute('data-img'); return draw(); }
    if (t.hasAttribute('data-open')) { return window.mtoOpen(t.getAttribute('data-open')); }
    var a = t.getAttribute('data-act'); if (a === 'unlock') return window.mtoUnlock(S.id);   // 172
    if (a === 'pg3') return dsGate(function () { window.pg3Open(true); });   // 250: your saved designs first
    if (a === 'cu') return dsGate(function () { window.cuOpen(true); });   // 198
    if (a === 'cab') return dsGate(function () { window.cbStudio(true); });
    if (a === 'close') { if (history.state && history.state.v === 'modal') return history.back(); return window.mtoClose(); }
    if (a === 'bulk') { window.mtoClose(); try { if (window.openBulk) return openBulk(S.id); } catch (er) {} return toast('Write to us on WhatsApp for a bulk quote'); }
    if (a === 'order') return order();
    if (a === 'addcart') return addM(false);   // 190
  }

  // ------------------------------------------------------------ 190: Made to Order designs in the cart, with ready-to-ship items — one order, one payment
  // Each design keeps its own size / options (MC, localStorage outrr_mcart). Site details (floor, lift, lifting) are asked once at checkout (SITE).
  // Pay now = ready-to-ship items in full + PCT% of each design; the rest of the designs + installation before they are dispatched.
  var MK = 'outrr_mcart', SK = 'outrr_msite', MC = [], SITE = {};
  try { MC = JSON.parse(localStorage.getItem(MK) || '[]').filter(function (c) { return c && c.id && c.k && c.o; }); } catch (e) { MC = []; }
  try { SITE = JSON.parse(localStorage.getItem(SK) || '{}') || {}; } catch (e) { SITE = {}; }
  function mSave() { try { localStorage.setItem(MK, JSON.stringify(MC)); localStorage.setItem(SK, JSON.stringify(SITE)); } catch (e) {} }
  function mLive() { return MC.filter(function (c) { return PRODS[c.id] && PRODS[c.id].cz; }); }
  window.mtoCartLines = function () { return MC.slice(); };
  function cfgOf(o) { return { pcs: num(o.pcs) > 1 ? num(o.pcs) : undefined, n: o.n, l: o.l, w: o.w, h: o.h, size: o.size, material: o.material, colour: o.colour, addons: arr(o.addons).slice(), groups: Object.assign({}, o.groups || {}),
    install: !!o.install, drawing: !!o.drawing, size_ok: !!o.size_ok, note: o.note, layout: o.layout ? cbClone(o.layout) : undefined }; }
  function addM(go) {
    var x = PRODS[S.id], q = priceR(S.id, x.cz, S.o, PCT); if (!q.ok) return toast(q.error);
    if (x.oo === false) return toast('Orders for this maker open soon');
    if (!S.o.drawing && !S.o.size_ok && x.cz.drawing !== 'always') return toast('Please confirm your size first');
    var k = S.editK, i = -1; MC.forEach(function (c, j) { if (k && c.k === k) i = j; });
    if (i < 0 && MC.length >= 20) return toast('Up to 20 Made to Order designs in one order');   // 193
    var line = { k: i >= 0 ? k : 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), id: S.id, o: cfgOf(S.o), pin: S.o.pin };
    if (i >= 0) MC[i] = line; else MC.push(line);
    var dk = isPg(S.id) && S.o.deck && i < 0 ? deckLine() : null;   // 193f: the deck under the pergola, as its own Decking line
    if (dk && MC.length < 20) MC.push({ k: 'm' + Date.now().toString(36) + 'dk', id: dk.id, o: cfgOf(dk.o), pin: dk.o.pin });
    S.editK = null; mSave(); try { updBadge(); } catch (e) {}
    try { if (window.otrack) otrack('add_to_cart', { sku: S.id, value: q.total }); } catch (e) {}
    window.mtoClose(); try { if (S.studio) window.cbStudio(null); } catch (e) {}
    if (go) return openCart();
    toast(i >= 0 ? 'Cart updated ✓' : 'Added to cart ✓');
    try { if (S.pdp) paint(); } catch (e) {}
  }
  function order() { addM(true); }
  // 193 "Plan your space": put a whole plan in the cart — [{ id, o }] each priced like a design page; returns { added, skipped: [names] }
  window.mtoCartAddMany = function (lines) {
    var r = { added: 0, skipped: [] };
    arr(lines).forEach(function (l) {
      var x = PRODS[l.id]; if (!x || !x.cz) return r.skipped.push(l.id);
      var o = Object.assign({ pin: lastPin(), addons: [], groups: {}, drawing: x.cz.drawing !== 'no', size_ok: true, note: '' }, l.o || {});
      var q = priceR(l.id, x.cz, o, PCT);
      if (!q.ok || x.oo === false || MC.length >= 20) return r.skipped.push(short(x.n));
      MC.push({ k: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), id: l.id, o: cfgOf(o), pin: o.pin }); r.added++;
      try { if (window.otrack) otrack('add_to_cart', { sku: l.id, value: q.total }); } catch (e) {}
    });
    mSave(); try { updBadge(); } catch (e) {} return r;
  };
  // 193: "Plan your space" sets a cabin's length × width — same as resizing in the studio (walls re-laid, rooms kept inside)
  window.mtoPodLay = function (id, u, L, W, o) {   /* 367: a washroom / storage / staff room pod for the planner — the studio's own rules (cbUseApply), at the plan's size */
    var x = PRODS[id], c = x && x.cz && x.cz.cabin; if (!c || !c.layout) return null; o = o || {};
    var l = cbClone(c.layout); delete l.wing; delete l.cut; l.places = []; l.items = {}; if (l.proj) l.proj = Object.assign({}, l.proj, { sides: c.proj && c.proj.required ? arr(l.proj.sides).slice(0, 1) : [] });
    l.L = Math.round(Math.max(4, num(L) || 6) * 12) / 12; l.W = Math.round(Math.max(4, num(W) || 6) * 12) / 12; cbResize(c, l); var s0 = cbIns(l), w = wzRead(c, l);
    if (o.shower) s0.wash.shower = o.shower; if (o.racks != null) s0.racks = !!o.racks; if (o.bed) s0.sbed = o.bed; if (o.wc != null) s0.swc = !!o.wc; delete l.use;
    cbUseApply(c, l, w, u, false); arr(l.places).forEach(function (p) { cbClamp(c, l, p); }); cbSync(c, l); return l; };
  /* 368 (owner): a porta cabin drawn on the customer's planned CAD layout — its main box L × W, a wing (L / T shape) or a cut corner from its outline,
     and the walls between its rooms as PUF partitions (shape.parts = [{x, y, rot, len}] in the main box's own feet, x along L, y along W from the back) */
  window.mtoCabBBox = function (id, lay) { var x = PRODS[id], c = x && x.cz && x.cz.cabin; return c && lay ? cbBBox(c, lay) : null; };   /* 368: an L / T cabin's whole floor box (main box + wing) */
  window.mtoCabinDraw = function (id, L, W, shape) {
    var r = window.mtoCabinSize(id, null, L, W, true); if (!r || !r.lay) return null; var x = PRODS[id], c = x.cz.cabin, lay = r.lay, bay = num(c.bay) || 4; shape = shape || {};
    if (shape.wing) { var g = shape.wing, n0 = cbN(c, lay, g.side), at = Math.max(0, Math.round(g.u0 / bay)), n = Math.max(2, Math.round((g.u1 - g.u0) / bay)); if (n0 >= 3) { n = Math.min(n, n0 - 1); at = Math.min(at, n0 - n); { var hzW = g.side === 'front' || g.side === 'back', lnW = hzW ? L : W; if (g.u1 >= lnW - bay / 2) { at = Math.max(1, Math.min(n0 - 2, Math.round(g.u0 / bay))); n = n0 - at; } else if (g.u0 <= bay / 2) at = 0; }   /* 377: a wing drawn flush with an end stays flush (the odd-sized last bay goes with it) */ lay.wing = { side: g.side, shape: at > 0 && at + n < n0 ? 'T' : 'L', at: at, n: n, d: Math.round(g.d) }; } }
    if (shape.cut && ['fl', 'fr', 'bl', 'br'].indexOf(shape.cut.corner) >= 0 && cbCutOk(lay, shape.cut.corner)) lay.cut = { corner: shape.cut.corner, ax: Math.round(shape.cut.ax * 12) / 12, bz: Math.round(shape.cut.bz * 12) / 12 };
    cbShapeFix(c, lay); cbWing(c, lay); cbCut(c, lay); cbShapeFix(c, lay);
    var pk = cbItem(c, 'ppart') ? 'ppart' : cbItem(c, 'fpart') ? 'fpart' : cbItem(c, 'gpart') ? 'gpart' : null, TI = cbIT(lay);
    if (pk) arr(shape.parts).forEach(function (q) { if (!(num(q.len) >= 1.5)) return; var pl = { key: pk, x: q.rot === 90 ? q.x - TI / 2 : q.x, y: q.rot === 90 ? q.y : q.y - TI / 2, rot: q.rot === 90 ? 90 : 0, len: num(q.len) }; lay.places = arr(lay.places).concat([pl]); cbClamp(c, lay, pl); });
    cbSync(c, lay); return lay; };
  window.mtoCabinSize = function (id, lay, L, W, big) {
    var x = PRODS[id], c = x && x.cz && x.cz.cabin; if (!c) return null;
    var dv = function (v, d) { v = num(v); return v == null ? d : v; }, lim = { Lmin: Math.max(8, dv(c.L && c.L.min, 8)), Lmax: Math.max(dv(c.L && c.L.max, 40), big ? 80 : 0), Wmin: Math.max(8, dv(c.W && c.W.min, 8)), Wmax: Math.max(dv(c.W && c.W.max, 20), big ? 40 : 0) };   // 268: the planner may go past the catalogue's sizes (priced by our team)
    var l = cbClone(lay && lay.walls ? lay : c.layout || {}); if (!l.walls) return Object.assign({ lay: null }, lim);
    var in12 = function (v) { return Math.round(v * 12) / 12; };   // 269 (owner): sizes to the inch (the last bay takes the odd inches)
    l.L = in12(Math.max(lim.Lmin, Math.min(lim.Lmax, num(L) || num(l.L) || lim.Lmin))); l.W = in12(Math.max(lim.Wmin, Math.min(lim.Wmax, num(W) || num(l.W) || lim.Wmin)));
    cbResize(c, l); arr(l.places).forEach(function (p) { cbClamp(c, l, p); }); cbSync(c, l);
    return Object.assign({ lay: l }, lim);
  };
  // 259 (owner): a cabin side against a wall is solid (no glass / door there, even an all-glass cabin); doors on the sides asked for
  // spec.solid = { side: [[a, e] ft along that side — front / back from the left end, left / right from the front end]] }, spec.doors = [sides]
  /* 314 (owner): cabin studio "Against the parapet" — like the planner (302): the back + left sides rest on the 3 ft parapet (sill 2.4 ft above the
     cabin floor, no door there, no projection there; an all-glass cabin = one long glass run). Away = as before. Runs on every draw, after any change. */
  function cbParFix(m, o) {
    var lay = o.layout; if (!lay || !lay.walls || !DS_SOLO || !S.studio || S.site || S.fromPlan != null) return; var PS = ['back', 'left'];
    if (lay.use === 'wash') { var tf = arr(m.cabin && m.cabin.floors).filter(function (x) { return /client/i.test(x.name); })[0] || arr(m.cabin && m.cabin.floors)[0]; if (tf) lay.floor = tf.name; }   /* 368: a washroom pod is tiled with its fittings */
    else if (!lay.floor || (/client/i.test(lay.floor) && !o._flU)) { var vf = arr(m.cabin && m.cabin.floors).filter(function (x) { return /vinyl|wood|plank/i.test(x.name); })[0]; if (vf) lay.floor = vf.name; }   /* 365 (owner): wood-look floor by default */
    var c0p = m.cabin, rc = function (l2) { arr(l2.places).forEach(function (p) { cbClamp(c0p, l2, p); }); cbSync(c0p, l2); };
    if (!o.cpar) { var had = !!lay.onPar; if (lay.sill) delete lay.sill; if (lay.wide) delete lay.wide; if (had) { delete lay.onPar; rc(lay); } return; }
    var pj = lay.proj && arr(lay.proj.sides); if (pj && pj.some(function (sd) { return PS.indexOf(sd) >= 0; })) { var ns = pj.filter(function (sd) { return PS.indexOf(sd) < 0; }); if (!ns.length && m.cabin.proj && m.cabin.proj.required) ns = ['front']; lay.proj = Object.assign({}, lay.proj, { sides: ns }); }
    var ga = (S.wz && S.wz.glass === 'all') || /GLASS/.test(S.id), l = window.mtoCabinFix(S.id, lay, { nodoor: PS, sill: { back: 2.4, left: 2.4 }, wide: ga ? PS : null }); if (l) o.layout = l; o.layout.onPar = PS.slice(); rc(o.layout);   /* 328 / 329: back / left walls at the parapet's inner edge, touching it (2D + 3D) */
  }
  window.mtoCabinFix = function (id, lay, spec) {
    var x = PRODS[id], c = x && x.cz && x.cz.cabin; if (!c || !lay || !lay.walls) return null; var l = cbClone(lay), bay = num(c.bay) || 4;
    var sol = cbBay(c, 'puf') ? 'puf' : (arr(c.bays).filter(function (b) { return b.solid && !b.door; })[0] || arr(c.bays).filter(function (b) { return !b.door; })[0] || {}).key; if (!sol) return null;   // 302: an all-glass cabin has no solid bay — its glass stands in (it used to return nothing, so no wide run / parapet sill)
    var solid = (spec && spec.solid) || {}, inS = function (sd, a, e) { return arr(solid[sd]).some(function (r) { return Math.min(e, r[1]) - Math.max(a, r[0]) > 0.3; }); };
    var dk = null; SIDES.forEach(function (sd) { arr(l.walls[sd]).forEach(function (k) { var b = cbBay(c, k); if (!dk && b && b.door) dk = k; }); }); if (!dk) dk = cbBay(c, 'gdoor') ? 'gdoor' : 'door';
    var hasDoor = function (sd) { return arr(l.walls[sd]).some(function (k) { var b = cbBay(c, k); return b && b.door; }); };
    var nd = arr(spec && spec.nodoor);   // 302 (owner): a side standing on the parapet takes no door — a door there would open onto the parapet
    nd.forEach(function (sd) { var ks = arr(l.walls[sd]), i = 0; while (i < ks.length) { var b = cbBay(c, ks[i]), sp = cbSpan(c, ks[i]); if (b && b.door) { cbSet(c, l, sd, i, b.glass && cbBay(c, 'glass') ? 'glass' : sol); ks = l.walls[sd]; continue; } i += sp; } });
    arr(spec && spec.doors).forEach(function (sd) { if (!l.walls[sd] || hasDoor(sd) || nd.indexOf(sd) >= 0) return; var n = cbN(c, l, sd), len = cbLen(c, l, sd), sp = cbSpan(c, dk), best = null;
      for (var i = 0; i + sp <= n; i++) { if (inS(sd, i * bay, Math.min((i + sp) * bay, len)) || arr(l.walls[sd]).slice(i, i + sp).some(function (z) { return z === 'open' || z === 'cutx'; }) || cbCutHit(c, l, sd, i, sp)) continue; var m = Math.abs((i + sp / 2) * bay - len / 2); if (!best || m < best[1]) best = [i, m]; }
      if (best) cbSet(c, l, sd, best[0], dk); });
    SIDES.forEach(function (sd) { var ks = arr(l.walls[sd]), len = cbLen(c, l, sd), i = 0;
      while (i < ks.length) { var k = ks[i], b = cbBay(c, k), sp = cbSpan(c, k); if (k !== sol && k !== '-' && k !== 'open' && k !== 'cutx' && b && (b.glass || b.door || !b.solid || /window|vent/.test(k)) && inS(sd, i * bay, Math.min((i + sp) * bay, len))) { cbSet(c, l, sd, i, sol); ks = l.walls[sd]; continue; } i += sp; } });
    if (!SIDES.some(hasDoor)) { var fs = SIDES.filter(function (sd) { return nd.indexOf(sd) < 0; }).sort(function (p, q) { return arr(solid[p]).length - arr(solid[q]).length; }); for (var s2 = 0; s2 < fs.length && !SIDES.some(hasDoor); s2++) { var sd = fs[s2], n2 = cbN(c, l, sd), len2 = cbLen(c, l, sd), sp2 = cbSpan(c, dk);
      for (var j = Math.max(0, Math.floor((n2 - sp2) / 2)), t2 = 0; t2 < n2; t2++) { var jj = (j + t2) % n2; if (jj + sp2 <= n2 && !inS(sd, jj * bay, Math.min((jj + sp2) * bay, len2)) && !arr(l.walls[sd]).slice(jj, jj + sp2).some(function (z) { return z === 'open' || z === 'cutx'; }) && !cbCutHit(c, l, sd, jj, sp2)) { cbSet(c, l, sd, jj, dk); break; } } } }
    // 268 (owner): "mostly glass" — the sides asked for in glass, the others solid with 4–6 ft windows where they face the parapet; a door into a cabin joined on
    if (spec && spec.glass) SIDES.forEach(function (sd) { var ks = arr(l.walls[sd]), i = 0; if (!ks.length) return; var gl = spec.glass.indexOf(sd) >= 0, len = cbLen(c, l, sd);
      while (i < ks.length) { var k = ks[i], b = cbBay(c, k), sp = cbSpan(c, k); if (b && !b.door && k !== '-' && k !== 'open' && k !== 'cutx' && !inS(sd, i * bay, Math.min((i + sp) * bay, len))) { var to = gl ? 'glass' : 'puf'; if (k !== to && cbBay(c, to)) { cbSet(c, l, sd, i, to); ks = l.walls[sd]; } } i += sp; }
      if (!gl && arr(spec.win).indexOf(sd) >= 0 && cbBay(c, 'window')) { var n = cbN(c, l, sd), want = len >= 16 ? 2 : 1, put = 0; [Math.floor((n - 1) / 2), Math.floor(n / 4), Math.floor(3 * n / 4)].forEach(function (j) { if (put >= want || j < 0 || j >= n) return; var k2 = arr(l.walls[sd])[j], b2 = cbBay(c, k2); if (k2 === 'puf' && !inS(sd, j * bay, Math.min((j + 1) * bay, len))) { cbSet(c, l, sd, j, 'window'); put++; } }); } });
    if (spec && spec.wide) l.wide = spec.wide.slice(); else delete l.wide;
    if (spec && spec.sill && Object.keys(spec.sill).length) l.sill = JSON.parse(JSON.stringify(spec.sill)); else delete l.sill;   // 302: sides resting on the parapet — the wall / glass starts at the parapet top   // 269: all-glass sides facing the parapet — one long glass run, MS posts every ~10 ft
    arr(spec && spec.join).forEach(function (sd) { if (!l.walls[sd]) return; var n = cbN(c, l, sd), j = Math.max(0, Math.floor((n - 1) / 2)), k3 = cbBay(c, 'door') ? 'door' : dk; if (cbSpan(c, k3) <= n) cbSet(c, l, sd, Math.min(j, n - cbSpan(c, k3)), k3); });
    try { cbSync(c, l); } catch (e) {} return l;
  };
  // 193: from a cabin studio / pergola designer into "Plan your space" with this design (and the studio's terrace) already on it
  // 193g: designers ↔ planner. Rotation: the studio turns the cabin / pergola by +rot on the plot, the planner by −rot.
  function planRot(r) { return (360 - (num(r) || 0)) % 360; }
  function siteOut(t) { if (!t) return null; var v = JSON.parse(JSON.stringify(t)); ['cx', 'cz', 'rot', 'clash', 'place', 'whole'].forEach(function (k) { delete v[k]; }); return v; }
  function planItem() {   // this design as a planner item, where it stands on the studio's terrace
    var x = PRODS[S.id], m = x.cz, t = S.site, ter = t && t.kind === 'terrace', it;
    if (m.unit === 'cabin') { var lay = S.o.layout || {}, bb = cbBBox(m.cabin, lay); it = { cat: 'cabin', sku: S.id, pick: S.id, lsku: S.id, layout: cbClone(lay), cfg: cfgOf(S.o), cfgId: S.id, label: short(x.n), w: (bb.x1 - bb.x0) + 1.2, d: (bb.y1 - bb.y0) + 1.2, h: 10, rot: ter ? planRot(t.rot) : 0 };
      if (ter) { var F = tsFoot(t, lay); it.bcx = t.cx + F.L / 2; it.bcz = t.cz + F.W / 2; } }   // the planner centres it there (its plinth / projections around)
    else { var q = pgOpts(); it = { cat: 'pergola', pick: S.id, cfg: cfgOf(S.o), cfgId: S.id, label: short(x.n), w: q.l, d: q.w, h: parseFloat(q.height) || 8, deck: !!S.o.deck, rot: ter ? planRot(t.rot) : 0, hAuto: false, deckAuto: false };
      if (ter) { it.x = t.cx; it.z = t.cz; } }
    return it;
  }
  window.cbSpace = function () {   /* 355 (owner): See it in my space — from every cabin studio step */
    if (!S || !S.o || !window.mtoSpaceAsk || !window.outrrPlan) return toast('The planner is loading — try again in a moment');
    var it = planItem(); delete it.bcx; delete it.bcz; delete it.x; delete it.z; it.rot = 0;
    try { if (window.otrack) otrack('customise_start', { sku: S.id, ref: 'space' }); } catch (e) {}
    try { if (S.studio) window.cbStudio(null); } catch (e) {} try { window.mtoClose(); } catch (e) {}
    window.mtoSpaceAsk('cabin', async function (r) {
      var seed = { items: [it] };
      if (r.plan) { if (!r.plan.local) { try { var g = await authRpc('plan_get', { p_id: r.plan.id }); if (g && g.site) localStorage.setItem('outrr_plan', JSON.stringify({ v: 1, step: 1, site: g.site, items: arr(g.items), pid: g.id, pname: g.name, source: g.source || 'planner', su: (g.setup || {}).su || null, bsel: (g.setup || {}).bsel || null, ctabs: (g.setup || {}).ctabs || [] })); } catch (e) {} } }
      else { seed.fresh = true; seed.kind = r.kind; if (r.site) seed.site = r.site; }
      window.outrrPlan(seed);
    });
  };
  window.mtoPlanFrom = function () {
    if (!S || !PRODS[S.id] || !window.outrrPlan) return; var t = S.site, seed = { item: planItem(), site: t && t.kind === 'terrace' ? siteOut(t) : t && t.kind === 'ground' ? { kind: 'ground' } : null, fresh: S.proj === 'new' };   // 16: "another project" starts a new plan (the old one stays in the account)
    if (S.pl && S.plFor === S.id && arOthers(S.pl).length && t && t.kind === 'terrace') { var p0 = arSync(); try { localStorage.setItem('outrr_plan', JSON.stringify({ v: 1, step: 1, site: p0.site, items: arOthers(p0), pid: null, pname: '', source: isPg(S.id) ? 'pergola' : 'cabin' })); } catch (e) {} seed.site = p0.site; seed.reload = true; S.pl = null; }   // 193j: the things already put around it go along
    try { window.mtoClose(); } catch (e) {} try { if (S.studio) window.cbStudio(null); } catch (e) {} try { window.pg3Open(false); } catch (e) {} try { window.mtoProposal(false); } catch (e) {}
    if (seed.fresh) S.proj = 'same';
    window.outrrPlan(seed);
  };
  // from the planner: open this cabin / pergola's designer on the plan's terrace, where it stands; "Save to my plan" brings it back
  window.mtoStudio = function (k) {   // 232: bottom nav "Design studio" → a porta cabin / pergola designer (space first), straight from anywhere
    var ids = Object.keys(PRODS || {}).filter(function (id) { var x = PRODS[id]; return x && x.cz && (k === 'cabin' ? x.cz.unit === 'cabin' : isPg(id)); });
    var id = (k === 'cabin' ? ids.filter(function (z) { return /PORTA/i.test(z + ' ' + (PRODS[z].n || '')); })[0] : ids.filter(function (z) { return z === 'MTO-PG-TW'; })[0]) || ids[0]; if (!id) return false;
    try { openProduct(id); } catch (e) { return false; }
    var n = 0; (function wait() { if (!S || S.id !== id || !S.o) { if (n++ < 80) return setTimeout(wait, 100); return; } window.mtoCustomise(); })();
    return true;
  };
  window.mtoFromPlan = function (idx, it, site) {
    var cb9 = it.cat === 'cabin' || !!it.pod, id = cb9 ? it.sku : (it.cfgId || it.pick); if (!id || !PRODS[id]) return false;   /* 368: a washroom / storage / staff room pod opens the cabin studio too */
    try { openProduct(id); } catch (e) { return false; }
    var n = 0; (function wait() { if (!S || S.id !== id || !S.o) { if (n++ < 60) return setTimeout(wait, 100); return; }
      if (it.cfg && it.cfgId === id) { var c = it.cfg; ['material', 'colour', 'h', 'note'].forEach(function (k) { if (c[k] != null) S.o[k] = c[k]; }); S.o.groups = Object.assign({}, S.o.groups, c.groups || {}); S.o.addons = arr(c.addons).slice(); }
      var ter = site && site.kind === 'terrace', t = ter ? JSON.parse(JSON.stringify(site)) : site && site.kind === 'ground' ? { kind: 'ground' } : null;
      if (cb9) { if (it.layout && (it.lsku || it.sku) === id) S.o.layout = cbClone(it.layout);
        if (ter) { t.rot = planRot(it.rot); var F = tsFoot(t, S.o.layout), f = (+it.rot || 0) % 180 ? [it.d, it.w] : [it.w, it.d]; t.cx = Math.round((it.x + f[0] / 2 - F.L / 2) * 2) / 2; t.cz = Math.round((it.z + f[1] / 2 - F.W / 2) * 2) / 2; }
        S.site = null; S.planSite = t; S.fromPlan = idx; S.siteDone = true; S.cbsInit = true; S.planLock = true; try { var cP = PRODS[id].cz.cabin; cbDefaults(cP, S.o.layout); S.wz = wzRead(cP, S.o.layout); } catch (e) {} S.wz.step = 2; S.wz.max = 6; S.wz.adv = false; S.cq = 0; window.cbStudio(true); }   /* 364 (owner): the planner opens the whole cabin customiser after Size — size / shape are set on the plan */
      else if (isPg(id)) { S.o.l = it.w; S.o.w = it.d; S.o.deck = !!it.deck; S.site = null; S.planSite = t; S.fromPlan = idx; S.pgW = false; S.proj = 'same'; window.pg3Open(true); }   /* 416 (owner): the pergola studio itself, like the cabin — not the plan's terrace */
      else { var mz = PRODS[id].cz, o9 = S.o; if (!(it.cfg && it.cfgId === id)) { if (mz.unit === 'area') { o9.l = num(it.w); o9.w = mz.round ? num(it.w) : num(it.d); } else if (mz.unit === 'face') { o9.w = num(it.w); if (num(it.h) > 1) o9.h = num(it.h); } else if (mz.unit === 'length') o9.l = num(it.w); }
        if (isFs(id) && !(it.cfg && it.cfgId === id)) { var run9 = num(it._run) || num(it.w) || 8; o9.n = Math.max(2, Math.round(run9 / 2)); var gs9 = Object.assign({}, o9.groups), op9 = function (gn, re) { var g = arr(mz.groups).filter(function (z) { return z.name === gn; })[0], c = g && arr(g.options).filter(function (z) { return re.test(z.name); })[0]; if (c) gs9[gn] = c.name; };   /* 417: the plan's fixed seating — its run, shape, back and planters */
          op9('Shape', it._shape === 'L' ? /^l/i : it.shape === 'curve' ? /curv/i : /straight/i); if (it.noback) op9('Backrest', /no back/i); if (it.plant) op9('Planter', it.plant === 'both' ? /behind.*ends|both/i : it.plant === 'back' ? /^behind/i : /^at the ends/i); o9.groups = gs9; }
        ['_fw', '_wtr', '_gt', '_m9', '_rl', '_cp', '_scr'].forEach(function (k) { o9[k] = 1; }); S.site = null; S.fromPlan = idx; S.czStg = 0; window.cuOpen(true); }   /* 416: every other element — its own customiser */
      draw(); })();
    return true;
  };
  // 248 (owner): the plan's customise tabs across the top of the designer — Plan (= back, saved) and every other pergola / cabin opened from it
  function ptTabs() { if (!S || S.fromPlan == null) { var o = document.getElementById('mtoPT'); if (o) o.remove(); return; } var plan = null; try { plan = JSON.parse(localStorage.getItem('outrr_plan') || 'null'); } catch (e) {}
    var T = arr(plan && plan.ctabs).filter(function (i) { var it = plan.items[i]; return it && (it.cat === 'pergola' || it.cat === 'cabin' || it.pod); }); if (T.indexOf(S.fromPlan) < 0) T.push(S.fromPlan);
    var nm = function (i) { var it = plan.items[i], same = plan.items.filter(function (o) { return o && o.cat === it.cat && !o.old; }); return (it.pod ? ({ wash: 'Washroom', store: 'Storage room', staff: 'Staff room' })[it.pod] || 'Pod' : it.cat === 'cabin' ? 'Cabin' : it.cat === 'pergola' ? 'Pergola' : it.label || 'Design') + (same.length > 1 ? ' ' + (same.indexOf(it) + 1) : ''); };
    var el = document.getElementById('mtoPT'); if (!el) { el = document.createElement('div'); el.id = 'mtoPT'; document.body.appendChild(el); el.addEventListener('click', function (e) { var b = e.target.closest('[data-pt]'); if (!b) return; var k = b.getAttribute('data-pt'); if (k === 'plan') return window.mtoBackToPlan(); window.mtoSwitchTab(+k); }); }
    var k0 = 'pt' + S.fromPlan; if (el.getAttribute('data-k') === k0) return; el.setAttribute('data-k', k0);   /* 393 (owner): one clear way back — "Your plan › Cabin 1" + Done */
    el.innerHTML = '<span><u>Your plan ›</u> <b>' + esc(nm(S.fromPlan)) + '</b><em> · changes go straight into your plan</em></span><button type="button" data-pt="plan">✓ Done — back to my plan</button>'; }
  window.mtoSwitchTab = function (i) {   // save this one into the plan, then open the other tab's design
    if (!S || S.fromPlan == null || i === S.fromPlan) return; var plan = null; try { plan = JSON.parse(localStorage.getItem('outrr_plan') || 'null'); } catch (e) {} if (!plan || !plan.items || !plan.items[i]) return;
    var idx = S.fromPlan, nu = planItem(), old = plan.items[idx] || {}; nu.lock = old.lock; if (nu.x == null && nu.bcx == null) { nu.x = old.x; nu.z = old.z; } plan.items[idx] = nu; if (S.site && S.site.kind === 'terrace') plan.site = siteOut(S.site); try { localStorage.setItem('outrr_plan', JSON.stringify(plan)); } catch (e) {}
    var it = JSON.parse(JSON.stringify(plan.items[i])); if (it.cat === 'pergola' && !it.cfgId && !it.pick) it.pick = 'MTO-PG-TW'; S.fromPlan = null; try { if (S.studio) window.cbStudio(null); } catch (e) {} try { window.pg3Open(false); } catch (e) {} try { window.cuOpen(false); } catch (e) {} try { window.mtoClose(); } catch (e) {}
    setTimeout(function () { window.mtoFromPlan(i, it, plan.site); }, 50); };
  setInterval(function () { try { ptTabs(); } catch (e) {} }, 700);
  window.mtoBackToPlan = function () {   // write this design back into the plan item it came from, open the planner
    if (!S || S.fromPlan == null || !window.outrrPlan) return; if (cbParkStop()) return; var plan = null; try { plan = JSON.parse(localStorage.getItem('outrr_plan') || 'null'); } catch (e) {}
    if (!plan || !Array.isArray(plan.items)) return; var idx = S.fromPlan, old = plan.items[idx] || {}, gen = !isPg(S.id) && PRODS[S.id].cz.unit !== 'cabin', nu;
    if (gen) { var q8 = priceR(S.id, PRODS[S.id].cz, S.o, PCT); if (!q8.ok && q8.error && !/sign|price/i.test(q8.error)) return toast(q8.error); }
    if (gen || (isPg(S.id) && old.cat === 'pergola')) {   /* 416: a design from its own customiser goes back onto the plan item — its spot, turn, wall and group kept; a new size → made room for (_rsz) */
      var ci = gen ? cuItem().it : planItem(); nu = Object.assign({}, old, { pick: ci.pick, cfgId: ci.cfgId, cfg: ci.cfg, label: ci.label });
      if (ci.wsku) nu.wsku = ci.wsku; if (!gen) { nu.deck = ci.deck; nu.h = ci.h; nu.hAuto = false; nu.deckAuto = false; } else if (ci.shape) nu.shape = ci.shape;
      if (old.cat === 'fbench' && gen) { nu.h = ci.h; ['noback', 'plant'].forEach(function (k) { if (ci[k] != null) nu[k] = ci[k]; else delete nu[k]; }); }   /* 417 */
      if (old.cat === 'fbench' && old.grp) { plan.items.forEach(function (o, j) { if (o && j !== idx && o.grp === old.grp) { o.pick = ci.pick; o.cfgId = ci.cfgId; o.cfg = ci.cfg; o.label = ci.label; o.h = ci.h; } }); }   /* an L: both arms take the design, their sizes stay */
      else if (!old.zone && !old.segs && old.mode == null && !old.on && (Math.abs(num(ci.w) - num(old.w)) > 0.04 || Math.abs(num(ci.d) - num(old.d)) > 0.04)) { nu.w = ci.w; nu.d = ci.d; if (gen) nu.h = ci.h; nu._rsz = true; nu._rsz0 = [old.w, old.d]; }
      else if (old.on && Math.abs(num(ci.w) - num(old.w)) > 0.04) { nu.w = ci.w; if (gen) nu.h = ci.h; nu._rsz = true; nu._rsz0 = [old.w, old.d]; } }
    else nu = planItem();
    nu.lock = old.lock; if (S.site && S.site.kind === 'terrace') plan.site = siteOut(S.site);
    if (nu.x == null && nu.bcx == null) { nu.x = old.x; nu.z = old.z; }
    if (old.pod) { nu.cat = old.cat; nu.pod = old.pod; nu.ex = old.ex; nu.label = old.label; nu._pk = old._pk; nu.podOwn = true; nu.lsku = nu.sku; ['x', 'z', 'w', 'd', 'rot'].forEach(function (k) { if (old[k] != null) nu[k] = old[k]; }); delete nu.bcx; delete nu.bcz;  if (old.layout && nu.layout && (num(old.layout.L) !== num(nu.layout.L) || num(old.layout.W) !== num(nu.layout.W))) nu._rsz = true; }   /* 368: a pod stays a pod, its own design kept */
    if (nu.cat === 'cabin') { nu.layBase = cbClone(nu.layout); nu.custom = true; ['gs', 'ldoors', 'ex', 'exB', 'wallSides', 'hcap', 'fill', 'fillOff', 'joinDoor'].forEach(function (k) { if (old[k] != null && nu[k] == null) nu[k] = old[k]; }); if (old.x != null) { var oL = old.layout || {}, nL = nu.layout || {}; if (oL.L != null && (num(oL.L) !== num(nL.L) || num(oL.W) !== num(nL.W) || JSON.stringify(oL.wing || null) !== JSON.stringify(nL.wing || null) || JSON.stringify(oL.cut || null) !== JSON.stringify(nL.cut || null))) nu._rsz = true; nu.x = old.x; nu.z = old.z; nu.w = old.w; nu.d = old.d; nu.rot = old.rot; delete nu.bcx; delete nu.bcz; } }   /* 397: a new size / shape → the planner makes room for it (_rsz). 364: back where it stood, the full design kept */
    plan.items[idx] = nu; plan.step = 1; try { localStorage.setItem('outrr_plan', JSON.stringify(plan)); } catch (e) {}
    try { var nmT = old.pod ? ({ wash: 'Washroom', store: 'Storage room', staff: 'Staff room', pantry: 'Pantry' })[old.pod] || 'Pod' : nu.cat === 'cabin' ? 'Cabin' : nu.cat === 'pergola' ? 'Pergola' : short(PRODS[S.id].n); window.__plToast = '✓ ' + nmT + ' saved to your plan'; } catch (e) {}   /* 393 */
    S.fromPlan = null; S.planLock = false; try { if (S.studio) window.cbStudio(null); } catch (e) {} try { window.pg3Open(false); } catch (e) {} try { window.cuOpen(false); } catch (e) {} try { window.mtoClose(); } catch (e) {}
    window.outrrPlan({ reload: true });
  };
  // 193j: things around the cabin / pergola in the designers — the planner's own things and rules (planner.js api) on a plan { site, items }; the design itself is the item marked _me
  var AR = { m: null, st: 0 };
  function arLoad() { if (AR.st) return; AR.st = 1; try { new Function('u', 'return import(u)')('/planner.js?v=428').then(function (m) { AR.m = m.api; AR.st = 2; if (S) { draw(); arRe(); } }, function () { AR.st = -1; }); } catch (e) { AR.st = -1; } }
  function arRe() { try { if (S && isPg(S.id)) p3Draw(); else mount3d(); } catch (e) {} }
  function arOn() { return !!(S && S.site && S.site.kind === 'terrace' && S.o && (isPg(S.id) || (S.studio && PRODS[S.id] && PRODS[S.id].cz.unit === 'cabin'))); }
  function arPlan() {
    if (S.pl && S.plFor === S.id) return S.pl; var p = null;
    if (S.fromPlan != null) { try { p = JSON.parse(localStorage.getItem('outrr_plan') || 'null'); } catch (e) {} if (p && Array.isArray(p.items)) { p.items.forEach(function (o) { if (o) delete o._me; }); if (p.items[S.fromPlan]) p.items[S.fromPlan]._me = true; } }
    if (!p || !Array.isArray(p.items)) p = { v: 1, step: 1, items: [] };
    S.pl = p; S.plFor = S.id; p.sel = null; return p;
  }
  function arOthers(p) { return arr(p && p.items).filter(function (o) { return o && !o._me; }); }
  function arSync() {   // the design (where it stands now) and the terrace into the plan; things on it move off
    var p = arPlan(); if (!AR.m || !arOn()) return p;
    arr(S.site.blocks).forEach(function (b) { if (!b.id) b.id = 'b' + Math.random().toString(36).slice(2, 8); });
    p.site = siteOut(S.site); var me = planItem(), i = -1; me._me = true; p.items.forEach(function (o, j) { if (o && o._me) i = j; });
    var sel = p.sel != null ? p.items[p.sel] : null; AR.m.put(p, i, me); p.sel = sel ? p.items.indexOf(sel) : null; if (p.sel < 0) p.sel = null;
    arKeep(p); return p;
  }
  function arKeep(p) {   // opened from the planner: the plan is kept as it changes ("Save to my plan" puts the design back in its place)
    var k = -1; p.items.forEach(function (o, j) { if (o && o._me) k = j; }); if (S.fromPlan != null && k >= 0) S.fromPlan = k;
    if (S.fromPlan != null) try { var p9 = null; try { p9 = JSON.parse(localStorage.getItem('outrr_plan') || 'null'); } catch (e) {} localStorage.setItem('outrr_plan', JSON.stringify(Object.assign({}, p9 || {}, { v: 1, step: p.step || 1, site: p.site, items: p.items, pid: p.pid || null, pname: p.pname || '', source: p.source || '' }))); } catch (e) {}   // 248: keeps the plan's setup answers + tabs
  }
  function arAround() { if (!arOn() || (S.fromPlan == null && !(S.pl && S.plFor === S.id))) return null; if (!AR.m) { arLoad(); return null; } arPlan(); if (!arOthers(S.pl).length) return null; var p = arSync(); return { list: p.items.map(function (o) { return o && !o._me ? o : null; }), sel: p.sel }; }
  function arRects() { return arOthers(S.pl && S.plFor === S.id ? S.pl : null).filter(function (o) { return !o.segs && !o.box && o.mode == null && o.cat !== 'deck'; }).map(function (o) { var f = (+o.rot || 0) % 180 ? [o.d, o.w] : [o.w, o.d]; return { x: +o.x, z: +o.z, w: f[0], d: f[1], label: o.label || o.cat, cat: o.cat }; }); }
  function arDo(fn) { if (!AR.m) return; var p = arSync(); fn(p); arKeep(p); S.arMsg = p.msg || ''; if (!isPg(S.id)) S.whole = true; draw(); arRe(); }
  function arEv(ev) {   // taps / drags on the things in the 3D
    if (!AR.m || !S.pl) return; if (ev.t === 'selitem') return arDo(function (p) { p.sel = p.sel === ev.i ? null : ev.i; p.ask = null; });
    if (ev.t === 'moveitem') return arDo(function (p) { AR.m.move(p, ev.i, ev.x, ev.z); });
  }
  function arClick(k) {
    if (!S) return; if (k === 'open') { if (!isPg(S.id)) { S.whole = true; S.arOpen = true; draw(); var pn = document.querySelector('.cbs-pn,.cbs-o'); if (pn && pn.scrollIntoView) pn.scrollIntoView({ block: 'start' }); } return; }
    if (k === 'plan') return S.fromPlan != null ? window.mtoBackToPlan() : window.mtoPlanFrom();
    if (k === 'close') { S.arOpen = false; if (S.pl) S.pl.sel = null; return draw(); }
    if (!AR.m) return arLoad(); arDo(function (p) { AR.m.act(p, k); });
  }
  function arInput(el) { var k = el.getAttribute('data-arin'), v = parseFloat(el.value); if (!k || !(v > 0) || !AR.m || !S || !S.pl) return; arDo(function (p) { if (p.sel != null) AR.m.size(p, p.sel, k, v); }); }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-ar]'); if (b && !b.disabled) { e.preventDefault(); arClick(b.getAttribute('data-ar')); } });
  document.addEventListener('change', function (e) { if (e.target.getAttribute && e.target.hasAttribute('data-arin')) arInput(e.target); });
  function arUI() {   // the panel: what can go around it, the things placed, the picked one's size / turn / lock / remove
    if (!S || !S.site || S.site.kind !== 'terrace') return '<p class="ts-h">Around it</p><button type="button" class="ar-more" data-ar="plan">🗺️ Plan seating, planters, a bar… around it on your lawn →</button>';
    if (!AR.m) { arLoad(); return '<p class="ts-h">Around it</p><p class="ar-note">' + (AR.st < 0 ? 'Couldn\'t load — try again' : 'Loading…') + '</p>'; }
    var p = arPlan(), skip = isPg(S.id) ? 'pergola' : 'cabin', cats = AR.m.cats(skip), h = '<div class="ar"><p class="ts-h">Around it <span>tap to add · drag on the 3D</span></p>';
    h += '<div class="ar-pal">' + cats.map(function (c) { return '<button type="button" data-ar="add:' + c.k + '"><i>' + c.e + '</i>' + esc(c.t) + '</button>'; }).join('') + '</div>';
    if (p.ask === 'privacy') h += '<div class="ar-ed"><b>Privacy screen — where?</b><div class="ar-row"><button type="button" data-ar="pmode:par">On the parapet</button><button type="button" data-ar="pmode:part">A partition</button><button type="button" data-ar="pmode:tank">Round the tanks</button><button type="button" data-ar="askx">✕</button></div></div>';
    var list = []; p.items.forEach(function (o, j) { if (o && !o._me) list.push([o, j]); });
    if (list.length) h += '<div class="ar-list">' + list.map(function (x) { var c = AR.m.cat(x[0].cat) || {}; return '<button type="button" data-ar="sel:' + x[1] + '" class="' + (p.sel === x[1] ? 'on' : '') + '">' + (c.e || '•') + ' ' + esc(x[0].label || c.t || x[0].cat) + (x[0].lock ? ' 🔒' : '') + '</button>'; }).join('') + '</div>';
    var it = p.sel != null ? p.items[p.sel] : null;
    if (it && !it._me) { var c = AR.m.cat(it.cat) || {}, sz = c.size || 'fixed', att = it.mode === 'par' || it.mode === 'tank' || it.mode === 'ac';
      var row = function (key, lbl, v) { return '<div class="ar-pm"><span>' + lbl + '</span><button type="button" data-ar="rs:' + key + ':-1"' + (it.lock ? ' disabled' : '') + ' aria-label="Smaller">−</button><input type="number" inputmode="decimal" step="0.5" data-arin="' + key + '" value="' + v + '"' + (it.lock ? ' disabled' : '') + '><button type="button" data-ar="rs:' + key + ':1"' + (it.lock ? ' disabled' : '') + ' aria-label="Bigger">+</button><i>ft</i></div>'; };
      h += '<div class="ar-ed"><b>' + (c.e || '') + ' ' + esc(it.label || c.t || it.cat) + '</b>';
      if (!att && /w/.test(sz)) h += row('w', 'Length', it.w); if (!att && sz === 'wd') h += row('d', 'Width', it.d); if (sz === 'wh' || it.cat === 'pergola' || it.mode === 'par' || it.mode === 'tank') h += row('h', 'Height', it.h);
      if (sz === 'fixed' && !att) h += '<p class="ar-note">' + it.w + ' × ' + it.d + ' ft — its real size comes with the design you pick</p>';
      h += '<div class="ar-row">' + (att ? '' : '<button type="button" data-ar="rot"' + (it.lock ? ' disabled' : '') + '>↻ Turn</button>') + '<button type="button" data-ar="lock">' + (it.lock ? '🔓 Unlock' : '🔒 Lock') + '</button><button type="button" data-ar="del">✕ Remove</button><button type="button" data-ar="done">Done</button></div></div>'; }
    if (S.arMsg) h += '<div class="wz-note" style="background:#FFF4E5;border-color:#F1D3A8">' + esc(S.arMsg) + '</div>';
    if (list.length) { var f = null; try { f = AR.m.from(p); } catch (e) {}
      h += '<button type="button" class="ar-more" data-ar="plan">' + list.length + ' thing' + (list.length > 1 ? 's' : '') + ' around it' + (f && f.n ? ' · from ' + rs(f.t) : '') + ' — <b>choose designs &amp; add to cart →</b></button>'; }
    return h + '</div>';
  }
  var AR_CSS = '.ar{margin:14px 0 0}.ar .ts-h span{font-weight:500;color:#8a857c}.ar-pal{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.ar-pal button{border:1px solid #E2D6C4;background:#fff;border-radius:10px;padding:7px 6px;font:600 11.5px inherit;font-family:inherit;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;color:#2E2E2E}.ar-pal button:hover{border-color:#C26445}.ar-pal i{font-style:normal;font-size:18px}' +
    '.ar-list{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 0}.ar-list button{border:1px solid #ddd;background:#fff;border-radius:999px;padding:6px 11px;font:600 12px inherit;font-family:inherit;cursor:pointer;color:#2E2E2E}.ar-list button.on{border-color:#C26445;background:#fbefe9;color:#8a3a1f}' +
    '.ar-ed{border:2px solid #C26445;border-radius:12px;padding:10px;background:#FFF8F2;margin:10px 0 0}.ar-ed>b{font-size:13.5px}.ar-pm{display:flex;align-items:center;gap:6px;margin:6px 0;font-size:12.5px}.ar-pm span{min-width:56px}.ar-pm button{width:32px;height:32px;border-radius:50%;border:1px solid #ccc;background:#fff;font-size:16px;cursor:pointer}.ar-pm input{width:64px;height:32px;border:1px solid #C9BBA6;border-radius:8px;text-align:center;font:inherit;font-weight:700}.ar-pm i{font-style:normal;color:#8a857c}' +
    '.ar-row{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.ar-row button{border:1px solid #ddd;background:#fff;border-radius:999px;padding:6px 11px;font:600 12px inherit;font-family:inherit;cursor:pointer;color:#2E2E2E}.ar-row button:disabled{opacity:.45}.ar-note{font-size:12px;color:#7A7268;margin:6px 0}' +
    '.ar-more{display:block;width:100%;margin:10px 0 0;padding:10px 12px;border:1.5px solid #C26445;border-radius:12px;background:#FFF8F2;color:#2E2E2E;font:500 12.5px inherit;font-family:inherit;text-align:left;cursor:pointer}.ar-more b{color:#8a3a1f}';
  (function () { try { var st = document.createElement('style'); st.textContent = AR_CSS; document.head.appendChild(st); } catch (e) {} })();
  // 193i: the planner's estimate of delivery + installation for one design at a pincode (installation when the design offers it)
  window.mtoEstimate = function (id, o0, pin) {
    var x = PRODS[id]; if (!x || !x.cz || !/^\d{6}$/.test(pin || '')) return Promise.resolve(null); var m = x.cz, o = Object.assign({}, o0, { pin: pin });
    o.zone = zoneOf(m.ships_from, pin); if (m.install && (m.install.required || m.install.offered)) o.install = true;
    return new Promise(function (res) { var n = 0; (function poll() { var q = null; try { q = priceR(id, m, o, PCT); } catch (e) {} if (q && q.install && q.install.pending && n++ < 40) return setTimeout(poll, 250); res(q); })(); });
  };
  window.mtoOpenCart = function () { try { openCart(); } catch (e) {} };
  window.mtoAddCart = function () { if (!S) return; if (!mtoOk() && PRODS[S.id].cz.unit !== 'cabin') return window.mtoUnlock(S.id); addM(false); };
  window.mtoCartRm = function (k) { MC = MC.filter(function (c) { return c.k !== k; }); mSave(); try { updBadge(); } catch (e) {} if (isOn('checkout')) { if (!MC.length && !CART.length) return openCart(); renderCheckout(); } else renderCart(); };
  window.mtoCartEdit = function (k) { var c = MC.filter(function (z) { return z.k === k; })[0]; if (!c) return; window.__mtoEdit = { id: c.id, k: k, o: c.o, pin: c.pin };
    if (PRODS[c.id].cz.unit === 'cabin') window.__cbsOpen = c.id; if (window.openProduct) window.openProduct(c.id); };
  function isOn(v) { var e = document.getElementById(v); return !!e && e.style.display === 'block'; }
  function coPin() { var e = document.getElementById('coPin'); return e ? e.value.trim() : ''; }
  function mPin(c) { var p = isOn('checkout') ? coPin() : ''; return /^\d{6}$/.test(p) ? p : (c.pin || lastPin() || ''); }
  function lineOpts(c) {
    var x = PRODS[c.id], m = x.cz, o = {}, k; for (k in c.o) o[k] = c.o[k];
    o.pin = mPin(c); o.zone = zoneOf(m.ships_from, o.pin); if (m.install && m.install.required) o.install = true;
    o.floor = +SITE.floor || 0; o.lift_type = SITE.lift_type || 'none'; ['lift_w', 'lift_h', 'lift_d', 'lift_by'].forEach(function (f) { if (SITE[f]) o[f] = SITE[f]; });
    o.lift = !!SITE.lift && o.floor > 0;
    return o;
  }
  function mSum() {
    var s = { lines: [], n: 0, ok: true, err: '', total: 0, now: 0, later: 0, inst: 0, pend: false, needPin: false };
    mLive().forEach(function (c) { var x = PRODS[c.id], o = lineOpts(c), q = priceR(c.id, x.cz, o, PCT); s.lines.push({ c: c, x: x, o: o, q: q }); s.n++;
      var bad = function (t) { s.ok = false; if (!s.err) s.err = t; };
      if (!q.ok) return bad(short(x.n) + ': ' + q.error);
      if (x.oo === false) bad(short(x.n) + ': orders open soon');
      if (q.install && q.install.pending) s.pend = true;
      if (q.delivery && q.delivery.fee == null) { s.needPin = true; bad('Enter your pincode'); }
      if ((o.install || o.lift) && q.install && !q.install.available && !q.install.pending && /^\d{6}$/.test(o.pin)) bad((o.install ? 'Installation' : 'Lifting') + ' for ' + short(x.n) + ' isn’t available at ' + o.pin + '. Untick it or use another address.');
      s.total += q.total; s.now += q.pay_now; s.later += q.before_dispatch; s.inst += q.install_fee || 0; });
    s.full = !s.needPin && fullPay(s.total); s.maybe = s.needPin && fullPay(s.total); if (s.full) { s.now = s.total; s.later = 0; }   // 206
    s.lines.forEach(function (l) { l.full = s.full; l.maybe = s.maybe; });
    return s;
  }
  function short(n) { return String(n || '').replace(/ — .*$/, ''); }
  function specOf(x, o) {
    return [num(o.pcs) > 1 ? o.pcs + ' pieces' : '', x.cz.unit === 'cabin' && o.layout ? fLW(o.layout.L, o.layout.W) + ', your layout' : x.cz.unit === 'seat' ? o.n + ' seats' : x.cz.unit === 'fixed' ? o.size : [o.l, o.w].filter(Boolean).join(' × ') + ' ft' + (o.h ? ', ' + o.h + ' ft high' : ''), o.material, o.colour]
      .concat(arr(o.addons)).concat(Object.keys(o.groups || {}).map(function (g) { return g + ': ' + o.groups[g]; })).filter(Boolean).join(' · ');
  }
  function mLineHTML(l) {
    var x = l.x, q = l.q, o = l.c.o;
    return '<div class="cline mline"><div class="im"><img src="' + esc(IMGS[x.img] || '') + '" alt=""></div><div class="inf"><div class="nm">' + esc(x.n) + ' <span class="mto-badge" style="font-size:9px;padding:3px 7px">Made to Order</span></div>' +
      '<div class="vlab">' + esc(specOf(x, o)) + '</div><div class="vlab">' + (o.drawing ? 'Drawing to approve before production' : 'Made to the size you confirmed') + (o.install || (x.cz.install && x.cz.install.required) ? ' · with installation' : '') + '</div>' +
      '<div class="pr">' + (q.ok ? rs(q.total) : '<span class="mto-err">' + esc(q.error) + '</span>') + '</div>' + (q.ok ? '<div class="vlab">' + (l.full ? 'Paid in full now (Made to Order ' + fullTxt() + ')' : l.maybe ? 'Enter your pincode to see what you pay now (Made to Order ' + fullTxt() + ' with delivery is paid in full)' : 'Pay ' + rs(q.pay_now) + ' now · ' + rs(q.before_dispatch) + ' before dispatch') + '</div>' : '') +
      '<div class="row2"><span class="rm" onclick="mtoCartEdit(\'' + l.c.k + '\')">Edit design</span><span class="rm" onclick="mtoCartRm(\'' + l.c.k + '\')">Remove</span></div></div></div>';
  }
  function payLine(rts, s) {
    if (s.full) return 'Pay <b>' + rs(rts + s.now) + '</b> now: Made to Order ' + fullTxt() + ' is paid in full when you order — nothing to pay later.' + (CART.some(function (c) { return !c.mto; }) ? ' Ready-to-ship items are dispatched straight away.' : '');   // 206
    return 'Pay <b>' + rs(rts + s.now) + '</b> now (' + (CART.some(function (c) { return !c.mto; }) ? 'ready-to-ship items in full + ' : '') + PCT + '% of ' + (s.n > 1 ? 'each design' : 'the design') + '). The rest, <b>' + rs(s.later) + '</b>' + (s.inst ? ' with installation' : '') +
      ', is paid before ' + (s.n > 1 ? 'the designs are' : 'it is') + ' dispatched: we email you the link.' + (CART.some(function (c) { return !c.mto; }) ? ' Ready-to-ship items are dispatched straight away.' : '');
  }
  var amt = function (el) { return +String(el ? el.textContent : '').replace(/[^\d.]/g, '') || 0; };

  // the badge counts the designs too
  var _ub = window.updBadge;
  window.updBadge = function () { _ub.apply(this, arguments); var n = CART.reduce(function (a, c) { return a + c.q; }, 0) + MC.length; ['cartn', 'cartn2'].forEach(function (id) { var e = document.getElementById(id); if (e) e.textContent = n; }); };
  try { window.updBadge(); } catch (e) {}

  // 215: the designs' own price (order offer) and the combo: a design whose category goes with a ready-to-ship item in the cart
  window.mtoCartIds = function () { return MC.map(function (c) { return c.id; }); };
  window.mtoCartVal = function () {
    var L = mLive(); if (!L.length) return { product: 0, combo: 0 };
    var cols = CART.filter(function (c) { return !c.mto && PRODS[c.id]; }).map(function (c) { return PRODS[c.id].col; }), s = mSum(), p = 0, cb = 0;
    s.lines.forEach(function (l) { if (!l.q.ok) return; var g = +l.q.product || 0; p += g; if (window.comboOk && comboOk(cols, l.x.col)) cb += Math.round(g * (+(window.OFFER || {}).combo || 0) / 100); });
    return { product: p, combo: cb };
  };
  // cart page: the designs on top, their price in the summary
  var _rcart = window.renderCart;
  window.renderCart = function () {
    _rcart.apply(this, arguments);
    var body = document.getElementById('cartBody'); if (!body || !mLive().length) return;
    var s = mSum(), html = '<div class="mto-cart"><div class="cgrp">Made to Order <span>made for you · ' + (s.full ? 'paid in full (' + fullTxt() + ')' : s.maybe ? 'in full if ' + fullTxt() + ' with delivery, else ' + PCT + '% now' : PCT + '% now, the rest before dispatch') + '</span></div>' + s.lines.map(mLineHTML).join('') + '</div>';
    var cnt = document.getElementById('cartCnt'); if (cnt) cnt.textContent = (CART.reduce(function (a, c) { return a + c.q; }, 0) + s.n) + ' items';
    var row = '<div class="r"><span>Made to Order (' + s.n + (s.n > 1 ? ' designs' : ' design') + ')</span><span>' + (s.ok || s.total ? rs(s.total) : '—') + '</span></div>';
    if (!CART.length) {
      var f = window.cartOffers ? cartOffers(0) : { offer: 0, combo: 0 }, ft = s.total - f.offer;   // 214
      body.innerHTML = '<div class="cartwrap"><div>' + (window.offerBar ? offerBar(f) : '') + html + '</div><div class="csum">' + row + (window.offerRows ? offerRows(f) : '') + '<div class="r tot"><span>Total</span><span>' + rs(ft) + '</span></div>' +
        '<div class="secline" style="margin-top:6px">' + payLine(-f.offer, s) + '</div><div class="cartcta"><button class="btn" onclick="openCheckout()">Proceed to Checkout</button></div></div></div>';
      return;
    }
    var left = body.querySelector('.cartwrap > div'), pg = left && left.querySelector('.cprog'); if (pg) pg.insertAdjacentHTML('afterend', html); else if (left) left.insertAdjacentHTML('afterbegin', html);
    var tot = body.querySelector('.csum .r.tot'); if (!tot) return; var rts = window.CART_NET != null ? +window.CART_NET : amt(tot.lastElementChild);   // 215: can be below 0 with the offers
    tot.insertAdjacentHTML('beforebegin', row); tot.lastElementChild.textContent = rs(rts + s.total);
    tot.insertAdjacentHTML('afterend', '<div class="secline" style="margin-top:6px">' + payLine(rts, s) + '</div>');
  };

  // checkout: retail functions see only retail lines; the designs are added on top
  var _ct = window.coTotals, _rc = window.renderCheckout, _po = window.placeOrder, _sp = window.coShipPaint, _ock = window.openCheckout, _csh = window.coSplitHTML, _cpl = window.coPayLabel, _nb = window.nearBlocked;
  function retail(f) { var keep = CART; if (keep.some(function (c) { return c.mto; })) CART = keep.filter(function (c) { return !c.mto; }); try { return f(); } finally { CART = keep; } }
  window.coTotals = function () {
    var t = retail(function () { return _ct(); }); if (!mLive().length) return t;
    var s = mSum(); t.m = s; t.rts = t.total;   // 215: with no retail lines this is −(order offer)
    t.total = t.rts + s.total; t.payNow = t.rts + s.now; t.items = (CART.length ? t.items : 0) + s.n; return t;
  };
  window.nearBlocked = function () { return retail(function () { return CART.length && _nb ? _nb() : false; }); };
  window.coSplitHTML = function (t) { if (!t.m) return _csh(t); var s = t.m;
    return '<div class="osum" style="margin-top:10px;padding:10px 12px;font-size:13px">' + (s.ok || !s.err ? payLine(t.rts, s) : '<div class="mto-warn">' + esc(s.err) + '</div>') + '</div>'; };
  window.coPayLabel = function (t) { if (!t.m) return _cpl(t); var s = t.m; return s.ok ? 'Pay now · ' + rs(t.payNow) : s.needPin ? 'Enter your pincode' : 'Check your designs'; };
  window.openCheckout = function () {
    if (!mLive().length || CART.some(function (c) { return PRODS[c.id] && PRODS[c.id].pv; })) return _ock.apply(this, arguments);
    var go = function () { renderCheckout(); showView('checkout'); };
    try { if (window.otrack) otrack('begin_checkout', { value: coTotals().total, skus: CART.map(function (c) { return c.id; }).concat(MC.map(function (c) { return c.id; })) }); } catch (e) {}
    if (window.acRequire && !window.ASSIST && (window.OUTRR_SUPA || {}).url) return acRequire(go, 'Sign in to check out');   // 186
    go();
  };
  window.renderCheckout = function () {
    _rc.apply(this, arguments); var L = mLive(); if (!L.length) return;
    var sum = document.querySelector('#coBody .osum'); if (!sum) return;
    var pe = document.getElementById('coPin'); if (pe && !pe.value) { var p0 = (L.filter(function (c) { return /^\d{6}$/.test(c.pin || ''); })[0] || {}).pin; if (p0) pe.value = p0; }   // the pincode typed on the design page
    sum.insertAdjacentHTML('beforebegin', L.map(function (c) { var x = PRODS[c.id];
      return '<div class="coline mco"><div class="im"><img src="' + esc(IMGS[x.img] || '') + '" alt=""></div><div><b>' + esc(x.n) + '</b> <span class="mto-badge" style="font-size:9px;padding:3px 7px">Made to Order</span>' +
        '<div class="co-mto">' + esc(specOf(x, c.o)) + '<br>' + (c.o.drawing ? 'Drawing to approve before production' : 'Made to the size you entered (you confirmed it)') + '</div></div><div class="q" data-mk="' + c.k + '"></div></div>'; }).join(''));
    if (!CART.length) [].slice.call(sum.querySelectorAll('.r')).forEach(function (r) { if (!r.classList.contains('tot')) r.remove(); });
    var tot = sum.querySelector('.r.tot'); if (tot) tot.insertAdjacentHTML('beforebegin', '<div id="coMtoR"></div>');
    var dl = document.getElementById('coDlvTxt'), dbox = dl && dl.closest('.cobox');
    if (dbox) { var days = L.map(function (c) { return daysTxt(PRODS[c.id].cz.make_days); }).filter(Boolean);
      dbox.insertAdjacentHTML('beforeend', '<div class="secline" id="coMtoDlv">Made to Order: made in ' + esc(days[0] || 'a few weeks') + ', then dispatched with tracking' + (CART.length ? '; ready-to-ship items go out straight away.' : '.') + '</div>'); }
    var asm = dbox && dbox.querySelector('.secline'); if (asm && !CART.length) asm.textContent = L.some(function (c) { return c.o.install || (PRODS[c.id].cz.install && PRODS[c.id].cz.install.required); }) ? 'Installed by a verified outrr partner after delivery (where you chose installation).' : 'Fixing is yours: a fixing guide comes with it.';
    siteBox(dbox);
    mCoPaint();
  };
  window.coShipPaint = function () { _sp.apply(this, arguments); if (mLive().length) mCoPaint(); };
  function mCoPaint() {
    var t = window.coTotals(), s = t.m; if (!s) return;
    s.lines.forEach(function (l) { var e = document.querySelector('#coBody .q[data-mk="' + l.c.k + '"]'); if (e) e.textContent = l.q.ok ? rs(l.q.total) : ''; });
    var box = document.getElementById('coMtoR');
    if (box) box.innerHTML = s.lines.map(function (l) { var q = l.q, o = l.o, R = function (a, b) { return '<div class="r"><span>' + a + '</span><span>' + b + '</span></div>'; };
      if (!q.ok) return R(esc(short(l.x.n)), '<span class="mto-err">' + esc(q.error) + '</span>');
      var h = R(esc(short(l.x.n)) + (s.n > 1 ? ' (' + esc(specOf(l.x, l.c.o).split(' · ')[0]) + ')' : ' (design)'), rs(q.product)) + (q.delivery ? R('· Delivery', q.delivery.fee == null ? 'Enter pincode' : rs(q.delivery_fee)) : '');
      if (o.install || o.lift) h += q.install && (q.install.available || q.install.pending || q.install.parts) ? instRows(q, 'r') : R(o.install ? '· Installation' : '· Lifting', /^\d{6}$/.test(o.pin) ? 'Not available here' : 'Enter pincode');
      return h; }).join('');
    var tot = document.getElementById('coTot'); if (tot) tot.textContent = s.ok || s.total ? rs(t.total) : '—';
    if (window.offPaint) offPaint(t);   // 214
    var sp = document.getElementById('coSplit'); if (sp) sp.innerHTML = window.coSplitHTML(t);
    var bt = document.getElementById('coPlace'); if (bt && !bt.disabled) bt.textContent = window.coPayLabel(t);
  }
  window.placeOrder = async function () {
    var L = mLive(); if (!L.length) return _po();
    var s = mSum();
    if (/^\d{6}$/.test(coPin())) { if (s.pend) return toast('Working out the installation charge — try again in a moment'); if (!s.ok) return toast(s.err); }
    var keep = CART;
    CART = keep.filter(function (c) { return !c.mto; }).concat(s.lines.map(function (l) { var o = {}, k; for (k in l.o) if (k !== 'zone' && k !== 'pin') o[k] = l.o[k]; return { id: l.c.id, q: 1, mto: o }; }));
    try { await _po(); } finally {
      if (!CART.length) { MC = []; mSave(); try { updBadge(); } catch (e) {} }   // placed: retail + designs in one order
      else CART = keep;
    }
  };

  // 185: checkout — site details for installation / lifting, asked once for every design. Mandatory ones come pre-ticked.
  var FLOORS = ['Ground'].concat(Array.from({ length: 30 }, function (_, i) { return 'Floor ' + (i + 1); }));
  function siteBox(anchor) {
    if (!anchor) return;
    if (!document.getElementById('mtoSiteCss')) { var st = document.createElement('style'); st.id = 'mtoSiteCss';
      st.textContent = '#mtoSite>div>div>label,#mtoSite>div>label.sl{display:block;font-size:11.5px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:#6A6258;margin:0 0 6px}' +
        '#mtoSite select,#mtoSite input[inputmode]{width:100%;padding:11px 12px;border:1px solid #DDD5C8;border-radius:10px;font:inherit;background:#fff}#mtoSite .mto-chk{margin-top:10px}';
      document.head.appendChild(st); }
    var box = document.getElementById('mtoSite'); if (!box) { box = document.createElement('div'); box.id = 'mtoSite'; box.className = 'cobox'; anchor.parentNode.insertBefore(box, anchor);
      box.addEventListener('change', siteSet); box.addEventListener('input', function (e) { if (/^lift_[whd]$/.test(e.target.getAttribute('data-s') || '')) siteSet(e); }); }
    siteDraw();
  }
  function siteDraw() {
    var box = document.getElementById('mtoSite'); if (!box) return;
    var s = mSum(), fl = +SITE.floor || 0, anyInst = false, lf = null;
    var chk = function (k, on, dis, txt, key) { return '<label class="mto-chk"><input type="checkbox" data-s="' + k + '"' + (key ? ' data-mk="' + key + '"' : '') + (on ? ' checked' : '') + (dis ? ' disabled' : '') + '><span>' + txt + '</span></label>'; };
    var ins = s.lines.map(function (l) { var m = l.x.cz, off = m.install && m.install.offered, req = off && m.install.required; if (!off) return ''; if (l.o.install) anyInst = true;
      var p = l.q.install && l.q.install.parts && l.q.install.parts.lifting; if (p && (p.options || []).length > 1 && !lf) lf = p;
      var nm = s.n > 1 ? ' — ' + esc(short(l.x.n) + ' (' + specOf(l.x, l.c.o).split(' · ')[0] + ')') : '';
      return chk('install', l.o.install, req, req ? '<b>Installation included' + nm + '</b> (required for this design)' : '<b>Installation' + nm + '</b> by a verified outrr partner', l.c.k); }).join('');
    var allInst = s.lines.every(function (l) { return l.o.install; });
    box.innerHTML = '<h3>Site details</h3><div class="secline">For installation and getting ' + (s.n > 1 ? 'the designs' : 'it') + ' up to the floor. Mandatory items are already ticked.</div>' + ins +
      '<div class="frow2" style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px"><div><label>Where does it go?</label><select data-s="floor">' + FLOORS.map(function (f, i) { return '<option value="' + i + '"' + (i === fl ? ' selected' : '') + '>' + f + '</option>'; }).join('') + '</select></div>' +
      (fl > 0 ? '<div><label>Lift in the building?</label><select data-s="lift_type">' + [['none', 'No lift'], ['small', 'Small (passenger)'], ['big', 'Big (service / stretcher)'], ['custom', 'I know its size']].map(function (t) { return '<option value="' + t[0] + '"' + ((SITE.lift_type || 'none') === t[0] ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></div>' : '<div></div>') + '</div>' +
      (fl > 0 && SITE.lift_type === 'custom' ? '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:8px">' + [['lift_w', 'Door width ft'], ['lift_h', 'Door height ft'], ['lift_d', 'Inside depth ft']].map(function (f) { return '<div><label>' + f[1] + '</label><input inputmode="decimal" data-s="' + f[0] + '" value="' + esc(SITE[f[0]] || '') + '"></div>'; }).join('') + '</div>' : '') +
      (fl > 0 ? (allInst ? '<p class="mto-hint" style="margin:8px 0 0">Getting it up to floor ' + fl + ' is part of the installation.</p>' : chk('lift', SITE.lift, false, '<b>Get ' + (anyInst ? 'the other designs' : s.n > 1 ? 'the designs' : 'it') + ' up to floor ' + fl + '</b> (optional — else delivered on the ground floor)')) : '') +
      (lf ? '<div style="margin-top:10px"><label class="sl">How it goes up' + (lf.required ? ' <span class="small">(long / heavy pieces' + (lf.floor > 3 ? ' or high floor' : '') + ': hydra or chain pulley needed)</span>' : '') + '</label><div style="display:flex;gap:14px;flex-wrap:wrap">' +
        lf.options.map(function (k) { return '<label class="mto-chk" style="margin:0"><input type="radio" name="liftby" data-s="lift_by" value="' + k + '"' + (lf.method === k ? ' checked' : '') + '><span>' + { labour: 'By labour', hydra: 'Hydra', chain: 'Chain pulley' }[k] + '</span></label>'; }).join('') + '</div></div>' : '');
  }
  function siteSet(e) {
    var t = e.target, k = t.getAttribute('data-s'); if (!k) return;
    if (k === 'install') { var c = MC.filter(function (z) { return z.k === t.getAttribute('data-mk'); })[0]; if (c) c.o.install = t.checked; }
    else if (k === 'lift') SITE.lift = t.checked;
    else if (k === 'floor') { SITE.floor = +t.value; if (!SITE.floor) { SITE.lift = false; SITE.lift_type = 'none'; } }
    else SITE[k] = t.value;
    mSave(); if (e.type === 'change') siteDraw(); mCoPaint();
  }
  function mRepaint(id) { if (!mLive().some(function (c) { return c.id === id; })) return; if (isOn('checkout')) { siteDraw(); mCoPaint(); } else if (isOn('cart')) renderCart(); }

  // ------------------------------------------------------------ 172: Made to Order prices open after sign-in (email code + name, mobile, city).
  // The first price check makes the customer's CRM lead; every later price check / product view / login lands on it.
  var OKK = 'outrr_mto_ok';
  function mtoOk() { if (window.ASSIST && window.ASSIST.name) return true;   // 186: Sales mode sees the prices
    try { return !!(window.acToken && localStorage.getItem('outrr_session') && sessionStorage.getItem(OKK) === '1'); } catch (e) { return false; } }
  window.mtoOk = mtoOk;
  async function crm(kind, d) {
    try { var t = window.acToken && await window.acToken(); if (!t) return null; var A = window.OUTRR_SUPA || {}, vid = null; try { vid = localStorage.getItem('outrr_vid'); } catch (e) {}
      var r = await fetch(A.url + '/rest/v1/rpc/crm_touch', { method: 'POST', headers: { apikey: A.anon, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify({ p: Object.assign({ kind: kind, vid: vid }, d || {}) }) });
      return r.ok ? await r.json() : null; } catch (e) { return null; }
  }
  window.mtoCrm = crm;
  async function profileOk() {
    var t = window.acToken && await window.acToken(); if (!t) return false; var A = window.OUTRR_SUPA || {};
    try { var r = await fetch(A.url + '/rest/v1/rpc/customer_profile_ok', { method: 'POST', headers: { apikey: A.anon, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: '{}' }); return r.ok && (await r.json()) === true; } catch (e) { return false; }
  }
  function unlocked(id) { try { sessionStorage.setItem(OKK, '1'); } catch (e) {} crm('login'); if (typeof id === 'function') return id(); if (typeof openProduct === 'function') openProduct(id); else if (S && S.id) draw(); }
  window.mtoUnlock = async function (id) {
    id = id || (S && S.id); if (!window.acRequire) return toast('Please try again in a moment');
    window.acRequire(async function () { if (await profileOk()) return unlocked(id); profileForm(id); }, 'Sign in to see the price for your size');
  };
  function profileForm(id, err) {
    var d = document.getElementById('mtoProf'); if (!d) { d = document.createElement('div'); d.id = 'mtoProf'; d.className = 'mto-prof'; document.body.appendChild(d); }
    var v = function (k) { var i = document.getElementById('mp-' + k); return i ? i.value : ''; };
    d.innerHTML = '<div class="mto-pbox" role="dialog" aria-modal="true" aria-label="Your details"><h3>One last step</h3><p>So our design team can help you with this order.</p>' +
      '<label>Your name<input id="mp-n" autocomplete="name" value="' + esc(v('n')) + '"></label><label>Mobile number<input id="mp-p" inputmode="numeric" maxlength="10" autocomplete="tel-national" placeholder="10-digit mobile" value="' + esc(v('p')) + '"></label>' +
      '<label>Pincode<input id="mp-z" inputmode="numeric" maxlength="6" autocomplete="postal-code" placeholder="6-digit pincode" value="' + esc(v('z')) + '"></label>' +
      '<label>City<input id="mp-c" list="mp-cl" autocomplete="address-level2" placeholder="Filled from your pincode" value="' + esc(v('c')) + '"></label><datalist id="mp-cl">' + (typeof CITIES !== 'undefined' ? CITIES.map(function (x) { return '<option value="' + esc(x.name) + '">'; }).join('') : '') + '</datalist>' + (err ? '<div class="mto-err">' + esc(err) + '</div>' : '') +
      '<button type="button" class="mto-go" id="mp-go">See the price</button></div>';
    d.classList.add('open');
    // Ishita T-006: the city comes from the pincode (a wrong spelling like "Guru Ram" was accepted); a city that is in our list must match the pincode's state
    var cityOfPin = function (z) { var l = window.locFromPin && locFromPin(z); if (!l) return null; var c = typeof CITIES !== 'undefined' && l.city ? CITIES.filter(function (x) { return x.slug === l.city; })[0] : null, st = typeof STATES !== 'undefined' ? STATES.filter(function (x) { return x[0] === l.state; })[0] : null; return { city: c ? c.name : '', state: l.state, stateName: st ? st[1] : '' }; };
    var zi = document.getElementById('mp-z'); if (zi) zi.oninput = function () { var z = zi.value.replace(/\D/g, '').slice(0, 6); zi.value = z; var k = /^[1-9]\d{5}$/.test(z) ? cityOfPin(z) : null, ci = document.getElementById('mp-c'); if (k && k.city && ci) ci.value = k.city; else if (k && ci && !ci.value) ci.placeholder = 'Your town in ' + (k.stateName || 'your state'); };
    document.getElementById('mp-go').onclick = async function () {
      var n = v('n').trim(), ph = v('p').replace(/\D/g, '').slice(-10), c = v('c').trim().replace(/\s+/g, ' '), z = v('z').replace(/\D/g, '');
      if (n.length < 2) return profileForm(id, 'Enter your name'); if (!/^[6-9]\d{9}$/.test(ph)) return profileForm(id, 'Enter a valid 10-digit mobile number');
      var k = /^[1-9]\d{5}$/.test(z) ? cityOfPin(z) : null; if (!k || !k.state) return profileForm(id, 'Enter your 6-digit pincode');
      if (k.city) c = k.city; if (c.length < 2) return profileForm(id, 'Enter your city');
      var known = typeof CITIES !== 'undefined' ? CITIES.filter(function (x) { return x.name.toLowerCase() === c.toLowerCase(); })[0] : null;
      if (known && known.state !== k.state) return profileForm(id, 'This pincode is not in ' + known.name + ' — check the pincode or the city');
      this.disabled = true; this.textContent = 'Saving…';
      try { var t = await window.acToken(), A = window.OUTRR_SUPA || {};
        var r = await fetch(A.url + '/rest/v1/rpc/customer_save_profile', { method: 'POST', headers: { apikey: A.anon, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify({ p: { name: n, phone: ph, city: c } }) });
        if (!r.ok) { var j = await r.json().catch(function () { return {}; }); return profileForm(id, j.message || 'Something went wrong'); }
      } catch (e) { return profileForm(id, 'Something went wrong — please try again'); }
      d.classList.remove('open'); unlocked(id);
    };
  }
  // ------------------------------------------------------------ pergolas: "Design it in 3D" — size, height, finish, colour, roof and layout on a live model
  var P3 = { st: 0, open: false, night: false };
  function isPg(id) { return /^MTO-PG-/.test(String(id || '')); }
  function isProp(id) { var x = PRODS[id]; return (/^MTO-/.test(String(id || '')) || isFn(id)) && !/^MTO-PL-\d/.test(String(id)) && !!(x && x.cz) && (['furniture'].indexOf(x.col) < 0 || isFn(id) || isBn(id)); }   /* 376: benches get the outrr page + customiser too */   /* 310: Made to Order furniture (S7-WPC / WPS) too */   /* 309b: sculptures get the customiser too */   // 198: outrr's own make + install designs
  function pgGrp(m, re) { return arr(m.groups).filter(function (g) { return re.test(g.name || ''); })[0] || null; }
  function pgOpts() {
    var x = PRODS[S.id], m = x.cz, o = S.o, gv = function (re) { var g = pgGrp(m, re); return g ? (o.groups || {})[g.name] || (arr(g.options)[0] || {}).name : ''; };
    var lim = function (k, d) { return Math.max(1, num(o[k]) || d); };   /* 238: no size limits */
    return { l: lim('l', 12), w: lim('w', 10), height: gv(/height/i) || o.h || '8 ft', material: o.material, colour: o.colour, cover: gv(/roof|cover/i), frame: gv(/^frame/i), ceil: gv(/ceiling/i), layout: gv(/layout/i), addons: arr(o.addons).slice(), aside: (function () { var r = {}; arr(o.addons).forEach(function (n) { var a = arr(m.addons).filter(function (z) { return z.name === n; })[0]; if (a && +a.sides) r[n] = pgSides(a); }); return r; })() };
  }
  function pgLay() { var q = pgOpts(); return { L: q.l, W: q.w }; }
  function sharedSite() {   // 193f: the terrace the customer set up anywhere (planner / cabin studio) — one terrace everywhere
    try { var v = JSON.parse(localStorage.getItem('outrr_site') || 'null') || (JSON.parse(localStorage.getItem('outrr_plan') || 'null') || {}).site; if (v && v.kind === 'terrace' && v.pw) { v = JSON.parse(JSON.stringify(v)); delete v.cx; delete v.cz; v.rot = 0; return v; } } catch (e) {}
    return null;
  }
  function keepSite() { if (S && S.proj === 'new') return; try { if (S && S.site && S.site.kind === 'terrace') { var v = JSON.parse(JSON.stringify(S.site)); delete v.clash; delete v.place; delete v.whole; delete v.around; delete v.asel; localStorage.setItem('outrr_site', JSON.stringify(v));
      var pl = JSON.parse(localStorage.getItem('outrr_plan') || 'null'); if (pl && pl.site) { var v2 = JSON.parse(JSON.stringify(v)); delete v2.cx; delete v2.cz; delete v2.rot; pl.site = Object.assign({}, pl.site, v2); localStorage.setItem("outrr_plan", JSON.stringify(pl)); } /* 202: the plan on this device keeps the same terrace */ } } catch (e) {} }
  function pgAutoWall() {   // against a mumty / room / lift: fixed to it (posts on that side go, layout Wall-mounted); moved off: free-standing again
    var t = S.site, m = PRODS[S.id].cz, o = S.o, lg = pgGrp(m, /layout/i); if (!t || t.kind !== 'terrace' || !lg) return;
    var wallOpt = arr(lg.options).filter(function (y) { return /wall/i.test(y.name || ''); })[0], freeOpt = arr(lg.options).filter(function (y) { return /free/i.test(y.name || ''); })[0] || arr(lg.options)[0]; if (!wallOpt) return;
    var L = pgLay(), d = tsDims(t, L), r = { x: t.cx, z: t.cz, w: d[0], d: d[1] }, hit = null;
    arr(t.blocks).filter(function (b) { return /mumty|room|lift/.test(b.type); }).forEach(function (b) { if (hit) return;
      var oz = Math.min(r.z + r.d, b.z + b.d) - Math.max(r.z, b.z), ox = Math.min(r.x + r.w, b.x + b.w) - Math.max(r.x, b.x), ok = function (g) { return g > -0.05 && g <= 2.5; };
      if (oz >= 2 && ok(r.x - (b.x + b.w))) hit = ['left', b]; else if (oz >= 2 && ok(b.x - (r.x + r.w))) hit = ['right', b]; else if (ox >= 2 && ok(r.z - (b.z + b.d))) hit = ['back', b]; else if (ox >= 2 && ok(b.z - (r.z + r.d))) hit = ['front', b]; });
    o.groups = Object.assign({}, o.groups);
    if (hit) { var k0 = [t.cx, t.cz, t.rot], rot = { back: 0, left: 90, front: 180, right: 270 }[hit[0]], b = hit[1], cx = r.x + r.w / 2, cz = r.z + r.d / 2; t.rot = rot; var d2 = tsDims(t, L);   // its back to the wall, flush
      if (hit[0] === 'left') { t.cx = b.x + b.w; t.cz = Math.round((cz - d2[1] / 2) * 2) / 2; } else if (hit[0] === 'right') { t.cx = b.x - d2[0]; t.cz = Math.round((cz - d2[1] / 2) * 2) / 2; }
      else if (hit[0] === 'back') { t.cz = b.z + b.d; t.cx = Math.round((cx - d2[0] / 2) * 2) / 2; } else { t.cz = b.z - d2[1]; t.cx = Math.round((cx - d2[0] / 2) * 2) / 2; }
      if (tsClash(t, L)) { t.cx = k0[0]; t.cz = k0[1]; t.rot = k0[2]; return; } if (o.groups[lg.name] !== wallOpt.name) { o.groups[lg.name] = wallOpt.name; S.pgAuto = true; S.tsMsg = 'Fixed to the ' + TS_KIND[b.type][1].toLowerCase() + ' wall — no posts on that side ("' + wallOpt.name.split(' (')[0] + '", price updated)'; } }
    else if (S.pgAuto && o.groups[lg.name] === wallOpt.name) { o.groups[lg.name] = freeOpt.name; S.pgAuto = false; S.tsMsg = 'Free-standing again'; }
  }
  function pgEv(ev) { if (!S || !isPg(S.id)) return; if (ev.t === 'selitem' || ev.t === 'moveitem') return arEv(ev); if (ev.t === 'movesite') tsDrop(ev); else if (ev.t === 'movecab') { tsMoveTo(ev, pgLay()); pgAutoWall(); } keepSite(); draw(); p3Draw(); }
  function cheapO(m, l, w) {   // the cheapest way to have design m at l × w (decking under a pergola)
    var o = { l: l, w: w, pin: lastPin(), addons: arr(m.addons).filter(function (a) { return a.on; }).map(function (a) { return a.name; }), groups: {}, drawing: m.drawing !== 'no', size_ok: true, note: '' };
    arr(m.groups).forEach(function (g) { var op = arr(g.options).slice().sort(function (a, b) { return ((num(a.fixed) || 0) + (num(a.rate) || 0)) - ((num(b.fixed) || 0) + (num(b.rate) || 0)); })[0]; if (op) o.groups[g.name] = op.name; });
    var hs = arr(m.h && m.h.options); if (hs.length) o.h = num(hs[0]); var best = null;
    arr(m.materials).slice(0, 6).forEach(function (mt) { var oo = Object.assign({}, o, { material: mt.name, colour: (arr(mt.colours)[0] || {}).name || '' }), q = null; try { q = window.mtoPrice(m, oo); } catch (e) {} if (q && q.ok && (!best || q.product < best.price)) best = { o: oo, price: q.product }; });
    return best;
  }
  function pgSize(k, v) {   // 203: a new length / width — still on the terrace (moved to the nearest free spot), else not taken
    var o = S.o, old = pgOpts()[k]; o[k] = Math.max(1, Math.round((+v || old) * 12) / 12);   /* 412: inches too */ /* 238 (owner): no size limits — only the terrace limits it */ S.tsMsg = '';
    var t = S.site; if (!t || t.kind !== 'terrace' || t.cx == null || !tsClash(t, pgLay())) return; tsMoveTo({ cx: t.cx, cz: t.cz }, pgLay());
    if (tsClash(t, pgLay())) { o[k] = old; S.tsMsg = 'That size doesn\'t fit on this terrace'; } else { pgAutoWall(); keepSite(); }
  }
  function deckSize() { var q = pgOpts(), dk = S.o.dk || {}; return { l: num(dk.l) || q.l + 1, w: num(dk.w) || q.w + 1 }; }   // 203: the deck fits the pergola (posts inside it) unless changed
  function deckLine() {   // 193f: the deck under a pergola goes in the cart as the cheapest open Decking design at its size
    var q = pgOpts(), best = null; Object.keys(PRODS).forEach(function (id) { var x = PRODS[id]; if (!x || !x.cz || x.col !== 'decking' || x.oo === false) return; var ds = deckSize(), b = cheapO(x.cz, ds.l, ds.w); if (b && (!best || b.price < best.price)) best = { id: id, o: b.o, price: b.price }; });
    return best;
  }
  function p3Css() {
    if (document.getElementById('pg3Css')) return; var st = document.createElement('style'); st.id = 'pg3Css';
    st.textContent = '.pg3-btn{display:flex;align-items:center;gap:10px;width:100%;margin:0 0 14px;padding:12px 14px;border:1.5px solid var(--terra,#BE5633);border-radius:12px;background:#fbefe9;color:#8a3a1f;font:700 14px inherit;font-family:inherit;cursor:pointer;text-align:left}.pg3-btn small{display:block;font-weight:500;font-size:11.5px;color:#7a5a4c}' +
      'body.pg3-on .near-pill,body.pg3-on #wachat,body.pg3-on .wa-fab{display:none!important}.pg3-ov{position:fixed;inset:0;z-index:300;background:#fff;display:none;flex-direction:column}.pg3-ov.open{display:flex}body.pg3-on{overflow:hidden}' +
      '.pg3-hd{display:flex;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid #eee}.pg3-hd b{font-size:15px;flex:1}.pg3-hd button{border:1px solid #ddd;background:#fff;border-radius:999px;padding:7px 12px;font:600 12px inherit;font-family:inherit;cursor:pointer}' +
      '.pg3-bd{flex:1;display:grid;grid-template-columns:minmax(0,1fr) 340px;min-height:0}.pg3-st{position:relative;min-height:0;background:#eef0ea}.pg3-st canvas{display:block}' +
      '.pg3-cap{position:absolute;left:12px;bottom:12px;background:rgba(255,255,255,.94);border-radius:10px;padding:7px 11px;font-size:12px;font-weight:600;color:#2E2E2E;pointer-events:none}' +
      '.pg3-pn{overflow:auto;padding:14px 16px 170px;border-left:1px solid #eee}.pg3-pn .lb{font-size:10.5px;font-weight:700;color:#8a857c;letter-spacing:.06em;text-transform:uppercase;margin:12px 0 6px}' +
      '.pg3-ch{display:flex;flex-wrap:wrap;gap:6px}.pg3-ch button{border:1px solid #ddd;background:#fff;border-radius:999px;padding:6px 11px;font:600 12px inherit;font-family:inherit;cursor:pointer;color:#2E2E2E}.pg3-ch button.on{border-color:var(--terra,#BE5633);background:#fbefe9;color:#8a3a1f}' +
      '.pg3-sw{width:30px;height:30px;border-radius:50%;padding:0!important;border:2px solid #fff!important;box-shadow:0 0 0 1px #ccc}.pg3-sw.on{box-shadow:0 0 0 2px var(--terra,#BE5633)}' +
      '.pg3-sz{display:flex;gap:16px;flex-wrap:wrap;font-size:13px}.pg3-sz span{display:inline-flex;align-items:center;gap:7px}.pg3-sz button{width:30px;height:30px;border-radius:50%;border:1px solid #ddd;background:#fff;font-size:16px;cursor:pointer}' +
      '.pg3-ft{position:absolute;right:0;bottom:0;width:340px;padding:12px 16px;background:#fff;border-top:1px solid #eee;border-left:1px solid #eee}.pg3-ft button{width:100%;padding:13px;border:0;border-radius:10px;background:var(--terra,#BE5633);color:#fff;font:700 14px inherit;font-family:inherit;cursor:pointer}' +
            '.pg3-where{margin:0 0 6px}.pg3-where .wz-tabs{display:flex;flex-wrap:wrap;gap:6px}.pg3-where .wz-tabs button,.pg3-where .ts-c{border:1px solid #ddd;background:#fff;border-radius:999px;padding:6px 11px;font:600 12px inherit;font-family:inherit;cursor:pointer}.pg3-where .wz-tabs button.on{border-color:var(--terra,#BE5633);background:#fbefe9;color:#8a3a1f}.pg3-where .wz-h{font-size:16px;margin:4px 0}.pg3-where .wz-sub{font-size:12.5px;color:#6A6258}.pg3-where .ts-h{font-size:12px;font-weight:700;margin:12px 0 6px}.pg3-where .ts-h span{font-weight:500;color:#8a857c}.pg3-where .ts-row{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;margin:6px 0}.pg3-where .ts-n{display:flex;flex-direction:column;font-size:11px;color:#6A6258}.pg3-where .ts-n input{width:64px;height:32px;border:1px solid #D9CDBB;border-radius:8px;padding:0 6px}.pg3-where .ts-n i{display:none}.pg3-where .ts-blk{border:1px solid #EEE6DA;border-radius:10px;padding:8px;margin:0 0 6px}.pg3-where .ts-bh{display:flex;justify-content:space-between}.pg3-where .ts-x{border:0;background:none;color:#B3261E;cursor:pointer}.pg3-where .wz-note{font-size:12px;background:#EEF3E8;border:1px solid #D3DEC5;border-radius:10px;padding:7px 10px;margin:8px 0}.pg3-where .ts-lb{font-size:12px;margin:4px 0}.pg3-go{width:100%;margin:12px 0 0;padding:12px;border:0;border-radius:10px;background:#2E2E2E;color:#fff;font:700 14px inherit;font-family:inherit;cursor:pointer}.pg3-note{font-size:12px;color:#6A6258;margin:6px 0 0}'+
      '.pg3-stp{display:flex;gap:4px;margin:0 0 12px;overflow-x:auto}.pg3-stp button{flex:1 0 auto;border:1px solid #E2D6C4;background:#fff;border-radius:999px;padding:6px 9px;font:700 11px inherit;font-family:inherit;color:#8a857c;cursor:pointer;white-space:nowrap}.pg3-stp button.on{background:#2E2E2E;border-color:#2E2E2E;color:#fff}.pg3-stp button.dn{color:#55634A;border-color:#B9C4AE}.pg3-stp button:disabled{cursor:default;opacity:.7}' +
      '.pq-cards{display:flex;flex-direction:column;gap:8px;margin:10px 0 4px}.pq-cards button{display:block;text-align:left;border:1.5px solid #E2D6C4;background:#fff;border-radius:12px;padding:12px 14px;font:inherit;color:#2E2E2E;cursor:pointer}.pq-cards button b{font-weight:600;font-size:14px}.pq-cards button small{display:block;font-size:12px;color:#7A7268;margin-top:2px}.pq-cards button.on{border-color:var(--terra,#BE5633);background:#FFF8F2}.pq-cards button:disabled{cursor:default}' +
      '.pq-sw{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin:10px 0}.pq-sw button{display:flex;align-items:center;gap:10px;border:1.5px solid #E2D6C4;background:#fff;border-radius:12px;padding:8px 10px;font:600 13px inherit;font-family:inherit;cursor:pointer;color:#2E2E2E}.pq-sw button.on{border-color:var(--terra,#BE5633);background:#FFF8F2}.pq-sw i{width:28px;height:28px;border-radius:50%;box-shadow:0 0 0 1px #ccc;flex:none}' +
      '.pq-sz input{width:58px;text-align:center;font:700 16px inherit;font-family:inherit;border:1px solid #E2D6C4;border-radius:8px;padding:6px 4px}.pq-sz i{font-style:normal;font-size:12px;color:#7A7268}.pq-sub{font-size:14px;font-weight:700;margin:16px 0 6px}.pq-sub small{font-weight:400;color:#7A7268}.pq-chips{display:flex;flex-wrap:wrap;gap:8px}.pq-chips button,.pq-sides button{border:1.5px solid #E2D6C4;background:#fff;border-radius:999px;padding:8px 14px;font:600 13px inherit;font-family:inherit;cursor:pointer;color:#2E2E2E}.pq-chips button.on,.pq-sides button.on{border-color:var(--terra,#BE5633);background:#FFF8F2}' +
      '.pq-add{display:flex;flex-direction:column;gap:0}.pq-add>button{width:100%}.pq-add.on>button{border-bottom-left-radius:0;border-bottom-right-radius:0}.pq-sides{display:flex;flex-wrap:wrap;align-items:center;gap:6px;border:1.5px solid var(--terra,#BE5633);border-top:0;border-radius:0 0 12px 12px;padding:8px 12px;background:#FFFCF8}.pq-sides span{font-size:12px;color:#6A6258;margin-right:4px}.pq-sides button{padding:5px 11px;font-size:12px}' +
      '.pq-sz{display:flex;flex-direction:column;gap:10px;margin:12px 0 4px}.pq-sz>div{display:flex;align-items:center;gap:10px;border:1px solid #E2D6C4;border-radius:12px;padding:10px 12px}.pq-sz span{flex:1;font-size:14px;color:#4A4640}.pq-sz b{min-width:64px;text-align:center;font-size:16px}.pq-sz button{width:36px;height:36px;border-radius:50%;border:1px solid #ddd;background:#fff;font-size:18px;cursor:pointer}' +
      '.pg3-pn .ts-qh{display:flex;align-items:center;gap:10px;margin:0 0 8px;font-size:11.5px;color:#7A7268;font-weight:600}.pg3-pn .ts-qh i{display:flex;gap:4px;flex:1}.pg3-pn .ts-qh i b{width:18px;height:4px;border-radius:2px;background:#E2D6C4}.pg3-pn .ts-qh i b.on{background:#C26445}.pg3-pn .ts-qh i b.dn{background:#B9C4AE}' +
      '.pg3-vw{position:absolute;right:12px;top:12px;display:flex;gap:6px;z-index:3}.pg3-vw button{border:1px solid #ddd;background:rgba(255,255,255,.94);border-radius:999px;padding:7px 12px;font:600 12px inherit;font-family:inherit;cursor:pointer;color:#2E2E2E;box-shadow:0 1px 4px rgba(0,0,0,.08)}' +
      '.pg3-sh{font-size:17px;margin:4px 0 4px}.pg3-ft .pg3-sec{background:#fff!important;color:#2E2E2E!important;border:1px solid #ddd!important;margin-bottom:8px}.pg3-bk{border:0;background:none;color:#8a3a1f;font:700 13px inherit;font-family:inherit;cursor:pointer;padding:14px 0 0}' +
      '.pg3-pr{margin:18px 0 0;padding:12px 14px;border-radius:12px;background:#F6F1EA;font-size:13px;color:#4A4640}.pg3-pr b{display:block;font-size:20px;color:#2E2E2E;margin:2px 0}.pg3-pr small{font-size:11.5px;color:#8a857c}' +
      '.pg-sum{border:1px solid #E7DFD3;border-radius:12px;padding:4px 14px 8px;margin:0 0 6px;background:#fff}.pg-sum-h{display:flex;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid #F0EAE1;margin-bottom:4px}.pg-sum-h b{font-size:14px}.pg-sum-h button{border:0;background:none;color:var(--terra,#BE5633);font:700 12.5px inherit;font-family:inherit;cursor:pointer;padding:4px 0}.pg-sum-r{display:flex;justify-content:space-between;gap:12px;padding:5px 0;font-size:13px}.pg-sum-r span{color:#8a857c}.pg-sum-r b{font-weight:600;color:#2E2E2E;text-align:right}' +
      '@media(max-width:760px){.pg3-ft .plan-card small{display:none}.pg3-ft .plan-card{padding:8px 12px!important;margin-bottom:6px}.pg3-ft .plan-card>span:first-child{font-size:20px}.pg3-pn{padding-bottom:130px}.pg3-bd{grid-template-columns:1fr;grid-template-rows:40vh auto}.pg3-pn{border-left:0;border-top:1px solid #eee}.pg3-ft{width:100%;border-left:0}}';
    document.head.appendChild(st);
  }
  function p3Btn() { if (!isPg(S && S.id)) return ''; p3Css();   // its styles were added only when the 3D opened, so the button showed tiny and unstyled
    return '<button type="button" class="pp-go" data-act="pg3">Customise &amp; check price</button>'; }
  function p3Where() {   // 193f: lawn / terrace (the studio's terrace setup), where it stands, a deck and furniture to see it with
    var t = S.site, on = t && t.kind === 'terrace', h = '';
    if (S.pgW) return '<div class="pg3-where">' + terraceUI(pgLay()) + '</div>';
    h += '<div class="lb">Where</div><div class="pg3-ch">' + '<button type="button" data-ts="kind:ground" class="' + (!on ? 'on' : '') + '">🌳 Lawn / garden</button><button type="button" data-ts="kind:terrace" class="' + (on ? 'on' : '') + '">🏙 Terrace</button>' + (on ? '<button type="button" data-p3="wopen">✎ Set up the terrace</button>' : '') + '</div>';
    if (on) h += '<div class="pg3-where">' + placeBox(pgLay()) + (S.tsMsg ? '<div class="wz-note">' + esc(S.tsMsg) + '</div>' : '') + '</div>';
    return h;
  }
  function p3Around() {   // step 3: things around it (to see how it looks) — a deck, furniture, the planner
    var t = S.site, on = t && t.kind === 'terrace', h = '', fu = S.o.furn || '';
    if (on) return h + arUI();   // 193j (the deck is an extra now — step Extras)
    h += '<div class="lb">Furniture <span style="text-transform:none;font-weight:500;letter-spacing:0">— to see how it looks</span></div><div class="pg3-ch" style="margin-top:6px">' + [['', 'No furniture'], ['lounge', 'Sofa set'], ['dining', 'Dining set'], ['swing', 'Swing']].map(function (f) { return '<button type="button" data-p3f="' + f[0] + '" class="' + (fu === f[0] ? 'on' : '') + '">' + f[1] + '</button>'; }).join('') + '</div>';
    return h;
  }
  function q2(q) { return q.l + ' × ' + q.w + ' ft'; }
  // 283 (owner): ONE customiser base for the whole design studio — big 3D on the left, a stage panel on the right like the planner:
  // done stages collapsed with a summary + ✎, the current one open with its question, later ones locked; price + the button at the bottom.
  // Every designer (pergola now; cabin, bar, feature wall, planters… next) renders its panel with dsStages() and uses dsCss().
  // "See it in my space" is on hold (DS_SOLO): designers open straight on the studio floor — no "which space" screen, no terrace / around steps.
  var DS_SOLO = true;
  // 297 (owner: "sheet ka UI planner jaisa, fonts chhote"): the designers' panel = the planner's guided panel — "Step N of M · stage" + one progress bar,
  // "All steps" opens the stage list, the question below; on phones the 3D sits on top (--ulh, 58 dvh) and the panel is a sheet with a handle (drag 26–84 dvh, tap swaps).
  var DS_ALL = false;
  function dsCss() {
    if (document.getElementById('dsCss')) return; var st = document.createElement('style'); st.id = 'dsCss';
    var CK = 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'white\' stroke-width=\'3\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpath d=\'M5 12l5 5 9-10\'/%3E%3C/svg%3E") center/10px no-repeat';
    st.textContent = /* 390: one header, view tools and size rows in every designer */ '.pg3-ov .pg3-hd.ds-hd{height:56px;box-sizing:border-box;padding:0 12px;gap:10px;border-bottom:1px solid #E7DDCF;background:#fff}.ds-hd .ds-ht{flex:1;min-width:0}.ds-hd .ds-ht b{display:block;flex:none;font:700 15px/1.25 "Plus Jakarta Sans",Inter,sans-serif;color:#2E2E2E;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ds-hd .ds-hs{display:block;font:600 12px Inter,sans-serif;color:#9C4127;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ds-hd .ds-hs:empty{display:none}' +
      '.pg3-ov .ds-hd .ds-hx{flex:none;width:40px;height:40px;padding:0;border-radius:50%;border:0;background:#F3EEE6;font:500 17px Inter,sans-serif;color:#2E2E2E;display:flex;align-items:center;justify-content:center}.pg3-ov .ds-hd .ds-hsp{flex:none;border:1px solid #C26445;background:#FBF1EC;white-space:nowrap;color:#9C4127;border-radius:999px;padding:8px 14px;font:600 13px Inter,sans-serif}' +
      '.ds-z{position:absolute;right:12px;top:12px;display:flex;flex-direction:column;gap:6px;z-index:3}.ds-z button.on{background:#2E2E2E!important;color:#fff}.ds-z button{border:0;background:rgba(255,255,255,.95);width:40px;height:40px;border-radius:10px;font:700 19px Inter,sans-serif;color:#2E2E2E;cursor:pointer;box-shadow:0 1px 5px rgba(0,0,0,.18);padding:0}.cu-st.photo .ds-z,.cu-st.nog .ds-z{display:none}' +
      '.ds-vt{position:absolute;left:12px;top:12px;display:flex;gap:6px;z-index:3}.ds-chip{border:0;background:rgba(255,255,255,.95);border-radius:999px;padding:8px 13px;font:600 13px Inter,sans-serif;color:#2E2E2E;cursor:pointer;box-shadow:0 1px 5px rgba(0,0,0,.18)}' +
      '.ds-lock,.pg3-ft .ds-lock{border:0!important;background:none!important;padding:0!important;margin:0!important;width:auto!important;height:auto!important;box-shadow:none!important;font:600 12.5px Inter,sans-serif!important;color:#9C4127!important;cursor:pointer;text-align:left}#cuPr:has(.ds-lock){display:flex}' +
      '.cu-gcd{margin-bottom:6px}.cu-gcd,.cu-cds .pq-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:4px}.cu-gcd button,.cu-cds .pq-cards button{position:relative;text-align:left;background:#fff;border:1.5px solid #E6DFD6;border-radius:12px;padding:10px 12px;cursor:pointer;font-family:inherit;color:#2E2E2E;min-height:44px}.cu-gcd button b,.cu-cds .pq-cards button b{display:block;font:600 13px/1.3 Inter,sans-serif;padding-right:16px}.cu-gcd button small,.cu-cds .pq-cards button small{display:block;font:400 11.5px/1.35 Inter,sans-serif;color:#6B6660;margin-top:2px}.cu-gcd button.on,.cu-cds .pq-cards button.on{border-color:#C26445;background:#FBEFE9}' +
      '.pg3-ov .pg3-cap{max-width:calc(100% - 210px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-sizing:border-box}' +
      '.cu-szr{grid-column:1/-1;display:flex;align-items:center;gap:8px;padding:8px 12px;border:1px solid #E6DFD6;border-radius:12px;background:#fff}.cu-szr>span{flex:1;font:500 13px Inter,sans-serif;color:#2E2E2E}.cu-szr button{width:32px;height:32px;border-radius:50%;border:1px solid #E6DFD6;background:#fff;font:500 16px Inter,sans-serif;color:#2E2E2E;padding:0;cursor:pointer;flex:none}.cu-szr button[disabled]{opacity:.35}.cu-szr input{width:58px;text-align:center;font:600 14px Inter,sans-serif;padding:6px 4px;border:1px solid #E6DFD6;border-radius:8px;margin:0}.cu-szr em{font-style:normal;font-size:12px;color:#8a857c;margin-left:-4px}.cu-szr b{font:600 14px Inter,sans-serif;min-width:30px;text-align:center}' +
      '@media(max-width:900px){.pg3-ov .pg3-hd.ds-hd{height:auto;min-height:52px;padding:6px 10px!important;gap:8px}.pg3-ov .ds-hd .ds-hsp{padding:7px 10px;font-size:12px}.pg3-ov .ds-hd .ds-hx{width:36px;height:36px}.ds-z button{width:36px;height:36px;font-size:17px}.ds-z{top:10px;right:10px}.ds-vt{top:10px;left:10px}}' +
      '.ds-hsv{flex:none;height:38px;padding:0 13px;border-radius:999px;border:1px solid #E6DFD6;background:#fff;color:#2E2E2E;font:600 13px Inter,sans-serif;display:flex;align-items:center;gap:6px;cursor:pointer}.wz-sidepick{display:flex;align-items:center;gap:10px;margin:2px 0 8px}.wz-sidepick small{font-size:12px;color:#6B6660;line-height:1.4}.wz-sidetabs{flex-wrap:wrap}.wz-sidetabs i{color:#C26445;font-style:normal}' +
      '.ds-ub{flex:none;width:34px;height:34px;border-radius:50%;border:1px solid #E6DFD6;background:#fff;color:#2E2E2E;font-size:16px;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}.ds-ub:disabled{opacity:.35;cursor:default}@media(max-width:420px){.ds-ub{width:30px;height:30px;font-size:14px}}' +
      '.ds-hsm{display:none}@media(max-width:420px){.ds-hsv span{display:none}.ds-hsv{width:36px;padding:0;justify-content:center}.cbs-sp span{display:none}.cbs-sp .ds-hsm{display:inline}.pg3-ov .ds-hd .ds-hsp span{display:none}.pg3-ov .ds-hd .ds-hsp .ds-hsm{display:inline}}' +
      '.ds-sgs{display:flex;flex-direction:column;gap:6px}.ds-sg{border:1px solid #EAE3D9;border-radius:12px;background:#fff}.ds-sg.cur0{border:1.5px solid #2E2E2E}' +
      '.ds-sgh{display:flex;gap:10px;align-items:center;width:100%;border:0;background:none;padding:9px 12px;text-align:left;font:inherit;cursor:pointer;color:inherit;min-height:0;margin:0}' +
      '.ds-sgh i{font-style:normal;width:22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;flex:none;background:#F2EEE7;color:#8A8278}' +
      '.ds-sg.done .ds-sgh i{background:#E7F0DE;color:#3B6D11}.ds-sg.cur0 .ds-sgh i{background:#2E2E2E;color:#fff;font-size:8px}.ds-sgh span{flex:1;min-width:0}.ds-sgh b{display:block;font:600 13px Inter,sans-serif;color:#2E2E2E}' +
      '.ds-sg.lock .ds-sgh,.ds-sg.cur0 .ds-sgh{cursor:default}.ds-sg.lock b{color:#A59C90}.ds-sgh small{display:block;font:400 11.5px Inter,sans-serif;color:#8A8278;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ds-sgh em{font-style:normal;font-size:12px;color:#C26445;font-weight:700}' +
      '.ds-ah{padding:4px 0 0}.ds-ahr{display:flex;align-items:center;justify-content:space-between;gap:10px}.ds-ahr span{font:700 11px Inter,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#C26445;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '.ds-ahr button{flex:none;height:28px;padding:0 10px;border-radius:8px;border:1px solid #E6DFD6;background:#fff;font:500 12px Inter,sans-serif;color:#2E2E2E;cursor:pointer;margin:0}.ds-g.all .ds-ahr button{background:#2E2E2E;color:#fff;border-color:#2E2E2E}' +
      '.ds-apb{display:flex;gap:4px;margin:10px 0 2px}.ds-apb i{flex:1;height:4px;border-radius:2px;background:#E6DFD6}.ds-apb i.d{background:#C26445}.ds-apb i.c{background:#2E2E2E}' +
      '.ds-aall{display:none;margin:10px 0 0;padding:8px;border:1px solid #E6DFD6;border-radius:14px;background:#F7F3EE}.ds-g.all .ds-aall{display:block}.ds-aq{padding:10px 0 4px}' +
      '.ds-hdl{display:none;justify-content:center;align-items:center;width:100%;height:24px;border:0;background:none;padding:0;margin:0;touch-action:none;cursor:grab}.ds-hdl i{width:44px;height:5px;border-radius:4px;background:#CFC5B6}' +
      /* 246: design name + stages, My designs sheet */
      '.ds-life{margin:2px 0 10px;padding:0 0 10px;border-bottom:1px solid #F0EAE1}.ds-nm{display:flex;align-items:center;gap:7px;width:100%;border:0;background:none;padding:2px 0;margin:0;font:600 13px Inter,sans-serif;color:#2E2E2E;cursor:pointer;text-align:left}.ds-nm span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ds-nm em{font-style:normal;font-weight:500;font-size:11.5px;color:#8a857c;flex:none}.ds-nm svg{flex:none;color:#C26445}' +
      '.ds-lf{display:flex;gap:4px;margin:8px 0 0}.ds-lf i{flex:1;font-style:normal;text-align:center;font:600 10.5px Inter,sans-serif;letter-spacing:.02em;color:#A59C90;padding:5px 2px;border-radius:6px;background:#F4F0EA;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ds-lf i.d{background:#F6E3DA;color:#8a3a1f}.ds-lf i.c{background:#C26445;color:#fff}' +
      '.ds-my{position:fixed;inset:0;z-index:420;background:rgba(30,26,22,.42);display:none;align-items:center;justify-content:center;padding:16px}.ds-my.open{display:flex}.ds-myb{background:#fff;border-radius:16px;width:min(440px,100%);max-height:84dvh;overflow:auto;padding:14px 16px 16px;box-shadow:0 12px 40px rgba(0,0,0,.25);font-family:Inter,sans-serif}' +
      '.ds-myh{display:flex;align-items:center;gap:10px;margin:0 0 10px}.ds-myh b{flex:1;font:700 16px "Plus Jakarta Sans",Inter,sans-serif}.ds-myh button{border:1px solid #E6DFD6;background:#fff;border-radius:8px;width:32px;height:32px;cursor:pointer}' +
      '.ds-new{width:100%;height:40px;border:1.5px dashed #C26445;background:#FFF8F2;color:#8a3a1f;border-radius:10px;font:600 13px Inter,sans-serif;cursor:pointer;margin:0 0 10px}.ds-mys{font-size:12px;color:#8a857c;margin:8px 0 0}' +
      '.ds-row{border:1px solid #E6DFD6;border-radius:12px;margin:0 0 8px;overflow:hidden}.ds-row.on{border-color:#C26445}.ds-ro{display:grid;grid-template-columns:1fr auto;gap:2px 10px;width:100%;border:0;background:none;padding:10px 12px;text-align:left;cursor:pointer;font-family:inherit}.ds-ro b{font:600 13px Inter,sans-serif;color:#2E2E2E;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ds-ro small{grid-column:1;font-size:11.5px;color:#8a857c}' +
      '.ds-st{grid-row:1/3;grid-column:2;align-self:center;font:600 10.5px Inter,sans-serif;padding:4px 8px;border-radius:999px;background:#F4F0EA;color:#6B6660}.ds-st.proposal{background:#FBEFE9;color:#8a3a1f}.ds-st.transformation{background:#E7F0DE;color:#3B6D11}' +
      '.ds-ra{display:flex;border-top:1px solid #F0EAE1}.ds-ra button{flex:1;border:0;background:#FBF9F6;padding:8px 4px;font:500 12px Inter,sans-serif;color:#2E2E2E;cursor:pointer}.ds-ra button+button{border-left:1px solid #F0EAE1}.ds-ra button:last-child{color:#B3261E}' +
      /* the question + its controls, planner sizes (pergola + customiser panels) */
      '.pg3-pn .ds-aq .pg3-sh{font:700 19px/1.25 "Plus Jakarta Sans",Inter,sans-serif;color:#2E2E2E;margin:2px 0 4px}.pg3-pn .ds-aq .pg3-note,.pg3-pn .ds-aq .mto-hint{font:400 12.5px/1.5 Inter,sans-serif;color:#6B6660}' +
      '.pg3-pn .ds-aq .pq-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.pg3-pn .ds-aq .pq-cards button{position:relative;padding:10px 12px;border-radius:12px;border-width:1.5px;border-color:#E6DFD6}.pg3-pn .ds-aq .pq-cards button b{font:600 13px/1.3 Inter,sans-serif;display:block;padding-right:16px}.pg3-pn .ds-aq .pq-cards button small{font:400 11.5px/1.35 Inter,sans-serif;color:#6B6660}' +
      '.pg3-pn .ds-aq .pq-cards button.on,.pg3-pn .ds-aq .pq-sw button.on,.pg3-pn .ds-aq .pq-chips button.on{border-color:#C26445;background:#FBEFE9}.pg3-pn .ds-aq .pq-cards button.on::after{content:"";position:absolute;top:8px;right:8px;width:16px;height:16px;border-radius:50%;background:#C26445 ' + CK + '}' +
      '.pg3-pn .ds-aq .pq-add{grid-column:1/-1}.pg3-pn .ds-aq .pq-sw button{font:600 12.5px Inter,sans-serif;padding:8px 10px;border-color:#E6DFD6}.pg3-pn .ds-aq .pq-sw i{width:24px;height:24px}' +
      '.pg3-pn .ds-aq .pq-chips{gap:6px}.pg3-pn .ds-aq .pq-chips button,.pg3-pn .ds-aq .pq-sides button{height:34px;padding:0 12px;font:600 12.5px Inter,sans-serif;border-color:#E6DFD6}.pg3-pn .ds-aq .pq-sub{font:600 13px Inter,sans-serif;margin:14px 0 6px}' +
      '.pg3-pn .ds-aq .pq-sz>div{padding:8px 12px;border-color:#E6DFD6}.pg3-pn .ds-aq .pq-sz span{font:500 13px Inter,sans-serif}.pg3-pn .ds-aq .pq-sz b{font:600 14px Inter,sans-serif;min-width:54px}.pg3-pn .ds-aq .pq-sz button{width:32px;height:32px;font-size:16px;border-color:#E6DFD6}.pg3-pn .ds-aq .pq-sz input{font:600 14px Inter,sans-serif;width:54px;padding:5px 4px}' +
      '.pg3-pn .ds-aq .lb,.pg3-pn .ds-aq .mto-lbl,.pg3-pn .ds-aq label>span{font-size:11px}.pg3-pn .ds-aq .lk-cats button{font-size:12.5px}' +
      '.pg3-pn .ds-aq input[type=number],.pg3-pn .ds-aq select{font-size:14px}.pg3-pn .ds-aq .pg3-pr{margin:12px 0 0;padding:10px 12px;font-size:12px}.pg3-pn .ds-aq .pg3-pr b{font-size:17px}' +
      /* footer: price line + Back | Next, like the planner */
      '.pg3-ov .pg3-ft:has(.ds-ft){padding:0;display:flex;flex-direction:column;z-index:5}.ds-fpr{display:flex;align-items:baseline;gap:8px;padding:9px 16px;border-bottom:1px solid #E6DFD6;background:#F7F3EE;font:500 12px Inter,sans-serif;color:#6B6660}.ds-fpr b{font:700 15px Inter,sans-serif;color:#2E2E2E}.ds-fpr small{margin-left:auto;font-size:11px;color:#8a857c;text-align:right}' +
      '.ds-fpr .pg3-pr{margin:0;padding:0;background:none;font-size:12px;display:flex;align-items:baseline;gap:8px;width:100%}.ds-fpr .pg3-pr b{display:inline;font-size:15px;margin:0}.ds-fpr .pg3-pr small{margin-left:auto}.ds-fpr:empty,.ds-fpr:not(:has(*)):empty{display:none}#cuPr:empty{display:none}.ds-fpr .mto-err{margin:0!important;font-size:12px}' +
      '.ds-ft{display:flex;gap:10px;padding:10px 16px calc(10px + env(safe-area-inset-bottom))}.pg3-ft .ds-ft button{width:auto;flex:1;height:44px;padding:0 14px;border-radius:10px;border:0;background:#2E2E2E;color:#fff;font:600 14px Inter,sans-serif;margin:0}.pg3-ft .ds-ft button.ds-bk{flex:none;padding:0 18px;border:1px solid #E6DFD6!important;background:#fff!important;color:#2E2E2E!important;margin:0}' +
      /* phones: 3D on top, the panel a sheet over it */
      '@media(max-width:900px){.pg3-ov .ds-hdl{display:flex}.pg3-ov .pg3-hd{padding:8px 12px}.pg3-ov .pg3-hd b{font-size:14px}.pg3-ov .pg3-hd button{padding:6px 10px;font-size:12px}' +
      '.pg3-ov .pg3-bd:has(.ds-g){display:block;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch}.pg3-ov .pg3-bd:has(.ds-g)>.pg3-st{position:sticky;top:0;z-index:1;height:var(--ulh,58dvh);min-height:0}' +
      '.pg3-ov .pg3-bd:has(.ds-g)>.pg3-pn{position:relative;z-index:2;margin-top:-14px;border:0;border-top:1px solid #E2D6C4;border-radius:18px 18px 0 0;box-shadow:0 -6px 18px rgba(0,0,0,.08);background:#fff;overflow:visible;min-height:calc(100dvh - var(--ulh,58dvh) - 40px);padding:0 16px 150px}' +
      '.pg3-ov .pg3-bd:has(.ds-g)>.pg3-pn .ds-hdl{margin:0 0 -2px}.pg3-ov .pg3-bd:has(.ds-g) .pg3-cap{bottom:24px;font-size:11px;padding:5px 9px}.pg3-ov .pg3-ft:has(.ds-ft){width:100%;border-left:0;z-index:5;box-shadow:0 -2px 10px rgba(0,0,0,.05)}}';
    document.head.appendChild(st);
    document.addEventListener('click', function (e) { var m = e.target.closest && e.target.closest('[data-dsmy],[data-dsx]'); if (m) { e.stopPropagation(); if (m.hasAttribute('data-dsmy')) dsMy(); else dsAct(m.getAttribute('data-dsx')); return; }
      var dm = e.target.id === 'dsMy' && e.target; if (dm) { dm.classList.remove('open'); return; } }, true);
    document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-dsall]'); if (!b) { if (DS_ALL && e.target.closest && e.target.closest('.ds-aq')) { DS_ALL = false; document.querySelectorAll('.ds-g.all').forEach(function (g2) { g2.classList.remove('all'); var bb = g2.querySelector('[data-dsall]'); if (bb) { bb.textContent = 'All steps ▾'; bb.setAttribute('aria-expanded', false); } }); } return; } e.stopPropagation(); DS_ALL = !DS_ALL; var g = b.closest('.ds-g'); if (g) g.classList.toggle('all', DS_ALL); b.textContent = 'All steps ' + (DS_ALL ? '▴' : '▾'); b.setAttribute('aria-expanded', DS_ALL); }, true);
    document.addEventListener('pointerdown', function (e) { var hd = e.target.closest && e.target.closest('.ds-hdl'); if (!hd) return; if (hd.closest('#mtoCfg') && document.body.classList.contains('cb-studio')) return cbSheetDrag(e); var ov = hd.closest('.pg3-ov'); if (!ov) return; e.preventDefault();
      /* 313c (owner): like the cabin sheet — while dragging only the panel moves (transform, no 3D / layout change per frame); the 3D height is set once on release */
      var y0 = e.clientY, H = innerHeight / 100, h0 = DS_ULH, mx = dsMax(ov), v = h0, moved = false, pn = hd.closest('.pg3-pn') || ov.querySelector('.pg3-pn'), fit = function () { try { window.dispatchEvent(new Event('resize')); } catch (x) {} };
      var cl = function (x) { return Math.max(26, Math.min(mx, x)); }, show = function (x, an) { if (!pn) return; pn.style.transition = an ? 'transform .2s ease' : 'none'; pn.style.transform = 'translateY(' + ((x - h0) * H) + 'px)'; };
      var set = function (x) { DS_ULH = cl(x); if (pn) { pn.style.transition = 'none'; pn.style.transform = ''; } ov.style.setProperty('--ulh', DS_ULH + 'dvh'); };
      var mv = function (ev) { var d = (ev.clientY - y0) / H; if (Math.abs(d) > 1.5) moved = true; if (moved) { v = cl(h0 + d); show(v); } }, up = function () { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
        if (!moved) { v = h0 >= mx - 4 ? 36 : mx; show(v, true); setTimeout(function () { set(v); fit(); setTimeout(fit, 150); }, 210); return; } set(v); fit(); setTimeout(fit, 150); };
      document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up); }, true);
  }
  var DS_ULH = 58, CB_ULH = 58;
  // 313d (owner: "planner jaisa smooth"): like the planner — the options list is one native scroller whose top is a see-through gap the height
  // of the 3D, so a swipe scrolls the white sheet up over the 3D with the phone's own momentum; the handle sets the 3D height live (pointer capture).
  var CBSW = null;
  function cbsWrap(on) {   // 313e: phones — #cbStage + #mtoCfg go into one scroller while the studio is open, back where they were when it closes
    if (on) { if (innerWidth >= 900 || CBSW) return; var st = document.getElementById('cbStage'), cf = document.getElementById('mtoCfg'); if (!st || !cf) return;
      var bd = document.createElement('div'); bd.id = 'cbsBd'; CBSW = { st: st, cf: cf, sp: st.parentNode, sn: st.nextSibling, cp: cf.parentNode, cn: cf.nextSibling, bd: bd };
      document.body.appendChild(bd); bd.appendChild(st); bd.appendChild(cf); bd.scrollTop = 0;
      var ty = null, th = 0, ta = false, B = document.body, mxF = function () { var hdr = parseFloat(getComputedStyle(B).getPropertyValue('--cbsh')) || 96; return Math.max(30, (innerHeight - hdr - 74 - 150) / (innerHeight / 100)); };   /* 356 (owner: "bottom sheet atak gai"): pulling the options down at the top of the list brings the sheet down (bigger 3D), like the handle */
      bd.addEventListener('touchstart', function (ev) { ty = ev.touches.length === 1 && ev.target.closest('#mtoCfg') && !ev.target.closest('.ds-hdl') && bd.scrollTop <= 0 ? ev.touches[0].clientY : null; th = CB_ULH; ta = false; }, { passive: true });
      bd.addEventListener('touchmove', function (ev) { if (ty == null) return; var d = (ev.touches[0].clientY - ty) / (innerHeight / 100); if (!ta) { if (d > 1.2 && bd.scrollTop <= 0) ta = true; else if (d < -1.2) { ty = null; return; } } if (!ta) return; ev.preventDefault(); CB_ULH = Math.max(26, Math.min(mxF(), th + d)); B.style.setProperty('--cbs3d', CB_ULH + 'dvh'); }, { passive: false });
      bd.addEventListener('touchend', function () { if (ta) { try { window.dispatchEvent(new Event('resize')); } catch (x) {} setTimeout(function () { try { window.dispatchEvent(new Event('resize')); } catch (x) {} }, 120); } ty = null; ta = false; }, { passive: true });
      return; }
    if (!CBSW) return; var W = CBSW; CBSW = null;
    try { if (W.sp) W.sp.insertBefore(W.st, W.sn && W.sn.parentNode === W.sp ? W.sn : null); if (W.cp) W.cp.insertBefore(W.cf, W.cn && W.cn.parentNode === W.cp ? W.cn : null); } catch (e) {}
    W.bd.remove();
  }
  function cbSheetDrag(e) {
    e.preventDefault(); var hd = e.target.closest('.ds-hdl'), B = document.body, H = innerHeight / 100, hdr = parseFloat(getComputedStyle(B).getPropertyValue('--cbsh')) || 96, mx = Math.max(30, (innerHeight - hdr - 74 - 150) / H);
    var y0 = e.clientY, h0 = CB_ULH, moved = false, set = function (v) { CB_ULH = Math.max(26, Math.min(mx, v)); B.style.setProperty('--cbs3d', CB_ULH + 'dvh'); }, fit = function () { try { window.dispatchEvent(new Event('resize')); } catch (x) {} };
    try { hd.setPointerCapture(e.pointerId); } catch (x) {}
    var c = document.getElementById('cbsBd'); if (c) c.scrollTop = 0;
    hd.onpointermove = function (ev) { var d = (ev.clientY - y0) / H; if (Math.abs(d) > 1.5) moved = true; if (moved) set(h0 + d); };
    hd.onpointerup = hd.onpointercancel = function () { hd.onpointermove = hd.onpointerup = hd.onpointercancel = null; if (!moved) set(CB_ULH >= mx - 4 ? 36 : mx); fit(); setTimeout(fit, 120); };
  }

  // 298 (owner: "bottom sheet gayab, changes unsave"): the sheet can't be pushed off the screen (the 3D at most what leaves the question visible above the footer),
  // and every designer's choices are kept per design (localStorage outrr_cz_<sku>, 14 days) so a re-opened page or a reload never loses them
  function dsMax(ov) { var hd = ov.querySelector('.pg3-hd'), ft = ov.querySelector('.pg3-ft'), H = innerHeight || 700, px = H - (hd ? hd.offsetHeight : 50) - (ft ? ft.offsetHeight : 120) - 150; return Math.max(30, Math.min(66, px / H * 100)); }
  function dsFit(ov) { if (!ov || innerWidth > 900) return; var mx = dsMax(ov); if (DS_ULH > mx) DS_ULH = mx; ov.style.setProperty('--ulh', DS_ULH + 'dvh'); }
  function czKey() { return 'outrr_cz_' + (S && S.id); }
  function czSave() { if (!S || !S.id || S.lkChild) return; try { localStorage.setItem(czKey(), JSON.stringify({ t: Date.now(), o: S.o, pgS: S.pgS, pq: S.pq, look: S.look, stg: CU && CU.open ? CU.stg : undefined,
    did: S.did, dname: S.dname, dstage: S.dstage, wz: S.wz && PRODS[S.id] && PRODS[S.id].cz.unit === 'cabin' && S.cbsInit ? S.wz : undefined })); } catch (e) {} if (!S.dsHold) { try { uTrack(); } catch (e) {} } dsSave(); }
  function czLoad() { try { var v = JSON.parse(localStorage.getItem(czKey()) || 'null'); if (!v || !v.o || Date.now() - v.t > 14 * 864e5) return;
    Object.keys(v.o).forEach(function (k) { if (v.o[k] != null && v.o[k] !== '') S.o[k] = v.o[k]; }); if (v.pgS) S.pgS = v.pgS; if (v.pq != null) S.pq = v.pq; if (v.look) S.look = v.look; if (v.stg != null) S.czStg = v.stg; if (v.did) { S.did = v.did; S.dname = v.dname; S.dstage = v.dstage; } else if (v.dname) S.dname = v.dname; if (v.wz && v.o.layout) { S.wz = v.wz; S.cbsInit = true; } } catch (e) {} }
  // 246 (owner): My designs in every customiser, like the planner's plans — saved while you customise (design_save, one file per
  // design, updated in place), switch / rename / duplicate / delete from the name button, stages Conceptualisation → Proposal →
  // Transformation set by the database (proposal page / paid order). Signed out: kept on the device only (298).
  var DSV = { t: null, key: '', list: null };
  var STG3 = [['concept', 'Conceptualisation'], ['proposal', 'Proposal'], ['transformation', 'Transformation']];
  function dsOn() { return !!(S && S.id && PRODS[S.id] && PRODS[S.id].cz && ((typeof P3 !== 'undefined' && P3.open) || CU.open || S.studio)); }
  function dsIn() { try { return !!(window.acToken && localStorage.getItem('outrr_session')); } catch (e) { return false; } }
  function dsSave(now) {
    if (!dsOn() || !dsIn() || S.dsHold || S.lkChild) return;   /* 299: a Complete the look piece being set up is not a design of its own */ var b; try { b = propBody(); } catch (e) { return; } delete b._q; var typed = !S.did && S.dname ? S.dname : ''; if (typed) b.name = typed;   /* 395: the name typed for a new design */
    var key = JSON.stringify([S.id, S.did || '', b.cfg, b.name]); if (key === DSV.key && !now) return; clearTimeout(DSV.t);
    DSV.t = setTimeout(async function () { var id0 = S && S.id; try { var r = await authRpc('design_save', { p_id: S.did || null, p: b });
      if (r && r.id && S && S.id === id0) { DSV.key = key; var nw = !S.did; S.did = r.id; S.dname = r.name; S.dstage = r.stage || S.dstage || 'concept'; DSV.list = null; czSaveQuiet(); dsHead(); if (nw && typed) { authRpc('design_rename', { p_id: r.id, p_name: typed }).catch(function () {}); S.dname = typed; dsHead(); } if (nw) toast('Saved to My designs'); } } catch (e) {} }, now ? 0 : 2200);
  }
  // 269 (owner): undo / redo in every customiser + every change logged (design_log → admin History, CRM lead, My designs → History)
  var UH = { k: '', u: [], r: [], last: null, lb: null, at: 0, q: [], t: null, rest: false };
  var USESS = Math.random().toString(36).slice(2, 10);
  function uKey() { return JSON.stringify([S.o, S.look || [], S.wz || null]); }
  function uTrack() { if (!S || !S.id || S.lkChild || UH.rest) return; var id = S.id + '|' + (S.did || ''), k; try { k = uKey(); } catch (e) { return; }
    if (UH.k !== id) { if (UH.k.split('|')[0] === S.id && !UH.k.split('|')[1] && S.did) { UH.k = id; } else { UH.k = id; UH.u = []; UH.r = []; UH.last = UH.lb = k; UH.q = []; uBtns(); return; } }
    if (UH.last == null) { UH.last = UH.lb = k; return; } if (k === UH.last) return;
    if (Date.now() - UH.at > 700) { UH.u.push(UH.last); if (UH.u.length > 40) UH.u.shift(); UH.at = Date.now(); } UH.r = []; UH.last = k; uBtns(); clearTimeout(UH.t); UH.t = setTimeout(uFlush, 4000); }
  function uGo(d) { var from = d < 0 ? UH.u : UH.r, to = d < 0 ? UH.r : UH.u; if (!from.length || !S) return; to.push(uKey()); var v = JSON.parse(from.pop());
    UH.rest = true; try { S.o = v[0]; S.look = v[1]; if (v[2]) S.wz = v[2]; dsRedraw(); } finally { UH.rest = false; } UH.last = uKey(); UH.at = 0; UH.q.push({ a: d < 0 ? 'undo' : 'redo', d: {} }); czSave(); uBtns(); toast(d < 0 ? 'Undone ↶' : 'Redone ↷'); clearTimeout(UH.t); UH.t = setTimeout(uFlush, 4000); }
  function uBtns() { [].slice.call(document.querySelectorAll('[data-dsx="undo"],[data-dsx="redo"]')).forEach(function (b) { b.disabled = !(b.getAttribute('data-dsx') === 'undo' ? UH.u.length : UH.r.length); }); }
  function uBtnHtml() { return '<button type="button" class="ds-ub" data-dsx="undo" aria-label="Undo" title="Undo (Ctrl+Z)"' + (UH.u.length ? '' : ' disabled') + '>↶</button><button type="button" class="ds-ub" data-dsx="redo" aria-label="Redo" title="Redo (Ctrl+Y)"' + (UH.r.length ? '' : ' disabled') + '>↷</button>'; }
  var UN = { material: 'finish', colour: 'colour', l: 'length', w: 'width', h: 'height', n: 'seats', pcs: 'pieces', addons: 'extras', groups: 'options', layout: 'layout', install: 'installation', pin: 'pincode', floor: 'floor' };
  function uDiff(a, b) { var E = [], J = function (v) { return JSON.stringify(v == null ? null : v); }, oa = a[0] || {}, ob = b[0] || {}, ch = [];
    Object.keys(Object.assign({}, oa, ob)).forEach(function (k) { if (k[0] === '_' || J(oa[k]) === J(ob[k])) return; ch.push(UN[k] || k); });
    if (J(a[2]) !== J(b[2]) && ch.indexOf('layout') < 0) ch.push('walls & rooms');
    if (ch.length) E.push({ a: 'option', d: { what: ch.slice(0, 6).join(', '), v: ob.l && ob.w ? (Math.round(ob.l * 100) / 100) + ' × ' + (Math.round(ob.w * 100) / 100) + ' ft' : '' } });
    var la = arr(a[1]).length, lb = arr(b[1]).length; if (la !== lb || J(a[1]) !== J(b[1])) E.push({ a: 'look', d: { n: lb, what: la < lb ? 'added a piece' : la > lb ? 'removed a piece' : 'changed a piece' } });
    return E; }
  async function uFlush() { if (!S || UH.lb == null) return; var k; try { k = uKey(); } catch (e) { return; } if (k !== UH.lb) { try { uDiff(JSON.parse(UH.lb), JSON.parse(k)).forEach(function (e) { UH.q.push(e); }); } catch (e) {} UH.lb = k; }
    if (UH.q.length > 60) UH.q = UH.q.slice(-60); if (!UH.q.length || !S.did || !dsIn()) return; var q0 = UH.q, id = S.did; UH.q = [];
    try { await authRpc('design_log', { p_kind: 'proposal', p_id: id, p_events: q0, p_sess: USESS }); } catch (e) { UH.q = q0.concat(UH.q).slice(-60); } }
  addEventListener('pagehide', function () { try { uFlush(); } catch (e) {} });
  setInterval(function () { try { if (dsOn() && !S.dsHold) uTrack(); } catch (e) {} }, 900);   /* typed sizes / picks that don't redraw the panel */
  document.addEventListener('keydown', function (e) { if (!(e.ctrlKey || e.metaKey) || !dsOn() || (S && S.lkChild) || /input|textarea|select/i.test((e.target && e.target.tagName) || '')) return; var k = String(e.key).toLowerCase(); if (k !== 'z' && k !== 'y') return; if (document.querySelector('#plOv') && document.querySelector('#plOv').style.display !== 'none' && !document.getElementById('mtoPT')) return; e.preventDefault(); uGo(k === 'y' || e.shiftKey ? 1 : -1); });
  async function dsHist() { var ov = document.getElementById('dsMy'); if (!ov) return; var bx = ov.querySelector('.ds-myb'); bx.innerHTML = '<div class="ds-myh"><b>History · ' + esc(S.dname || 'this design') + '</b><button type="button" data-dsx="close" aria-label="Close">✕</button></div><button type="button" class="ds-new" data-dsx="back">← My designs</button><p class="ds-mys">Loading…</p>';
    await uFlush(); var R = []; try { R = arr(await authRpc('my_design_log', { p_kind: 'proposal', p_id: S.did, p_limit: 300 })); } catch (e) {}
    var AN = { option: 'Changed', look: 'Complete the look —', undo: 'Undo', redo: 'Redo', restore: 'outrr team put back an older version', rename: 'Renamed' }, RL = { shared: ' (shared)', team: ' · outrr team', sales: ' · outrr sales' };
    bx.querySelector('.ds-mys').outerHTML = R.length ? R.map(function (r) { var d = r.detail || {}; return '<div class="ds-row"><div class="ds-ro"><small>' + esc(new Date(r.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })) + ' · ' + esc(r.who || '') + (RL[r.role] || '') + '</small><b style="font-weight:500">' + esc((AN[r.action] || r.action) + ' ' + [d.what, d.v].filter(Boolean).join(' · ')) + '</b></div></div>'; }).join('') : '<p class="ds-mys">No changes saved yet.</p>'; }
  function czSaveQuiet() { var h = S.dsHold; S.dsHold = true; czSave(); S.dsHold = h; }
  function dsLife() {   // the design's name (opens My designs) + where it stands
    if (S && S.lkChild) return '<div class="ds-life" hidden></div>';   // 299: a Complete the look piece is part of the design it is set up for
    var st = S.dstage || 'concept', i = STG3.map(function (z) { return z[0]; }).indexOf(st), sv = dsIn(); if (!sv) return '<div class="ds-life" hidden></div>';   /* 391: not signed in → the header's Save button */
    return '<div class="ds-life"><button type="button" class="ds-nm" data-dsmy="1" title="My designs"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg><span>' +
      esc(sv ? (S.dname || 'New design') : 'Sign in to save this design') + '</span><em>' + (sv ? (S.did ? 'Saved' : 'Saving…') : '') + ' ▾</em></button></div>';   /* 326 (owner): no Conceptualisation / Proposal / Transformation strip in the designer's panel */
  }
  function dsHead() { [].slice.call(document.querySelectorAll('.ds-life')).forEach(function (el) { var d = document.createElement('div'); d.innerHTML = dsLife(); el.replaceWith(d.firstChild); }); }
  function dsRedraw() { try { if (typeof P3 !== 'undefined' && P3.open) { draw(); p3Draw(); } else if (CU.open) cuDraw(); else if (S.studio) draw(); } catch (e) {} }
  function dsApply(r) {   // a saved design → the customiser's choices
    var c = r.cfg || {}; S.dsHold = true;
    Object.keys(c).forEach(function (k) { if (k[0] === '_' || c[k] === undefined) return; S.o[k] = k === 'addons' ? arr(c[k]).slice() : k === 'groups' ? Object.assign({}, c[k]) : k === 'layout' ? JSON.parse(JSON.stringify(c[k])) : c[k]; });
    if (c._wz) { S.wz = JSON.parse(JSON.stringify(c._wz)); S.cbsInit = true; } S.look = arr(c._look).slice();
    if (/^\d{6}$/.test(r.pincode || '')) S.o.pin = r.pincode;
    S.did = r.id; S.dname = r.name; S.dstage = r.stage || 'proposal'; S.pgS = 'size'; S.pq = 0; CU.stg = 0; S.czStg = 0;
    S.dsHold = false; czSaveQuiet(); try { var b = propBody(); DSV.key = JSON.stringify([S.id, S.did, b.cfg, b.name]); } catch (e) { DSV.key = ''; }
  }
  function dsNew() { if (!S.o0) return; S.dsHold = true; S.o = JSON.parse(JSON.stringify(S.o0)); S.look = []; S.did = null; S.dname = ''; S.dstage = 'concept'; S.pgS = 'size'; S.pq = 0; CU.stg = 0; S.czStg = 0;
    var m9 = PRODS[S.id].cz; if (m9.unit === 'cabin') { S.cbsInit = false; if (m9.cabin && m9.cabin.layout) { S.o.layout = cbClone(m9.cabin.layout); cbDefaults(m9.cabin, S.o.layout); S.o.material = ''; S.sel = { side: 'front', i: 0 }; S.psel = null; S.wz = wzRead(m9.cabin, S.o.layout); S.wz.step = 0; S.wz.adv = false; } } S.dsHold = false; DSV.key = ''; }   /* 395: a new cabin design starts from the design's layout (S.o0 has none) */
  async function dsList(force) { if (DSV.list && !force) return DSV.list; var r = await authRpc('my_proposals', {}); DSV.list = Array.isArray(r) ? r : []; return DSV.list; }
  function dsAgo(t) { var m = Math.round((Date.now() - new Date(t)) / 6e4); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }); }
  async function dsMy() {
    if (!dsIn()) { if (window.acRequire) window.acRequire(function () { dsSave(true); setTimeout(dsMy, 900); }, 'Sign in to save your designs'); return; }
    var ov = document.getElementById('dsMy'); if (!ov) { ov = document.createElement('div'); ov.id = 'dsMy'; ov.className = 'ds-my'; document.body.appendChild(ov); }
    ov.innerHTML = '<div class="ds-myb" role="dialog" aria-label="My designs"><div class="ds-myh"><b>My designs</b><button type="button" data-dsx="close" aria-label="Close">✕</button></div><p class="ds-mys">Loading…</p></div>'; ov.classList.add('open');
    var L = []; try { L = (await dsList(true)).filter(function (z) { return z.sku === S.id; }); } catch (e) {}
    var nm = short(PRODS[S.id].n);
    ov.querySelector('.ds-myb').innerHTML = '<div class="ds-myh"><b>My designs · ' + esc(nm) + '</b><button type="button" data-dsx="close" aria-label="Close">✕</button></div>' +
      '<button type="button" class="ds-new" data-dsx="new">+ New design</button>' + (S.did ? '<button type="button" class="ds-new" data-dsx="hist">🕘 History of this design</button>' : '') +
      (L.length ? L.map(function (z) { var on = z.id === S.did, st = STG3.filter(function (y) { return y[0] === (z.stage || 'proposal'); })[0] || STG3[1], pr = z.price && z.price.total ? rs(z.price.total) + ' · ' : '';
        return '<div class="ds-row' + (on ? ' on' : '') + '"><button type="button" class="ds-ro" data-dsx="open:' + z.id + '"><b>' + esc(z.name) + '</b><small>' + pr + 'saved ' + dsAgo(z.updated_at) + (on ? ' · open now' : '') + '</small><span class="ds-st ' + st[0] + '">' + st[1] + '</span></button>' +
          '<div class="ds-ra"><button type="button" data-dsx="ren:' + z.id + '">Rename</button><button type="button" data-dsx="dup:' + z.id + '">Duplicate</button><button type="button" data-dsx="del:' + z.id + '">Delete</button></div></div>'; }).join('')
        : '<p class="ds-mys">No saved ' + esc(nm) + ' designs yet — this one saves itself as you customise.</p>') +
      '<p class="ds-mys">All your designs: My account → My designs</p>';
  }
  async function dsAct(a) {
    var ov = document.getElementById('dsMy'), cl = function () { if (ov) ov.classList.remove('open'); };
    if (a === 'close') return cl();
    if (a === 'undo' || a === 'redo') return uGo(a === 'undo' ? -1 : 1);   /* 269 */
    if (a === 'hist') return dsHist();
    if (a === 'back') return dsMy();
    if (a === 'new') { cl(); return dsAskNew(function () { if (S.studio && PRODS[S.id].cz.unit === 'cabin') { window.cbStudio(true, true); } else dsRedraw(); }); }
    var p = a.split(':'), id = p[1], z = (DSV.list || []).filter(function (y) { return y.id === id; })[0];
    if (p[0] === 'open') { if (!z) return; cl(); dsApply(z); dsRedraw(); toast('Opened ' + z.name); return; }
    if (p[0] === 'ren') { var n = window.prompt('Name this design', z ? z.name : ''); if (n == null || !n.trim()) return; var r = await authRpc('design_rename', { p_id: id, p_name: n.trim() }); if (r == null) return toast('Could not rename — try again');
      if (id === S.did) { S.dname = n.trim().slice(0, 140); czSaveQuiet(); dsHead(); } return dsMy(); }
    if (p[0] === 'dup') { var d = await authRpc('design_duplicate', { p_id: id }); if (!d) return toast('Could not duplicate — you may have 100 designs'); toast('Copied as ' + d.name); return dsMy(); }
    if (p[0] === 'del') { if (!window.confirm('Delete "' + (z ? z.name : 'this design') + '"?')) return; var x = await authRpc('proposal_delete', { p_id: id }); if (x == null) return toast('Could not delete — try again');
      if (id === S.did) { S.did = null; S.dname = ''; S.dstage = 'concept'; try { var b = propBody(); DSV.key = JSON.stringify([S.id, '', b.cfg, b.name]); } catch (e) {} czSaveQuiet(); dsHead(); } return dsMy(); }
  }
  // 250 (owner): "Customise" opens the list of your saved designs first (like the planner's plan list) — tabs by stage
  // (Conceptualisation · Proposal · Transformation), this product's designs on top, the other products' in their own section, + A new design
  var DSP = { go: null, tab: '', seen: {}, own: 'mine' };
  /* 396 (owner): shared plans / designs in the same lists — "Shared by X · date" on what others shared with me, "Shared with X · date +n" (people on hover / tap) on mine; filter My projects / Shared with me */
  var SHD = { sum: {}, mine: [] };
  function shLoad() { return Promise.all([authRpc('my_share_summary', {}).catch(function () { return null; }), authRpc('shared_with_me', {}).catch(function () { return null; })]).then(function (r) {
    SHD.sum = {}; arr(r[0]).forEach(function (z) { SHD.sum[z.kind + ':' + z.id] = arr(z.people); }); SHD.mine = arr(r[1]); return SHD; }); }
  function shDt(t) { if (!t) return ''; var d = new Date(t); return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }) + ', ' + d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }).toLowerCase(); }
  function shWho(p) { return p.name || p.email || p.phone || 'Someone'; }
  function shCss() { if (document.getElementById('shCss')) return; var st = document.createElement('style'); st.id = 'shCss'; st.textContent =
    '.sh-flt{display:flex;gap:8px;margin:0 0 12px}.sh-flt button{border:1.5px solid #d6d2c7;background:#fff;border-radius:999px;padding:8px 15px;font:600 13.5px inherit;font-family:inherit;color:#2E2E2E;cursor:pointer}.sh-flt button.on{background:#2E2E2E;border-color:#2E2E2E;color:#fff}.sh-flt em{font-style:normal;opacity:.7;margin-left:4px}' +
    '.sh-tags{display:flex;flex-wrap:wrap;gap:6px;padding:0 14px 10px 14px}.sh-tag{position:relative;display:inline-flex;align-items:center;gap:5px;font-size:12px;line-height:1.3;border-radius:999px;padding:4px 10px;background:#EEF1EA;color:#3F4B36;cursor:default;outline:none}.sh-tag.by{background:#F6E7E0;color:#8A3F27}.sp-ov .sh-tag b,.sh-tag b{font-weight:600;font-size:12px;display:inline;margin:0;font-family:inherit}.sp-ov .sh-pop b{font-size:13px;display:block}.sh-tag em{font-style:normal;font-weight:700;background:#55634A;color:#fff;border-radius:999px;padding:0 6px;font-size:11px}' +
    '.sh-pop{display:none;position:absolute;left:0;top:calc(100% + 6px);z-index:5;background:#fff;color:#2E2E2E;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.18);padding:10px 12px;min-width:240px;max-width:300px}.sh-tag:hover .sh-pop,.sh-tag:focus .sh-pop,.sh-tag:focus-within .sh-pop{display:block}.sh-pop div{padding:6px 0;border-top:1px solid #efebe4}.sh-pop div:first-child{border-top:0}.sh-pop b{display:block;font-size:13px}.sh-pop small{display:block;color:#6b665f;font-size:11.5px}';
    document.head.appendChild(st); }
  function shFilter(attr, cur, nSh) { return '<div class="sh-flt" role="tablist"><button type="button" class="' + (cur === 'mine' ? 'on' : '') + '" data-' + attr + '="own:mine">My projects</button><button type="button" class="' + (cur === 'sh' ? 'on' : '') + '" data-' + attr + '="own:sh">Shared with me' + (nSh ? '<em>' + nSh + '</em>' : '') + '</button></div>'; }
  function shTagMine(kind, id) { var P = SHD.sum[kind + ':' + id]; if (!P || !P.length) return '';
    var pop = P.map(function (p) { return '<div><b>' + esc(shWho(p)) + '</b><small>' + esc([p.name ? (p.email || p.phone || '') : (p.linked ? '' : 'invite waiting'), p.role === 'edit' ? 'can edit' : 'view only', shDt(p.at)].filter(Boolean).join(' · ')) + '</small></div>'; }).join('');
    return '<div class="sh-tags"><span class="sh-tag" tabindex="0">Shared with <b>' + esc(shWho(P[0])) + '</b> · ' + esc(shDt(P[0].at)) + (P.length > 1 ? '<em>+' + (P.length - 1) + '</em>' : '') + '<span class="sh-pop">' + pop + '</span></span></div>'; }
  function shTagBy(z) { return '<div class="sh-tags"><span class="sh-tag by">Shared by <b>' + esc(z.owner || 'Someone') + '</b> · ' + esc(shDt(z.shared_at || z.updated_at)) + ' · ' + (z.role === 'edit' ? 'can edit' : 'view only') + '</span></div>'; }
  /* 395 (owner): every new project — a plan or a design — is named first. o = {title, sub, value, ok, cancel}; cb(name) / o.onCancel() */
  window.outrrAskName = function (o, cb) { o = o || {}; var ov = document.getElementById('nmAsk'); if (!ov) { ov = document.createElement('div'); ov.id = 'nmAsk'; document.body.appendChild(ov);
      var st = document.createElement('style'); st.textContent = '#nmAsk{position:fixed;inset:0;z-index:100001;background:rgba(30,28,25,.45);display:none;align-items:center;justify-content:center;padding:16px}#nmAsk.open{display:flex}#nmAsk .nm-b{background:#fff;border-radius:16px;max-width:420px;width:100%;padding:22px 20px 18px;box-shadow:0 18px 50px rgba(0,0,0,.25);font-family:inherit}#nmAsk h3{margin:0 0 6px;font-size:19px;color:#2E2E2E}#nmAsk p{margin:0 0 14px;font-size:13.5px;color:#6b665f;line-height:1.45}#nmAsk input{width:100%;box-sizing:border-box;border:1.5px solid #d6d2c7;border-radius:10px;padding:12px 13px;font-size:16px;font-family:inherit}#nmAsk input:focus{outline:none;border-color:#C26445}#nmAsk .nm-a{display:flex;gap:10px;justify-content:flex-end;margin-top:16px}#nmAsk button{border:0;border-radius:10px;padding:11px 18px;font-size:14.5px;font-weight:600;cursor:pointer;font-family:inherit}#nmAsk .nm-ok{background:#C26445;color:#fff}#nmAsk .nm-ok:disabled{opacity:.4;cursor:default}#nmAsk .nm-c{background:#f1ede6;color:#2E2E2E}'; document.head.appendChild(st); }
    ov.innerHTML = '<form class="nm-b" role="dialog" aria-modal="true" aria-label="' + esc(o.title || 'Name it') + '"><h3>' + esc(o.title || 'Name it') + '</h3>' + (o.sub ? '<p>' + esc(o.sub) + '</p>' : '') +
      '<input type="text" maxlength="120" autocomplete="off" placeholder="' + esc(o.ph || 'e.g. Sharma terrace, Gurugram') + '" value="' + esc(o.value || '') + '"><div class="nm-a">' + (o.cancel === false ? '' : '<button type="button" class="nm-c">' + esc(o.cancel || 'Cancel') + '</button>') + '<button type="submit" class="nm-ok">' + esc(o.ok || 'Continue') + '</button></div></form>';
    var f = ov.querySelector('form'), inp = f.querySelector('input'), ok = f.querySelector('.nm-ok'), chk = function () { ok.disabled = !inp.value.trim(); };
    inp.addEventListener('input', chk); chk(); ov.classList.add('open'); setTimeout(function () { try { inp.focus(); } catch (e) {} }, 60);
    f.addEventListener('submit', function (e) { e.preventDefault(); var v = inp.value.trim().slice(0, 120); if (!v) return; ov.classList.remove('open'); cb(v); });
    var c = f.querySelector('.nm-c'); if (c) c.addEventListener('click', function () { ov.classList.remove('open'); if (o.onCancel) o.onCancel(); }); };
  function dsAskNew(go) { var nm = short(PRODS[S.id].n); window.outrrAskName({ title: 'Name your new design', sub: 'Give this ' + nm + ' a name so you can find it later — e.g. the home or client it is for.', ph: 'e.g. Sharma terrace ' + nm.toLowerCase(), ok: 'Start designing' }, function (v) { if (S.did || S.dname) dsNew(); S.dname = v; czSaveQuiet(); go(); dsSave(true); }); }
  function dsGate(go) {
    if (!S || !S.id || S.lkChild || S.fromPlan != null) return go();
    if (!dsIn()) { if (!S.did && !S.dname) return dsAskNew(go); return go(); }   /* 395: signed out — a new design is named first (kept on the device) */
    DSP.go = go; DSP.tab = ''; var ov = dspOv(); ov.innerHTML = '<div class="sp-hd"><b>Your designs</b><button type="button" data-dsp="x" aria-label="Close">✕</button></div><div class="sp-bd"><p class="sp-sub">Loading your designs…</p></div>'; ov.classList.add('open'); document.body.classList.add('sp-on');
    var id0 = S.id; DSP.own = 'mine'; Promise.all([dsList(true), shLoad().catch(function () {})]).then(function (R) { var L = R[0]; if (!S || S.id !== id0 || !ov.classList.contains('open')) return; if (!L.some(function (z) { return PRODS[z.sku]; }) && !SHD.mine.some(function (z) { return z.kind === 'proposal' && PRODS[z.sku]; })) { dspClose(); if (S.did) return go(); return dsAskNew(go); } dspPaint(); }   /* 395 (owner): the saved designs + stages page every time Customise opens; nothing saved yet → name the new one */, function () { dspClose(); go(); });
  }
  function dspOv() { propCss(); var ov = document.getElementById('dsPick'); if (!ov) { ov = document.createElement('div'); ov.id = 'dsPick'; ov.className = 'sp-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); document.body.appendChild(ov);
    ov.addEventListener('click', function (e) { var b = e.target.closest('[data-dsp]'); if (b) dspAct(b.getAttribute('data-dsp')); }); } return ov; }
  function dspClose() { var ov = document.getElementById('dsPick'); if (ov) ov.classList.remove('open'); if (!document.querySelector('.sp-ov.open')) document.body.classList.remove('sp-on'); }
  function dspStage(z) { return z.stage || 'proposal'; }
  function dspPaint() {
    shCss(); var shL = SHD.mine.filter(function (z) { return z.kind === 'proposal' && PRODS[z.sku]; }), SH = DSP.own === 'sh';
    var ov = dspOv(), L = SH ? shL.map(function (z) { return Object.assign({}, z, { _sh: 1, stage: z.stage || 'proposal' }); }) : DSV.list || [], mine = L.filter(function (z) { return z.sku === S.id; }), oth = L.filter(function (z) { return z.sku !== S.id && PRODS[z.sku]; });
    if (!DSP.tab) DSP.tab = dspStage(mine[0] || L[0] || {}); var tb = DSP.tab, nm = short(PRODS[S.id].n);
    var row = function (z, other) { var on = z.id === S.did && !other, pr = z.price && z.price.total ? rs(z.price.total) : '', im = ''; try { im = window.frontImg ? window.frontImg(z.sku) : ''; } catch (e) {}
      if (z._sh) return '<div class="sp-row"><button type="button" data-dsp="so:' + z.id + '">' + (im ? '<img class="dsp-im" src="' + esc(im) + '" alt="" loading="lazy">' : '<i>◇</i>') + '<span><b>' + esc(z.name) + '</b><small>' + esc([other ? short(PRODS[z.sku].n) : '', pr, 'updated ' + dsAgo(z.updated_at)].filter(Boolean).join(' · ')) + '</small></span></button>' + shTagBy(z) + '</div>';
      return '<div class="sp-row"><button type="button" data-dsp="o:' + z.id + '">' + (im ? '<img class="dsp-im" src="' + esc(im) + '" alt="" loading="lazy">' : '<i>' + (other ? '◇' : '✎') + '</i>') + '<span><b>' + esc(z.name) + '</b><small>' + esc([other ? short(PRODS[z.sku].n) : '', pr, 'saved ' + dsAgo(z.updated_at), on ? 'open now' : ''].filter(Boolean).join(' · ')) + '</small></span></button>' + shTagMine('proposal', z.id) +
        '<div class="sp-acts"><button type="button" data-dsp="ren:' + z.id + '">✎ Rename</button><button type="button" data-dsp="dup:' + z.id + '">⧉ Duplicate</button><button type="button" data-dsp="del:' + z.id + '">🗑 Delete</button></div></div>'; };
    var m1 = mine.filter(function (z) { return dspStage(z) === tb; }), o1 = oth.filter(function (z) { return dspStage(z) === tb; }), tl = STG3.filter(function (z) { return z[0] === tb; })[0][1];
    ov.innerHTML = '<div class="sp-hd"><b>Your designs</b><button type="button" data-dsp="x" aria-label="Close">✕</button></div><div class="sp-bd">' +
      '<h2>Which design do you want to open?</h2><p class="sp-sub">Your saved designs, by stage. Open one as you left it, or start a new ' + esc(nm) + '.</p>' +
      (shL.length || SH ? shFilter('dsp', DSP.own, shL.length) : '') + stTabs(STG3, L.filter(function (z) { return PRODS[z.sku]; }), tb, 'dsp', 'tab:') +
      '<p class="dsp-h">' + esc(nm) + '</p><div class="sp-list">' + m1.map(function (z) { return row(z, false); }).join('') +
      (m1.length ? '' : '<p class="sp-sub st-none">No ' + esc(nm) + ' designs ' + (SH ? 'shared with you ' : '') + 'in ' + esc(tl) + '.</p>') +
      (SH ? '' : '<button type="button" data-dsp="new" class="sp-new"><i>＋</i><span><b>A new design</b><small>Start ' + esc(nm) + ' afresh — your saved designs stay as they are</small></span></button>') + '</div>' +
      (o1.length ? '<p class="dsp-h">Other designs</p><div class="sp-list">' + o1.map(function (z) { return row(z, true); }).join('') + '</div>' : '') +
      '<p class="sp-sub" style="margin-top:18px">All your designs are also in My account → My designs.</p></div>';
  }
  async function dspAct(a) {
    if (a === 'x') return dspClose();
    if (a.indexOf('tab:') === 0) { DSP.tab = a.slice(4); return dspPaint(); }
    if (a.indexOf('own:') === 0) { DSP.own = a.slice(4); DSP.tab = ''; return dspPaint(); }
    if (a.indexOf('so:') === 0) { var sid = a.slice(3); dspClose(); try { var sp = await authRpc('shared_proposal_get', { p_id: sid }); if (sp && window.mtoOpenProposal) return window.mtoOpenProposal(sp.sku, sp.cfg, sp.pincode); } catch (e) {} return toast('Could not open — it may not be shared with you any more'); }
    if (a === 'new') { dspClose(); return dsAskNew(function () { try { draw(); } catch (e) {} if (DSP.go) DSP.go(); }); }
    var p = a.split(':'), id = p[1], z = (DSV.list || []).filter(function (y) { return y.id === id; })[0]; if (!z) return;
    if (p[0] === 'o') { dspClose(); if (z.sku !== S.id) return window.mtoOpenDesign(z); dsApply(z); try { draw(); } catch (e) {} if (DSP.go) DSP.go(); return; }
    if (p[0] === 'ren') { var n = window.prompt('Name this design', z.name || ''); if (n == null || !n.trim()) return; var r = await authRpc('design_rename', { p_id: id, p_name: n.trim() }); if (r == null) return toast('Could not rename — try again');
      z.name = n.trim().slice(0, 140); if (id === S.did) { S.dname = z.name; czSaveQuiet(); } return dspPaint(); }
    if (p[0] === 'dup') { var d = await authRpc('design_duplicate', { p_id: id }); if (!d) return toast('Could not duplicate — you may have 100 designs'); toast('Copied as ' + d.name); await dsList(true); DSP.tab = 'concept'; return dspPaint(); }
    if (p[0] === 'del') { if (!window.confirm('Delete "' + z.name + '"? This cannot be undone.')) return; var x = await authRpc('proposal_delete', { p_id: id }); if (x == null) return toast('Could not delete — try again');
      if (id === S.did) { S.did = null; S.dname = ''; S.dstage = 'concept'; czSaveQuiet(); } var L = await dsList(true); if (!L.length) { dspClose(); return DSP.go && DSP.go(); } return dspPaint(); }
  }
  window.mtoOpenDesign = function (r) {   // My account → My designs → Open: the product page, those choices, its customiser
    if (!r || !PRODS[r.sku]) return toast('This design is not on the store now'); try { openProduct(r.sku); } catch (e) { return; }
    var n = 0; (function w() { if (!S || S.id !== r.sku || !S.pdp) { if (n++ < 80) return setTimeout(w, 100); return; } dsApply(r); draw(); window.mtoCustomise(true); })();
  };
  // stages: [{k, t, sum}] · cur: index of the open one · body: its question (html) · go: the data attribute that opens a stage (data-<go>="k")
  var DS_HS = '';
  function dsHsSet() { document.querySelectorAll('.ds-hd .ds-hs').forEach(function (e) { e.textContent = DS_HS; }); }
  function dsHeadBar(nm, k, space, lp) {   /* 390 (owner): ← · name + step · See it in my space · ✕ — the cabin studio's header for every designer */
    dsCss(); var a = 'data-' + k + '="close"';
    return '<div class="pg3-hd ds-hd"><button type="button" class="ds-hx" ' + a + ' aria-label="' + (lp ? 'Back without saving' : 'Back to the product') + '">←</button><div class="ds-ht"><b>' + esc(nm) + '</b><small class="ds-hs">' + esc(DS_HS) + '</small></div>' + (lp ? '' : uBtnHtml()) + (lp ? '' : '<button type="button" class="ds-hsv" data-dsmy="1" aria-label="Save this design"><svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 3h12v18l-6-4-6 4z"/></svg><span>Save</span></button>') +
      (space ? '<button type="button" class="ds-hsp" data-' + k + '="space">📍 <span>See it in my space</span><span class="ds-hsm">My space</span></button>' : '') + (lp ? '' : '<button type="button" class="ds-hx" ' + a + ' aria-label="Close">✕</button>') + '</div>'; }
  // 421 (owner): every designer's light chip goes round Day → Evening (sunset sky, lights on) → Night; it shows the look now
  function todN(v) { return !v ? 'eve' : v === 'eve' ? true : false; }
  function todT(v) { return v === 'eve' ? '🌇 Evening' : v ? '🌙 Night' : '☀ Day'; }
  var DS_PAN = false;
  function dsTools(k) { return '<div class="ds-z"><button type="button" data-' + k + 'z="pan" class="' + (DS_PAN ? 'on' : '') + '" aria-label="Move the model" title="Move: drag to slide the model (two fingers / right-drag always move it)">✋</button><button type="button" data-' + k + 'z="in" aria-label="Zoom in">+</button><button type="button" data-' + k + 'z="out" aria-label="Zoom out">−</button><button type="button" data-' + k + 'z="home" aria-label="Back to the start view">⌖</button></div>'; }
  function dsStages(stages, cur, body, go) {
    dsCss(); var n = stages.length, g = stages[cur] || { t: '' }; DS_HS = 'Step ' + (cur + 1) + ' of ' + n + ' · ' + g.t; setTimeout(dsHsSet, 0);
    var all = '<div class="ds-aall"><div class="ds-sgs">' + stages.map(function (s, i) {
      if (i === cur) return '<div class="ds-sg cur0"><div class="ds-sgh"><i>●</i><span><b>' + esc(s.t) + '</b><small>You are here</small></span></div></div>';
      if (i < cur) return '<div class="ds-sg done"><button type="button" class="ds-sgh" data-' + go + '="' + esc(s.k) + '"><i>✓</i><span><b>' + esc(s.t) + '</b>' + (s.sum ? '<small>' + esc(s.sum) + '</small>' : '') + '</span><em>✎</em></button></div>';
      return '<div class="ds-sg lock"><div class="ds-sgh"><i>' + (i + 1) + '</i><span><b>' + esc(s.t) + '</b></span></div></div>';
    }).join('') + '</div></div>';
    if (S && S.studio) setTimeout(function () { if (S && S.studio) czSave(); }, 0);   // 246: the cabin studio saves like the others
    return '<div class="ds-g' + (DS_ALL ? ' all' : '') + '"><button type="button" class="ds-hdl" aria-label="Drag to resize"><i></i></button>' + dsLife() + '<div class="ds-ah"><div class="ds-ahr"><span>' + esc(g.t) + '</span><button type="button" data-dsall aria-expanded="' + DS_ALL + '">All steps ' + (DS_ALL ? '▴' : '▾') + '</button></div><div class="ds-apb">' +
      stages.map(function (s, i) { return '<i class="' + (i < cur ? 'd' : i === cur ? 'c' : '') + '"></i>'; }).join('') + '</div></div>' + all + '<div class="ds-aq">' + body + '</div></div>';
  }
  var PG_ORD = DS_SOLO ? ['size', 'look', 'extras', 'ctl'] : ['size', 'look', 'extras', 'around'];   // 299: Complete the look is its own stage
  function pgStep() { var k = S.pgS === 'design' || !S.pgS ? 'size' : S.pgS; return PG_ORD.indexOf(k) >= 0 ? k : 'size'; }
  function p3Steps() {   // Terrace → Size → Look → Extras → Around → Proposal (the proposal only from the last step)
    var terr = S.site && S.site.kind === 'terrace', cur = S.pgW ? 0 : PG_ORD.indexOf(pgStep()) + 1, L = [terr ? 'Terrace' : 'Space', 'Size', 'Look', 'Extras', 'Around', 'Proposal'], K = ['site'].concat(PG_ORD);
    return '<div class="pg3-stp">' + L.map(function (t, i) { var dn = i < cur, on = i === cur, can = i < 5 && i !== cur && !(i === 0 && !terr) && (i < cur || !S.pgW);
      return '<button type="button"' + (can ? ' data-p3s="' + K[i] + '"' : ' disabled') + ' class="' + (on ? 'on' : dn ? 'dn' : '') + '">' + (dn ? '✓ ' : '') + (i + 1) + ' · ' + t + '</button>'; }).join('') + '</div>';
  }
  function p3Ft() {   // the footer follows the step: nothing while setting up the terrace, Next through the design, the planner + proposal at the end
    if (S.pgW) return tsLast() ? '<button type="button" data-p3="wdone">Done — put the pergola on it →</button>' : '<button type="button" data-ts="tsq:1">Next →</button>'; var k = pgStep(), NX = { size: 'Next — the look →', look: 'Next — extras →', extras: 'Next — add things around it →' };
    var sv = S.fromPlan != null ? '<button type="button" data-p3="toplan"' + (k === 'extras' || k === 'around' ? '' : ' class="pg3-sec"') + '>View in plan →</button>' : '';
    if (!DS_SOLO && S.fromPlan != null && (k === 'extras' || k === 'around')) return sv;
    if (DS_SOLO && k !== 'around') {   /* 388: from the plan too — Back | Save & view in plan | Next */   // 297: price line + Back | Next, like the planner
      var dq = p3Q(k), last = k === PG_ORD[PG_ORD.length - 1] && dq.i >= dq.n - 1, first = k === 'size' && dq.i === 0, pr = '';
      if (mtoOk()) { var pz = null; try { pz = priceR(S.id, PRODS[S.id].cz, S.o, PCT); } catch (e) {} if (pz && pz.ok) { var lt = lookTot(); pr = '<div class="ds-fpr"><span>' + (lt ? 'Design + look' : 'Your price so far') + '</span><b>' + rs(pz.total + lt) + '</b><small>' + (lt ? 'design ' + rs(pz.total) + ' · look ' + rs(lt) + ' · ' : '') + 'incl. GST' + (pz.install && pz.install.amount ? ' + installation' : '') + '</small></div>'; } } else pr = '<div class="ds-fpr"><button type="button" class="ds-lock" data-p3="unlock">🔒 Sign in to see your price</button></div>';   // 390
      var toCtl = !last && dq.i >= dq.n - 1, nxT = toCtl ? { look: 'Look', extras: 'Extras', ctl: 'Complete the look' }[PG_ORD[PG_ORD.indexOf(k) + 1]] || '' : '';   /* 392: Next says where it goes */
      if (S.fromPlan != null) return pr + '<div class="ds-ft">' + (first ? '' : '<button type="button" class="ds-bk" data-p3="back">Back</button>') + (last ? '<button type="button" data-p3="toplan">✓ Done — back to my plan</button>' : '<button type="button" data-p3="next">' + (nxT ? 'Next: ' + nxT + ' →' : 'Next →') + '</button>') + '</div>';
      return pr + '<div class="ds-ft">' + (first ? '' : '<button type="button" class="ds-bk" data-p3="back">Back</button>') + (last ? '<button type="button" data-p3="done">' + (lookArr().length ? 'See my proposal →' : 'Skip & see my proposal →') + '</button>' : '<button type="button" data-p3="next">' + (nxT ? 'Next: ' + nxT + ' →' : 'Next →') + '</button>') + '</div>'; }
    if (k !== 'around') { var cq = p3Q(k); return sv + '<button type="button" data-p3="next">' + (cq.i < cq.n - 1 ? 'Next →' : NX[k]) + '</button>'; }
    return '<button type="button" class="plan-card" data-p3="plan"><span>🗺️</span><span><b>Plan the whole ' + (S.site && S.site.kind === 'terrace' ? 'terrace' : 'lawn') + '</b><small>Seating, planters, a bar, a cabin… with this pergola, in the planner</small></span><i>→</i></button><button type="button" data-p3="done">' + (mtoOk() ? 'Done — see my proposal' : 'Done — see my price') + '</button>';
  }
  // 202: inside each step one kind of question at a time (a wizard within the wizard): Size → height → layout → where; finish → colour → roof…; add-ons → deck
  // 299 (owner): Complete the look — one module for every outrr studio (pergola, feature wall, cabin, planters, bar).
  // Picks live in S.look [{k, id, n, side, o, pr}] (kept per design by czSave, sent with the proposal). Ready-made pieces are listed;
  // a Made to Order piece opens its own customiser on top, filled from this design (size, which side) and editable, and is saved back here.
  // Only up to the proposal for now — never put into the cart from here.
  var LOOKC = [
    { k: 'planters', t: 'Planters', col: 'planters', cat: 'planter', bad: /soil|fertili|compost|tool|seed|grow ?bag|fabric|cocopeat/i },
    { k: 'furniture', t: 'Furniture', col: 'furniture', not: /swing|jhool|jhul/i },
    { k: 'plants', t: 'Plants', col: 'plants', cat: 'plant', rts: 1, bad: /fruit|berry|spic|seed|herb|vegetable|tulsi|medicin|mango|lemon|guava|chilli|tomato|grow ?bag|soil|fertili|compost|combo|tool|curry|jabuticaba|jamun|\bfig\b|cherry|apple|orange|lychee|litchi|papaya|grape|pomegranate|anar|amla|chikoo|sapota|peach|plum|avocado|dragon|kiwi|mulberry|tej patta|bay leaf|clove|cinnamon|cardamom|pepper|stevia|mint|ajwain|lemongrass|banana plant|coconut|cashew|almond|lime\b|mosambi|kinnow|custard|jackfruit|star fruit|karonda|bael|kokum/i },
    { k: 'sculptures', t: 'Sculptures', col: 'sculptures', cat: 'sculpture' },
    { k: 'lights', t: 'Lights', col: 'lighting', first: /cane|rattan|wicker/i, bad: /trunk|storage|basket/i, cat: 'lights' },
    { k: 'firepit', t: 'Fire pits', col: 'fire-pits', not: /grill|bbq|stove|cooker/i, cat: 'firepit' },   /* 311: ready-made fire pits + log holders, real 3D (rts3d.js) */
    { k: 'bbq', t: 'BBQ & grills', col: 'fire-pits', has: /grill|bbq|stove|cooker/i, cat: 'bbq' },
    { k: 'feature', t: 'Feature walls', col: 'feature-walls', cat: 'feature' },
    { k: 'partition', t: 'Partition walls', col: 'privacy-screens', re: /^MTO-PT-/, cat: 'privacy' },
    { k: 'bar', t: 'Bar counters', col: 'bar-counters', not: /food|buffet|kitchen|grill|bbq|rack|bottle/i, cat: 'bar' },
    { k: 'food', t: 'Food counters', col: 'bar-counters', has: /food|buffet|kitchen|grill|bbq/i, cat: 'counter' },
    { k: 'swing', t: 'Swings', col: 'furniture', has: /swing|jhool|jhul/i, cat: 'swing' },
    { k: 'geyser', t: 'Geyser fountains', col: 'water-features', re: /^MTO-TG-/, cat: 'water' },
    { k: 'bench', t: 'Benches', col: 'furniture', re: /^MTO-BN-/, cat: 'bench' }
  ];
  // which categories each studio offers, and where a piece goes first [side, how many]
  var LOOKSET = { furn: ['planters', 'plants', 'lights'], pergola: ['planters', 'furniture', 'plants', 'lights', 'firepit', 'bbq', 'feature', 'partition', 'bar', 'food', 'swing'], fw: ['plants', 'planters', 'sculptures', 'firepit', 'lights'],
    cabin: ['furniture', 'planters', 'plants', 'lights', 'firepit', 'bbq', 'feature', 'bar', 'swing'], bar: ['furniture', 'plants', 'planters', 'lights', 'bbq', 'food'], planter: ['plants', 'sculptures', 'furniture', 'lights', 'firepit'], screen: ['plants', 'planters', 'geyser', 'bench', 'firepit', 'lights'], water: ['plants', 'planters', 'bench', 'sculptures', 'lights'],
    deck: ['furniture', 'planters', 'plants', 'lights', 'firepit', 'swing'], vg: ['plants', 'planters', 'bench', 'sculptures', 'lights'], gf: ['furniture', 'plants', 'planters', 'lights'], sc: ['plants', 'planters', 'bench', 'lights'], bench: ['plants', 'planters', 'lights', 'firepit'], gate: ['plants', 'planters', 'lights'], rail: ['planters', 'plants', 'furniture', 'lights'], ac: ['plants', 'planters'], cp: ['planters', 'plants', 'furniture', 'lights'] };
  var LK_SIDES = { furn: ['sides', 'left', 'right', 'front'], pergola: ['under', 'sides', 'left', 'right', 'front', 'back'], fw: ['sides', 'left', 'right', 'front'], cabin: ['under', 'front', 'right'], bar: ['sides', 'left', 'right', 'front'], planter: ['front', 'right'], screen: ['sides', 'left', 'right', 'front'], water: ['sides', 'left', 'right', 'front'],
    deck: ['under', 'sides', 'left', 'right', 'front'], vg: ['sides', 'left', 'right', 'front'], gf: ['sides', 'left', 'right', 'front'], sc: ['sides', 'left', 'right', 'front'], bench: ['sides', 'left', 'right', 'front'], gate: ['sides', 'left', 'right'], rail: ['under'], ac: ['sides', 'left', 'right', 'front'], cp: ['front', 'sides', 'left', 'right'] };
  var LK_SN = { inside: 'Inside', under: 'Under it', sides: 'Both sides', left: 'Left', right: 'Right', front: 'In front', back: 'Behind' };
  var LK_DEF = {
    furn: { planters: ['sides', 2], plants: ['right', 1], lights: ['sides', 2] },
    pergola: { firepit: ['front', 1], bbq: ['right', 1], furniture: ['under', 1], swing: ['under', 1], planters: ['sides', 2], plants: ['sides', 2], lights: ['sides', 2], feature: ['back', 1], partition: ['left', 1], bar: ['right', 1], food: ['right', 1] },
    fw: { firepit: ['front', 1], plants: ['left', 1], planters: ['sides', 2], sculptures: ['right', 1] },
    cabin: { firepit: ['front', 1], bbq: ['right', 1], furniture: ['under', 1], planters: ['right', 2], plants: ['front', 2], lights: ['front', 2], feature: ['right', 1], bar: ['right', 1], swing: ['front', 1] },
    bar: { bbq: ['right', 1], furniture: ['front', 1], plants: ['sides', 2], planters: ['sides', 2], lights: ['sides', 2], food: ['right', 1] },
    planter: { firepit: ['front', 1], plants: ['front', 2], sculptures: ['front', 1], furniture: ['front', 1], lights: ['right', 2] },
    screen: { firepit: ['front', 1], lights: ['sides', 2], plants: ['sides', 2], planters: ['sides', 2], geyser: ['front', 1], bench: ['front', 1] },
    water: { lights: ['sides', 2], plants: ['sides', 2], planters: ['sides', 2], bench: ['front', 1], sculptures: ['right', 1] },
    deck: { furniture: ['under', 1], planters: ['sides', 2], plants: ['sides', 2], lights: ['sides', 2], firepit: ['front', 1], swing: ['right', 1] },
    vg: { plants: ['sides', 2], planters: ['sides', 2], bench: ['front', 1], sculptures: ['right', 1], lights: ['sides', 2] },
    gf: { furniture: ['front', 1], plants: ['sides', 2], planters: ['sides', 2], lights: ['sides', 2] },
    sc: { plants: ['sides', 2], planters: ['sides', 2], bench: ['left', 1], lights: ['sides', 2] },
    bench: { plants: ['sides', 2], planters: ['sides', 2], lights: ['sides', 2], firepit: ['front', 1] },
    gate: { plants: ['sides', 2], planters: ['sides', 2], lights: ['sides', 2] },   /* never in front of the opening */
    rail: { planters: ['under', 1], plants: ['under', 2], furniture: ['under', 1], lights: ['under', 2] },
    cp: { planters: ['front', 2], plants: ['front', 2], furniture: ['front', 1], lights: ['front', 2] },   /* 400: along the parapet, on the terrace side */   /* on the balcony slab, behind the railing */
    ac: { plants: ['sides', 2], planters: ['sides', 2] } };
  var LK_SZ = { sofa: [8, 6, 3], dining: [7, 6, 3.2], chair: [2.5, 2.5, 3], bench: [5, 2, 1.6], table: [3, 3, 2.5], stool: [1.5, 1.5, 2.6], swing: [6, 4.5, 7], planter: [2, 2, 3.5], plant: [2, 2, 5], feature: [10, 0.6, 8], privacy: [8, 0.5, 6], bar: [8, 2.5, 3.6], counter: [8, 2.5, 3], lights: [1.4, 2.2, 7.5], firepit: [2.4, 2.4, 1.6], bbq: [2.6, 1.4, 3], sculpture: [2, 2, 4], water: [3.5, 3.5, 2] };
  var RTS_DIM = {'S9-BBQ10': [2.2, 1.3, 2], 'S9-BBQ20': [1.5, 1.5, 1.6], 'S9-BBQ30': [2.6, 2.6, 1.3], 'S9-BP1000': [1.8, 1.8, 3.2], 'S9-BP100D': [2.6, 2.6, 1.7], 'S9-BP1100': [2.8, 2.8, 1.2], 'S9-BP1100-HD': [2.4, 2.4, 1.3], 'S9-BP1200': [2.6, 2.6, 1.4], 'S9-BP1300': [1.8, 1.8, 2.8], 'S9-BP1400': [1.4, 1.4, 2.5], 'S9-BP1500': [2.2, 2.2, 2.4], 'S9-BP1600': [2.6, 2.6, 1.4], 'S9-BP1700': [1.4, 1.4, 2.5], 'S9-BP1800': [3, 3, 1.3], 'S9-BP1900': [1.4, 1.2, 2.6], 'S9-BP200': [2.2, 2.2, 1.3], 'S9-BP2000': [1.8, 1.8, 3.4], 'S9-BP2200': [1.9, 1.9, 2.8], 'S9-BP2300': [1.5, 0.9, 3.6], 'S9-BP300': [2.6, 2.6, 1.8], 'S9-BP400': [2.2, 2.2, 2.4], 'S9-BP500': [2.6, 2.6, 1], 'S9-BP700': [1.9, 1.9, 2.7], 'S9-BP800': [2.8, 2.8, 1.2], 'S9-BP900': [1.8, 1.8, 3.1], 'S9-BPA1': [2.2, 1.1, 1], 'S9-BBQ120-KABAB': [2.8, 1.3, 2.9], 'S9-BBQ120-PRO': [2.6, 1.6, 3.2], 'S9-BBQ130': [2.2, 1.6, 1.1], 'S9-BBQ140': [2.6, 1.6, 3.3], 'S9-BBQ150': [3, 1.6, 3.3], 'S9-BBQ40': [2.2, 1.4, 1.4], 'S9-BBQ50': [2.2, 1.3, 1.3], 'S9-BBQ60': [2.4, 1.1, 1.7], 'S9-BBQ70': [2.2, 1.2, 1.2], 'S9-BBQ80': [3.2, 1.7, 1.8], 'S9-BP600': [2.6, 2.6, 1.8], 'S9-RS1': [1.5, 1, 2.5]};   /* 311: = rts3d.js DIM (keep the same) — ready-made fire pits / BBQs */
  var RTS_LT = { 'S4-PRODUCT_04': [0.9, 0.9, 0.75], 'S4-PRODUCT_18': [0.9, 0.9, 2] };   /* floor / table lamps; every other cane light hangs (from the pergola, else on a lamp stand 1.4 × 2.2 × 7.5 ft) */
  var BN_LIN = function (a, b, h) { return function (n) { return [a * n + b, h[0], h[1]]; }; }, BN_FIX = function (L, D, H) { return function (n) { var k = Math.max(1, n / 8); return [L * k, D * k, H]; }; };
  var BN_FP = { LS: BN_LIN(2, 0, [1.54, 1.5]), LB: BN_LIN(2, 0, [1.54, 2.7]), JB: BN_LIN(2, 0, [1.54, 2.8]), CF: BN_LIN(2, 0, [1.54, 1.5]), PC: BN_LIN(2, 0, [1.97, 1.35]), GP: BN_LIN(2, 0.1, [1.74, 1.5]), FW: BN_LIN(2, 0, [1.48, 1.55]),
    WB: BN_LIN(2, 0, [2.13, 3]), PB: BN_LIN(2, 1, [3.9, 2.7]), PE: BN_LIN(2, 5.3, [3.72, 2.2]), GR: BN_LIN(2, 5.5, [3.72, 2.2]), PS: function (n) { return [Math.ceil(n / 2) * 2, 5.6, 2.5]; }, IP: function (n) { return [n + 0.6, 4.9, 2.2]; },
    CB: function (n) { var s = 4.92 * Math.sqrt(n / 6); return [s, s * 1.49, 1.4]; }, LC: function (n) { var a = Math.max(2, n / 2) * 2 + 1.7; return [a, a, 2.2]; }, SP: function (n) { return [Math.ceil(n / 2) * 2 + 1.84, 5.23, 3]; },
    AB: function (n) { return [n * 1.95, 2.4 + n * 0.4, 2.7]; }, AC: function (n) { return [n * 1.95, 1.5 + n * 0.33, 1.5]; }, CP: function (n) { return [n * 2.3 + 2, 4.2 + n * 0.45, 2.7]; }, SW: function (n) { return [n * 2 + 1.5, 2.9, 1.5]; },
    HM: function (n) { var k = Math.max(0.8, n / 5); return [9.8 * k + 0.2, 5.8 * k, 3.2]; }, RT: BN_FIX(6.94, 6.94, 1.5), TS: BN_FIX(6.96, 6.96, 1.5) };
  var LK_PL = ['OLIVE', 'BLACKFICUS', 'PACHIRA', 'ARECA', 'RHAPIS', 'FISHTAIL', 'BAMBOO', 'PHOENIX', 'LIVISTONA', 'CYCAS', 'FOXTAIL', 'TRAVELLER', 'BANANA', 'HIBISCUS', 'IXORA', 'MOGRA', 'CHANDNI', 'RAATKIRANI', 'TECOMA', 'KANER', 'ADENIUM', 'BIRDPARADISE', 'CROTON', 'CORDYLINE', 'SCHEFFLERA', 'SONGOFINDIA', 'KAMINI', 'DURANTA', 'FICUSPANDA', 'MORPANKHI', 'FOUNTAINGRASS', 'AGAVE', 'SNAKEPLANT', 'BOUGAINVILLEA', 'MADHUMALTI', 'CHAMPA'];
  function lookC(k) { return LOOKC.filter(function (c) { return c.k === k; })[0]; }
  function lookHost(id) { id = id || (S && S.id); var x = PRODS[id] || {}; return isPg(id) ? 'pergola' : isFn(id) ? 'furn' : isFw(id) ? 'fw' : x.cz && x.cz.unit === 'cabin' ? 'cabin' : isBar(id) ? 'bar' : /^MTO-PL-[A-Z]/.test(String(id || '')) ? 'planter' : isScr(id) ? 'screen' : isWtr(id) ? 'water' : /^MTO-DK-/.test(String(id || '')) ? 'deck' : /^MTO-VG-/.test(String(id || '')) ? 'vg' : /^MTO-GF-/.test(String(id || '')) ? 'gf' : /^MTO-SC-/.test(String(id || '')) ? 'sc' : isBn(id) ? 'bench' : isGt(id) ? 'gate' : isRl(id) ? 'rail' : isCp(id) ? 'cp' : isAc(id) ? 'ac' : ''; }   /* 378: Complete the look in 8 more designers */
  function lookCats() { return (LOOKSET[lookHost()] || []).map(lookC).filter(Boolean); }
  function lookList(c) {   // the listed products of a category, one per variant group; orderable ones and the preferred ones first
    var seen = {}, L = Object.keys(PRODS).filter(function (id) { var x = PRODS[id]; if (!x || x.bun || x.bundle || x.col !== c.col || !x.n || id === (S && S.id)) return false; if (c.re && !c.re.test(id)) return false;
      var nm = x.n + ' ' + (x.sb || ''); if (c.has && !c.has.test(nm)) return false; if (c.not && c.not.test(x.n)) return false; if (c.bad && c.bad.test(nm)) return false; if (c.rts && x.cz) return false;
      if (/^MTO-PL-\d/.test(id) || isPg(id) || (x.cz && x.cz.unit === 'cabin')) return false;
      if (x.vg) { if (seen[x.vg]) return false; seen[x.vg] = 1; } return true; });
    var sc = function (id) { var x = PRODS[id]; return (c.first && c.first.test(x.n) ? 2 : 0) + (lookSoon(x) ? 0 : 1); };
    return L.sort(function (a, b) { return sc(b) - sc(a); });
  }
  function lookFurn(n) { n = n || ''; return /swing|jhool|jhul/i.test(n) ? 'swing' : /dining/i.test(n) ? 'dining' : /sofa|sectional|lounge set|daybed|couch|lounge/i.test(n) ? 'sofa' : /bar (chair|stool)|stool/i.test(n) ? 'stool' : /bench/i.test(n) ? 'bench' : /table/i.test(n) ? 'table' : /chair|lounger|recliner|armchair/i.test(n) ? 'chair' : 'sofa'; }
  function lookPlant(id, n) { var m = /^LP-(.+)-(\d+(\.\d+)?)$/.exec(id), up = String(n || '').toUpperCase().replace(/[^A-Z]/g, '').replace('BIRDOFPARADISE', 'BIRDPARADISE');
    var k = m && LK_PL.indexOf(m[1]) >= 0 ? m[1] : LK_PL.filter(function (z) { return up.indexOf(z) >= 0; })[0] || (/PALM/.test(up) ? 'ARECA' : /SNAKE|SANSEVIERIA/.test(up) ? 'SNAKEPLANT' : 'CROTON');
    var ft = m ? +m[2] + 1 : +((/(\d+(\.\d+)?)\s*(ft|feet)/i.exec(n || '') || [])[1]) || 4; return { plant: k, h: Math.max(2, Math.min(12, ft)) }; }
  function lookSoon(x) { try { if (typeof soon === 'function' && soon(x)) return true; } catch (e) {} return x.oo === false; }
  function lookPrice(x) { if (lookSoon(x)) return 'Coming soon'; return x.cz ? (mtoOk() ? (num(x.p) > 0 ? 'From ' + rs(x.p) : 'Made to your size') : 'Check price') : rs(x.p); }
  function lookImg(id) { var u = ''; try { u = typeof frontImg === 'function' ? frontImg(id) : IMGS[PRODS[id].img]; } catch (e) {} return window.slimImg ? slimImg(u, 360) : u; }
  var LKU = 0;
  function lookArr() { if (!S) return []; S.look = arr(S.look).filter(function (e) { return e && PRODS[e.id] && lookC(e.k); }); S.look.forEach(function (e) { if (!e.u) e.u = lookUid(e.k); }); return S.look; }
  function lookUid(k) { return k + '_' + (++LKU).toString(36) + Math.random().toString(36).slice(2, 5); }   /* 307: one id per piece — a category can hold several */
  function lookGet(u) { var L = lookArr(); return L.filter(function (e) { return e.u === u; })[0] || L.filter(function (e) { return e.k === u; })[0]; }
  function lookOfK(k) { return lookArr().filter(function (e) { return e.k === k; }); }
  function lookSide(e) { var h = lookHost(), L = LK_SIDES[h] || ['front'], sd = e.side || ((LK_DEF[h] || {})[e.k] || [])[0] || L[0];
    if (sd === 'back' && h === 'pergola' && /wall/i.test(String(pgOpts().layout || ''))) sd = 'left'; return L.indexOf(sd) >= 0 ? sd : L[0]; }
  function lookCat(e) { var c = lookC(e.k), x = PRODS[e.id]; return (c && c.cat) || lookFurn(x && x.n); }
  function lookDims(e) {   // the piece's footprint: a Made to Order piece at the size the customer set, else the usual size of that kind
    var x = PRODS[e.id], cat = lookCat(e), z = LK_SZ[cat] || LK_SZ.sofa, o = e.o, m = x && x.cz, d = { cat: cat, w: z[0], d: z[1], h: z[2] };
    if (cat === 'plant') d.h = lookPlant(e.id, x.n).h;
    var rd = RTS_DIM[e.id] || RTS_LT[e.id]; if (rd) { d.w = rd[0]; d.d = rd[1]; d.h = rd[2]; return d; }   /* 311 */
    var bnc = /^MTO-BN-([A-Z]{2})$/.exec(e.id); if (bnc && BN_FP[bnc[1]]) { var sn = (o && num(o.n)) || 3, fp = BN_FP[bnc[1]](sn); d.w = fp[0]; d.d = fp[1]; d.h = fp[2]; }   /* 307: the real bench's footprint */
    var nz = /(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)(?:\s*[x×]\s*\d+(?:\.\d+)?)?\s*(inch|inches|in\b|"|ft|feet|cm)/i.exec(String(x && x.n || ''));
    if (nz && !(m && o) && cat !== 'plant') { var uf = /cm/i.test(nz[3]) ? 1 / 30.48 : /ft|feet/i.test(nz[3]) ? 1 : 1 / 12, a1 = +nz[1] * uf, b1 = +nz[2] * uf; if (a1 >= 0.4 && a1 <= 20 && b1 >= 0.4 && b1 <= 20) { d.w = Math.round(a1 * 4) / 4; d.d = Math.round(b1 * 4) / 4; } }   /* 305: its size from its name */
    if (cat === 'sofa' && !(m && o && /face|length|area/.test(m.unit))) { var sn = String(x.n || ''); if (/single|1[ -]?seat|one seat|arm ?chair|lounge chair/i.test(sn)) { d.w = 2.8; d.d = 2.8; } else if (/2[ -]?seat|two seat|love ?seat/i.test(sn)) { d.w = 5; d.d = 2.8; } else if (/3[ -]?seat|three seat/i.test(sn)) { d.w = 7; d.d = 3; } }   /* 305: a single seater isn't an 8 ft sofa set */
    if (m && o) { var u = m.unit;
      if (u === 'face') { d.w = num(o.w) || d.w; d.h = num(o.h) || d.h; }
      else if (u === 'length') { d.w = num(o.l) || d.w; if (num(o.h)) d.h = num(o.h); }
      else if (u === 'area') { d.w = num(o.l) || d.w; d.d = m.round ? d.w : num(o.w) || d.d; d.h = (m.hr && num(o.h)) || num(m.ht) || d.h; } }
    d.w = Math.max(0.5, Math.min(40, d.w)); d.d = Math.max(0.3, Math.min(20, d.d)); return d;
  }
  function lookPrefill(P, e, o, m) {   // a Made to Order piece starts from this design: a feature wall as wide as the pergola / cabin, a bar about the right length…
    var h = lookHost(P.id), hp = P.o || {}, L = 10, W = 8, H = 8, cl = function (v, a, b) { return Math.round(Math.max(a, Math.min(b, v)) * 2) / 2; };
    if (h === 'pergola') { var q = pgOpts(); L = +q.l || 12; W = +q.w || 10; H = parseFloat(q.height) || 8; } else if (h === 'cabin' && hp.layout) { L = num(hp.layout.L) || 12; W = num(hp.layout.W) || 10; H = 9; }
    else if (h === 'fw') { L = num(hp.w) || 8; H = num(hp.h) || 9; } else if (h === 'bar') { L = num(hp.l) || 8; H = 3.6; }
    o._fw = 1;
    if (m.unit === 'face') { if (e.k === 'partition') { o.w = cl(W, 6, 10); o.h = 6; } else { o.w = cl(lookSide(e) === 'left' || lookSide(e) === 'right' ? W : L, 6, 14); o.h = cl(H + 1, 7, 10); } }
    else if (m.unit === 'length') o.l = cl(e.k === 'food' ? L * 0.5 : L * 0.6, 6, 12);
  }
  // where every piece stands round the design: the design's footprint is (0, 0) → (L, W), its front towards +z; o2.wall = nothing behind it, o2.thin = a wall (stand in front of its line)
  function lookPlace(L, W, o2) {
    o2 = o2 || {}; var out = [], pend = 0, ps = '', G = 1.2, h = lookHost(), cur = { left: 0, right: 0 }, rows = { front: [], back: [], under: [] };
    var WALLY = { feature: 1, privacy: 1, bar: 1, counter: 1 }, ROT = { left: 90, right: 270, front: 180, back: 0 };
    var put = function (s, d, e, ix) {
      var rot = WALLY[d.cat] ? ROT[s] || 0 : 0, sw = rot % 180 ? [d.d, d.w] : [d.w, d.d], ew = sw[0], ed = sw[1], cx, cz;
      if (s === 'left' || s === 'right') { cz = o2.thin ? W + 0.5 + ed / 2 : WALLY[d.cat] ? W / 2 : Math.max(ed / 2, W - ed / 2);
        if (s === 'left') { cx = -G - cur.left - ew / 2; cur.left += ew + 0.8; } else { cx = L + G + cur.right + ew / 2; cur.right += ew + 0.8; } }
      else { rows[s].push({ d: d, e: e, ew: ew, ed: ed, rot: rot, i: ix }); return; }
      add(d, e, cx, cz, rot, false, ix);
    };
    var add = function (d, e, cx, cz, rot, ins, ix) { var tr = (rot || 0) % 180, it = { cat: d.cat, sku: e.id, label: '', x: cx - (tr ? d.d : d.w) / 2, z: cz - (tr ? d.w : d.d) / 2, w: d.w, d: d.d, h: d.h, rot: rot || 0, in: !!ins, lk: e.u, li: ix || 0 };   // (x, z) = back-left corner of the turned footprint (space3d foot)
      var ps = arr(e.pos)[ix || 0]; if (ps && isFinite(+ps.x) && isFinite(+ps.z)) { it.x = +ps.x; it.z = +ps.z; it.rot = +ps.r || 0; it.fixed = 1; }   /* 305: a spot set on the 2D layout */
      if (PRODS[e.id] && PRODS[e.id].cz) { it.pick = e.id; it.cfgId = e.id; if (e.o) it.cfg = e.o; }
      if (d.cat === 'plant') it.plant = lookPlant(e.id, PRODS[e.id].n).plant; out.push(it); };
    lookArr().forEach(function (e) { var x = PRODS[e.id], d = lookDims(e), n = Math.max(1, Math.min(6, +e.n || 1)), sd = lookSide(e);
      if (e.k === 'lights' && h === 'pergola' && !RTS_LT[e.id] && /pendant|hanging|chandelier/i.test(x.n)) { pend = Math.max(pend, n); ps = ps || e.id; return; }   /* 311: hangs from the beams; elsewhere it stands on a lamp stand */
      for (var i = 0; i < n; i++) put(sd === 'sides' ? (i % 2 ? 'right' : 'left') : sd === 'back' && o2.wall ? 'left' : sd, d, e, i); });
    ['front', 'back', 'under'].forEach(function (s) { var R = rows[s]; if (!R.length) return; var tw = R.reduce(function (a, r) { return a + r.ew; }, 0) + 0.8 * (R.length - 1), x0 = L / 2 - tw / 2;
      R.forEach(function (r) { var cz = s === 'front' ? W + G + (o2.thin ? 0.8 : 0) + r.ed / 2 : s === 'back' ? -G - r.ed / 2 : W / 2; add(r.d, r.e, x0 + r.ew / 2, cz, r.rot, s === 'under', r.i); x0 += r.ew + 0.8; }); });
    return { items: out, pend: pend, ps: ps };
  }
  function lookCorner(its) {   // planters: the pieces stand along the corner's two walls (space3d cornerStudio) — the look goes in front / to the right of them
    var GAP = 0.35, IN = 0.25, n = its.length, nb = /-CW$/.test(S.id) ? n : Math.ceil(n / 2), bx = IN, D0 = 0, sz = 0;
    its.forEach(function (i) { D0 = Math.max(D0, +i.d || 2); }); its.forEach(function (it, i) { if (i < nb) bx += (+it.w || 2) + GAP; else { if (!sz) sz = IN + D0 + GAP; sz += (+it.w || 2) + GAP; } });
    return lookPlace(Math.max(bx, 4), Math.max(D0 + IN, sz, 3)); }
  function lookItems(q) { return lookPlace(+q.l || 12, +q.w || 10, { wall: /wall/i.test(String(q.layout || '')) }); }   // the pergola studio (pergola3d draws them round it)
  function lookAmt(e) {   // what one line of the look costs (incl. GST): ready-made = price × how many; Made to Order = its own price at the size set × how many
    var x = PRODS[e.id], n = Math.max(1, +e.n || 1); if (!x || (!x.cz && lookSoon(x))) return null;   // a Made to Order piece is priced at its size even before its orders open (like the designer)
    if (!x.cz) return num(x.p) > 0 ? Math.round(num(x.p) * n) : null;
    if (!e.o || !mtoOk()) return null; var q = null; try { q = price(x.cz, JSON.parse(JSON.stringify(e.o)), PCT); } catch (er) {} return q && q.ok ? Math.round(q.total * n) : null;
  }
  function lookTxt(e) { var x = PRODS[e.id], m = x.cz;
    if (m) return [e.o ? sizeTxt(m, e.o).replace(/\d+\.\d+/g, function (v) { return fiS(+v); }) : 'Not customised yet', e.o && e.o.colour, e.n > 1 ? e.n + ' pieces' : ''].filter(Boolean).join(' · ');
    return e.n > 1 ? e.n + ' pieces' : '1 piece'; }
  function lookSum() { var n = lookArr().reduce(function (a, e) { return a + Math.max(1, +e.n || 1); }, 0); return n ? n + ' piece' + (n > 1 ? 's' : '') + ' in the look' : ''; }
  function lookSugg() {   // 307: a ready set for this design — the first piece of the first categories that have any
    var out = []; lookCats().forEach(function (c) { if (out.length >= 4) return; var L = lookList(c).filter(function (id) { return !lookSoon(PRODS[id]) || PRODS[id].cz; }); if (!L.length) L = lookList(c); if (L.length) out.push({ k: c.k, id: L[0] }); }); return out; }
  function lookAdd(k, id, open) {   // 307: a new piece (another one of the same product = one more of it)
    var same = lookArr().filter(function (e) { return e.id === id; })[0]; if (same) { same.n = Math.min(10, Math.max(1, +same.n || 1) + 1); if (same.pos) same.pos = same.pos.slice(0, same.n - 1); return same; }
    var df = (LK_DEF[lookHost()] || {})[k] || [], e = { u: lookUid(k), k: k, id: id, n: lookOfK(k).length ? 1 : df[1] || 1 }; S.look.push(e); if (open && PRODS[id].cz) lookEdit(e.u); return e; }
  function lookPanel() {   // the stage: a suggested set, categories (how many picked), then every piece (how many, customise, remove) — where = the 2D layout
    lookCss(); var cats = lookCats(), L = lookArr(), sg = lookSugg(), have = function (id) { return L.some(function (e) { return e.id === id; }); };
    var h = '<p class="pq-sub" style="margin-top:0">Real outrr pieces around your design — they show in the 3D and go into your proposal. Optional.</p>';
    if (sg.length) h += '<div class="lk-sug"><div class="lk-sgh"><b>Suggested for this design</b>' + (sg.some(function (z) { return !have(z.id); }) ? '<button type="button" data-lkall>+ Add all</button>' : '') + '</div><div class="lk-sgl">' + sg.map(function (z) { var x = PRODS[z.id], on = have(z.id);
      return '<div class="lk-sgc' + (on ? ' on' : '') + '"><img loading="lazy" src="' + esc(lookImg(z.id)) + '" alt=""><span><small>' + esc((lookC(z.k) || {}).t || '') + '</small><b>' + esc(short(x.n)) + '</b><em>' + esc(lookPrice(x)) + '</em></span>' + (on ? '<i>✓ Added</i>' : '<button type="button" data-lka="' + z.k + '|' + esc(z.id) + '">+ Add</button>') + '</div>'; }).join('') + '</div></div>';
    h += '<p class="pq-sub" style="margin-top:14px">Browse by category</p><div class="lk-cats">' + cats.map(function (c) { var n = lookList(c).length, mine = lookOfK(c.k), cnt = mine.reduce(function (a, e) { return a + Math.max(1, +e.n || 1); }, 0);
      return '<button type="button" class="' + (mine.length ? 'on' : '') + '" data-lko="' + c.k + '"' + (n ? '' : ' disabled') + '><b>' + esc(c.t) + '</b><small>' + (mine.length ? '✓ ' + cnt + ' picked' : n ? n + ' on outrr' : 'None yet') + '</small></button>'; }).join('') + '</div>';
    h += '<p class="pq-sub" style="margin-top:14px">In your design' + (L.length ? ' (' + L.reduce(function (a, e) { return a + Math.max(1, +e.n || 1); }, 0) + ')' : '') + '</p>';
    if (!L.length) return h + '<p class="pg3-note" style="margin:4px 0 0">Nothing yet — add the suggested set or pick from a category above.</p>';
    return h + '<div class="lk-sel">' + L.map(function (e) { var x = PRODS[e.id], c = lookC(e.k) || {}, a = lookAmt(e), mto = !!x.cz, n = Math.max(1, +e.n || 1);
      return '<div class="lk-row"><div class="lk-rt"><img src="' + esc(lookImg(e.id)) + '" alt=""><div><small>' + esc(c.t || '') + '</small><b>' + esc(short(x.n)) + '</b><em>' + esc(lookTxt(e)) + (a != null ? ' · ' + rs(a) : lookSoon(x) ? ' · Coming soon' : '') + (a != null && x.cz && lookSoon(x) ? ' · orders open soon' : '') + '</em></div>' +
        '<button type="button" class="lk-x" data-lkr="' + e.u + '" aria-label="Remove">✕</button></div>' +
        '<div class="lk-rc"><span class="lk-n"><button type="button" data-lkn="' + e.u + ':-1" aria-label="One less"' + (n <= 1 ? ' disabled' : '') + '>−</button><b>' + n + '</b><button type="button" data-lkn="' + e.u + ':1" aria-label="One more"' + (n >= 10 ? ' disabled' : '') + '>+</button></span>' +
        '<span class="lk-ac">' + (mto ? '<button type="button" class="lk-cu" data-lke="' + e.u + '">✎ ' + (e.o ? 'Customise' : 'Customise & price') + '</button>' : '') + '</span></div></div>'; }).join('') + '</div>' +
      (lk2Host() ? '<p class="lk-where">Set where each piece goes on the 2D layout.</p><button type="button" class="lk-pl" data-lkpl>▦ Open the 2D layout</button>' : '');
  }
  function lookCss() {
    if (document.getElementById('lookCss')) return; var st = document.createElement('style'); st.id = 'lookCss';
    st.textContent = '.lk-cats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.lk-cats button{text-align:left;border:1px solid #ddd;background:#fff;border-radius:12px;padding:10px 12px;cursor:pointer;min-height:52px;font:inherit}.lk-cats button[disabled]{opacity:.45;cursor:default}.lk-cats button.on{border-color:#2E2E2E;box-shadow:inset 0 0 0 1px #2E2E2E}.lk-cats b{display:block;font-size:14px}.lk-cats small{display:block;color:#6B6660;font-size:12px;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '.lk-sel{display:flex;flex-direction:column;gap:8px}.lk-row{border:1px solid #eee;border-radius:12px;padding:8px}.lk-rt{display:flex;align-items:center;gap:10px}.lk-rt img{width:48px;height:48px;border-radius:8px;object-fit:cover;background:#F4F1EC;flex:none}.lk-rt div{flex:1;min-width:0}.lk-rt small{display:block;color:#6B6660;font-size:11px}.lk-rt b{display:block;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lk-rt em{display:block;font-style:normal;font-size:12px;color:#4A4641;margin-top:1px}' +
      '.lk-rc{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px}.lk-row button{border:1px solid #ddd;background:#fff;border-radius:999px;padding:6px 10px;font:inherit;font-size:12px;cursor:pointer;min-height:32px}.lk-row button.on{background:#2E2E2E;border-color:#2E2E2E;color:#fff}.lk-row button[disabled]{opacity:.4}.lk-row .lk-x{width:34px;padding:0;flex:none}' +
      '.lk-n{display:inline-flex;align-items:center;gap:6px}.lk-n button{width:32px;padding:0}.lk-n b{min-width:14px;text-align:center;font-size:13px}.lk-sd{display:inline-flex;flex-wrap:wrap;gap:4px}.lk-ac{display:inline-flex;gap:6px;margin-left:auto}.lk-row .lk-cu{border-color:#C26445;color:#8a3a1f;background:#FFF8F2;font-weight:600}' +
      '.lk-ov{position:fixed;inset:0;z-index:1000;background:rgba(20,18,16,.55);display:flex;align-items:stretch;justify-content:center;padding:24px}.lk-box{background:#fff;border-radius:18px;width:100%;max-width:1320px;display:flex;flex-direction:column;overflow:hidden}.lk-hd{display:flex;align-items:center;gap:12px;padding:16px 20px 10px}.lk-hd h3{margin:0;font-size:20px;flex:1}.lk-hd button{width:40px;height:40px;border-radius:50%;border:1px solid #ddd;background:#fff;font-size:18px;cursor:pointer}' +
      '.lk-tabs{display:flex;gap:8px;padding:0 20px 12px;overflow-x:auto;border-bottom:1px solid #eee}.lk-tabs button{flex:none;border:1px solid #ddd;background:#fff;border-radius:999px;padding:8px 14px;font:inherit;font-size:14px;cursor:pointer;white-space:nowrap}.lk-tabs button.on{background:#2E2E2E;border-color:#2E2E2E;color:#fff}' +
      '.lk-grid{flex:1;min-height:0;overflow:auto;padding:20px;display:grid;grid-auto-rows:max-content;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:20px;align-content:start}.lk-card{border:1px solid #eee;border-radius:14px;overflow:hidden;display:flex;flex-direction:column;background:#fff}.lk-card.on{border-color:#C26445;box-shadow:0 0 0 2px #C26445}.lk-card .im{flex:none;aspect-ratio:4/5;background:#F4F1EC}.lk-card .im img{width:100%;height:100%;object-fit:cover;display:block}.lk-card .bd{padding:12px 14px 14px;display:flex;flex-direction:column;gap:6px;flex:1}.lk-card .nm{font-size:15px;font-weight:600;line-height:1.3}.lk-card .pr{font-size:14px;color:#4A4641}.lk-card .tg{font-size:12px;color:#6B6660}.lk-card .use{margin-top:auto;min-height:44px;border:0;border-radius:10px;background:#C26445;color:#fff;font:inherit;font-weight:600;font-size:14px;cursor:pointer}.lk-card.on .use{background:#2E2E2E}.lk-empty{grid-column:1/-1;text-align:center;color:#6B6660;padding:60px 10px}' +
      '#cuOv.lk-top{z-index:1000}.lk-chd{background:#FFF8F2;border-bottom:1px solid #EADCC8;padding:8px 16px;font-size:13px;color:#5d574e}' +
      '.pp-lk{display:flex;flex-direction:column;gap:8px}.pp-lkr{display:flex;gap:12px;align-items:center;border:1px solid #EFE7DA;border-radius:12px;padding:8px}.pp-lkr img{width:60px;height:60px;border-radius:9px;object-fit:cover;background:#F2ECE2;flex:none}.pp-lkr div{flex:1;min-width:0}.pp-lkr b{display:block;font-size:14px}.pp-lkr small{display:block;color:#7A7268;font-size:12.5px}.pp-lkr em{font-style:normal;font-weight:700;font-size:14px;white-space:nowrap}.pp-lkt{display:flex;justify-content:space-between;gap:12px;padding:10px 4px 0;font-size:14px}.pp-lkt.big{font-size:16px;border-top:1px solid #EFE7DA;margin-top:6px}' +
      '@media(max-width:700px){.cbs-v:has(.lk-vt) .cbs-hint{display:none}}' +
      '.lk2-top .lk2-in{background:#2E2E2E!important;border-color:#2E2E2E!important;color:#fff!important}.lk2-top .lk2-in.on{background:#C26445!important;border-color:#C26445!important}.lk2-ur{margin-left:0!important}.lk2-z button[disabled]{opacity:.35}' +
      '.lk2-cbk{flex-direction:row!important;flex-wrap:wrap;justify-content:center;max-width:min(640px,100%)}.lk2-cbk p{flex-basis:100%;text-align:center}.lk2-cbk button.on{background:#2E2E2E;color:#fff;border-color:#2E2E2E}.lk2-cbk button[disabled]{opacity:.4}.lk2-cbk small{font-weight:500;opacity:.7}' +
      'body.cb-studio .ctas .cbbar.dsf{display:flex!important;flex-direction:column;justify-content:flex-end;align-items:stretch;padding:0;gap:0}body.cb-studio .ctas .cbbar.dsf .cbp{flex:none;display:flex;align-items:baseline;gap:8px;padding:9px 16px;border-top:1px solid #E6DFD6;background:#F7F3EE;width:100%;box-sizing:border-box;font:500 12px Inter,sans-serif;color:#6B6660}body.cb-studio .ctas .cbbar.dsf .cbp b{display:inline;font:700 15px Inter,sans-serif;color:#2E2E2E}body.cb-studio .ctas .cbbar.dsf .cbp small{margin-left:auto;font-size:11px;color:#8a857c;font-weight:500}' +
      'body.cb-studio .ctas .cbbar.dsf .ds-ft{display:flex;gap:10px;padding:10px 16px calc(10px + env(safe-area-inset-bottom))}body.cb-studio .ctas .cbbar.dsf .ds-ft .cbb{width:auto;min-height:44px;height:44px;padding:0 14px;border-radius:10px;font:600 14px Inter,sans-serif;border:1px solid #E6DFD6;background:#fff;color:#2E2E2E}body.cb-studio .ctas .cbbar.dsf .ds-ft .cbn{flex:1;min-height:44px;height:44px;border-radius:10px;font:600 14px Inter,sans-serif}' +
      '.lk-sug{border:1px solid #EADCC8;background:#FFFBF6;border-radius:14px;padding:10px;margin:2px 0 4px}.lk-sgh{display:flex;align-items:center;gap:8px;margin-bottom:8px}.lk-sgh b{flex:1;font-size:13.5px}.lk-sgh button{border:0;background:#C26445;color:#fff;border-radius:999px;padding:7px 12px;font:600 12.5px Inter,sans-serif;cursor:pointer}' +
      '.lk-sgl{display:flex;flex-direction:column;gap:6px}.lk-sgc{display:flex;align-items:center;gap:10px;background:#fff;border:1px solid #eee;border-radius:10px;padding:6px}.lk-sgc img{width:44px;height:44px;border-radius:8px;object-fit:cover;background:#F4F1EC;flex:none}.lk-sgc span{flex:1;min-width:0}.lk-sgc small{display:block;font-size:11px;color:#6B6660}.lk-sgc b{display:block;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lk-sgc em{display:block;font-style:normal;font-size:12px;color:#4A4641}.lk-sgc button{border:1px solid #C26445;background:#fff;color:#8a3a1f;border-radius:999px;padding:6px 12px;font:600 12.5px Inter,sans-serif;cursor:pointer;flex:none}.lk-sgc i{font-style:normal;font-size:12px;font-weight:600;color:#55634A;flex:none}' +
      '.lk-where{margin:12px 0 0;font-size:12.5px;color:#4A4641}.lk-pl{margin-top:6px!important}.lk-hd .lk-done{width:auto!important;height:40px;border-radius:999px!important;padding:0 18px;background:#2E2E2E!important;color:#fff;border-color:#2E2E2E!important;font:600 14px Inter,sans-serif!important}' +
      '.lk-cb{margin-top:auto;display:flex;gap:6px;align-items:center;flex-wrap:wrap}.lk-cb span{flex:1 1 100%;font-size:13px;font-weight:600;color:#55634A}.lk-card .use.sm{flex:1;margin:0;background:#2E2E2E}.lk-card .use.rm{flex:1;margin:0;background:#fff;color:#8a3a1f;border:1px solid #E2D6C4}' +
      '.cu-st.nog #cuImg{object-fit:contain;background:#F4F2EE}.cu-gn{position:absolute;top:50%;transform:translateY(-50%);left:10px;z-index:3;width:40px;height:40px;border-radius:50%;border:0;background:rgba(255,255,255,.92);box-shadow:0 2px 10px rgba(0,0,0,.15);font-size:22px;cursor:pointer}.cu-gn.r{left:auto;right:10px}.cu-gc{position:absolute;top:12px;right:12px;z-index:3;background:rgba(255,255,255,.92);border-radius:999px;padding:4px 10px;font:600 12px Inter,sans-serif}.cu-gc:empty{display:none}' +
      '.lk-pl{width:100%;margin-top:10px;min-height:42px;border:1px dashed #C26445;background:#FFF8F2;color:#8a3a1f;border-radius:12px;font:600 13px Inter,sans-serif;cursor:pointer}' +
      '.lk-vt{position:absolute;right:12px;bottom:12px;z-index:7;display:flex;background:#fff;border-radius:999px;padding:3px;box-shadow:0 2px 10px rgba(0,0,0,.16)}.lk-vt button{border:0;background:none;border-radius:999px;padding:7px 13px;font:600 13px Inter,sans-serif;cursor:pointer;color:#2E2E2E;white-space:nowrap}.lk-vt button.on{background:#2E2E2E;color:#fff}' +
      '.lk2{position:absolute;inset:0;z-index:6;background:#FAF8F4;overflow:hidden}.lk2-cv{position:absolute;inset:0;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none}.lk2-cv svg{display:block}.lk2-pc{cursor:move}' +
      '.lk2-top{position:absolute;top:10px;left:10px;right:10px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;pointer-events:none}.lk2-top>*{pointer-events:auto}.lk2-top>button,.lk2-z{border:1px solid #E2D6C4;background:#fff;border-radius:999px;padding:7px 12px;font:600 12.5px Inter,sans-serif;cursor:pointer;color:#2E2E2E;box-shadow:0 1px 6px rgba(0,0,0,.08)}.lk2-top>button.on{background:#2E2E2E;color:#fff;border-color:#2E2E2E}.lk2-top>button[data-l2=add]{background:#C26445;border-color:#C26445;color:#fff}' +
      '.lk2-z{margin-left:auto;display:inline-flex;align-items:center;gap:2px;padding:3px}.lk2-z button{width:30px;height:30px;border:0;background:none;border-radius:50%;font:600 16px Inter,sans-serif;cursor:pointer}.lk2-z button:hover{background:#F2EDE5}.lk2-z b{min-width:42px;text-align:center;font-size:12px}' +
      '.lk2-pick{margin:0 0 18px;padding:0 0 16px;border-bottom:1px solid #EDE6DC;display:flex;flex-direction:column;gap:8px;scroll-margin-top:12px}.lk2-hd{display:flex;align-items:flex-start;gap:10px}.lk2-hd>div{flex:1;min-width:0}.lk2-ey{margin:0 0 2px;font:700 11px Inter,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#C26445}.lk2-h{margin:0;font:700 19px/1.25 "Plus Jakarta Sans",Inter,sans-serif;color:#2E2E2E}.lk2-sb{margin:2px 0 0;font:400 12.5px/1.45 Inter,sans-serif;color:#6B6660}.lk2-dn{flex:none;height:36px;border:0;border-radius:999px;background:#2E2E2E;color:#fff;font:600 13px Inter,sans-serif;padding:0 14px;cursor:pointer;margin-top:2px}.lk2-pick .lk2-pg{margin:8px 0 0;font:600 13px Inter,sans-serif;color:#2E2E2E}.lk2-pick .lk2-sz{box-shadow:none;padding:0;border:0;border-radius:0;background:none;display:flex;flex-direction:column;gap:8px}.lk2-pick .lk2-row{display:flex;align-items:center;gap:6px;padding:8px 12px;border:1px solid #E6DFD6;border-radius:12px;background:#fff;flex-wrap:wrap}.lk2-pick .lk2-row>span{flex:1;min-width:64px;font:500 13px Inter,sans-serif;color:#2E2E2E}.lk2-pick .lk2-row>button{min-width:34px;height:32px;padding:0 8px;border-radius:999px;border:1px solid #E6DFD6;background:#fff;font:500 12.5px Inter,sans-serif;color:#2E2E2E;cursor:pointer}.lk2-pick .lk2-row>button.on{background:#FBEFE9;border-color:#C26445;color:#9C4127}.lk2-pick .lk2-row>button:disabled{opacity:.35}.lk2-pick .lk2-row>b{font:600 14px Inter,sans-serif;min-width:52px;text-align:center}.lk2-pick .lk2-cbk{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.lk2-pick .lk2-cbk button{position:relative;min-height:44px;text-align:left;border:1.5px solid #E6DFD6;background:#fff;border-radius:12px;padding:10px 28px 10px 12px;font:600 13px/1.3 Inter,sans-serif;color:#2E2E2E;cursor:pointer;width:auto;margin:0}.lk2-pick .lk2-cbk button small{display:block;font:400 11.5px/1.35 Inter,sans-serif;color:#6B6660;margin-top:2px;opacity:1}.lk2-pick .lk2-cbk button.on{border-color:#C26445;background:#FBEFE9}.lk2-pick .lk2-cbk button.on:after{content:"✓";position:absolute;top:8px;right:8px;width:16px;height:16px;border-radius:50%;background:#C26445;color:#fff;font-size:10px;line-height:16px;text-align:center}.lk2-pick .lk2-cbk button:disabled{opacity:.4;cursor:default}.lk2-chips{display:flex;flex-wrap:wrap;gap:6px}.lk2-chips button{height:36px;padding:0 14px;border-radius:999px;border:1px solid #E6DFD6;background:#fff;font:600 12.5px Inter,sans-serif;color:#2E2E2E;cursor:pointer}.lk2-chips button.on{background:#FBEFE9;border-color:#C26445;color:#9C4127}.lk2-chips button.rm{color:#A32D2D;border-color:#EBC9C4}.lk2-chips button:disabled{opacity:.4}.lk2-chips span{display:flex!important;flex-wrap:wrap;gap:6px;align-items:center;width:100%}.lk2-pick .lk2-nt{margin:2px 0 0;font:400 12px/1.5 Inter,sans-serif;color:#6B6660}.lk2-pick .lk2-pkh{margin:0;font:700 11px Inter,sans-serif;letter-spacing:.05em;text-transform:uppercase;color:#C26445}' +
      '.lk2-tb{position:absolute;left:10px;right:10px;bottom:58px;display:flex;flex-direction:column;gap:6px;align-items:center;pointer-events:none}.lk2-tb>*{pointer-events:auto}.lk2-tb.hint{left:12px;right:auto;bottom:16px;max-width:calc(100% - 200px);align-items:flex-start}.lk2-tb.hint p{margin:0;background:rgba(255,255,255,.94);border-radius:10px;padding:7px 11px;font:500 12px Inter,sans-serif;color:#4A4641;box-shadow:0 1px 6px rgba(0,0,0,.08)}' +
      '.lk2-tr{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:center;background:#2E2E2E;color:#fff;border-radius:14px;padding:7px 8px;box-shadow:0 4px 18px rgba(0,0,0,.25);max-width:100%}.lk2-tr button{border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;border-radius:999px;padding:6px 11px;min-height:32px;font:600 12.5px Inter,sans-serif;cursor:pointer}.lk2-tr button.on{background:#fff;color:#2E2E2E}.lk2-tr button[disabled]{opacity:.4}.lk2-tr .lk2-ok{background:#C26445;border-color:#C26445}' +
      '.lk2-nm{font:600 12.5px Inter,sans-serif;max-width:220px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 4px}.lk2-nm small{font-weight:500;opacity:.75}.lk2-n{display:inline-flex;align-items:center;gap:4px}.lk2-n button{width:32px;padding:0}.lk2-n b{min-width:16px;text-align:center}' +
      '.lk2-sz{background:#fff;border:1px solid #E2D6C4;border-radius:14px;padding:8px 10px;box-shadow:0 4px 18px rgba(0,0,0,.14);display:flex;flex-direction:column;gap:6px;max-width:100%}.lk2-sz p{margin:0;font:500 12.5px Inter,sans-serif;color:#4A4641}.lk2-sz div{display:flex;align-items:center;gap:4px}.lk2-sz span{min-width:56px;font:600 12px Inter,sans-serif}.lk2-sz b{min-width:58px;text-align:center;font:700 13px Inter,sans-serif}.lk2-sz button{border:1px solid #E2D6C4;background:#fff;border-radius:999px;padding:5px 9px;font:600 12px Inter,sans-serif;cursor:pointer}.lk2-sz .lk2-ok{background:#C26445;border-color:#C26445;color:#fff;align-self:flex-start}' +
      '.lk2-msg{position:absolute;left:50%;top:56px;transform:translateX(-50%);background:#2E2E2E;color:#fff;border-radius:10px;padding:7px 12px;font:500 12.5px Inter,sans-serif;opacity:0;transition:opacity .2s;pointer-events:none;white-space:nowrap;z-index:2}.lk2-msg.on{opacity:1}' +
      '@media(max-width:700px){.lk2-top>button[data-l2=meas]{order:3}.lk2-tb.hint{display:none}.lk2-tr{gap:4px;padding:6px}.lk2-tr button{padding:5px 9px;font-size:12px}.lk2-nm{flex-basis:100%;text-align:center;max-width:none}}' +
      '@media(max-width:700px){.lk-ov{padding:0}.lk-box{border-radius:0}.lk-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;padding:12px}.lk-card .nm{font-size:13px}.lk-ac{margin-left:0}}';
    document.head.appendChild(st);
  }
  function lookOpen(k) {   // the big product grid of one category — "Add to design" (stays open to add more; a Made to Order one opens its customiser next)
    lookCss(); var ov = document.getElementById('lookOv'); if (!ov) { ov = document.createElement('div'); ov.id = 'lookOv'; ov.className = 'lk-ov'; document.body.appendChild(ov);
      ov.addEventListener('click', function (e) { var t = e.target.closest('button'); if (e.target === ov) return lookClose(); if (!t) return;
        if (t.hasAttribute('data-lkc')) return lookClose(); var tb = t.getAttribute('data-lkt'); if (tb) return lookOpen(tb);
        var kk = ov.getAttribute('data-k'), rm = t.getAttribute('data-lkrm'); if (rm) { S.look = lookArr().filter(function (z) { return z.id !== rm; }); lookRedraw(); return lookOpen(kk); }
        var u = t.getAttribute('data-lku'); if (u) { if (PRODS[u].cz) { lookClose(); lookAdd(kk, u, true); return; } lookAdd(kk, u); lookRedraw(); lookOpen(kk); try { toast(short(PRODS[u].n) + ' added'); } catch (er) {} } }); }
    var cats = lookCats(), c = lookC(k) || cats[0], L = lookList(c); ov.setAttribute('data-k', c.k);
    var inD = function (id) { return lookArr().filter(function (e) { return e.id === id; })[0]; };
    ov.innerHTML = '<div class="lk-box" role="dialog" aria-label="Complete the look"><div class="lk-hd"><h3>Complete the look</h3><button type="button" class="lk-done" data-lkc>Done</button><button type="button" data-lkc aria-label="Close">✕</button></div>' +
      '<div class="lk-tabs">' + cats.map(function (z) { var m = lookOfK(z.k).length; return '<button type="button" class="' + (z.k === c.k ? 'on' : '') + '" data-lkt="' + z.k + '">' + esc(z.t) + (m ? ' · ' + m : '') + '</button>'; }).join('') + '</div>' +
      '<div class="lk-grid">' + (L.length ? L.map(function (id) { var x = PRODS[id], e = inD(id);
        return '<div class="lk-card' + (e ? ' on' : '') + '"><div class="im"><img loading="lazy" src="' + esc(lookImg(id)) + '" alt=""></div><div class="bd"><div class="nm">' + esc(x.n) + '</div><div class="pr">' + esc(lookPrice(x)) + '</div>' + (x.cz ? '<div class="tg">Made to order — you set its size next</div>' : '') +
          (e ? '<div class="lk-cb"><span>✓ Added' + (e.n > 1 ? ' × ' + e.n : '') + '</span>' + (x.cz ? '' : '<button type="button" class="use sm" data-lku="' + esc(id) + '">+ 1 more</button>') + '<button type="button" class="use rm" data-lkrm="' + esc(id) + '">Remove</button></div>' : '<button type="button" class="use" data-lku="' + esc(id) + '">Add to design</button>') + '</div></div>'; }).join('')
        : '<div class="lk-empty">No ' + esc(c.t.toLowerCase()) + ' on outrr yet.</div>') + '</div></div>';
    ov.style.display = 'flex'; document.addEventListener('keydown', lookEsc);
  }
  function lookEsc(e) { if (e.key === 'Escape') lookClose(); }
  function lookClose() { var ov = document.getElementById('lookOv'); if (ov) ov.style.display = 'none'; document.removeEventListener('keydown', lookEsc); }
  function lookRedraw() { if (!S) return; if (P3.open && isPg(S.id)) return p3Draw(); if (CU.open) return cuDraw(); if (S.studio) return draw(); }
  function lookClick(t) {   // the panel's buttons (pergola / customiser / cabin studio share them) — true when handled
    var v; if ((v = t.getAttribute('data-lko'))) { lookOpen(v); return true; }
    if ((v = t.getAttribute('data-lkr'))) { S.look = lookArr().filter(function (z) { return z.u !== v; }); lookRedraw(); return true; }
    if ((v = t.getAttribute('data-lka'))) { lookAdd(v.split('|')[0], v.split('|').slice(1).join('|')); lookRedraw(); return true; }
    if (t.hasAttribute('data-lkall')) { lookSugg().forEach(function (z) { if (!lookArr().some(function (e) { return e.id === z.id; })) lookAdd(z.k, z.id); }); lookRedraw(); try { toast('Suggested pieces added — set where they go on the 2D layout'); } catch (er) {} return true; }
    if ((v = t.getAttribute('data-lkn'))) { var e = lookGet(v.split(':')[0]); if (e) { e.n = Math.max(1, Math.min(10, (+e.n || 1) + (+v.split(':')[1]))); if (e.n < 2 && e.side === 'sides') e.side = 'left'; if (e.pos) e.pos = e.pos.slice(0, e.n); } lookRedraw(); return true; }
    if ((v = t.getAttribute('data-lks'))) { var e2 = lookGet(v.split(':')[0]); if (e2) { e2.side = v.split(':')[1]; delete e2.pos; } lookRedraw(); return true; }   // 305: a side picked again = placed by itself again
    if (t.hasAttribute('data-lkpl')) { S.v2 = true; LK2.sel = null; lk2Sync(); return true; }
    if ((v = t.getAttribute('data-lke'))) { lookEdit(v); return true; }
    return false;
  }
  // a Made to Order piece: its own customiser on top of this design (same stages, its own 3D and price), "Save to my design" brings it back here
  var LKP = null;
  function lookEdit(k) {
    var e = lookGet(k), x = e && PRODS[e.id]; if (!x || !x.cz || LKP) return; var P = S, kind = P3.open && isPg(P.id) ? 'pg' : CU.open ? 'cu' : 'cab';
    LKP = { S: P, k: k, kind: kind, stg: CU.stg, side: CU.side };
    if (kind === 'cu') window.cuOpen(false);
    var C = mtoInit(e.id); if (!C) { S = P; LKP = null; return; } S = C; S.lkChild = true;
    var o = S.o; if (e.o) Object.keys(e.o).forEach(function (kk) { if (e.o[kk] !== undefined) o[kk] = kk === 'addons' ? arr(e.o[kk]).slice() : kk === 'groups' ? Object.assign({}, e.o[kk]) : e.o[kk]; }); else lookPrefill(P, e, o, x.cz);
    o.pin = P.o && P.o.pin || o.pin; S.czStg = 0; window.cuOpen(true);
  }
  function lookBack(save) {
    var P = LKP; if (!P) return; var C = S, x = PRODS[C.id]; LKP = null;
    var ov = document.getElementById('cuOv'); window.cuOpen(false); if (ov) ov.classList.remove('lk-top');
    S = P.S; var e = lookGet(P.k);
    if (save && e && e.id === C.id) { var o = cfgOf(C.o); delete o.pin; e.o = JSON.parse(JSON.stringify(o)); }
    if (P.kind === 'cu') { S.czStg = P.stg; window.cuOpen(true); CU.side = P.side || 'front'; } else lookRedraw();
    if (save) try { toast(short(x.n) + ' saved to your design'); } catch (er) {}
  }
  function lookSave() { return lookArr().map(function (e) { var r = { u: e.u, k: e.k, id: e.id, n: Math.max(1, +e.n || 1), side: lookSide(e) }; if (e.o) r.o = e.o; if (e.pos && e.pos.length) r.pos = e.pos.slice(0, r.n); return r; }); }
  function lookProp() {   // the proposal's "Complete the look": every piece with where it goes, its size / finish and price, and the total with the design
    var L = lookArr(); if (!L.length) return ''; lookCss(); var tot = 0, miss = 0;
    var rows = L.map(function (e) { var x = PRODS[e.id], a = lookAmt(e), n = Math.max(1, +e.n || 1), c = lookC(e.k) || {}; if (a != null) tot += a; else miss++;
      return '<div class="pp-lkr"><img alt="" src="' + esc(lookImg(e.id)) + '"><div><b>' + esc(short(x.n)) + (n > 1 ? ' × ' + n : '') + '</b><small>' + esc([c.t, lookTxt(e)].filter(Boolean).join(' · ')) + '</small>' + (x.cz ? '<small>Made to order' + (e.o ? ' — at the size above' : ' — set its size in the designer') + (lookSoon(x) ? ' · orders open soon' : '') + '</small>' : '') + '</div><em>' + (a != null ? rs(a) : lookSoon(x) ? 'Coming soon' : x.cz && !mtoOk() ? 'Sign in for price' : 'To be priced') + '</em></div>'; }).join('');
    var q = null; try { q = priceR(S.id, PRODS[S.id].cz, S.o, PCT); } catch (er) {}
    return '<section class="pp-s"><h2>Complete the look</h2><p class="sub">The pieces you added around your design — shown in the 3D. Prices incl. GST; their delivery is worked out with your order.</p><div class="pp-lk">' + rows + '</div>' +
      (tot ? '<div class="pp-lkt"><span>Pieces' + (miss ? ' (priced ones)' : '') + '</span><b>' + rs(tot) + '</b></div>' : '') +
      (tot && q && q.ok ? '<div class="pp-lkt big"><span>Your design + these pieces</span><b>' + rs(Math.round(q.total) + tot) + '</b></div>' : '') +
      '<p class="pp-note">These pieces are part of this proposal only — our team confirms them with you. The cart button below is for the design.</p></section>';
  }
  // 305 (owner): Complete the look in 2D — the 3D only shows; every change (move, turn, size, how many, remove, add) is made on a
  // top-down plan with measurements, zoom and pan. Pieces keep their spot in e.pos [{x, z, r}] (x, z = back-left of the turned footprint,
  // in feet from the design's back-left corner, front towards +z — the same as lookPlace / the 3D).
  var LK_UNDER = { sofa: 1, dining: 1, chair: 1, table: 1, stool: 1, swing: 1, bench: 1, plant: 1, planter: 1, sculpture: 1, lights: 1 };
  function lookPlanterIts() { var x = PRODS[S.id], m = x.cz, o = S.o, l = num(o.l) || num(m.l && m.l.min) || 2, w = m.round ? l : num(o.w) || num(m.w && m.w.min) || 1.5, n = Math.max(1, Math.min(20, num(o.pcs) || 1)), its = [];
    for (var i = 0; i < n; i++) its.push({ w: l, d: w }); return its; }
  function lookGeo() {   // the design's footprint and what stands round it (walls), for the 2D and the clash rules
    var h = lookHost(), x = PRODS[S.id], m = x.cz, o = S.o, nm = short(x.n), G;
    if (h === 'pergola') { var q = pgOpts(), wl = /wall/i.test(String(q.layout || '')), L = +q.l || 12, W = +q.w || 10;
      G = { kind: 'pergola', L: L, W: W, o2: { wall: wl }, solid: [[0, W - 0.45], [L - 0.45, W - 0.45]].concat(wl ? [] : [[0, 0], [L - 0.45, 0]]).map(function (q) { return { x: q[0], z: q[1], w: 0.45, d: 0.45 }; }), soft: { x: 0, z: 0, w: L, d: W }, walls: wl ? [{ x: -5, z: -0.805, w: L + 10, d: 0.75, lab: 'Wall' }] : [], zmin: wl ? -0.05 : null }; }   /* 325: where pergola3d's studio wall stands (flush behind the pergola) */
    else if (h === 'cabin') { var lay = o.layout || {}, L2 = num(lay.L) || 12, W2 = num(lay.W) || 10, cc = m.cabin || {}, psd = arr(lay.proj && lay.proj.sides), fl = !!(lay.sill && (lay.sill.back != null || lay.sill.left != null)), gp = arr(lay.onPar).length ? 0 : fl ? 0.3 : (psd.indexOf('back') >= 0 || psd.indexOf('left') >= 0 ? num(cc.proj && cc.proj.depth) || 1.5 : 0) + 1.25; var gb = gp, gl = gp; (function () { var ex = lay.ext || {}, md = function (k) { var m = 0; arr(ex[k]).forEach(function (P) { arr(P).forEach(function (q) { m = Math.max(m, +q[1] || 0); }); }); return m; }; if (md('back') > 0) gb = Math.max(gp, md('back') + 0.05); if (md('left') > 0) gl = Math.max(gp, md('left') + 0.05); })();   /* 420: each parapet beyond its own side's gap */   /* 418: parapet beyond a joined gap */   /* 314: the parapet behind + on the left, where the 3D studio has it (cabin3d studio) */
      var wgG = cbWing(cc, lay);   /* 360: the wing is solid too */
      var rmG = arr(lay.places).filter(function (p) { return /^(toilet|wc|store|pantry)$/.test(p.key) || /part$/.test(p.key); }).map(function (p) { var d9 = cbDims(cc, p, lay), rt = p.rot === 90; return /part$/.test(p.key) ? (rt ? { x: p.x, z: p.y, w: 0.3, d: num(p.len) || W2 } : { x: p.x, z: p.y, w: num(p.len) || L2, d: 0.3 }) : { x: p.x, z: p.y, w: d9[0], d: d9[1] }; });   /* 368 (owner): lounge furniture can stand inside the cabin — only its rooms are solid */
      G = { kind: 'cabin', L: L2, W: W2, o2: { wall: true }, soft: { x: 0.2, z: 0.2, w: L2 - 0.4, d: W2 - 0.4 }, solid: rmG.concat(wgG ? [{ x: wgG.x, z: wgG.y, w: wgG.L, d: wgG.W }] : []), walls: [{ x: -gl - 0.75, z: -gb - 0.75, w: L2 + gl + 12.75, d: 0.75, lab: 'Parapet · 3 ft' }, { x: -gl - 0.75, z: -gb - 0.75, w: 0.75, d: W2 + gb + 12.75, lab: 'Parapet · 3 ft' }], zmin: -gb, xmin: -gl }; }
    else if (h === 'fw') { var L3 = num(o.w) || 8; G = { kind: 'wall', L: L3, W: 0.6, o2: { wall: true, thin: true }, solid: [{ x: 0, z: 0, w: L3, d: 0.6 }], walls: [{ x: -12, z: -0.4, w: L3 + 24, d: 0.4 }], zmin: 0 }; }
    else if (h === 'bar') { var L4 = num(o.l) || 8; G = { kind: 'bar', L: L4, W: 6, o2: { wall: true }, solid: [{ x: 0, z: 0, w: L4, d: 2.4 }], walls: [{ x: -12, z: -3.3, w: L4 + 24, d: 0.3 }], zmin: -3 }; }
    else if (h === 'water') { var wi = wtrItem(x, m, o), wall = !/^MTO-TG-/.test(S.id) && !wi.wo.duo, L5 = wi.w + (wi.wo.greens ? 4.2 : 0);
      G = { kind: 'water', L: L5, W: wi.d, o2: { wall: wall }, solid: [{ x: 0, z: 0, w: L5, d: wi.d }], walls: wall ? [{ x: -12, z: -0.4, w: L5 + 24, d: 0.4 }] : [], zmin: wall ? 0 : null }; }
    else if (h === 'screen') { var L6 = Math.min(60, num(o.w) || 8), pw = /parapet|boundary|face/.test(scrPlace(S.id, m, o));
      G = { kind: 'wall', L: L6, W: 0.6, o2: { wall: true, thin: true }, solid: [{ x: 0, z: 0, w: L6, d: 0.6 }], walls: pw ? [{ x: -12, z: -0.4, w: L6 + 24, d: 0.4 }] : [], zmin: pw ? 0 : null }; }
    else if (h === 'furn') { var fs = fnSize(m), gb = /-T$/.test(S.id) || /table/i.test(x.n) ? 2.2 : 1.3; G = { kind: 'furn', L: fs.L, W: fs.W, o2: {}, solid: [{ x: 0, z: 0, w: fs.L, d: fs.W }], walls: [{ x: -3.35, z: -gb - 0.75, w: Math.max(fs.L + 9, 13) + 0.75, d: 0.75, lab: 'Parapet · 3 ft' }, { x: -3.35, z: -gb, w: 0.75, d: Math.max(fs.W + 8, 11), lab: 'Parapet · 3 ft' }], zmin: -gb, xmin: -2.6 }; }   /* 314: furn3d furnStudio's corner */   // 310
    else if (h === 'planter') {   // the pieces along the corner's two walls (lookCorner / space3d cornerStudio)
      var its = lookPlanterIts(), GAP = 0.35, IN = 0.25, nb = /-CW$/.test(S.id) ? its.length : Math.ceil(its.length / 2), bx = IN, D0 = 0, sz = 0, sol = [];
      its.forEach(function (i) { D0 = Math.max(D0, i.d); });
      its.forEach(function (it, i) { if (i < nb) { sol.push({ x: bx, z: IN, w: it.w, d: it.d }); bx += it.w + GAP; } else { if (!sz) sz = IN + D0 + GAP; sol.push({ x: IN, z: sz, w: it.d, d: it.w }); sz += it.w + GAP; } });
      var L7 = Math.max(bx, 4), W7 = Math.max(D0 + IN, sz, 3);
      G = { kind: 'corner', L: L7, W: W7, o2: {}, solid: sol, walls: [{ x: -0.5, z: -0.5, w: L7 + 12.5, d: 0.5 }, { x: -0.5, z: -0.5, w: 0.5, d: W7 + 12.5 }], zmin: 0, xmin: 0 }; }
    else if (/^(deck|vg|gf|sc|bench|gate|rail|ac|cp)$/.test(h)) {   /* 378: the 8 newer studios — the footprint the 3D drew (space3d pvFoot), else an estimate */
      var pf = CU3.m && CU3.m.pvFoot && CU3.fk === S.id ? CU3.m.pvFoot() : null, cf = cuFoot(x, m, o, cuCat(x, S.id)) || {}, C9 = CSZ[cuCat(x, S.id)] || {}, L9 = num(pf && pf.L) || cf.w || C9.w || 6, W9 = num(pf && pf.D) || cf.d || C9.d || 1, back = [{ x: -12, z: -0.4, w: L9 + 24, d: 0.4 }];
      G = h === 'deck' ? { kind: 'pergola', L: L9, W: W9, o2: {}, solid: [], soft: { x: 0, z: 0, w: L9, d: W9 }, walls: [] }
        : h === 'vg' || h === 'gf' || h === 'ac' || h === 'cp' ? { kind: 'wall', L: L9, W: W9, o2: { wall: true, thin: h !== 'ac' && h !== 'cp' }, solid: [{ x: 0, z: 0, w: L9, d: W9 }], walls: back, zmin: 0 }
        : h === 'rail' ? { kind: 'pergola', L: L9, W: W9, o2: {}, solid: [{ x: 0, z: W9 - 0.5, w: L9, d: 0.5 }, { x: -14, z: W9, w: L9 + 28, d: 14 }, { x: -14, z: -14, w: 13.9, d: W9 + 28 }, { x: L9 + 0.1, z: -14, w: 14, d: W9 + 28 }, { x: -14, z: -14.1, w: L9 + 28, d: 14 }], walls: [{ x: -14, z: W9, w: L9 + 28, d: 14, lab: 'Drop' }] }   /* pieces stay on the slab */
        : h === 'gate' ? { kind: 'wall', L: L9, W: W9, o2: { thin: true }, solid: [{ x: 0, z: 0, w: L9, d: W9 }], walls: h === 'gate' ? [{ x: -14, z: 0, w: 14, d: W9 }, { x: L9, z: 0, w: 14, d: W9 }] : [{ x: -14, z: W9, w: L9 + 28, d: 14, lab: 'Drop' }], zmin: h === 'gate' ? W9 : null }
        : { kind: 'free', L: L9, W: W9, o2: {}, solid: [{ x: 0, z: 0, w: L9, d: W9 }], walls: [] }; }
    else return null;
    G.name = nm; return G;
  }
  function lkR(it) { var tr = (+it.rot || 0) % 180; return { x: it.x, z: it.z, w: tr ? it.d : it.w, d: tr ? it.w : it.d }; }
  function lkHit(a, b, m) { m = m || 0; return a.x < b.x + b.w + m - 1e-6 && b.x < a.x + a.w + m - 1e-6 && a.z < b.z + b.d + m - 1e-6 && b.z < a.z + a.d + m - 1e-6; }
  function lkName(it) { var x = PRODS[it.sku]; return x ? short(x.n) : 'piece'; }
  function lookBad(it, G, others) {   // why a piece can't stand there ('' = it can)
    var r = lkR(it); if (G.zmin != null && r.z < G.zmin - 1e-6) return 'That is behind the wall'; if (G.xmin != null && r.x < G.xmin - 1e-6) return 'That is inside the wall';
    for (var i = 0; i < G.solid.length; i++) if (lkHit(r, G.solid[i])) return G.kind === 'pergola' && G.solid.length && G.solid[0].w < 1 ? 'It runs into a pergola post' : 'It runs into the ' + G.name.toLowerCase();
    if (G.kind === 'cabin' && G.soft && lkHit(r, G.soft) && !(r.x >= G.soft.x - 1e-6 && r.z >= G.soft.z - 1e-6 && r.x + r.w <= G.soft.x + G.soft.w + 1e-6 && r.z + r.d <= G.soft.z + G.soft.d + 1e-6)) return 'It runs into the cabin wall';   /* 368: inside or outside, not through the wall */
    if (G.kind === 'cabin' && G.soft && lkHit(r, G.soft) && !LK_UNDER[it.cat]) return G.kind === 'cabin' ? 'Only furniture, plants and small pieces go inside the cabin' : 'Only seating, plants and small pieces go under the ' + G.name.toLowerCase();
    for (var j = 0; j < others.length; j++) if (others[j] !== it && lkHit(r, lkR(others[j]))) return 'It runs into the ' + lkName(others[j]);
    return '';
  }
  function lookFree(it, G, others) {   // the nearest spot round where it is that is free (½ ft steps, up to 14 ft away)
    var x0 = it.x, z0 = it.z; if (!lookBad(it, G, others)) return true;
    for (var r = 0.5; r <= 14; r += 0.5) { for (var a = -r; a <= r; a += 0.5) { var c = [[a, -r], [a, r], [-r, a], [r, a]];
      for (var k = 0; k < 4; k++) { it.x = x0 + c[k][0]; it.z = z0 + c[k][1]; if (!lookBad(it, G, others)) return true; } } }
    it.x = x0; it.z = z0; return false;
  }
  function lookIns(it, G) { return !!(G.soft && lkHit(lkR(it), G.soft)); }
  function lookNow(raw) {   // what the 3D and the 2D both show: lookPlace + the spots set by hand; pieces without one go to a free spot (raw: as they are)
    if (!S || S.lkChild) return null; var G = lookGeo(); if (!G) return null;
    var R = lookPlace(G.L, G.W, G.o2), placed = []; R.G = G; if (raw) return R;
    R.items.filter(function (i) { return i.fixed; }).forEach(function (i) { placed.push(i); });
    R.items.forEach(function (i) { if (i.fixed) { if (lookBad(i, G, placed)) lookFree(i, G, placed); } else { lookFree(i, G, placed); placed.push(i); } i.in = lookIns(i, G); });
    var pp = { cat: 'person', x: G.L / 2 + 1.8, z: G.W + 3.3, w: 1.5, d: 1.5, rot: 0 }; lookFree(pp, G, R.items); R.person = { x: pp.x + 0.75, z: pp.z + 0.75 };   // where the person in the 3D can stand
    return R;
  }
  function lookFreeze(R) {   // the first change by hand: every piece keeps the spot it shows now
    lookArr().forEach(function (e) { e.pos = []; R.items.forEach(function (i) { if (i.lk === e.u) e.pos[i.li] = { x: Math.round(i.x * 48) / 48, z: Math.round(i.z * 48) / 48, r: i.rot || 0 }; }); });
  }
  /* 412 (owner: "−  7′ 11″  +" everywhere): ONE size control for the planner + every customiser — a − and a + with the size between (tap it to type 7'11", 7 11 or 7.9).
     A tap = 1″; held, it repeats by the inch and then by the foot. It fires the old action of that place: attribute `at` = pre + ':' + the change, where mode
     'in' = inches (±n), 'I' = 'I' + inches (planner fiStep), 'ft' = feet (decimal), 'set' = '=' + the new value in ft; o.unit 'in' = the value itself is in inches (levels). */
  function szTxt(v, u) { if (u === 'in') { var iv = Math.round(num(v) || 0); return (iv > 0 ? '+' : iv < 0 ? '−' : '') + Math.abs(iv) + '″'; } var t = Math.round((num(v) || 0) * 12), sg = t < 0 ? '−' : ''; t = Math.abs(t); var f = Math.floor(t / 12), i = t - f * 12; return sg + f + '′' + (i ? ' ' + i + '″' : ''); }
  function szParse(s, u) { s = String(s || '').replace(/[′’]/g, "'").replace(/[″”]/g, '"').replace(/ft|feet/gi, "'").replace(/in(ch(es)?)?/gi, '"').trim(); if (!s) return null; var neg = /^[-−]/.test(s); s = s.replace(/^[-−+]/, '');
    var n = (s.match(/\d+(\.\d+)?/g) || []).map(Number); if (!n.length) return null; var v;
    if (u === 'in') v = /'/.test(s) ? n[0] * 12 + (n[1] || 0) : n[0]; else if (n.length > 1) v = n[0] + n[1] / 12; else if (/"/.test(s) && !/'/.test(s)) v = n[0] / 12; else v = n[0];
    return neg ? -v : v; }
  function szcHtml(at, pre, v, o) { o = o || {}; var dis = function (d) { var nv = (num(v) || 0) + d * (o.unit === 'in' ? 1 : 1 / 12); return (o.min != null && nv < o.min - 1e-6) || (o.max != null && nv > o.max + 1e-6) ? ' disabled' : ''; };
    return '<span class="szc' + (o.cls ? ' ' + o.cls : '') + '" data-szat="' + at + '" data-szpre="' + String(pre).replace(/"/g, '&quot;') + '" data-szm="' + (o.mode || 'in') + '" data-szu="' + (o.unit || 'ft') + '" data-v="' + (num(v) || 0) + '"' + (o.min != null ? ' data-szmin="' + o.min + '"' : '') + (o.max != null ? ' data-szmax="' + o.max + '"' : '') + '>' +
      '<button type="button" class="szb" data-szd="-1" aria-label="Less"' + dis(-1) + '>−</button><input class="szi" inputmode="text" enterkeyhint="done" aria-label="' + (o.lbl || 'Size') + '" value="' + szTxt(v, o.unit) + '"><button type="button" class="szb" data-szd="1" aria-label="More"' + dis(1) + '>+</button></span>'; }
  window.szcHtml = szcHtml; window.szTxt = szTxt;
  var SZR = null;
  function szFind(at, pre) { var L = document.querySelectorAll('.szc[data-szat="' + at + '"]'); for (var i = 0; i < L.length; i++) if (L[i].getAttribute('data-szpre') === pre && L[i].offsetParent !== null) return L[i]; return null; }
  function szFire(el, dIn, abs) {   // dIn = change in inches (or the value's own unit), abs = a typed value
    var at = el.getAttribute('data-szat'), pre = el.getAttribute('data-szpre'), m = el.getAttribute('data-szm'), u = el.getAttribute('data-szu'), v = num(el.getAttribute('data-v')) || 0, mn = num(el.getAttribute('data-szmin')), mx = num(el.getAttribute('data-szmax'));
    var nv = abs != null ? abs : u === 'in' ? v + dIn : Math.round((v + dIn / 12) * 12) / 12; if (mn != null) nv = Math.max(mn, nv); if (mx != null) nv = Math.min(mx, nv); var dv = nv - v; if (Math.abs(dv) < 1e-6) return false;
    var code = m === 'set' ? '=' + (Math.round(nv * 1200) / 1200) : m === 'ft' ? String(Math.round(dv * 1200) / 1200) : m === 'I' ? 'I' + Math.round(dv * 12) : String(u === 'in' ? Math.round(dv) : Math.round(dv * 12));
    var b = document.createElement('button'); b.type = 'button'; b.setAttribute(at, pre + ':' + code); b.style.display = 'none'; (el.parentNode || document.body).insertBefore(b, el.nextSibling); try { b.click(); } finally { if (b.parentNode) b.parentNode.removeChild(b); } return true; }
  function szStop() { if (SZR) { clearTimeout(SZR.t); SZR = null; } }
  document.addEventListener('pointerdown', function (e) { var b = e.target.closest && e.target.closest('.szc .szb'); if (!b || b.disabled) return; e.preventDefault(); e.stopPropagation(); var el = b.closest('.szc'), at = el.getAttribute('data-szat'), pre = el.getAttribute('data-szpre'), d = +b.getAttribute('data-szd'), u = el.getAttribute('data-szu');
    szStop(); szFire(el, d); var n = 0; SZR = { at: at, pre: pre };
    var tick = function () { if (!SZR) return; n++; var cur = szFind(at, pre); if (!cur) return szStop(); var big = u !== 'in' && n > 10; if (big) { var v = num(cur.getAttribute('data-v')) || 0, t = Math.round(v * 12), to = d > 0 ? (Math.floor(t / 12) + 1) * 12 : (Math.ceil(t / 12) - 1) * 12; if (!szFire(cur, to - t)) return szStop(); } else if (!szFire(cur, d)) return szStop(); SZR.t = setTimeout(tick, big ? 260 : 85); };
    SZR.t = setTimeout(tick, 450); }, true);
  document.addEventListener('pointerup', szStop, true); document.addEventListener('pointercancel', szStop, true); window.addEventListener('blur', function (e) { if (e.target === window) szStop(); });
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.szc')) { if (e.target.closest('.szb')) { e.preventDefault(); } e.stopPropagation(); } }, true);
  document.addEventListener('focusin', function (e) { var i = e.target; if (i && i.classList && i.classList.contains('szi')) setTimeout(function () { try { i.select(); } catch (x) {} }, 0); });
  var szGo = function (i) { var el = i.closest('.szc'); if (!el || i._szDone) return; i._szDone = true; var v = szParse(i.value, el.getAttribute('data-szu')); if (v == null || !isFinite(v)) { i.value = szTxt(el.getAttribute('data-v'), el.getAttribute('data-szu')); return; } if (!szFire(el, 0, v)) i.value = szTxt(el.getAttribute('data-v'), el.getAttribute('data-szu')); };
  document.addEventListener('keydown', function (e) { var i = e.target; if (!i || !i.classList || !i.classList.contains('szi')) return; e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); szGo(i); i.blur(); } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); szFire(i.closest('.szc'), e.key === 'ArrowUp' ? 1 : -1); } }, true);
  document.addEventListener('change', function (e) { var i = e.target; if (i && i.classList && i.classList.contains('szi')) { e.stopPropagation(); szGo(i); } }, true);
  document.addEventListener('input', function (e) { if (e.target && e.target.classList && e.target.classList.contains('szi')) e.stopPropagation(); }, true);
  (function () { var st = document.createElement('style'); st.textContent = '.szc{display:inline-flex;align-items:center;gap:6px;flex:none}.szc .szb{width:38px;height:38px;border-radius:50%;border:1.5px solid #D9CDBB;background:#fff;color:#2E2E2E;font:600 20px/1 Inter,sans-serif;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;touch-action:manipulation;user-select:none;-webkit-user-select:none}.szc .szb:hover:not(:disabled){border-color:#C26445;color:#C26445}.szc .szb:active:not(:disabled){background:#FBEDE7}.szc .szb:disabled{opacity:.35;cursor:default}.szc .szi{width:86px;height:38px;border:1.5px solid #E2D6C4;border-radius:10px;background:#FFFBF5;text-align:center;font:700 15px Inter,sans-serif;color:#2E2E2E;padding:0 4px;box-sizing:border-box}.szc .szi:focus{outline:none;border-color:#C26445;background:#fff}.szc.sm .szb{width:32px;height:32px;font-size:18px}.szc.sm .szi{width:74px;height:32px;font-size:14px}'; (document.head || document.documentElement).appendChild(st); })();
  function fiS(v) { var t = Math.round(num(v) * 12), f = Math.floor(t / 12), i = t - f * 12; return f + '′' + (i ? ' ' + i + '″' : ''); }

  var LK2 = { z: 1, px: 0, pz: 0, sel: null, sz: false, meas: false, msg: '', drag: null };
  function lk2Host() {
    if (!S || S.lkChild || !LOOKSET[lookHost()] || !DS_SOLO) return null;
    if (typeof P3 !== 'undefined' && P3.open && isPg(S.id)) return S.site ? null : document.getElementById('pg3St');
    if (CU.open) { var st = document.querySelector('#cuOv .cu-st'); return st && document.getElementById('cu3d') && !st.classList.contains('photo') ? st : null; }
    if (S.studio && PRODS[S.id].cz.unit === 'cabin' && !S.site) return document.querySelector('#cbStage .cbs-v');
    return null;
  }
  function lk2Sync() {
    var st = lk2Host(); document.querySelectorAll('.lk-vt,.lk2').forEach(function (n) { if (!st || n.parentNode !== st) n.remove(); }); if (!st) return; lookCss();
    var vt = st.querySelector('.lk-vt'); if (!vt) { vt = document.createElement('div'); vt.className = 'lk-vt'; st.appendChild(vt);
      vt.addEventListener('click', function (e) { var b = e.target.closest('[data-l2v]'); e.stopPropagation(); if (!b || !S) return; if (b.getAttribute('data-l2v') === '3d' && S.v2 && cbParkStop()) return; S.v2 = b.getAttribute('data-l2v') === '2d'; LK2.sel = null; LK2.sz = false; if (S.v2) LK2.z = 1, LK2.px = LK2.pz = 0; lk2Sync(); if (!S.v2) lookRedraw(); }); }
    vt.innerHTML = '<button type="button" data-l2v="3d" class="' + (S.v2 ? '' : 'on') + '">3D</button><button type="button" data-l2v="2d" class="' + (S.v2 ? 'on' : '') + '">2D layout</button>';
    var ov = st.querySelector('.lk2'); if (!S.v2) { if (ov) ov.remove(); return; }
    if (!ov) { ov = document.createElement('div'); ov.className = 'lk2'; ov.innerHTML = '<div class="lk2-cv"></div><div class="lk2-top"></div><div class="lk2-tb"></div><div class="lk2-msg"></div>'; st.appendChild(ov); lk2Wire(ov); }
    lk2Paint();
  }
  function lk2El() { var st = lk2Host(); return st && st.querySelector('.lk2'); }
  function lk2Say(t) { LK2.msg = t; var m = document.querySelector('.lk2-msg'); if (m) { m.textContent = t; m.classList.toggle('on', !!t); clearTimeout(LK2.mt); LK2.mt = setTimeout(function () { LK2.msg = ''; m.classList.remove('on'); }, 2600); } }
  function lk2View(R, cw, ch) {   // the part of the plan on screen (feet): everything + 2.5 ft, at the zoom and pan
    var G = R.G, x0 = -1.5, z0 = -1.5, x1 = G.L + 1.5, z1 = G.W + 1.5;
    G.walls.forEach(function (w) { z0 = Math.min(z0, w.z - 0.8); x0 = Math.min(x0, w.x - 0.8); }); R.items.forEach(function (i) { var r = lkR(i); x0 = Math.min(x0, r.x); z0 = Math.min(z0, r.z); x1 = Math.max(x1, r.x + r.w); z1 = Math.max(z1, r.z + r.d); });
    x0 -= 1.5; z0 -= 1.5; x1 += 1.5; z1 += 1.5; var top = 56, bot = LK2.sel ? (LK2.sz ? 190 : 120) : 62, ah = Math.max(80, ch - top - bot), bw = x1 - x0, bh = z1 - z0, a = cw / ah;   // fit it between the top buttons and the toolbar
    if (bw / bh < a) bw = bh * a; else bh = bw / a; var f = bh / ah;
    if (!LK2.base || !LK2.drag && !LK2.dg) LK2.base = { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2 + (bot - top) / 2 * f, bw: bw, bh: ch * f };
    var B = LK2.base; LK2.px = Math.max(-B.bw * 0.45, Math.min(B.bw * 0.45, LK2.px || 0)); LK2.pz = Math.max(-B.bh * 0.45, Math.min(B.bh * 0.45, LK2.pz || 0));   /* 327: never pan the plan off the screen */
    var w = B.bw / LK2.z, h = B.bh / LK2.z; return { x: B.cx + LK2.px - w / 2, z: B.cz + LK2.pz - h / 2, w: w, h: h, ppf: cw / w };
  }
  function lk2Dim(x1, z1, x2, z2, off, t, ppf, col) {   // an AutoCAD-style dimension: extension lines, arrows both ends, the size in the middle
    col = col || '#2E2E2E'; var hz = Math.abs(z2 - z1) < 1e-6, L = hz ? x2 - x1 : z2 - z1; if (Math.abs(L) < 0.05) return '';
    var o = off, ax = hz ? x1 : x1 + o, az = hz ? z1 + o : z1, bx = hz ? x2 : x2 + o, bz = hz ? z2 + o : z2, ah = 7 / ppf, fs = 11 / ppf;
    var ext = Math.abs(o) < 1e-6 ? '' : hz ? '<path d="M' + x1 + ' ' + z1 + 'V' + (z1 + o) + 'M' + x2 + ' ' + z2 + 'V' + (z2 + o) + '" vector-effect="non-scaling-stroke" stroke-opacity=".6"/>' : '<path d="M' + x1 + ' ' + z1 + 'H' + (x1 + o) + 'M' + x2 + ' ' + z2 + 'H' + (x2 + o) + '" vector-effect="non-scaling-stroke" stroke-opacity=".6"/>';
    var arr2 = hz ? 'M' + (ax + ah) + ' ' + (az - ah / 2.5) + 'L' + ax + ' ' + az + 'L' + (ax + ah) + ' ' + (az + ah / 2.5) + 'M' + (bx - ah) + ' ' + (bz - ah / 2.5) + 'L' + bx + ' ' + bz + 'L' + (bx - ah) + ' ' + (bz + ah / 2.5)
      : 'M' + (ax - ah / 2.5) + ' ' + (az + ah) + 'L' + ax + ' ' + az + 'L' + (ax + ah / 2.5) + ' ' + (az + ah) + 'M' + (bx - ah / 2.5) + ' ' + (bz - ah) + 'L' + bx + ' ' + bz + 'L' + (bx + ah / 2.5) + ' ' + (bz - ah);
    var mx = (ax + bx) / 2, mz = (az + bz) / 2, tw = (t.length * 6.2 + 8) / ppf, th = 15 / ppf;
    return '<g class="lk2-dim" stroke="' + col + '" fill="none" stroke-width="1" vector-effect="non-scaling-stroke">' + ext + '<path d="M' + ax + ' ' + az + 'L' + bx + ' ' + bz + arr2 + '" vector-effect="non-scaling-stroke"/></g>' +
      '<g transform="translate(' + mx + ' ' + mz + ')' + (hz ? '' : ' rotate(-90)') + '"><rect x="' + (-tw / 2) + '" y="' + (-th / 2) + '" width="' + tw + '" height="' + th + '" rx="' + (3 / ppf) + '" fill="#fff" stroke="' + col + '" stroke-width="0.6" vector-effect="non-scaling-stroke"/><text x="0" y="' + (fs * 0.36) + '" font-size="' + fs + '" text-anchor="middle" fill="' + col + '" font-weight="600">' + esc(t) + '</text></g>';
  }
  var LK2C = { sofa: '#C9B79C', dining: '#C9B79C', chair: '#C9B79C', table: '#B99A75', stool: '#C9B79C', bench: '#B99A75', swing: '#C9B79C', planter: '#B98C6A', plant: '#7FA36A', lights: '#E8C56A', sculpture: '#A9A39A', feature: '#9C8F80', privacy: '#9C8F80', bar: '#8C7A66', counter: '#8C7A66', water: '#7FA7C2' };
  function lk2Gaps(r, G, ppf, col) {   // how far a piece is from the design: the free gap on each axis (or, under it, from its left and front edges)
    var h = '', H = { x: 0, z: 0, w: G.L, d: G.W }, cz = r.z + r.d / 2, cx = r.x + r.w / 2;
    if (lkHit(r, H) && G.soft) { h += lk2Dim(0, cz, r.x, cz, 0, fiS(r.x), ppf, col) + lk2Dim(cx, r.z + r.d, cx, G.W, 0, fiS(G.W - r.z - r.d), ppf, col); return h; }
    if (r.x >= G.L) h += lk2Dim(G.L, cz, r.x, cz, 0, fiS(r.x - G.L), ppf, col); else if (r.x + r.w <= 0) h += lk2Dim(r.x + r.w, cz, 0, cz, 0, fiS(-r.x - r.w), ppf, col);
    if (r.z >= G.W) h += lk2Dim(cx, G.W, cx, r.z, 0, fiS(r.z - G.W), ppf, col); else if (r.z + r.d <= 0) h += lk2Dim(cx, r.z + r.d, cx, 0, 0, fiS(-r.z - r.d), ppf, col);
    return h;
  }
  function lk2Paint() {
    var ov = lk2El(); if (!ov) return; var cv = ov.querySelector('.lk2-cv'), cw = cv.clientWidth || 600, ch = cv.clientHeight || 400, R = lookNow(); if (!R) return;
    var G = R.G, its = R.items, d = LK2.drag; if (d) its.forEach(function (i) { if (i.lk + ':' + i.li === d.id) { i.x = d.x; i.z = d.z; } });
    var V = lk2View(R, cw, ch), ppf = V.ppf, sw = function (px) { return px / ppf; }, h = '';
    h += '<defs><pattern id="lk2g" width="1" height="1" patternUnits="userSpaceOnUse"><path d="M1 0H0V1" fill="none" stroke="#E4DFD6" stroke-width="' + sw(0.6) + '"/></pattern><pattern id="lk2h" width="0.6" height="0.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V0.6" stroke="#8A8378" stroke-width="' + sw(1) + '"/></pattern></defs>';
    h += '<rect x="' + (V.x - 50) + '" y="' + (V.z - 50) + '" width="' + (V.w + 100) + '" height="' + (V.h + 100) + '" fill="#FAF8F4"/><rect x="' + (V.x - 50) + '" y="' + (V.z - 50) + '" width="' + (V.w + 100) + '" height="' + (V.h + 100) + '" fill="url(#lk2g)"/>';
    G.walls.forEach(function (w) { h += '<rect x="' + w.x + '" y="' + w.z + '" width="' + w.w + '" height="' + w.d + '" fill="url(#lk2h)" stroke="#5E574E" stroke-width="1" vector-effect="non-scaling-stroke"/>'; });
    G.walls.forEach(function (w) { if (!w.lab) return; var fz = 10 / ppf, hz = w.w >= w.d, cx = hz ? Math.max(w.x, V.x) + 4 : w.x - fz * 0.5, cz = hz ? w.z - fz * 0.5 : Math.max(w.z, V.z) + 4;   /* 314 */
      h += '<text x="' + cx + '" y="' + cz + '" font-size="' + fz + '" fill="#5E574E" font-weight="700"' + (hz ? '' : ' transform="rotate(90 ' + cx + ' ' + cz + ')"') + '>' + esc(w.lab) + '</text>'; });
    if (G.kind === 'cabin') h += lk2Cabin(ppf);
    else if (G.kind === 'pergola') { h += '<rect x="0" y="0" width="' + G.L + '" height="' + G.W + '" fill="rgba(46,46,46,.06)" stroke="#2E2E2E" stroke-width="2" vector-effect="non-scaling-stroke"/>';
      for (var rx = 1.2; rx < G.L - 0.3; rx += 1.2) h += '<path d="M' + rx + ' 0V' + G.W + '" stroke="#2E2E2E" stroke-opacity=".14" stroke-width="1" vector-effect="non-scaling-stroke"/>';
      [[0, 0], [G.L, 0], [0, G.W], [G.L, G.W]].forEach(function (p) { if (G.o2.wall && p[1] === 0) return; h += '<rect x="' + (p[0] - 0.25) + '" y="' + (p[1] - 0.25) + '" width="0.5" height="0.5" fill="#2E2E2E"/>'; }); }
    else G.solid.forEach(function (s) { h += '<rect x="' + s.x + '" y="' + s.z + '" width="' + s.w + '" height="' + s.d + '" fill="#D9D2C7" stroke="#2E2E2E" stroke-width="2" vector-effect="non-scaling-stroke"/>'; });
    var hl = G.kind === 'cabin' ? -1e9 : G.kind === 'pergola' ? G.W / 2 : G.solid.length ? G.solid[0].z + G.solid[0].d / 2 : G.W / 2, fs0 = 12 / ppf;
    if (G.L * ppf > 70) h += '<text x="' + (G.kind === 'corner' ? G.solid[0].x + G.solid[0].w / 2 : G.L / 2) + '" y="' + (hl + fs0 * 0.35) + '" font-size="' + fs0 + '" text-anchor="middle" fill="#2E2E2E" fill-opacity=".55" font-weight="700">' + esc(G.name) + '</text>';
    var sel = null, bad = '';
    its.forEach(function (it) { var id = it.lk + ':' + it.li, r = lkR(it), on = id === LK2.sel, x = PRODS[it.sku], c = LK2C[it.cat] || '#C9B79C', round = it.cat === 'plant' || /round/i.test(x && x.n || '');
      if (on) { sel = it; bad = d ? lookBad(it, G, its) : ''; }
      var st = on ? (bad ? '#C0392B' : '#C26445') : '#5E574E', fo = it.in && !on ? 0.82 : 1;
      h += '<g data-pc="' + id + '" class="lk2-pc' + (on ? ' on' : '') + '" opacity="' + fo + '">' + (round ? '<ellipse cx="' + (r.x + r.w / 2) + '" cy="' + (r.z + r.d / 2) + '" rx="' + r.w / 2 + '" ry="' + r.d / 2 + '"' : '<rect x="' + r.x + '" y="' + r.z + '" width="' + r.w + '" height="' + r.d + '" rx="' + Math.min(0.25, r.w / 4) + '"') +
        ' fill="' + c + '" stroke="' + st + '" stroke-width="' + (on ? 2.5 : 1.2) + '" vector-effect="non-scaling-stroke"/>';
      if (!round && it.rot != null) { var fr = { 0: [r.x, r.z + r.d, r.x + r.w, r.z + r.d], 90: [r.x + r.w, r.z, r.x + r.w, r.z + r.d], 180: [r.x, r.z, r.x + r.w, r.z], 270: [r.x, r.z, r.x, r.z + r.d] }[((it.rot % 360) + 360) % 360];
        if (fr && /sofa|bench|chair|bar|counter|feature|privacy|water|swing/.test(it.cat)) h += '<path d="M' + fr[0] + ' ' + fr[1] + 'L' + fr[2] + ' ' + fr[3] + '" stroke="' + st + '" stroke-width="' + (on ? 3.5 : 2.5) + '" vector-effect="non-scaling-stroke" stroke-dasharray="' + sw(5) + ' ' + sw(3) + '"/>'; }
      var nm = lkName(it), mx = Math.floor((r.w * ppf - 6) / 6.2); if (mx >= 3) { var t = nm.length > mx ? nm.slice(0, Math.max(2, mx - 1)) + '…' : nm, fs = 10.5 / ppf;
        h += '<text x="' + (r.x + r.w / 2) + '" y="' + (r.z + r.d / 2 + fs * 0.35) + '" font-size="' + fs + '" text-anchor="middle" fill="#2E2E2E" pointer-events="none">' + esc(t) + '</text>'; }
      h += '</g>'; });
    if (LK2.meas) its.forEach(function (it) { if (it === sel) return; var r = lkR(it); h += lk2Dim(r.x, r.z, r.x + r.w, r.z, -sw(12), fiS(r.w), ppf, '#6B6660') + lk2Gaps(r, G, ppf, '#6B6660'); });
    var bb = G.kind === 'pergola' || !G.solid.length ? { x: 0, z: 0, w: G.L, d: G.W } : G.solid.reduce(function (a, r) { var x0 = Math.min(a.x, r.x), z0 = Math.min(a.z, r.z); return { x: x0, z: z0, w: Math.max(a.x + a.w, r.x + r.w) - x0, d: Math.max(a.z + a.d, r.z + r.d) - z0 }; }, G.solid[0]);
    h += lk2Dim(bb.x, bb.z, bb.x + bb.w, bb.z, -sw(22) - (G.zmin != null && bb.z - G.zmin < 1.5 ? 1.2 : 0), fiS(bb.w), ppf) + (bb.d >= 1 ? lk2Dim(bb.x + bb.w, bb.z, bb.x + bb.w, bb.z + bb.d, sw(22), fiS(bb.d), ppf) : '');
    if (sel) { var r = lkR(sel), col = bad ? '#C0392B' : '#C26445'; h += lk2Dim(r.x, r.z, r.x + r.w, r.z, -sw(14), fiS(r.w), ppf, col) + lk2Dim(r.x, r.z, r.x, r.z + r.d, -sw(14), fiS(r.d), ppf, col) + lk2Gaps(r, G, ppf, col); }
    cv.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + V.x + ' ' + V.z + ' ' + V.w + ' ' + V.h + '" width="' + cw + '" height="' + ch + '" font-family="Inter,sans-serif">' + h + '</svg>';
    LK2.R = R; LK2.V = V;
    ov.querySelector('.lk2-top').innerHTML = '<span class="lk2-z"><button type="button" data-l2="z:-1" aria-label="Zoom out">−</button><b>' + Math.round(LK2.z * 100) + '%</b><button type="button" data-l2="z:1" aria-label="Zoom in">+</button><button type="button" data-l2="fit" aria-label="Fit" title="Fit">⤢</button></span><button type="button" data-l2="meas" class="' + (LK2.meas ? 'on' : '') + '" title="All sizes">📏 Sizes</button>';
    var tb = ov.querySelector('.lk2-tb'), e = sel && lookGet(sel.lk), xs = e && PRODS[e.id], cab = G.kind === 'cabin';
    if (cab) ov.querySelector('.lk2-top').insertAdjacentHTML('afterbegin', (cbRackOn(S.o.layout).length ? '<button type="button" data-l2="cbr:add" class="lk2-in">+ Rack</button>' : '') + (S.o.layout.use ? '' : '<button type="button" data-l2="cbadd" class="lk2-in' + (LK2.cbAdd ? ' on' : '') + '">+ Inside</button>') + '<span class="lk2-z lk2-ur"><button type="button" data-l2="cbu:-1" aria-label="Undo"' + (S.hi > 0 ? '' : ' disabled') + '>↶</button><button type="button" data-l2="cbu:1" aria-label="Redo"' + (S.hist && S.hi < S.hist.length - 1 ? '' : ' disabled') + '>↷</button></span>');
    if (cab && /^[KU]:/.test(LK2.sel || '')) { tb.innerHTML = lk2KUBar(); tb.className = 'lk2-tb sel'; }
    else if (cab && (S.sel3 || S.psel != null)) { tb.innerHTML = lk2CabBar(); tb.className = 'lk2-tb sel'; }
    else if (cab && /^F:/.test(LK2.sel || '')) { tb.innerHTML = '<div class="lk2-tr"><b class="lk2-nm">' + (/:wc$/.test(LK2.sel) ? 'WC' : 'Basin') + '</b>' + mvBtn() + '<button type="button" data-l2="cbx" class="lk2-ok">✓ Done</button></div>'; tb.className = 'lk2-tb sel'; }
    else if (cab && LK2.cbAdd) { tb.innerHTML = '<div class="lk2-sz lk2-cbk"><p>Add inside the cabin — then drag it where you want</p>' + arr(c0().items).filter(cbPlaceable).map(function (it) { return '<button type="button" data-l2="cba:' + esc(it.key) + '">+ ' + esc(CB_SHORT[it.key] || String(it.name || '').replace(/ — .*$/, '')) + '</button>'; }).join('') + '</div>'; tb.className = 'lk2-tb sel'; }
    else if (!sel || !e) { tb.innerHTML = '<p>' + (cab ? 'Tap a wall panel to make it a door, window or glass · drag rooms inside · tap a piece outside to move it' : its.length ? 'Tap a piece to move, turn, size or remove it · drag the plan to look around' : 'Pieces you add in the Complete the look step show here — move, turn and size them on this layout') + '</p>'; tb.className = 'lk2-tb hint'; }
    else { var n = Math.max(1, +e.n || 1), m = xs.cz, a = lookAmt(e);
      var row = '<div class="lk2-tr"><b class="lk2-nm">' + esc(short(xs.n)) + (n > 1 ? ' <small>' + (sel.li + 1) + ' of ' + n + '</small>' : '') + (a != null ? ' <small>· ' + rs(a) + (n > 1 ? ' for ' + n : '') + '</small>' : '') + '</b>' +
        '<button type="button" data-l2="turn">↻ Turn</button>' + (m ? '<button type="button" data-l2="size" class="' + (LK2.sz ? 'on' : '') + '">⇲ Size</button>' : '') +
        '<span class="lk2-n"><button type="button" data-l2="n:-1" aria-label="One less">−</button><b>' + n + '</b><button type="button" data-l2="n:1" aria-label="One more"' + (n >= 10 ? ' disabled' : '') + '>+</button></span>' +
        '<button type="button" data-l2="del" aria-label="Remove this one">🗑</button>' + (m ? '<button type="button" data-l2="cu">✎</button>' : '') + '<button type="button" data-l2="done" class="lk2-ok">✓ Done</button></div>';
      if (LK2.sz && m) row = lk2SizeRows(e, m) + row;
      tb.innerHTML = row; tb.className = 'lk2-tb sel'; }
    var mg = ov.querySelector('.lk2-msg'); mg.textContent = LK2.msg; mg.classList.toggle('on', !!LK2.msg);
    LK2.pick = /\bsel\b/.test(tb.className) ? tb.innerHTML : ''; if (lk2PickPut()) { tb.innerHTML = ''; tb.className = 'lk2-tb'; } setTimeout(lk2PickPut, 0);   /* 394 (owner): a picked thing's options sit in the right panel, not on the viewer */
  }
  function lk2PickPut() { var old = document.getElementById('lk2Pick'), ov = document.querySelector('.lk2'), on2 = ov && ov.offsetParent && S && S.v2; if (!LK2.pick || !on2) { if (old) old.remove(); return false; }
    var aq = document.querySelector('#mtoCfg .ds-aq') || document.querySelector('.pg3-ov .pg3-pn .ds-aq'); if (!aq || !aq.offsetParent) { if (old) old.remove(); return false; }
    var el = old && aq.contains(old) ? old : null; if (!el) { if (old) old.remove(); el = document.createElement('div'); el.id = 'lk2Pick'; el.className = 'lk2-pick'; aq.insertBefore(el, aq.firstChild); }
    if (el._h !== LK2.pick) { el.innerHTML = lk2PickHtml(LK2.pick); el._h = LK2.pick; } var sk = String(LK2.sel || '') + '|' + (S.sel3 ? S.sel3.side + S.sel3.i : '') + '|' + S.psel; if (el._sel !== sk) { el._sel = sk; lk2PickScroll(el); } return true; }
  var LK2_IC = { B: '<path d="M4 5h16v14H4z"/><path d="M4 12h16"/>', P: '<path d="M4 4v16h16"/><path d="M11 4v9"/>', U: '<path d="M4 11v6h16v-6"/><path d="M6 11V8a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v3"/><path d="M6 17v2M18 17v2"/>', K: '<path d="M5 4v16M19 4v16M5 9h14M5 15h14"/>', F: '<path d="M7 4h10v6H7z"/><path d="M9 10v10h6V10"/>', L: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/>' };
  function cbParked(lay) {   // 398 (owner): furniture parked outside the cabin on the 2D for a while → as furnOut entries
    var FP = (lay && lay.inside && lay.inside.fpos) || {}, out = [], IS = (lay && lay.inside) || {};
    Object.keys(FP).forEach(function (k) { var p = FP[k]; if (!p || !p.park) return; var m = /^A_([a-zA-Z0-9_]+)-(\d+)$/.exec(k); if (m && +m[2] >= (Math.round(num((IS.adds || {})[m[1]])) || 0)) return;
      var r = p.r || [-1, -1, 1, 1], b = p.b || r; out.push({ key: k, x: +p.x, z: +p.z, ry: +p.ry || 0, w: r[2] - r[0], d: r[3] - r[1], r: [p.x + r[0], p.z + r[1], p.x + r[2], p.z + r[3]], body: [p.x + b[0], p.z + b[1], p.x + b[2], p.z + b[3]], park: true }); });
    return out; }
  /* 418 (owner): a gap the planner joined into the cabin (lay.ext {side: [[[u, d]…]…]}) — shown on the 2D, its floor counts as inside */
  function cbExt(lay) { var out = [], E = lay && lay.ext; if (!E || typeof E !== 'object') return out; SIDES.forEach(function (sd) { arr(E[sd]).forEach(function (P) { if (!Array.isArray(P) || P.length < 2) return; var Q = P.map(function (q) { return [num(q[0]), Math.max(0, Math.min(4, num(q[1])))]; }).sort(function (a, b) { return a[0] - b[0]; }); if (Q[Q.length - 1][0] - Q[0][0] > 0.5) out.push({ side: sd, P: Q, u0: Q[0][0], u1: Q[Q.length - 1][0] }); }); }); return out; }
  function cbExtXY(lay, sd, u, d) { var L = num(lay.L), W = num(lay.W); return sd === 'back' ? [u, -d] : sd === 'front' ? [u, W + d] : sd === 'left' ? [-d, W - u] : [L + d, W - u]; }
  function cbExtD(R, sd, u) { for (var i = 0; i < R.length; i++) { var r = R[i]; if (r.side !== sd || u < r.u0 - 0.01 || u > r.u1 + 0.01) continue; for (var k = 0; k < r.P.length - 1; k++) { var a = r.P[k], b = r.P[k + 1]; if (u >= a[0] - 0.01 && u <= b[0] + 0.01) { var t = b[0] - a[0] > 1e-6 ? (u - a[0]) / (b[0] - a[0]) : 0; return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, t)); } } } return 0; }
  function cbExtIn(lay, x, z) { var L = num(lay.L), W = num(lay.W), R = cbExt(lay), sd, u, d; if (!R.length) return false; if (z < 0) { sd = 'back'; u = x; d = -z; } else if (z > W) { sd = 'front'; u = x; d = z - W; } else if (x < 0) { sd = 'left'; u = W - z; d = -x; } else if (x > L) { sd = 'right'; u = W - z; d = x - L; } else return false; return d <= cbExtD(R, sd, u); }
  function cbInBox(lay, x, z) { var L = num(lay.L), W = num(lay.W); if (x >= 0 && x <= L && z >= 0 && z <= W) return true; if (cbExtIn(lay, x, z)) return true; try { var wg = lay.wing && cbWing(c0(), lay); if (wg && x >= wg.x && x <= wg.x + num(wg.L || lay.wing.L) && z >= wg.y && z <= wg.y + num(wg.W || lay.wing.W)) return true; } catch (e) {} return false; }
  function cbParkStop() {   // 398: before the 3D, the next / last step or back to the plan — nothing may be left outside
    if (!S || !S.o || !S.o.layout || !PRODS[S.id] || PRODS[S.id].cz.unit !== 'cabin') return false; var n = cbParked(S.o.layout).length; if (!n) return false;
    var t = (n === 1 ? '1 item is' : n + ' items are') + ' lying outside the cabin — remove ' + (n === 1 ? 'it' : 'them') + ' or fit ' + (n === 1 ? 'it' : 'them') + ' inside first';
    if (!S.v2) { S.v2 = true; try { draw(); } catch (e) {} } try { lk2Say(t); } catch (e) {} try { toast(t); } catch (e) {} return true; }
  window.mtoCabParked = function () { return S && S.o && S.o.layout ? cbParked(S.o.layout).length : 0; };
  function lk2PickHtml(h) {   // 398 (owner: "baki customiser / planner jaisa"): the picked thing as a question in the panel — eyebrow, heading, sub-headings, size rows, cards, chips
    var t = document.createElement('div'); t.innerHTML = h; var tr = t.querySelector('.lk2-tr'); if (!tr) return '<p class="lk2-ey">On the 2D layout</p>' + h;
    var nm = tr.querySelector('.lk2-nm'), ok = tr.querySelector('.lk2-ok'); if (nm) nm.remove(); if (ok) ok.remove(); tr.remove();
    var k = (S && S.sel3) ? 'B' : String(LK2.sel || '').charAt(0) || 'P', nmH = nm ? nm.innerHTML : 'Picked', sub = '';
    var m = /^(.*?)\s*<small>\s*·?\s*(.*?)<\/small>\s*$/.exec(nmH); if (m) { nmH = m[1]; sub = m[2]; }
    var szs = tr.querySelector('.lk2-szs'); if (szs) szs.remove();
    var acts = [].slice.call(tr.childNodes).filter(function (n) { return n.nodeType === 1; }).map(function (n) { if (n.getAttribute && n.getAttribute('aria-label') === 'Remove') { n.textContent = 'Remove'; n.classList.add('rm'); } return n.outerHTML; });
    t.querySelectorAll('.lk2-sz>div').forEach(function (r) { r.classList.add('lk2-row'); });
    t.querySelectorAll('.lk2-say0').forEach(function (p) { p.className = 'lk2-nt'; p.removeAttribute('style'); });
    var cards = t.querySelector('.lk2-cbk');
    var hd = '<div class="lk2-hd"><div><p class="lk2-ey">' + (k === 'B' ? 'Wall panel' : k === 'U' ? 'Furniture' : k === 'K' ? 'Rack' : k === 'F' ? 'Fitting' : 'On the 2D layout') + ' · picked</p><h3 class="lk2-h">' + nmH + '</h3>' + (sub ? '<p class="lk2-sb">' + (k === 'B' ? 'Now: ' : '') + sub + '</p>' : '') + '</div>' + (ok ? '<button type="button" data-l2="' + ok.getAttribute('data-l2') + '" class="lk2-dn">✓ Done</button>' : '') + '</div>';
    var body = t.innerHTML; if (k === 'B' && cards && !t.querySelector('.lk2-pg')) body = '<p class="lk2-pg">What it is</p>' + body;
    var sz = szs ? '<p class="lk2-pg">Size</p><div class="lk2-chips">' + szs.innerHTML + '</div>' : '';
    var ac = acts.length ? '<p class="lk2-pg">Do</p><div class="lk2-chips lk2-acts">' + acts.join('') + '</div>' : '';
    return hd + sz + body + ac; }
  function lk2PickScroll(el) {   // 398 (owner): a thing picked on the 2D while the panel is scrolled down → bring its options up
    var sc = el.parentElement; while (sc && sc !== document.body) { var cs = getComputedStyle(sc); if (/(auto|scroll)/.test(cs.overflowY) && sc.scrollHeight > sc.clientHeight + 2) break; sc = sc.parentElement; }
    if (!sc || sc === document.body) return; var stk = 0; [].forEach.call(sc.children, function (ch) { if (ch !== el && !ch.contains(el) && getComputedStyle(ch).position === 'sticky') stk = Math.max(stk, ch.offsetHeight); });   /* phones: the sticky 3D / 2D stays in view above it */
    var top = el.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - 12 - stk, vis = el.getBoundingClientRect().top - sc.getBoundingClientRect().top - stk;
    if (vis < 0 || vis > Math.min(160, sc.clientHeight * 0.35)) { try { sc.scrollTo({ top: Math.max(0, top), behavior: 'smooth' }); } catch (e) { sc.scrollTop = Math.max(0, top); } } }
  document.addEventListener('click', function (ev) { var b = ev.target.closest && ev.target.closest('#lk2Pick [data-l2]'); if (!b || b.disabled) return; ev.stopPropagation(); lk2Act(b.getAttribute('data-l2')); }, true);
  function lk2Cabin(ppf) {   // 305: the cabin on the 2D layout — every wall panel tappable (door, window, glass…), rooms / partitions / doors inside draggable
    var c = PRODS[S.id].cz.cabin, lay = S.o.layout, L = num(lay.L), W = num(lay.W), bay = num(c.bay) || 4, WT = cbWT(lay), TI = cbIT(lay), T = Math.max(WT, 3 / ppf), o = '', d0 = LK2.drag;   /* 327: walls drawn at their real 50 / 75 mm, inside the outer line */
    var CTc = cbCut(c, lay);   /* 361: the floor is cut on the slant */
    o += CTc ? '<path d="M' + cbPoly(L, W, CTc).map(function (q) { return q[0] + ' ' + q[1]; }).join('L') + 'Z" fill="#FFFDF9" stroke="#E2D6C4" stroke-width="1" vector-effect="non-scaling-stroke"/>' : '<rect x="0" y="0" width="' + L + '" height="' + W + '" fill="#FFFDF9" stroke="#E2D6C4" stroke-width="1" vector-effect="non-scaling-stroke"/>';
    var XR = cbExt(lay); XR.forEach(function (r) { var pts = [cbExtXY(lay, r.side, r.u0, 0)].concat(r.P.map(function (q) { return cbExtXY(lay, r.side, q[0], q[1]); }), [cbExtXY(lay, r.side, r.u1, 0)]), ds = pts.map(function (q) { return q[0].toFixed(2) + ' ' + q[1].toFixed(2); }).join('L');
      o += '<path d="M' + ds + 'Z" fill="#FFFDF9"/>'; var Lc = num(lay.L) / 2, Wc = num(lay.W) / 2, WT2 = cbWT(lay);   /* 420: its outer wall drawn inside its outer edge, like the 3D */
      for (var k = 0; k + 1 < pts.length; k++) { var p0 = pts[k], p1 = pts[k + 1], dx = p1[0] - p0[0], dz = p1[1] - p0[1], l = Math.hypot(dx, dz); if (l < 0.05) continue; var nx = dz / l, nz = -dx / l, mx = (p0[0] + p1[0]) / 2, mz = (p0[1] + p1[1]) / 2; if (Math.pow(mx + nx - Lc, 2) + Math.pow(mz + nz - Wc, 2) > Math.pow(mx - Lc, 2) + Math.pow(mz - Wc, 2)) { nx = -nx; nz = -nz; }
        o += '<path d="M' + [p0, p1, [p1[0] + nx * WT2, p1[1] + nz * WT2], [p0[0] + nx * WT2, p0[1] + nz * WT2]].map(function (q) { return q[0].toFixed(3) + ' ' + q[1].toFixed(3); }).join('L') + 'Z" fill="#5E574E"/>'; } });   /* 418: the joined gap — floor + its outer wall */
    arr(lay.places).forEach(function (pl, n) { if (lay.use === 'wash' && pl._pod) { var Iw = cbIn(lay); pl = Object.assign({}, pl, { x: Iw.l, y: Iw.b, w: num(lay.L) - Iw.l - Iw.r, d: num(lay.W) - Iw.b - Iw.f }); }   /* 367: a washroom pod = wall to wall */
      var it = cbItem(c, pl.key), d = lay.use === 'wash' && pl._pod ? [pl.w, pl.d] : cbDims(c, pl), id = 'P:' + n, on = S.psel === n, x = pl.x, y = pl.y, lab = CB_SHORT[pl.key] || (CB_FOOT[pl.key] || [0, 0, ''])[2] || (it ? it.name : '');
      if (d0 && d0.id === id) { x = d0.x; y = d0.z; } var w = Math.max(d[0], 0.25), dd = Math.max(d[1], 0.25), st = on ? '#C26445' : '#5E574E', sh;
      if (it && it.unit === 'rft') sh = '<rect x="' + x + '" y="' + y + '" width="' + (pl.rot === 90 ? Math.max(w, 2.5 / ppf) : w) + '" height="' + (pl.rot === 90 ? dd : Math.max(dd, 2.5 / ppf)) + '" fill="' + (pl.key === 'gpart' ? '#8EC3D6' : pl.key === 'fpart' ? '#B9CDD4' : '#B9B2A6') + '" stroke="' + st + '" stroke-width="' + (on ? 2.5 : 1) + '" vector-effect="non-scaling-stroke"/>';
      else if (pl.key === 'toilet' || pl.key === 'wc') { var s4 = cbRoomSides(c, lay, Object.assign({}, pl, { x: x, y: y })), tw = Math.max(TI, 2.5 / ppf), wc = on ? '#C26445' : '#8A8378', dg = Math.min(2.4, w * 0.6);   /* 327: own walls only where it doesn't share the cabin wall / a partition; door gap on the front */
        sh = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + dd + '" fill="#EAF3F6" stroke="' + (on ? '#C26445' : 'none') + '" stroke-width="' + (on ? 2 : 0) + '" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"/>' +
          (s4.b ? '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + tw + '" fill="' + wc + '"/>' : '') + (s4.l ? '<rect x="' + x + '" y="' + y + '" width="' + tw + '" height="' + dd + '" fill="' + wc + '"/>' : '') + (s4.r ? '<rect x="' + (x + w - tw) + '" y="' + y + '" width="' + tw + '" height="' + dd + '" fill="' + wc + '"/>' : '') +
          (s4.f ? '<rect x="' + x + '" y="' + (y + dd - tw) + '" width="' + (w - dg) + '" height="' + tw + '" fill="' + wc + '"/><path d="M' + (x + w - dg) + ' ' + (y + dd) + 'L' + (x + w - dg) + ' ' + (y + dd - dg * 0.9) + 'A' + dg * 0.9 + ' ' + dg * 0.9 + ' 0 0 1 ' + (x + w - dg + dg * 0.9) + ' ' + (y + dd) + '" fill="none" stroke="' + wc + '" stroke-width="1" vector-effect="non-scaling-stroke" stroke-dasharray="3 2"/>' : '') +
          cbFix2(pl, n, x, y, ppf, d0); }
      else if (pl.key === 'pdoor' || pl.key === 'gdoorp') sh = cbDoor2(pl, x, y, w, dd, ppf, st, on);
      else sh = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + dd + '" rx="0.15" fill="' + (pl.key === 'pdoor' || pl.key === 'gdoorp' ? '#fff' : pl.key === 'pantry' ? '#EFE6D6' : '#EAF3F6') + '" stroke="' + st + '" stroke-width="' + (on ? 2.5 : 1.2) + '" vector-effect="non-scaling-stroke"/>' +
        (w * ppf > 40 ? '<text x="' + (x + w / 2) + '" y="' + (y + dd / 2 + 4 / ppf) + '" font-size="' + 10.5 / ppf + '" text-anchor="middle" fill="#2E2E2E" pointer-events="none">' + esc(lab) + '</text>' : '');
      var pad = Math.max(0, 14 / ppf - Math.min(w, dd) / 2);
      o += '<g data-pc="' + id + '" class="lk2-pc"><rect x="' + (x - pad) + '" y="' + (y - pad) + '" width="' + (w + 2 * pad) + '" height="' + (dd + 2 * pad) + '" fill="transparent"/>' + sh + '</g>'; });
    arr(lay.racks).forEach(function (q, n) { var id = 'K:' + n, b = cbRackBox(q), x = q.x, y = q.y, on = LK2.sel === id; if (d0 && d0.id === id) { x = d0.x; y = d0.z; }   /* 368: racks, one by one */
      var hz = q.rot !== 90, sl = ''; for (var u = 1; u < 4; u++) sl += hz ? '<path d="M' + x + ' ' + (y + b.d * u / 4) + 'H' + (x + b.w) + '" stroke="#9AA0A6" stroke-width="1" vector-effect="non-scaling-stroke"/>' : '<path d="M' + (x + b.w * u / 4) + ' ' + y + 'V' + (y + b.d) + '" stroke="#9AA0A6" stroke-width="1" vector-effect="non-scaling-stroke"/>';
      o += '<g data-pc="' + id + '" class="lk2-pc"><rect x="' + (x - 0.2) + '" y="' + (y - 0.2) + '" width="' + (b.w + 0.4) + '" height="' + (b.d + 0.4) + '" fill="transparent"/><rect x="' + x + '" y="' + y + '" width="' + b.w + '" height="' + b.d + '" fill="#E4E7EA" stroke="' + (on ? '#C26445' : '#6E7378') + '" stroke-width="' + (on ? 2.5 : 1.2) + '" vector-effect="non-scaling-stroke"/>' + sl + (Math.max(b.w, b.d) * ppf > 50 ? '<text x="' + (x + b.w / 2) + '" y="' + (y + b.d / 2 + 3.5 / ppf) + '" font-size="' + 9.5 / ppf + '" text-anchor="middle" fill="#2E2E2E" pointer-events="none">Rack</text>' : '') + '</g>'; });
    var FO = (window.Cabin3D && window.Cabin3D.furnOut && lay.inside && (lay.use || (lay.inside.furn && lay.inside.furn.on) || Object.keys(lay.inside.adds || {}).length || arr(lay.inside.proom).length)) ? window.Cabin3D.furnOut().concat(cbParked(lay)) : [];   /* 384: pieces added to the rooms too; 398: + parked outside */
    ((window.Cabin3D && window.Cabin3D.acOut && lay.inside && lay.inside.elec && +lay.inside.elec.ac) ? window.Cabin3D.acOut() : []).forEach(function (a) { o += '<rect x="' + (a.x - a.w / 2) + '" y="' + (a.z - a.d / 2) + '" width="' + a.w + '" height="' + a.d + '" fill="#E8F1F5" stroke="#4E93AD" stroke-width="1" vector-effect="non-scaling-stroke" pointer-events="none"/><text x="' + a.x + '" y="' + (a.z + 0.2) + '" font-size="0.55" text-anchor="middle" fill="#2F6F86" font-family="Inter,sans-serif" pointer-events="none">AC</text>'; });   /* 370 */
    FO.forEach(function (f) { var id = 'U:' + f.key, on = LK2.sel === id, x = f.x - f.w / 2, y = f.z - f.d / 2; if (f.r) { x = f.r[0]; y = f.r[1]; f = Object.assign({}, f, { w: f.r[2] - f.r[0], d: f.r[3] - f.r[1], ox: f.r[0] - (f.x - f.w / 2), oz: f.r[1] - (f.z - f.d / 2) }); } if (d0 && d0.id === id) { x = d0.x - f.w / 2 + (f.ox || 0); y = d0.z - f.d / 2 + (f.oz || 0); }   /* 368: the furniture inside, where it stands (with its walking space) */
      var bq = f.body, bx0 = x, by0 = y, bw9 = f.w, bd9 = f.d; if (bq && bq[2] > bq[0]) { var sx0 = (f.r ? f.r[0] : f.x - f.w / 2), sy0 = (f.r ? f.r[1] : f.z - f.d / 2); bx0 = x + (bq[0] - sx0); by0 = y + (bq[1] - sy0); bw9 = bq[2] - bq[0]; bd9 = bq[3] - bq[1]; }   /* 396: the piece drawn at its real size; its walking space only as a faint outline */
      o += '<g data-pc="' + id + '" class="lk2-pc"><rect x="' + x + '" y="' + y + '" width="' + f.w + '" height="' + f.d + '" rx="0.2" fill="' + (on ? 'rgba(194,100,69,.06)' : 'transparent') + '" stroke="' + (on ? '#C26445' : '#D9CBBE') + '" stroke-width="1" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/>' +
        '<rect x="' + bx0 + '" y="' + by0 + '" width="' + bw9 + '" height="' + bd9 + '" rx="0.12" fill="' + (f.park ? '#FFF1E6' : on ? '#F3DDD3' : '#EFE6DC') + '" stroke="' + (f.park ? '#C2410C' : on ? '#C26445' : '#9C7B63') + '"' + (f.park ? ' stroke-dasharray="5 3"' : '') + ' stroke-width="' + (on ? 2 : 1) + '" vector-effect="non-scaling-stroke"/>' + (bw9 * ppf > 40 ? '<text x="' + (bx0 + bw9 / 2) + '" y="' + (by0 + bd9 / 2 + 3.5 / ppf) + '" font-size="' + 9.5 / ppf + '" text-anchor="middle" fill="#6A4A3A" pointer-events="none">' + esc(cbFN(f.key)) + (f.park ? ' · outside' : '') + '</text>' : '') + '</g>'; });
    (CTc && lay.walls.cut ? SIDES.concat(['cut']) : SIDES).forEach(function (side) { var ks = lay.walls[side] || [], len = cbLen(c, lay, side), i = 0;
      while (i < ks.length) { var k = ks[i], b = cbBay(c, k), sp = cbSpan(c, k), a = i * bay, e = Math.min((i + sp) * bay, len), x1, y1, x2, y2;
        if (k === 'open' || k === 'cutx') { i += sp; continue; }   /* 360 / 361: no wall there */
        var ce = cbCutU(CTc, side, a, e); a = ce[0]; e = ce[1]; if (e - a < 0.05) { i += sp; continue; }   /* 362: a panel the cut runs through */
        { var OPq = arr((lay.open || {})[side]).filter(function (q) { return num(q[0]) < e - 0.2 && num(q[1]) > a + 0.2; })[0]; if (OPq) { var p0 = Math.max(a, num(OPq[0])), p1 = Math.min(e, num(OPq[1])); if (p0 - a >= e - p1) e = p0; else a = p1; if (e - a < 0.15) { i += sp; continue; } } }   /* 418: the wall is open where a gap is joined in */
        if (side === 'cut') { var ux = (CTc.B[0] - CTc.A[0]) / CTc.len, uy = (CTc.B[1] - CTc.A[1]) / CTc.len, nx = (L / 2 - CTc.A[0]) * uy - (W / 2 - CTc.A[1]) * ux > 0 ? uy : -uy, ny = nx === uy ? -ux : ux; x1 = CTc.A[0] + ux * a + nx * T / 2; y1 = CTc.A[1] + uy * a + ny * T / 2; x2 = CTc.A[0] + ux * e + nx * T / 2; y2 = CTc.A[1] + uy * e + ny * T / 2; }
        else if (side === 'front') { x1 = a; x2 = e; y1 = y2 = W - T / 2; } else if (side === 'back') { x1 = a; x2 = e; y1 = y2 = T / 2; } else if (side === 'right') { x1 = x2 = L - T / 2; y1 = W - a; y2 = W - e; } else { x1 = x2 = T / 2; y1 = W - a; y2 = W - e; }
        var on = S.sel3 && S.sel3.side === side && cbHead(ks, S.sel3.i) === i, hp = Math.max(T, 22 / ppf), cl = cbColor(b), gl = 0.18;
        o += '<g data-pc="B:' + side + ':' + i + '" class="lk2-pc"><path d="M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2 + '" stroke="transparent" stroke-width="' + hp + '"/>' +
          (on ? '<path d="M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2 + '" stroke="#C26445" stroke-opacity=".35" stroke-width="' + (T + 10 / ppf) + '"/>' : '') +
          '<path d="M' + (x1 + (x2 - x1) * 0.005) + ' ' + (y1 + (y2 - y1) * 0.005) + 'L' + (x1 + (x2 - x1) * 0.995) + ' ' + (y1 + (y2 - y1) * 0.995) + '" stroke="' + cl + '" stroke-width="' + T + '"/>' +
          (b && (b.key === 'window' || b.key === 'vent') ? '<path d="M' + (x1 + (x2 - x1) * (b.key === 'vent' ? 0.38 : 0.2)) + ' ' + (y1 + (y2 - y1) * (b.key === 'vent' ? 0.38 : 0.2)) + 'L' + (x1 + (x2 - x1) * (b.key === 'vent' ? 0.62 : 0.8)) + ' ' + (y1 + (y2 - y1) * (b.key === 'vent' ? 0.62 : 0.8)) + '" stroke="#8EC3D6" stroke-width="' + T * 0.5 + '"/>' : '') +
          (b && b.door && side === 'cut' ? (function () { var dx = x2 - x1, dy = y2 - y1, L0 = Math.hypot(dx, dy) || 1, ux = dx / L0, uy = dy / L0, cx = (L / 2 - x1), cy = (W / 2 - y1), nx = -uy, ny = ux; if (nx * cx + ny * cy < 0) { nx = -nx; ny = -ny; }   /* 362: the door on the slanted wall — swing into the cabin */
            if (/^(fold|slide)/.test(k)) { var fo = /^fold/.test(k), nl = fo ? Math.max(3, +((lay.leaves || {}).cut) || 3) : Math.max(2, parseInt(lay.tracks || '2', 10) || 2), d9 = ''; for (var j9 = 0; j9 <= nl; j9++) { var t9 = L0 * j9 / nl, v9 = fo ? (j9 % 2 ? 0.7 : 0.15) : (j9 % 2 ? 0.35 : 0.15); d9 += (j9 ? 'L' : 'M') + (x1 + ux * t9 + nx * v9) + ' ' + (y1 + uy * t9 + ny * v9); } return '<path d="' + d9 + '" fill="none" stroke="' + cl + '" stroke-width="1.4" vector-effect="non-scaling-stroke"/>'; }
            var sw = Math.min(L0, 3) * 0.9, hx = x1 + ux * 0.1, hy = y1 + uy * 0.1, sf = nx * uy - ny * ux > 0 ? 1 : 0;
            return '<path d="M' + hx + ' ' + hy + 'L' + (hx + nx * sw) + ' ' + (hy + ny * sw) + 'A' + sw + ' ' + sw + ' 0 0 ' + sf + ' ' + (hx + ux * sw) + ' ' + (hy + uy * sw) + '" fill="none" stroke="' + cl + '" stroke-width="1" vector-effect="non-scaling-stroke" stroke-dasharray="3 2"/>'; })() : '') +
          (b && b.door && side !== 'cut' ? (function () { var hz = y1 === y2, sw = Math.min(Math.abs(hz ? x2 - x1 : y2 - y1), 3) * 0.9, inw = side === 'front' ? -1 : side === 'back' ? 1 : side === 'right' ? -1 : 1, px = Math.min(x1, x2) + (hz ? 0.1 : 0), py = Math.min(y1, y2) + (hz ? 0 : 0.1);
            if (/^(fold|slide)/.test(k)) { var fo = /^fold/.test(k), nl = fo ? Math.max(3, +((lay.leaves || {})[side]) || 3) : Math.max(2, parseInt(lay.tracks || '2', 10) || 2), L0 = Math.abs(hz ? x2 - x1 : y2 - y1), d9 = '', a0 = hz ? Math.min(x1, x2) : Math.min(y1, y2);   /* 359: tilt & fold = zig-zag of its panels, sliding = offset panels */
              for (var j9 = 0; j9 <= nl; j9++) { var u9 = a0 + L0 * j9 / nl, v9 = (fo ? (j9 % 2 ? 0.7 : 0.15) : (j9 % 2 ? 0.35 : 0.15)) * inw; d9 += (j9 ? 'L' : 'M') + (hz ? u9 + ' ' + (y1 + v9) : (x1 + v9) + ' ' + u9); }
              return '<path d="' + d9 + '" fill="none" stroke="' + cl + '" stroke-width="1.4" vector-effect="non-scaling-stroke"/>'; }
            return hz ? '<path d="M' + px + ' ' + y1 + 'L' + px + ' ' + (y1 + inw * sw) + 'A' + sw + ' ' + sw + ' 0 0 ' + (inw > 0 ? 0 : 1) + ' ' + (px + sw) + ' ' + y1 + '" fill="none" stroke="' + cl + '" stroke-width="1" vector-effect="non-scaling-stroke" stroke-dasharray="3 2"/>'
              : '<path d="M' + x1 + ' ' + py + 'L' + (x1 + inw * sw) + ' ' + py + 'A' + sw + ' ' + sw + ' 0 0 ' + (inw > 0 ? 1 : 0) + ' ' + x1 + ' ' + (py + sw) + '" fill="none" stroke="' + cl + '" stroke-width="1" vector-effect="non-scaling-stroke" stroke-dasharray="3 2"/>'; })() : '') + '</g>';
        i += sp; } });
    var WGc = cbWing(c, lay); if (WGc && lay.wing.walls) {   /* 360: the wing on the 2D — its floor and its walls (edit them in Walls & entrances) */
      var gx = WGc.x, gy = WGc.y, gL = WGc.L, gW = WGc.W;
      o = '<rect x="' + gx + '" y="' + gy + '" width="' + gL + '" height="' + gW + '" fill="#FFFDF9" stroke="#E2D6C4" stroke-width="1" vector-effect="non-scaling-stroke"/>' + o;
      SIDES.forEach(function (side) { var ks = lay.wing.walls[side] || [], len = cbLen(c, lay.wing, side), i = 0;
        while (i < ks.length) { var k = ks[i], b = cbBay(c, k), sp = cbSpan(c, k), a = i * bay, e = Math.min((i + sp) * bay, len), x1, y1, x2, y2;
          if (k !== 'open') { if (side === 'front') { x1 = gx + a; x2 = gx + e; y1 = y2 = gy + gW - T / 2; } else if (side === 'back') { x1 = gx + a; x2 = gx + e; y1 = y2 = gy + T / 2; } else if (side === 'right') { x1 = x2 = gx + gL - T / 2; y1 = gy + gW - a; y2 = gy + gW - e; } else { x1 = x2 = gx + T / 2; y1 = gy + gW - a; y2 = gy + gW - e; }
            o += '<path d="M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2 + '" stroke="' + cbColor(b) + '" stroke-width="' + T + '"/>' + (b && b.door ? '<path d="M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2 + '" stroke="#F0997B" stroke-width="' + T * 0.6 + '"/>' : ''); }
          i += sp; } });
      if (gW * ppf > 40) o += '<text x="' + (gx + gL / 2) + '" y="' + (gy + gW / 2 + 4 / ppf) + '" font-size="' + 10 / ppf + '" text-anchor="middle" fill="#8A8378" pointer-events="none">Wing · ' + gL + ' × ' + gW + ' ft</text>';
    }
    o += cbMeas2(c, lay, ppf);
    if (W * ppf > 60) o += '<text x="' + L / 2 + '" y="' + (W + T + 16 / ppf) + '" font-size="' + 9.5 / ppf + '" text-anchor="middle" fill="#6A6258" letter-spacing="' + 1.5 / ppf + '" pointer-events="none">FRONT</text>';
    return o;
  }
  function cbDoor2(pl, x, y, w, dd, ppf, st, on) {   /* 358: a partition door on the plan = the opening (frame 50 mm each side) + the leaf and its swing */
    var v = pl.rot === 90, len = v ? dd : w, sw = +pl.sw || 0, hg = sw & 1, out = sw & 2 ? -1 : 1, fr = 0.164, lf = len - 2 * fr, cl = on ? '#C26445' : '#3E6E80';
    var P = function (a, b) { return v ? (x + 0.3 + b) + ' ' + (y + a) : (x + a) + ' ' + (y + 0.3 + b); }, h0 = hg ? len - fr : fr, h1 = hg ? fr : len - fr;
    var dt = cbDoorT(pl), jamb = (v ? '<rect x="' + (x + 0.22) + '" y="' + y + '" width="0.16" height="' + fr + '" fill="#8C9399"/><rect x="' + (x + 0.22) + '" y="' + (y + len - fr) + '" width="0.16" height="' + fr + '" fill="#8C9399"/>' : '<rect x="' + x + '" y="' + (y + 0.22) + '" width="' + fr + '" height="0.16" fill="#8C9399"/><rect x="' + (x + len - fr) + '" y="' + (y + 0.22) + '" width="' + fr + '" height="0.16" fill="#8C9399"/>'), selR = on ? '<rect x="' + (x - 0.1) + '" y="' + (y - 0.1) + '" width="' + (w + 0.2) + '" height="' + (dd + 0.2) + '" fill="none" stroke="' + st + '" stroke-width="2" vector-effect="non-scaling-stroke"/>' : '', L2 = function (a, b, c2, d2, wd, da) { return '<path d="M' + P(a, b) + 'L' + P(c2, d2) + '" stroke="' + cl + '" stroke-width="' + (wd || 2) + '"' + (da ? ' stroke-dasharray="' + da + '"' : '') + ' vector-effect="non-scaling-stroke"/>'; };
    if (/slide/.test(dt)) { var hf = len / 2 + 0.1, sd2 = hg ? -1 : 1;   /* 380: sliding — two panels, one slides past the other */
      return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + dd + '" fill="#FFFDF9"/>' + jamb + L2(fr, -0.06, fr + hf, -0.06) + L2(len - fr - hf, 0.06, len - fr, 0.06) + L2(len / 2 - sd2 * 0.6, 0.22, len / 2 + sd2 * 0.6, 0.22, 1, '2 2') + selR; }
    if (dt === 'barn') { var ofs = out * 0.28, sh2 = hg ? -len * 0.45 : len * 0.45;   /* barn slider — the panel on the face of the wall, its rail longer than the opening */
      return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + dd + '" fill="#FFFDF9"/>' + L2(-len * 0.5, ofs + out * 0.06, len * 1.5, ofs + out * 0.06, 1, '4 2') + L2(-0.15 + sh2, ofs, len + 0.15 + sh2, ofs, 3) + selR; }
    if (dt === 'double') { var hl = (len - 2 * fr) / 2;   /* two leaves from the middle */
      return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + dd + '" fill="#FFFDF9"/>' + jamb + L2(fr, 0, fr, out * hl) + L2(len - fr, 0, len - fr, out * hl) +
        '<path d="M' + P(fr, out * hl) + 'A' + hl + ' ' + hl + ' 0 0 ' + ((v ? 1 : 0) ^ (out < 0 ? 1 : 0)) + ' ' + P(fr + hl, 0) + '" fill="none" stroke="' + cl + '" stroke-width="1" stroke-dasharray="3 2" vector-effect="non-scaling-stroke"/>' +
        '<path d="M' + P(len - fr, out * hl) + 'A' + hl + ' ' + hl + ' 0 0 ' + ((v ? 0 : 1) ^ (out < 0 ? 1 : 0)) + ' ' + P(len - fr - hl, 0) + '" fill="none" stroke="' + cl + '" stroke-width="1" stroke-dasharray="3 2" vector-effect="non-scaling-stroke"/>' + selR; }
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + dd + '" fill="#FFFDF9"/>' +
      (v ? '<rect x="' + (x + 0.22) + '" y="' + y + '" width="0.16" height="' + fr + '" fill="#8C9399"/><rect x="' + (x + 0.22) + '" y="' + (y + len - fr) + '" width="0.16" height="' + fr + '" fill="#8C9399"/>' : '<rect x="' + x + '" y="' + (y + 0.22) + '" width="' + fr + '" height="0.16" fill="#8C9399"/><rect x="' + (x + len - fr) + '" y="' + (y + 0.22) + '" width="' + fr + '" height="0.16" fill="#8C9399"/>') +
      '<path d="M' + P(h0, 0) + 'L' + P(h0, out * lf) + '" stroke="' + cl + '" stroke-width="2" vector-effect="non-scaling-stroke"/>' +
      '<path d="M' + P(h0, out * lf) + 'A' + lf + ' ' + lf + ' 0 0 ' + ((v ? 1 : 0) ^ (hg ? 1 : 0) ^ (out < 0 ? 1 : 0)) + ' ' + P(h1, 0) + '" fill="none" stroke="' + cl + '" stroke-width="1" stroke-dasharray="3 2" vector-effect="non-scaling-stroke"/>' +
      (on ? '<rect x="' + (x - 0.1) + '" y="' + (y - 0.1) + '" width="' + (w + 0.2) + '" height="' + (dd + 0.2) + '" fill="none" stroke="' + st + '" stroke-width="2" vector-effect="non-scaling-stroke"/>' : '');
  }
  function cbFix2(pl, n, x, y, ppf, d0) {   /* 358: WC + basin inside a toilet / WC room, each draggable (F:<room>:<wc|sink>) */
    var R = cbFixes(Object.assign({}, pl, { x: x, y: y }), S.o.layout), o = '';
    R.list.forEach(function (q) { var id = 'F:' + n + ':' + q.k, cx = x + q.x, cy = y + q.y;
      if (d0 && d0.id === id) { var q2 = cbFixAt(q.k, d0.x - x, d0.z - y, R.w, R.d, cbIT(S.o.layout)); q = q2; cx = x + q2.x; cy = y + q2.y; }
      var x0 = cx - q.fw / 2, y0 = cy - q.fd / 2, on = LK2.sel === id, st = on ? '#C26445' : '#6A7C86', bk = q.f, sh = '';
      var hz = bk === 'b' || bk === 'f', bd = bk === 'b' || bk === 'l' ? 1 : -1;   // the back (cistern / vanity) is on wall bk
      if (q.k === 'wc') { var cd = 0.55; sh = hz ? '<rect x="' + x0 + '" y="' + (bd > 0 ? y0 : y0 + q.fd - cd) + '" width="' + q.fw + '" height="' + cd + '" rx="0.08" fill="#fff" stroke="' + st + '" stroke-width="1" vector-effect="non-scaling-stroke"/><ellipse cx="' + cx + '" cy="' + (bd > 0 ? y0 + cd + (q.fd - cd) / 2 : y0 + (q.fd - cd) / 2) + '" rx="' + q.fw * 0.4 + '" ry="' + (q.fd - cd) * 0.48 + '" fill="#fff" stroke="' + st + '" stroke-width="1" vector-effect="non-scaling-stroke"/>'
          : '<rect x="' + (bd > 0 ? x0 : x0 + q.fw - cd) + '" y="' + y0 + '" width="' + cd + '" height="' + q.fd + '" rx="0.08" fill="#fff" stroke="' + st + '" stroke-width="1" vector-effect="non-scaling-stroke"/><ellipse cx="' + (bd > 0 ? x0 + cd + (q.fw - cd) / 2 : x0 + (q.fw - cd) / 2) + '" cy="' + cy + '" rx="' + (q.fw - cd) * 0.48 + '" ry="' + q.fd * 0.4 + '" fill="#fff" stroke="' + st + '" stroke-width="1" vector-effect="non-scaling-stroke"/>'; }
      else sh = '<rect x="' + x0 + '" y="' + y0 + '" width="' + q.fw + '" height="' + q.fd + '" rx="0.1" fill="#fff" stroke="' + st + '" stroke-width="1" vector-effect="non-scaling-stroke"/><ellipse cx="' + cx + '" cy="' + cy + '" rx="' + (hz ? q.fw * 0.32 : q.fw * 0.28) + '" ry="' + (hz ? q.fd * 0.28 : q.fd * 0.32) + '" fill="#EAF3F6" stroke="' + st + '" stroke-width="1" vector-effect="non-scaling-stroke"/>';
      o += '<g data-pc="' + id + '" class="lk2-pc"><rect x="' + (x0 - 0.15) + '" y="' + (y0 - 0.15) + '" width="' + (q.fw + 0.3) + '" height="' + (q.fd + 0.3) + '" fill="transparent"/>' + sh + (on ? '<rect x="' + (x0 - 0.08) + '" y="' + (y0 - 0.08) + '" width="' + (q.fw + 0.16) + '" height="' + (q.fd + 0.16) + '" fill="none" stroke="#C26445" stroke-width="2" vector-effect="non-scaling-stroke"/>' : '') + '</g>'; });
    return o;
  }
  function cbMeas2(c, lay, ppf) {   /* 327 (owner): "Sizes" in the cabin = clear sizes inside — wall to wall, between partitions, every room; a picked room / partition always shows its size and gaps */
    var L = num(lay.L), W = num(lay.W), I = cbIn(lay), o = '', col = '#2F6F8F', ps = arr(lay.places), off = 10 / ppf, D = function (x1, z1, x2, z2, cl) { return Math.abs(x2 - x1) + Math.abs(z2 - z1) < 0.3 ? '' : lk2Dim(x1, z1, x2, z2, 0, fiS(Math.abs(x2 - x1) + Math.abs(z2 - z1)), ppf, cl || col); };
    var box = function (p) { var d = cbDims(c, p, lay); return { x0: p.x, y0: p.y, x1: p.x + d[0], y1: p.y + d[1], p: p }; }, B = ps.filter(function (p) { return p.key in CB_FOOT || /part$/.test(p.key); }).map(box);
    var plen = function (r, cl) { return r.p.rot === 90 ? lk2Dim(r.x1, r.y0, r.x1, r.y1, off, fiS(r.y1 - r.y0), ppf, cl) : lk2Dim(r.x0, r.y1, r.x1, r.y1, off, fiS(r.x1 - r.x0), ppf, cl); };
    var gaps = function (r, cl) {   // from each side of r to the next wall / partition / room on that side
      var cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2, l = I.l, rr = L - I.r, b = I.b, f = W - I.f, h = '';
      B.forEach(function (q) { if (q.p === r.p) return; if (q.y0 < r.y1 - 0.05 && q.y1 > r.y0 + 0.05) { if (q.x1 <= r.x0 + 0.01) l = Math.max(l, q.x1); if (q.x0 >= r.x1 - 0.01) rr = Math.min(rr, q.x0); }
        if (q.x0 < r.x1 - 0.05 && q.x1 > r.x0 + 0.05) { if (q.y1 <= r.y0 + 0.01) b = Math.max(b, q.y1); if (q.y0 >= r.y1 - 0.01) f = Math.min(f, q.y0); } });
      return D(l, cy, r.x0, cy, cl) + D(r.x1, cy, rr, cy, cl) + D(cx, b, cx, r.y0, cl) + D(cx, r.y1, cx, f, cl); };
    if (LK2.meas) {
      o += lk2Dim(I.l, I.b, L - I.r, I.b, off * 1.6, fiS(L - I.l - I.r) + ' inside', ppf, col) + lk2Dim(I.l, I.b, I.l, W - I.f, off * 1.6, fiS(W - I.b - I.f) + ' inside', ppf, col);
      cbExt(lay).forEach(function (r) { var WT = cbWT(lay), P = r.P, seg = [];   /* 420 (owner): the joined gap's sizes too — how deep at each step, how long each step runs */
        for (var k = 0; k + 1 < P.length; k++) { if (Math.abs(P[k][1] - P[k + 1][1]) < 0.05 && P[k + 1][0] - P[k][0] > 0.6) seg.push([P[k][0], P[k + 1][0], P[k][1]]); }
        seg.forEach(function (q) { var dd = q[2] - WT, um = (q[0] + q[1]) / 2, a0 = cbExtXY(lay, r.side, um, 0), a1 = cbExtXY(lay, r.side, um, dd), b0 = cbExtXY(lay, r.side, q[0], dd), b1 = cbExtXY(lay, r.side, q[1], dd);
          if (dd > 0.3) o += lk2Dim(a0[0], a0[1], a1[0], a1[1], 0, fiS(dd), ppf, col); o += lk2Dim(b0[0], b0[1], b1[0], b1[1], (r.side === 'back' || r.side === 'left' ? 1 : -1) * off * 0.8, fiS(q[1] - q[0]), ppf, col); }); });
      B.forEach(function (r) { var p = r.p; if (/part$/.test(p.key)) { o += plen(r, '#5E574E') + gaps(r); return; }
        o += lk2Dim(r.x0, r.y0, r.x1, r.y0, off, fiS(r.x1 - r.x0), ppf, '#5E574E') + lk2Dim(r.x1, r.y0, r.x1, r.y1, -off, fiS(r.y1 - r.y0), ppf, '#5E574E'); });
    }
    var sp = S.psel != null && ps[S.psel]; if (sp && (sp.key in CB_FOOT || /part$/.test(sp.key))) { var r = box(sp); if (!/part$/.test(sp.key)) o += lk2Dim(r.x0, r.y0, r.x1, r.y0, off, fiS(r.x1 - r.x0), ppf, '#C26445') + lk2Dim(r.x1, r.y0, r.x1, r.y1, -off, fiS(r.y1 - r.y0), ppf, '#C26445'); else o += plen(r, '#C26445'); o += gaps(r, '#C26445'); }
    return o;
  }
  var CB_FURN_N = { bed: 'Bed', ward: 'Wardrobe', tv: 'TV unit', study: 'Study table', tread: 'Treadmill', cycle: 'Exercise cycle', weights: 'Weights + bench', mat: 'Yoga mat', bar: 'Bar counter', brack: 'Bottle rack', food: 'Food counter' };
  function mvBtn() { return '<button type="button" data-l2="mvc" class="' + (LK2.mvOn ? 'on' : '') + '">✥ ' + (LK2.mvOn ? 'Drag it now' : 'Move') + '</button>'; }   /* 388 */
  function cbDimRows(k) { var f = (window.Cabin3D.furnOut() || []).filter(function (q) { return q.key === k; })[0]; if (!f || !f.bw) return ''; var A = (cbIns(S.o.layout).adim || {})[k], row = function (lb, ax, v) { return '<div><span>' + lb + '</span>' + szcHtml('data-l2', 'cbf:' + ax, v, { min: 0.5, lbl: lb }) + '</div>'; };   /* 412 */   /* 388 (owner): any size, both ways */
    return '<div class="lk2-sz">' + row('Width', 'dw', f.bw) + row('Length', 'dd', f.bd) + (A ? '<div><button type="button" data-l2="cbf:d0">Standard size</button></div>' : '') + '</div>'; }
  function lk2KUBar() {   /* 368: a rack → length / depth / turn / remove; furniture → turn / back to its own spot */
    var c = c0(), lay = S.o.layout, s9 = LK2.sel || '';
    if (/^K:/.test(s9)) { var q = arr(lay.racks)[+s9.slice(2)]; if (!q) return ''; var R = cbRackReg(c, lay, q.r) || { w: 99, d: 99 }, mx = q.rot === 90 ? R.d : R.w;
      return '<div class="lk2-tr"><b class="lk2-nm">Rack <small>· ' + fiS(q.l) + ' × ' + fiS(q.d) + '</small></b>' + mvBtn() + '<button type="button" data-l2="cbr:rot">↻ Turn</button><button type="button" data-l2="cbr:del" aria-label="Remove">🗑</button><button type="button" data-l2="cbx" class="lk2-ok">✓ Done</button></div>' +
        '<div class="lk2-sz"><div><span>Length</span>' + szcHtml('data-l2', 'cbr:l', q.l, { min: 1, max: mx, lbl: 'Length' }) + '</div>' +
        '<div><span>Depth</span>' + [1, 1.5, 2].map(function (v) { return '<button type="button" data-l2="cbr:d:' + v + '" class="' + (Math.abs(q.d - v) < 0.01 ? 'on' : '') + '">' + fiS(v) + '</button>'; }).join('') + '</div></div>' + IN_NOTE_R; }
    if (/^U:/.test(s9) && ((cbIns(lay).fpos || {})[s9.slice(2)] || {}).park) { var kp = s9.slice(2);   /* 398: parked outside */
      return '<div class="lk2-tr"><b class="lk2-nm">' + esc(cbFN(kp)) + ' <small>· outside the cabin</small></b>' + mvBtn() + (/^A_/.test(kp) ? '<button type="button" data-l2="cbf:del" aria-label="Remove">🗑</button>' : '') + '<button type="button" data-l2="cbf:auto">Put it back inside</button><button type="button" data-l2="cbx" class="lk2-ok">✓ Done</button></div><p class="lk2-say0">Parked outside while you rearrange. Drag it back into the cabin (or Put it back inside) — it won\'t show in 3D and you can\'t go on while it is outside.</p>'; }
    var k = s9.slice(2), lyz = S.o.layout, iz = cbIns(lyz), SZ = { ward: [[3, "3′"], [4, "4′"], [6, "6′"]], bar: [[4.5, "4′ 6″"], [6, "6′"], [8, "8′"]], food: [[4, "4′"], [6, "6′"], [8, "8′"]], brack: [[3, "3′"], [4, "4′"], [6, "6′"]] }, DF = { ward: 4, bar: 6, food: 6, brack: 4 }, szh = '';   /* 370: size right on the 2D */
    if (k === 'bed' && !lyz.use) szh = [['single', 'Single'], ['double', 'Double'], ['queen', 'Queen'], ['king', 'King']].map(function (b) { var on = iz.furn.bed === b[0]; return '<button type="button" data-l2="cbf:sz:' + b[0] + '"' + (on ? ' class="on" aria-pressed="true"' : '') + '>' + b[1] + '</button>'; }).join('');
    else if (k === 'bed' && lyz.use === 'staff') szh = [['single', 'Single'], ['bunk', 'Bunk']].map(function (b) { var on = (iz.sbed || 'single') === b[0]; return '<button type="button" data-l2="cbf:sz:' + b[0] + '"' + (on ? ' class="on" aria-pressed="true"' : '') + '>' + b[1] + '</button>'; }).join('');
    else if (/^A_/.test(k)) { var am = /^A_([a-zA-Z0-9_]+)-\d+$/.exec(k), al = am && window.Cabin3D && window.Cabin3D.addSizes ? window.Cabin3D.addSizes(am[1]) : null, av = cbAsz(k);   /* 385: every catalogue piece resizes here */
      if (al) szh = al.map(function (b) { var on = Math.abs(av - b[0]) < 1e-6; return '<button type="button" data-l2="cbf:sz:' + b[0] + '"' + (on ? ' class="on" aria-pressed="true"' : '') + '>' + b[1] + '</button>'; }).join(''); }
    else if (SZ[k]) { var cz = +((iz.fsz || {})[k]) || DF[k]; szh = SZ[k].map(function (b) { var on = cz === b[0]; return '<button type="button" data-l2="cbf:sz:' + b[0] + '"' + (on ? ' class="on" aria-pressed="true"' : '') + '>' + b[1] + '</button>'; }).join(''); }
    return '<div class="lk2-tr"><b class="lk2-nm">' + esc(cbFN(k)) + '</b>' + mvBtn() + (szh ? '<span class="lk2-szs" style="display:inline-flex;gap:4px;flex-wrap:wrap">' + szh + '</span>' : '') + '<button type="button" data-l2="cbf:rot">↻ Turn</button><button type="button" data-l2="cbf:auto">Auto spot</button>' + (/^A_/.test(k) || (lyz.use && k === 'ward') ? '<button type="button" data-l2="cbf:del" aria-label="Remove">🗑</button>' : '') + '<button type="button" data-l2="cbx" class="lk2-ok">✓ Done</button></div><p class="lk2-say0" style="margin:4px 0 0;font-size:12px;color:#6A6258">The dashed box includes its walking space. Change the pieces in Rooms inside → Furniture.</p>' + (/^A_/.test(k) ? cbDimRows(k) : '');
  }
  function lk2CabBar() {   // the cabin's toolbar: a wall panel → what it can be; a room / partition → turn, size, remove
    var c = PRODS[S.id].cz.cabin, lay = S.o.layout, sh = function (n) { return String(n || '').replace(/ — .*$/, '').replace(/ \(.*\)$/, ''); };
    if (S.sel3 && lay.walls[S.sel3.side]) { var ks = lay.walls[S.sel3.side], hi = cbHead(ks, Math.min(S.sel3.i, ks.length - 1)), cur = ks[hi], bcur = cbBay(c, cur);
      var PG = [['Wall', /^(puf|window|vent)$/], ['Glass', /^(glass|frost)$/], ['Door', /./]], used = {};   /* 397 (owner's mockup): what the panel can be, in groups, as cards */
      return PG.map(function (g) { var xs = WZ_PIECES.filter(function (x) { if (used[x[0]] || !cbBay(c, x[0]) || !g[1].test(x[0])) return false; used[x[0]] = 1; return true; }); if (!xs.length) return '';
        return '<p class="lk2-pg">' + g[0] + '</p><div class="lk2-sz lk2-cbk">' + xs.map(function (x) { var b = cbBay(c, x[0]), ok = cbSet(c, cbClone(lay), S.sel3.side, hi, x[0]);
        return '<button type="button" data-l2="cbk:' + esc(x[0]) + '" class="' + (x[0] === cur ? 'on' : '') + '"' + (ok ? '' : ' disabled') + '>' + esc(x[1]) + (num(b.price) ? ' <small>' + rs(num(b.price)) + '</small>' : '') + '</button>'; }).join('') + '</div>'; }).join('') +
        '<div class="lk2-tr"><b class="lk2-nm">' + esc(S.sel3.side.charAt(0).toUpperCase() + S.sel3.side.slice(1)) + ' wall · panel ' + (hi + 1) + (bcur ? ' <small>· ' + esc(sh(bcur.name)) + '</small>' : '') + '</b><button type="button" data-l2="cbx" class="lk2-ok">✓ Done</button></div>'; }
    var pl = arr(lay.places)[S.psel]; if (!pl) return '';
    var it = cbItem(c, pl.key) || {}, rft = it.unit === 'rft', rm = c.rooms && c.rooms[pl.key], dd = cbDims(c, Object.assign({}, pl, { rot: 0 }));
    if (rft) { var PK = [['ppart', 'Aerocon'], ['gpart', 'Glass'], ['fpart', 'Frosted']].filter(function (q) { return cbItem(c, q[0]); });   /* 380 (owner): a partition wall — length in ft + in, kind, turn, a door in it */
      return '<div class="lk2-sz"><div><span>Length</span>' + szcHtml('data-l2', 'cbp:li', num(pl.len) || 1, { min: 1, lbl: 'Length' }) + '</div></div>' +
        (PK.length > 1 ? '<div class="lk2-sz lk2-cbk">' + PK.map(function (q) { return '<button type="button" data-l2="cbp:pk:' + q[0] + '" class="' + (pl.key === q[0] ? 'on' : '') + '">' + q[1] + '</button>'; }).join('') + '</div>' : '') +
        '<div class="lk2-tr"><b class="lk2-nm">Partition wall <small>· ' + fiS(pl.len) + '</small></b>' + mvBtn() + ((cbItem(c, 'pdoor') || cbItem(c, 'gdoorp')) ? '<button type="button" data-l2="cbp:door">+ Door</button>' : '') + '<button type="button" data-l2="cbp:rot">↻ Turn</button><button type="button" data-l2="cbp:del" aria-label="Remove">🗑</button><button type="button" data-l2="cbx" class="lk2-ok">✓ Done</button></div>'; }
    if (cbIsPD(pl)) { var dt = cbDoorT(pl), swg = /swing|flush|double/.test(dt), gl = !/flush|barn/.test(dt);   /* 380: every kind of door; drag it along its wall */
      return '<div class="lk2-sz lk2-cbk">' + DOOR_T.filter(function (q) { return !/^g/.test(q[0]) || cbItem(c, 'gdoorp') || cbItem(c, 'pdoor'); }).map(function (q) { return '<button type="button" data-l2="cbp:dt:' + q[0] + '" class="' + (dt === q[0] ? 'on' : '') + '">' + esc(q[1]) + ' <small>' + fiS(DOOR_W[q[0]]) + '</small></button>'; }).join('') + '</div>' +
        '<div class="lk2-tr"><b class="lk2-nm">' + esc((DOOR_T.filter(function (q) { return q[0] === dt; })[0] || [0, 'Door'])[1]) + ' <small>· ' + fiS(pl.w || DOOR_W[dt]) + '</small></b>' + mvBtn() + (function () { var v9 = pl.rot === 90, sw9 = +pl.sw || 0, A = v9 ? ['Back', 'Front'] : ['Left', 'Right'], B = v9 ? ['Right', 'Left'] : ['Front', 'Back'], grp = function (lb, key, ls, cur) { return '<span class="lk2-szs" style="display:inline-flex;gap:4px;align-items:center"><small style="color:#6A6258">' + lb + '</small>' + ls.map(function (t, i) { return '<button type="button" data-l2="cbp:' + key + ':' + i + '"' + (cur === i ? ' class="on" aria-pressed="true"' : '') + '>' + t + '</button>'; }).join('') + '</span>'; };   /* 387 */
          return (swg ? grp('Hinge', 'hg', A, sw9 & 1) : /slide/.test(dt) || dt === 'barn' ? grp('Slides to', 'hg', dt === 'barn' ? [A[1], A[0]] : A, sw9 & 1) : '') + (swg && dt !== 'double' || dt === 'barn' ? grp(dt === 'barn' ? 'On the' : 'Opens to', 'op', B, sw9 & 2 ? 1 : 0) : dt === 'double' ? grp('Opens to', 'op', B, sw9 & 2 ? 1 : 0) : ''); })() + (gl ? '<button type="button" data-l2="cbp:frost" class="' + (cbFrost(pl) ? 'on' : '') + '">Frosted ' + (cbFrost(pl) ? 'on' : 'off') + '</button>' : '') + '<button type="button" data-l2="cbp:del" aria-label="Remove">🗑</button><button type="button" data-l2="cbx" class="lk2-ok">✓ Done</button></div>'; }
    return (rft || rm ? '<div class="lk2-sz">' + (rft ? '<div><span>Length</span>' + szcHtml('data-l2', 'cbp:li', num(pl.len) || 1, { min: 1, lbl: 'Length' }) + '</div>' : '<div><span>Width</span>' + szcHtml('data-l2', 'cbp:w', dd[0], { min: num(rm.w), lbl: 'Width' }) + '</div>' + (num(rm.rate_rft) ? '' : '<div><span>Depth</span>' + szcHtml('data-l2', 'cbp:d', dd[1], { min: num(rm.d), lbl: 'Depth' }) + '</div>')) + '</div>' : '') + '<div class="lk2-tr"><b class="lk2-nm">' + esc(CB_SHORT[pl.key] || sh(it.name || (CB_FOOT[pl.key] || [])[2])) + (rft ? ' <small>· ' + fiS(pl.len) + '</small>' : rm ? ' <small>· ' + fiS(dd[0]) + ' × ' + fiS(dd[1]) + '</small>' : '') + '</b>' + mvBtn() +
      (pl.key === 'pdoor' || pl.key === 'gdoorp' ? '<button type="button" data-l2="cbp:rot">⇄ Swing</button><button type="button" data-l2="cbp:frost" class="' + (cbFrost(pl) ? 'on' : '') + '">Frosted glass ' + (cbFrost(pl) ? 'on' : 'off') + '</button>' : '<button type="button" data-l2="cbp:rot">↻ Turn</button>') + '<button type="button" data-l2="cbp:del" aria-label="Remove">🗑</button><button type="button" data-l2="cbx" class="lk2-ok">✓ Done</button></div>';
  }
  function lk2Cab(a) {
    var c = PRODS[S.id].cz.cabin, lay = S.o.layout;
    if (a === 'cbadd') { LK2.cbAdd = !LK2.cbAdd; S.sel3 = null; S.psel = null; LK2.sel = null; return lk2Paint(); }
    if (a === 'cbx') { S.sel3 = null; S.psel = null; LK2.sel = null; LK2.mvOn = false; return lk2Paint(); }
    if (/^cbu:/.test(a)) { cbUndo(+a.slice(4)); LK2.sel = null; return draw(); }
    if (/^cba:/.test(a)) { var n = cbAdd(c, lay, a.slice(4)); LK2.cbAdd = false; if (n >= 0) { S.psel = n; S.sel3 = null; LK2.sel = 'P:' + n; wzSyncRooms(c, lay); } return draw(); }
    if (/^cbk:/.test(a)) { if (!cbKAct(a.slice(4))) lk2Say('That doesn\'t fit on this wall'); else LK2.sel = 'B:' + S.sel3.side + ':' + S.sel3.i; return draw(); }
    if (/^cbp:/.test(a)) { cbPAct(a.slice(4)); if (S.psel == null) LK2.sel = null; return draw(); }
    if (/^cbr:/.test(a)) { var q9 = a.split(':'), K9 = lay.racks = arr(lay.racks), on9 = cbRackOn(lay);   /* 368: racks */
      if (q9[1] === 'add') { var r9 = on9[0], R9 = r9 && cbRackReg(c, lay, r9); if (!R9) return; var nr = { r: r9, x: R9.x + R9.w / 2 - 2, y: R9.y + R9.d / 2 - 0.75, l: Math.min(4, R9.w), d: 1.5, rot: 0 }; cbRackClamp(c, lay, nr); K9.push(nr); for (var t8 = 0; t8 < 60 && cbRackHit(lay, nr); t8++) { nr.y += 0.5; if (nr.y + 1.5 > R9.y + R9.d) { nr.y = R9.y; nr.x += 1; } cbRackClamp(c, lay, nr); } if (cbRackHit(lay, nr)) { K9.pop(); lk2Say('No free spot for another rack'); return lk2Paint(); } LK2.sel = 'K:' + (K9.length - 1); cbHist && cbHist(); return draw(); }
      var ki = +String(LK2.sel || '').slice(2), kq = K9[ki]; if (!kq) return;
      if (q9[1] === 'del') { K9.splice(ki, 1); if (!K9.length) { var s8 = cbIns(lay); if (lay.use === 'store') s8.racks = false; else s8.store.racks = false; delete lay.racks; } LK2.sel = null; return draw(); }
      if (q9[1] === 'rot') { var b9 = cbRackBox(kq), cx9 = kq.x + b9.w / 2, cy9 = kq.y + b9.d / 2; var o9 = JSON.stringify(kq); kq.rot = kq.rot === 90 ? 0 : 90; var b8 = cbRackBox(kq); kq.x = cx9 - b8.w / 2; kq.y = cy9 - b8.d / 2; cbRackClamp(c, lay, kq); if (cbRackHit(lay, kq)) { Object.assign(kq, JSON.parse(o9)); lk2Say('No room to turn it there'); } return draw(); }
      if (q9[1] === 'l') { var st9 = +q9[2], t9 = Math.round(kq.l * 12); t9 = t9 + st9;   /* 412 */ var l9 = kq.l; kq.l = Math.max(12, t9) / 12; cbRackClamp(c, lay, kq); if (cbRackHit(lay, kq)) { kq.l = l9; lk2Say('That runs into the other rack'); } return draw(); }
      if (q9[1] === 'd') { var d9 = kq.d; kq.d = +q9[2]; cbRackClamp(c, lay, kq); if (cbRackHit(lay, kq)) { kq.d = d9; lk2Say('That runs into the other rack'); } return draw(); } }
    if (/^cbf:/.test(a)) { var fk = String(LK2.sel || '').slice(2), s7 = cbIns(lay), FP = s7.fpos = Object.assign({}, s7.fpos), cur = (window.Cabin3D && window.Cabin3D.furnOut ? window.Cabin3D.furnOut() : []).filter(function (f) { return f.key === fk; })[0];   /* 368: furniture */
      if (a === 'cbf:auto') { delete FP[fk]; return draw(); }
      if (a === 'cbf:del' && fk === 'ward' && lay.use) { s7.furn = Object.assign({}, s7.furn, { ward: false }); delete FP[fk]; LK2.sel = null; return draw(); }   /* 387: a pod's wardrobe can go too */
      if (a === 'cbf:del') { var dm = /^A_([a-zA-Z0-9_]+)-(\d+)$/.exec(fk); if (!dm) return; var dk = dm[1], dj = +dm[2], dn = Math.round(num((s7.adds || {})[dk])) || 0; s7.adds = Object.assign({}, s7.adds); s7.asz = Object.assign({}, s7.asz); if (s7.adim) s7.adim = Object.assign({}, s7.adim);   /* 385: this one piece out; the ones after it move up a number */
        for (var dq = dj; dq < dn; dq++) { var kA = 'A_' + dk + '-' + dq, kB = 'A_' + dk + '-' + (dq + 1); if (FP[kB]) FP[kA] = FP[kB]; else delete FP[kA]; if (s7.asz[kB] != null) s7.asz[kA] = s7.asz[kB]; else delete s7.asz[kA]; if (s7.adim) { if (s7.adim[kB]) s7.adim[kA] = s7.adim[kB]; else delete s7.adim[kA]; } }
        s7.adds[dk] = dn - 1; if (s7.adds[dk] <= 0) delete s7.adds[dk]; LK2.sel = null; return draw(); }
      if (/^cbf:(dw|dd):/.test(a) || a === 'cbf:d0') { if (!cur || !cur.bw) return; s7.adim = Object.assign({}, s7.adim); var wasD = s7.adim[fk];
        if (a === 'cbf:d0') delete s7.adim[fk]; else { var stp = +a.split(':')[2] / 12, A0 = wasD || { w: cur.bw, d: cur.bd }, nA = { w: A0.w, d: A0.d }, ax = a.split(':')[1] === 'dw' ? 'w' : 'd', v0 = Math.round(nA[ax] * 12); nA[ax] = Math.max(6, v0 + Math.round(stp * 12)) / 12;   /* 412: exact inches (the control jumps whole feet itself) */ s7.adim[fk] = nA; }
        draw(); if (!(window.Cabin3D.furnOut() || []).some(function (f) { return f.key === fk; })) { if (wasD) s7.adim[fk] = wasD; else delete s7.adim[fk]; lk2Say('No room for that size here — kept the old one'); draw(); } return; }   /* 388 */
      if (/^cbf:sz:/.test(a)) { var zv = a.slice(7), was, pod = lay.use === 'staff';   /* 370 */
        if (/^A_/.test(fk)) { s7.asz = Object.assign({}, s7.asz); was = s7.asz[fk]; s7.asz[fk] = +zv; if (s7.adim) delete s7.adim[fk]; draw(); if (!(window.Cabin3D.furnOut() || []).some(function (f) { return f.key === fk; })) { if (was == null) delete s7.asz[fk]; else s7.asz[fk] = was; lk2Say('That size has no room here — kept the old one'); draw(); } return; }
        if (fk === 'bed') { was = pod ? s7.sbed : s7.furn.bed; if (pod) { s7.sbed = zv; s7.furn.bed = zv; } else s7.furn.bed = zv; }
        else { s7.fsz = Object.assign({}, s7.fsz); was = s7.fsz[fk]; s7.fsz[fk] = +zv; }
        draw(); var ok9 = (window.Cabin3D.furnOut() || []).some(function (f) { return f.key === fk; });
        if (!ok9) { if (fk === 'bed') { if (pod) { s7.sbed = was; s7.furn.bed = was; } else s7.furn.bed = was; } else if (was == null) delete s7.fsz[fk]; else s7.fsz[fk] = was; lk2Say('That size has no room here — kept the old one'); draw(); }
        return; }
      if (a === 'cbf:rot' && cur) { var old = FP[fk]; FP[fk] = { x: cur.x, z: cur.z, ry: ((cur.ry || 0) + Math.PI / 2) % (2 * Math.PI), near: 1 }; draw(); var nw = window.Cabin3D.furnOut().filter(function (f) { return f.key === fk; })[0]; if (nw && Math.abs(Math.sin((nw.ry || 0) - FP[fk].ry)) < 0.01 && Math.abs(Math.cos((nw.ry || 0) - FP[fk].ry) - 1) < 0.01) { FP[fk] = { x: nw.x, z: nw.z, ry: FP[fk].ry }; return draw(); } if (true) {   /* 385: turned in place, else slid to the nearest spot it fits; never jumps to the far side */ if (old) FP[fk] = old; else delete FP[fk]; lk2Say('No room to turn it there — move it first'); draw(); } return; } }
  }
  function lk2Keys(m) { var u = m.unit; return u === 'face' ? [['w', 'Width'], ['h', 'Height']] : u === 'length' ? [['l', 'Length']].concat(num((m.h || {}).max) || m.hr ? [['h', 'Height']] : []) : u === 'area' ? (m.round ? [['l', 'Across']] : [['l', 'Length'], ['w', 'Width']]).concat(m.hr ? [['h', 'Height']] : []) : []; }
  function lk2SizeRows(e, m) {
    if (!e.o) return '<div class="lk2-sz"><p>Set this piece up first — its size, finish and price.</p><button type="button" data-l2="cu" class="lk2-ok">✎ Customise it</button></div>';
    var K = lk2Keys(m); if (!K.length) return '<div class="lk2-sz"><p>This one comes in fixed sizes — change it in its customiser.</p><button type="button" data-l2="cu">✎ Customise</button></div>';
    return '<div class="lk2-sz">' + K.map(function (k) { var v = num(e.o[k[0]]) || (k[0] === 'h' ? num(m.ht) || 3 : 2); return '<div><span>' + k[1] + '</span>' + szcHtml('data-l2', 'sz:' + k[0], v, { min: 0.5, lbl: k[1] }) + '</div>'; }).join('') + '</div>';
  }
  function c0() { return PRODS[S.id].cz.cabin; }
  function lk2Sel() { var R = LK2.R, s = LK2.sel; return R && s && !/^[BPKUF]:/.test(s) ? R.items.filter(function (i) { return i.lk + ':' + i.li === s; })[0] : null; }
  function lk2Commit() { lookRedraw(); lk2Paint(); }
  function lk2Act(a) {
    if (a === 'mvc') { LK2.mvOn = !LK2.mvOn; return lk2Paint(); }   /* 388 (owner): things inside the cabin move only after ✥ Move */
    var R = LK2.R || lookNow(); if (!R) return; var it = lk2Sel(), e = it && lookGet(it.lk), G = R.G;
    if (/^cb/.test(a)) return lk2Cab(a);
    if (a === 'add') return lookOpen((lookCats()[0] || {}).k);
    if (a === 'meas') { LK2.meas = !LK2.meas; return lk2Paint(); }
    if (a === 'fit') { LK2.z = 1; LK2.px = LK2.pz = 0; LK2.base = null; return lk2Paint(); }
    if (/^z:/.test(a)) { LK2.z = Math.max(0.5, Math.min(5, LK2.z * (a === 'z:1' ? 1.25 : 0.8))); return lk2Paint(); }
    if (a === 'done') { LK2.sel = null; LK2.sz = false; return lk2Paint(); }
    if (!it || !e) return;
    if (a === 'cu') { LK2.sz = false; return lookEdit(e.u); }
    if (a === 'size') { LK2.sz = !LK2.sz; return lk2Paint(); }
    lookFreeze(R); var P = e.pos, i = it.li;
    if (a === 'turn') { var r0 = lkR(it), cx = r0.x + r0.w / 2, cz = r0.z + r0.d / 2, t = { cat: it.cat, sku: it.sku, w: it.w, d: it.d, rot: ((it.rot || 0) + 90) % 360 }, r1 = lkR(Object.assign(t, { x: 0, z: 0 }));
      t.x = cx - r1.w / 2; t.z = cz - r1.d / 2; var oth = R.items.filter(function (z) { return z !== it; });
      if (lookBad(t, G, oth) && !lookFree(t, G, oth)) return lk2Say('No room to turn it here'); P[i] = { x: t.x, z: t.z, r: t.rot }; return lk2Commit(); }
    if (a === 'del') { P.splice(i, 1); e.n = Math.max(1, +e.n || 1) - 1; LK2.sel = null; LK2.sz = false; if (e.n < 1) S.look = lookArr().filter(function (z) { return z !== e; }); else if (e.side === 'sides' && e.n < 2) e.side = 'left'; lk2Say('Removed'); return lk2Commit(); }
    if (/^n:/.test(a)) { var dn = +a.slice(2), n = Math.max(1, +e.n || 1);
      if (dn < 0) { if (n <= 1) return lk2Act('del'); P.splice(n - 1, 1); e.n = n - 1; if (LK2.sel === e.u + ':' + (n - 1)) LK2.sel = e.u + ':' + (n - 2); return lk2Commit(); }
      if (n >= 10) return; var r2 = lkR(it), nt = { cat: it.cat, sku: it.sku, w: it.w, d: it.d, rot: it.rot || 0, x: r2.x + r2.w + 0.6, z: r2.z };
      if (!lookFree(nt, G, R.items)) return lk2Say('No free spot near it — move something first'); P[n] = { x: nt.x, z: nt.z, r: nt.rot }; e.n = n + 1; LK2.sel = e.u + ':' + n; lk2Say('One more added'); return lk2Commit(); }
    if (/^sz:/.test(a)) { var q = a.split(':'), k = q[1], st = +q[2], m = PRODS[e.id].cz, old = JSON.parse(JSON.stringify(e.o)), v = num(e.o[k]) || (k === 'h' ? num(m.ht) || 3 : 2), t2 = Math.round(v * 12);
      t2 = t2 + st; t2 = Math.max(6, Math.min(480, t2)); e.o[k] = Math.round(t2 / 12 * 1000) / 1000;
      var R2 = lookNow(true), clash = R2.items.filter(function (z) { return z.lk === e.u; }).map(function (z) { return lookBad(z, R2.G, R2.items); }).filter(Boolean)[0];
      if (clash) { e.o = old; return lk2Say(clash); } var q2 = null; try { q2 = price(m, JSON.parse(JSON.stringify(e.o)), PCT); } catch (er) {} if (q2 && !q2.ok && q2.error) { e.o = old; return lk2Say(q2.error); }
      return lk2Commit(); }
  }
  function lk2Wire(ov) {
    ov.addEventListener('click', function (ev) { ev.stopPropagation(); var b = ev.target.closest('[data-l2]'); if (b && !b.disabled) lk2Act(b.getAttribute('data-l2')); });
    var cv = ov.querySelector('.lk2-cv'), P = {}, pin = null;
    var at = function (ev) { var V = LK2.V, r = cv.getBoundingClientRect(); return V ? { x: V.x + (ev.clientX - r.left) / V.ppf, z: V.z + (ev.clientY - r.top) / V.ppf } : { x: 0, z: 0 }; };
    var raf = 0, rp = function () { if (raf) return; raf = requestAnimationFrame(function () { raf = 0; lk2Paint(); }); };
    cv.addEventListener('pointerdown', function (ev) { if (ev.button > 0 && ev.pointerType === 'mouse' && ev.button !== 1) return;
      if (ev.isPrimary !== false) { P = {}; pin = null; }   /* 327 (owner: "single finger se zoom ho raha, fir gayab"): a finger whose 'up' got lost stayed in P, so the next single touch was read as a pinch — a new first finger starts clean */
      try { cv.setPointerCapture(ev.pointerId); } catch (er) {} P[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
      var ids = Object.keys(P); if (ids.length === 2) { var a = P[ids[0]], b = P[ids[1]], V0 = LK2.V, rc = cv.getBoundingClientRect(), mx = ((a.x + b.x) / 2 - rc.left) / rc.width, mz = ((a.y + b.y) / 2 - rc.top) / rc.height;
        pin = { d: Math.max(30, Math.hypot(a.x - b.x, a.y - b.y)), z: LK2.z, fx: mx, fz: mz, wx: V0 ? V0.x + mx * V0.w : 0, wz: V0 ? V0.z + mz * V0.h : 0 }; LK2.drag = null; LK2.pan = null; LK2.dg = null; return; }
      if (ids.length > 2) return;
      var g = ev.target.closest && ev.target.closest('[data-pc]'), id = g && g.getAttribute('data-pc');
      if (id && /^[FKUP]:/.test(id) && ev.button !== 1 && !(LK2.sel === id && LK2.mvOn)) {   /* 388 (owner): a tap picks it; it drags only after ✥ Move — else the finger pans the plan */
        if (LK2.sel !== id) { LK2.mvOn = false; LK2.cbAdd = false; LK2.sel = id; S.sel3 = null; S.psel = id.charAt(0) === 'P' ? +id.split(':')[1] : null; lk2Paint(); }
        LK2.pan = { cx: ev.clientX, cy: ev.clientY, px: LK2.px, pz: LK2.pz, moved: false, keep: true }; return; }
      if (id && /^F:/.test(id) && ev.button !== 1) { var qf = id.split(':'), rp0 = arr(S.o.layout.places)[+qf[1]]; if (!rp0) return; LK2.cbAdd = false; LK2.sel = id; S.psel = null; S.sel3 = null;   /* 358: drag the WC / basin inside its room */
        var fq = cbFixes(rp0, S.o.layout).list.filter(function (z) { return z.k === qf[2]; })[0], pf = at(ev); LK2.dg = { id: id, x0: rp0.x + fq.x, z0: rp0.y + fq.y, px: pf.x, pz: pf.z, cx: ev.clientX, cy: ev.clientY, moved: false, fix: true }; lk2Paint(); return; }
      if (id && /^[KU]:/.test(id) && ev.button !== 1) { LK2.cbAdd = false; LK2.sel = id; S.psel = null; S.sel3 = null; var pk0 = at(ev), lay9 = S.o.layout;   /* 368: a rack / a piece of furniture */
        if (id.charAt(0) === 'K') { var rq = arr(lay9.racks)[+id.slice(2)]; if (!rq) return; LK2.dg = { id: id, x0: rq.x, z0: rq.y, px: pk0.x, pz: pk0.z, cx: ev.clientX, cy: ev.clientY, moved: false, rack: true }; }
        else { var fq9 = (window.Cabin3D.furnOut() || []).concat(cbParked(lay9)).filter(function (f) { return 'U:' + f.key === id; })[0]; if (!fq9) return; LK2.dg = { id: id, x0: fq9.x, z0: fq9.z, px: pk0.x, pz: pk0.z, cx: ev.clientX, cy: ev.clientY, moved: false, furn: fq9 }; }
        lk2Paint(); return; }
      if (id && /^[BP]:/.test(id) && ev.button !== 1) { var q = id.split(':'); LK2.cbAdd = false; LK2.sel = id;
        if (q[0] === 'B') { S.sel3 = { side: q[1], i: +q[2] }; S.psel = null; lk2Paint(); return; }
        S.psel = +q[1]; S.sel3 = null; var pl0 = arr(S.o.layout.places)[S.psel]; if (!pl0) return; var p0 = at(ev);
        LK2.dg = { id: id, x0: pl0.x, z0: pl0.y, px: p0.x, pz: p0.z, cx: ev.clientX, cy: ev.clientY, moved: false, cab: true }; lk2Paint(); return; }
      if (id && ev.button !== 1) { if (S.sel3 || S.psel != null) { S.sel3 = null; S.psel = null; } var it = (LK2.R.items || []).filter(function (z) { return z.lk + ':' + z.li === id; })[0]; if (!it) return; if (LK2.sel !== id) LK2.sz = false; LK2.sel = id; var p = at(ev);
        LK2.dg = { id: id, x0: it.x, z0: it.z, px: p.x, pz: p.z, cx: ev.clientX, cy: ev.clientY, moved: false }; lk2Paint(); return; }
      LK2.pan = { cx: ev.clientX, cy: ev.clientY, px: LK2.px, pz: LK2.pz, moved: false }; });
    cv.addEventListener('pointermove', function (ev) { if (!P[ev.pointerId]) return; P[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
      var ids = Object.keys(P); if (pin) { if (ids.length !== 2) return; var a = P[ids[0]], b = P[ids[1]], dd = Math.hypot(a.x - b.x, a.y - b.y); LK2.z = Math.max(0.5, Math.min(5, pin.z * dd / pin.d)); var B = LK2.base; if (B) { var w = B.bw / LK2.z, h = B.bh / LK2.z; LK2.px = pin.wx - pin.fx * w + w / 2 - B.cx; LK2.pz = pin.wz - pin.fz * h + h / 2 - B.cz; } return rp(); }
      var D = LK2.dg; if (D) { if (!D.moved && Math.hypot(ev.clientX - D.cx, ev.clientY - D.cy) < 5) return; D.moved = true; var p = at(ev), sn = function (v) { return Math.round(v * 4) / 4; };
        LK2.drag = { id: D.id, x: sn(D.x0 + p.x - D.px), z: sn(D.z0 + p.z - D.pz) }; return rp(); }
      var Pn = LK2.pan; if (Pn) { var V = LK2.V; if (!Pn.moved && Math.hypot(ev.clientX - Pn.cx, ev.clientY - Pn.cy) < 5) return; Pn.moved = true; LK2.px = Pn.px - (ev.clientX - Pn.cx) / V.ppf; LK2.pz = Pn.pz - (ev.clientY - Pn.cy) / V.ppf; rp(); } });
    var up = function (ev) { delete P[ev.pointerId]; if (pin) { if (Object.keys(P).length < 2) pin = null; return; }
      var D = LK2.dg; LK2.dg = null;
      if (D && D.fix) { var df = LK2.drag; LK2.drag = null; if (!D.moved || !df) return lk2Paint(); var qq = D.id.split(':'), rp1 = arr(S.o.layout.places)[+qq[1]]; if (!rp1) return lk2Paint(); var FR = cbFixes(rp1, S.o.layout), nq = cbFixAt(qq[2], df.x - rp1.x, df.z - rp1.y, FR.w, FR.d, cbIT(S.o.layout)), oq = FR.list.filter(function (z) { return z.k !== qq[2]; })[0];
        if (oq && Math.abs(nq.x - oq.x) < (nq.fw + oq.fw) / 2 - 0.05 && Math.abs(nq.y - oq.y) < (nq.fd + oq.fd) / 2 - 0.05) { lk2Say('That spot has the ' + CB_FIX[oq.k][2] + ' — put back'); return lk2Paint(); }
        rp1.fx = {}; FR.list.forEach(function (z) { rp1.fx[z.k] = z.k === qq[2] ? { x: nq.x, y: nq.y, f: nq.f } : { x: z.x, y: z.y, f: z.f }; }); return draw(); }
      if (D && D.rack) { var dk = LK2.drag; LK2.drag = null; if (!D.moved || !dk) return lk2Paint(); var rq2 = arr(S.o.layout.racks)[+D.id.slice(2)]; if (!rq2) return lk2Paint(); var ox = rq2.x, oy = rq2.y; rq2.x = dk.x; rq2.y = dk.z; cbRackClamp(c0(), S.o.layout, rq2); if (cbRackHit(S.o.layout, rq2)) { rq2.x = ox; rq2.y = oy; lk2Say('That runs into the other rack — put back'); } return draw(); }
      if (D && D.furn) { var du = LK2.drag; LK2.drag = null; if (!D.moved || !du) return lk2Paint(); var fk2 = D.furn.key, s6 = cbIns(S.o.layout), FP2 = s6.fpos = Object.assign({}, s6.fpos), old2 = FP2[fk2];
        if (!cbInBox(S.o.layout, du.x, du.z)) { var F9 = D.furn, rr = F9.r || [F9.x - F9.w / 2, F9.z - F9.d / 2, F9.x + F9.w / 2, F9.z + F9.d / 2], bb = F9.body || rr, LL = num(S.o.layout.L), WW = num(S.o.layout.W);   /* 398 (owner): park it outside the cabin for a while */
          FP2[fk2] = { park: 1, x: Math.max(-14, Math.min(LL + 14, du.x)), z: Math.max(-14, Math.min(WW + 14, du.z)), ry: F9.ry || 0, r: [rr[0] - F9.x, rr[1] - F9.z, rr[2] - F9.x, rr[3] - F9.z], b: [bb[0] - F9.x, bb[1] - F9.z, bb[2] - F9.x, bb[3] - F9.z] };
          draw(); lk2Say('Parked outside the cabin — fit it back inside or remove it before you go on'); return; }
        FP2[fk2] = { x: du.x, z: du.z, ry: D.furn.ry || 0 }; draw();
        var nw2 = (window.Cabin3D.furnOut() || []).filter(function (f) { return f.key === fk2; })[0]; if (nw2 && (Math.abs(nw2.x - du.x) > 0.05 || Math.abs(nw2.z - du.z) > 0.05) && Math.hypot(nw2.x - du.x, nw2.z - du.z) <= 4.3) { var hh2 = Math.hypot(nw2.x - du.x, nw2.z - du.z); FP2[fk2] = { x: +nw2.x.toFixed(3), z: +nw2.z.toFixed(3), ry: D.furn.ry || 0 }; draw(); lk2Say(hh2 > 1.6 ? 'Moved a little to where it fits' : 'Stuck to the wall'); return; }   /* 430: the 3D also takes the nearest spot that fits within 3 ft */   /* 424 (owner: WC didn't stick): the 3D slid it flush to the wall — keep that spot, don't call it 'no room' */
        if (!nw2 || Math.abs(nw2.x - du.x) > 0.05 || Math.abs(nw2.z - du.z) > 0.05) { if (old2) FP2[fk2] = old2; else delete FP2[fk2]; lk2Say(old2 && old2.park ? 'No room there — still parked outside' : 'No room there — it needs its walking space; put back'); draw(); } return; }
      if (D && D.cab) { var dc = LK2.drag; LK2.drag = null; if (!D.moved || !dc) return lk2Paint(); var plc = arr(S.o.layout.places)[S.psel]; if (!plc) return lk2Paint();
        plc.x = dc.x; plc.y = dc.z; cbClamp(c0(), S.o.layout, plc); cbSync(c0(), S.o.layout); return draw(); }
      if (D) { var dr = LK2.drag; LK2.drag = null; if (!D.moved || !dr) return lk2Paint(); var R = lookNow(), it = R.items.filter(function (z) { return z.lk + ':' + z.li === D.id; })[0]; if (!it) return lk2Paint();
        it.x = dr.x; it.z = dr.z; var why = lookBad(it, R.G, R.items); if (why) { lk2Say(why + ' — put back'); return lk2Paint(); }
        lookFreeze(R); var e = lookGet(it.lk); e.pos[it.li] = { x: dr.x, z: dr.z, r: it.rot || 0 }; return lk2Commit(); }
      var Pn = LK2.pan; LK2.pan = null; if (Pn && !Pn.moved && !Pn.keep && (LK2.sel || S.sel3 || S.psel != null || LK2.cbAdd)) { LK2.mvOn = false; LK2.sel = null; LK2.sz = false; LK2.cbAdd = false; S.sel3 = null; S.psel = null; lk2Paint(); } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', function (ev) { if (P[ev.pointerId]) up(ev); });
    cv.addEventListener('wheel', function (ev) { ev.preventDefault(); var V = LK2.V; if (!V) return; var r = cv.getBoundingClientRect(), fx = (ev.clientX - r.left) / r.width, fz = (ev.clientY - r.top) / r.height, wx = V.x + fx * V.w, wz = V.z + fz * V.h;
      LK2.z = Math.max(0.5, Math.min(5, LK2.z * (ev.deltaY < 0 ? 1.12 : 1 / 1.12))); var B = LK2.base, w = B.bw / LK2.z, h = B.bh / LK2.z; LK2.px = wx - fx * w + w / 2 - B.cx; LK2.pz = wz - fz * h + h / 2 - B.cz; lk2Paint(); }, { passive: false });
    if (!lk2Wire.k) { lk2Wire.k = 1; document.addEventListener('keydown', function (ev) { if (!LK2.sel || !lk2El() || /INPUT|TEXTAREA/.test((ev.target || {}).tagName || '')) return; var dx = { ArrowLeft: -1, ArrowRight: 1 }[ev.key] || 0, dz = { ArrowUp: -1, ArrowDown: 1 }[ev.key] || 0; if (!dx && !dz) return; ev.preventDefault();
      var s = (ev.shiftKey ? 6 : 1) / 12, R = lookNow(), it = R.items.filter(function (z) { return z.lk + ':' + z.li === LK2.sel; })[0]; if (!it) return; it.x += dx * s; it.z += dz * s; if (lookBad(it, R.G, R.items)) return lk2Say(lookBad(it, R.G, R.items));
      lookFreeze(R); lookGet(it.lk).pos[it.li] = { x: it.x, z: it.z, r: it.rot || 0 }; lk2Commit(); }); }
    if (window.ResizeObserver) new ResizeObserver(function () { LK2.base = null; rp(); }).observe(cv);
  }
  function lookTot() { var t = 0; lookArr().forEach(function (e) { var a = lookAmt(e); if (a != null) t += a; }); return t; }
  function p3Qs(k) {
    var x = PRODS[S.id], m = x.cz, o = S.o, q = pgOpts(), L = [], ok = mtoOk(), on = S.site && S.site.kind === 'terrace';
    var cards = function (g, cur) { return '<div class="pq-cards">' + arr(g.options).filter(function (y) { return y.name; }).map(function (y) { var nm = String(y.name), sub = (nm.match(/\(([^)]*)\)/) || [])[1] || '';
      return '<button type="button" class="' + (y.name === cur ? 'on' : '') + '" data-p3g="' + esc(g.name) + '" data-v="' + esc(y.name) + '"><b>' + esc(nm.split(' (')[0]) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</button>'; }).join('') + '</div>'; };
    var gs = arr(m.groups).filter(function (g) { return g.name && arr(g.options).length; }), gv = function (g) { return (o.groups || {})[g.name] || (arr(g.options)[0] || {}).name; };
    if (k === 'size') {
      var szIn = function (key, lbl, v) { return '<div><span>' + lbl + '</span>' + szcHtml('data-p3d', key, v, { mode: 'set', min: 1, lbl: lbl }) + '</div>'; };   /* 412 */
      var hg = gs.filter(function (g) { return /height/i.test(g.name); })[0];
      L.push(['How big?', 'Length, width and height — the 3D changes as you go', '<div class="pq-sz">' + szIn('l', 'Length', q.l) + szIn('w', 'Width', q.w) + '</div><p class="pg3-note">' + Math.round(q.l * q.w) + ' sq ft' + (num(m.min_size) ? ' · smallest we make: ' + num(m.min_size) + ' sq ft' : '') + '</p>' +
        (hg ? '<p class="pq-sub">' + esc(hg.name) + ' <small>floor to the underside of the beams</small></p><div class="pq-chips">' + arr(hg.options).filter(function (y) { return y.name; }).map(function (y) { return '<button type="button" class="' + (y.name === gv(hg) ? 'on' : '') + '" data-p3g="' + esc(hg.name) + '" data-v="' + esc(y.name) + '">' + esc(y.name.split(' (')[0]) + '</button>'; }).join('') + '</div>' : '')]);
      gs.filter(function (g) { return /layout/i.test(g.name); }).forEach(function (g) { L.push(['How does it stand?', on ? 'On its own posts, or fixed to a wall — drag it next to the mumty and it fixes itself to it' : 'On its own posts, or fixed to a wall', cards(g, gv(g))]); });
    } else if (k === 'look') {
      var mats = arr(m.materials).filter(function (y) { return y.name; }), mat = mats.filter(function (y) { return y.name === o.material; })[0] || mats[0], cols = arr(mat && mat.colours);
      if (mats.length > 1) L.push([(m.labels && m.labels.material) || 'Finish', 'What it is made and clad in', '<div class="pq-cards">' + mats.map(function (y) { return '<button type="button" class="' + (y === mat ? 'on' : '') + '" data-p3m="' + esc(y.name) + '"><b>' + esc(y.name) + '</b></button>'; }).join('') + '</div>']);
      if (cols.length) L.push(['Colour', esc(o.colour || ''), '<div class="pq-sw">' + cols.map(function (c) { return '<button type="button" class="' + (c.name === o.colour ? 'on' : '') + '" data-p3c="' + esc(c.name) + '"><i style="background:' + (c.hex2 ? 'linear-gradient(135deg,' + c.hex + ' 50%,' + c.hex2 + ' 50%)' : c.hex || '#999') + '"></i>' + esc(c.name) + '</button>'; }).join('') + '</div>']);
      gs.filter(function (g) { return !/height|layout/i.test(g.name); }).forEach(function (g) { var rf = /roof|cover/i.test(g.name), fr = /^frame/i.test(g.name), ce = /ceiling/i.test(g.name); L.push([rf ? 'The roof' : fr ? 'The frame' : ce ? 'Ceiling under the roof' : g.name, rf ? 'Open to the sky, or covered against sun and rain' : fr ? 'Standard 3″ posts and frame, or heavier 4″ — stronger, bolder look' : ce ? 'Aluminium louvres under the roof — a finished ceiling, hides the rafters and the roof sheet' : '', cards(g, gv(g))]); });   /* 400 */
    } else if (k === 'extras') {
      var adds = arr(m.addons).filter(function (a) { return a.name; }), SD = [['front', 'Front'], ['back', 'Back'], ['left', 'Left'], ['right', 'Right']], wallLay = /wall/i.test(pgOpts().layout || '');
      L.push(['Extras', adds.length ? 'Optional — tap to add, tap again to remove' : 'No extras for this design', '<div class="pq-cards">' + adds.map(function (a) { var on2 = arr(o.addons).indexOf(a.name) >= 0, ns = +a.sides || 0, cur = pgSides(a);
        return '<div class="pq-add' + (on2 ? ' on' : '') + '"><button type="button" class="' + (on2 ? 'on' : '') + '" data-p3a="' + esc(a.name) + '"><b>' + (on2 ? '✓ ' : '+ ') + esc(a.name) + '</b>' + (ok && +a.price ? '<small>' + rs(a.price) + (a.charge === 'unit' ? ' / ' + UW(m.unit) : '') + '</small>' : '') + '</button>' +
          (on2 && ns ? '<div class="pq-sides"><span>' + (ns > 1 ? 'Which ' + ns + ' sides?' : 'Which side?') + '</span>' + SD.filter(function (sd) { return !(wallLay && sd[0] === 'back'); }).map(function (sd) { return '<button type="button" class="' + (cur.indexOf(sd[0]) >= 0 ? 'on' : '') + '" data-p3sd="' + esc(a.name) + '|' + sd[0] + '">' + sd[1] + '</button>'; }).join('') + '</div>' : '') + '</div>'; }).join('') + '</div>']);
      var dl = ok && S.o.deck ? deckLine() : null, ds = deckSize();
      L.push(['Deck floor under it?', 'A raised wooden deck — fits the pergola by itself, with a nosing and cove light on the open sides', '<div class="pq-cards"><button type="button" class="' + (!S.o.deck ? 'on' : '') + '" data-p3x="deck"' + (S.o.deck ? '' : ' disabled') + '><b>No deck</b></button><button type="button" class="' + (S.o.deck ? 'on' : '') + '" data-p3x="deck"' + (S.o.deck ? ' disabled' : '') + '><b>+ Deck floor</b><small>' + ds.l + ' × ' + ds.w + ' ft</small></button></div>' +
        (S.o.deck ? '<div class="pq-sz">' + ['l', 'w'].map(function (kk) { return '<div><span>Deck ' + (kk === 'l' ? 'length' : 'width') + '</span>' + szcHtml('data-p3dk', kk, ds[kk], { mode: 'set', min: 4, max: 40, lbl: 'Deck ' + kk }) + '</div>'; }).join('') + '</div>' + (S.o.dk ? '<button type="button" class="pg3-bk" data-p3dk="fit">↺ Fit it to the pergola again</button>' : '') : '') +
        (S.o.deck && ok ? '<p class="pg3-note">' + (dl ? 'Goes in your cart as <b>' + esc(short(PRODS[dl.id].n)) + '</b> — ' + rs(dl.price) : 'Our team will price the deck') + '</p>' : '')]);
    } else if (k === 'ctl') L.push(['Complete the look', '', lookPanel()]);   // 299
    if (DS_SOLO && L.length > 1) { var T9 = { size: ['How big?', 'Size, height and how it stands — the 3D changes as you go'], look: ['The look', 'Finish, colour and the roof'], extras: ['Anything extra?', 'Optional — tap to add, tap again to remove'] }[k] || [L[0][0], ''];   /* 392: one screen per stage, the questions under each other */
      L = [[T9[0], T9[1], L.map(function (z, i) { return (i || k !== 'size' ? '<p class="pq-sub" style="margin-top:' + (i ? 18 : 4) + 'px"><b>' + esc(z[0]) + '</b>' + (z[1] ? ' <small>' + z[1] + '</small>' : '') + '</p>' : '') + z[2]; }).join('')]]; }
    return L;
  }
  function pgSides(a) {   // 203: which sides a gutter / curtains / hooks go on (customer's pick, else a sensible default)
    var n = +a.sides || 0, cur = arr((S.o.aside || {})[a.name]).slice(0, n); if (cur.length) return cur; var lg = pgGrp(PRODS[S.id].cz, /layout/i), wl = !!lg && /wall/i.test((S.o.groups || {})[lg.name] || (arr(lg.options)[0] || {}).name || '');
    return n >= 2 ? (wl ? ['front', 'left'] : ['front', 'back']) : ['front'];
  }
  function p3Q(k) { var n = p3Qs(k).length; S.pq = Math.max(0, Math.min(n - 1, S.pq || 0)); return { i: S.pq, n: n }; }
  function p3Panel() {
    if (S.pgW) return p3Steps() + p3Where();
    var k = pgStep(), x = PRODS[S.id], m = x.cz, o = S.o, ok = mtoOk();
    if (k === 'around') return p3Steps() + '<h4 class="pg3-sh">Add things around it</h4><p class="pg3-note" style="margin-top:0">To see how it looks — seating, planters, a bar… Optional.</p>' + p3Around() + '<button type="button" class="pg3-bk" data-p3="back">← Back</button>';
    var L = p3Qs(k), c = p3Q(k), cur = L[c.i], h = DS_SOLO ? '' : p3Steps();
    if (!DS_SOLO) h += '<div class="ts-qh"><span>' + (c.i + 1) + ' of ' + c.n + '</span><i>' + L.map(function (z, i) { return '<b class="' + (i === c.i ? 'on' : i < c.i ? 'dn' : '') + '"></b>'; }).join('') + '</i></div>';
    else if (c.n > 1) h += '<div class="pg3-note" style="margin:0;font-size:11.5px;color:#8a857c">Question ' + (c.i + 1) + ' of ' + c.n + '</div>';
    h += '<h4 class="pg3-sh">' + esc(cur[0]) + '</h4>' + (cur[1] ? '<p class="pg3-note" style="margin-top:0">' + cur[1] + '</p>' : '') + cur[2];
    if (ok && !DS_SOLO) { var pq = null; try { pq = priceR(S.id, m, o, PCT); } catch (e) {} if (pq && pq.ok) h += '<div class="pg3-pr">Your price so far <b>' + rs(pq.total) + '</b><small>incl. GST' + (pq.install && pq.install.amount ? ' and installation' : '') + ' · delivery as per pincode</small></div>'; }
    h += (k === 'size' && c.i === 0 || DS_SOLO ? '' : '<button type="button" class="pg3-bk" data-p3="back">← Back</button>');
    if (!DS_SOLO) return h;
    var q0 = pgOpts(), ad = arr(o.addons).length, SUM = { size: q0.l + ' × ' + q0.w + ' ft · ' + q0.height + (q0.layout ? ' · ' + String(q0.layout).split(' (')[0] : ''),
      look: [q0.material, q0.colour, q0.cover ? String(q0.cover).split(' (')[0] : ''].filter(Boolean).join(' · '), extras: (ad ? ad + ' extra' + (ad > 1 ? 's' : '') : 'No extras') + (o.deck ? ' · deck' : ''), ctl: lookSum() };
    return dsStages([{ k: 'size', t: 'Size & layout', sum: SUM.size }, { k: 'look', t: 'Look', sum: SUM.look }, { k: 'extras', t: 'Extras', sum: SUM.extras }, { k: 'ctl', t: 'Complete the look', sum: SUM.ctl }, { k: 'prop', t: 'Your proposal' }], PG_ORD.indexOf(k), h, 'p3s');
  }
  function p3Draw() {
    var ov = document.getElementById('pg3'); if (!ov || !P3.open || !S || !isPg(S.id)) return; var q = pgOpts();
    var pn = document.getElementById('pg3Pn'); if (pn) pn.innerHTML = p3Panel();
    var vw = document.getElementById('pg3Vw'); if (vw) { var ter = S.site && S.site.kind === 'terrace' && !S.pgW; vw.innerHTML = ter ? '<button type="button" data-p3v="turn" title="Turn it">↻ Turn</button><button type="button" data-p3v="' + (P3.top ? '3d' : 'top') + '">' + (P3.top ? '◱ 3D view' : '⬒ From the top') + '</button>' : ''; }   // 203: turn it / look from the top, on the 3D
    var ft = document.getElementById('pg3Ft'); if (ft) { ft.innerHTML = p3Ft(); ft.style.display = ''; } dsFit(ov); czSave();
    var cap = document.getElementById('pg3Cap'); if (cap) cap.textContent = q.l + ' × ' + q.w + ' ft · ' + q.height + ' clear · ' + (q.colour || '') + (q.cover && !/^open/i.test(q.cover) ? ' · ' + String(q.cover).split(' (')[0] : '') + (q.layout && !/free/i.test(q.layout) ? ' · ' + String(q.layout).split(' (')[0] : '');
    var nb = document.getElementById('pg3Night'); if (nb) { nb.textContent = todT(P3.night); nb.title = 'Tap for ' + todT(todN(P3.night)).replace(/^\S+ /, '').toLowerCase(); }
    if (P3.st === 2) { try { if (!P3.ev && window.Pergola3D.onEvent) { P3.ev = 1; window.Pergola3D.onEvent(pgEv); }
      window.Pergola3D.show(document.getElementById('pg3St'), S.id, q, { night: P3.night, site: tsOpts(), deck: S.o.deck ? deckSize() : false, studio: DS_SOLO && !S.site, look: DS_SOLO && !S.site && lookArr().length ? lookNow() : null, furn: DS_SOLO || (S.site && S.site.kind === 'terrace') ? '' : S.o.furn === 'lounge' ? 'sofa' : S.o.furn || '' }); window.Pergola3D.resize(); } catch (e) { if (window.console) console.warn(e); } lk2Sync(); return; }
    if (P3.st !== 0) return; P3.st = 1;
    var ready = function () { P3.st = window.Pergola3D ? 2 : -1; p3Draw(); };
    try { new Function('u', 'return import(u)')('/pergola3d.js?v=274').then(ready, function () { P3.st = -1; }); } catch (e) { P3.st = -1; }
  }
  window.pg3Open = function (on) {
    if (!S || !isPg(S.id)) return; p3Css(); var ov = document.getElementById('pg3');
    if (on === false) { if (ov) ov.classList.remove('open'); document.body.classList.remove('pg3-on'); P3.open = false; return; }
    if (!ov) { ov = document.createElement('div'); ov.id = 'pg3'; ov.className = 'pg3-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Design your pergola in 3D'); document.body.appendChild(ov);
      ov.addEventListener('click', p3Click); ov.addEventListener('change', function (e) { var nk = e.target.getAttribute && e.target.getAttribute('data-p3n'); if (nk && S && isPg(S.id)) { if (/^dk/.test(nk)) { var ds = deckSize(); S.o.dk = { l: ds.l, w: ds.w }; S.o.dk[nk.slice(2)] = Math.max(4, Math.min(40, Math.round(+e.target.value * 2) / 2 || ds[nk.slice(2)])); } else pgSize(nk, e.target.value); draw(); return p3Draw(); } if (S && isPg(S.id) && tsInput(e.target)) { if (S.site && S.site.cx == null) tsCentre(S.site, pgLay()); keepSite(); draw(); p3Draw(); } }); }
    if (on && DS_SOLO && S.fromPlan == null) { S.site = null; S.pgW = false; S.proj = 'same'; }   // 283: straight onto the studio floor
    if (on && !DS_SOLO && S.fromPlan == null && !S.spaceDone) return window.mtoSpaceAsk('pergola', function (r) { spaceApply(r, pgLay()).then(function () { S.pgW = !!((r.kind === 'terrace' && !r.site) || (r.plan && S.site && S.site.kind === 'terrace' && !arr(S.site.blocks).length)); S.pgS = 'size'; window.pg3Open(true); }); });
    if (!DS_SOLO && !S.site && S.proj !== 'new') { var sh = sharedSite(); if (sh) { S.site = sh; tsCentre(sh, pgLay()); } }
    var x = PRODS[S.id];
    ov.innerHTML = dsHeadBar(short(x.n), 'p3', S.fromPlan == null) +   /* 390 (owner): one header in every designer, like the cabin studio / planner */
      '<div class="pg3-bd"><div class="pg3-st" id="pg3St"><div class="pg3-cap" id="pg3Cap"></div><div class="pg3-vw" id="pg3Vw"></div><div class="ds-vt"><button type="button" class="ds-chip" id="pg3Night" data-p3="night">☀ Day</button></div>' + dsTools('p3') + '</div><div class="pg3-pn" id="pg3Pn"></div></div>' +
      '<div class="pg3-ft" id="pg3Ft"></div>'; if (!S.pgS) S.pgS = 'size';
    var oo = S.o, q = pgOpts(); oo.l = oo.l || q.l; oo.w = oo.w || q.w;   // the model's size becomes the order size
    ov.classList.add('open'); document.body.classList.add('pg3-on'); P3.open = true; DS_PAN = false; try { if (window.Pergola3D && window.Pergola3D.panMode) window.Pergola3D.panMode(false); } catch (e) {} draw(); p3Draw();
    try { if (window.otrack) otrack('customise_start', { sku: S.id, ref: '3d' }); } catch (e) {}
  };
  function p3Click(e) {
    var t = e.target.closest('button'); if (!t || !S) return; var o = S.o, m = PRODS[S.id].cz, a = t.getAttribute('data-p3');
    if (a === 'close') { if (S.fromPlan != null) { S.fromPlan = null; window.pg3Open(false); return window.outrrPlan && window.outrrPlan({ reload: true }); } S.spaceDone = false; S.pgS = 'size'; S.pgW = false; return window.pg3Open(false); }   // opened again → which space? asked again
    if (a === 'space') { window.pg3Open(false); return window.cbSpace(); }   /* 378 (owner): See it in my space in every designer */
    if (a === 'night') { P3.night = todN(P3.night); return p3Draw(); }
    if (a === 'unlock') return window.mtoUnlock(function () { draw(); p3Draw(); });   // 390
    var z3 = t.getAttribute('data-p3z'); if (z3 === 'pan') { DS_PAN = !DS_PAN; t.classList.toggle('on', DS_PAN); if (window.Pergola3D && window.Pergola3D.panMode) window.Pergola3D.panMode(DS_PAN); return; } if (z3) { var PG = window.Pergola3D; if (PG) { if (z3 === 'home') { if (PG.home) PG.home(); } else if (PG.zoom) PG.zoom(z3 === 'in' ? 0.8 : 1.25); } return; }
    var pv = t.getAttribute('data-p3v'); if (pv) { if (pv === 'turn') { var tt = S.site, L0 = pgLay(), d0 = tsDims(tt, L0), mx = tt.cx + d0[0] / 2, mz = tt.cz + d0[1] / 2, k0 = [tt.cx, tt.cz, tt.rot]; tt.rot = ((+tt.rot || 0) + 90) % 360; var d1 = tsDims(tt, L0); tt.cx = Math.round((mx - d1[0] / 2) * 2) / 2; tt.cz = Math.round((mz - d1[1] / 2) * 2) / 2;
        if (tsClash(tt, L0)) { tsMoveTo({ cx: tt.cx, cz: tt.cz }, L0); if (tsClash(tt, L0)) { tt.cx = k0[0]; tt.cz = k0[1]; tt.rot = k0[2]; S.tsMsg = 'No room to turn it here — drag it to a clear spot'; } } pgAutoWall(); keepSite(); draw(); return p3Draw(); }
      P3.top = pv === 'top'; p3Draw(); if (window.Pergola3D && window.Pergola3D.view) window.Pergola3D.view(P3.top ? 'top' : '3d'); return; }
    if (a === 'proj-same' || a === 'proj-new') { S.proj = a === 'proj-new' ? 'new' : 'same'; S.projAsk = null;
      if (S.proj === 'new') { S.site = null; S.pl = null; } else if (!S.site) { var sh2 = sharedSite(); if (sh2) { S.site = sh2; tsCentre(sh2, pgLay()); } }
      draw(); return p3Draw(); }
    if (a === 'plan') { window.pg3Open(false); return window.mtoPlanFrom(); }   // 193
    if (a === 'toplan') return window.mtoBackToPlan();   // 193g
    if (t.hasAttribute('data-ts')) { var wasT = S.site && S.site.kind === 'terrace'; tsClick(t); var isT = S.site && S.site.kind === 'terrace';
      if (isT && !wasT) S.pgW = true; if (isT && S.site.cx == null) tsCentre(S.site, pgLay()); if (/^rot:|^centre/.test(t.getAttribute('data-ts'))) pgAutoWall(); keepSite(); draw(); return p3Draw(); }
    if (a === 'wopen') { S.tsq = 0; S.pgW = true; return p3Draw(); }
    if (a === 'next') { var qk = pgStep(); if (qk !== 'around' && (S.pq || 0) < p3Qs(qk).length - 1) { S.pq = (S.pq || 0) + 1; p3Draw(); var pz = document.getElementById('pg3Pn'); if (pz) pz.scrollTop = 0; return; }
      S.pq = 0; S.pgS = PG_ORD[Math.min(PG_ORD.length - 1, PG_ORD.indexOf(pgStep()) + 1)]; draw(); var pn0 = document.getElementById('pg3Pn'); p3Draw(); if (pn0) pn0.scrollTop = 0; return; }
    if (a === 'back') { var bi = PG_ORD.indexOf(pgStep()); if (pgStep() !== 'around' && (S.pq || 0) > 0) S.pq--; else if (bi > 0) { S.pgS = PG_ORD[bi - 1]; S.pq = 99; } else if (S.site && S.site.kind === 'terrace') { S.pgW = true; S.tsq = 99; } p3Draw(); var pn1 = document.getElementById('pg3Pn'); if (pn1) pn1.scrollTop = 0; return; }
    var sg = t.getAttribute('data-p3s'); if (sg != null) { if (sg === 'site') { S.pgW = true; S.tsq = 0; } else { if (S.pgW) { S.pgW = false; if (S.site && S.site.kind === 'terrace' && (S.site.cx == null || tsClash(S.site, pgLay()))) tsCentre(S.site, pgLay()); pgAutoWall(); keepSite(); } S.pgS = PG_ORD.indexOf(sg) >= 0 ? sg : 'size'; S.pq = 0; } p3Draw(); var pn2 = document.getElementById('pg3Pn'); if (pn2) pn2.scrollTop = 0; return; }
    if (a === 'wdone') { S.pgW = false; if (S.site && S.site.kind === 'terrace' && (S.site.cx == null || tsClash(S.site, pgLay()))) tsCentre(S.site, pgLay()); pgAutoWall(); keepSite(); return p3Draw(); }
    if (t.hasAttribute('data-p3x')) { o.deck = !o.deck; draw(); return p3Draw(); }
    if (lookClick(t)) return;   // 299
    var dk = t.getAttribute('data-p3dk'); if (dk) { if (dk === 'fit') delete o.dk; else if (/:=/.test(dk)) { var ds2 = deckSize(), k2 = dk.split(':')[0]; o.dk = { l: ds2.l, w: ds2.w }; o.dk[k2] = Math.max(4, Math.min(40, Math.round(+dk.split(':=')[1] * 12) / 12)); } else { var ds = deckSize(), kk = dk.split(',')[0]; o.dk = { l: ds.l, w: ds.w }; o.dk[kk] = Math.max(4, Math.min(40, ds[kk] + (+dk.split(',')[1]))); } draw(); return p3Draw(); }
    var sd = t.getAttribute('data-p3sd'); if (sd) { var an = sd.split('|')[0], side = sd.split('|')[1], ad0 = arr(PRODS[S.id].cz.addons).filter(function (z) { return z.name === an; })[0], n = +(ad0 && ad0.sides) || 1, cur = pgSides(ad0 || {}).slice();
      var at = cur.indexOf(side); if (at >= 0) { if (cur.length > 1) cur.splice(at, 1); } else { cur.push(side); while (cur.length > n) cur.shift(); } o.aside = Object.assign({}, o.aside); o.aside[an] = cur; draw(); return p3Draw(); }
    if (t.hasAttribute('data-p3f')) { o.furn = t.getAttribute('data-p3f'); return p3Draw(); }
    var ad = t.getAttribute('data-p3a'); if (ad) { o.addons = arr(o.addons).filter(function (z) { return z !== ad; }); if (!t.classList.contains('on')) o.addons.push(ad); draw(); return p3Draw(); }
    if (a === 'done') { pgSnap(); window.pg3Open(false); if (!mtoOk()) { var kid = S.id, ko = S.o, ks = { snap: S.snap, site: S.site, proj: S.proj, pl: S.pl, plFor: S.plFor };   // sign in: the product page opens again — the choices come back, then the proposal
        return window.mtoUnlock(function () { try { openProduct(kid); } catch (er) {} var n = 0; (function w() { if (!S || S.id !== kid || !S.pdp) { if (n++ < 80) return setTimeout(w, 100); return; } S.o = ko; Object.assign(S, ks); draw(); window.mtoProposal(true); })(); }); }
      return window.mtoProposal(true); }
    var d = t.getAttribute('data-p3d'); if (d) { if (/:=/.test(d)) { pgSize(d.split(':')[0], +d.split(':=')[1]); draw(); return p3Draw(); } var k = d.split(',')[0], q = pgOpts(); pgSize(k, q[k] + (+d.split(',')[1])); draw(); return p3Draw(); }
    var mt = t.getAttribute('data-p3m'); if (mt) { o.material = mt; var mm = arr(m.materials).filter(function (y) { return y.name === mt; })[0]; o.colour = (arr(mm && mm.colours)[0] || {}).name || ''; if (o.colour) colPic(o.colour); draw(); return p3Draw(); }
    var c2 = t.getAttribute('data-p3c'); if (c2) { o.colour = c2; colPic(c2); draw(); return p3Draw(); }
    var g = t.getAttribute('data-p3g'); if (g) { o.groups = Object.assign({}, o.groups); o.groups[g] = t.getAttribute('data-v'); if (/height/i.test(g)) { var hv = parseFloat(o.groups[g]); if (hv && arr(m.h && m.h.options).length) o.h = arr(m.h.options).filter(function (z) { return parseFloat(z) === hv; })[0] || o.h; } draw(); return p3Draw(); }
  }
  function lockHTML(x, below) {   // below = under the options: the price for the choices made above
    return '<div class="mto-lock"' + (below ? ' style="margin-top:14px"' : '') + '><h3 class="mto-ph">Price for your ' + (below ? 'choices' : 'size') + '</h3><p class="mto-hint">Every ' + esc(x.n) + ' is made to your size' + (x.cz && x.cz.install && x.cz.install.offered ? ' and installed by our team' : '') +
      '. Sign in with your email to see the price for your size, finish and options — it takes 30 seconds.</p><button type="button" class="mto-go" data-act="unlock">Check price</button></div>';
  }
  var sent = {}, sentT = null;
  function logPrice(id, o, q) {   // one price check per product per configuration, after the customer stops changing it
    var key = id + '|' + JSON.stringify([o.l, o.w, o.h, o.n, o.size, o.material, o.colour, o.groups, o.addons, o.install]);
    if (sent[key]) return; clearTimeout(sentT);
    sentT = setTimeout(function () { sent[key] = 1; try { if (window.otrack) otrack('price_check', { sku: id, value: Math.round(q.total || 0) }); } catch (e) {} crm('price_check', { sku: id, price: Math.round(q.total || 0), options: { l: o.l, w: o.w, h: o.h, n: o.n, size: o.size, finish: o.material, colour: o.colour, groups: o.groups, addons: o.addons, install: !!o.install, pin: o.pin } })
      .then(function (r) { if (r && r.need_profile) { try { sessionStorage.removeItem(OKK); } catch (e) {} profileForm(id); } }); }, 2500);
  }
  // signed in earlier in this browser: check once whether the profile is complete, so prices open without asking again
  (async function () { try { if (sessionStorage.getItem(OKK) !== '1' && localStorage.getItem('outrr_session')) { var w = 0; while (!window.acToken && w++ < 40) await new Promise(function (r) { setTimeout(r, 100); }); if (await profileOk()) { sessionStorage.setItem(OKK, '1'); if (S && S.pdp && S.id) draw(); } } } catch (e) {} })();
  (async function () { try { if (!sessionStorage.getItem('outrr_login_logged') && localStorage.getItem('outrr_session')) { var w = 0; while (!window.acToken && w++ < 40) await new Promise(function (r) { setTimeout(r, 100); }); sessionStorage.setItem('outrr_login_logged', '1'); crm('login'); } } catch (e) {} })();
  // ------------------------------------------------------------ pergolas: the product page's short info, the project question, and the proposal after the customiser
  // The proposal = one page after "Done": final design (3D) + reference photo, plan and elevations with sizes, one spec list, the price,
  // what goes into it, technical specs, things around it, payment terms, how it's made, questions, then delivery + installation and Add to cart.
  // Each proposal is saved to the customer's account (My account → Proposals) and emailed (customer_proposals, 197).
  var PG_D = { 'MTO-PG-AF': { leg: 'aframe', flush: true, over: 0, bover: 0, raf: [40, 120], gap: 200 }, 'MTO-PG-AL': { roof: 'louvre', over: 150 }, 'MTO-PG-BR': { leg: 'branch', post: 125, flush: true, over: 0, bover: 0, raf: [40, 100], gap: 120 }, 'MTO-PG-CA': { roof: 'barrel' }, 'MTO-PG-EG': { roof: 'grid', post: 125, flush: true, over: 0, bover: 0, raf: [40, 150], gap: 400 }, 'MTO-PG-FP': { leg: 'gate', flush: true, over: 0, bover: 0, raf: [40, 100], gap: 120 }, 'MTO-PG-FR': { roof: 'float', raf: [40, 100], gap: 120 }, 'MTO-PG-GB': { roof: 'gable' }, 'MTO-PG-HP': { roof: 'hip', post: 125 }, 'MTO-PG-IP': { post: 125, inset: 600, over: 600 }, 'MTO-PG-KB': { leg: 'knee', post: 125, over: 450, raf: [40, 120], gap: 150 }, 'MTO-PG-LD': { leg: 'ladder', post: 80, raf: [40, 120], gap: 130 }, 'MTO-PG-LP': { leg: 'lean', flush: true, over: 0, bover: 0, raf: [40, 100], gap: 120 }, 'MTO-PG-OV': { over: 300, bover: 300, raf: [40, 120], gap: 150 }, 'MTO-PG-PA': { post: 200, beam: [200, 200], over: 0, bover: 0, raf: [40, 150], gap: 150, flush: true }, 'MTO-PG-PB': { leg: 'pillar', raf: [40, 120], gap: 150 }, 'MTO-PG-PF': { leg: 'portal', post: 150, flush: true, over: 0, bover: 0, raf: [40, 100], gap: 120 }, 'MTO-PG-RH': { groups: 3, gap: 120, raf: [40, 120] }, 'MTO-PG-SO': { leg: 'sidetwin', flush: true, over: 0, bover: 0, beam: [100, 250], raf: [40, 100], gap: 150 }, 'MTO-PG-TP': { leg: 'mast', flush: true, over: 0, bover: 0, raf: [40, 100], gap: 120 }, 'MTO-PG-TT': { roof: 'tiers', raf: [40, 120], gap: 150 }, 'MTO-PG-TW': { leg: 'twin', post: 90, raf: [50, 150], gap: 280 }, 'MTO-PG-WC': { post: 200, beam: [100, 300], flush: true, over: 0, bover: 0, raf: [40, 100], gap: 150, clad: true }, 'MTO-PG-WV': { roof: 'wave' }, 'MTO-PG-XG': { roof: 'xgable', post: 125 } };
  function pgSpec(id, q) {   // = pergola3d.js build(): posts, beams, rafters at this size (for the drawings and the numbers)
    var r = PG_D[id] || {}, ft = function (v) { return v / 304.8; }, L = +q.l || 12, W = +q.w || 10, H = parseFloat(q.height) || 8;
    var post = r.post || 100, beam = r.beam || [100, 200], raf = r.raf || [50, 150], gap = r.gap || 450, P = ft(post), inset = ft(r.inset || 0);
    var over = ft(r.over == null ? 450 : r.over), bover = ft(r.bover == null ? 300 : r.bover), lay = String(q.layout || '').toLowerCase(), wall = /wall/.test(lay), dbl = /double/.test(lay);
    var spread = function (a, b, minN) { var n = Math.max(minN, Math.ceil((b - a) / 14 - 0.001)), o = []; for (var k = 0; k <= n; k++) o.push(a + (b - a) * k / n); return o; };
    var rows = wall ? [W - inset - P / 2] : spread(inset + P / 2, W - inset - P / 2, 1), cols = spread(inset + P / 2, L - inset - P / 2, dbl ? 2 : 1), leg = r.leg || 'straight', pts = [];
    cols.forEach(function (x) { rows.forEach(function (z) { if (x === cols[0] || x === cols[cols.length - 1] || z === rows[0] || z === rows[rows.length - 1] || W > 20) pts.push([x, z]); }); });
    if (leg === 'sidetwin') rows.forEach(function (z) { if (wall || z === rows[0] || z === rows[rows.length - 1]) pts.push([cols[cols.length - 1] - 1.4, z]); });
    if (leg === 'branch') pts = cols.filter(function (x, i) { return i > 0 && i < cols.length - 1; }).length ? cols.slice(1, -1).map(function (x) { return [x, W / 2]; }) : [[L * 0.27, W / 2], [L * 0.73, W / 2]];
    var n = pts.length * (leg === 'twin' ? 2 : 1), span = L + 2 * over, nRaf = Math.max(2, Math.floor(span / ft(gap)) + 1);
    return { L: L, W: W, H: H, post: post, beam: beam, raf: raf, gap: gap, over: over, bover: bover, P: P, rows: rows, cols: cols, pts: pts, posts: n, nRaf: nRaf, wall: wall, leg: leg, roof: r.roof || 'flat' };
  }
  function ftin(v) { v = Math.round((+v || 0) * 12); var f = Math.floor(v / 12), i = v - f * 12; return f + "'" + (i ? ' ' + i + '"' : ''); }
  function pgDrawings(id, q) {   // plan (top) + front and side elevations, sizes in feet — indicative; the maker's drawing comes for approval
    var g = pgSpec(id, q), L = g.L, W = g.W, H = g.H, ov = g.over, bo = g.bover, P = Math.max(g.P, 0.35), BH = g.beam[1] / 304.8, RH = g.raf[1] / 304.8, ink = '#2E2E2E', mu = '#9A9184', ac = '#C26445';
    var dimH = function (x1, x2, y, t) { return '<line x1="' + x1 + '" y1="' + y + '" x2="' + x2 + '" y2="' + y + '" stroke="' + ac + '" stroke-width="0.06" marker-start="url(#pa)" marker-end="url(#pa)"/><text x="' + (x1 + x2) / 2 + '" y="' + (y - 0.35) + '" font-size="0.75" text-anchor="middle" fill="' + ac + '" font-weight="700">' + t + '</text>'; };
    var dimV = function (x, y1, y2, t) { return '<line x1="' + x + '" y1="' + y1 + '" x2="' + x + '" y2="' + y2 + '" stroke="' + ac + '" stroke-width="0.06" marker-start="url(#pa)" marker-end="url(#pa)"/><text x="' + (x - 0.35) + '" y="' + (y1 + y2) / 2 + '" font-size="0.75" text-anchor="middle" fill="' + ac + '" font-weight="700" transform="rotate(-90 ' + (x - 0.35) + ' ' + (y1 + y2) / 2 + ')">' + t + '</text>'; };
    var defs = '<defs><marker id="pa" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="' + ac + '"/></marker></defs>';
    var svg = function (vb, body, lab) { return '<figure class="pp-dw"><svg viewBox="' + vb + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + lab + '">' + defs + body + '</svg><figcaption>' + lab + '</figcaption></figure>'; };
    // plan
    var b = '<rect x="' + (-ov) + '" y="' + (-bo) + '" width="' + (L + 2 * ov) + '" height="' + (W + 2 * bo) + '" fill="#F4EEE4" stroke="' + mu + '" stroke-width="0.05" stroke-dasharray="0.3 0.2"/>';
    var nr = Math.min(g.nRaf, 80); for (var k = 0; k < nr; k++) { var x = -ov + (L + 2 * ov) * (nr > 1 ? k / (nr - 1) : 0); b += '<line x1="' + x + '" y1="' + (-bo) + '" x2="' + x + '" y2="' + (W + bo) + '" stroke="#CDBFA9" stroke-width="0.05"/>'; }
    g.rows.forEach(function (z) { b += '<line x1="' + (-ov) + '" y1="' + z + '" x2="' + (L + ov) + '" y2="' + z + '" stroke="' + ink + '" stroke-width="' + Math.max(g.beam[0] / 304.8, 0.18) + '"/>'; });
    g.pts.forEach(function (p) { b += '<rect x="' + (p[0] - P / 2) + '" y="' + (p[1] - P / 2) + '" width="' + P + '" height="' + P + '" fill="' + ink + '"/>'; });
    if (g.wall) b += '<rect x="' + (-ov - 1) + '" y="-0.9" width="' + (L + 2 * ov + 2) + '" height="0.5" fill="#BDB4A6"/><text x="' + L / 2 + '" y="-1.2" font-size="0.6" text-anchor="middle" fill="' + mu + '">WALL</text>';
    b += dimH(0, L, W + bo + 1.4, ftin(L)) + dimV(L + ov + 1.4, 0, W, ftin(W));
    var plan = svg((-ov - 1.8) + ' ' + (-bo - 1.8) + ' ' + (L + 2 * ov + 4.6) + ' ' + (W + 2 * bo + 4.4), b, 'Plan (top view) · ' + ftin(L) + ' × ' + ftin(W) + ' · ' + g.posts + ' posts');
    // elevations: front (length) and side (width)
    var elev = function (len, ext, pos, side) {
      var top = H + BH, roofTop = top + RH, e = '<line x1="' + (-ext - 2) + '" y1="0" x2="' + (len + ext + 2) + '" y2="0" stroke="' + mu + '" stroke-width="0.08"/>';
      pos.forEach(function (x) { e += '<rect x="' + (x - P / 2) + '" y="' + (-H) + '" width="' + P + '" height="' + H + '" fill="' + ink + '"/>'; });
      e += '<rect x="' + (-ext) + '" y="' + (-top) + '" width="' + (len + 2 * ext) + '" height="' + BH + '" fill="' + ink + '"/>';
      if (g.roof === 'gable' || g.roof === 'xgable' || g.roof === 'hip') e += side || g.roof !== 'gable' ? '<path d="M' + (-ext) + ' ' + (-top) + ' L' + len / 2 + ' ' + (-top - len * 0.28) + ' L' + (len + ext) + ' ' + (-top) + '" fill="none" stroke="' + ink + '" stroke-width="0.25"/>' : '<rect x="' + (-ext) + '" y="' + (-roofTop - W * 0.28) + '" width="' + (len + 2 * ext) + '" height="' + (W * 0.28 + RH) + '" fill="none" stroke="' + ink + '" stroke-width="0.15"/>';
      else if (g.roof === 'barrel') e += '<path d="M' + (-ext) + ' ' + (-top) + ' Q' + len / 2 + ' ' + (-top - len * 0.32) + ' ' + (len + ext) + ' ' + (-top) + '" fill="none" stroke="' + ink + '" stroke-width="0.25"/>';
      else e += '<rect x="' + (-ext) + '" y="' + (-roofTop) + '" width="' + (len + 2 * ext) + '" height="' + RH + '" fill="#6E655A"/>';
      e += dimH(0, len, 1.3, ftin(len)) + dimV(-ext - 1.2, -H, 0, ftin(H) + ' clear');
      return e;
    };
    var hTop = H + BH + RH + (g.roof === 'barrel' || g.roof === 'gable' || g.roof === 'xgable' || g.roof === 'hip' ? Math.max(L, W) * 0.33 : 0) + 1;
    var front = svg((-ov - 3) + ' ' + (-hTop) + ' ' + (L + 2 * ov + 5) + ' ' + (hTop + 2.6), elev(L, ov, g.cols, false), 'Front elevation · ' + ftin(H) + ' clear height');
    var side = svg((-bo - 3) + ' ' + (-hTop) + ' ' + (W + 2 * bo + 5) + ' ' + (hTop + 2.6), elev(W, bo, g.rows, true), 'Side elevation');
    return plan + front + side;
  }
  function pgPdpInfo(x, m) {   // under the Customise button on the product page: the base rate and what happens next
    propCss();
    var mats = arr(m.materials).filter(function (y) { return y.name && +y.rate; }), lo = mats.length ? Math.min.apply(null, mats.map(function (y) { return +y.rate; })) : 0;
    return (lo ? '<div class="pg-rate"><span>Starts at</span><b>' + rs(lo) + ' <small>/ sq ft</small></b><em>incl. GST · ' + esc(mats.filter(function (y) { return +y.rate === lo; })[0].name) + ', open roof</em></div>' : '') +
      '<ol class="pg-next"><li><b>Customise in 3D</b> — size, finish, colour, roof, height, layout and add-ons</li><li><b>Get your proposal</b> — price, plan &amp; elevation drawings, specifications</li><li><b>Add to cart</b> — pay ' + PCT + '% now, the rest before dispatch</li></ol>' +
      (S.prop0 ? '<button type="button" class="pg-again" onclick="mtoProposal(true)">See your proposal →</button>' : '');
  }
  function localPlan() {   // a plan the customer has started (planner / designers), with things in it
    try { var p = JSON.parse(localStorage.getItem('outrr_plan') || 'null'); var its = arr(p && p.items).filter(function (o) { return o && !o._me && o.cat !== 'pergola'; }); if (its.length) return { n: its.length, items: its, name: p.pname || '', site: p.site || {} }; } catch (e) {}
    return null;
  }
  function projAskUI() {
    var p = S.projAsk, sz = p.site && p.site.pw ? p.site.pw + ' × ' + p.site.pd + ' ft ' + (p.site.kind === 'ground' ? 'lawn' : 'terrace') : (p.site && p.site.kind === 'ground' ? 'lawn' : 'terrace');
    return '<div class="pp-ask"><b>Is this pergola for the space you are already planning?</b><p>You have a plan' + (p.name ? ' “' + esc(p.name) + '”' : '') + ' — ' + esc(sz) + ' with ' + p.n + ' thing' + (p.n > 1 ? 's' : '') + ' in it.</p>' +
      '<button type="button" data-p3="proj-same">Yes — same space<small>The pergola goes on that ' + (p.site && p.site.kind === 'ground' ? 'lawn' : 'terrace') + ', with the things around it</small></button>' +
      '<button type="button" data-p3="proj-new">No — another project<small>A different home or client: start fresh (your plan stays saved)</small></button></div>';
  }
  function pgSnap() { try { var r = window.Pergola3D && window.Pergola3D._r && window.Pergola3D._r(); if (r && r.renderer) { r.renderer.render(r.scene, r.cam); S.snap = r.renderer.domElement.toDataURL('image/jpeg', 0.86); } } catch (e) {} }
  function refPhoto(x) { var c = S.o.colour, im = ''; try { var gc = window.GALC && GALC[S.id]; if (gc && c) { var hit = gc.filter(function (g) { return g && g[1] === c; })[0]; if (hit) im = hit[0]; }
    if (!im && c) arr(x.cz.materials).forEach(function (mm) { arr(mm.colours).forEach(function (cc) { if (!im && cc.name === c && cc.img) im = cc.img; }); }); } catch (e) {} return im || IMGS[x.img] || ''; }
  function pgParts(id, q, m, sp) {   // what goes into it, with the numbers for this size
    var o = S.o, cov = String(q.cover || ''), col = (o.colour || '') + ' ' + (o.material || ''), wood = /wood|wpc/i.test(col), out = [];
    var add = function (name, spec, key, num) { out.push({ name: name, spec: spec, num: num || '', img: partImg(key) }); };
    add('Posts', (sp.leg === 'pillar' ? 'on stone-clad pillar bases · ' : '') + sp.post + ' × ' + sp.post + ' mm MS SHS, ' + ftin(sp.H) + ' clear height', 'ms shs steel frame', sp.posts + ' nos');
    add('Main beams', sp.beam[0] + ' × ' + sp.beam[1] + ' mm MS RHS, around the frame', 'steel frame', (sp.rows.length * 2) + ' runs');
    if (sp.roof === 'louvre') add('Angled louvres', 'MS / aluminium blades at about 35°, fixed', 'louvre', sp.nRaf + ' nos');
    else add('Rafters', sp.raf[0] + ' × ' + sp.raf[1] + ' mm, about ' + sp.gap + ' mm apart' + (sp.roof !== 'flat' ? ' (' + sp.roof + ' roof)' : ''), 'rafter', '~' + sp.nRaf + ' nos');
    if (/poly/i.test(cov)) add('Roof sheet', 'Multiwall polycarbonate, UV-protected, with sealing tape and end caps', 'polycarbonate', Math.round((sp.L + 2 * sp.over) * (sp.W + 2 * sp.bover)) + ' sq ft');
    else if (/glass/i.test(cov)) add('Roof glass', 'Toughened / laminated glass panels on purlins', 'laminated glass', Math.round(sp.L * sp.W) + ' sq ft');
    else if (/louv/i.test(cov)) add('Louvre roof', 'Aluminium louvre blades on the rafters', 'aluminium louver', Math.round(sp.L * sp.W) + ' sq ft');
    add('Finish', wood ? 'Zinc primer + powder coat, wood-look finish' : 'Zinc primer + oven-baked powder coat · ' + (o.colour || 'black'), 'powder coat');
    add('Base plates & anchors', 'MS base plates with chemical anchors (terrace) or RCC footings (lawn)', 'anchor', sp.posts + ' sets');
    add('Bolts & fixings', 'SS / GI bolts, washers and brackets — every part pre-drilled and numbered', 'ss bolt');
    arr(m.specs).filter(function (s) { return /light/i.test(s.label); }).forEach(function (s) { add('Lighting', s.value, 'led strip light'); });
    arr(o.addons).forEach(function (a) { add(a, 'Add-on', a); });
    return out;
  }
  function aroundList() {   // 15: things placed around this pergola / cabin (designer / plan)
    var its = arOthers(S.pl && S.plFor === S.id ? S.pl : null); if (!its.length && S.proj === 'same' && (isPg(S.id) || PRODS[S.id].cz.unit === 'cabin')) { var lp = localPlan(); if (lp) its = lp.items; }
    var me = isPg(S.id) ? 'pergola' : PRODS[S.id].cz.unit === 'cabin' ? 'cabin' : ''; return its.filter(function (o) { return o && o.cat !== me; });
  }
  window.mtoOpenProposal = function (id, cfg, pin, row) {   // 246: row = one of my saved designs (its proposal updates that design)   // My account → Proposals → Open: the product page with those choices, then the proposal
    if (!PRODS[id]) return toast('This design is not on the store now'); try { openProduct(id); } catch (e) { return; }
    var n = 0; (function w() { if (!S || S.id !== id || !S.pdp) { if (n++ < 80) return setTimeout(w, 100); return; }
      if (row && row.id) { dsApply(row); S.proj = 'same'; draw(); return window.mtoProposal(true); }
      Object.keys(cfg || {}).forEach(function (k) { if (cfg[k] !== undefined && k !== 'layout' && k[0] !== '_') S.o[k] = k === 'addons' ? arr(cfg[k]).slice() : k === 'groups' ? Object.assign({}, cfg[k]) : cfg[k]; });
      if (/^\d{6}$/.test(pin || '')) S.o.pin = pin; S.proj = 'same'; draw(); window.mtoProposal(true); })();
  };
  function propCss() {
    if (document.getElementById('ppCss')) return; var st = document.createElement('style'); st.id = 'ppCss';
    st.textContent = '.pp-ov{position:fixed;inset:0;z-index:320;background:#F7F3EC;display:none;flex-direction:column}.pp-ov.open{display:flex}body.pp-on{overflow:hidden}body.pp-on .near-pill,body.pp-on #wachat,body.pp-on .wa-fab{display:none!important}' +
      '.pp-hd{display:flex;align-items:center;gap:10px;padding:10px 16px;background:#fff;border-bottom:1px solid #E7DFD3}.pp-hd b{flex:1;font-size:15px}.pp-hd button{border:1px solid #ddd;background:#fff;border-radius:999px;padding:7px 12px;font:600 12px inherit;font-family:inherit;cursor:pointer}' +
      '.pp-bd{flex:1;overflow:auto;padding:18px 16px 120px}.pp-w{max-width:1080px;margin:0 auto}.pp-s{background:#fff;border:1px solid #E7DFD3;border-radius:16px;padding:18px 20px;margin:0 0 14px}.pp-s h2{font-size:19px;margin:0 0 4px}.pp-s .sub{font-size:13px;color:#7A7268;margin:0 0 12px}' +
      '.pp-top h1{font-size:26px;margin:0 0 2px}.pp-top .meta{font-size:12.5px;color:#7A7268}.pp-pics{display:grid;grid-template-columns:1.25fr 1fr;gap:12px;margin-top:12px}.pp-pics figure{margin:0;border-radius:12px;overflow:hidden;background:#EEF0EA;position:relative}.pp-pics img{width:100%;height:100%;max-height:420px;object-fit:cover;display:block}.pp-pics figcaption{position:absolute;left:10px;bottom:10px;background:rgba(255,255,255,.94);border-radius:8px;padding:5px 9px;font-size:12px;font-weight:600}' +
      '.pp-dws{display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:12px;align-items:start}.pp-dw{margin:0;border:1px solid #EFE7DA;border-radius:12px;padding:10px;background:#FFFDF9}.pp-dw svg{width:100%;height:auto;max-height:360px;display:block;font-family:inherit}.pp-dw figcaption{font-size:12px;color:#5d574e;font-weight:600;margin-top:6px}.pp-note{font-size:12px;color:#8A8278;margin:8px 0 0}' +
      '.pp-spec{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 26px}.pp-spec h3{grid-column:1/-1;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#C26445;margin:14px 0 4px}.pp-spec div{display:flex;justify-content:space-between;gap:14px;padding:8px 0;border-bottom:1px solid #F0EAE1;font-size:13.5px}.pp-spec span{color:#7A7268}.pp-spec b{font-weight:600;text-align:right}' +
      '.pp-price .mto-sum{background:#2E2E2E;color:#fff;border-radius:14px;padding:14px 16px}.pp-price .mto-sum .rw span{color:#F2EDE6}.pp-parts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.pp-part{display:flex;gap:10px;border:1px solid #EFE7DA;border-radius:12px;padding:8px;align-items:center}.pp-part img,.pp-part i{width:64px;height:64px;border-radius:9px;object-fit:cover;flex:none;background:#F2ECE2;display:flex;align-items:center;justify-content:center;font-style:normal;font-weight:700;color:#B5A894}.pp-part b{display:block;font-size:13.5px}.pp-part small{display:block;font-size:12px;color:#6A6258;line-height:1.4}.pp-part em{font-style:normal;font-size:11.5px;font-weight:700;color:#C26445}' +
      '.pp-tech{width:100%;border-collapse:collapse;font-size:13px}.pp-tech th,.pp-tech td{text-align:left;padding:8px 10px;border-bottom:1px solid #F0EAE1;vertical-align:top}.pp-tech th{font-size:11px;color:#8A8278;text-transform:uppercase;letter-spacing:.06em}.pp-tech td:last-child{font-weight:700;white-space:nowrap}' +
      '.pp-ar details{border:1px solid #EFE7DA;border-radius:12px;padding:10px 12px;margin:0 0 8px}.pp-ar summary{cursor:pointer;font-weight:600;font-size:13.5px}.pp-ar p{font-size:12.5px;color:#6A6258;margin:6px 0 0}' +
      '.pp-terms{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.pp-terms div{background:#F7F3EC;border-radius:12px;padding:12px}.pp-terms b{display:block;font-size:20px}.pp-terms small{font-size:12px;color:#6A6258}' +
      '.pp-steps{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;counter-reset:s}.pp-steps div{border:1px solid #EFE7DA;border-radius:12px;padding:10px;font-size:12.5px;color:#5d574e}.pp-steps b{display:block;font-size:13px;color:#2E2E2E}.pp-steps b:before{counter-increment:s;content:counter(s);display:inline-flex;width:20px;height:20px;border-radius:50%;background:#C26445;color:#fff;font-size:11px;align-items:center;justify-content:center;margin-right:6px}' +
      '.pp-faq details{border-bottom:1px solid #F0EAE1;padding:10px 0}.pp-faq summary{cursor:pointer;font-weight:600;font-size:14px}.pp-faq p{font-size:13px;color:#5d574e;margin:6px 0 0}' +
      '.pp-inst{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:6px 0 10px}.pp-inst button{border:1.5px solid #E2D6C4;background:#fff;border-radius:12px;padding:12px;text-align:left;font:inherit;cursor:pointer;color:#2E2E2E}.pp-inst button.on{border-color:#C26445;background:#FFF8F2}.pp-inst b{display:block;font-size:14px}.pp-inst small{display:block;font-size:12px;color:#6A6258;margin-top:3px}' +
      '.pp-cta{display:flex;flex-wrap:wrap;gap:10px;align-items:center}.pp-cta .mto-go{flex:1 1 220px;margin:0}.pp-more{flex:1 1 220px;border:1.5px solid #C26445;background:#FFF8F2;color:#8a3a1f;border-radius:12px;padding:13px;font:700 14px inherit;font-family:inherit;cursor:pointer}.pp-mail{flex-basis:100%;font-size:12.5px;color:#6A6258;margin:2px 0 0}' +
      '.pp-bar{position:fixed;left:0;right:0;bottom:0;z-index:321;background:#fff;border-top:1px solid #E7DFD3;padding:10px 16px;display:none}.pp-ov.open~.pp-bar,.pp-bar.open{display:block}.pp-bar .in{max-width:1080px;margin:0 auto;display:flex;gap:12px;align-items:center}.pp-bar .t{flex:1;font-size:12.5px;color:#6A6258}.pp-bar .t b{display:block;font-size:19px;color:#2E2E2E}.pp-bar button{border:0;border-radius:10px;background:#C26445;color:#fff;padding:12px 20px;font:700 14px inherit;font-family:inherit;cursor:pointer}.pp-bar button:disabled{opacity:.5}' +
      '.pg-rate{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 8px;margin:2px 0 10px}.pg-rate span{font-size:12.5px;color:#7A7268}.pg-rate b{font-size:22px}.pg-rate small{font-size:13px;font-weight:600;color:#7A7268}.pg-rate em{flex-basis:100%;font-style:normal;font-size:12px;color:#8A8278}' +
      '.pg-next{margin:0;padding:0 0 0 18px;font-size:13px;color:#5d574e;line-height:1.7}.pg-next b{color:#2E2E2E}.pg-again{margin-top:10px;width:100%;border:1.5px solid #C26445;background:#FFF8F2;color:#8a3a1f;border-radius:10px;padding:10px;font:700 13px inherit;font-family:inherit;cursor:pointer}' +
      '.pp-ask{border:2px solid #C26445;border-radius:14px;padding:14px;background:#FFF8F2;margin:4px 0 10px}.pp-ask b{font-size:15px}.pp-ask p{font-size:12.5px;color:#6A6258;margin:6px 0 10px}.pp-ask button{display:block;width:100%;text-align:left;border:1px solid #E2D6C4;background:#fff;border-radius:10px;padding:10px 12px;margin:0 0 8px;font:700 13.5px inherit;font-family:inherit;cursor:pointer;color:#2E2E2E}.pp-ask small{display:block;font-weight:500;font-size:12px;color:#7A7268}' +
      '.pp-pics.one{grid-template-columns:1fr}.pp-dws.one{grid-template-columns:minmax(0,680px)}.cu-st img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}.tr-noimg .tr-c div{padding:14px}.pdp-mto .mto-desc .trustrow{flex-wrap:wrap;overflow:visible}.pdp-mto .mto-desc .chips{flex-wrap:wrap}' +
      '@media(max-width:760px){.pp-pics,.pp-dws,.pp-spec,.pp-parts,.pp-terms,.pp-inst{grid-template-columns:1fr}.pp-steps{grid-template-columns:1fr 1fr}.pp-top h1{font-size:21px}.pp-s{padding:14px}.pp-bd{padding:12px 10px 120px}}';
    document.head.appendChild(st);
  }
  window.mtoProposal = function (on) {
    if (on && cbParkStop()) return;   /* 398 */
    var ov = document.getElementById('mtoProp'), bar = document.getElementById('ppBar');
    if (on === false) { if (ov && ov.classList.contains('open')) { ov.classList.remove('open'); if (bar) bar.classList.remove('open'); document.body.classList.remove('pp-on'); if (S) { S.prop = false; try { draw(); } catch (e) {} } } return; }
    if (!S || !PRODS[S.id] || !isProp(S.id)) return; propCss(); if (PRODS[S.id].cz.unit === 'cabin') { try { var sn = window.Cabin3D && window.Cabin3D.snapshot(); if (sn) S.snap = sn; } catch (e) {} } try { window.cuOpen(false); } catch (e) {} try { if (S.studio) window.cbStudio(null); } catch (e) {}
    if (!ov) { ov = document.createElement('div'); ov.id = 'mtoProp'; ov.className = 'pp-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); document.body.appendChild(ov);
      ov.addEventListener('input', onInput); ov.addEventListener('change', onChange); ov.addEventListener('click', propClick);
      bar = document.createElement('div'); bar.id = 'ppBar'; bar.className = 'pp-bar'; document.body.appendChild(bar); bar.addEventListener('click', propClick); }
    S.prop = true; S.prop0 = true; S.propAdded = false; var x = PRODS[S.id];
    ov.setAttribute('aria-label', 'Your proposal — ' + x.n); ov.innerHTML = propHTML();
    ov.classList.add('open'); bar.classList.add('open'); document.body.classList.add('pp-on'); var bd = ov.querySelector('.pp-bd'); if (bd) bd.scrollTop = 0;
    paint(); propSave();
    try { if (window.otrack) otrack('view_proposal', { sku: S.id }); } catch (e) {}
  };
  function propHTML() {
    if (!isPg(S.id)) return propGen();
    var x = PRODS[S.id], m = x.cz, o = S.o, q = pgOpts(), sp = pgSpec(S.id, q), nm = short(x.n), today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    var mats = arr(m.materials).filter(function (y) { return y.name; }), mat = mats.filter(function (y) { return y.name === o.material; })[0] || mats[0];
    var row = function (a, b) { return b ? '<div><span>' + esc(a) + '</span><b>' + esc(b) + '</b></div>' : ''; }, specOf = function (re) { var s = arr(m.specs).filter(function (z) { return re.test(z.label); })[0]; return s ? s.value : ''; };
    var grpVal = function (g) { return String((o.groups || {})[g.name] || (arr(g.options)[0] || {}).name || '').split(' (')[0]; }, others = arr(m.groups).filter(function (g) { return g.name && arr(g.options).length && !/roof|cover|height|layout/i.test(g.name); });
    var h = '<div class="pp-hd"><button type="button" data-pp="back">← Change in 3D</button><b>Your proposal · ' + esc(nm) + '</b><button type="button" data-pp="close" aria-label="Close">✕</button></div><div class="pp-bd"><div class="pp-w">';
    // 1. the design
    h += '<section class="pp-s pp-top"><h1>' + esc(nm) + '</h1><div class="meta">' + esc(sp.L + ' × ' + sp.W + ' ft · ' + q.height + ' clear · ' + (o.colour || '') + (mat && mats.length > 1 ? ' ' + mat.name : '')) + ' · ' + esc(today) + ' · SKU ' + esc(S.id) + ' · outrr in-house design</div>' +
      '<div class="pp-pics">' + (S.snap ? '<figure><img src="' + S.snap + '" alt="Your pergola in 3D"><figcaption>Your design (3D)</figcaption></figure>' : '') + '<figure><img src="' + esc(refPhoto(x)) + '" alt="' + esc(x.alt || nm) + '"><figcaption>' + esc(nm) + ' (reference photo, for the look)</figcaption></figure></div></section>';
    // 2. drawings
    h += '<section class="pp-s"><h2>Plan &amp; elevations</h2><p class="sub">Your size, in feet. The maker sends the full working drawing for your approval before making starts.</p><div class="pp-dws">' + pgDrawings(S.id, q) + '</div><p class="pp-note">Indicative drawing — post positions and member sizes are confirmed on the approval drawing after a site check.</p></section>';
    // 3. specifications — the one list
    h += '<section class="pp-s"><h2>Specifications</h2><p class="sub">Everything you chose, in one place</p><div class="pp-spec"><h3>Design</h3>' + row('Design', nm) + row('SKU', S.id) + row('Designed by', 'outrr (in-house design)') + row('Made by', 'A verified outrr factory partner') +
      '<h3>Size</h3>' + row('Length × width', ftin(sp.L) + ' × ' + ftin(sp.W)) + row('Area covered', Math.round(sp.L * sp.W) + ' sq ft') + row('Clear height', String(q.height)) + row('Layout', String(q.layout || 'Free-standing').split(' (')[0]) +
      '<h3>Frame &amp; roof</h3>' + row((m.labels && m.labels.material) || 'Finish', mat && mat.name) + row((m.labels && m.labels.colour) || 'Colour', o.colour) + row('Roof covering', String(q.cover || 'Open').split(' (')[0]) + row('Roof', specOf(/^roof$/i)) + row('Posts', sp.posts + ' × ' + sp.post + ' mm MS SHS') +
      others.map(function (g) { return row(g.name, grpVal(g)); }).join('') + row('Add-ons', arr(o.addons).length ? o.addons.join(', ') : 'None') +
      '<h3>Build &amp; service</h3>' + row('Structure', specOf(/structure/i)) + row('Lighting', specOf(/light/i)) + row('Fixing', specOf(/fixing/i)) + row('Made in', (daysTxt(m.make_days) || '15–25 days') + ' after you approve the drawing') + row('Warranty', '10 years on the steel frame') + row('Installation', 'Your choice below — outrr installer or install yourself') + '</div></section>';
    // 4. price
    h += '<section class="pp-s pp-price"><h2>Price</h2><p class="sub">Incl. GST · delivery and installation for your pincode (enter it below)</p><div class="mto-sum lt" id="mtoSum"></div></section>' + lookProp();
    // 5. what goes into it + 6. technical specifications
    var parts = pgParts(S.id, q, m, sp);
    h += '<section class="pp-s"><h2>What goes into it</h2><p class="sub">Every part of your ' + esc(nm.toLowerCase()) + ', for this size</p><div class="pp-parts">' + parts.map(function (p) { return '<div class="pp-part">' + (p.img ? '<img src="' + esc(p.img) + '" alt="" loading="lazy">' : '<i>' + esc(p.name.charAt(0)) + '</i>') + '<div><b>' + esc(p.name) + (p.num ? ' <em>' + esc(p.num) + '</em>' : '') + '</b><small>' + esc(p.spec) + '</small></div></div>'; }).join('') + '</div></section>';
    var tech = [['Posts', sp.post + ' × ' + sp.post + ' mm MS square hollow section', sp.posts + ' nos × ' + ftin(sp.H)], ['Main beams', sp.beam[0] + ' × ' + sp.beam[1] + ' mm MS RHS', sp.rows.length * 2 + ' runs'],
      [sp.roof === 'louvre' ? 'Louvres' : 'Rafters', sp.raf[0] + ' × ' + sp.raf[1] + ' mm at ~' + sp.gap + ' mm centres', '~' + sp.nRaf + ' nos'], ['Overhang', 'Beyond the posts', ftin(sp.over) + ' / ' + ftin(sp.bover)],
      ['Clear height', 'Floor to underside of the beams', String(q.height)], ['Overall size', 'Roof outline (with overhang)', ftin(sp.L + 2 * sp.over) + ' × ' + ftin(sp.W + 2 * sp.bover)],
      ['Finish', 'Zinc primer + powder coat (oven-baked)', o.colour || ''], ['Fixing', specOf(/fixing/i) || 'Base plates + chemical anchors', sp.posts + ' sets'], ['Wind', 'Designed for Delhi NCR wind loads', '']];
    h += '<section class="pp-s"><h2>Technical specifications</h2><p class="sub">The numbers for your ' + esc(sp.L + ' × ' + sp.W) + ' ft pergola</p><table class="pp-tech"><tr><th>Part</th><th>Specification</th><th>Qty / size</th></tr>' + tech.map(function (t) { return '<tr><td>' + esc(t[0]) + '</td><td>' + esc(t[1]) + '</td><td>' + esc(t[2]) + '</td></tr>'; }).join('') + '</table></section>';
    // 7. things around it (15)
    var ar = aroundList();
    if (ar.length) h += '<section class="pp-s pp-ar"><h2>Around it — ' + ar.length + ' more thing' + (ar.length > 1 ? 's' : '') + '</h2><p class="sub">From your plan. Pick their designs and add them to the cart from the planner.</p>' + ar.map(function (it, i) { var c = (AR.m && AR.m.cat && AR.m.cat(it.cat)) || {}; return '<details' + (ar.length === 1 ? ' open' : '') + '><summary>' + (c.e || '•') + ' ' + esc(it.label || c.t || it.cat) + ' · ' + esc((+it.w || '') + (it.d ? ' × ' + it.d : '') + ' ft') + '</summary><p>' + esc((c.t || it.cat) + (it.h ? ' · ' + it.h + ' ft high' : '') + (it.pick && PRODS[it.pick] ? ' · ' + short(PRODS[it.pick].n) : ' · design not picked yet')) + '</p></details>'; }).join('') + '<button type="button" class="pp-more" data-pp="plan">🗺️ Open the plan — choose their designs →</button></section>';
    // 8. payment terms + 9. how it's made
    h += '<section class="pp-s"><h2>Payment terms</h2><p class="sub">Secure online payment — UPI, cards, netbanking</p><div class="pp-terms"><div><b>' + PCT + '%</b><small>Now, with the order — size and options locked</small></div><div><b>' + (100 - PCT) + '%</b><small>Before dispatch, when it is ready (we email the link)</small></div><div><b>With balance</b><small>Delivery + installation, paid with the balance</small></div></div><p class="pp-note"><b>Orders ' + fullTxt() + '</b> (all Made to Order in the order, with delivery and installation) <b>are paid 100% when you order</b> — nothing to pay later. Made for you: it can’t be cancelled once making starts. A defect or damage in delivery / fitting is ours to fix.</p></section>';
    h += '<section class="pp-s"><h2>How your order is made</h2><p class="sub">You see and approve everything before making starts</p><div class="pp-steps"><div><b>Order</b>Pay ' + PCT + '% (100% ' + fullTxt() + '), choices locked</div><div><b>Drawing</b>Site check + drawing to approve</div><div><b>Making</b>' + esc(daysTxt(m.make_days) || '15–25 days') + ' in the factory</div><div><b>Balance</b>Pay the rest, then dispatch</div><div><b>Install</b>Our installer in ~2 days — or by you</div></div></section>';
    // 10. questions
    var faqs = arr(m.faqs).concat([{ q: 'When do I pay the rest?', a: 'You pay ' + PCT + '% now. The rest is paid when it is ready, before dispatch: we email you the link. Orders with Made to Order ' + fullTxt() + ' (with delivery and installation) are paid in full when you order.' }, { q: 'Can I install it myself?', a: 'Yes. Every part comes pre-drilled and numbered with an assembly guide and all bolts, base plates and anchors. You need 2–3 people, a drill and a ladder; we recommend our installer for terraces above the 2nd floor.' }, { q: 'Can I cancel or return it?', a: 'It is made for you, so it can’t be cancelled once production starts or returned for a change of mind. A defect or damage in delivery is fixed by us.' }]);
    h += '<section class="pp-s pp-faq"><h2>Questions</h2>' + faqs.map(function (f) { return '<details><summary>' + esc(f.q) + '</summary><p>' + esc(f.a) + '</p></details>'; }).join('') + '</section>';
    // 11. delivery + installation (last), note for the maker, add to cart
    h += '<section class="pp-s" id="ppSite"><h2>Delivery &amp; installation</h2><p class="sub">Your pincode prices the delivery and the installation</p>' + pdpTail(x, m, o, true) +
      '<div class="pp-inst"><button type="button" data-pinst="1" class="' + (o.install ? 'on' : '') + '"><b>' + (o.install ? '● ' : '○ ') + 'Installed by outrr</b><small>By your nearest verified outrr installer, in about 2 days · <span id="mtoInstTxt"></span></small></button>' +
      '<button type="button" data-pinst="0" class="' + (!o.install ? 'on' : '') + '"><b>' + (!o.install ? '● ' : '○ ') + 'Install it yourself</b><small>Assembly guide + all hardware (bolts, base plates, anchors) in the package. Every part pre-drilled and numbered.</small></button></div>' +
      '<div class="pp-cta" id="ppCta"></div></section>';
    return h + '</div></div>';
  }
  function propCta(q, noSave) {
    var el = document.getElementById('ppCta'), bar = document.getElementById('ppBar'); if (!el || !S) return; var x = PRODS[S.id], o = S.o;
    var cab = x.cz.unit === 'cabin', closed = x.oo === false, needPin = q && q.ok && (cab ? !(q.install && q.install.available) : q.delivery && q.delivery.fee == null), noInst = q && q.ok && o.install && q.install && !q.install.available && /^\d{6}$/.test(o.pin || ''), needOk = !o.drawing && !o.size_ok && x.cz.drawing !== 'always';
    var off = !(q && q.ok) || closed || needPin || noInst || needOk || (o.install && !/^\d{6}$/.test(o.pin || ''));
    var lab = S.propAdded ? '✓ In your cart — view cart' : closed ? 'Orders open soon' : !(q && q.ok) ? (q && q.error) || 'Choose your size' : needPin || (o.install && !/^\d{6}$/.test(o.pin || '')) ? 'Enter your pincode' : noInst ? 'Installation not available here — pick “Install it yourself”' : needOk ? 'Confirm your size above' : (S.editK ? 'Update cart' : 'Add to cart') + ' · pay ' + rs(q.pay_now) + ' now';
    el.innerHTML = '<button type="button" class="mto-go" data-pp="cart"' + (off && !S.propAdded ? ' disabled' : '') + '>' + esc(lab) + '</button><button type="button" class="pp-more" data-pp="plan">+ Add more elements to your space</button>' +
      '<p class="pp-mail">' + (S.propNo ? '<b>Proposal ' + esc(S.propNo) + '</b> — ' : '') + 'We email you this proposal, and it stays saved in <b>My account → Proposals</b>' + (S.propMail ? ' (sent to ' + esc(S.propMail) + ')' : '') + '.</p>';
    if (!noSave && q && q.ok) propSave();
    if (bar) bar.innerHTML = '<div class="in"><div class="t">' + (q && q.ok ? 'Total incl. GST<b>' + rs(q.total) + '</b>' : 'Your pergola') + '</div><button type="button" data-pp="' + (S.propAdded ? 'cart' : off ? 'site' : 'cart') + '"' + (closed && !S.propAdded ? ' disabled' : '') + '>' + (S.propAdded ? 'View cart' : closed ? 'Orders open soon' : off ? 'Delivery & installation ↓' : 'Add to cart') + '</button></div>';
  }
  function propClick(e) {
    var t = e.target.closest('[data-pp],[data-pinst]'); if (!t) return onClick(e); var a = t.getAttribute('data-pp');
    if (t.hasAttribute('data-pinst')) { S.o.install = t.getAttribute('data-pinst') === '1'; var bs = document.querySelectorAll('#mtoProp [data-pinst]'); [].forEach.call(bs, function (b) { var on = b.getAttribute('data-pinst') === (S.o.install ? '1' : '0'); b.classList.toggle('on', on); var bb = b.querySelector('b'); if (bb) bb.textContent = (on ? '● ' : '○ ') + bb.textContent.replace(/^[●○] /, ''); }); return paint(); }
    if (a === 'close') { window.mtoProposal(false); return; }
    if (a === 'back') { window.mtoProposal(false); return isPg(S.id) ? window.pg3Open(true) : PRODS[S.id].cz.unit === 'cabin' ? window.cbStudio(true) : window.cuOpen(true); }
    if (a === 'plan') { window.mtoProposal(false); return window.mtoPlanFrom(); }
    if (a === 'site') { var st = document.getElementById('ppSite'); if (st) st.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (a === 'cart') { if (S.propAdded) { window.mtoProposal(false); try { openCart(); } catch (er) {} return; }
      var before = MC.length, k0 = S.editK; addM(false); if (MC.length > before || (k0 && !S.editK)) { S.propAdded = true; propSave({ carted: true }); } return paint(); }
  }
  // saved to the account + emailed (197): one proposal per configuration; the same choices again update it
  async function authRpc(fn, args) {
    var t = window.acToken && await window.acToken(); if (!t) return null; var A = window.OUTRR_SUPA || {};
    var r = await fetch(A.url + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: A.anon, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify(args || {}) });
    return r.ok ? r.text().then(function (x) { return x ? JSON.parse(x) : true; }) : null;   // 242: void functions (plan_delete) answer with no body
  }
  var propT = null;
  function propSave(extra) {
    if (!S || !S.prop || !(window.acToken)) return; clearTimeout(propT);
    var key = S.id + JSON.stringify(cfgOf(S.o)) + JSON.stringify(lookSave()) + (S.o.pin || '') + JSON.stringify(extra || {}); if (key === S.propKey) return;
    propT = setTimeout(async function () { try {
      var b = propBody(), q = b._q; delete b._q;
      if (!S.did && dsIn()) { var b0 = Object.assign({}, b); delete b0.pin; var r0 = await authRpc('design_save', { p_id: null, p: b0 }); if (r0 && r0.id) { S.did = r0.id; S.dname = r0.name; } }
      b.design_id = S.did || null;   // 246: the saved design moves to stage Proposal
      var r = await authRpc('proposal_save', { p: Object.assign(b, extra || {}) });
      S.propKey = key; if (r && r.stage) { S.dstage = r.stage; czSave(); } if (r && r.no) { S.propNo = r.no; S.propMail = r.email || ''; propCta(q, true); }
    } catch (e) {} }, extra ? 0 : 1800);
  }
  function propBody() {   // what a saved design / proposal holds (246: also the customiser's autosave)
      var x = PRODS[S.id], o = S.o, q = priceR(S.id, x.cz, o, PCT), sp = isPg(S.id) ? pgSpec(S.id, pgOpts()) : null, ar = aroundList();
      var pg = isPg(S.id), szT = pg ? sp.L + ' × ' + sp.W + ' ft' : sizeTxt(x.cz, o), cfg = cfgOf(o);
      if (S.wz && x.cz.unit === 'cabin') cfg._wz = JSON.parse(JSON.stringify(S.wz)); if (lookArr().length) cfg._look = lookSave();   // 299: Complete the look pieces (with their size / side) go with the design
      return { _q: q, sku: S.id, name: short(x.n) + (szT ? ' · ' + szT : ''), cfg: cfg, pin: o.pin || '',
        summary: pg ? { size: szT, area: Math.round(sp.L * sp.W), height: pgOpts().height, finish: o.material, colour: o.colour, cover: String(pgOpts().cover || '').split(' (')[0], layout: String(pgOpts().layout || '').split(' (')[0], addons: arr(o.addons), posts: sp.posts }
          : { size: szT, finish: x.cz.unit === 'cabin' ? '' : o.material, colour: o.colour, addons: arr(o.addons), options: Object.keys(o.groups || {}).map(function (k) { return k + ': ' + String(o.groups[k]).split(' (')[0]; }) },
        price: q && q.ok ? { total: Math.round(q.total), pay_now: Math.round(q.pay_now), later: Math.round(q.before_dispatch || 0), install: !!o.install } : null,
        around: ar.slice(0, 30).map(function (it) { return { cat: it.cat, label: it.label || '', w: it.w, d: it.d, h: it.h || null, pick: it.pick || null }; }) };
  }

  // ------------------------------------------------------------ 198: every outrr make + install design (not furniture / sculptures) — same as pergolas:
  // product page = title, description + tags, one "Customise & check price" button with the starting rate; customiser (photo + options) → proposal.
  var CU = { open: false };
  function cuBtn() { p3Css(); propCss(); var x = PRODS[S.id], cab = x.cz.unit === 'cabin';
    return '<button type="button" class="pp-go" data-act="' + (cab ? 'cab' : 'cu') + '">Customise &amp; check price</button>'; }
  function unitWord(m) { if (m.pcs) return ''; return m.unit === 'length' ? 'running ft' : m.unit === 'area' || m.unit === 'face' ? 'sq ft' : ''; }
  function propInfo(x, m, btn) {   // the card: the starting rate (public), the Customise button, what happens next
    propCss(); var mats = arr(m.materials).filter(function (y) { return y.name; }), uw = unitWord(m), line = '';
    if (uw) { var lo = Math.min.apply(null, mats.map(function (y) { return +y.rate || Infinity; })); if (isFinite(lo) && lo > 0) line = '<div class="pg-rate"><span>Starts at</span><b>' + rs(lo) + ' <small>/ ' + uw + '</small></b><em>incl. GST · ' + esc((mats.filter(function (y) { return +y.rate === lo; })[0] || {}).name || '') + '</em></div>'; }
    else if (m.pcs && +PRODS[S.id].p > 0) line = '<div class="pg-rate"><span>Starts at</span><b>' + rs(+PRODS[S.id].p) + '</b><em>incl. GST · smallest size, one piece</em></div>';
    else if (m.unit === 'fixed') { var best = Infinity; arr(m.sizes).forEach(function (z) { mats.slice(0, 6).forEach(function (mt) { var v = fixedAt(m, mt, z); if (+v > 0 && v < best) best = v; }); }); if (isFinite(best)) line = '<div class="pg-rate"><span>Starts at</span><b>' + rs(best) + '</b><em>incl. GST · ' + esc((arr(m.sizes)[0] || {}).label || 'smallest size') + '</em></div>'; }
    var cab = m.unit === 'cabin', inst = m.install && m.install.offered;
    return '<ol class="pg-next"><li><b>Customise' + (cab || isPg(S.id) ? ' in 3D' : '') + '</b> — ' + (cab ? 'size, doors, rooms, roof and finishes' : isPg(S.id) ? 'size, finish, colour, roof, height, layout and add-ons' : 'size, finish, colour and options') + '</li><li><b>Get your proposal</b> — price, drawings with sizes, specifications</li><li><b>Add to cart</b> — pay ' + PCT + '% now, the rest before dispatch' + (inst ? (m.install.required ? ' · installed by outrr' : ' · installed by outrr or by you') : '') + '</li></ol>' +
      (btn || '') + (S.prop0 ? '<button type="button" class="pg-again" onclick="mtoProposal(true)">See your proposal →</button>' : '');
  }
  window.mtoRateHTML = function (id) {   // the price line of an outrr design: "Starts at ₹X / sq ft" (never a made-up total)
    var x = PRODS[id]; if (!x || !x.cz || !isProp(id)) return null; var m = x.cz, uw = unitWord(m), mats = arr(m.materials).filter(function (y) { return y.name; }), v = 0;
    if (m.unit === 'cabin') v = +x.p || 0;
    else if (uw) { var r = mats.map(function (y) { return +y.rate || 0; }).filter(Boolean); v = r.length ? Math.min.apply(null, r) : 0; }
    else { var best = Infinity; arr(m.sizes).forEach(function (z) { mats.slice(0, 6).forEach(function (mt) { var a = fixedAt(m, mt, z); if (+a > 0 && a < best) best = a; }); }); v = isFinite(best) ? best : +x.p || 0; }
    return v ? '<span class="mfrom">Starts at</span> ' + rs(v) + (uw && m.unit !== 'cabin' ? '<span class="mrplab">/ ' + uw + '</span>' : '') : '';
  };
  window.mtoPdpPrice = function (id, el, br) { var h = window.mtoRateHTML(id); if (h == null) return false; el.innerHTML = h; if (br) br.innerHTML = '';
    var tl = document.querySelector('#pdp .taxline'); if (tl) { tl.style.display = ''; tl.textContent = 'Incl. GST · your exact price comes on the proposal after you customise'; } return true; };
  function sizeTxt(m, o) {
    var u = m.unit; if (u === 'cabin') return o.layout ? fLW(o.layout.L, o.layout.W) : '';
    if (u === 'area') return num(o.l) && num(o.w) ? (m.round ? o.l + ' ft across' : o.l + ' × ' + o.w + ' ft') + (m.hr && num(o.h) ? ', ' + o.h + ' ft high' : '') + (num(o.pcs) > 1 ? ' · ' + o.pcs + ' pieces' : '') : '';
    if (u === 'face') return num(o.w) ? o.w + (num(o.h) ? ' × ' + o.h : '') + ' ft' + (num(o.h) ? '' : ' wide') : '';
    if (u === 'length') return num(o.l) ? o.l + ' running ft' + (num(o.h) ? ', ' + o.h + ' ft high' : '') : '';
    if (u === 'seat') return o.n ? o.n + ' seats' : ''; return o.size || '';
  }
  function optForm(x, m, o, part) {   // the design's choices (same fields as the old product-page form) — prices only when signed in; 294: part = size | look | extras (one studio stage)
    var P = function (k) { return !part || part === k; }, u = m.unit, uw = UW(u), np = !mtoOk(), f = [], hOpts = isScr(S && S.id) ? arr(m.h && m.h.options).map(num).filter(Boolean) : [], mats = arr(m.materials).filter(function (y) { return String(y.name || '').trim(); }), mat = mats.filter(function (y) { return y.name === o.material; })[0] || mats[0];
    if (!P('size')) {}
    else if (u === 'seat') { var sv = []; for (var i = seatLo(m); i <= seatLo(m) + 10; i++) sv.push([i, i + ' seats']); f.push(selC('data-pick="n"', sv, o.n, 'Seats')); }
    else if (u === 'fixed') f.push(selC('data-pick="size"', [['', 'Choose a size']].concat(arr(m.sizes).map(function (z) { return [z.label, z.label + (np ? '' : ' — ' + rs(fixedAt(m, mat, z)))]; })), o.size, 'Size'));
    else {
      if (u === 'area' || u === 'length') f.push('<div class="cu-szr"><span>' + (m.round ? 'Size across' : 'Length') + '</span>' + szcHtml('data-custep', 'l', num(o.l) || 0, { mode: 'set', min: 0.25 }) + '<input data-k="l" value="' + esc(o.l) + '" style="display:none"></div>');
      if ((u === 'area' && !m.round) || u === 'face') f.push('<div class="cu-szr"><span>' + (m.panels ? 'Running length' : 'Width') + '</span>' + szcHtml('data-custep', 'w', num(o.w) || 0, { mode: 'set', min: 0.25 }) + '<input data-k="w" value="' + esc(o.w) + '" style="display:none"></div>');
      if (u === 'face' && m.panels) { var pn0 = panels(m, o.w); f.push('<p class="pg3-note cu-mods" style="grid-column:1/-1;margin:0">' + (pn0 ? esc(num(o.w) + ' ft = ' + panelsText(pn0)) + (pn0.width > num(o.w) ? ' — made ' + pn0.width + ' ft' : '') : 'Made in ' + panelSizes(m).join(' / ') + ' ft panels') + '</p>'); }   // 300
      if (u === 'area' && m.hr) f.push('<div class="cu-szr"><span>' + 'Height' + '</span>' + szcHtml('data-custep', 'h', num(o.h) || 0, { mode: 'set', min: 0.25 }) + '<input data-k="h" value="' + esc(o.h) + '" style="display:none"></div>');   // 204
      if (hOpts.length) { var hc = CU.hc || (num(o.h) && hOpts.indexOf(num(o.h)) < 0);   // 300: the design's heights as chips + Custom (any height, priced per sq ft)
        f.push('<div class="mto-pk" style="grid-column:1/-1"><span>Height</span><div class="cu-hch">' + hOpts.map(function (h) { return '<button type="button" data-cuh="' + h + '" class="' + (!hc && num(o.h) === h ? 'on' : '') + '">' + h + ' ft</button>'; }).join('') + '<button type="button" data-cuh="c" class="' + (hc ? 'on' : '') + '">Custom</button></div>' +
          (hc ? '<input inputmode="decimal" data-k="h" value="' + esc(o.h) + '" placeholder="Height in ft" style="margin-top:8px">' : '') + '</div>'); }
      else if (u === 'face') f.push('<div class="cu-szr"><span>' + 'Height' + '</span>' + szcHtml('data-custep', 'h', num(o.h) || 0, { mode: 'set', min: 0.25 }) + '<input data-k="h" value="' + esc(o.h) + '" style="display:none"></div>');
      if (isScr(S.id) && DS_SOLO && /^MTO-PS-/.test(S.id) && /parapet|boundary/.test(scrPlace(S.id, m, o))) f.push('<div class="mto-pk" style="grid-column:1/-1"><span>Where it goes (to see it)</span><div class="cu-hch">' + [['parapet', 'Terrace parapet'], ['boundary', 'Boundary wall']].map(function (w) { return '<button type="button" data-cuw="' + w[0] + '" class="' + ((CU.where || 'parapet') === w[0] ? 'on' : '') + '">' + w[1] + '</button>'; }).join('') + '</div></div>');   // 300
    }
    if (mats.length > 1 && (P('look') || part === 'fmat' || part === 'frame')) f.push(selC('data-pick="material"', mats.map(function (y) { return [y.name, y.name + (np ? '' : u === 'fixed' ? (+y.rate ? ' (+' + rs(y.rate) + ')' : '') : m.panels || m.pcs ? '' : ' — ' + rs(y.rate) + ' / ' + uw)]; }), mat && mat.name, esc((m.labels && m.labels.material) || 'Finish')));
    if (m.pcs && num(m.pcs.max) > 1 && P('size')) { var pc = num(o.pcs) || 1; f.push('<div class="cu-szr"><span>Pieces</span><button type="button" data-cupcs="-1" aria-label="One less"' + (pc <= 1 ? ' disabled' : '') + '>−</button><b>' + pc + '</b><button type="button" data-cupcs="1" aria-label="One more"' + (pc >= num(m.pcs.max) ? ' disabled' : '') + '>+</button></div>'); }   // 199
    var cols = P('look') || part === 'fcol' || part === 'frame' ? arr(mat && mat.colours) : [];
    var h = f.length ? '<div class="mto-pks">' + f.join('') + '</div>' : '';
    if (cols.length) h += '<div class="lb">' + esc((m.labels && m.labels.colour) || 'Colour') + ' · ' + esc(o.colour || '') + '</div><div class="pg3-ch">' + cols.map(function (c) { var bg = c.hex2 ? 'linear-gradient(135deg,' + c.hex + ' 50%,' + c.hex2 + ' 50%)' : c.hex || (c.img ? 'url(' + c.img + ') center/cover' : '');
      return bg ? '<button type="button" class="pg3-sw' + (c.name === o.colour ? ' on' : '') + '" title="' + esc(c.name) + '" aria-label="' + esc(c.name) + '" data-cuc="' + esc(c.name) + '" style="background:' + bg + '"></button>' : '<button type="button" class="' + (c.name === o.colour ? 'on' : '') + '" data-cuc="' + esc(c.name) + '">' + esc(c.name) + '</button>'; }).join('') + '</div>';
    arr(m.groups).filter(function (g) { return g.name && arr(g.options).length && (part && part.gs ? part.gs.indexOf(g.name) >= 0 : part === 'fcush' ? /cushion/i.test(g.name) : /^f(mat|col)$|^frame$/.test(part || '') ? false : part ? gStage(g) === part : true); }).forEach(function (g) {
      h += '<div class="lb">' + esc(gLabel(g.name)) + '</div><div class="pq-cards cu-gcd">' + arr(g.options).filter(function (y) { return y.name; }).map(function (y) { var pr = [+y.fixed ? (+y.fixed > 0 ? '+' : '−') + rs(Math.abs(y.fixed)) : '', +y.rate ? '+' + rs(y.rate) + '/' + uw : '', +y.rate_p ? '+' + rs(y.rate_p) + '/ft all round' : '', +y.rate_w ? '+' + rs(y.rate_w) + '/ft width' : ''].filter(Boolean).join(' ');
        return '<button type="button" class="' + (y.name === (o.groups || {})[g.name] ? 'on' : '') + '" data-cug="' + esc(g.name) + '" data-v="' + esc(y.name) + '"><b>' + esc(String(y.name).split(' (')[0]) + '</b>' + (/ \(/.test(y.name) || (pr && !np) ? '<small>' + esc([String(y.name).indexOf(' (') > 0 ? String(y.name).slice(String(y.name).indexOf(' (') + 2).replace(/\)$/, '') : '', pr && !np ? pr : ''].filter(Boolean).join(' · ')) + '</small>' : '') + '</button>'; }).join('') + '</div>'; });   /* 390: cards, like the planter */
    var adds = (part && part.gs ? part.adds : P('extras')) ? arr(m.addons).filter(function (a) { return a.name; }) : [];
    if (adds.length) h += '<div class="lb">Add-ons</div><div class="pq-cards cu-gcd">' + adds.map(function (a) { var on = arr(o.addons).indexOf(a.name) >= 0; return '<button type="button" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '" data-cua="' + esc(a.name) + '"><b>' + esc(a.name) + '</b><small>' + (on ? 'Added' : '+ Add') + (!np && +a.price ? ' · ' + rs(a.price) + (a.charge === 'unit' ? '/' + uw : '') : '') + '</small></button>'; }).join('') + '</div>';
    return part ? h : h + '<div id="cuPr"></div>';
  }
  function cuPrice(q) { var el = document.getElementById('cuPr'); if (!el) return; if (!mtoOk()) { el.innerHTML = S && S.lkChild ? '' : '<button type="button" class="ds-lock" data-cu="unlock">🔒 Sign in to see your price</button>'; return; }   /* 390: like the planner */
    var lt = S.lkChild ? 0 : lookTot();
    el.innerHTML = q && q.ok ? '<div class="pg3-pr">' + (lt ? 'Design + look' : 'Your price') + ' <b>' + rs(q.total + lt) + '</b><small>' + (lt ? 'design ' + rs(q.total) + ' · look ' + rs(lt) + ' · ' : '') + 'incl. GST' + (q.install && q.install.amount ? ' and installation' : '') + ' · delivery as per pincode</small></div>' : q && q.error ? '<p class="mto-err" style="margin:14px 0 0">' + esc(q.error) + '</p>' : ''; }
  window.cuOpen = function (on) {
    var ov = document.getElementById('cuOv');
    if (on === false) { if (ov) ov.classList.remove('open'); document.body.classList.remove('pg3-on'); CU.open = false; return; }
    if (!S || !(isProp(S.id) || S.lkChild)) return; p3Css(); propCss();
    if (!ov) { ov = document.createElement('div'); ov.id = 'cuOv'; ov.className = 'pg3-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); document.body.appendChild(ov);
      ov.addEventListener('input', onInput); ov.addEventListener('change', onChange); ov.addEventListener('click', cuClick); }
    var x = PRODS[S.id], m0 = x.cz, o0 = S.o; ov.setAttribute('aria-label', 'Customise ' + x.n);
    if (isBn(S.id) && !o0._bn) { o0._bn = 1; var rs0 = arr(m0.specs).map(function (z) { return /(\d+)\s*seats?\s*=/.exec(z.value || ''); }).filter(Boolean)[0]; if (rs0 && +rs0[1] > num(o0.n)) o0.n = +rs0[1]; }   /* 307: a bench opens at its drawing's seats */
    ['l', 'w', 'h'].forEach(function (k) { if (!num(o0[k]) && m0[k] && num(m0[k].min) && !(k === 'h' && arr(m0.h.options).length)) o0[k] = num(m0[k].min); });
    var sq0 = Math.ceil(Math.sqrt(num(m0.min_size) || 0)); if (sq0 > 0) { if (m0.unit === 'length' && !num(o0.l)) o0.l = num(m0.min_size); if ((m0.unit === 'area' || m0.unit === 'face') && !num(o0.w)) o0.w = sq0; if (m0.unit === 'area' && !num(o0.l)) o0.l = sq0; if (m0.unit === 'face' && !num(o0.h)) o0.h = sq0; }   /* 238: else about the minimum size */   // a size to start from: the price shows at once
    if (isFw(S.id) && !o0._fw) { o0._fw = 1; if (num(o0.w) < 8) o0.w = 8; if (num(o0.h) < 9) o0.h = 9; }   // 296: a feature wall starts at 8 × 9 ft (the smallest billed size is too small to judge)
    if (m0.unit === 'fixed' && !o0.size && arr(m0.sizes).length) o0.size = m0.sizes[0].label;
    if (m0.hr && num(o0.h) == null && num(m0.ht)) o0.h = Math.round(num(m0.ht) * 4) / 4;   // 204: the design's own height to start
    arr(m0.groups).forEach(function (g) { if (g.name && !(o0.groups || {})[g.name] && arr(g.options)[0]) { o0.groups = Object.assign({}, o0.groups); o0.groups[g.name] = g.options[0].name; } });   // 199: first choice of each option group (e.g. No light)
    var lp = S.lkChild && LKP ? PRODS[LKP.S.id] : null; ov.classList.toggle('lk-top', !!(lp && LKP.kind !== 'cu')); if (lp) lookCss();
    ov.innerHTML = dsHeadBar(short(x.n), 'cu', !lp && S.fromPlan == null && cuCat(x, S.id), lp) + (lp ? '<div class="lk-chd">For your <b>' + esc(short(lp.n)) + '</b> — set it up, then <b>Save to my design</b>.</div>' : '') +
      '<div class="pg3-bd"><div class="pg3-st cu-st' + (cuHas3d(x, S.id) ? '' : ' photo nog') + '"><img id="cuImg" alt="">' + (cuHas3d(x, S.id) ? '' : '<button type="button" class="cu-gn" data-cugi="-1" aria-label="Previous picture">‹</button><button type="button" class="cu-gn r" data-cugi="1" aria-label="Next picture">›</button><span class="cu-gc" id="cuGc"></span>') + (cuHas3d(x, S.id) ? '<div id="cu3d" class="cu3d"></div><div class="cu-vw"><button type="button" data-cuv="3d" class="on">3D</button>' + (isBar(S.id) ? '<button type="button" data-cuside="back">Back side</button>' : '') + '<button type="button" data-cunt>☀ Day</button>' + '<button type="button" data-cuv="photo">Photo</button></div>' + dsTools('cu') : '') + '<div class="pg3-cap" id="cuCap"></div></div><div class="pg3-pn" id="cuPn"></div></div>' +
      '<div class="pg3-ft"><button type="button" data-cu="done">Done — see my proposal</button></div>';
    if (isWtr(S.id) && !S.lkChild && !S.o._wtr && x.cz.unit === 'face') { S.o._wtr = 1; if (!num(S.o.w) || num(S.o.w) <= Math.ceil(Math.sqrt(num(x.cz.min_size) || 0))) S.o.w = 8; if (!num(S.o.h) || num(S.o.h) <= 4) S.o.h = 7; }   // 301: 8 × 7 ft to start
    if (isGt(S.id) && /^MTO-GT-(MS|WD)/.test(S.id) && !S.lkChild && !S.o._gt) { S.o._gt = 1; if (!num(S.o.w) || num(S.o.w) <= 8) S.o.w = 12; if (!num(S.o.h) || num(S.o.h) <= 5) S.o.h = 6; }   // 309: a usual main gate to start with (12 × 6 ft)
    if (/^MTO-(GF|VG|DK)-/.test(S.id) && !S.lkChild && !S.o._m9) { S.o._m9 = 1; var dk9 = /^MTO-DK-/.test(S.id); if (dk9) { if (!num(S.o.l) || num(S.o.l) <= 4) S.o.l = 12; if (!num(S.o.w) || num(S.o.w) <= 3) S.o.w = 10; } else { if (!num(S.o.w) || num(S.o.w) <= 4) S.o.w = /^MTO-GF-/.test(S.id) ? 14 : 8; if (!num(S.o.h) || num(S.o.h) <= 4) S.o.h = /^MTO-GF-/.test(S.id) ? 9 : 7; } }   // 309: a usual size to start with
    if (isRl(S.id) && !S.lkChild && !S.o._rl) { S.o._rl = 1; if (!num(S.o.l) || num(S.o.l) <= 4) S.o.l = 12; }
    if (isCp(S.id) && !S.lkChild && !S.o._cp) { S.o._cp = 1; if (!num(S.o.l) || num(S.o.l) <= 10) S.o.l = 20; }   // 400: a usable start for coping (20 running ft)   // 309: a usable start for a railing (12 running ft)
    if (isScr(S.id) && !S.lkChild && !S.o._scr) { S.o._scr = 1; var hs9 = arr(x.cz.h && x.cz.h.options).map(num).filter(Boolean); if (!num(S.o.w) || num(S.o.w) <= Math.ceil(Math.sqrt(num(x.cz.min_size) || 0))) S.o.w = 12; if (hs9.length && !num(S.o.h)) S.o.h = hs9[hs9.length - 1]; if (hs9.length && num(S.o.h) <= hs9[0]) S.o.h = hs9[hs9.length - 1]; }   // 300: a usable start (12 ft run, the design's tallest height)
    CU.stg = S.czStg || 0; CU.sq = 0; S.czStg = 0; CU.side = 'front'; CU.hc = false; CU.night = false; DS_PAN = false; try { if (CU3.m && CU3.m.pvPan) CU3.m.pvPan(false); } catch (e) {} ov.classList.add('open'); document.body.classList.add('pg3-on'); CU.open = true; cuDraw();
    try { if (window.otrack) otrack('customise_start', { sku: S.id, ref: 'form' }); } catch (e) {}
  };
  // 294: the general customiser on the studio base — Size → Look → Extras (a stage with nothing to ask is left out) → Your proposal
  // 296: option groups by stage — "Finish · …" = the look, "Lights" = lights, the rest (incl. "Extra · …") = extras
  function gStage(g) { var n = String((g && g.name) || ''); if (isCp(S && S.id)) { if (/^width/i.test(n)) return 'size'; if (/light/i.test(n)) return 'light'; } if (isFs(S && S.id) && /^(shape|seat depth)$/i.test(n)) return 'size';   /* 417 */   /* 400 */ return /^Finish · /.test(n) ? 'look' : /^lights?$/i.test(n) || (/^controls?$/i.test(n) && isWtr(S && S.id)) ? 'light' : 'extras'; }   // 301: water features — Lights & controls together
  function gLabel(n) { return String(n || '').replace(/^(Finish|Extra) · /, ''); }
  function isFw(sku) { return /^MTO-FW-/.test(sku || ''); }
  function cuStages(x, m, o) {
    var mats = arr(m.materials).filter(function (y) { return String(y.name || '').trim(); }), mat = mats.filter(function (y) { return y.name === o.material; })[0] || mats[0];
    if (isFn(S && S.id)) { var Lf = [], fmats = arr(m.materials).filter(function (y) { return String(y.name || '').trim(); }), fmat = fmats.filter(function (y) { return y.name === o.material; })[0] || fmats[0], cg = arr(m.groups).filter(function (g) { return /cushion/i.test(g.name || '') && arr(g.options).length; })[0];   // 310 (owner): no size step — frame material → frame colour → cushion fabric → complete the look
      if (fmats.length > 1 || arr(fmat && fmat.colours).length) Lf.push({ k: 'frame', t: 'Frame', sum: [fmats.length > 1 ? o.material || (fmat && fmat.name) || '' : '', o.colour || ''].filter(Boolean).join(' · ') });   /* 392: material + colour on one screen */
      if (cg) Lf.push({ k: 'fcush', t: 'Cushion fabric & colour', sum: String((o.groups || {})[cg.name] || '').split(' (')[0] });
      if (!S.lkChild && LOOKSET[lookHost()]) Lf.push({ k: 'ctl', t: 'Complete the look', sum: lookSum() });
      if (!Lf.length) Lf.push({ k: 'fmat', t: 'Frame', sum: '' }); return Lf; }
    var L = [{ k: 'size', t: m.unit === 'fixed' ? 'Size' : m.pcs && num(m.pcs.max) > 1 ? 'Size & pieces' : 'Size', sum: sizeTxt(m, o) }];
    if (mats.length > 1 || arr(mat && mat.colours).length) L.push({ k: 'look', t: (m.labels && m.labels.material) || 'Finish & colour', sum: [mats.length > 1 ? o.material : '', o.colour].filter(Boolean).join(' · ') });
    var gs = arr(m.groups).filter(function (g) { return g.name && arr(g.options).length; }), gsum = function (L2) { return L2.map(function (g) { return String((o.groups || {})[g.name] || '').split(' (')[0]; }).filter(function (v) { return v && !/^(No |None$|As designed|Artificial vertical garden)/.test(v); }).join(' · '); };
    var gl = gs.filter(function (g) { return gStage(g) === 'look'; }), gL = gs.filter(function (g) { return gStage(g) === 'light'; }), gx = gs.filter(function (g) { return gStage(g) === 'extras'; });
    if (gl.length) { if (L[1] && L[1].k === 'look') L[1].sum = [L[1].sum, gsum(gl)].filter(Boolean).join(' · '); else L.push({ k: 'look', t: 'Finish', sum: gsum(gl) }); }
    var hasX = gx.length || arr(m.addons).filter(function (a) { return a.name; }).length, wJ = isWtr(S && S.id) && gL.length && hasX;   /* 392: water — lights, controls and extras on one stage */
    if (hasX && !wJ) L.push({ k: 'extras', t: gx.length === 1 && !arr(m.addons).length ? gLabel(gx[0].name) : 'Extras', sum: [gsum(gx)].concat(arr(o.addons)).filter(Boolean).join(' · ') });
    if (gL.length) L.push({ k: 'light', t: wJ ? 'Lights & extras' : gL.length === 1 ? gLabel(gL[0].name) : isWtr(S && S.id) ? 'Lights & controls' : 'Lights', sum: [gsum(gL)].concat(wJ ? [gsum(gx)].concat(arr(o.addons)) : []).filter(Boolean).join(' · ') });
    if (!S.lkChild && LOOKSET[lookHost()]) L.push({ k: 'ctl', t: 'Complete the look', sum: lookSum() });   // 299: every studio, not inside a piece's own customiser
    return L;
  }
  function cuQs(x, m, o, st) {   /* 392: the screens inside a stage — a long list of choices is one question per group (bar tops, ledge, storage…), a short one stays one screen */
    var k = st.k; if (k !== 'light' && k !== 'extras') return [{ p: k }];
    var gs = arr(m.groups).filter(function (g) { return g.name && arr(g.options).length; }), A = arr(m.addons).filter(function (a) { return a.name; });
    var G = gs.filter(function (g) { return k === 'extras' ? gStage(g) === 'extras' : gStage(g) === 'light' || (isWtr(S && S.id) && gStage(g) === 'extras'); }), wA = k === 'extras' || (isWtr(S && S.id) && st.t === 'Lights & extras'), nA = wA ? A.length : 0;
    var tot = G.reduce(function (s, g) { return s + arr(g.options).length; }, 0) + nA;
    if (G.length + (nA ? 1 : 0) <= 1 || tot <= 8) return [{ p: { gs: G.map(function (g) { return g.name; }), adds: !!nA }, t: G.length === 1 && !nA ? gLabel(G[0].name) : k === 'light' ? st.t : 'Anything extra?' }];
    var P9 = [], cur = null; G.forEach(function (g) { var n = arr(g.options).length; if (!cur || cur.n + n > 12) { cur = { gs: [], n: 0 }; P9.push(cur); } cur.gs.push(g.name); cur.n += n; });   /* groups packed ~12 choices a screen */
    if (nA) { if (cur && cur.n + nA <= 12) { cur.adds = true; cur.n += nA; } else P9.push({ gs: [], adds: true, n: nA }); }
    return P9.map(function (z) { return { p: { gs: z.gs, adds: !!z.adds }, t: !z.gs.length ? 'Anything extra?' : (function (N) { N = N.map(function (n, i) { n = gLabel(n).split(' / ')[0].split(' (')[0]; return i ? n.toLowerCase() : n; }); return N.length === 1 ? N[0] : N.slice(0, -1).join(', ') + ' & ' + N[N.length - 1]; })(z.gs) + (z.adds ? ' & extras' : '') }; });
  }
  function cuFt() {
    var ft = document.querySelector('#cuOv .pg3-ft'); if (!ft || !S) return; var x = PRODS[S.id], L = cuStages(x, x.cz, S.o), i = Math.min(CU.stg || 0, L.length - 1), lab = 'See my proposal →';   /* 376: one wording everywhere */
    var nq = cuQs(x, x.cz, S.o, L[i]).length, qi = Math.min(CU.sq || 0, nq - 1);   /* 392: Next says where it goes */
    ft.innerHTML = '<div class="ds-fpr" id="cuPr"></div><div class="ds-ft">' + (i > 0 || qi > 0 ? '<button type="button" data-cu="back" class="ds-bk">Back</button>' : '') + (qi < nq - 1 ? '<button type="button" data-cu="next">Next →</button>' : i < L.length - 1 ? '<button type="button" data-cu="next">Next: ' + esc(L[i + 1].t) + ' →</button>' : S.lkChild ? '<button type="button" data-cu="lksave">Save to my design ✓</button>' : S.fromPlan != null ? '<button type="button" data-cu="toplan">✓ Done — back to my plan</button>' : '<button type="button" data-cu="done">' + (L[i].k === 'ctl' && !lookArr().length ? 'Skip & ' + lab.charAt(0).toLowerCase() + lab.slice(1) : lab) + '</button>') + '</div>';   // 297, 307
  }
  function cuDraw() {
    var pn = document.getElementById('cuPn'); if (!pn || !CU.open || !S) return; var x = PRODS[S.id], m = x.cz, o = S.o, st = pn.scrollTop;
    if (DS_SOLO) { var L = cuStages(x, m, o), ci = Math.max(0, Math.min(CU.stg || 0, L.length - 1)); CU.stg = ci; var k = L[ci].k;
      var hint = k === 'size' ? '<p class="mto-hint" style="margin:0 0 6px">' + (m.unit === 'area' ? (m.round ? 'Size across, in feet' : 'Length × width of the planter, in feet') + (m.hr ? ' — and how tall.' : '.') : m.unit === 'face' && m.panels ? 'Total length to cover — made in ' + panelSizes(m).join(' / ') + ' ft panels.' : m.unit === 'face' ? 'Width × height of the wall or opening, in feet.' : m.unit === 'length' ? 'Total running length, in feet.' : 'Pick the size.') + (num(m.min_size) && m.unit !== 'seat' && m.unit !== 'fixed' ? ' Any size — the smallest we bill is ' + num(m.min_size) + ' ' + UW(m.unit) + '.' : '') + '</p>' : '';
      var QT = { size: m.unit === 'seat' ? 'How many seats?' : m.unit === 'fixed' ? 'Pick a size' : 'How big?', look: 'Which finish?', light: L[ci].t, extras: 'Anything extra?', fmat: 'Which frame?', fcol: 'Frame colour', frame: 'Which frame?', fcush: 'Cushions', ctl: 'Complete the look' };   // 390: every step asks its question, like the pergola / planner
      var Q9 = cuQs(x, m, o, L[ci]), qi9 = Math.max(0, Math.min(CU.sq || 0, Q9.length - 1)); CU.sq = qi9; var q9 = Q9[qi9];   /* 392 */
      pn.innerHTML = dsStages(L, ci, (Q9.length > 1 ? '<div class="pg3-note" style="margin:0;font-size:11.5px;color:#8a857c">Question ' + (qi9 + 1) + ' of ' + Q9.length + '</div>' : '') + '<h3 class="pg3-sh">' + esc(q9.t || QT[k] || L[ci].t) + '</h3>' + hint + (k === 'ctl' ? lookPanel() : optForm(x, m, o, q9.p)), 'custg') + (m.photo_note ? '<p class="mto-hint" style="margin-top:10px">Photo shows: ' + esc(m.photo_note) + '</p>' : '');
      cuFt(); dsFit(document.getElementById('cuOv')); czSave();
    } else
    pn.innerHTML = '<p class="mto-hint" style="margin:0 0 6px">' + (m.unit === 'area' ? 'Length × width of the floor it covers, in feet.' : m.unit === 'face' && m.panels ? 'Total length to cover — made in ' + panelSizes(m).join(' / ') + ' ft panels.' : m.unit === 'face' ? 'Width × height of the wall or opening, in feet.' : m.unit === 'length' ? 'Total running length, in feet.' : 'Pick the size and finish.') + '</p>' + (m.photo_note ? '<p class="mto-hint">Photo shows: ' + esc(m.photo_note) + '</p>' : '') + optForm(x, m, o);
    pn.scrollTop = st; var im = document.getElementById('cuImg'); if (im) { var gl0 = cuHas3d(x, S.id) ? [] : gal(S.id).filter(Boolean), u = gl0.length ? gl0[((CU.gi || 0) % gl0.length + gl0.length) % gl0.length] : refPhoto(x); if (!u) u = refPhoto(x); if (im.getAttribute('src') !== u) im.src = u; var gc = document.getElementById('cuGc'); if (gc) gc.textContent = gl0.length > 1 ? (((CU.gi || 0) % gl0.length + gl0.length) % gl0.length + 1) + ' / ' + gl0.length : ''; }   /* 307: a design without a live 3D shows its pictures (photos, 3D render) */
    var cp = document.getElementById('cuCap'); if (cp) cp.textContent = [sizeTxt(m, o), o.colour, o.material && arr(m.materials).length > 1 ? o.material : ''].filter(Boolean).join(' · ') || short(x.n);
    try { cuPrice(priceR(S.id, m, o, PCT)); } catch (e) {}
    if (cuHas3d(x, S.id)) cu3dDraw();
  }
  function cuClick(e) {
    var t = e.target.closest('button'); if (!t || !S) return; var o = S.o, m = PRODS[S.id].cz, a = t.getAttribute('data-cu');
    if (a === 'close' && !S.lkChild && S.fromPlan != null) { S.fromPlan = null; window.cuOpen(false); return window.outrrPlan && window.outrrPlan({ reload: true }); }   // 416: closed without saving — back to the plan as it was
    if (a === 'toplan') return window.mtoBackToPlan();
    if (a === 'close') return S.lkChild ? lookBack(false) : window.cuOpen(false);
    if (a === 'lksave' || (a === 'done' && S.lkChild)) { var qs = priceR(S.id, m, o, PCT); if (!qs.ok && qs.error && !/sign|price/i.test(qs.error)) return toast(qs.error); return lookBack(true); }   // 299
    var sg = t.getAttribute('data-custg'); if (sg) { var L0 = cuStages(PRODS[S.id], m, o); CU.stg = Math.max(0, L0.map(function (z) { return z.k; }).indexOf(sg)); CU.sq = 0; return cuDraw(); }   // 294
    if (a === 'next' || a === 'back') { var L1 = cuStages(PRODS[S.id], m, o), nq1 = cuQs(PRODS[S.id], m, o, L1[Math.min(CU.stg || 0, L1.length - 1)]).length, i1 = (CU.stg || 0) + (a === 'next' ? 1 : -1);
      if (a === 'next' && (CU.sq || 0) < nq1 - 1) { CU.sq = (CU.sq || 0) + 1; var pq1 = document.getElementById('cuPn'); if (pq1) pq1.scrollTop = 0; return cuDraw(); }   /* 392: the next question in this stage first */
      if (a === 'back' && (CU.sq || 0) > 0) { CU.sq--; var pq2 = document.getElementById('cuPn'); if (pq2) pq2.scrollTop = 0; return cuDraw(); }
      CU.sq = a === 'back' && i1 >= 0 ? cuQs(PRODS[S.id], m, o, L1[i1]).length - 1 : 0;
      if (a === 'next' && (CU.stg || 0) === 0) { var q1 = priceR(S.id, m, o, PCT); if (!q1.ok && q1.error && !/sign|price/i.test(q1.error)) return toast(q1.error); } CU.stg = Math.max(0, Math.min(L1.length - 1, i1)); var pn1 = document.getElementById('cuPn'); if (pn1) pn1.scrollTop = 0; return cuDraw(); }
    if (a === 'done') { var q = priceR(S.id, m, o, PCT); if (!q.ok && mtoOk()) return toast(q.error || 'Choose your size'); window.cuOpen(false); return propGo(); }
    if (!S.lkChild && lookClick(t)) return;   // 299
    var cw = t.getAttribute('data-cuw'); if (cw) { CU.where = cw; cuDraw(); return; }
    var hh = t.getAttribute('data-cuh'); if (hh) { if (hh === 'c') CU.hc = true; else { CU.hc = false; S.o.h = +hh; } cuDraw(); return; }   // 300
    if (t.hasAttribute('data-cugi')) { CU.gi = (CU.gi || 0) + (+t.getAttribute('data-cugi')); return cuDraw(); }
    if (t.hasAttribute('data-selv')) { var sw = t.closest('.cu-cds'), se = sw && sw.querySelector('select'); if (se) { se.value = t.getAttribute('data-selv'); se.dispatchEvent(new Event('change', { bubbles: true })); } return; }   // 390
    var zc = t.getAttribute('data-cuz'); if (zc === 'pan') { DS_PAN = !DS_PAN; t.classList.toggle('on', DS_PAN); if (CU3.m && CU3.m.pvPan) CU3.m.pvPan(DS_PAN); return; } if (zc) { if (CU3.m) { if (zc === 'home') { if (CU3.m.pvHome) CU3.m.pvHome(); cu3dDraw(); } else if (CU3.m.pvZoom) CU3.m.pvZoom(zc === 'in' ? 0.8 : 1.25); } return; }   // 390
    if (t.getAttribute('data-cu') === 'unlock') return window.mtoUnlock(function () { draw(); cuDraw(); });
    var cs9 = t.getAttribute('data-custep'); if (cs9) { var kk = cs9.split(':')[0], dd = +cs9.split(':')[1], inp = document.querySelector('#cuOv [data-k="' + kk + '"]'); if (inp && /^=/.test(cs9.split(':')[1] || '')) { inp.value = Math.max(0.25, num(cs9.split(':')[1].slice(1)) || 0); inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); try { cuDraw(); } catch (x) {} return; }   /* 412 */ if (inp) { var v0 = num(inp.value) || num(S.o[kk]) || 0, sp = v0 < 6 ? 0.5 : 1; inp.value = Math.max(sp, Math.round((v0 + dd * sp) / sp) * sp); inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); } return; }   // 390: − / + on every size
    if (t.hasAttribute('data-cunt')) { CU.night = todN(CU.night); t.classList.toggle('on', !!CU.night); t.textContent = todT(CU.night); var st5 = document.querySelector('#cuOv .cu-st'); if (st5) st5.classList.remove('photo'); return cu3dDraw(); }   // 421: Day → Evening → Night in every customiser
    var sd = t.getAttribute('data-cuside'); if (sd) { CU.side = CU.side === 'back' ? 'front' : 'back'; t.textContent = CU.side === 'back' ? 'Front side' : 'Back side'; t.classList.toggle('on', CU.side === 'back'); var st4 = document.querySelector('#cuOv .cu-st'); if (st4) st4.classList.remove('photo'); return cu3dDraw(); }   // 295
    var vw = t.getAttribute('data-cuv'); if (vw) { var st3 = document.querySelector('#cuOv .cu-st'); if (st3) st3.classList.toggle('photo', vw === 'photo'); document.querySelectorAll('#cuOv [data-cuv]').forEach(function (b) { b.classList.toggle('on', b === t); }); if (vw === '3d') cu3dDraw(); return; }
    var pp = t.getAttribute('data-cupcs'); if (pp) { o.pcs = Math.max(1, Math.min(num(m.pcs && m.pcs.max) || 1, (num(o.pcs) || 1) + (+pp))); return draw(); }   // 199
    if (a === 'space') return cuSpace();
    var c = t.getAttribute('data-cuc'); if (c) { o.colour = c; colPic(c); return draw(); }
    var g = t.getAttribute('data-cug'); if (g) { o.groups = Object.assign({}, o.groups); o.groups[g] = t.getAttribute('data-v'); return draw(); }
    var ad = t.getAttribute('data-cua'); if (ad) { o.addons = arr(o.addons).filter(function (z) { return z !== ad; }); if (!t.classList.contains('on')) o.addons.push(ad); return draw(); }
    return onClick(e);
  }
  function propGo() {   // signed in → the proposal; else sign in first (the product page opens again with the choices), then the proposal
    if (mtoOk() || PRODS[S.id].cz.unit === 'cabin') return window.mtoProposal(true);
    var kid = S.id, ko = S.o, ks = { snap: S.snap, site: S.site, proj: S.proj, pl: S.pl, plFor: S.plFor };
    window.mtoUnlock(function () { try { openProduct(kid); } catch (er) {} var n = 0; (function w() { if (!S || S.id !== kid || !S.pdp) { if (n++ < 80) return setTimeout(w, 100); return; } S.o = ko; Object.assign(S, ks); draw(); window.mtoProposal(true); })(); });
  }
  // 199: designs that sit in the planner as one of its things (planters…): "See it in my space" puts the pieces on a plan — the one on this device, a saved one, or a new space
  var PCAT = { planters: 'planter', 'privacy-screens': 'privacy' };
  function isBar(sku) { return /^MTO-BR-/.test(sku || ''); }   // 295: bars get the bar studio
  function cuHas3d(x, sku) { return !!PCAT[x.col] || isBar(sku) || /^MTO-FW-/.test(sku || '') || isWtr(sku) || isBn(sku) || isRl(sku) || isCp(sku) || isGt(sku) || isAc(sku) || isFn(sku) || /^MTO-(GF|VG|DK|SC)-/.test(sku || ''); }
  function isAc(id) { return /^MTO-AC-/.test(String(id || '')); }   /* 309: AC covers (ac3d.js) */
  function isGt(id) { return /^MTO-GT-/.test(String(id || '')); }   /* 309: gates (gate3d.js) */
  function isFn(id) { var x = PRODS[id]; return /^S7-WP[CS]-/.test(String(id || '')) && !!(x && x.cz); }   /* 310: Made to Order furniture (furn3d.js) */
  function fnSize(m) { var n = String(((arr(m && m.sizes)[0]) || {}).label || '').match(/[\d.]+/g) || [], f = function (v) { return Math.round(num(v) / 30.48 * 4) / 4; }; return /dia/i.test(String(((arr(m && m.sizes)[0]) || {}).label)) ? { L: f(n[0]), W: f(n[0]) } : { L: f(n[0]) || 2, W: f(n[1]) || 2 }; }
  function isRl(id) { return /^MTO-RL-/.test(String(id || '')); }
  function isCp(id) { return /^MTO-CP-/.test(String(id || '')); }   /* 400: aluminium parapet coping (coping3d.js) */   /* 309: railings (rail3d.js) */
  function isBn(id) { return /^MTO-BN-[A-Z]{2}$/.test(String(id || '')); }
  function isFs(id) { return String(id || '') === 'MTO-BN-FS'; }   /* 417: built-in fixed seating — its own 3D (fseat3d.js), a planner 'fbench' */   /* 307: benches have their own 3D (bench3d.js) */
  function fwPlace(sku, x) { var t = String((x && x.sb) || ''); return /-FS$/.test(sku) || /garden|lawn/i.test(t) ? 'garden' : /entrance/i.test(t) ? 'entrance' : /caf|commercial/i.test(t) ? 'commercial' : /cabin|mumty/i.test(t) ? 'cabin' : 'terrace'; }
  function cuSpace() {
    var x = PRODS[S.id], m = x.cz, o = S.o, cat = cuCat(x, S.id); if (!cat || !window.outrrPlan || !window.mtoSpaceAsk) return;
    var q = price(m, o, PCT); if (!q.ok) return toast(q.error || 'Choose your size');
    var r9 = cuItem(), it = r9.it, n = r9.n, items = [];
    for (var i = 0; i < n; i++) items.push(JSON.parse(JSON.stringify(it)));
    window.cuOpen(false); try { if (window.otrack) otrack('customise_start', { sku: S.id, ref: 'space' }); } catch (e) {}
    return cuSpaceGo(cat, items); }
  function cuItem() {   // 416: this customiser's design as a planner item (See it in my space, back to the plan)
    var x = PRODS[S.id], m = x.cz, o = S.o, cat = cuCat(x, S.id);
    var n = num(o.pcs) || 1, cfg = JSON.parse(JSON.stringify(o)); delete cfg.pcs; delete cfg.pin; delete cfg.zone; delete cfg.install;
    var it = { cat: cat, pick: S.id, cfgId: S.id, cfg: cfg, label: short(x.n), w: num(o.l), d: m.round ? num(o.l) : num(o.w), h: (m.hr && num(o.h)) || num(m.ht) || 3, rot: 0 }, items = [];
    if (m.unit === 'face') { it.w = num(o.w) || 8; it.d = 0.5; it.h = num(o.h) || 3; if (cat === 'privacy' && scrPar(m, o)) it.mode = 'par'; n = 1; }   // 211: screens — on the parapet / boundary wall, or a partition
    if (cat !== 'planter' && cat !== 'privacy') { n = 1; var C = CSZ[cat] || {}, sz = cuFoot(x, m, o, cat);   /* 378: every other designer — its own size, the planner's usual depth / height */
      if (cat === 'water') { var wi = wtrItem(x, m, o); it.w = wi.w; it.d = wi.d; it.h = wi.h; it.wsku = S.id; }
      else { it.w = sz.w || C.w; it.d = sz.d || C.d; it.h = sz.h || C.h; }
      if (cat === 'feature' || cat === 'vgarden' || cat === 'graffiti') it.d = C.d; if (cat === 'bar') { it.d = 2.5; if (/-L$/.test(S.id)) it.shape = 'L'; } }
    if (cat === 'fbench') { var G9 = o.groups || {}, sh9 = String(G9.Shape || ''), bk9 = String(G9.Backrest || ''), pl9 = String(G9.Planter || ''), dp9 = /2′ 6|deep/i.test(String(G9['Seat depth'] || '')) ? 2.5 : 2;   /* 417: the planner's fixed seating */
      it.w = Math.max(2, (num(o.n) || 2) * 2); it.d = dp9 + (/no back/i.test(bk9) ? 0 : 0.35) + (/behind/i.test(pl9) ? 1.5 : 0); it.h = /high|slat/i.test(bk9) ? 3.6 : 3; it.noback = /no back/i.test(bk9) || undefined;
      it.plant = /behind/i.test(pl9) && /ends/i.test(pl9) ? 'both' : /behind/i.test(pl9) ? 'back' : /ends/i.test(pl9) ? 'sides' : undefined; if (/curv/i.test(sh9)) it.shape = 'curve'; else if (/^l/i.test(sh9)) it.fsL = true; }
    return { it: it, n: n }; }
  function cuSpaceGo(cat, items) {
    window.mtoSpaceAsk(cat, async function (r) {
      var seed = { items: items };
      if (r.plan) { if (!r.plan.local) { try { var g = await authRpc('plan_get', { p_id: r.plan.id }); if (g && g.site) localStorage.setItem('outrr_plan', JSON.stringify({ v: 1, step: 1, site: g.site, items: arr(g.items), pid: g.id, pname: g.name, source: g.source || 'planner', su: (g.setup || {}).su || null, bsel: (g.setup || {}).bsel || null, ctabs: (g.setup || {}).ctabs || [] })); } catch (e) {} } seed.reload = true; }
      else { seed.fresh = true; seed.kind = r.kind; if (r.site) seed.site = r.site; }
      try { window.mtoClose(); } catch (e) {}
      window.outrrPlan(seed);
    });
  }
  window.mtoCanCz = function (id, cat) { var x = PRODS && PRODS[id]; if (!x || !x.cz) return false; if (cat === 'pergola') return isPg(id); if (cat === 'cabin') return x.cz.unit === 'cabin'; return isProp(id) && !isPg(id) && x.cz.unit !== 'cabin' && (!cat || cuCat(x, id) === cat); };   // 416
  window.mtoCzFor = function (cat) { if (!cat || cat === 'cabin') return null; if (cat === 'pergola') return PRODS['MTO-PG-TW'] ? 'MTO-PG-TW' : null; var ids = Object.keys(PRODS || {}).filter(function (id) { return window.mtoCanCz(id, cat); }); return ids.filter(function (id) { return PRODS[id].oo !== false; })[0] || ids[0] || null; };
  // 378: which planner thing a customiser design is (null = it has no place on a plan)
  function cuCat(x, id) { if (!x) return null; if (PCAT[x.col]) return PCAT[x.col]; id = String(id || '');
    if (/^MTO-BR-/.test(id)) return 'bar'; if (/^MTO-FW-/.test(id)) return 'feature'; if (isWtr(id)) return 'water'; if (/^MTO-VG-/.test(id)) return 'vgarden'; if (/^MTO-GF-/.test(id)) return 'graffiti';
    if (/^MTO-DK-/.test(id)) return 'deck'; if (isRl(id)) return 'railing'; if (isGt(id)) return 'gate'; if (isAc(id)) return 'accover'; if (/^MTO-SC-/.test(id)) return 'sculpture'; if (isFs(id)) return 'fbench'; if (isBn(id)) return 'bench';
    if (isFn(id)) { var n = String(x.n || ''); return /sofa/i.test(n) ? 'sofa' : /dining/i.test(n) ? 'dining' : /table/i.test(n) ? 'table' : /chair/i.test(n) ? 'chair' : null; }
    return null; }
  var CSZ = { bar: { w: 8, d: 2.5, h: 3.6 }, feature: { w: 10, d: 0.6, h: 8 }, vgarden: { w: 6, d: 0.6, h: 6 }, graffiti: { w: 10, d: 0.3, h: 6 }, deck: { w: 10, d: 8, h: 0.2 }, railing: { w: 10, d: 0.4, h: 3.5 }, gate: { w: 10, d: 0.4, h: 6 }, accover: { w: 3.6, d: 1.8, h: 2.9 }, sculpture: { w: 2, d: 2, h: 4 }, bench: { w: 5, d: 2, h: 1.6 }, sofa: { w: 10, d: 8, h: 3 }, dining: { w: 7, d: 6, h: 3.2 }, table: { w: 3, d: 3, h: 2.5 }, chair: { w: 2.5, d: 2.5, h: 3 }, water: { w: 4, d: 4, h: 3.8 } };
  function cuFoot(x, m, o, cat) { var u = m.unit;
    if (isFn(S.id)) { var f = fnSize(m); return { w: f.L, d: f.W }; }
    if (u === 'length') return { w: num(o.l) || 0, h: num(o.h) || 0 };
    if (u === 'area') return { w: num(o.l) || 0, d: num(o.w) || 0 };
    if (u === 'face') return { w: num(o.w) || 0, h: num(o.h) || 0 };
    if (u === 'seat' && cat === 'bench') return { w: Math.max(3, (num(o.n) || 2) * 2) };
    var lb = String(o.size || (arr(m.sizes)[0] || {}).label || ''), nn = (lb.match(/[\d.]+/g) || []).map(Number);
    if (/ft/i.test(lb) && nn.length) return { w: nn[0], d: nn[1] || nn[0], h: /x.*x/i.test(lb) ? nn[2] : 0 };
    return {}; }
  function cuFootSeen() { if (CU3.fk !== S.id) { CU3.fk = S.id; if (lookArr().length) setTimeout(cu3dDraw, 0); } }   // 378: the 3D has drawn this design — Complete the look uses its real footprint from now on
  var CU3 = { m: null, st: 0 };
  function isScr(id) { return /^MTO-P[ST]-/.test(String(id || '')); }
  function isWtr(id) { return /^MTO-(WW|WC|TG)-/.test(String(id || '')); }
  var W_D = { 'WW-DUO': 3.4, 'WW-STEP': 2.2, 'WW-TILT': 2.2 }, W_TG = { 'TG-CUBE1': [4, 4], 'TG-LINE5': [10, 2], 'TG-QUINT': [6, 6], 'TG-TRIO': [8, 3] };
  function wtrItem(x, m, o) {   // 301: what the water studio draws — size, face finish, pelmet, greens, double-sided, RGB
    var c = S.id.replace(/^MTO-/, ''), g = JSON.stringify(o.groups || {}), geys = /^TG-/.test(c), w, d;
    if (geys) { var b = W_TG[c] || [6, 4], f = /small/i.test(o.size || '') ? 0.8 : /large/i.test(o.size || '') ? 1.25 : 1; w = b[0] * f; d = b[1] * f; } else { w = Math.min(40, num(o.w) || 8); d = W_D[c] || (/^WC-/.test(c) ? 2.4 : 1.9); }
    var fn = CU3.m && CU3.m.wFin ? CU3.m.wFin(o.material) : '';
    return { cat: 'water', pick: S.id, wsku: S.id, cfgId: S.id, w: w, d: d, h: num(o.h) || 7.5, wo: { H: geys ? 0 : num(o.h) || 7.5, fin: fn, pelmet: /SS 304 pelmet/i.test(g), greens: /Vertical-garden/i.test(g), duo: /Free-standing/i.test(g), rgb: /RGB/i.test(g), anim: true } };
  }
  function scrPlace(id, m, o) {   // 300: where a screen / partition usually stands — what the studio shows
    id = String(id || ''); var g = JSON.stringify((o && o.groups) || {}), ad = arr(o && o.addons).join(' ');
    if (/^MTO-PT-/.test(id)) { var c = id.slice(7); return /^BAL/.test(c) ? 'balcony' : /^PER/.test(c) ? 'pergola' : /^POOL/.test(c) ? 'pool' : /^UTL/.test(c) ? 'utility' : /^FEA/.test(c) ? 'feature' : 'free'; }
    if (/parapet face|side bracket/i.test(g) || /Side-mount/i.test(ad)) return 'face';
    if (/On the floor/i.test(g) || /PLANTER|BAMBOO-POLE/.test(id)) return 'floor';
    return scrPar(m, o) ? (CU.where === 'boundary' ? 'boundary' : 'parapet') : 'floor';
  }
  function scrPar(m, o) {   // 211: a screen that goes on top of the parapet / boundary wall (1–4 ft designs, or the "On the parapet" mounting) — else a partition
    var g = JSON.stringify((o && o.groups) || {}); if (/parapet/i.test(g)) return true; if (/On the floor/i.test(g)) return false;
    var hs = arr(m.h && m.h.options).map(num).filter(Boolean); return hs.length ? Math.max.apply(null, hs) <= 4 : (num(m.h && m.h.max) || 8) <= 4;
  }
  function cu3dDraw() { cu3dDraw0(); lk2Sync(); }   // 305: + the 2D layout of Complete the look
  function cu3dDraw0() {   // 199b: the design in 3D at the customer's size, finish colour, pieces and light (space3d preview)
    var el = document.getElementById('cu3d'); if (!el || !S) return; var x = PRODS[S.id], m = x.cz, o = S.o, cp = document.getElementById('cuCap');
    if (cp) cp.textContent = [sizeTxt(m, o), o.colour, o.material && arr(m.materials).length > 1 ? o.material : ''].filter(Boolean).join(' · ') || short(x.n);   // the caption follows typing too
    if (!CU3.m) { if (!CU3.st) { CU3.st = 1; new Function('u', 'return import(u)')('/space3d.js?v=303').then(function (mm) { CU3.m = mm; cu3dDraw(); }, function () { CU3.st = -1; var st3 = document.querySelector('#cuOv .cu-st'); if (st3) st3.classList.add('photo'); }); } return; }
    if (CU3.m.pvTod) CU3.m.pvTod(CU.night || false);   // 421
    if (isFs(S.id)) { try { CU3.m.preview(el, [{ sku: S.id, m: m, o: o }], { studio: 'fs', look: lookNow() }); } catch (e) { if (window.console) console.warn(e); } cuFootSeen(); return; }   // 417
    if (isBn(S.id)) { try { CU3.m.preview(el, [{ code: S.id.slice(7), n: num(o.n) || seatLo(m) || 3 }], { studio: 'bench', look: lookNow() }); } catch (e) { if (window.console) console.warn(e); } cuFootSeen(); return; }   // 307
    if (isFw(S.id)) { try { CU3.m.preview(el, [{ code: S.id.replace(/^MTO-/, ''), W: num(o.w) || 8, H: num(o.h) || 9, groups: o.groups || {}, place: fwPlace(S.id, x) }], { studio: 'fw', look: lookNow() }); } catch (e) { if (window.console) console.warn(e); } return; }   // 296
    var mk9 = /^MTO-(GF|VG|DK)-/.exec(S.id); if (mk9) { try { CU3.m.preview(el, [{ sku: S.id, img: refPhoto(x), m: { materials: m.materials, groups: m.groups }, o: { l: o.l, w: o.w, h: o.h, material: o.material, colour: o.colour, groups: o.groups, addons: o.addons } }], { studio: mk9[1].toLowerCase(), look: lookNow() }); } catch (e) { if (window.console) console.warn(e); } cuFootSeen(); return; }   // 309: graffiti / vertical gardens / decks (misc3d.js)
    if (/^MTO-SC-/.test(S.id)) { try { CU3.m.preview(el, [{ sku: S.id, m: { materials: m.materials, sizes: m.sizes }, o: { size: o.size, material: o.material, colour: o.colour } }], { studio: 'sc', look: lookNow() }); } catch (e) { if (window.console) console.warn(e); } cuFootSeen(); return; }   // 309b: sculptures (sculpt3d.js)
    if (isFn(S.id)) { try { CU3.m.preview(el, [{ sku: S.id, m: { materials: m.materials, sizes: m.sizes, specs: m.specs }, o: { material: o.material, colour: o.colour, groups: o.groups } }], { studio: 'fn', look: lookNow() }); } catch (e) { if (window.console) console.warn(e); } return; }   // 310: furniture (furn3d.js)
    if (isAc(S.id)) { try { CU3.m.preview(el, [{ sku: S.id, m: { materials: m.materials, sizes: m.sizes, pieces: m.pieces }, o: { size: o.size, material: o.material, colour: o.colour } }], { studio: 'ac', look: lookNow() }); } catch (e) { if (window.console) console.warn(e); } cuFootSeen(); return; }   // 309
    if (isGt(S.id)) { try { CU3.m.preview(el, [{ sku: S.id, m: { materials: m.materials, groups: m.groups }, o: { w: o.w, h: o.h, material: o.material, colour: o.colour, groups: o.groups } }], { studio: 'gate', look: lookNow() }); } catch (e) { if (window.console) console.warn(e); } cuFootSeen(); return; }   // 309
    if (isCp(S.id)) { try { CU3.m.preview(el, [{ sku: S.id, m: { materials: m.materials, groups: m.groups }, o: { l: o.l, material: o.material, colour: o.colour, groups: o.groups } }], { studio: 'cp', night: CU.night || false, look: lookNow() }); CU3.fk = S.id; } catch (e) { if (window.console) console.warn(e); } return; }   // 400
    if (isRl(S.id)) { try { CU3.m.preview(el, [{ sku: S.id, m: { materials: m.materials, groups: m.groups }, o: { l: o.l, material: o.material, colour: o.colour, groups: o.groups, addons: o.addons } }], { studio: 'rail', look: lookNow() }); } catch (e) { if (window.console) console.warn(e); } cuFootSeen(); return; }   // 309
    if (isBar(S.id)) { try { CU3.m.preview(el, [{ sku: S.id, m: { materials: m.materials, groups: m.groups, min_size: m.min_size }, o: { l: o.l, material: o.material, groups: o.groups, addons: o.addons }, view: CU.side }], { studio: 'bar', view: CU.side, look: lookNow() /* 6 ft deep: the bar + its stools in front */ }); } catch (e) { if (window.console) console.warn(e); } return; }   // 295
    var l = num(o.l) || num(m.l && m.l.min) || 2, w = m.round ? l : num(o.w) || num(m.w && m.w.min) || 1.5, n = Math.max(1, Math.min(20, num(o.pcs) || 1)), cfg = JSON.parse(JSON.stringify(o)), its = [];
    if (isWtr(S.id) && DS_SOLO) { try { var wi = wtrItem(x, m, o); CU3.m.preview(el, [wi], { studio: 'wtr', night: CU.night || false, look: lookNow() }); } catch (e) { if (window.console) console.warn(e); } return; }   // 301
    if (m.unit === 'face' && isScr(S.id) && DS_SOLO) { var hs1 = arr(m.h && m.h.options).map(num).filter(Boolean), L1 = Math.min(60, num(o.w) || 8);   // 300: the screen in its usual place
      try { CU3.m.preview(el, [{ cat: PCAT[x.col] || 'privacy', cfgId: S.id, pick: S.id, cfg: cfg, w: L1, d: 0.5, h: num(o.h) || (hs1.length ? hs1[hs1.length - 1] : 4), led: arr(o.addons).some(function (a) { return /LED/i.test(a); }) }],
        { studio: 'scr', place: scrPlace(S.id, m, o), ground: arr(o.addons).some(function (a) { return /footing|garden soil/i.test(a); }) ? 'lawn' : '', night: CU.night || false, look: lookNow() }); } catch (e) { if (window.console) console.warn(e); } return; }
    if (m.unit === 'face') { var hs = arr(m.h && m.h.options).map(num).filter(Boolean); try { CU3.m.preview(el, [{ cat: PCAT[x.col], cfgId: S.id, pick: S.id, cfg: cfg, w: Math.min(60, num(o.w) || 8), d: 0.5, h: num(o.h) || (hs.length ? hs[hs.length - 1] : 4), par: scrPar(m, o) }]); } catch (e) { if (window.console) console.warn(e); } return; }   // 211: a screen — running length × height
    for (var i = 0; i < n; i++) its.push({ cat: PCAT[x.col], cfgId: S.id, pick: S.id, cfg: cfg, w: l, d: w, h: (m.hr && num(o.h)) || num(m.ht) || 2 });
    try { CU3.m.preview(el, its, DS_SOLO && x.col === 'planters' ? { studio: 'corner', look: lookNow() } : null); } catch (e) { if (window.console) console.warn(e); }
  }
  window.mtoPropFromPlan = function (it, same) {   // the planner's "Proposal & add to cart" for one of these things: its page, set up as in the plan, then the proposal
    var id = it && it.cfgId; if (!id || !PRODS[id] || !PRODS[id].cz) return false; var m = PRODS[id].cz;
    var o = Object.assign({}, it.cfg || {}); o.l = it.w; o.w = m.round ? it.w : it.d; if (m.hr && num(it.h)) o.h = num(it.h);   /* 238: no height cap */ if (m.pcs && same > 1) o.pcs = Math.min(num(m.pcs.max) || 1, same);
    try { openProduct(id); } catch (e) { return false; }
    var k = 0; (function w() { if (!S || S.id !== id || !S.pdp) { if (k++ < 80) return setTimeout(w, 100); return; } S.o = Object.assign(S.o || {}, o); S.proj = 'same'; draw(); propGo(); })();
    return true;
  };
  function trustGen(m) {   // other outrr designs: made in the factory, finished, delivered, installed — one row of cards, no repeated steps
    var inst = m.install && m.install.offered, ic = function (d) { return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
    var C = [[ic('<path d="M3 21h18M5 21V9l7-5 7 5v12"/><path d="M9 21v-6h6v6"/>'), 'Made in the factory', 'Made by a verified outrr partner to the drawing you approve.'],
      [ic('<path d="M4 7h16v4H4zM6 11v9M18 11v9M9 15h6"/>'), 'Factory finish', 'Finished and checked in the factory before it is packed.'],
      [ic('<path d="M3 7l9-4 9 4-9 4z"/><path d="M3 7v10l9 4 9-4V7"/>'), 'Packed & delivered', 'Weather-safe packing, delivered to your site; damage in delivery is ours to fix.'],
      [ic('<path d="M14 7l3-3 3 3-3 3M17 4v7"/><path d="M4 20l8-8M9 13l2 2"/>'), inst ? 'Installed by outrr' : 'Easy to fix', inst ? (m.install.required ? 'Installed by your nearest verified outrr installer.' : 'By your nearest verified outrr installer — or by you, with the guide and hardware.') : 'Comes with a fixing guide and the hardware it needs.']];
    return '<section class="mf" id="mfTrust"><h2>Factory-made for your space</h2><p class="mf-sub">Every outrr design is made to your size and checked before it leaves the factory</p><div class="tr-cards tr-noimg">' +
      C.map(function (c) { return '<div class="tr-c"><div><b>' + c[0] + esc(c[1]) + '</b><p>' + esc(c[2]) + '</p></div></div>'; }).join('') + '</div></section>';
  }
  function genDrawings(x, m, o) {   // indicative drawings with sizes, by how the design is sized
    var u = m.unit, ac = '#C26445', ink = '#2E2E2E', mu = '#9A9184';
    if (u === 'cabin' && m.cabin && o.layout) { var c = m.cabin, lay = o.layout, fig = function (svg, cap) { return '<figure class="pp-dw">' + svg + '<figcaption>' + cap + '</figcaption></figure>'; };
      try { if ((lay.wing && cbWing(c, lay)) || cbCut(c, lay)) { var pv = cbPlanSvg(c, lay); if (pv) return fig(pv, 'Plan (top view) · ' + (lay.wing ? (lay.wing.shape || 'L') + '-shape' : 'cut corner')) + fig(wzIso(c, lay), '3D sketch (main box)'); }   /* 361 */
        var ins = arr(lay.places).length || arr(lay.racks).length || lay.use || (lay.inside && lay.inside.furn && lay.inside.furn.on), lv = '';   /* 370: the inside layout — rooms, racks, furniture, AC — on the proposal */
        if (ins) { var pv2 = cbPlanSvg(c, lay); if (pv2) lv = fig(pv2, 'Layout inside · ' + [arr(lay.places).length ? 'rooms' : '', arr(lay.racks).length ? 'racks' : '', lay.inside && lay.inside.furn && lay.inside.furn.on ? 'furniture' : '', lay.inside && lay.inside.elec && +lay.inside.elec.ac ? 'AC' : ''].filter(Boolean).join(', ') + ' (furniture and appliances for design only)'); }
        return fig(wzDims(c, lay), 'Plan (top view) · ' + fLW(lay.L, lay.W)) + lv + fig(wzIso(c, lay), '3D sketch') + fig(wzElev(c, lay, 'front', -1), 'Front wall'); } catch (e) { return ''; } }
    var dims = null, fix = function (v) { return Math.round(v * 100) / 100; };
    if (u === 'area' && num(o.l) && num(o.w)) dims = { a: num(o.l), b: num(o.w), lab: ['Length', 'Width'], cap: 'Plan (top view)', plan: true };
    else if (u === 'face' && num(o.w)) dims = { a: num(o.w), b: num(o.h) || num(m.h && m.h.max) || 6, lab: ['Width', 'Height'], cap: 'Front elevation', panels: m.panels ? price(m, o, PCT).panels : null };
    else if (u === 'length' && num(o.l)) dims = { a: num(o.l), b: num(o.h) || 3.5, lab: ['Length', 'Height'], cap: 'Front elevation (running length)' };
    else if (u === 'fixed' && o.size) { var nn = String(o.size).match(/[\d.]+/g) || [], inch = /in|"|″/i.test(o.size) && !/ft|'/.test(o.size), k = inch ? 1 / 12 : 1; if (nn.length >= 2) dims = { a: fix(+nn[0] * k), b: fix(+nn[nn.length - 1] * k), lab: ['Width', 'Height'], cap: 'Front elevation · ' + o.size, fixed: true }; }
    if (!dims) return '';
    var A = dims.a, B = dims.b, pad = Math.max(A, B) * 0.18 + 1, b = '';
    var dimH = function (x1, x2, y, t) { return '<line x1="' + x1 + '" y1="' + y + '" x2="' + x2 + '" y2="' + y + '" stroke="' + ac + '" stroke-width="' + pad * 0.04 + '"/><text x="' + (x1 + x2) / 2 + '" y="' + (y + pad * 0.42) + '" font-size="' + pad * 0.38 + '" text-anchor="middle" fill="' + ac + '" font-weight="700">' + t + '</text>'; };
    var dimV = function (x, y1, y2, t) { return '<line x1="' + x + '" y1="' + y1 + '" x2="' + x + '" y2="' + y2 + '" stroke="' + ac + '" stroke-width="' + pad * 0.04 + '"/><text x="' + (x + pad * 0.2) + '" y="' + (y1 + y2) / 2 + '" font-size="' + pad * 0.38 + '" fill="' + ac + '" font-weight="700" dominant-baseline="middle">' + t + '</text>'; };
    b += '<rect x="0" y="0" width="' + A + '" height="' + B + '" fill="#F4EEE4" stroke="' + ink + '" stroke-width="' + pad * 0.06 + '"/>';
    if (dims.panels && arr(dims.panels.panels).length) { var xx = 0; arr(dims.panels.panels).forEach(function (pw) { xx += num(pw) || 0; if (xx < A - 0.01) b += '<line x1="' + xx + '" y1="0" x2="' + xx + '" y2="' + B + '" stroke="' + mu + '" stroke-width="' + pad * 0.04 + '"/>'; }); }
    else if (!dims.plan && !dims.fixed) { var n = Math.max(1, Math.round(A / 4)); for (var i = 1; i < n; i++) b += '<line x1="' + A * i / n + '" y1="0" x2="' + A * i / n + '" y2="' + B + '" stroke="#D9CDBB" stroke-width="' + pad * 0.03 + '" stroke-dasharray="' + pad * 0.12 + ' ' + pad * 0.08 + '"/>'; }
    if (!dims.plan) b += '<line x1="' + (-pad * 0.6) + '" y1="' + B + '" x2="' + (A + pad * 0.6) + '" y2="' + B + '" stroke="' + mu + '" stroke-width="' + pad * 0.06 + '"/>';
    b += dimH(0, A, B + pad * 0.55, ftin(A)) + dimV(A + pad * 0.35, 0, B, ftin(B));
    var svg = '<svg viewBox="' + (-pad) + ' ' + (-pad * 0.6) + ' ' + (A + pad * 2.8) + ' ' + (B + pad * 1.9) + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + esc(dims.cap) + '">' + b + '</svg>';
    return '<figure class="pp-dw">' + svg + '<figcaption>' + esc(dims.cap) + ' · ' + esc(dims.lab[0]) + ' ' + ftin(A) + ' × ' + esc(dims.lab[1]) + ' ' + ftin(B) + '</figcaption></figure>';
  }
  function propSite(x, m, o) {   // delivery + installation (last on the proposal), note for the maker, Add to cart
    var inst = m.install && m.install.offered, req = inst && m.install.required, h = '<section class="pp-s" id="ppSite"><h2>Delivery &amp; installation</h2><p class="sub">Your pincode prices the delivery' + (inst ? ' and the installation' : '') + '</p>' + pdpTail(x, m, o, true);
    if (req) h += '<div class="pp-inst"><button type="button" class="on" disabled><b>● Installed by outrr — included</b><small>By your nearest verified outrr installer · <span id="mtoInstTxt"></span></small></button></div>';
    else if (inst) h += '<div class="pp-inst"><button type="button" data-pinst="1" class="' + (o.install ? 'on' : '') + '"><b>' + (o.install ? '● ' : '○ ') + 'Installed by outrr</b><small>By your nearest verified outrr installer · <span id="mtoInstTxt"></span></small></button>' +
      '<button type="button" data-pinst="0" class="' + (!o.install ? 'on' : '') + '"><b>' + (!o.install ? '● ' : '○ ') + 'Install it yourself</b><small>Fixing guide + all hardware in the package.</small></button></div>';
    return h + '<div class="pp-cta" id="ppCta"></div></section>';
  }
  function propGen() {
    var x = PRODS[S.id], m = x.cz, o = S.o, u = m.unit, cab = u === 'cabin', nm = short(x.n), today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    var mats = arr(m.materials).filter(function (y) { return y.name; }), mat = mats.filter(function (y) { return y.name === o.material; })[0] || mats[0], szT = sizeTxt(m, o);
    var row = function (a, b) { return b ? '<div><span>' + esc(a) + '</span><b>' + esc(b) + '</b></div>' : ''; };
    var specs = arr(m.specs).filter(function (s) { return s && s.label && s.value && !/^installation$/i.test(s.label); }), parts = arr(m.parts).length ? arr(m.parts) : specs.filter(isPart).map(function (s) { return { name: s.label, spec: s.value }; }), rest = arr(m.parts).length ? specs : specs.filter(function (s) { return !isPart(s); });
    var h = '<div class="pp-hd"><button type="button" data-pp="back">← Change ' + (cab ? 'in 3D' : 'choices') + '</button><b>Your proposal · ' + esc(nm) + '</b><button type="button" data-pp="close" aria-label="Close">✕</button></div><div class="pp-bd"><div class="pp-w">';
    h += '<section class="pp-s pp-top"><h1>' + esc(nm) + '</h1><div class="meta">' + esc([szT, o.colour, mat && mats.length > 1 ? mat.name : ''].filter(Boolean).join(' · ')) + ' · ' + esc(today) + ' · SKU ' + esc(S.id) + ' · outrr in-house design</div>' +
      '<div class="pp-pics' + (S.snap && cab ? '' : ' one') + '">' + (S.snap && cab ? '<figure><img src="' + S.snap + '" alt="Your design in 3D"><figcaption>Your design (3D)</figcaption></figure>' : '') + '<figure><img src="' + esc(refPhoto(x)) + '" alt="' + esc(x.alt || nm) + '"><figcaption>' + esc(nm) + ' (reference photo' + (cab ? ', for the look' : ' — made to your size and finish') + ')</figcaption></figure></div></section>';
    var dw = genDrawings(x, m, o);
    if (dw) h += '<section class="pp-s"><h2>' + (cab ? 'Plan &amp; views' : 'Drawing') + '</h2><p class="sub">Your size, in feet. The maker sends the full working drawing for your approval before making starts.</p><div class="pp-dws' + (cab ? '' : ' one') + '">' + dw + '</div><p class="pp-note">Indicative drawing — confirmed on the approval drawing after a site check.</p></section>';
    var grp = {}; rest.forEach(function (s) { var g = s.group || 'Details'; (grp[g] = grp[g] || []).push(s); });
    h += '<section class="pp-s"><h2>Specifications</h2><p class="sub">Everything you chose, in one place</p><div class="pp-spec"><h3>Design</h3>' + row('Design', nm) + row('SKU', S.id) + row('Designed by', 'outrr (in-house design)') + row('Made by', 'A verified outrr factory partner') +
      '<h3>Your choices</h3>' + row('Size', szT) + (cab ? (function () { var q0 = null; try { q0 = price(m, o, PCT); } catch (e) {} return q0 && q0.ok ? arr(q0.addons).filter(function (a) { return a.name && a.name !== 'Layout'; }).map(function (a) { return row('Includes', a.name); }).join('') : ''; })() : row((m.labels && m.labels.material) || 'Finish', mat && mat.name)) + row((m.labels && m.labels.colour) || 'Colour', o.colour) +
      arr(m.groups).filter(function (g) { return g.name && arr(g.options).length; }).map(function (g) { return row(g.name, String((o.groups || {})[g.name] || (arr(g.options)[0] || {}).name || '').split(' (')[0]); }).join('') + (arr(m.addons).length ? row('Add-ons', arr(o.addons).length ? o.addons.join(', ') : 'None') : '') +
      Object.keys(grp).map(function (g) { return '<h3>' + esc(g) + '</h3>' + grp[g].map(function (s) { return row(s.label, s.value); }).join(''); }).join('') +
      '<h3>Making &amp; installation</h3>' + row('Made in', (daysTxt(m.make_days) || '15–25 days') + ' after you approve the drawing') + row('Installation', m.install && m.install.offered ? (m.install.required ? 'Included — by your nearest outrr installer' : 'Your choice below — outrr installer or install yourself') : 'By you, with the fixing guide') + '</div></section>';
    h += '<section class="pp-s pp-price"><h2>Price</h2><p class="sub">Incl. GST · delivery' + (m.install && m.install.offered ? ' and installation' : '') + ' for your pincode (enter it below)</p><div class="mto-sum lt" id="mtoSum"></div></section>' + lookProp();
    if (parts.length) h += '<section class="pp-s"><h2>What goes into it</h2><p class="sub">Every part of your ' + esc(nm.toLowerCase()) + '</p><div class="pp-parts">' + parts.map(function (p) { var im = p.img || partImg(p.name + ' ' + p.spec); return '<div class="pp-part">' + (im ? '<img src="' + esc(im) + '" alt="" loading="lazy">' : '<i>' + esc(String(p.name).charAt(0)) + '</i>') + '<div><b>' + esc(p.name) + '</b>' + (p.brand ? '<small>' + esc(p.brand) + '</small>' : '') + '<small>' + esc(p.spec) + '</small></div></div>'; }).join('') + '</div></section>';
    var tech = rest.filter(function (s) { return /\d/.test(s.value); });
    if (tech.length) h += '<section class="pp-s"><h2>Technical specifications</h2><p class="sub">The numbers for your ' + esc(nm.toLowerCase()) + '</p><table class="pp-tech"><tr><th>Part</th><th>Specification</th><th></th></tr>' + tech.map(function (t) { var im = partImg(t.label + ' ' + t.value); return '<tr><td>' + esc(t.label) + '</td><td>' + esc(t.value) + '</td><td>' + (im ? '<img src="' + esc(im) + '" alt="" loading="lazy" style="width:52px;height:40px;object-fit:cover;border-radius:6px">' : '') + '</td></tr>'; }).join('') + '</table></section>';
    var ar = aroundList();
    if (ar.length) h += '<section class="pp-s pp-ar"><h2>Around it — ' + ar.length + ' more thing' + (ar.length > 1 ? 's' : '') + '</h2><p class="sub">From your plan. Pick their designs and add them to the cart from the planner.</p>' + ar.map(function (it) { var c = (AR.m && AR.m.cat && AR.m.cat(it.cat)) || {}; return '<details><summary>' + (c.e || '•') + ' ' + esc(it.label || c.t || it.cat) + ' · ' + esc((+it.w || '') + (it.d ? ' × ' + it.d : '') + ' ft') + '</summary><p>' + esc((c.t || it.cat) + (it.pick && PRODS[it.pick] ? ' · ' + short(PRODS[it.pick].n) : ' · design not picked yet')) + '</p></details>'; }).join('') + '<button type="button" class="pp-more" data-pp="plan">🗺️ Open the plan — choose their designs →</button></section>';
    h += '<section class="pp-s"><h2>Payment terms</h2><p class="sub">Secure online payment — UPI, cards, netbanking</p><div class="pp-terms"><div><b>' + PCT + '%</b><small>Now, with the order — size and options locked</small></div><div><b>' + (100 - PCT) + '%</b><small>Before dispatch, when it is ready (we email the link)</small></div><div><b>With balance</b><small>Delivery' + (m.install && m.install.offered ? ' + installation' : '') + ', paid with the balance</small></div></div><p class="pp-note"><b>Orders ' + fullTxt() + '</b> (all Made to Order in the order, with delivery and installation) <b>are paid 100% when you order</b> — nothing to pay later. Made for you: it can’t be cancelled once making starts. A defect or damage in delivery / fitting is ours to fix.</p></section>';
    h += '<section class="pp-s"><h2>How your order is made</h2><p class="sub">You see and approve everything before making starts</p><div class="pp-steps"><div><b>Order</b>Pay ' + PCT + '% (100% ' + fullTxt() + '), choices locked</div><div><b>Drawing</b>' + (m.drawing === 'no' ? 'Made to your size' : 'Drawing to approve') + '</div><div><b>Making</b>' + esc(daysTxt(m.make_days) || '15–25 days') + ' in the factory</div><div><b>Balance</b>Pay the rest, then dispatch</div><div><b>' + (m.install && m.install.offered ? 'Install' : 'Delivery') + '</b>' + (m.install && m.install.offered ? 'By our installer' + (m.install.required ? '' : ' — or by you') : 'Tracking shared') + '</div></div></section>';
    var faqs = arr(m.faqs).concat([{ q: 'When do I pay the rest?', a: 'You pay ' + PCT + '% now. The rest is paid when it is ready, before dispatch: we email you the link. Orders with Made to Order ' + fullTxt() + ' (with delivery and installation) are paid in full when you order.' }, { q: 'Can I cancel or return it?', a: 'It is made for you, so it can’t be cancelled once production starts or returned for a change of mind. A defect or damage in delivery is fixed by us.' }]);
    h += '<section class="pp-s pp-faq"><h2>Questions</h2>' + faqs.map(function (f) { return '<details><summary>' + esc(f.q) + '</summary><p>' + esc(f.a) + '</p></details>'; }).join('') + '</section>';
    return h + propSite(x, m, o) + '</div></div>';
  }
  window.mtoCustomise = function (skip) { if (!S || !PRODS[S.id]) return; if (skip !== true) return dsGate(function () { window.mtoCustomise(true); }); if (isPg(S.id)) return window.pg3Open(true); if (PRODS[S.id].cz.unit === 'cabin') return window.cbStudio(true); if (isProp(S.id)) return window.cuOpen(true); };
  // which space is it for? (16) — the plan open in this browser and the plans saved in the account; or a new space
  function projLoad() {
    var lp = null; try { lp = JSON.parse(localStorage.getItem('outrr_plan') || 'null'); } catch (e) {}
    var lpOk = lp && lp.site && (arr(lp.items).filter(function (o) { return o && !o._me && o.cat !== 'pergola'; }).length || (lp.site.kind === 'terrace' && arr(lp.site.blocks).length));
    var list = []; if (lpOk) list.push({ local: true, id: lp.pid || 'local', name: lp.pname || 'The plan open on this device', size: lp.site.pw ? lp.site.pw + ' × ' + lp.site.pd + ' ft' : '', kind: lp.site.kind === 'ground' ? 'lawn' : 'terrace', n: arr(lp.items).filter(function (o) { return o && !o._me && o.cat !== 'pergola'; }).length });
    S.proj = 'pending'; S.projAsk = list.length ? { list: list } : null;
    var done = function () { if (S.projAsk && S.projAsk.list.length) { S.proj = null; } else { S.projAsk = null; S.proj = 'same'; } try { p3Draw(); } catch (e) {} };
    if (!window.acToken || !localStorage.getItem('outrr_session')) return done();
    authRpc('my_plans').then(function (r) { if (S.projPicked) return; arr(r).slice(0, 12).forEach(function (p) { if (list.some(function (z) { return z.id === p.id; })) return; list.push({ id: p.id, name: p.name, size: p.size || '', kind: p.kind, n: p.item_count || 0, at: p.updated_at }); }); S.projAsk = list.length ? { list: list } : null; done(); }, done);
    done();
  }
  function projAskUI2() {
    var L = S.projAsk.list, w = isPg(S.id) ? 'pergola' : 'cabin';
    return '<div class="pp-ask"><b>Which space is this ' + w + ' for?</b><p>Pick one of your plans — the ' + w + ' goes on that terrace / lawn, with the things around it. Or start a new one (for another home or client).</p>' +
      L.map(function (p) { return '<button type="button" data-proj="' + esc(p.id) + '">' + esc(p.name) + '<small>' + esc([p.kind === 'lawn' ? 'Lawn' : 'Terrace', p.size, p.n ? p.n + ' thing' + (p.n > 1 ? 's' : '') : '', p.local ? 'open on this device' : ''].filter(Boolean).join(' · ')) + '</small></button>'; }).join('') +
      '<button type="button" data-proj="new">＋ A new space / another project<small>Start fresh — your plans stay saved in your account</small></button></div>';
  }
  async function projPick(id) {
    S.projPicked = true;
    if (id === 'new') { S.proj = 'new'; S.projAsk = null; S.site = null; S.pl = null; draw(); return p3Draw(); }
    var it = (S.projAsk && S.projAsk.list || []).filter(function (p) { return p.id === id; })[0]; S.projAsk = null; S.proj = 'same';
    if (it && !it.local) { var r = await authRpc('plan_get', { p_id: id }); if (r && r.site) { try { localStorage.setItem('outrr_plan', JSON.stringify({ v: 1, step: 1, site: r.site, items: arr(r.items), pid: r.id, pname: r.name, source: r.source || 'planner', su: (r.setup || {}).su || null, bsel: (r.setup || {}).bsel || null, ctabs: (r.setup || {}).ctabs || [] })); if (r.site.kind === 'terrace') localStorage.setItem('outrr_site', JSON.stringify(r.site)); } catch (e) {} } }
    S.site = null; S.pl = null; var sh = sharedSite(); if (sh) { S.site = sh; tsCentre(sh, pgLay()); } else { try { var pl = JSON.parse(localStorage.getItem('outrr_plan') || 'null'); if (pl && pl.site && pl.site.kind === 'ground') S.site = { kind: 'ground' }; } catch (e) {} }
    draw(); p3Draw();
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-proj]'); if (b && S) { e.preventDefault(); e.stopPropagation(); projPick(b.getAttribute('data-proj')); } }, true);

  // ------------------------------------------------------------ 199: before a designer (pergola / cabin) or the planner opens — a blank screen:
  // "Which space is this for?" (the plan open on this device + the plans saved in the account) → else "Where will it go? Lawn / Terrace"
  // 250 (owner): saved plans / designs sorted into their stages as tabs — plans 5 (Design + BOQ by our team), customised designs 3
  var STG5 = [['concept', 'Conceptualisation'], ['proposal', 'Proposal'], ['design', 'Design'], ['boq', 'BOQ'], ['transformation', 'Transformation']];
  function stTabs(tabs, rows, cur, attr, pre) { return '<div class="st-tabs" role="tablist">' + tabs.map(function (z) { var n = rows.filter(function (r) { return (r.stage || 'concept') === z[0]; }).length;
    return '<button type="button" role="tab" aria-selected="' + (z[0] === cur) + '" class="' + (z[0] === cur ? 'on' : '') + '" data-' + attr + '="' + pre + z[0] + '">' + z[1] + (n ? ' <em>' + n + '</em>' : '') + '</button>'; }).join('') + '</div>'; }
  window.mtoSpaceAsk = function (what, cb, opts) {
    propCss(); var d = document.getElementById('spAsk'); if (!d) { d = document.createElement('div'); d.id = 'spAsk'; d.className = 'sp-ov'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); document.body.appendChild(d); }
    var W = what === 'planner' ? 'your plan' : 'this ' + ({ privacy: 'privacy screen' }[what] || what), list = [], st = { step: 'load' };
    var spTab = function () { if (!st.tab) st.tab = (list[0] && list[0].stage) || 'concept'; return st.tab; };   // 250: opens on the tab of the latest plan
    var close = function () { d.classList.remove('open'); document.body.classList.remove('sp-on'); };
    var paint = function () {
      var h = '<div class="sp-hd"><b>' + (what === 'planner' ? 'Plan your space' : what === 'cabin' ? 'Design your cabin' : what === 'pergola' ? 'Design your pergola' : 'See it in your space') + '</b><button type="button" data-sp="x" aria-label="Close">✕</button></div><div class="sp-bd">';
      if (st.step === 'w') h += twPaint();
      else if (st.step === 'src') h += srcPaint();
      else if (st.step === 'load') h += '<p class="sp-sub">Loading your plans…</p>';
      else if (st.step === 'plans' && st.own === 'sh') { shCss(); var shP = SHD.mine.filter(function (z) { return z.kind === 'plan'; }), tb2 = st.tab || ((shP[0] && shP[0].stage) || 'concept');
        h += '<h2>Plans shared with you</h2><p class="sp-sub">Plans others shared with you — open one to see it' + (shP.some(function (z) { return z.role === 'edit'; }) ? ', or change it where you can edit' : '') + '.</p>' + shFilter('sp', 'sh', shP.length) + stTabs(STG5, shP, tb2, 'sp', 'tab:') + '<div class="sp-list">' +
          shP.map(function (z) { if ((z.stage || 'concept') !== tb2) return ''; return '<div class="sp-row"><button type="button" data-sp="sho:' + z.id + '"><i>' + (z.pkind === 'lawn' ? '🌳' : '🏙') + '</i><span><b>' + esc(z.name) + '</b><small>' + esc([z.pkind === 'lawn' ? 'Lawn / garden' : 'Terrace', z.size, z.item_count ? z.item_count + ' thing' + (z.item_count > 1 ? 's' : '') : '', z.editing ? z.editing + ' is editing' : ''].filter(Boolean).join(' · ')) + '</small></span></button>' + shTagBy(z) + '</div>'; }).join('') +
          (shP.some(function (z) { return (z.stage || 'concept') === tb2; }) ? '' : '<p class="sp-sub st-none">No shared plans in ' + esc(STG5.filter(function (z) { return z[0] === tb2; })[0][1]) + '.</p>') + '</div>'; }
      else if (st.step === 'plans') { var tb = spTab(); shCss(); var nShP = what === 'planner' ? SHD.mine.filter(function (z) { return z.kind === 'plan'; }).length : 0; h += '<h2>Which space is ' + esc(W) + ' for?</h2><p class="sp-sub">Pick one of your plans — ' + (what === 'planner' ? 'it opens as you left it' : 'it goes on that terrace / lawn, with the things around it') + '. Or start a new one, for another home or client.</p>' +
        (nShP ? shFilter('sp', 'mine', nShP) : '') + stTabs(STG5, list, tb, 'sp', 'tab:') + '<div class="sp-list">' +
        list.map(function (p, i) { if ((p.stage || 'concept') !== tb) return ''; return '<div class="sp-row"><button type="button" data-sp="p:' + i + '"><i>' + (p.kind === 'lawn' ? '🌳' : '🏙') + '</i><span><b>' + esc(p.name) + '</b><small>' + esc([p.kind === 'lawn' ? 'Lawn / garden' : 'Terrace', p.size, p.n ? p.n + ' thing' + (p.n > 1 ? 's' : '') : '', p.local ? 'open on this device' : p.at ? 'saved ' + new Date(p.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : ''].filter(Boolean).join(' · ')) + '</small></span></button>' + (p.local ? '' : shTagMine('plan', p.id)) + (p.local ? '' : '<div class="sp-acts"><button type="button" data-sp="pren:' + i + '">✎ Rename</button><button type="button" data-sp="pdup:' + i + '">⧉ Duplicate</button><button type="button" data-sp="pdel:' + i + '">🗑 Delete</button></div>') + '</div>'; }).join('') +   // 242: duplicate / delete a saved plan (own plans only — the server checks)
        (list.some(function (p) { return (p.stage || 'concept') === tb; }) ? '' : '<p class="sp-sub st-none">No plans in ' + esc(STG5.filter(function (z) { return z[0] === tb; })[0][1]) + ' yet.</p>') +
        ('<button type="button" data-sp="new" class="sp-new"><i>＋</i><span><b>A new space</b><small>Another home, a client’s site… — your plans stay saved</small></span></button>') + '</div>'; }
      else h += (list.length ? '<button type="button" class="sp-back" data-sp="back">← My plans</button>' : '') + '<h2>Where will ' + esc(W) + ' go?</h2><p class="sp-sub">We set up the space first' + (what === 'planner' ? '' : ', then you design ' + esc(W) + ' on it in 3D') + '.</p><div class="sp-kinds">' +
        '<button type="button" data-sp="k:ground"><i>🌳</i><b>Lawn / garden</b><small>Ground level — a lawn, garden, farmhouse or courtyard</small></button>' +
        '<button type="button" data-sp="tsrc"><i>🏙</i><b>Terrace / rooftop</b><small>Set its size, parapet, mumty, tanks and walls next</small></button></div>';
      var bd0 = d.querySelector('.sp-bd'), sc = bd0 && st._pq === st.step + ':' + st.q ? bd0.scrollTop : 0; st._pq = st.step + ':' + st.q;
      d.classList.toggle('tw-wide', st.step === 'w'); d.innerHTML = h + '</div>'; if (sc) { var bd1 = d.querySelector('.sp-bd'); if (bd1) bd1.scrollTop = sc; }
    };
    if (!d.dataset.w) { d.dataset.w = 1; d.addEventListener('click', function (e) { var b = e.target.closest('[data-sp]'); if (!b || !d._go) return; d._go(b.getAttribute('data-sp')); }); }
    // 221: terrace wizard on the blank screen — every answer is used as given (sizes too); one terrace in 3D to check, edit, confirm
    var TWQ = ['size', 'plan', 'view'];   // 228: size + road → the roof as a plan to drag → 3D
    var TWP = [['100', 'Up to 100 gaj', 25, 36], ['150', '150 gaj', 30, 45], ['200', '200 gaj', 30, 60], ['300', '300 gaj', 45, 60], ['500', '500 gaj', 50, 90], ['1000', '1000 gaj+', 75, 120]];
    var TWM = [['s', 'Small', 8, 12], ['m', 'Standard', 10, 16], ['l', 'Large', 12, 20]];   // staircase room sizes (median of our 70 terraces ≈ 10.5 × 16.5 ft)
    var chip = function (k, on, t) { return '<button type="button" class="' + (on ? 'on' : '') + '" data-sp="w:' + k + '" aria-pressed="' + !!on + '">' + t + '</button>'; };
    var yn = function (k, v, t) { return '<div class="tw-yn"><span>' + t + '</span>' + chip(k + ':1', v === true, 'Yes') + chip(k + ':0', v === false, 'No') + '</div>'; };
    var num2 = function (k1, v1, k2, v2, l1, l2) { var lo = function (k) { return k === 'pw' || k === 'pd' ? 10 : 1; }; return '<div class="tw-wd tw-wd2"><label><span>' + (l1 || 'Width') + '</span>' + szcHtml('data-sp', 'w:twset:' + k1, +v1 || 0, { mode: 'set', min: lo(k1), max: 300, lbl: l1 || 'Width' }) + '</label><label><span>' + (l2 || 'Depth') + '</span>' + szcHtml('data-sp', 'w:twset:' + k2, +v2 || 0, { mode: 'set', min: lo(k2), max: 300, lbl: l2 || 'Depth' }) + '</label></div>'; };   /* 412 */
    var twSync = function () {   // 225: one entry per room / shaft / AC group, each with its own size and place
      var a = st.a, mk = function (key, on, n, dflt) { var L = a[key] = (a[key] || []).slice(0, on ? Math.max(1, +n || 1) : 0); while (on && L.length < Math.max(1, +n || 1)) L.push(dflt()); };
      mk('rl', a.room, a.rn, function () { return { w: +a.rw || 8, d: +a.rd || 12, pos: 'auto' }; });
      mk('sl', a.shaft, a.sn, function () { return { w: +a.sw || 4, d: +a.sd || 6, pos: 'auto' }; });
      mk('al', a.ac, 1, function () { return { n: +a.acn || 2, side: 'auto' }; }); if (a.al[0]) a.al[0].n = Math.max(1, +a.acn || a.al[0].n || 1); };
    var twLearn = function () {   // 227: our 71 real terraces fill in every answer the customer hasn't touched — most of the time they only press Next
      var a = st.a, T = a._t = a._t || {}; if (!TMM || !TMM.suggest) return; var S0 = TMM.suggest(null); if (!T.mpos && S0 && S0.mumty && !a._m0) { a.mpos = S0.mumty.cell; a._m0 = 1; }
      var S = st.sug = TMM.suggest(a.mpos); if (!S) return; st.sug.mumty = S0.mumty; if (!S.lift) return;
      var L = S.lift; if (!T.lift) a.lift = false; if (!T.lsz && L.w) { a.lw = L.w; a.ld = L.d; } if (!T.lpos) a.lpos = L.cells[0] ? L.cells[0][0] : 'auto';
      [['room', 'rn', 'rw', 'rd'], ['shaft', 'sn', 'sw', 'sd']].forEach(function (z) { var X = S[z[0]]; if (!T[z[0]]) a[z[0]] = z[0] === 'shaft';   // 284 (owner): by default only the stairs room + a shaft
        if (!T[z[1]] && z[0] === 'shaft') { a[z[1]] = 1; return; } if (!T[z[1]]) a[z[1]] = X.n; if (X.w) { a[z[2]] = X.w; a[z[3]] = X.d; } });
      twSync(); [['rl', 'room', 'rw', 'rd'], ['sl', 'shaft', 'sw', 'sd']].forEach(function (z) { var cs = S[z[1]].cells; (a[z[0]] || []).forEach(function (r, i) { if (!r.t) r.pos = cs[i] ? cs[i][0] : 'auto'; if (!r.ts) { r.w = a[z[2]]; r.d = a[z[3]]; } }); }); };
    var twHint = function (ty) { var S = st.sug, X = S && S[ty]; if (!X) return ''; var cc = X.cells[0], W = { b: 'back', m: 'middle', f: 'front' }, C = { l: 'left', c: 'centre', r: 'right' };
      return '<p class="tw-lrn">★ ' + X.pct + '% of the ' + S.similar + ' terraces we built with the stairs here have ' + (ty === 'lift' ? 'a lift' : ty === 'room' ? 'a room' : 'a shaft') + (ty !== 'lift' && X.n > 1 ? ' (usually ' + X.n + ')' : '') + (X.w ? ' · about ' + X.w + ' × ' + X.d + ' ft' : '') + (cc ? ' · mostly ' + (W[cc[0][0]] + ' ' + C[cc[0][2]]).replace('middle centre', 'in the middle') + ' (' + cc[1] + '%)' : '') + '. Filled in for you — change only what is different.</p>'; };
    var twDoor = function (t, b) { if (b.door) return b.door; var dx = t.pw / 2 - (b.x + b.w / 2), dz = t.pd / 2 - (b.z + b.d / 2); return Math.abs(dx) / t.pw > Math.abs(dz) / t.pd ? (dx > 0 ? 'right' : 'left') : (dz > 0 ? 'front' : 'back'); };   // = cabin3d: faces the middle unless set
    var twClip = function (t) {   // 229: the plot's outline with its corner cuts (straight = a notch, slant = a diagonal)
      var X = function (v) { return (v / t.pw * 100).toFixed(2) + '%'; }, Z = function (v) { return (v / t.pd * 100).toFixed(2) + '%'; }, P = olGet(t) || olFromCuts(t);   // 244: or any shape
      return 'polygon(' + P.map(function (p) { return X(p[0]) + ' ' + Z(p[1]); }).join(',') + ')'; };
    /* 398 (owner): railing where the parapet is metal / glass — runs on the roof's walls, st.a.rails = st.site.rails = [{p:[x,z], q:[x,z], k: ms | ss | glass}] */
    var rlE = function (t) { return olGet(t) || olFromCuts(t); };
    var rlAll = function (t) { var E = rlE(t); return E.map(function (q, i) { return { p: q.slice(), q: E[(i + 1) % E.length].slice(), k: 'ms' }; }).filter(function (r) { return Math.hypot(r.q[0] - r.p[0], r.q[1] - r.p[1]) > 0.5; }); };
    var rlOn = function (t, r) { var E = rlE(t), n = E.length; for (var i = 0; i < n; i++) { var A = E[i], B = E[(i + 1) % n], dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz); if (L < 0.1) continue;
        var sp = ((r.p[0] - A[0]) * dx + (r.p[1] - A[1]) * dz) / L, sq = ((r.q[0] - A[0]) * dx + (r.q[1] - A[1]) * dz) / L, dp = Math.abs((r.p[0] - A[0]) * dz - (r.p[1] - A[1]) * dx) / L, dq = Math.abs((r.q[0] - A[0]) * dz - (r.q[1] - A[1]) * dx) / L;
        if (dp < 0.7 && dq < 0.7) return { i: i, s: Math.max(0, Math.min(sp, sq)), e: Math.min(L, Math.max(sp, sq)), L: L, A: A, ux: dx / L, uz: dz / L }; } return null; };
    var rlMk = function (t, i, s, len, k) { var E = rlE(t), n = E.length; i = ((i % n) + n) % n; var A = E[i], B = E[(i + 1) % n], L = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L;
      len = Math.max(1, Math.min(L, Math.round(len * 12) / 12)); s = Math.max(0, Math.min(L - len, Math.round(s * 12) / 12)); var r2 = function (v) { return Math.round(v * 1000) / 1000; };
      return { p: [r2(A[0] + ux * s), r2(A[1] + uz * s)], q: [r2(A[0] + ux * (s + len)), r2(A[1] + uz * (s + len))], k: k || 'ms' }; };
    var rlSave = function () { var t = st.site; if (!t) return; t.rails = (st.a.rails || []).filter(function (r) { return rlOn(t, r); }); st.a.rails = t.rails; };
    var rlNear = function (t, x, z) { var E = rlE(t), n = E.length, best = null; for (var i = 0; i < n; i++) { var A = E[i], B = E[(i + 1) % n], dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz); if (L < 0.5) continue;
        var u = Math.max(0, Math.min(L, ((x - A[0]) * dx + (z - A[1]) * dz) / L)), px = A[0] + dx / L * u, pz = A[1] + dz / L * u, d = Math.hypot(x - px, z - pz); if (!best || d < best.d) best = { i: i, u: u, d: d, L: L }; } return best; };
    var rlSvg = function (t) {   // the runs on the roof plan + (adding) every wall to tap
      var E = rlE(t), n = E.length, R = st.a.rails || [], in2 = function (x, z) { return olIn(E, x, z); }, h = '';
      var ins = function (p, q) { var L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / L, nz = (q[0] - p[0]) / L, mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2; if (!in2(mx + nx * 0.6, mz + nz * 0.6)) { nx = -nx; nz = -nz; } return [[p[0] + nx * 0.375, p[1] + nz * 0.375], [q[0] + nx * 0.375, q[1] + nz * 0.375]]; };
      if (st.rlAdd) E.forEach(function (A, i) { var B = E[(i + 1) % n]; if (Math.hypot(B[0] - A[0], B[1] - A[1]) < 1) return; var l = ins(A, B); h += '<line data-rle="' + i + '" x1="' + l[0][0] + '" y1="' + l[0][1] + '" x2="' + l[1][0] + '" y2="' + l[1][1] + '" stroke="#C26445" stroke-opacity=".35" stroke-width="1.4" stroke-dasharray="0.6 0.4"/>'; });
      R.forEach(function (r, j) { if (!rlOn(t, r)) return; var l = ins(r.p, r.q), on = st.rsel === j, c = r.k === 'glass' ? '#4F93A6' : r.k === 'ss' ? '#8D959B' : '#2E2E2E';
        h += '<g data-rl="' + j + '"><line x1="' + l[0][0] + '" y1="' + l[0][1] + '" x2="' + l[1][0] + '" y2="' + l[1][1] + '" stroke="' + (on ? '#C26445' : '#F4EFE7') + '" stroke-width="' + (on ? 1.1 : 0.8) + '"/><line x1="' + l[0][0] + '" y1="' + l[0][1] + '" x2="' + l[1][0] + '" y2="' + l[1][1] + '" stroke="' + c + '" stroke-width="0.14"/><line x1="' + l[0][0] + '" y1="' + l[0][1] + '" x2="' + l[1][0] + '" y2="' + l[1][1] + '" stroke="' + c + '" stroke-width="0.5" stroke-dasharray="0.08 0.34"/>' +
          '<line class="rlhit" x1="' + l[0][0] + '" y1="' + l[0][1] + '" x2="' + l[1][0] + '" y2="' + l[1][1] + '" stroke="transparent" stroke-width="1.4"/></g>'; });
      return '<svg class="tw-rls' + (st.rlAdd ? ' add' : '') + '" viewBox="0 0 ' + t.pw + ' ' + t.pd + '" preserveAspectRatio="none">' + h + '</svg>'; };
    var twCutFix = function () {   // blocks inside a new cut move out towards the middle
      var t = st.site, bad = 0; t.blocks.forEach(function (b, i) { if (!/corner/.test(twHit(t, b, i))) return; var x0 = b.x, z0 = b.z, cx = t.pw / 2 - (b.x + b.w / 2), cz = t.pd / 2 - (b.z + b.d / 2), n = Math.hypot(cx, cz) || 1, ok = false;
        for (var k = 1; k <= 80 && !ok; k++) [[cx / n, cz / n], [Math.sign(cx), 0], [0, Math.sign(cz)]].forEach(function (v) { if (ok) return; b.x = Math.round((x0 + v[0] * k * 0.5) * 2) / 2; b.z = Math.round((z0 + v[1] * k * 0.5) * 2) / 2; twSnap(t, b); if (!twHit(t, b, i)) ok = true; });
        if (!ok) { b.x = x0; b.z = z0; bad++; } }); st.msg = bad ? 'Something is still in the cut corner — drag it out' : ''; st.a.cuts = JSON.parse(JSON.stringify(t.cuts || {})); };
    var twList = function () { var a = st.a, L = []; twSync(); (a.rl || []).forEach(function (r, i) { L.push(['rl', i]); }); (a.sl || []).forEach(function (r, i) { L.push(['sl', i]); }); if (a.ac) L.push(['al', 0]); return L; };   // 226: one screen each
    var twNm = function (k, i) { var a = st.a, n = { rl: a.rl, sl: a.sl }[k]; return k === 'lift' ? 'Lift room' : k === 'al' ? 'AC units' : (k === 'rl' ? 'Room' : 'Shaft') + (n && n.length > 1 ? ' ' + (i + 1) : ''); };
    var twBig = function (key, i, pos, autoT) {   // the same plan as the staircase room's, with what is already placed on it
      var a = st.a, occ = {}, add = function (c, t) { if (c && c !== 'auto' && c !== 'none') (occ[c] = occ[c] || []).push(t); };
      add(a.mpos, 'Stairs'); if (key !== 'lift' && a.lift) add(a.lpos, 'Lift'); (a.rl || []).forEach(function (r, j) { if (!(key === 'rl' && j === i)) add(r.pos, twNm('rl', j)); }); (a.sl || []).forEach(function (r, j) { if (!(key === 'sl' && j === i)) add(r.pos, twNm('sl', j)); }); if (key !== 'al' && a.ac && a.al && a.al[0]) add(a.al[0].pos, 'AC');
      return '<div class="tw-grid">' + ['b', 'm', 'f'].map(function (r) { return ['l', 'c', 'r'].map(function (c) { var k = r + '-' + c, o = occ[k];
        var X = st.sug && st.sug[{ lift: 'lift', rl: 'room', sl: 'shaft' }[key]], us = X && X.cells.filter(function (z) { return z[0] === k; })[0];
        return '<button type="button" data-sp="w:ip:' + key + ':' + i + ':' + k + '" class="' + (pos === k ? 'on' : '') + (o && pos !== k ? ' mu' : '') + '" aria-label="' + ({ b: 'Back', m: 'Middle', f: 'Front' })[r] + ' ' + ({ l: 'left', c: 'centre', r: 'right' })[c] + '">' + (pos === k ? '▣' : '') + (o ? '<small>' + esc(o.join(', ')) + '</small>' : '') + (us ? '<em>★ ' + us[1] + '%</em>' : '') + '</button>'; }).join(''); }).join('') + '<span class="tw-road">▼ road</span></div>' +
        '<p class="tw-tip">★ = where it stands on terraces like yours (% of them)</p><div class="tw-chips" style="margin-top:10px">' + chip('ip:' + key + ':' + i + ':auto', pos === 'auto', autoT) + '</div>'; };
    var twAny = function () { var a = st.a; return a.room || a.shaft || a.ac; };
    var twCell = function (key, i, pos, autoT) {   // a small plan: tap where it is (the staircase room shown), or let us place it
      var a = st.a; return '<div class="tw-mini"><div class="tw-grid tw-g2">' + ['b', 'm', 'f'].map(function (r) { return ['l', 'c', 'r'].map(function (c) { var k = r + '-' + c, mu = a.mpos === k;
        return '<button type="button" data-sp="w:ip:' + key + ':' + i + ':' + k + '" class="' + (pos === k ? 'on' : '') + (mu ? ' mu' : '') + '" aria-label="' + ({ b: 'Back', m: 'Middle', f: 'Front' })[r] + ' ' + ({ l: 'left', c: 'centre', r: 'right' })[c] + '">' + (pos === k ? '■' : mu ? '<small>stairs</small>' : '') + '</button>'; }).join(''); }).join('') + '<span class="tw-road">▼ road</span></div>' +
        '<div class="tw-chips tw-sm2">' + chip('ip:' + key + ':' + i + ':auto', pos === 'auto', autoT) + '</div></div>'; };
    var twCnt = function (k, v) { return '<div class="tw-wd"><label>How many <input type="number" min="1" max="12" inputmode="numeric" data-tw="' + k + '" value="' + (v || 1) + '"></label></div>'; };
    var twRoads = function () { var r = st.a.road; return ['front'].concat(r === 'both' ? ['back'] : r === 'cl' ? ['left'] : r === 'cr' ? ['right'] : []); };
    // 283 (owner): once the roof is confirmed its structure is fixed — plot, shape / cuts, stairs room, rooms, lift, shafts; doors, AC units, temp room, tanks, parapet stay editable
    var RL = function () { return !!(st.site && st.site.roofLock); }, RFX = { mumty: 1, room: 1, lift: 1, shaft: 1 }, twFix = function (b) { return RL() && b && !!RFX[b.type] && !(b.type === 'room' && /tank|counter/i.test(b.name || '')); }   /* 379 (owner): an existing water tank / counter (a CAD 'room' with that name) moves even after the roof is confirmed */, RLM = 'Your roof is confirmed — this can\'t be changed now';
    var TWD = { mumty: [10, 16, 9], lift: [6, 8, 11], shaft: [4, 6, 3], room: [8, 12, 9], ac: [1.2, 3, 2.5], troom: [10, 10, 8] };   // 223: a new block's size (ft)
    var twHit = function (t, b, j) { var P = 0.75; if (b.x < P - 0.01 || b.z < P - 0.01 || b.x + b.w > t.pw - P + 0.01 || b.z + b.d > t.pd - P + 0.01) return 'It doesn\'t fit inside the terrace there';
      if (t.blocks.some(function (o, k) { return k !== j && b.x < o.x + o.w - 0.01 && o.x < b.x + b.w - 0.01 && b.z < o.z + o.d - 0.01 && o.z < b.z + b.d - 0.01; })) return 'It can\'t go on top of another one';
      var OP = olGet(t); if (OP) return olOut(OP, b, 0.75) ? 'That part of the roof is cut — it can\'t go there' : '';
      var CU = t.cuts || {}; if (Object.keys(CU).some(function (k) { var c = CU[k]; if (!c || !c.type) return false; var cx = k[1] === 'l' ? 0 : t.pw - c.a, cz = k[0] === 'b' ? 0 : t.pd - c.b; if (!(b.x < cx + c.a && cx < b.x + b.w && b.z < cz + c.b && cz < b.z + b.d)) return false;
        if (c.type !== 'slant') return true; var px = k[1] === 'l' ? b.x : t.pw - (b.x + b.w), pz = k[0] === 'b' ? b.z : t.pd - (b.z + b.d); return px / c.a + pz / c.b < 1 - 0.01; })) return 'That corner is cut — it can\'t go there'; return ''; };
    var twSnap = function (t, b) { var P = 0.75; if (b.side === 'left') b.x = P; else if (b.side === 'right') b.x = t.pw - P - b.w; else if (b.side === 'back') b.z = P; else if (b.side === 'front') b.z = t.pd - P - b.d;
      b.x = Math.max(P, Math.min(t.pw - P - b.w, b.x)); b.z = Math.max(P, Math.min(t.pd - P - b.d, b.z)); };
    // 239: a block dropped / turned / resized within 1 ft of the parapet or another block sits flush against it (no ½-ft gaps); a small overlap is pushed out instead of refused
    var twMag = function (t, b, j) { var P = 0.75, M1 = 1.05, os = t.blocks.filter(function (o, k) { return k !== j; }), ov = function (a0, a1, b0, b1) { return a0 < b1 - 0.01 && a1 > b0 + 0.01; };
      var ax = function (pos, len, lim, edges) { var c = [[P, Math.abs(pos - P)], [lim - P - len, Math.abs(pos - (lim - P - len))]].concat(edges.map(function (v) { return [v, Math.abs(pos - v)]; })).filter(function (q) { return q[1] <= M1; }).sort(function (a, c2) { return a[1] - c2[1]; })[0]; return c ? c[0] : pos; };
      if (b.side !== 'left' && b.side !== 'right') b.x = ax(b.x, b.w, t.pw, os.filter(function (o) { return ov(b.z, b.z + b.d, o.z, o.z + o.d); }).reduce(function (a, o) { return a.concat([o.x + o.w, o.x - b.w]); }, []));
      if (b.side !== 'back' && b.side !== 'front') b.z = ax(b.z, b.d, t.pd, os.filter(function (o) { return ov(b.x, b.x + b.w, o.x, o.x + o.w); }).reduce(function (a, o) { return a.concat([o.z + o.d, o.z - b.d]); }, []));
      os.forEach(function (o) { if (!(ov(b.x, b.x + b.w, o.x, o.x + o.w) && ov(b.z, b.z + b.d, o.z, o.z + o.d))) return;   // still overlapping a little → out the shortest way
        var px = [o.x + o.w - b.x, o.x - (b.x + b.w)], pz = [o.z + o.d - b.z, o.z - (b.z + b.d)], mx = Math.abs(px[0]) < Math.abs(px[1]) ? px[0] : px[1], mz = Math.abs(pz[0]) < Math.abs(pz[1]) ? pz[0] : pz[1];
        if (Math.min(Math.abs(mx), Math.abs(mz)) > 2.5) return; if (Math.abs(mx) <= Math.abs(mz)) b.x += mx; else b.z += mz; });
      b.x = Math.round(b.x * 100) / 100; b.z = Math.round(b.z * 100) / 100; };
    var twTry = function (j, f) { var t = st.site, b = t.blocks[j]; if (!b) return; var keep = JSON.stringify(b); f(b); twSnap(t, b); twMag(t, b, j); var e = twHit(t, b, j); if (e) { Object.assign(b, JSON.parse(keep)); st.msg = e; } else st.msg = ''; };
    var twEv = function (ev) { var t = st.site; if (!t) return;
      if (ev.t === 'bsel') st.sel = ev.i;
      else if (ev.t === 'block') { var b = t.blocks[ev.i]; if (!b) return; st.sel = ev.i; if (twFix(b)) st.msg = RLM; else if (b.lock) st.msg = 'It is locked — unlock it to move'; else twTry(ev.i, function (q) { q.x = ev.x; q.z = ev.z; }); }
      else if (ev.t === 'sel') st.sel = null;
      twRef(); };
    var twName = function (i) { var t = st.site, b = t.blocks[i], same = t.blocks.filter(function (o) { return o.type === b.type; }); return (TS_KIND[b.type] || [b.type, b.type])[1] + (same.length > 1 ? ' ' + (same.indexOf(b) + 1) : ''); };
    var twPanel = function () {   // 223: the rooms on the roof — pick one (or tap it in 3D) → size + / −, wall, lock, remove; + add another
      var t = st.site, B = t.blocks, i = st.sel, b = i != null ? B[i] : null, h = (st.msg ? '<p class="tw-msg">' + esc(st.msg) + '</p>' : '');
      h += '<div class="tw-on"><span>On the roof</span>' + B.map(function (o, k) { return '<button type="button" data-sp="w:bsel:' + k + '" class="' + (k === i ? 'on' : '') + '">' + (o.lock ? '🔒 ' : '') + esc(twName(k)) + '</button>'; }).join('') + '</div>';
      if (b) { var pm = function (k, lab, v, u) { return '<div class="tw-pm"><span>' + lab + '</span>' + (u ? '<button type="button" data-sp="w:bz:' + k + ':-" aria-label="Less">−</button><b>' + v + u + '</b><button type="button" data-sp="w:bz:' + k + ':+" aria-label="More">+</button>' : szcHtml('data-sp', 'w:bz:' + k, +v || 0, { cls: 'sm' })) + '</div>'; };
        h += '<div class="tw-sel"><div class="tw-selh"><b>' + esc(twName(i)) + '</b><button type="button" data-sp="w:blk" class="' + (b.lock ? 'on' : '') + '">' + (b.lock ? '🔒 Locked' : '🔓 Lock') + '</button><button type="button" data-sp="w:bdel">🗑 Remove</button><button type="button" data-sp="w:bx" aria-label="Done">✕</button></div>' +
          (b.type === 'ac' ? pm('n', 'Units', Math.max(1, Math.round(b.d / 3)), '') : pm('w', 'Width', b.w) + pm('d', 'Length', b.d) + pm('h', 'Height', +b.h || TS_BH[b.type] || 9)) +
          '<p class="tw-h">Against</p><div class="tw-chips tw-sm2">' + TS_WALLS.map(function (wl) { return chip('bwall:' + wl[0], (b.side || 'free') === wl[0], wl[0] === 'free' ? 'No wall (free)' : wl[1]); }).join('') + '</div>' +
          '<p class="tw-tip">' + (b.lock ? 'Locked — it stays where it is.' : 'Drag it in the 3D to move it' + (b.side && b.side !== 'free' ? ' (it slides along the ' + b.side + ' wall)' : '') + '.') + '</p></div>';
      } else h += '<p class="tw-tip">👆 Tap a room in the 3D (or above) to change its size, wall or lock it. Drag it to move it.</p>';
      h += '<p class="tw-h">Add another</p><div class="tw-chips tw-sm2">' + ['mumty', 'lift', 'room', 'troom', 'shaft', 'ac'].map(function (k) { return chip('badd:' + k, false, '+ ' + TS_KIND[k][1]); }).join('') + '</div>';
      return h; };
    var twRef = function () { var p = d.querySelector('#twPn'), m = d.querySelector('#twSm'); if (p) p.innerHTML = twPanel(); if (m) m.innerHTML = twSum(); tw3d(); };
    var twSite = function () {   // the answers → the terrace (ft; x left → right seen from the road, z back → front)
      var a = st.a, P = 0.75, pw = +a.pw, pd = +a.pd, B = [], id = function () { return 'b' + Math.random().toString(36).slice(2, 8); };
      var t = { kind: 'terrace', plot: a.plot || '', pw: pw, pd: pd, par: a.par === '4' ? 4 : 3, rail: false, corner: a.road === 'cl' ? 'left' : a.road === 'cr' ? 'right' : '', road_front: true, road_back: a.road === 'both', high: Object.assign({}, a.high || {}), tanks: !!a.tanks, blocks: B, start: 'wiz' };
      var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }, hit = function (p, q) { return p.x < q.x + q.w - 0.01 && q.x < p.x + p.w - 0.01 && p.z < q.z + q.d - 0.01 && q.z < p.z + p.d - 0.01; };
      var put = function (b, spots) { for (var i = 0; i < spots.length; i++) { var c = Object.assign({}, b, { x: Math.round(clamp(spots[i][0], P, pw - P - b.w) * 2) / 2, z: Math.round(clamp(spots[i][1], P, pd - P - b.d) * 2) / 2 }); if (!B.some(function (o) { return hit(o, c); }) && !inCut(c)) { B.push(c); return c; } } return null; };
      var OL = olGet(a) ? olGet(a) : null; if (OL) { var ox = Math.max.apply(null, OL.map(function (q) { return q[0]; })), oz = Math.max.apply(null, OL.map(function (q) { return q[1]; }));   // 244: the shape follows a new plot size
        if (ox > 0 && oz > 0 && (Math.abs(ox - pw) > 0.01 || Math.abs(oz - pd) > 0.01)) OL = olNorm(OL.map(function (q) { return [q[0] * pw / ox, q[1] * pd / oz]; })); t.outline = OL; }
      if (a.par === 'rail') { a.par = '3'; a.rails = rlAll(t); } t.rails = a.rails || [];   /* 398: railing runs (the old "railing all round" = one run per wall) */
      var inCut = function (q) { if (OL) return olOut(OL, q, 0.75); var CU = a.cuts || {}; return Object.keys(CU).some(function (k) { var c = CU[k]; if (!c || !c.type) return false; var cx = k[1] === 'l' ? 0 : pw - c.a, cz = k[0] === 'b' ? 0 : pd - c.b; return q.x < cx + +c.a && cx < q.x + q.w && q.z < cz + +c.b && cz < q.z + q.d; }); };
      var m = null, g = a.mpos || 'm-l';
      if (g !== 'none') { var row = g[0], col = g[2], onSide = col !== 'c', w = +a.mw, d = +a.md; if (!onSide || row === 'b' && col === 'c') { var lo = Math.max(w, d), sh = Math.min(w, d); w = row === 'b' ? lo : sh; d = row === 'b' ? sh : lo; } else { w = Math.min(+a.mw, +a.md); d = Math.max(+a.mw, +a.md); }
        m = put({ id: id(), type: 'mumty', w: w, d: d, h: 9, side: 'free', door: a.door || '' }, [[col === 'l' ? P : col === 'r' ? pw - P - w : (pw - w) / 2, row === 'b' ? P : row === 'f' ? pd - P - d : (pd - d) / 2]]); }
      var nextTo = function (b) { if (!m) return [[P, P], [pw - P - b.w, P]]; var L = m.x <= P + 0.1, R = m.x + m.w >= pw - P - 0.1;
        return (L || R ? [[m.x + (R ? m.w - b.w : 0), m.z - b.d], [m.x + (R ? m.w - b.w : 0), m.z + m.d]] : []).concat([[m.x + m.w, m.z], [m.x - b.w, m.z], [m.x, m.z + m.d], [m.x, m.z - b.d]]); };
      var cellAt = function (pos, w, d) { var r = pos[0], c = pos[2], x0 = c === 'l' ? P : c === 'r' ? pw - P - w : (pw - w) / 2, z0 = r === 'b' ? P : r === 'f' ? pd - P - d : (pd - d) / 2, L = [[x0, z0]];   // that spot, then the nearest free spots round it
        for (var k = 1; k <= 24; k++) [[k, 0], [-k, 0], [0, k], [0, -k], [k, k], [-k, k], [k, -k], [-k, -k]].forEach(function (o) { L.push([x0 + o[0], z0 + o[1]]); }); return L; };
      var spots = function (pos, b, dflt) { return pos && pos !== 'auto' ? cellAt(pos, b.w, b.d) : dflt; };
      twSync();
      if (a.lift) { var lb = { w: +a.lw, d: +a.ld }; put({ id: id(), type: 'lift', w: lb.w, d: lb.d, h: 11, side: 'free' }, spots(a.lpos, lb, nextTo(lb))); }
      var order = (a.rl || []).map(function (r) { return ['room', r]; }).concat((a.sl || []).map(function (r) { return ['shaft', r]; })); order.sort(function (p, q) { return (p[1].pos === 'auto') - (q[1].pos === 'auto'); });   // the ones with a spot first
      order.forEach(function (o) { var r = o[1], bw = +r.w || 4, bd = +r.d || 6;
        if (o[0] === 'shaft') return put({ id: id(), type: 'shaft', w: bw, d: bd, h: 3, side: 'free' }, spots(r.pos, { w: bw, d: bd }, nextTo({ w: bw, d: bd }).concat([[P, pd * 0.5], [pw - P - bw, pd * 0.5], [pw / 2, P]])));
        var rw = bw, rd = bd, farR = !m || m.x + m.w / 2 < pw / 2; put({ id: id(), type: 'room', w: rw, d: rd, h: 9, side: 'free' }, spots(r.pos, { w: rw, d: rd }, [[farR ? pw - P - rw : P, P], [farR ? P : pw - P - rw, P]].concat(nextTo({ w: rw, d: rd }), [[farR ? pw - P - rw : P, P + rd], [farR ? P : pw - P - rw, P + rd]]))); });
      if (a.ac && a.al[0] && a.al[0].side !== 'auto') { var AS = a.al[0].side, an = Math.max(1, +a.acn || 2), aL = Math.min((AS === 'back' || AS === 'front' ? pw : pd) * 0.6, an * 3), bk = AS === 'back';
        var fr0 = AS === 'front', ap = a.al[0].pos || '', f0 = bk || fr0 ? ({ l: 0.1, c: 0.5, r: 0.9 })[ap[2]] : ({ b: 0.1, m: 0.5, f: 0.9 })[ap[0]]; if (f0 == null) f0 = 0.5; bk = bk || fr0;
        put({ id: id(), type: 'ac', w: bk ? aL : 1.2, d: bk ? 1.2 : aL, h: 2.5, side: AS }, [f0, f0 - 0.15, f0 + 0.15, f0 - 0.3, f0 + 0.3, 0.5, 0.05, 0.95].map(function (f) { f = Math.max(0, Math.min(1, f)); return bk ? [(pw - aL) * f, fr0 ? pd - P - 1.2 : P] : [AS === 'right' ? pw - P - 1.2 : P, (pd - aL) * f]; })); }
      else if (a.ac) { var n = Math.max(1, +a.acn || 2), al = Math.min(pd * 0.6, n * 3), sideR = m ? m.x + m.w / 2 < pw / 2 : true, aw = 1.2; put({ id: id(), type: 'ac', w: aw, d: al, h: 2.5, side: sideR ? 'right' : 'left' }, [0.3, 0.55, 0.15, 0.7, 0.42, 0.85, 0.05].map(function (f) { return [sideR ? pw - P - aw : P, pd * f]; }).concat([0.3, 0.55, 0.15, 0.7, 0.85].map(function (f) { return [sideR ? P : pw - P - aw, pd * f]; }))); }
      var CU = OL ? {} : a.cuts || {}; Object.keys(CU).forEach(function (k) { var c = CU[k]; if (!c || (c.type !== 'notch' && c.type !== 'slant')) return; t.cuts = t.cuts || {}; t.cuts[k] = { type: c.type, a: Math.round(+c.a * 2) / 2, b: Math.round(+c.b * 2) / 2 };   // 223: any corner, straight or slant
        var cx = k[1] === 'l' ? 0 : pw - c.a, cz = k[0] === 'b' ? 0 : pd - c.b; for (var i = B.length - 1; i >= 0; i--) { var q = B[i]; if (q.x < cx + +c.a && cx < q.x + q.w && q.z < cz + +c.b && cz < q.z + q.d) B.splice(i, 1); } });
      B.forEach(function (q) { var L = q.x <= P + 0.3, R = q.x + q.w >= pw - P - 0.3, Bk = q.z <= P + 0.3, F = q.z + q.d >= pd - P - 0.3; if (q.type === 'ac') { if (q.side !== 'back') q.side = q.x + q.w / 2 < pw / 2 ? 'left' : 'right'; return; } q.side = (L || R) && !Bk && !F ? (L ? 'left' : 'right') : Bk && !L && !R ? 'back' : F && !L && !R ? 'front' : 'free'; });
      return t;
    };
    var tw3d = function () { var el = d.querySelector('#tw3d'); if (!el) return; var go = function (mm) { try { if (!st.site) st.site = twSite(); var first = el.dataset.on !== '1'; el.dataset.on = '1'; mm.show(el, { site: st.site, items: [], measure: !!st.meas }, { view: st.meas ? 'top' : '3d', place: false, on: twEv }); setTimeout(function () { try { mm.resize(); if (first) mm.home(); } catch (e) {} }, 60); } catch (e) {} };
      if (d._s3) return go(d._s3); new Function('u', 'return import(u)')('/space3d.js?v=303').then(function (mm) { d._s3 = mm; go(mm); }, function () {}); };
    var twSum = function () {   // 222: every answer under the 3D, each with Change
      var a = st.a, S0 = st.site, tc = function (ty) { if (!S0) return ty === 'lift' ? (a.lift ? a.lw + ' × ' + a.ld + ' ft' : '') : ty === 'room' ? (a.room ? (a.rn || 1) + ' × (' + a.rw + ' × ' + a.rd + ' ft)' : '') : (a.shaft ? (a.sn || 1) + ' × (' + a.sw + ' × ' + a.sd + ' ft)' : '');
        return S0.blocks.filter(function (o) { return o.type === ty; }).map(function (o) { return o.w + ' × ' + o.d + ' ft'; }).join(', '); };
      var G = { b: 'back', m: 'middle', f: 'front' }, C = { l: 'left', c: 'centre', r: 'right' }, rows = [
        [0, 'Terrace', szTxt(a.pw) + ' × ' + szTxt(a.pd) + (a.plot ? ' (' + a.plot + ' gaj)' : '')],
        [1, 'Road', ({ front: 'In front', both: 'Front and back', cl: 'Corner — front + left', cr: 'Corner — front + right' })[a.road]],
        [2, 'Staircase room', a.mpos === 'none' ? 'None' : (G[a.mpos[0]] + ' ' + C[a.mpos[2]]).replace('middle centre', 'in the middle') + ' · ' + a.mw + ' × ' + a.md + ' ft · door to the ' + ({ front: 'road side', back: 'back', left: 'left', right: 'right' })[a.door || 'front']],
        [3, 'Lift room', tc('lift') || 'No'],
        [4, 'Water tanks', a.tanks ? 'Yes, on the mumty' : 'No'],
        [a.room ? 5 : 4, 'Rooms / washrooms', tc('room') || 'No'],
        [a.shaft ? 5 : 4, 'Shafts / ducts', tc('shaft') || 'No'],
        [a.ac ? 5 : 4, 'AC outdoor units', S0 ? (S0.blocks.filter(function (o) { return o.type === 'ac'; }).reduce(function (n, o) { return n + Math.max(1, Math.round(o.d / 3)); }, 0) || 'No') + '' : a.ac ? a.acn + '' : 'No'],
        [6, 'Parapet', ({ '3': 'Wall about 3 ft', '4': 'Wall 4 ft or more', rail: 'Railing / glass' })[a.par]],
        [7, 'Higher wall next door', Object.keys(a.high || {}).filter(function (k) { return a.high[k]; }).join(', ') || 'None'],
        [7, 'Corners cut', Object.keys(a.cuts || {}).map(function (k) { var c = a.cuts[k]; return (TS_CUTS.filter(function (z) { return z[0] === k; })[0] || [0, k])[1] + ' ' + (c.type === 'slant' ? 'slant' : 'straight') + ' ' + c.a + ' × ' + c.b + ' ft'; }).join(', ') || 'None']];
      return '<div class="tw-sum">' + rows.map(function (r) { return '<div><span>' + r[1] + '</span><b>' + esc(r[2] || '') + '</b><button type="button" data-sp="w:go:' + r[0] + '">Change</button></div>'; }).join('') + '</div>';
    };
    var twPaint = function () {
      if (TWQ[st.q] !== 'view') twLearn();
      var a = st.a, q = TWQ[st.q], h = '<div class="tw-dots">' + TWQ.map(function (z, i) { return '<i class="' + (i <= st.q ? 'on' : '') + '"></i>'; }).join('') + '</div>';
      if (q === 'size') h += '<!--L--><div class="tw-szp"><div class="tw-szb" style="aspect-ratio:' + (+a.pw || 30) + '/' + (+a.pd || 40) + ';--r:' + ((+a.pw || 30) / (+a.pd || 40)).toFixed(3) + '"><span>' + (+a.pw ? szTxt(+a.pw) : '?') + ' × ' + (+a.pd ? szTxt(+a.pd) : '?') + '</span><i>▼ road</i>' + (a.road === 'both' ? '<i class="tw-szt">▲ road</i>' : a.road === 'cl' ? '<i class="tw-szl">road ◀</i>' : a.road === 'cr' ? '<i class="tw-szr">▶ road</i>' : '') + '</div></div><!--/L-->' + '<h2>How big is the terrace?</h2><p class="sp-sub">Pick the plot, or type the open roof size — width (left → right as you face the road) × depth (back → front).</p><div class="tw-chips">' + TWP.map(function (p) { return chip('plot:' + p[0], a.plot === p[0], p[1] + '<small>' + p[2] + ' × ' + p[3] + ' ft</small>'); }).join('') + '</div>' + num2('pw', a.pw, 'pd', a.pd) + '<p class="tw-h">Road on which side?</p><div class="tw-chips">' + [['front', '⬇ Front'], ['both', '⇅ Front + back'], ['cl', '↙ Front + left'], ['cr', '↘ Front + right']].map(function (z) { return chip('road:' + z[0], a.road === z[0], z[1]); }).join('') + '</div>' + (window.OUTRR_GMK ? '<div class="tw-chips tw-sm2">' + chip('sat', false, '🛰 See my roof from above') + '</div><p class="tw-h" style="font-weight:400;font-size:12.5px">Not sure of the size? Look at your roof on the satellite map and measure it.</p>' : '');
      else if (q === 'road') h += '<h2>Where is the road?</h2><p class="sp-sub">We draw the terrace as you see it standing on the road.</p><div class="sp-list">' +
        [['front', '⬇', 'In front', 'Most builder floors'], ['both', '⇅', 'Front and back', 'Road on two sides'], ['cl', '↙', 'Corner — front + left', 'Corner plot'], ['cr', '↘', 'Corner — front + right', 'Corner plot']].map(function (r) { return '<button type="button" data-sp="w:road:' + r[0] + '" class="' + (a.road === r[0] ? 'on' : '') + '"><i>' + r[1] + '</i><span><b>' + r[2] + '</b><small>' + r[3] + '</small></span></button>'; }).join('') + '</div>';
      else if (q === 'mumty') { h += '<h2>The staircase room (mumty)</h2><p class="sp-sub">Tap where it is — standing on the road, looking at the terrace.' + (st.sug && st.sug.mumty ? ' ★ = where it is on ' + st.sug.mumty.pct + '% of the ' + st.sug.n + ' terraces we built.' : '') + '</p><div class="tw-grid">' +
          ['b', 'm', 'f'].map(function (r) { return ['l', 'c', 'r'].map(function (c) { var k = r + '-' + c; return '<button type="button" data-sp="w:mpos:' + k + '" class="' + (a.mpos === k ? 'on' : '') + '" aria-label="' + ({ b: 'Back', m: 'Middle', f: 'Front' })[r] + ' ' + ({ l: 'left', c: 'centre', r: 'right' })[c] + '">' + (a.mpos === k ? '▣' : '') + (st.sug && st.sug.mumty && st.sug.mumty.cell === k ? '<em>★ ' + st.sug.mumty.pct + '%</em>' : '') + '</button>'; }).join(''); }).join('') + '<span class="tw-road">▼ road</span></div>' +
          '<div class="tw-chips" style="margin-top:10px">' + chip('mpos:none', a.mpos === 'none', '✕ No mumty on this terrace') + '</div>';
        if (a.mpos !== 'none') h += '<p class="tw-h">Its size</p><div class="tw-chips">' + TWM.map(function (z) { return chip('msz:' + z[0], +a.mw === z[2] && +a.md === z[3], z[1] + '<small>' + z[2] + ' × ' + z[3] + ' ft</small>'); }).join('') + '</div>' + num2('mw', a.mw, 'md', a.md, 'Width', 'Length') +
          '<p class="tw-h">Its door opens towards</p><div class="tw-chips">' + [['front', '⬇ The road side'], ['back', '⬆ The back'], ['left', '⬅ Left'], ['right', '➡ Right']].map(function (z) { return chip('door:' + z[0], a.door === z[0], z[1]); }).join('') + '</div>';
      }
      else if (q === 'lift') h += '<h2>Is there a lift room?</h2>' + twHint('lift') + yn('lift', a.lift, 'Lift room on the terrace') + (a.lift ? '<p class="tw-h">Where is it? Tap its spot</p>' + twBig('lift', 0, a.lpos || 'auto', 'Next to the stairs (usual)') + '<p class="tw-h">Its size</p>' + num2('lw', a.lw, 'ld', a.ld) : '');
      else if (q === 'built') h += '<h2>What else is already built?</h2><p class="sp-sub">With sizes, so the design keeps space for them.</p>' +
        yn('tanks', a.tanks, 'Water tanks (on the mumty)') +
        yn('room', a.room, 'Rooms / washrooms on the terrace') + twHint('room') + (a.room ? twCnt('rn', a.rn) : '') +
        yn('shaft', a.shaft, 'Shafts or ducts') + twHint('shaft') + (a.shaft ? twCnt('sn', a.sn) : '') +
        yn('ac', a.ac, 'AC outdoor units') + (a.ac ? twCnt('acn', a.acn) : '') + '<p class="sp-sub" style="margin-top:14px">Next: the size and place of each one.</p>';
      else if (q === 'place') { var PL = twList(), cur = PL[Math.min(st.pi || 0, PL.length - 1)] || ['rl', 0], k0 = cur[0], i9 = cur[1], it0 = (a[k0] || [])[i9] || {};
        h += '<p class="tw-h" style="margin:0 0 4px;color:#7A7268">' + ((st.pi || 0) + 1) + ' of ' + PL.length + '</p><h2>Where ' + (k0 === 'al' ? 'are the AC outdoor units' : 'is the ' + twNm(k0, i9).toLowerCase()) + '?</h2><p class="sp-sub">Tap its spot — standing on the road, looking at the terrace. What you placed already is shown.</p>' +
          twBig(k0, i9, k0 === 'al' ? (it0.pos || 'auto') : it0.pos, k0 === 'rl' ? 'Not sure — we place it (a back corner)' : k0 === 'al' ? 'Not sure — we place them' : 'Not sure — next to the stairs (usual)') +
          (k0 === 'al' ? '<p class="sp-sub" style="margin-top:14px">' + a.acn + ' unit' + (a.acn > 1 ? 's' : '') + ' — they stand along the wall nearest that spot.</p>' : '<p class="tw-h">Its size</p>' + num2(k0 + '.' + i9 + '.w', it0.w, k0 + '.' + i9 + '.d', it0.d)); }
      else if (q === 'walls') { var rs = twRoads(); h += '<h2>Neighbours and corners</h2><p class="sp-sub">A higher wall next door already gives privacy on that side.</p><p class="tw-h">Neighbour\'s wall higher than yours?</p><div class="tw-chips">' +
          [['left', '⬅ Left'], ['back', '⬆ Back'], ['right', '➡ Right']].filter(function (z) { return rs.indexOf(z[0]) < 0; }).map(function (z) { return chip('high:' + z[0], !!(a.high || {})[z[0]], ((a.high || {})[z[0]] ? '✓ ' : '') + z[1]); }).join('') + chip('high:none', !Object.keys(a.high || {}).some(function (k) { return a.high[k]; }), 'No, none') + '</div>' +
          '<p class="tw-h">Is a corner cut off? (L-shape, a slanted corner)</p><p class="sp-sub" style="margin:-4px 0 8px">Front = the road side.</p>' + TS_CUTS.map(function (ck) { var c = (a.cuts || {})[ck[0]] || {}, on = c.type === 'notch' || c.type === 'slant';
            return '<div class="tw-cut"><b>' + ck[1] + '</b><div class="tw-chips">' + chip('cut:' + ck[0] + ':', !on, 'No cut') + chip('cut:' + ck[0] + ':notch', c.type === 'notch', '⌐ Straight') + chip('cut:' + ck[0] + ':slant', c.type === 'slant', '◸ Slant') + '</div>' + (on ? num2('ca:' + ck[0], c.a, 'cb:' + ck[0], c.b, 'Across', 'Deep') : '') + '</div>'; }).join(''); }
      else if (q === 'par') h += '<h2>The boundary wall (parapet)</h2><p class="sp-sub">It decides how much privacy screen you need.</p><div class="sp-list">' +
        [['3', '▁', 'Wall about 3 ft', 'Most terraces'], ['4', '▂', 'Wall 4 ft or more', 'Already private'], ['rail', '┼', 'Railing / glass', 'Open view']].map(function (r) { return '<button type="button" data-sp="w:par:' + r[0] + '" class="' + (a.par === r[0] ? 'on' : '') + '"><i>' + r[1] + '</i><span><b>' + r[2] + '</b><small>' + r[3] + '</small></span></button>'; }).join('') + '</div>';
      else if (q === 'plan') { if (!st.site && !TMM && TMP) { TMP.then(function () { if (TWQ[st.q] === 'plan') paint(); }); return h + '<p class="sp-sub">Loading…</p>'; }
        if (!st.site) { twLearn(); st.site = twSite(); }
        var t = st.site, sb = t.blocks[st.sel], IC = { mumty: 'Stairs', lift: 'Lift', room: 'Room', shaft: 'Shaft', ac: 'AC', troom: 'Temp room' };   /* 376: words only, like the planner (no emojis) */
        h += '<h2>Your roof</h2>' + (st.fromPdf ? '<div class="tw-pdf"><b>📄 Drawn from your layout</b> — check it against your drawing' + (st.bg ? ' (shown behind)' : '') + '. <b>Built anything after this drawing?</b> Add it with the + buttons below.' + (st.fromPdf.team || st.fromPdf.left == null ? '' : '<small>' + st.fromPdf.left + ' of 2 layout uploads left on this account</small>') + '</div>' : '') +
          (st.shp ? '<p class="sp-sub">The outline of your roof — cut any wall, move corners, or start from a shape.</p>' : (RL() ? '<p class="tw-lockn">🔒 Roof confirmed — its size, shape, cuts, stairs room, rooms, lift and shafts are fixed. You can still change door sides, AC units, the temp room, tanks and parapet.</p>' : '<p class="sp-sub">Drag to move · tap to resize · Change shape for the outline · Wall on a side for a higher wall next door</p>')) + '<div class="tw-chips tw-sm2" style="margin:-6px 0 4px">' + (RL() ? '' : chip('shp', !!st.shp, st.shp ? '✓ Shape done' : 'Change shape')) + (st.shp ? '' : chip('pmeas', !!st.pmeas, '' + (st.pmeas ? 'Hide' : 'Show') + ' measurements')) + (st.bg ? chip('pbg', !!st.bgOn, '👁 ' + (st.bgOn ? 'Hide' : 'Show') + ' my drawing') : '') + (window.OUTRR_GMK ? chip('sat', false, '🛰 My roof from above') : '') + '</div>' + (st.msg ? '<p class="tw-msg">' + esc(st.msg) + '</p>' : '') +
          '<!--L--><div class="tw-zw' + ((st.tz || 1) > 1 ? ' on' : '') + '"><div class="tw-zb"><button type="button" data-sp="w:tz:-" aria-label="Zoom out"' + ((st.tz || 1) <= 1 ? ' disabled' : '') + '>−</button><span>' + Math.round((st.tz || 1) * 100) + '%</span><button type="button" data-sp="w:tz:+" aria-label="Zoom in"' + ((st.tz || 1) >= 4 ? ' disabled' : '') + '>+</button>' + ((st.tz || 1) > 1 ? '<button type="button" data-sp="w:tz:1" aria-label="Fit">⤢</button>' : '') + '</div><div class="tw-plw' + (st.pmeas ? ' tw-meas' : '') + (st.shp ? ' tw-plw-shp' : '') + '" style="' + ((st.tz || 1) > 1 ? 'transform:scale(' + st.tz + ');transform-origin:0 0;' : '') + 'aspect-ratio:' + t.pw + '/' + t.pd + ';height:' + (twWide() ? 'min(calc(100dvh - ' + (st.shp ? 230 : 170) + 'px),calc((100vw - ' + (st.shp ? 560 : 500) + 'px) * ' + (t.pd / t.pw).toFixed(3) + '))' : 'min(50vh,' + Math.round((st.shp ? 270 : 330) * t.pd / t.pw) + 'px)') + '">' + (st.shp ? shSvg(t) : '') +
          ['back', 'left', 'right'].filter(function (sd) { return !st.shp && twRoads().indexOf(sd) < 0; }).map(function (sd) { var on = !!(t.high || {})[sd];   // 230: tap a wall → the neighbour's wall there is higher
            var hl = ((t.hw || {})[sd] || {}).l, full = sd === 'back' ? t.pw : t.pd, pc = Math.min(100, (hl || full) / full * 100);
            return '<i class="tw-hw tw-hw-' + sd + (on ? ' on' : '') + '" style="' + (sd === 'back' ? 'right:auto;width:' + pc + '%' : 'bottom:auto;height:' + pc + '%') + '"></i><button type="button" class="tw-hb tw-hb-' + sd + (on ? ' on' : '') + '" data-sp="w:phigh:' + sd + '" aria-pressed="' + on + '">' + (on ? 'High wall' : 'Wall') + '</button>'; }).join('') +
          (st.pmeas && !st.shp && p2Get(function () { paint(); }) ? P2M.dimsSvg(t, []) : '') +
          (st.bg && st.bgOn ? '<img class="tw-bg" src="' + st.bg + '" alt="">' : '') + '<div class="tw-pl' + (st.shp ? ' tw-pl-dim' : '') + '" style="clip-path:' + twClip(t) + '">' + t.blocks.map(function (b, i) {
            return '<div data-blk="' + i + '" class="tw-b tw-' + b.type + (i === st.sel ? ' on' : '') + (twFix(b) ? ' tw-fx' : '') + '" style="left:' + (b.x / t.pw * 100) + '%;top:' + (b.z / t.pd * 100) + '%;width:' + (b.w / t.pw * 100) + '%;height:' + (b.d / t.pd * 100) + '%"><span style="font-size:' + Math.max(7, Math.min(12, Math.min(b.w, b.d * 2) * 2.4)).toFixed(1) + 'px">' + (b.pent ? 'Penthouse' : b.name ? esc(b.name) : IC[b.type] || b.type) + '</span>' + (b.type === 'mumty' || b.type === 'room' || b.type === 'lift' || b.type === 'troom' ? '<i class="tw-door tw-door-' + twDoor(t, b) + '"></i>' : '') + '</div>'; }).join('') +
          '</div>' + (st.shp ? '' : rlSvg(t)) + '<i class="tw-rd">▼ road</i>' + (a.road === 'cl' ? '<i class="tw-rd tw-rl">road ◀</i>' : a.road === 'cr' ? '<i class="tw-rd tw-rr">▶ road</i>' : a.road === 'both' ? '<i class="tw-rd tw-rb">▲ road</i>' : '') + '</div></div><!--/L-->';   /* 345: zoom wrapper */
        if (st.shp) h += shPanel(t); else {
        if (st.hsel && (t.high || {})[st.hsel]) { var ho = (t.hw || {})[st.hsel] || {}, hf = st.hsel === 'back' ? t.pw : t.pd;
          h += '<div class="tw-ed"><b>🧱 ' + ({ left: 'Left', right: 'Right', back: 'Back' })[st.hsel] + ' neighbour wall</b><span>Height</span>' + szcHtml('data-sp', 'w:phz:h', +((+ho.h || 12)) || 0, { cls: 'sm' }) + '<span>Length</span>' + szcHtml('data-sp', 'w:phz:l', +(Math.min(+ho.l || hf, hf)) || 0, { cls: 'sm' }) + '' +
            '<div class="tw-chips tw-sm2" style="width:100%"><span style="align-self:center;font-size:12px;color:#7A7268">ft · length from the ' + (st.hsel === 'back' ? 'left' : 'back') + '</span>' + chip('phoff:' + st.hsel, false, 'Not higher') + '</div><button type="button" data-sp="w:phigh:' + st.hsel + '" aria-label="Done">✓</button></div>'; }
        if (st.csel) { var cc = (t.cuts || {})[st.csel] || {}, cn = (TS_CUTS.filter(function (z) { return z[0] === st.csel; })[0] || [0, ''])[1];
          h += '<div class="tw-ed"><b>✂ ' + cn + '</b><div class="tw-chips tw-sm2">' + chip('pcut:' + st.csel + ':', !cc.type, 'No cut') + chip('pcut:' + st.csel + ':notch', cc.type === 'notch', '⌐ Straight') + chip('pcut:' + st.csel + ':slant', cc.type === 'slant', '◸ Slant') + '</div>' +
            (cc.type ? '<span>Across</span>' + szcHtml('data-sp', 'w:pcz:a', +(cc.a) || 0, { cls: 'sm' }) + '<span>Deep</span>' + szcHtml('data-sp', 'w:pcz:b', +(cc.b) || 0, { cls: 'sm' }) + '' : '') +
            '<button type="button" data-sp="w:csel:' + st.csel + '" aria-label="Done">✓</button></div>'; }
        var RS = st.rsel != null && (st.a.rails || [])[st.rsel], RO = RS && rlOn(t, RS);
        if (st.rlAdd) h += '<div class="tw-ed"><b>Railing</b><span style="flex:1 1 100%">Tap the wall where the railing is — then drag it into place and set its length.</span><button type="button" data-sp="w:rladd" aria-label="Cancel">✕</button></div>';
        if (RO) { var fq2 = function (v) { return fi(v).replace("'-", '′ ').replace('"', '″').replace(/ 0″$/, ''); };
          h += '<div class="tw-ed tw-rled"><b>Railing · ' + fq2(RO.e - RO.s) + '</b>' +
            '<div class="tw-rlr"><span>Length</span>' + szcHtml('data-sp', 'w:rlz:l', RO.e - RO.s, { min: 1, max: RO.L, cls: 'sm', lbl: 'Length' }) + '</div>' +
            '<div class="tw-rlr"><span>From the corner</span>' + szcHtml('data-sp', 'w:rlz:s', RO.s, { min: 0, max: RO.L, cls: 'sm', lbl: 'From the corner' }) + '</div>' +
            '<div class="tw-chips tw-sm2" style="width:100%;margin:4px 0"><span style="align-self:center;font-size:12px;color:#7A7268">Made of</span>' + chip('rlk:ms', RS.k !== 'ss' && RS.k !== 'glass', 'MS (black)') + chip('rlk:ss', RS.k === 'ss', 'Stainless steel') + chip('rlk:glass', RS.k === 'glass', 'Glass') + '</div>' +
            '<div class="tw-chips tw-sm2" style="width:100%;margin:0 0 4px">' + chip('rlfull', RO.s < 0.05 && RO.e > RO.L - 0.05, 'Whole wall') + '</div>' +
            '<button type="button" data-sp="w:rlturn" aria-label="Next wall">↻ Next wall</button><button type="button" data-sp="w:rldel" aria-label="Remove">🗑</button><button type="button" data-sp="w:rlx" aria-label="Done">✓</button><span style="flex:1 1 100%;font-size:11.5px;color:#7A7268">Drag it on the plan to move it along the wall or onto another wall.</span></div>'; }
        if (sb && twFix(sb)) h += '<div class="tw-ed"><b>🔒 ' + (sb.pent ? 'Penthouse' : IC[sb.type] || '') + ' · ' + sb.w + ' × ' + sb.d + ' ft</b>' + (sb.type !== 'shaft' ? '<div class="tw-chips tw-sm2" style="width:100%;margin:4px 0"><span style="align-self:center;font-size:12px;color:#7A7268">Door</span>' + [['back', '⬆'], ['left', '⬅'], ['right', '➡'], ['front', '⬇ road side']].map(function (z) { return chip('pdoor:' + z[0], twDoor(t, sb) === z[0], z[1]); }).join('') + '</div>' : '<span>Fixed</span>') + '<button type="button" data-sp="w:bx" aria-label="Done">✓</button></div>';
        else if (sb) h += '<div class="tw-ed"><b>' + (sb.pent ? 'Penthouse' : IC[sb.type] || '') + '</b>' + (sb.type === 'ac' ? '<span>Units</span>' + '<button type="button" data-sp="w:bz:n:-">−</button><em>' + Math.max(1, Math.round(sb.d / 3)) + '</em><button type="button" data-sp="w:bz:n:+">+</button>' + ''
          : '<span>W</span>' + szcHtml('data-sp', 'w:bz:w', +(sb.w) || 0, { cls: 'sm' }) + '<span>L</span>' + szcHtml('data-sp', 'w:bz:d', +(sb.d) || 0, { cls: 'sm' }) + '') +
          (sb.type === 'troom' ? '<div class="tw-chips tw-sm2" style="width:100%;margin:4px 0"><span style="align-self:center;font-size:12px;color:#7A7268">Walls of</span>' + chip('tmat:net', sb.mat !== 'pvc', 'Net (jaal)') + chip('tmat:pvc', sb.mat === 'pvc', 'PVC sheet') + '</div>' : '') + (sb.type === 'mumty' || sb.type === 'room' || sb.type === 'lift' || sb.type === 'troom' ? '<div class="tw-chips tw-sm2" style="width:100%;margin:4px 0"><span style="align-self:center;font-size:12px;color:#7A7268">Door</span>' + [['back', '⬆'], ['left', '⬅'], ['right', '➡'], ['front', '⬇ road side']].map(function (z) { return chip('pdoor:' + z[0], twDoor(t, sb) === z[0], z[1]); }).join('') + '</div>' : '') +
          '<button type="button" data-sp="w:brot" aria-label="Turn">↻</button><button type="button" data-sp="w:bdel" aria-label="Remove">🗑</button><button type="button" data-sp="w:bx" aria-label="Done">✓</button></div>';
        h += '<div class="tw-chips tw-sm2 tw-add">' + (RL() ? ['troom', 'ac'] : ['mumty', 'lift', 'room', 'troom', 'shaft', 'ac']).map(function (k) { return chip('badd:' + k, false, '+ ' + IC[k]); }).join('') + '</div>' +
          '<div class="tw-chips tw-sm2 tw-add">' + chip('ptank', t.tanks, 'Tanks on stairs') + [['3', 'Wall 3 ft'], ['4', 'Wall 4 ft+']].map(function (z) { return chip('ppar:' + z[0], a.par === z[0], z[1]); }).join('') + chip('rladd', st.rlAdd, '+ Railing') + chip('rlall', false, 'Railing all round') + '</div>';
        }
      }
      else { if (!st.site) st.site = twSite();
        h += '<h2>Your terrace in 3D</h2><p class="sp-sub">Turn it round and check it — then confirm.</p><!--L--><div id="tw3d" class="tw3d"></div><!--/L-->';
      }
      if (q === 'view' && st.dsgAsk) { var DI = dsgItems(), fq = function (v) { return fi(v).replace("'-", '′ ').replace('"', '″').replace(/ 0″$/, ''); }, KN = { cabin: 'Porta cabin', pergola: 'Pergola', deck: 'Deck', bar: 'Bar counter', counter: 'Food counter', fbench: 'Fixed seating', sofa: 'Sofa', dining: 'Dining', water: 'Water feature', feature: 'Feature wall', vgarden: 'Vertical garden', planter: 'Planter', privacy: 'Privacy screen', turf: 'Artificial grass', jacuzzi: 'Jacuzzi', swing: 'Swing', firepit: 'Fire pit', umbrella: 'Umbrella', shaftcover: 'Shaft cover' }, cnt = {};   /* 368 (owner): a planned layout — build the design from the drawing, or only the roof */
        DI.forEach(function (it) { cnt[it.kind] = (cnt[it.kind] || 0) + 1; });
        h += '<div class="tw-cfm"><b>Your drawing already has a design</b><p>We found these on it:</p><ul style="margin:6px 0 10px 18px;padding:0;font-size:13px;line-height:1.6">' + Object.keys(cnt).map(function (k) { var one = DI.filter(function (it) { return it.kind === k; }); return '<li>' + esc(KN[k] || k) + (one.length > 1 ? ' × ' + one.length : '') + (one.length === 1 && k !== 'privacy' ? ' · ' + fq(Math.max(one[0].w, one[0].d)) + ' × ' + fq(Math.min(one[0].w, one[0].d)) : '') + (k === 'cabin' && one.some(function (c) { return (c.walls || []).length; }) ? ' · with its rooms\' walls' : '') + '</li>'; }).join('') + '</ul><p>Build your design from it? Everything goes where it is drawn, at its size — you can still move and change things.</p><div><button type="button" data-sp="w:dsg0">Only my roof as it is</button><button type="button" class="tw-next" data-sp="w:dsg1">✓ Build my design from it</button></div></div>'; return twWide() ? twWrap(h) : h; }
      if (q === 'view' && st.cfm) { h += '<div class="tw-cfm"><b>Confirm your roof?</b><p>Once you confirm, the roof\'s <b>size, shape and cuts, the stairs room (mumty), rooms, lift and shafts can\'t be changed later</b>. Check them now.</p><p>You can still change later: door sides, AC units, a temp room, tanks, parapet — and what is already there (coping, screens, ladder / stairs, pipes, floor…).</p><div><button type="button" data-sp="w:cfmno">← Check again</button><button type="button" class="tw-next" data-sp="w:cfmok">✓ Yes, confirm the roof</button></div></div>'; return twWide() ? twWrap(h) : h; }
      h += '<div class="tw-ft' + (q === 'view' ? ' tw-fs' : '') + '">' + (RL() && q === 'plan' ? '' : '<button type="button" class="tw-bk" data-sp="w:prev">← Back</button>') + '<button type="button" class="tw-next" data-sp="w:next">' + (q === 'view' ? '✓ Looks right →' : q === 'plan' ? 'See it in 3D →' : 'Next →') + '</button></div>';
      return twWide() ? twWrap(h) : h;
    };
    var twWide = function () { return st.step === 'w'; };   /* 397: every roof question in the planner's layout */
    var twWrap = function (h) { var m = h.match(/<!--L-->([\s\S]*?)<!--\/L-->/); if (!m) return h; var R = h.replace(m[0], '').replace(/<div class="tw-dots">[\s\S]*?<\/div>/, '');
      /* 397 (owner): the roof questions are the first questions of the planner's stage "Your roof as it is" — same panel, same count (the planner adds TWQ.length to its own) */
      var bl = (st.site || {}).blocks || [], ex = 1 + (bl.some(function (b) { return b.type === 'mumty'; }) || !st.site ? 1 : 0) + (bl.some(function (b) { return b.type === 'shaft' || b.type === 'room'; }) || !st.site ? 1 : 0), tot = TWQ.length + ex + 2;
      return '<div class="tw-u"><div class="tw-ul">' + m[1] + '</div><aside class="tw-ur"><div class="tw-ah"><div class="tw-ahr"><span>Step 1 of 7 · Your roof as it is</span></div><div class="tw-apb"><i class="c"></i>' + '<i></i>'.repeat(6) + '</div><div class="tw-aqn">Question ' + (st.q + 1) + ' of ' + tot + '</div></div><div class="tw-aq">' + R + '</div></aside></div>'; };
    // 244: Shape — a roof of any shape: ready shapes, a cut anywhere along a wall (straight / slant), corners dragged / added / removed, penthouse roofs (one plan, terrace in front + behind)
    var SHP = [['rect', '▭ Rectangle'], ['L', '⌐ L shape'], ['U', '⊔ U shape'], ['T', '⊤ T shape'], ['plus', '✚ Plus'], ['fb', 'Front + back (penthouse)'], ['mid', 'Penthouse in the middle']];
    var shPre = function (k, W, D) { var P = { L: [[0, 0], [W * .55, 0], [W * .55, D * .4], [W, D * .4], [W, D], [0, D]], U: [[0, 0], [W * .3, 0], [W * .3, D * .4], [W * .7, D * .4], [W * .7, 0], [W, 0], [W, D], [0, D]],
        T: [[0, 0], [W, 0], [W, D * .45], [W * .75, D * .45], [W * .75, D], [W * .25, D], [W * .25, D * .45], [0, D * .45]],
        plus: [[W * .3, 0], [W * .7, 0], [W * .7, D * .3], [W, D * .3], [W, D * .7], [W * .7, D * .7], [W * .7, D], [W * .3, D], [W * .3, D * .7], [0, D * .7], [0, D * .3], [W * .3, D * .3]] }[k] || [[0, 0], [W, 0], [W, D], [0, D]];
      return olNorm(P); };
    var shSeg = function (p, q, r, s2) { var d1 = function (a, b, c) { return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); }; return d1(p, q, r) * d1(p, q, s2) < -1e-6 && d1(r, s2, p) * d1(r, s2, q) < -1e-6; };
    var shOk = function (P) { if (!P || P.length < 3 || olArea(P) < 40) return false; var n = P.length;   // a simple outline (no wall crossing another)
      for (var i = 0; i < n; i++) for (var j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue; if (shSeg(P[i], P[(i + 1) % n], P[j], P[(j + 1) % n])) return false; } return true; };
    var shCut = function (P0, e, c) {   // cut into wall e: from f ft (from its red-dot end), w wide, d deep; slant = a V (or a chamfer at a corner)
      var P = P0.map(function (q) { return q.slice(); }), a = P[e], b = P[(e + 1) % P.length]; if (!a) return null; var L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.5) return null;
      var ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, nx = -uz, nz = ux, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (!olIn(P, mx + nx * 0.3, mz + nz * 0.3)) { nx = -nx; nz = -nz; }
      var f = Math.max(0, Math.min(L - 0.5, +c.f || 0)), w = Math.max(0.5, Math.min(L - f, +c.w || 1)), dp = Math.max(0.5, +c.d || 1), at = function (u, v) { return [a[0] + ux * u + nx * v, a[1] + uz * u + nz * v]; };
      var tp = at(f + w / 2, dp - 0.05); if (!olIn(P0, tp[0], tp[1])) return null;
      var endC = c.t === 'slant' && f + w >= L - 0.01, startC = c.t === 'slant' && f <= 0.01 && !endC;
      var ins = c.t !== 'slant' ? [at(f, 0), at(f, dp), at(f + w, dp), at(f + w, 0)] : endC ? [at(f, 0), at(L, dp)] : startC ? [at(0, dp), at(w, 0)] : [at(f, 0), at(f + w / 2, dp), at(f + w, 0)];
      var out = [], bi = (e + 1) % P.length; P.forEach(function (q, i) { if (i === e) { if (!startC) out.push(q); ins.forEach(function (z) { out.push(z); }); } else if (!(i === bi && endC)) out.push(q); });
      out = olNorm(out); return shOk(out) && olArea(out) < olArea(P0) - 0.1 ? out : null; };
    var shGeo = function (P, e) { var a = P[e], b = P[(e + 1) % P.length]; if (!a || !b) return null; var L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.5) return null; var ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, nx = -uz, nz = ux;
      if (!olIn(P, (a[0] + b[0]) / 2 + nx * 0.3, (a[1] + b[1]) / 2 + nz * 0.3)) { nx = -nx; nz = -nz; } return { a: a, b: b, L: L, ux: ux, uz: uz, nx: nx, nz: nz, at: function (u, v) { return [a[0] + ux * u + nx * v, a[1] + uz * u + nz * v]; } }; };
    var shPush = function () { var t = st.site; (st.shH = st.shH || []).push(JSON.stringify({ o: t.outline, b: t.blocks })); if (st.shH.length > 30) st.shH.shift(); };
    var shFit = function (t) {   // things now outside the shape (or under the penthouse) move to the nearest free spot; nothing free → taken off
      var gone = 0, ord = t.blocks.map(function (b, i) { return i; }).sort(function (i, j) { return (t.blocks[i].pent ? 1 : 0) - (t.blocks[j].pent ? 1 : 0); });
      ord.forEach(function (i) { var b = t.blocks[i]; if (!twHit(t, b, i)) return; var x0 = b.x, z0 = b.z, best = null;
        for (var zz = 0.75; zz + b.d <= t.pd - 0.74; zz += 1) for (var xx = 0.75; xx + b.w <= t.pw - 0.74; xx += 1) { b.x = xx; b.z = zz; if (!twHit(t, b, i)) { var dd = Math.hypot(xx - x0, zz - z0); if (!best || dd < best[0]) best = [dd, xx, zz]; } }
        if (!best && b.pent) { var w0 = b.w, d0 = b.d;   // the penthouse shrinks to the space left instead of going
          for (var sh = 1; sh <= 40 && !best; sh++) { b.w = Math.max(6, Math.round(w0 * (1 - sh * 0.02) * 2) / 2); b.d = Math.max(6, Math.round(d0 * (1 - sh * 0.02) * 2) / 2);
            for (var z2 = 0.75; !best && z2 + b.d <= t.pd - 0.74; z2 += 1) for (var x2 = 0.75; !best && x2 + b.w <= t.pw - 0.74; x2 += 1) { b.x = x2; b.z = z2; if (!twHit(t, b, i)) best = [0, x2, z2]; } }
          if (!best) { b.w = w0; b.d = d0; } }
        if (best) { b.x = best[1]; b.z = best[2]; if (b.type !== 'ac') b.side = 'free'; } else { b.x = x0; b.z = z0; b._gone = 1; gone++; } });
      t.blocks = t.blocks.filter(function (b) { return !b._gone; }); return gone; };
    var shSave = function (P) { var t = st.site; t.outline = olNorm(P); delete t.cuts; st.a.cuts = {}; st.a.outline = JSON.parse(JSON.stringify(t.outline)); var g = shFit(t); st.sel = null;
      st.msg = g ? g + ' of the things on the roof didn\'t fit the new shape — add them again with + if needed' : ''; };
    var shPent = function (t, mode) {   // the penthouse = a built block on the roof; the terrace in front, behind or all round it
      var P = 0.75, r = function (v) { return Math.round(v * 2) / 2; }, id = 'b' + Math.random().toString(36).slice(2, 8), nb;
      if (mode === 'fb' || mode === 'mid') { t.blocks = t.blocks.filter(function (b) { return !b.pent; });
        nb = mode === 'fb' ? { x: P, z: r(t.pd * 0.32), w: r(t.pw - 2 * P), d: r(t.pd * 0.36) } : { x: r(t.pw * 0.25), z: r(t.pd * 0.25), w: r(t.pw * 0.5), d: r(t.pd * 0.45) };
        t.blocks.push(Object.assign(nb, { id: id, type: 'room', pent: true, h: 10, side: 'free', door: 'front' })); return true; }
      for (var f = 0.5; f >= 0.2; f -= 0.1) { nb = { id: id, type: 'room', pent: true, h: 10, side: 'free', door: 'front', w: r(t.pw * f), d: r(t.pd * f) };
        for (var zz = P; zz + nb.d <= t.pd - P; zz += 1) for (var xx = P; xx + nb.w <= t.pw - P; xx += 1) { nb.x = xx; nb.z = zz; if (!twHit(t, nb, -1)) { t.blocks.push(nb); st.sel = null; return true; } } }
      return false; };
    var shSvg = function (t) {
      var P = t.outline || olFromCuts(t), n = P.length, k = Math.max(t.pw, t.pd) / 26, f1 = function (v) { return String(Math.round(v * 2) / 2); }, h = '<svg class="tw-shs" viewBox="0 0 ' + t.pw + ' ' + t.pd + '" preserveAspectRatio="none">', pts = function (Q) { return Q.map(function (q) { return q.join(','); }).join(' '); };
      var Q = st.shm !== 'pts' && st.se != null && st.sc ? shCut(P, st.se, st.sc) : null;
      if (Q) h += '<polygon points="' + pts(P) + '" fill="rgba(194,100,69,.45)"/><polygon points="' + pts(Q) + '" fill="#EADCC8" stroke="#C26445" stroke-width="2" stroke-dasharray="5 3" vector-effect="non-scaling-stroke"/>';
      h += '<polygon points="' + pts(P) + '" fill="none" stroke="#55634A" stroke-width="2" vector-effect="non-scaling-stroke"/>';
      if (st.shm === 'pts') P.forEach(function (a, i) { var b = P[(i + 1) % n]; if (Math.abs(a[0] - b[0]) < 0.01 || Math.abs(a[1] - b[1]) < 0.01) h += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="#2E9E4F" stroke-width="2.5" vector-effect="non-scaling-stroke"/>'; });   /* 345 (owner): a straight wall (at 90°) shows green */
      P.forEach(function (a, i) { var b = P[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.2) return; var mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L;
        if (olIn(P, mx + nx * 0.3, mz + nz * 0.3)) { nx = -nx; nz = -nz; } var on = st.se === i && st.shm !== 'pts';
        if (on) h += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="#C26445" stroke-width="5" vector-effect="non-scaling-stroke"/><circle cx="' + a[0] + '" cy="' + a[1] + '" r="' + (k * 0.35) + '" fill="#C26445"/>';
        if (L >= 2.5 && !(on && st.sc)) h += '<text x="' + (mx + nx * k * 1.05) + '" y="' + (mz + nz * k * 1.05 + k * 0.32) + '" font-size="' + (k * 0.85) + '" text-anchor="middle" fill="' + (on ? '#C26445' : '#5B544B') + '" font-weight="' + (on ? 800 : 600) + '">' + f1(L) + '′</text>';
        if (st.shm !== 'pts') h += '<line data-sp="w:sedge:' + i + '" x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="rgba(0,0,0,0)" stroke-width="22" vector-effect="non-scaling-stroke" style="cursor:pointer"/>';
        else if (L > 3 && !st._vdrag) h += '<g data-sp="w:sadd:' + i + '" style="cursor:pointer" opacity=".85"><circle cx="' + mx + '" cy="' + mz + '" r="' + (k * 0.3) + '" fill="rgba(255,255,255,.55)" stroke="#55634A" stroke-width="1.2" vector-effect="non-scaling-stroke"/><text x="' + mx + '" y="' + (mz + k * 0.19) + '" font-size="' + (k * 0.55) + '" text-anchor="middle" fill="#55634A" font-weight="700">+</text></g>'; });
      var G = st.shm !== 'pts' && st.se != null && st.sc ? shGeo(P, st.se) : null;
      if (G) { var c = st.sc, f = Math.max(0, Math.min(G.L - 0.5, +c.f || 0)), w = Math.max(0.5, Math.min(G.L - f, +c.w || 1)), dp = Math.max(0.5, +c.d || 1), A = G.at, ln = function (p, q, col) { return '<line x1="' + p[0] + '" y1="' + p[1] + '" x2="' + q[0] + '" y2="' + q[1] + '" stroke="' + (col || '#2E2E2E') + '" stroke-width="1" vector-effect="non-scaling-stroke"/>'; };   // 250 (owner): drag the cut along the wall / its sides / its depth, with arrow dimensions while you do
        var dim = function (u0, u1, off, lab) { if (u1 - u0 < 0.2) return ''; var p = A(u0, -off), q = A(u1, -off), m = A((u0 + u1) / 2, -off - k * 0.55), tk = function (u) { return ln(A(u, -off - k * 0.25), A(u, -off + k * 0.25)); }; return ln(p, q) + tk(u0) + tk(u1) + '<text x="' + m[0] + '" y="' + (m[1] + k * 0.22) + '" font-size="' + (k * 0.62) + '" text-anchor="middle" fill="#2E2E2E" font-weight="700">' + lab + '</text>'; };
        var off = k * 1.9; h += dim(0, f, off, f1(f) + '′') + dim(f, f + w, off, f1(w) + '′') + dim(f + w, G.L, off, f1(G.L - f - w) + '′');
        var dm0 = A(f + w + Math.min(1.2, (G.L - f - w) / 2 + 0.3), 0), dm1 = A(f + w + Math.min(1.2, (G.L - f - w) / 2 + 0.3), dp), dmM = A(f + w + Math.min(1.2, (G.L - f - w) / 2 + 0.3) + k * 0.7, dp / 2);
        h += ln(dm0, dm1, '#C26445') + '<text x="' + dmM[0] + '" y="' + (dmM[1] + k * 0.22) + '" font-size="' + (k * 0.62) + '" text-anchor="middle" fill="#C26445" font-weight="700">' + f1(dp) + '′</text>';
        var poly = c.t === 'slant' ? [A(f, 0), A(f + w / 2, dp), A(f + w, 0)] : [A(f, 0), A(f, dp), A(f + w, dp), A(f + w, 0)];
        h += '<polygon data-ch="move" points="' + pts(poly) + '" fill="rgba(194,100,69,.08)" stroke="#C26445" stroke-width="1.5" stroke-dasharray="4 3" vector-effect="non-scaling-stroke" style="cursor:move"/>';
        [['l', A(f, dp / 2)], ['r', A(f + w, dp / 2)], ['d', A(f + w / 2, dp)]].forEach(function (hd) { h += '<circle data-ch="' + hd[0] + '" cx="' + hd[1][0] + '" cy="' + hd[1][1] + '" r="' + (k * 0.55) + '" fill="#fff" stroke="#C26445" stroke-width="2.5" vector-effect="non-scaling-stroke" style="cursor:' + (hd[0] === 'd' ? 'ns-resize' : 'ew-resize') + '"/>'; }); }
      if (st.shm === 'pts') P.forEach(function (q, i) { var on = st.sv === i; h += '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="' + (k * 0.12) + '" fill="#C26445"/><circle data-vtx="' + i + '" cx="' + q[0] + '" cy="' + q[1] + '" r="' + (k * (on ? 0.34 : 0.27)) + '" fill="' + (on ? 'rgba(194,100,69,.35)' : 'rgba(255,255,255,.15)') + '" stroke="#C26445" stroke-width="' + (on ? 2 : 1.5) + '" vector-effect="non-scaling-stroke" style="cursor:grab"/>'; });   /* 345 (owner): small see-through dots */
      if (st.shm === 'pts' && st.sv != null && P[st.sv]) { var vq = P[st.sv], va = P[(st.sv - 1 + n) % n], vb = P[(st.sv + 1) % n], a1 = Math.atan2(va[1] - vq[1], va[0] - vq[0]), a2 = Math.atan2(vb[1] - vq[1], vb[0] - vq[0]), ang = Math.abs((a1 - a2) * 180 / Math.PI) % 360; ang = Math.round((ang > 180 ? 360 - ang : ang) * 10) / 10;
        var sq = Math.abs(ang - 90) < 0.05, tx = vq[0] + (vq[0] < t.pw / 2 ? k * 0.7 : -k * 0.7), tz = vq[1] + (vq[1] < t.pd / 2 ? k * 1.1 : -k * 0.6);
        h += '<rect x="' + (tx - k * 1.15) + '" y="' + (tz - k * 0.62) + '" width="' + (k * 2.3) + '" height="' + (k * 0.85) + '" rx="' + (k * 0.2) + '" fill="' + (sq ? '#2E9E4F' : '#2E2E2E') + '" opacity=".88"/><text x="' + tx + '" y="' + (tz - k * 0.02) + '" font-size="' + (k * 0.6) + '" text-anchor="middle" fill="#fff" font-weight="700">' + ang + '°</text>';
        if (!st._vdrag && n > 3) { var xx = vq[0] + (vq[0] < t.pw / 2 ? -k * 0.75 : k * 0.75), xz = vq[1] - k * 0.75; h += '<g data-sp="w:sdel" style="cursor:pointer"><circle cx="' + xx + '" cy="' + xz + '" r="' + (k * 0.42) + '" fill="#B3261E"/><text x="' + xx + '" y="' + (xz + k * 0.2) + '" font-size="' + (k * 0.6) + '" text-anchor="middle" fill="#fff" font-weight="800">×</text></g>'; } }   /* 345: angle at the picked corner (green at 90°) + × removes it */
      return h + '</svg>'; };
    var shPanel = function (t) {
      var P = t.outline || [], h = '<div class="tw-shp"><div class="tw-chips tw-sm2">' + chip('shm:cut', st.shm !== 'pts', '✂ Cut a wall') + chip('shm:pts', st.shm === 'pts', '✎ Move corners') + chip('shu', false, '↶ Undo') + '</div>';
      if (st.shm !== 'pts' && st.se != null && P[st.se]) { var a = P[st.se], b = P[(st.se + 1) % P.length], L = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2) / 2, c = st.sc, ok = !!shCut(P, st.se, c);
        var row = function (k, lab) { return '<div class="tw-pm"><span>' + lab + '</span>' + szcHtml('data-sp', 'w:shc:' + k, +c[k] || 0, { min: 0, cls: 'sm', lbl: lab }) + '</div>'; };   /* 412 */
        h += '<div class="tw-ed tw-shc"><b>✂ Cut this wall (' + L + ' ft)</b><p class="tw-tip" style="margin:0 0 4px;width:100%">Measured from the red dot end.</p>' + row('f', 'From the end') + row('w', 'Cut width') + row('d', 'Cut depth (inwards)') +
          '<div class="tw-chips tw-sm2" style="width:100%">' + chip('sct:notch', c.t !== 'slant', '⊓ Straight') + chip('sct:slant', c.t === 'slant', '◺ Slant') + '</div>' + (ok ? '' : '<p class="tw-msg" style="width:100%">That cut doesn\'t fit this wall — make it smaller.</p>') +
          '<div class="tw-chips tw-sm2" style="width:100%">' + chip('shx', false, 'Cancel') + '<button type="button" class="tw-shok" data-sp="w:shok"' + (ok ? '' : ' disabled') + '>Apply cut</button></div></div>'; }
      else if (st.shm === 'pts') h += '<p class="tw-tip">Drag a corner (1 inch steps; it snaps straight when close) · tap + to add a corner · tap a corner, then × to remove it' + ((st.tz || 1) > 1 ? ' · drag the empty floor to move around' : '') + '</p>' + (st.sv != null && P.length > 3 ? '<div class="tw-chips tw-sm2">' + chip('sdel', false, '🗑 Remove this corner') + '</div>' : '');
      else h += '<p class="tw-tip">👆 Tap any wall to cut into it — as many cuts as you need, even in the middle of a wall.</p>';
      h += '<p class="tw-h">Start from a shape</p><div class="tw-chips tw-sm2">' + SHP.map(function (z) { return chip('spre:' + z[0], false, z[1]); }).join('') + chip('spent', false, '+ Penthouse / built area') + '</div>';
      return h + '<p class="tw-tip">Open terrace ≈ ' + Math.round(olArea(P) - t.blocks.filter(function (b) { return b.pent; }).reduce(function (s0, b) { return s0 + b.w * b.d; }, 0)) + ' sq ft · ' + P.length + ' corners</p></div>'; };
    var shGo = function (p) { var t = st.site; if (!t) return false;
      if (p[0] === 'shp') { st.shp = !st.shp; st.se = null; st.sv = null; st.sel = null; st.csel = null; st.hsel = null; st.msg = ''; if (st.shp) { if (!t.outline) { t.outline = olNorm(olFromCuts(t)); delete t.cuts; st.a.cuts = {}; st.a.outline = JSON.parse(JSON.stringify(t.outline)); } st.shm = st.shm || 'cut'; } return true; }
      if (p[0] === 'shm') { st.shm = p[1]; st.se = null; st.sv = null; return true; }
      if (p[0] === 'sedge') { var P = t.outline, i = +p[1], a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); st.se = i; st.sc = { f: Math.max(0, Math.round(L / 2 - 3)), w: Math.min(6, Math.floor(L)), d: 4, t: 'notch' }; return true; }
      if (p[0] === 'shc' && st.sc) { st.sc[p[1]] = Math.max(p[1] === 'f' ? 0 : 0.5, Math.round(((+st.sc[p[1]] || 0) + (/^-?\d+$/.test(p[2]) ? (+p[2]) / 12 : (p[2] === '+' ? 1 : -1))) * 12) / 12); return true; }
      if (p[0] === 'sct' && st.sc) { st.sc.t = p[1]; return true; }
      if (p[0] === 'shx') { st.se = null; return true; }
      if (p[0] === 'shok' && st.sc && st.se != null) { var Q = shCut(t.outline, st.se, st.sc); if (Q) { shPush(); shSave(Q); st.se = null; } return true; }
      if (p[0] === 'sadd') { var P2 = t.outline, j = +p[1], a2 = P2[j], b2 = P2[(j + 1) % P2.length]; shPush(); P2.splice(j + 1, 0, [Math.round(a2[0] + b2[0]) / 2, Math.round(a2[1] + b2[1]) / 2]); st.sv = j + 1; return true; }
      if (p[0] === 'sdel' && st.sv != null && t.outline.length > 3) { var P3 = t.outline.slice(); P3.splice(st.sv, 1); if (shOk(P3)) { shPush(); shSave(P3); } else st.msg = 'Removing that corner would cross the walls'; st.sv = null; return true; }
      if (p[0] === 'shu') { var H = st.shH && st.shH.pop(); if (H) { var o = JSON.parse(H); t.outline = o.o; t.blocks = o.b; st.a.outline = JSON.parse(JSON.stringify(o.o)); st.se = null; st.sv = null; st.msg = ''; } return true; }
      if (p[0] === 'spre') { shPush(); var pent = p[1] === 'fb' || p[1] === 'mid'; if (!pent) t.blocks = t.blocks.filter(function (b) { return !b.pent; }); else shPent(t, p[1]); shSave(shPre(pent ? 'rect' : p[1], t.pw, t.pd)); st.se = null; st.sv = null; return true; }
      if (p[0] === 'spent') { shPush(); if (!shPent(t, 'add')) st.msg = 'No free space left for a penthouse'; return true; }
      return false; };
    var twDone = function (site) { try { if (window.otrack) window.otrack('plan_tpl', { ref: 'wizard' }); } catch (e) {} cb({ kind: 'terrace', site: site, had: list.length > 0 }); setTimeout(close, 900); };   // 235: the planner opens over it first — no flash of the home page
    var twGo = function (k) {
      var a = st.a, p = k.split(':'), t = st.site, bi = st.sel;
      if (p[0] === 'cfmno') { st.cfm = false; paint(); return tw3d(); }
      if (p[0] === 'cfmok') { st.cfm = true; return twGo('next'); }
      if (p[0] === 'dsg0' || p[0] === 'dsg1') { st.dsg = p[0] === 'dsg1'; st.dsgAsk = false; try { if (window.otrack) window.otrack('plan_draw', { ref: st.dsg ? 'design' : 'roof' }); } catch (e) {} return twGo('next'); }
      if (p[0] === 'tz') { var z0 = st.tz || 1; st.tz = p[1] === '1' ? 1 : Math.max(1, Math.min(4, Math.round((z0 + (p[1] === '+' ? 0.5 : -0.5)) * 2) / 2)); return paint(); }   /* 345 (owner): zoom the roof plan / the drawing behind it */
      if (p[0] === 'twset') { var dd9 = document.querySelector('[data-twi]'); if (dd9 && dd9._twin) dd9._twin({ target: { dataset: { tw: p[1] }, value: String(p[2] || '').replace(/^=/, '') } }); return paint(); }   /* 412: the size control on the roof's size step */
      if (RL()) {   // 283: confirmed roof — structure changes refused
        var rb = bi != null && t && t.blocks[bi];
      if (['shp', 'shm', 'sedge', 'shc', 'sct', 'shx', 'shok', 'sadd', 'sdel', 'shu', 'spre', 'spent', 'pcut', 'pcz', 'csel', 'plot', 'road', 'mpos', 'msz', 'cut', 'lift', 'room', 'shaft', 'ip', 'go'].indexOf(p[0]) >= 0
          || (p[0] === 'badd' && RFX[p[1]]) || (['bdel', 'bz', 'brot', 'bwall', 'blk'].indexOf(p[0]) >= 0 && twFix(rb)) || (p[0] === 'prev' && TWQ[st.q] === 'plan')) { st.msg = p[0] === 'prev' ? '' : RLM; return paint(); }
      }
      if (['shp', 'shm', 'sedge', 'shc', 'sct', 'shx', 'shok', 'sadd', 'sdel', 'shu', 'spre', 'spent'].indexOf(p[0]) >= 0) { shGo(p); return paint(); }
      if (p[0] === 'phigh' && t) { t.high = t.high || {}; if (!t.high[p[1]]) { t.high[p[1]] = true; st.hsel = p[1]; } else st.hsel = st.hsel === p[1] ? null : p[1]; st.sel = null; st.csel = null; a.high = JSON.parse(JSON.stringify(t.high)); return paint(); }
      if (p[0] === 'phoff' && t) { t.high = t.high || {}; t.high[p[1]] = false; st.hsel = null; a.high = JSON.parse(JSON.stringify(t.high)); return paint(); }
      if (p[0] === 'phz' && t && st.hsel) { t.hw = t.hw || {}; var hs = st.hsel, full = hs === 'back' ? t.pw : t.pd, o = t.hw[hs] = t.hw[hs] || { h: 12, l: full }; o.l = Math.min(o.l || full, full);
        if (p[1] === 'h') o.h = Math.max(4, Math.min(40, Math.round(((+o.h || 12) + (/^-?\d+$/.test(p[2]) ? (+p[2]) / 12 : (p[2] === '+' ? 1 : -1))) * 12) / 12)); else o.l = Math.max(2, Math.min(full, Math.round(((+o.l || full) + (/^-?\d+$/.test(p[2]) ? (+p[2]) / 12 : (p[2] === '+' ? 1 : -1))) * 12) / 12)); return paint(); }
      if (p[0] === 'pdoor' && t && t.blocks[bi]) { t.blocks[bi].door = p[1]; return paint(); }
      if (p[0] === 'tmat' && t && t.blocks[bi]) { t.blocks[bi].mat = p[1]; return paint(); }   // 273: temporary room of net / PVC sheet
      if (p[0] === 'csel') { st.csel = st.csel === p[1] ? null : p[1]; st.sel = null; st.hsel = null; return paint(); }
      if (p[0] === 'pcut' && t) { t.cuts = t.cuts || {}; if (!p[2]) delete t.cuts[p[1]]; else { var c1 = t.cuts[p[1]] || { a: Math.round(t.pw * 0.3), b: Math.round(t.pd * 0.2) }; c1.type = p[2]; t.cuts[p[1]] = c1; } twCutFix(); return paint(); }
      if (p[0] === 'pcz' && t && st.csel && t.cuts && t.cuts[st.csel]) { var c2 = t.cuts[st.csel], lim = p[1] === 'a' ? t.pw - 4 : t.pd - 4; c2[p[1]] = Math.max(2, Math.min(lim, Math.round((c2[p[1]] + (/^-?\d+$/.test(p[2]) ? (+p[2]) / 12 : (p[2] === '+' ? 1 : -1))) * 12) / 12)); twCutFix(); return paint(); }
      if (p[0] === 'meas') { st.meas = !st.meas; paint(); return tw3d(); }
      if (p[0] === 'pmeas') { st.pmeas = !st.pmeas; return paint(); }
      if (p[0] === 'sat') { roofMap({}); return; }   // 249
      if (p[0] === 'pbg') { st.bgOn = !st.bgOn; return paint(); }
      if (p[0] === 'ptank' && t) { t.tanks = a.tanks = !t.tanks; return paint(); }
      if (/^rl(add|all|x|del|k|full|turn|z)$/.test(p[0]) && t) { var RR = st.a.rails = st.a.rails || [], R0 = RR[st.rsel], O0 = R0 && rlOn(t, R0);   /* 398 */
        if (p[0] === 'rladd') { st.rlAdd = !st.rlAdd; st.rsel = null; st.sel = null; return paint(); }
        if (p[0] === 'rlall') { st.a.rails = rlAll(t); st.rlAdd = false; st.rsel = null; rlSave(); return paint(); }
        if (p[0] === 'rlx') { st.rsel = null; return paint(); }
        if (!O0) { st.rsel = null; return paint(); }
        if (p[0] === 'rldel') { RR.splice(st.rsel, 1); st.rsel = null; rlSave(); return paint(); }
        if (p[0] === 'rlk') { R0.k = p[1]; rlSave(); return paint(); }
        if (p[0] === 'rlfull') { RR[st.rsel] = rlMk(t, O0.i, 0, O0.L, R0.k); rlSave(); return paint(); }
        if (p[0] === 'rlturn') { var Ln = O0.e - O0.s; RR[st.rsel] = rlMk(t, O0.i + 1, 0, Ln, R0.k); rlSave(); return paint(); }
        if (p[0] === 'rlz') { var dv = (+p[2] || 0) / 12, s1 = O0.s, l1 = O0.e - O0.s; if (p[1] === 'l') l1 = Math.max(1, l1 + dv); else s1 = Math.max(0, s1 + dv); if (s1 + l1 > O0.L) { if (p[1] === 'l') s1 = Math.max(0, O0.L - l1); else s1 = O0.L - l1; }
          RR[st.rsel] = rlMk(t, O0.i, s1, l1, R0.k); rlSave(); return paint(); }
        return; }
      if (p[0] === 'ppar' && t) { a.par = p[1]; t.par = p[1] === '4' ? 4 : 3; t.rail = p[1] === 'rail'; return paint(); }
      if (p[0] === 'brot' && t && t.blocks[bi]) { twTry(bi, function (q) { var w0 = q.w; q.w = q.d; q.d = w0; q.side = 'free'; }); return paint(); }
      if (['bsel', 'badd', 'bz', 'bwall', 'blk', 'bdel', 'bx'].indexOf(p[0]) >= 0 && t) { st.msg = '';
        if (p[0] === 'bsel') st.sel = +p[1];
        else if (p[0] === 'bx') st.sel = null;
        else if (p[0] === 'badd') { var D0 = p[1] === 'lift' ? [+a.lw || 7, +a.ld || 7, 11] : p[1] === 'room' ? [+a.rw || 10, +a.rd || 10, 9] : p[1] === 'shaft' ? [+a.sw || 5, +a.sd || 6, 3] : TWD[p[1]], nb = { id: 'b' + Math.random().toString(36).slice(2, 8), type: p[1], w: D0[0], d: D0[1], h: D0[2], side: p[1] === 'ac' ? 'right' : 'free' }, ok = false; if (p[1] === 'troom') nb.mat = 'net';
          for (var zz = 0.75; !ok && zz <= t.pd; zz += 1) for (var xx = 0.75; !ok && xx <= t.pw; xx += 1) { nb.x = p[1] === 'ac' ? t.pw - 0.75 - nb.w : xx; nb.z = zz; if (!twHit(t, nb, -1)) ok = true; }
          if (ok) { t.blocks.push(nb); st.sel = t.blocks.length - 1; } else st.msg = 'No free space left for it'; }
        else if (bi != null && t.blocks[bi]) { var b = t.blocks[bi];
          if (p[0] === 'blk') b.lock = !b.lock;
          else if (p[0] === 'bdel') { t.blocks.splice(bi, 1); st.sel = null; }
          else if (p[0] === 'bwall') twTry(bi, function (q) { q.side = p[1]; });
          else if (p[0] === 'bz') twTry(bi, function (q) { if (/^-?\d+$/.test(p[2]) && p[1] !== 'n') { var nn = (+p[2]) / 12; if (p[1] === 'h') q.h = Math.max(2, Math.min(30, Math.round(((+q.h || TS_BH[q.type] || 9) + nn) * 12) / 12)); else q[p[1]] = Math.max(1, Math.min(q.pent ? 300 : 60, Math.round((q[p[1]] + nn) * 12) / 12)); return; } var s = p[2] === '+' ? 1 : -1;   /* 412: inches from the − 7′ 11″ + control */ if (p[1] === 'n') q.d = Math.max(1, Math.round(q.d / 3) + s) * 3; else if (p[1] === 'h') q.h = Math.max(2, Math.min(30, (+q.h || TS_BH[q.type] || 9) + s * 0.5)); else q[p[1]] = Math.max(1, Math.min(q.pent ? 300 : 60, q[p[1]] + s * (TWQ[st.q] === 'plan' ? 1 : 0.5))); }); }
        return TWQ[st.q] === 'plan' ? paint() : twRef(); }
      if (['plot', 'road', 'mpos', 'msz', 'door', 'par', 'high', 'cut', 'lift', 'tanks', 'room', 'shaft', 'ac', 'ip'].indexOf(p[0]) >= 0) { st.site = null; st.sel = null; }
      var T = a._t = a._t || {}; if (p[0] === 'mpos') T.mpos = 1; if (['lift', 'room', 'shaft'].indexOf(p[0]) >= 0) T[p[0]] = 1;
      if (p[0] === 'ip') { twSync(); if (p[1] === 'lift') T.lpos = 1; else if (a[p[1]] && a[p[1]][+p[2]]) a[p[1]][+p[2]].t = 1; if (p[1] === 'lift') a.lpos = p[3]; else if (p[1] === 'al') { if (a.al[0]) { a.al[0].pos = p[3]; a.al[0].side = p[3] === 'auto' ? 'auto' : p[3][2] === 'l' ? 'left' : p[3][2] === 'r' ? 'right' : p[3][0] === 'f' ? 'front' : 'back'; } } else if (a[p[1]] && a[p[1]][+p[2]]) a[p[1]][+p[2]].pos = p[3]; paint(); return; }   // an answer changed → the terrace is made again from the answers
      if (TWQ[st.q] === 'place' && p[0] === 'next' && (st.pi || 0) < twList().length - 1) { st.pi = (st.pi || 0) + 1; paint(); d.querySelector('.sp-bd').scrollTop = 0; return; }
      if (TWQ[st.q] === 'place' && p[0] === 'prev' && (st.pi || 0) > 0) { st.pi--; paint(); return; }
      if (p[0] === 'prev') { if (st.q > 0) st.q--; else st.step = 'kind'; }
      else if (p[0] === 'next') { if (TWQ[st.q] === 'view') { if (!RL() && !st.cfm) { st.cfm = true; paint(); return tw3d(); } if (st.dsg == null && dsgItems().length) { st.dsgAsk = true; paint(); return tw3d(); } st.cfm = false; var fs = JSON.parse(JSON.stringify(st.site || twSite())); fs.roofLock = true; if (fs.layout) fs.layout.useDesign = !!st.dsg; fs.blocks.forEach(function (b) { b.lock = true; b.door = twDoor(fs, b); }); return twDone(fs); } st.q = st.back ? TWQ.length - 1 : Math.min(TWQ.length - 1, st.q + 1); if (TWQ[st.q] === 'view') st.back = false; }
      else if (p[0] === 'go') { st.q = +p[1]; st.back = true; }
      else if (p[0] === 'plot') { var pp = TWP.filter(function (x) { return x[0] === p[1]; })[0]; if (pp) { a.plot = pp[0]; a.pw = pp[2]; a.pd = pp[3]; a.la = Math.round(pp[2] * 0.4); a.lb = Math.round(pp[3] * 0.3); } }
      else if (p[0] === 'shape') a.shape = p[1];
      else if (p[0] === 'road') a.road = p[1];
      else if (p[0] === 'mpos') a.mpos = p[1];
      else if (p[0] === 'msz') { var z = TWM.filter(function (x) { return x[0] === p[1]; })[0]; if (z) { a.mw = z[2]; a.md = z[3]; } }
      else if (p[0] === 'door') a.door = p[1];
      else if (p[0] === 'par') { a.par = p[1]; st.q = st.back ? TWQ.length - 1 : st.q + 1; if (TWQ[st.q] === 'view') st.back = false; }
      else if (p[0] === 'high') { a.high = a.high || {}; if (p[1] === 'none') a.high = {}; else a.high[p[1]] = !a.high[p[1]]; }
      else if (p[0] === 'cut') { a.cuts = a.cuts || {}; if (!p[2]) delete a.cuts[p[1]]; else { var c0 = a.cuts[p[1]] || { a: Math.round(a.pw * 0.4), b: Math.round(a.pd * 0.3) }; c0.type = p[2]; a.cuts[p[1]] = c0; } }
      else if (['lift', 'tanks', 'room', 'shaft', 'ac'].indexOf(p[0]) >= 0) a[p[0]] = p[1] === '1';
      if (TWQ[st.q] === 'place' && !twAny()) st.q += p[0] === 'prev' ? -1 : 1;   // nothing built → no place step
      if (TWQ[st.q] === 'place') st.pi = p[0] === 'prev' ? Math.max(0, twList().length - 1) : 0;
      paint(); if (TWQ[st.q] === 'view') tw3d();
    };
    if (!d.dataset.twp) { d.dataset.twp = 1;   // 228: drag a block on the plan; a tap picks it
      d.addEventListener('pointerdown', function (e) { var vx = e.target.closest && e.target.closest('[data-vtx]'); if (vx && d._vd) return d._vd.down(e, vx); var chh = e.target.closest && e.target.closest('[data-ch]'); if (chh && d._cd) return d._cd.down(e, chh); var rle = e.target.closest && e.target.closest('[data-rle]'); if (rle && st.site) { e.preventDefault(); var t9 = st.site, sv9 = rle.ownerSVGElement.getBoundingClientRect(), x9 = (e.clientX - sv9.left) / sv9.width * t9.pw, z9 = (e.clientY - sv9.top) / sv9.height * t9.pd, i9 = +rle.getAttribute('data-rle'), E9 = rlE(t9), A9 = E9[i9], B9 = E9[(i9 + 1) % E9.length], L9 = Math.hypot(B9[0] - A9[0], B9[1] - A9[1]), u9 = Math.max(0, Math.min(L9, ((x9 - A9[0]) * (B9[0] - A9[0]) + (z9 - A9[1]) * (B9[1] - A9[1])) / L9)), l9 = Math.min(L9, 10);
          st.a.rails = st.a.rails || []; st.a.rails.push(rlMk(t9, i9, u9 - l9 / 2, l9, 'ms')); st.rsel = st.a.rails.length - 1; st.rlAdd = false; st.sel = null; rlSave(); return paint(); }   /* 398: tap a wall → a 10 ft railing there */
        var rlg = e.target.closest && e.target.closest('[data-rl]'); if (rlg && d._rd) return d._rd.down(e, rlg);
        var el = e.target.closest && e.target.closest('[data-blk]'); if (!el && (st.tz || 1) > 1 && !(e.target.closest && e.target.closest('[data-sp],button,input'))) { var zw = e.target.closest && e.target.closest('.tw-zw'); if (zw) d._zp = { zw: zw, x: e.clientX, y: e.clientY, sl: zw.scrollLeft, stp: zw.scrollTop }; return; } if (!el || !d._pd) return; d._pd.down(e, el); });   /* 345: drag the empty floor = move round a zoomed plan */
      d.addEventListener('pointermove', function (e) { if (d._rd && d._rd.D) return d._rd.move(e); if (d._zp) { e.preventDefault(); d._zp.zw.scrollLeft = d._zp.sl - (e.clientX - d._zp.x); d._zp.zw.scrollTop = d._zp.stp - (e.clientY - d._zp.y); return; } if (d._cd && d._cd.D) return d._cd.move(e); if (d._vd && d._vd.D) return d._vd.move(e); if (d._pd) d._pd.move(e); });
      d.addEventListener('pointerup', function (e) { if (d._rd && d._rd.D) return d._rd.up(e); if (d._zp) { d._zp = null; return; } if (d._cd && d._cd.D) return d._cd.up(e); if (d._vd && d._vd.D) return d._vd.up(e); if (d._pd) d._pd.up(e); }); d.addEventListener('pointercancel', function (e) { if (d._vd && d._vd.D) return d._vd.up(e); if (d._pd) d._pd.up(e); });
      d.addEventListener('change', function (e) { var k = e.target && e.target.dataset && e.target.dataset.shc; if (!k || !st.sc) return; var v = Math.round(+e.target.value * 2) / 2; if (!(v >= 0 && v <= 400)) return; st.sc[k] = k === 'f' ? v : Math.max(0.5, v); paint(); }); }
    d._cd = { down: function (e, el) { var t = st.site; if (!t || !t.outline || !st.sc || st.se == null) return; var G = shGeo(t.outline, st.se); if (!G) return; e.preventDefault(); var svg = el.ownerSVGElement;   // 250: the cut box — move along the wall, stretch either side, pull deeper
        var p = this.ft(e, svg); this.D = { k: el.getAttribute('data-ch'), G: G, svg: svg, u0: (p[0] - G.a[0]) * G.ux + (p[1] - G.a[1]) * G.uz, c0: Object.assign({}, st.sc) }; },
      ft: function (e, svg) { var t = st.site, r = svg.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * t.pw, (e.clientY - r.top) / r.height * t.pd]; },
      move: function (e) { var D = this.D; if (!D) return; e.preventDefault(); var p = this.ft(e, D.svg), G = D.G, u = (p[0] - G.a[0]) * G.ux + (p[1] - G.a[1]) * G.uz, v = (p[0] - G.a[0]) * G.nx + (p[1] - G.a[1]) * G.nz, c = st.sc, c0 = D.c0, R = function (x) { return Math.round(x * 2) / 2; };
        if (D.k === 'move') c.f = R(Math.max(0, Math.min(G.L - c0.w, c0.f + (u - D.u0))));
        else if (D.k === 'l') { var end = c0.f + c0.w, nf = R(Math.max(0, Math.min(end - 0.5, u))); c.f = nf; c.w = R(end - nf); }
        else if (D.k === 'r') c.w = R(Math.max(0.5, Math.min(G.L - c0.f, u - c0.f)));
        else c.d = R(Math.max(0.5, Math.min(80, v)));
        var sv = d.querySelector('.tw-shs'); if (sv) { sv.outerHTML = shSvg(st.site); D.svg = d.querySelector('.tw-shs'); }
        ['f', 'w', 'd'].forEach(function (kk) { var inp = d.querySelector('[data-shc="' + kk + '"]'); if (inp) inp.value = c[kk]; }); },
      up: function () { if (!this.D) return; this.D = null; paint(); } };
    d._vd = { down: function (e, el) { var t = st.site; if (!t || !t.outline) return; e.preventDefault(); shPush(); var i = +el.getAttribute('data-vtx'); this.D = { i: i, svg: el.ownerSVGElement, q0: t.outline[i].slice(), mv: false, x0: e.clientX, y0: e.clientY }; st.sv = i; },
      move: function (e) { var D = this.D, t = st.site; if (!D || !t) return; if (!D.mv && Math.hypot(e.clientX - D.x0, e.clientY - D.y0) < 4) return; D.mv = true; e.preventDefault(); var r = D.svg.getBoundingClientRect();
        var fine = e.pointerType === 'touch' ? 0.5 : 1, nx2 = D.q0[0] + (e.clientX - D.x0) / r.width * t.pw * fine, nz2 = D.q0[1] + (e.clientY - D.y0) / r.height * t.pd * fine, O = t.outline, nn = O.length, pa = O[(D.i - 1 + nn) % nn], pb = O[(D.i + 1) % nn], SN = 0.35;   /* 345 (owner): moves from where it was grabbed (no jump to the finger), slower on touch, 1 inch steps, snaps straight to a neighbour corner */
        [pa, pb].forEach(function (q) { if (Math.abs(nx2 - q[0]) < SN) nx2 = q[0]; if (Math.abs(nz2 - q[1]) < SN) nz2 = q[1]; });
        st._vdrag = true; t.outline[D.i] = [Math.round(Math.max(0, Math.min(t.pw, nx2)) * 12) / 12, Math.round(Math.max(0, Math.min(t.pd, nz2)) * 12) / 12];
        var sv = d.querySelector('.tw-shs'), pl = d.querySelector('.tw-pl'); if (sv) { sv.outerHTML = shSvg(t); D.svg = d.querySelector('.tw-shs'); } if (pl) pl.style.clipPath = twClip(t); },
      up: function () { var D = this.D, t = st.site; this.D = null; st._vdrag = false; if (!D || !t) return; if (!D.mv) { if (st.shH) st.shH.pop(); return paint(); }
        if (shOk(olNorm(t.outline))) { shSave(t.outline); st.sv = null; } else { t.outline[D.i] = D.q0; if (st.shH) st.shH.pop(); st.msg = 'Walls can\'t cross — try a smaller move'; } paint(); } };
    d._rd = { down: function (e, g) { var t = st.site, j = +g.getAttribute('data-rl'), r = (st.a.rails || [])[j], O = r && t && rlOn(t, r); if (!O) return; e.preventDefault(); var sv = g.ownerSVGElement.getBoundingClientRect();   /* 398: drag a railing along its wall or onto another wall */
        this.D = { j: j, g: g, x0: e.clientX, y0: e.clientY, sv: sv, len: O.e - O.s, k: r.k, mv: false }; try { g.ownerSVGElement.setPointerCapture(e.pointerId); } catch (er) {} },
      move: function (e) { var D = this.D, t = st.site; if (!D || !t) return; if (!D.mv && Math.hypot(e.clientX - D.x0, e.clientY - D.y0) < 5) return; D.mv = true; e.preventDefault();
        var x = (e.clientX - D.sv.left) / D.sv.width * t.pw, z = (e.clientY - D.sv.top) / D.sv.height * t.pd, nb = rlNear(t, x, z); if (!nb) return; D.nr = rlMk(t, nb.i, nb.u - D.len / 2, D.len, D.k);
        st.a.rails[D.j] = D.nr; var sv = D.g.ownerSVGElement, tmp = document.createElement('div'); tmp.innerHTML = rlSvg(t); var ns = tmp.firstChild; if (ns && sv) { sv.innerHTML = ns.innerHTML; } },
      up: function () { var D = this.D; this.D = null; if (!D) return; if (!D.mv) { st.rsel = st.rsel === D.j ? null : D.j; st.sel = null; return paint(); } st.rsel = D.j; rlSave(); paint(); } };
    d._pd = { down: function (e, el) { var t = st.site, i = +el.getAttribute('data-blk'), b = t && t.blocks[i]; if (!b) return; e.preventDefault(); var r = el.parentNode.getBoundingClientRect();
        this.D = { i: i, el: el, x0: e.clientX, y0: e.clientY, bx: b.x, bz: b.z, kx: t.pw / r.width, kz: t.pd / r.height, mv: false }; try { el.setPointerCapture(e.pointerId); } catch (er) {} },
      move: function (e) { var D = this.D; if (!D) return; if (!D.mv && Math.hypot(e.clientX - D.x0, e.clientY - D.y0) < 5) return; var t = st.site, b = t.blocks[D.i], P = 0.75; if (twFix(b)) return; D.mv = true;
        D.nx = Math.round(Math.max(P, Math.min(t.pw - P - b.w, D.bx + (e.clientX - D.x0) * D.kx)) * 2) / 2; D.nz = Math.round(Math.max(P, Math.min(t.pd - P - b.d, D.bz + (e.clientY - D.y0) * D.kz)) * 2) / 2;
        D.el.style.left = D.nx / t.pw * 100 + '%'; D.el.style.top = D.nz / t.pd * 100 + '%'; },
      up: function () { var D = this.D; this.D = null; if (!D) return; st.msg = '';
        st.rsel = null; st.rlAdd = false; if (!D.mv) { st.sel = st.sel === D.i ? null : D.i; return paint(); }
        twTry(D.i, function (q) { q.x = D.nx; q.z = D.nz; var t = st.site, P = 0.75, L = q.x <= P + 0.3, Rr = q.x + q.w >= t.pw - P - 0.3, Bk = q.z <= P + 0.3, F = q.z + q.d >= t.pd - P - 0.3;
          q.side = q.type === 'ac' ? (Bk && !L && !Rr ? 'back' : q.x + q.w / 2 < t.pw / 2 ? 'left' : 'right') : (L || Rr) && !Bk && !F ? (L ? 'left' : 'right') : Bk && !L && !Rr ? 'back' : F && !L && !Rr ? 'front' : 'free'; });
        st.sel = D.i; paint(); } };
    if (!d.dataset.twi) { d.dataset.twi = 1; d.addEventListener('input', function (e) { if (d._twin) d._twin(e); }); }
    d._twin = function (e) { var t = e.target; if (!t.dataset || !t.dataset.tw || !st.a || RL()) return; var v = Math.round(+t.value * 12) / 12, k = t.dataset.tw, lo = k === 'pw' || k === 'pd' ? 10 : 1; if (!(v >= lo && v <= 300)) return;
      if (/^(rl|sl)\.\d+\.[wd]$/.test(k)) { var kk = k.split('.'); twSync(); if (st.a[kk[0]][+kk[1]]) { st.a[kk[0]][+kk[1]][kk[2]] = v; st.a[kk[0]][+kk[1]].ts = 1; } st.site = null; return; }
      st.a._t = st.a._t || {}; if (k === 'lw' || k === 'ld') st.a._t.lsz = 1; if (k === 'rn' || k === 'sn') st.a._t[k] = 1;
      if (/^c[ab]:/.test(k)) { var c = (st.a.cuts || {})[k.slice(3)]; if (c) c[k[1]] = v; st.site = null; return; }
      if (/^(rn|sn|acn)$/.test(k)) v = Math.max(1, Math.min(12, Math.round(v)));
      st.a[k] = v; if (k === 'pw' || k === 'pd') st.a.plot = '';
      if (TWQ[st.q] === 'view' && st.site && (k === 'pw' || k === 'pd')) { clearTimeout(d._tt); d._tt = setTimeout(function () { var S1 = st.site; S1[k] = v; S1.plot = ''; S1.blocks.forEach(function (b) { twSnap(S1, b); }); twRef(); }, 350); return; }
      st.site = null; clearTimeout(d._tt); if (TWQ[st.q] === 'view') d._tt = setTimeout(tw3d, 350); };
    d._go = function (k) {
      if (k === 'x') return close();
      if (k === 'new') return window.outrrAskName({ title: 'Name your new plan', sub: 'Give this space a name so you can find it later — e.g. the home or client it is for.', ok: 'Next' }, function (v) { window.__newPlanName = v; st.step = 'kind'; paint(); });   /* 395 */
      if (k === 'back') { st.step = 'plans'; return paint(); }
      if (k.indexOf('tab:') === 0) { st.tab = k.slice(4); return paint(); }   // 250
      if (k.indexOf('own:') === 0) { st.own = k.slice(4); st.tab = ''; return paint(); }   /* 396 */
      if (k.indexOf('sho:') === 0) { close(); if (window.outrrPlan) window.outrrPlan({ shared: k.slice(4) }); return; }
      if (k === 'tsrc') { st.step = 'src'; st.lmsg = ''; lqLoad(); return paint(); }
      if (k === 'src:sat') { roofMap({}); return; }   // 249b: map on the Your terrace screen too
      if (k === 'src:own') return d._go('k:terrace');
      if (k === 'src:pdf') return lPick();
      if (k === 'src:back') { st.step = 'kind'; return paint(); }
      if (k.indexOf('p:') === 0) { var p = list[+k.slice(2)]; close(); return cb({ plan: p, had: true }); }
      if (k.indexOf('pren:') === 0) { var ri = +k.slice(5), rp = list[ri]; if (!rp || rp.local) return; var nn = prompt('Name this plan', rp.name || ''); if (!nn || !nn.trim()) return; nn = nn.trim().slice(0, 120); authRpc('plan_rename', { p_id: rp.id, p_name: nn }).then(function () { rp.name = nn; paint(); }, function (e) { alert((e && e.message) || 'Could not rename the plan'); }); return; }   // 273 (owner): own plans only (this list is my_plans)
      if (k.indexOf('pdup:') === 0) { var pi = +k.slice(5), pp = list[pi]; if (!pp || pp.local) return; authRpc('plan_duplicate', { p_id: pp.id }).then(function (r) { if (r && r.id) { list.splice(pi + 1, 0, { id: r.id, name: r.name, size: pp.size, kind: pp.kind, n: pp.n, at: r.updated_at, stage: 'concept' }); st.tab = 'concept'; paint(); } else alert('Could not copy the plan — 50 plans is the limit'); }, function (e) { alert((e && e.message) || 'Could not copy the plan'); }); return; }
      if (k.indexOf('pdel:') === 0) { var di = +k.slice(5), dp = list[di]; if (!dp || dp.local || !confirm('Delete "' + dp.name + '"? This cannot be undone.')) return; authRpc('plan_delete', { p_id: dp.id }).then(function (ok) { if (!ok) return alert('Could not delete the plan'); list.splice(di, 1); st.step = list.length ? 'plans' : 'kind'; paint(); }, function (e) { alert((e && e.message) || 'Could not delete the plan'); }); return; }
      if (k === 'k:terrace') { st.step = 'w'; st.q = 0; st.a = st.a || { pw: 30, pd: 60, plot: '200', shape: 'rect', la: 12, lb: 18, road: 'front', mpos: 'm-l', mw: 10, md: 16, door: 'right', lift: false, lw: 6, ld: 8, tanks: true, room: false, rw: 8, rd: 12, shaft: true, sw: 4, sd: 6, ac: false, acn: 2, rn: 1, sn: 1, high: {}, cuts: {}, par: '3' }; tmGet(); if (TMP) TMP.then(function () { if (st.step === 'w') paint(); }); return paint(); }
      if (k.indexOf('k:') === 0) { close(); return cb({ kind: k.slice(2), had: list.length > 0 }); }
      if (k.indexOf('w:') === 0) return twGo(k.slice(2));
    };
    d.classList.add('open'); document.body.classList.add('sp-on'); paint();
    var openRoof = function (site) { d._go('k:terrace'); var t0 = JSON.parse(JSON.stringify(site)); (t0.blocks || []).forEach(function (b) { b.lock = false; });
      Object.assign(st.a, { pw: +t0.pw, pd: +t0.pd, plot: t0.plot || '', road: t0.road_back ? 'both' : t0.corner === 'left' ? 'cl' : t0.corner === 'right' ? 'cr' : 'front', tanks: t0.tanks !== false, par: t0.rail && !(t0.rails || []).length ? 'rail' : String(t0.par || 3), rails: (t0.rails || []).map(function (r) { return { p: r.p.slice(), q: r.q.slice(), k: r.k }; }), high: t0.high || {}, cuts: t0.cuts || {}, outline: t0.outline || null });
      st.a._t = { mpos: 1, lift: 1, room: 1, shaft: 1, lpos: 1, lsz: 1, rn: 1, sn: 1 }; st.a._m0 = 1; st.site = t0; st.q = 1; return paint(); };
    // ---------------------------------------------------------------- 243: the customer's own CAD layout (PDF) → the as-built roof
    var lqLoad = function () { st.lq = null; if (window.ASSIST && window.ASSIST.token) { st.lq = { team: true }; return; } if (!window.acToken || !localStorage.getItem('outrr_session')) { st.lq = { signed_in: false, left: 2 }; return; }
      authRpc('my_layout_quota').then(function (r) { st.lq = r || { left: 2 }; if (st.step === 'src') paint(); }, function () {}); };
    var srcPaint = function () { var q = st.lq || {}, none = !q.team && q.signed_in !== false && q.left === 0;
      var note = q.team ? 'Our team — no upload limit' : q.signed_in === false ? 'Sign in first · 2 uploads per account' : q.left == null ? '' : q.left + ' of 2 uploads left on your account';
      return '<button type="button" class="sp-back" data-sp="src:back">← Back</button><h2>Your terrace</h2><p class="sp-sub">Have the architect\'s CAD layout of this terrace? Upload the PDF — we draw what is already built on it, you check it.</p>' +
        (st.lbusy ? '<div class="sp-busy"><i></i><b>Reading your drawing…</b><small>Usually under 2 minutes. Please keep this screen open.</small></div>' :
        '<div class="sp-list"><button type="button" data-sp="src:pdf"' + (none ? ' disabled' : '') + '><i>📄</i><span><b>Upload my CAD layout (PDF)</b><small>' + esc(none ? 'Both uploads on this account are used — set it up yourself, or ask our team' : 'Exported from AutoCAD / the architect · up to 15 MB' + (note ? ' · ' + note : '')) + '</small></span></button>' +
        '<button type="button" data-sp="src:own"><i>✏️</i><span><b>Set it up myself</b><small>Size, stairs room, rooms — about a minute</small></span></button>' +
        (window.OUTRR_GMK ? '<button type="button" data-sp="src:sat"><i>🛰</i><span><b>See my roof from above</b><small>Find your roof on the satellite map and measure it</small></span></button>' : '') + '</div>') +
        (st.lmsg ? '<p class="tw-msg" style="margin-top:12px">' + esc(st.lmsg) + '</p>' : ''); };
    var lPick = function () { var q = st.lq || {};
      if (!q.team && (!window.acToken || !localStorage.getItem('outrr_session'))) { if (window.acRequire) return window.acRequire(function () { lqLoad(); setTimeout(lPick, 400); }, 'Sign in to upload your terrace layout'); return; }
      if (!q.team && q.left === 0) { st.lmsg = 'Both uploads on this account are used.'; return paint(); }
      var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/pdf,.pdf';
      inp.onchange = function () { var f = inp.files && inp.files[0]; if (f) lUpload(f); }; inp.click(); };
    var lUpload = async function (f) { st.lmsg = '';
      if (!/\.pdf$/i.test(f.name) && f.type !== 'application/pdf') { st.lmsg = 'Please upload the layout as a PDF exported from CAD.'; return paint(); }
      if (f.size > 15 * 1024 * 1024) { st.lmsg = 'The PDF must be under 15 MB.'; return paint(); }
      st.lbusy = true; paint();
      try { var buf = await f.arrayBuffer(), u8 = new Uint8Array(buf), bin = ''; for (var i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
        var A = window.OUTRR_SUPA || {}, tk = (window.acToken && await window.acToken()) || A.anon, CR = null, PP = null;
        try { var PB = window.PDFJS_BASE || 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/', imp = new Function('u', 'return import(u)'), pj = await imp(PB + 'pdf.min.mjs'); pj.GlobalWorkerOptions.workerSrc = PB + 'pdf.worker.min.mjs';   // 287: read the drawing's own lines + dimensions here (exact scale), send a gridded picture
          CR = await imp(location.origin + '/cadread.js?v=14'); PP = await CR.prep(u8, pj, 1); if (!PP || !PP.mmPx) PP = null; } catch (e0) { PP = null; }
        var r = await fetch(A.url + '/functions/v1/layouts', { method: 'POST', headers: { apikey: A.anon, Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'read', name: f.name, pdf: btoa(bin), img: PP ? PP.img : undefined, labels: PP ? PP.labels : undefined, token: window.ASSIST && window.ASSIST.token || null }) });
        var j = await r.json().catch(function () { return {}; });
        if (r.ok && j.reading && j.id) {   // 248: the drawing is read in the background — ask every 3 s (up to 4 min)
          for (var k = 0; k < 80; k++) { await new Promise(function (ok) { setTimeout(ok, 3000); }); var r2 = null; try { r2 = await (await fetch(A.url + '/functions/v1/layouts', { method: 'POST', headers: { apikey: A.anon, Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'status', id: j.id }) })).json(); } catch (e2) { continue; }
            if (r2 && r2.status === 'read') { j.layout = r2.layout; break; } if (r2 && r2.status === 'failed') { j.reason = r2.reason; j.failed = true; break; } }
          if (!j.layout && !j.reason) j.reason = 'Still reading — it is taking long. Try again in a few minutes.'; }
        st.lbusy = false;
        if (!r.ok || !j.layout) { st.lmsg = j.error || j.reason || 'We could not read this drawing. This try did not use up an upload.'; lqLoad(); return paint(); }   // 288: a failed try never uses an upload — ask the server again for the count
        if (j.left != null) st.lq = Object.assign({}, st.lq, { left: j.left, signed_in: true });
        if (j.layout.units === 'pct') { if (!PP || !CR) { st.lmsg = 'We could not read this drawing.'; return paint(); } j.layout = CR.toFeet(j.layout, PP); }
        try { if (window.otrack) window.otrack('plan_start', { ref: 'pdf' }); } catch (e) {}
        var site = layoutSite(j.layout, j.id); st.fromPdf = { left: j.left, team: !!j.team, proposed: j.layout.proposed || [] }; st.bg = null; lBg(u8, j.layout); openRoof(site);
      } catch (e) { st.lbusy = false; st.lmsg = 'Upload failed — check the connection and try again.'; paint(); } };
    var dsgItems = function () { var L = st.site && st.site.layout; return ((L && L.items) || []).filter(function (it) { return it.kind !== 'projection' && it.w > 0.3 && it.d > 0.3; }); };
    var layoutSite = function (L, id) {   // the drawing (x → right, y ↓, feet from the plot's top-left, road on some side) → our terrace (road in front, x left → right seen from the road, z back → front)
      var P = 0.75, R = L.plot.road || 'bottom', W = +L.plot.w_ft, D = +L.plot.d_ft, r90 = R === 'left' || R === 'right', pw = r90 ? D : W, pd = r90 ? W : D;
      var tr = function (x, y, w, d) { return R === 'top' ? [W - x - w, D - y - d, w, d] : R === 'left' ? [y, W - x - w, d, w] : R === 'right' ? [D - y - d, x, d, w] : [x, y, w, d]; };
      var dir = function (sd) { var v = { top: [0, -1], bottom: [0, 1], left: [-1, 0], right: [1, 0] }[sd]; if (!v) return ''; var n = R === 'top' ? [-v[0], -v[1]] : R === 'left' ? [v[1], -v[0]] : R === 'right' ? [-v[1], v[0]] : v; return n[1] < 0 ? 'back' : n[1] > 0 ? 'front' : n[0] < 0 ? 'left' : 'right'; };
      var H = { mumty: 9, lift: 11, room: 9, shaft: 3, ac: 2.5 }, TY = { stairs: 'mumty', lift: 'lift', room: 'room', toilet: 'room', shaft: 'shaft', tank: 'room', ac: 'ac', penthouse: 'room', column: 'shaft', counter: 'room' }, r2 = function (v) { return Math.round(v * 2) / 2; };
      var B = (L.blocks || []).map(function (b) { var q = tr(+b.x, +b.y, +b.w, +b.d), ty = TY[b.type] || 'room', w = Math.max(1, Math.min(pw - 2 * P, r2(q[2]))), dd = Math.max(1, Math.min(pd - 2 * P, r2(q[3])));
        return { id: 'b' + Math.random().toString(36).slice(2, 8), type: ty, w: w, d: dd, h: +b.h || (b.type === 'tank' ? 6 : b.type === 'penthouse' ? 10 : b.type === 'column' ? 1.6 : b.type === 'counter' ? 3 : H[ty]), name: ({ tank: 'Water tank', column: 'Column', counter: 'Counter', toilet: 'Toilet' }[b.type] || (b.lvl_mm ? (b.lvl_mm < 0 ? 'Sunken area' : 'Raised room') : '')) + (b.lvl_mm ? ' ' + (b.lvl_mm > 0 ? '+' : '−') + Math.round(Math.abs(b.lvl_mm) / 25.4) + '″' : '') || undefined, lvl_in: b.lvl_mm ? Math.round(b.lvl_mm / 25.4) : undefined, pent: b.type === 'penthouse' || undefined, x: Math.max(P, Math.min(pw - P - w, r2(q[0]))), z: Math.max(P, Math.min(pd - P - dd, r2(q[1]))), side: 'free', door: dir(b.door) || '' }; });
      B.forEach(function (q) { var Lf = q.x <= P + 0.3, Rt = q.x + q.w >= pw - P - 0.3, Bk = q.z <= P + 0.3, F = q.z + q.d >= pd - P - 0.3; if (q.type === 'ac') { q.side = Lf ? 'left' : Rt ? 'right' : Bk ? 'back' : 'front'; return; } q.side = (Lf || Rt) && !Bk && !F ? (Lf ? 'left' : 'right') : Bk && !Lf && !Rt ? 'back' : F && !Lf && !Rt ? 'front' : 'free'; });
      var cuts = {}; (L.cuts || []).forEach(function (c) { var pt = { tl: [0, 0], tr: [W, 0], bl: [0, D], br: [W, D] }[c.corner]; if (!pt) return; var q = tr(pt[0], pt[1], 0, 0), k = (q[1] < pd / 2 ? 'b' : 'f') + (q[0] < pw / 2 ? 'l' : 'r'); cuts[k] = { type: c.type === 'slant' ? 'slant' : 'notch', a: r2(r90 ? +c.b : +c.a), b: r2(r90 ? +c.a : +c.b) }; });
      var OL = null; if (Array.isArray(L.outline) && L.outline.length >= 4) { OL = olNorm(L.outline.map(function (q) { var o = tr(+q[0], +q[1], 0, 0); return [Math.max(0, Math.min(pw, o[0])), Math.max(0, Math.min(pd, o[1]))]; }));   // 244: the drawing's whole outline, turned like the blocks
        var plain = OL.length === 4 && OL.every(function (q) { return (q[0] < 0.6 || q[0] > pw - 0.6) && (q[1] < 0.6 || q[1] > pd - 0.6); }); if (plain || olArea(OL) < 40) OL = null; else { OL = olGet({ outline: OL }); cuts = {}; } }
      var r2nd = dir(L.plot.road2), N = dir({ up: 'top', down: 'bottom', left: 'left', right: 'right' }[L.plot.north]);
      return { kind: 'terrace', plot: '', pw: r2(pw), pd: r2(pd), par: +L.plot.parapet_ft >= 4 ? 4 : 3, rail: false, corner: r2nd === 'left' ? 'left' : r2nd === 'right' ? 'right' : '', road_front: true, road_back: r2nd === 'back', high: {}, tanks: !!L.tanks, blocks: B, cuts: cuts, outline: OL || undefined, start: 'pdf', layout: { id: id, proposed: L.proposed || [], items: (L.items || []).map(function (it) { var q = tr(+it.x, +it.y, +it.w, +it.d), pt = function (a) { var o = tr(+a[0], +a[1], 0, 0); return [o[0], o[1]]; }, o = { kind: it.kind, x: q[0], z: q[1], w: q[2], d: q[3], label: it.label || '', written: !!it.written, src: it.src || '' };   /* 368: what the architect drew (turned like the blocks) */
        if (it.outline) o.outline = it.outline.map(pt); if (it.walls) o.walls = it.walls.map(function (w) { var a = pt([w[0], w[1]]), b = pt([w[2], w[3]]); return [a[0], a[1], b[0], b[1]]; }); if (it.rooms) o.rooms = it.rooms.map(function (r) { var k = tr(+r.x, +r.y, +r.w, +r.d); return { name: r.name, x: k[0], z: k[1], w: k[2], d: k[3] }; }); if (it.slide) o.slide = it.slide.map(pt); if (it.arms) o.arms = it.arms.map(function (r) { var k = tr(+r[0], +r[1], +r[2], +r[3]); return [k[0], k[1], k[2], k[3]]; }); return o; }), north: N || '', levels: (L.levels || []).map(function (v) { var q = tr(+v.x, +v.y, +v.w, +v.d); return { x: Math.max(P, r2(q[0])), z: Math.max(P, r2(q[1])), w: Math.max(2, Math.min(pw - 2 * P, r2(q[2]))), d: Math.max(2, Math.min(pd - 2 * P, r2(q[3]))), in: Math.round(+v.mm / 25.4) }; }).filter(function (v) { return v.in; }) } }; };   /* 347: raised / sunken floors from the drawing → 'Already built' elevated floors */
    var lBg = function (u8, L) {   // the drawing behind the plan (pdf.js in the browser): the roof cut out and turned like the plan
      if (!L.plot.box) return; var PB = window.PDFJS_BASE || 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/'; new Function('u', 'return import(u)')(PB + 'pdf.min.mjs').then(async function (pj) {
        pj.GlobalWorkerOptions.workerSrc = PB + 'pdf.worker.min.mjs';
        var doc = await pj.getDocument({ data: u8.slice() }).promise, pg = await doc.getPage(Math.min(doc.numPages, L.page || 1)), v0 = pg.getViewport({ scale: 1 }), sc = Math.min(4, 2600 / Math.max(v0.width, v0.height)), vp = pg.getViewport({ scale: sc });
        var c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height); var cx = c.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, c.height); await pg.render({ canvasContext: cx, viewport: vp }).promise;
        var b = L.plot.box, sx = b[0] * c.width, sy = b[1] * c.height, sw = (b[2] - b[0]) * c.width, sh = (b[3] - b[1]) * c.height, R = L.plot.road || 'bottom', r90 = R === 'left' || R === 'right';
        var o = document.createElement('canvas'); o.width = Math.round(r90 ? sh : sw); o.height = Math.round(r90 ? sw : sh); var ox = o.getContext('2d'); ox.translate(o.width / 2, o.height / 2); ox.rotate(R === 'top' ? Math.PI : R === 'left' ? -Math.PI / 2 : R === 'right' ? Math.PI / 2 : 0); ox.drawImage(c, sx, sy, sw, sh, -sw / 2, -sh / 2, sw, sh);
        st.bg = o.toDataURL('image/jpeg', 0.72); st.bgOn = true; if (st.step === 'w' && TWQ[st.q] === 'plan') paint(); }).catch(function () {}); };
    if (opts && opts.site && opts.site.kind === 'terrace') {   // 234: back to the roof plan of a terrace already set up (planner "Change the roof")
      d._go('k:terrace'); var t0 = JSON.parse(JSON.stringify(opts.site)); t0.roofLock = true; (t0.blocks || []).forEach(function (b) { b.lock = false; });   // 283: set up already → the roof was confirmed
      Object.assign(st.a, { pw: +t0.pw, pd: +t0.pd, plot: t0.plot || '', road: t0.road_back ? 'both' : t0.corner === 'left' ? 'cl' : t0.corner === 'right' ? 'cr' : 'front', tanks: t0.tanks !== false, par: t0.rail && !(t0.rails || []).length ? 'rail' : String(t0.par || 3), rails: (t0.rails || []).map(function (r) { return { p: r.p.slice(), q: r.q.slice(), k: r.k }; }), high: t0.high || {}, cuts: t0.cuts || {}, outline: t0.outline || null });
      st.a._t = { mpos: 1, lift: 1, room: 1, shaft: 1, lpos: 1, lsz: 1, rn: 1, sn: 1 }; st.a._m0 = 1; st.site = t0; st.q = 1; return paint(); }
    var lp = null; try { lp = JSON.parse(localStorage.getItem('outrr_plan') || 'null'); } catch (e) {}
    var its = arr(lp && lp.items).filter(function (o) { return o && !o._me; });
    if (lp && lp.site && (its.length || (lp.site.kind === 'terrace' && arr(lp.site.blocks).length))) list.push({ local: true, id: lp.pid || 'local', name: lp.pname || 'The plan open on this device', size: lp.site.pw && lp.site.kind !== 'ground' ? lp.site.pw + ' × ' + lp.site.pd + ' ft' : '', kind: lp.site.kind === 'ground' ? 'lawn' : 'terrace', n: its.length });
    var fin = function () { st.step = list.length ? 'plans' : 'kind'; paint(); if (!list.length && what === 'planner' && !(opts && opts.site)) window.outrrAskName({ title: 'Name your new plan', sub: 'Give this space a name so you can find it later — e.g. the home or client it is for.', ok: 'Next', onCancel: close }, function (v) { window.__newPlanName = v; });   /* 395 */ };
    if (!window.acToken || !localStorage.getItem('outrr_session')) return fin();
    authRpc('my_plans').then(function (r) { arr(r).slice(0, 60).forEach(function (p) { var o = list.filter(function (z) { return z.id === p.id; })[0]; if (o) { o.stage = p.stage; return; } list.push({ id: p.id, name: p.name, size: p.size || '', kind: p.kind, n: p.item_count || 0, at: p.updated_at, stage: p.stage || 'concept' }); }); shLoad().then(function () { if (!list.length && what === 'planner' && SHD.mine.some(function (z) { return z.kind === 'plan'; })) { st.own = 'sh'; st.step = 'plans'; return paint(); } fin(); }, fin); }, fin);
  };
  async function spaceApply(r, lay) {   // the answer → this designer's site (and the plan it belongs to)
    S.spaceDone = true; S.pl = null; S.site = null; S.tsq = 0;
    if (r.plan) { S.proj = 'same';
      if (!r.plan.local) { var g = await authRpc('plan_get', { p_id: r.plan.id }); if (g && g.site) { try { localStorage.setItem('outrr_plan', JSON.stringify({ v: 1, step: 1, site: g.site, items: arr(g.items), pid: g.id, pname: g.name, source: g.source || 'planner', su: (g.setup || {}).su || null, bsel: (g.setup || {}).bsel || null, ctabs: (g.setup || {}).ctabs || [] })); if (g.site.kind === 'terrace') localStorage.setItem('outrr_site', JSON.stringify(g.site)); else localStorage.removeItem('outrr_site'); } catch (e) {} } }
      var sh = sharedSite(), pl = null; try { pl = JSON.parse(localStorage.getItem('outrr_plan') || 'null'); } catch (e) {}
      if (pl && pl.site && pl.site.kind === 'ground') S.site = { kind: 'ground' }; else if (sh) { S.site = sh; tsCentre(sh, lay); }
    } else { S.proj = 'same';   // 202: a new space becomes the one on this device — every change to it is kept (the old plan stays in the account)
      if (r.kind === 'terrace' && r.site) { var t0 = JSON.parse(JSON.stringify(r.site)); t0.rot = t0.rot || 0; S.site = t0; tsCentre(t0, lay); S.tsWiz = true; try { var nv0 = JSON.parse(JSON.stringify(t0)); delete nv0.cx; delete nv0.cz; localStorage.setItem('outrr_site', JSON.stringify(nv0)); } catch (e) {} }   // 220: from the blank-screen wizard
      else if (r.kind === 'terrace') { var t = (!r.had && sharedSite()) || tsNew(lay); t.kind = 'terrace'; S.site = t; tsCentre(t, lay); }
      else S.site = { kind: 'ground' };
      if (r.had) try { var nv = JSON.parse(JSON.stringify(S.site)); delete nv.cx; delete nv.cz; localStorage.setItem('outrr_plan', JSON.stringify({ v: 1, step: 1, site: nv, items: [] })); if (nv.kind === 'terrace') localStorage.setItem('outrr_site', JSON.stringify(nv)); else localStorage.removeItem('outrr_site'); } catch (e) {} }
    try { draw(); } catch (e) {}
  }
  function cabCard(x, m) {   // cabins: the same card (the studio keeps its own panel)
    return '<ol class="pg-next"><li><b>Customise in 3D</b> — size, doors, rooms, roof and finishes</li><li><b>Get your proposal</b> — price, plan and views with sizes, specifications</li><li><b>Add to cart</b> — pay ' + PCT + '% now, the rest before dispatch · installed by outrr</li></ol>' + cuBtn();
  }
  var ppObs = null;
  function ppStick(on) {   // the card sticks at the side (desktop); once it scrolls away with the column, the floating button comes back
    document.body.classList.toggle('pdp-prop', !!on); document.body.classList.remove('pp-float');
    if (ppObs) { ppObs.disconnect(); ppObs = null; } if (!on) return;
    var hd = document.querySelector('.stickytop') || document.querySelector('header'); document.documentElement.style.setProperty('--pptop', ((hd && hd.offsetHeight) || 150) + 14 + 'px');
    setTimeout(function () { var c = document.querySelector('#pdp .pp-card'); if (!c || !window.IntersectionObserver) return;
      ppObs = new IntersectionObserver(function (es) { es.forEach(function (en) { document.body.classList.toggle('pp-float', !en.isIntersecting); }); }); ppObs.observe(c); }, 50);
  }
  (function () { try { var st = document.createElement('style'); st.textContent =
    '.cu-hch{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}.cu-hch button{border:1px solid #ddd;background:#fff;border-radius:999px;padding:7px 13px;font:inherit;font-size:13px;cursor:pointer;min-height:36px}.cu-hch button.on{background:#2E2E2E;border-color:#2E2E2E;color:#fff}' +
    '.cu3d{position:absolute;inset:0;z-index:1}.cu-st.photo .cu3d{display:none}.cu-st:not(.photo) #cuImg{visibility:hidden}.cu-vw{position:absolute;top:12px;left:12px;z-index:3;display:flex;background:#fff;border-radius:999px;padding:3px;box-shadow:0 2px 10px rgba(0,0,0,.12)}.cu-vw button{border:0;background:none;border-radius:999px;padding:7px 14px;font:600 13px inherit;font-family:inherit;cursor:pointer;color:#2E2E2E}.cu-vw button.on{background:#2E2E2E;color:#fff}.cu-st .pg3-cap{z-index:3}'+
    '#cuOv .pg3-pn{padding-bottom:150px}.cu-pcs{display:flex;align-items:center;gap:10px;margin-top:4px}.cu-pcs button{width:36px;height:36px;border-radius:50%;border:1px solid #ccc;background:#fff;font-size:18px;cursor:pointer}.cu-pcs button:disabled{opacity:.4}.cu-pcs b{min-width:24px;text-align:center;font-size:16px}.pg3-ft .cu-sp{background:#fff!important;color:#2E2E2E!important;border:1.5px solid #2E2E2E!important;margin-bottom:8px}' +
    '.tw-wd2{display:flex;flex-wrap:wrap;gap:10px 18px}.tw-wd2 label{display:flex;flex-direction:column;gap:6px;font:600 13px Inter,sans-serif}.tw-door{position:absolute;background:#8B5A2B;border-radius:2px;pointer-events:none}.tw-door-front{bottom:-2px;left:35%;width:30%;height:5px}.tw-door-back{top:-2px;left:35%;width:30%;height:5px}.tw-door-left{left:-2px;top:35%;height:30%;width:5px}.tw-door-right{right:-2px;top:35%;height:30%;width:5px}' +
    '.tw-hb{position:absolute;z-index:4;border:1.5px dashed #9B8E7E;background:#fff;border-radius:999px;padding:3px 8px;font:600 11px Inter,system-ui,sans-serif;cursor:pointer;white-space:nowrap}.tw-hb.on{border:1.5px solid #55634A;background:#55634A;color:#fff}.tw-hb-back{top:-15px;left:50%;transform:translateX(-50%)}.tw-hb-left{left:-14px;top:50%;transform:translate(-50%,-50%)}.tw-hb-right{right:-14px;top:50%;transform:translate(50%,-50%)}' +
    '.tw-hw{position:absolute;z-index:2;background:#55634A;display:none}.tw-hw.on{display:block}.tw-hw-back{left:0;right:0;top:-7px;height:7px}.tw-hw-left{top:0;bottom:0;left:-7px;width:7px}.tw-hw-right{top:0;bottom:0;right:-7px;width:7px}' +
    '.tw-plw{position:relative;margin:14px auto 30px;max-width:100%}.tw-plw.tw-meas{margin:44px auto 40px}.tw-plw .p2dims{z-index:2}.tw-plw .tw-pl{position:absolute;inset:0;margin:0}.tw-ck{position:absolute;z-index:3;width:28px;height:28px;border-radius:50%;border:1.5px dashed #9B8E7E;background:#fff;font-size:13px;cursor:pointer;padding:0;line-height:1}.tw-ck.cut{border-style:solid;border-color:#C26445;color:#C26445}.tw-ck.on{background:#C26445;color:#fff;border-color:#C26445}.tw-ck-bl{left:-14px;top:-14px}.tw-ck-br{right:-14px;top:-14px}.tw-ck-fl{left:-14px;bottom:-14px}.tw-ck-fr{right:-14px;bottom:-14px}' +
    '.tw-pl{position:relative;margin:4px auto 26px;max-width:100%;background:#EADCC8;border:4px solid #9B8E7E;border-radius:6px;box-sizing:border-box;touch-action:none}.tw-b{position:absolute;box-sizing:border-box;border:2px solid #8E8578;background:#D6D2C7;border-radius:4px;display:flex;align-items:center;justify-content:center;overflow:hidden;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}.tw-b span{font:700 11px Inter,system-ui,sans-serif;color:#3A3530;text-align:center;line-height:1.1;padding:1px;pointer-events:none}.tw-b.on{border-color:#C26445;background:#F6D9CC;box-shadow:0 0 0 3px rgba(194,100,69,.35)}.tw-b.tw-mumty{background:#CFC7BA}.tw-b.tw-ac{background:#BFD9E6}.tw-b.tw-shaft{background:#9C958A}.tw-b.tw-shaft span{color:#fff}.tw-b.tw-troom{background:repeating-linear-gradient(45deg,#CFE0D3 0 4px,#E9F1EB 4px 8px);border-style:dashed}' +
    '.tw-rd{position:absolute;bottom:-22px;left:0;right:0;text-align:center;font:700 12px inherit;font-family:inherit;font-style:normal;color:#8a3a1f}.tw-rl{bottom:auto;top:45%;left:-4px;right:auto;writing-mode:vertical-rl;transform:translateX(-100%)}.tw-rr{bottom:auto;top:45%;right:-4px;left:auto;writing-mode:vertical-rl;transform:translateX(100%)}.tw-rb{bottom:auto;top:-22px}' +
    '.tw-ed{display:flex;align-items:center;gap:6px;flex-wrap:wrap;background:#fff;border:1.5px solid #C26445;border-radius:14px;padding:8px 10px;margin:0 0 10px}.tw-ed b{font-size:13px;margin-right:4px}.tw-ed span{font-size:12px;color:#7A7268}.tw-ed em{font-style:normal;font-weight:700;min-width:22px;text-align:center}.tw-ed button{width:36px;height:36px;border-radius:50%;border:1.5px solid #E2D6C4;background:#fff;font-size:17px;cursor:pointer}.tw-add{margin:0 0 8px}.tw-ed .tw-chips{width:100%;margin:2px 0 4px}.tw-ed .tw-chips button{width:auto;height:auto;border-radius:12px;font-size:13px;padding:7px 11px}' +
    '.tw-grid button em{display:block;font-style:normal;font-size:11px;font-weight:700;color:#8a3a1f;margin-top:2px}.tw-grid button.on em{color:#fff}.tw-lrn{background:#EEF3E8;border:1px solid #D3DEC5;border-radius:10px;padding:8px 10px;font-size:12.5px;color:#3D4A33;margin:6px 0 10px}' +
    '.tw-grid button small{display:block;font-size:10.5px;line-height:1.15;color:#6A6258;font-weight:600}.tw-grid button.mu{background:#D6D2C7;border-style:solid;border-color:#B9B2A5}.tw-grid button.on small{color:#fff}' +
    '.tw-it{background:#fff;border:1px solid #E7DFD3;border-radius:14px;padding:12px;margin:0 0 12px}.tw-it>b{font-size:15px}.tw-it .tw-wd{margin-top:8px}.tw-mini{display:flex;gap:12px;align-items:flex-start;flex-wrap:wrap;margin-top:12px}.tw-grid.tw-g2{width:120px;margin:0 0 20px;gap:4px;padding:4px;border-width:2px}.tw-grid.tw-g2 button{font-size:16px;min-height:0;padding:0}.tw-grid.tw-g2 button.mu{background:#D6D2C7;border-style:solid;border-color:#B9B2A5;color:#6A6258}.tw-grid.tw-g2 button.mu small{font-size:9.5px}.tw-grid.tw-g2 .tw-road{font-size:10.5px;bottom:-18px}.tw-mini .tw-chips{flex:1;min-width:140px}' +
    '.tw-ft.tw-fs{position:static;background:none;padding:6px 0 30px}.tw-on{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0 0 10px}.tw-on span{font-size:12.5px;color:#7A7268;margin-right:4px}.tw-on button{border:1.5px solid #E2D6C4;background:#fff;border-radius:999px;padding:6px 12px;font:600 13px inherit;font-family:inherit;cursor:pointer}.tw-on button.on{border-color:#C26445;background:#FBEDE7;color:#8a3a1f}' +
    '.tw-sel{background:#fff;border:1.5px solid #C26445;border-radius:14px;padding:12px;margin:0 0 10px}.tw-selh{display:flex;align-items:center;gap:8px;margin-bottom:6px}.tw-selh b{flex:1;font-size:15px}.tw-selh button{border:1px solid #E2D6C4;background:#fff;border-radius:10px;padding:6px 10px;font:600 12.5px inherit;font-family:inherit;cursor:pointer}.tw-selh button.on{background:#2E2E2E;color:#fff;border-color:#2E2E2E}' +
    '.tw-pm{display:flex;align-items:center;gap:10px;padding:6px 0}.tw-pm span{width:70px;font-size:13px;color:#7A7268}.tw-pm button{width:40px;height:40px;border-radius:50%;border:1.5px solid #E2D6C4;background:#fff;font-size:20px;cursor:pointer}.tw-pm b{min-width:66px;text-align:center;font-size:15px}.tw-sm2 button{padding:7px 11px;font-size:13px}.tw-tip{font-size:12.5px;color:#7A7268;margin:8px 0 0}.tw-msg{background:#FDECEC;color:#9B2C2C;border-radius:10px;padding:8px 12px;font-size:13px;margin:0 0 10px}.tw-cut{padding:10px 0;border-bottom:1px solid #EEE5D8}.tw-cut b{display:block;font-size:13.5px;margin-bottom:6px}' +
    '.tw-sum{background:#fff;border:1px solid #E7DFD3;border-radius:14px;margin:0 0 8px}.tw-sum div{display:flex;align-items:center;gap:10px;padding:10px 12px;border-bottom:1px solid #F0E9DE}.tw-sum div:last-child{border-bottom:0}.tw-sum span{width:118px;flex:none;font-size:12.5px;color:#7A7268}.tw-sum b{flex:1;font-size:13.5px;font-weight:600}.tw-sum button{border:0;background:none;color:#8a3a1f;font:700 12.5px inherit;font-family:inherit;cursor:pointer}.tw-grid{position:relative;display:grid;grid-template-columns:repeat(3,1fr);gap:6px;width:min(100%,320px);aspect-ratio:3/4;background:#EADCC8;border:3px solid #9B8E7E;border-radius:10px;padding:6px;box-sizing:border-box;margin-bottom:22px}.tw-grid button{border:1.5px dashed #C9BBA7;background:rgba(255,255,255,.35);border-radius:8px;cursor:pointer;font-size:30px;color:#C26445}.tw-grid button.on{background:#C26445;color:#fff;border-style:solid;border-color:#C26445}.tw-road{position:absolute;bottom:-22px;left:0;right:0;text-align:center;font:700 12px inherit;font-family:inherit;color:#8a3a1f}.tw3d{position:relative;height:min(52vh,420px);border-radius:16px;overflow:hidden;background:#eef0ea;margin:0 0 12px}.tw3d canvas{display:block;width:100%!important;height:100%!important}.tw-sm{margin:0;width:100%}.tw-sm input{width:64px;padding:6px}' +
    '.tw-dots{display:flex;gap:6px;margin:0 0 14px}.tw-dots i{flex:1;height:4px;border-radius:4px;background:#E2D6C4}.tw-dots i.on{background:#C26445}.tw-chips{display:flex;flex-wrap:wrap;gap:8px}.tw-chips button,.tw-yn button,.tw-flt button{border:1.5px solid #E2D6C4;background:#fff;border-radius:12px;padding:10px 14px;font:600 14px inherit;font-family:inherit;color:#2E2E2E;cursor:pointer;text-align:left}.tw-chips button small{display:block;font-weight:500;font-size:11.5px;color:#7A7268}.tw-chips button.on,.tw-yn button.on,.tw-flt button.on,.sp-list button.on{border-color:#C26445;background:#FFF3EC;box-shadow:0 0 0 2px #C2644533}.tw-wd{display:flex;align-items:center;gap:10px;margin:16px 0 0;flex-wrap:wrap}.tw-wd label,.tw-flt label{font-size:13px;color:#6A6258;display:flex;align-items:center;gap:6px}.tw-wd input{width:80px;padding:10px;border:1.5px solid #E2D6C4;border-radius:10px;font:600 16px inherit;font-family:inherit}.tw-h{font-weight:700;font-size:14px;margin:18px 0 8px}.tw-yn{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:12px 0;border-bottom:1px solid #EEE5D8}.tw-yn span{flex:1;min-width:180px;font-size:15px;font-weight:600}.tw-ft{position:static;padding:18px 0 30px;display:flex;justify-content:flex-end}.tw-next{background:#2E2E2E;color:#fff;border:0;border-radius:14px;padding:14px 22px;font:700 15px inherit;font-family:inherit;cursor:pointer}.tw-flt{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 14px;padding:10px;background:#fff;border:1px solid #E7DFD3;border-radius:14px}.tw-flt button{padding:6px 10px;font-size:12.5px;border-radius:999px}.tw-flt input{width:54px;padding:6px;border:1.5px solid #E2D6C4;border-radius:8px;font:600 13px inherit;font-family:inherit}.tw-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.tw-cards button{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;border:1.5px solid #E2D6C4;background:#fff;border-radius:14px;padding:26px 6px 10px;cursor:pointer;font-family:inherit}.tw-cards button:hover{border-color:#C26445}.tw-cards svg{max-width:100%;height:auto}.tw-cards b{font-size:13px}.tw-cards small{font-size:11px;color:#7A7268}.tw-pc{position:absolute;top:6px;left:8px;font:700 11px inherit;font-family:inherit;color:#55634A;background:#EEF1E9;border-radius:999px;padding:2px 8px}.tw-own{margin-top:14px;width:100%;border:1.5px dashed #C9BBA7;background:none;border-radius:12px;padding:12px;font:600 14px inherit;font-family:inherit;color:#6A6258;cursor:pointer}@media(max-width:600px){.tw-cards{grid-template-columns:1fr 1fr}}' +
    '.sp-ov{position:fixed;inset:0;z-index:340;background:#F7F3EC;display:none;flex-direction:column}.sp-ov.open{display:flex}body.sp-on{overflow:hidden}body.sp-on .near-pill,body.sp-on .wa-fab,body.sp-on #wachat{display:none!important}' +
    '.sp-hd{display:flex;align-items:center;padding:12px 16px;background:#fff;border-bottom:1px solid #E7DFD3}.sp-hd b{flex:1;font-size:15px}.sp-hd button{border:1px solid #ddd;background:#fff;border-radius:999px;width:36px;height:36px;cursor:pointer;font-size:15px}' +
    '.sp-bd{flex:1;overflow:auto;padding:40px 18px;max-width:720px;width:100%;margin:0 auto;box-sizing:border-box}.sp-bd h2{font-size:26px;margin:0 0 6px}.sp-sub{font-size:14px;color:#6A6258;margin:0 0 20px}' +
    '.sp-list{display:flex;flex-direction:column;gap:10px}.sp-list button,.sp-kinds button{display:flex;gap:14px;align-items:center;text-align:left;border:1.5px solid #E2D6C4;background:#fff;border-radius:16px;padding:14px 16px;font:inherit;color:#2E2E2E;cursor:pointer}.sp-list button:hover,.sp-kinds button:hover{border-color:#C26445;background:#FFF8F2}' +
    '.tw-wide .sp-bd{max-width:none;padding:0;overflow:hidden;display:flex}.tw-u{flex:1;display:grid;grid-template-columns:1fr 400px;min-height:0}.tw-ul{background:#F1E9DF;display:flex;align-items:center;justify-content:center;overflow:auto;padding:16px;min-width:0}.tw-ul .tw-plw{margin:22px auto 26px}.tw-ul .tw3d{height:calc(100dvh - 120px);width:100%;margin:0}.tw-ur{overflow:auto;background:#fff;border-left:1px solid #E2D6C4;padding:14px 14px 0;display:flex;flex-direction:column;gap:8px;box-sizing:border-box}.tw-ur h2{font-size:19px!important;margin:2px 0 6px!important}.tw-sg{border:1px solid #E8DFD2;border-radius:12px;background:#fff;flex:none}.tw-sg.cur{border:2px solid #C26445;padding:10px 12px 0}.tw-sgt{font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#C26445;font-weight:700;margin:0 0 2px}.tw-sg.lock{display:flex;gap:10px;align-items:center;padding:10px 12px;color:#A59C90;font-size:13.5px}.tw-sg.lock i{font-style:normal;font-size:12px}.tw-ah{padding:6px 2px 4px}.tw-ahr span{font:700 11.5px Inter,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#C26445}.tw-apb{display:flex;gap:4px;margin:12px 0 4px}.tw-apb i{flex:1;height:4px;border-radius:2px;background:#E6DFD6}.tw-apb i.c{background:#2E2E2E}.tw-aqn{font:600 11.5px Inter,sans-serif;color:#8A857C;margin:8px 0 6px}.tw-aq{display:flex;flex-direction:column;flex:1}.tw-ur .tw-aq .tw-ft{margin-top:auto}.tw-szb span{white-space:nowrap}body.sp-on #offbar{display:none!important}.tw-szb{width:min(calc(100vw - 560px),calc((100dvh - 240px) * var(--r)))}@media(max-width:900px){.tw-szb{width:min(70vw,calc(30dvh * var(--r)))}.tw-szp{min-height:0;height:auto;padding:30px 20px 40px}}.tw-szp{display:flex;align-items:center;justify-content:center;height:100%;min-height:300px;padding:30px;box-sizing:border-box}.tw-szb{position:relative;background:#E9E4DA;border:6px solid #CFC6B8;border-radius:4px;max-height:calc(100dvh - 220px);display:flex;align-items:center;justify-content:center;box-sizing:border-box}.tw-szb span{font:700 15px Inter,sans-serif;color:#5C5650;background:#fff;border-radius:8px;padding:5px 10px}.tw-szb i{position:absolute;bottom:-26px;left:50%;transform:translateX(-50%);font:600 12px Inter,sans-serif;color:#8A857C;font-style:normal}.tw-szb i.tw-szt{top:-26px;bottom:auto}.tw-szb i.tw-szl{left:-56px;top:50%;bottom:auto}.tw-szb i.tw-szr{left:auto;right:-60px;transform:none;top:50%;bottom:auto}.tw-ur .tw-chips{gap:6px}.tw-ur .tw-ft{position:sticky;bottom:0;background:#fff;margin:8px -12px 0;padding:12px;border-top:1px solid #F0E9DE;border-radius:0 0 12px 12px;display:flex;gap:8px}.tw-ur .tw-next{flex:1}.tw-ur .tw-cfm{margin:8px 0}.tw-bk{background:#fff;color:#2E2E2E;border:1px solid #D6D2C7;border-radius:14px;padding:13px 16px;font:600 14px inherit;font-family:inherit;cursor:pointer;margin-right:8px}.tw-ur .tw-bk{margin:0}@media(max-width:899px){.tw-wide .sp-bd{overflow:auto;display:block}.tw-u{display:block}.tw-ul{position:sticky;top:0;z-index:1;height:46dvh;padding:8px}.tw-ul .tw-plw{height:calc(46dvh - 60px)!important;margin:16px auto}.tw-ul .tw3d{height:calc(46dvh - 16px)}.tw-ur{border-left:0;border-top:1px solid #E2D6C4;border-radius:18px 18px 0 0;position:relative;z-index:2;margin-top:-14px;box-shadow:0 -6px 18px rgba(0,0,0,.08)}}' +
    '.tw-lockn{background:#F3EEE6;border:1px solid #EADCC8;border-radius:10px;padding:8px 10px;font-size:12.5px;color:#55634A;margin:0 0 8px}.tw-fx{cursor:pointer;outline:1px dashed rgba(46,46,46,.35)}.tw-cfm{margin:14px 0;background:#fff;border:2px solid #C26445;border-radius:14px;padding:14px 16px}.tw-cfm>b{font-size:17px}.tw-cfm p{font-size:13.5px;color:#4a4540;margin:8px 0}.tw-cfm div{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;margin-top:10px}.tw-cfm div button:first-child{border:1px solid #D6D2C7;background:#fff;border-radius:20px;padding:9px 14px;cursor:pointer;font-weight:600}' +
    '.tw-plw.tw-plw-shp{max-width:calc(100% - 64px);margin:26px auto 34px}.ar-pal .ico,.ar-ed .ico,.ar-list .ico,.pp-ar .ico{width:1.2em;height:1.2em;vertical-align:-.25em;color:#55634A}#mtoPT{position:fixed;top:62px;left:50%;transform:translateX(-50%);z-index:100000;display:flex;align-items:center;gap:10px;max-width:94vw;background:#2E2E2E;color:#fff;padding:5px 5px 5px 14px;border-radius:22px;box-shadow:0 4px 18px rgba(0,0,0,.2);font:600 12.5px Inter,system-ui,sans-serif;white-space:nowrap}#mtoPT span{overflow:hidden;text-overflow:ellipsis}#mtoPT u{text-decoration:none;opacity:.7}#mtoPT em{font-style:normal;font-weight:400;opacity:.7}@media(max-width:600px){#mtoPT em{display:none}}#mtoPT button{flex:none;border:0;background:#C26445;border-radius:16px;padding:7px 13px;font:600 12.5px Inter,system-ui,sans-serif;cursor:pointer;color:#fff}#mtoPT button.on{background:#2E2E2E;color:#fff}.tw-shs{position:absolute;inset:0;width:100%;height:100%;overflow:visible;z-index:4;touch-action:none}.tw-zw{position:relative}.tw-zw.on{overflow:auto;width:100%;height:min(68vh,680px);border:1px solid #E5DED3;border-radius:10px;touch-action:none;background:#FBF8F3}.tw-zw.on .tw-plw{margin:30px}.tw-zb{position:sticky;top:6px;left:6px;z-index:9;display:inline-flex;gap:4px;align-items:center;background:#fff;border:1px solid #E5DED3;border-radius:999px;padding:3px 6px;box-shadow:0 2px 8px rgba(0,0,0,.08);font-size:12px;font-weight:700}.tw-zb button{width:28px;height:28px;border-radius:50%;border:0;background:#F4EFE7;font-size:16px;font-weight:700;cursor:pointer}.tw-zb button:disabled{opacity:.35}.tw-zb span{min-width:38px;text-align:center}.tw-shs text{pointer-events:none;font-family:Inter,system-ui,sans-serif}.tw-pl-dim .tw-b{opacity:.45;pointer-events:none}.tw-rls{position:absolute;inset:0;width:100%;height:100%;z-index:5;overflow:visible;pointer-events:none;touch-action:none}.tw-rls [data-rl],.tw-rls [data-rle]{pointer-events:stroke;cursor:pointer}.tw-rls .rlhit{pointer-events:stroke}.tw-rled .tw-rlr{display:flex;align-items:center;gap:4px;width:100%;margin:3px 0}.tw-rled .tw-rlr span{flex:1;font-size:12.5px;color:#5C5650}.tw-rled .tw-rlr em{min-width:56px;text-align:center;font-style:normal;font-weight:700;font-size:13px}.tw-rled .tw-rlr button{min-width:38px;padding:6px 4px;font-size:12px}.tw-ed.tw-rled button[data-sp="w:rlturn"]{width:auto;padding:0 14px;border-radius:18px;white-space:nowrap}.tw-shp{margin-top:4px}.tw-shc .tw-pm{width:100%;display:flex;align-items:center;gap:6px}.tw-shc .tw-pm span{flex:1;font-size:13px}.tw-shc .tw-pm input{width:62px;text-align:center;border:1px solid #D6D2C7;border-radius:8px;padding:6px 4px;font-size:14px}.tw-shc .tw-pm small{color:#7A7268}.tw-shok{background:#C26445;color:#fff;border:0;border-radius:18px;padding:7px 16px;font-weight:700;cursor:pointer}.tw-shok[disabled]{opacity:.4}' +
    '.tw-pdf{background:#FBF3EC;border:1px solid #EBCDB9;border-radius:12px;padding:10px 12px;font-size:13px;line-height:1.45;margin:0 0 10px}.tw-pdf small{display:block;color:#7A7268;margin-top:4px}.tw-plw{position:relative}.tw-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;opacity:.45;pointer-events:none;z-index:3;mix-blend-mode:multiply;border-radius:6px}' +
    '.sp-busy{display:flex;flex-direction:column;align-items:center;gap:6px;padding:30px 10px;text-align:center}.sp-busy i{width:34px;height:34px;border-radius:50%;border:3px solid #E2D6C4;border-top-color:#C26445;animation:spin 0.9s linear infinite}.sp-busy small{color:#7A7268}@keyframes spin{to{transform:rotate(360deg)}}.sp-list button[disabled]{opacity:.55;cursor:not-allowed}' +
    '.st-tabs{display:flex;gap:6px;overflow-x:auto;margin:0 0 14px;padding:2px 0 4px;scrollbar-width:none}.st-tabs::-webkit-scrollbar{display:none}.st-tabs button{flex:none;border:1.5px solid #E2D6C4;background:#fff;border-radius:999px;padding:8px 14px;font:600 13px inherit;font-family:inherit;color:#5A5248;cursor:pointer;white-space:nowrap}.st-tabs button.on{background:#2E2E2E;border-color:#2E2E2E;color:#fff}.st-tabs em{font-style:normal;font-size:11px;background:#F2EEE7;color:#5A5248;border-radius:999px;padding:1px 7px;margin-left:4px}.st-tabs button.on em{background:#fff3;color:#fff}.st-none{padding:10px 2px}' +
    '.dsp-h{font-weight:700;font-size:13px;letter-spacing:.04em;text-transform:uppercase;color:#7A7268;margin:16px 0 8px}.sp-list img.dsp-im{width:52px;height:52px;border-radius:10px;object-fit:cover;flex:none;background:#EEE5D8}' +
    '.sp-row{display:flex;flex-direction:column;gap:4px}.sp-row>button{width:100%}.sp-acts{display:flex;gap:8px;justify-content:flex-end;padding:0 6px}.sp-list .sp-acts button{border:0;background:none;padding:4px 6px;font-size:12.5px;color:#7A7268;border-radius:8px}.sp-list .sp-acts button:hover{color:#C26445}' +
    '.sp-list i,.sp-kinds i{font-style:normal;font-size:26px;flex:none}.sp-list b{display:block;font-size:15px}.sp-list small,.sp-kinds small{display:block;font-size:12.5px;color:#7A7268;margin-top:2px}.sp-new{border-style:dashed!important}' +
    '.sp-kinds{display:grid;grid-template-columns:1fr 1fr;gap:12px}.sp-kinds button{flex-direction:column;align-items:flex-start;padding:22px 18px;min-height:170px}.sp-kinds i{font-size:40px}.sp-kinds b{font-size:18px;margin-top:6px}' +
    '.sp-back{border:0;background:none;color:#8a3a1f;font:700 13px inherit;font-family:inherit;cursor:pointer;padding:0;margin:0 0 14px}' +
    '.pp-go{display:block;width:100%;margin:14px 0 0;padding:15px 16px;border:0;border-radius:12px;background:var(--terra,#C26445);color:#fff;font:700 15.5px inherit;font-family:inherit;cursor:pointer;letter-spacing:.01em}.pp-go:hover{filter:brightness(.95)}.pp-card .pg-next{margin:0}' +
    '@media(min-width:900px){body.pdp-prop .pdp-grid{align-items:stretch}#pdp .pp-card{position:sticky;top:var(--pptop,170px);z-index:4;box-shadow:0 6px 24px rgba(46,46,46,.08)}body.pdp-prop:not(.pp-float):not(.cb-studio) .ctas{display:none!important}}' +
    '@media(max-width:600px){.sp-kinds{grid-template-columns:1fr}.sp-kinds button{min-height:0}.sp-bd{padding:24px 14px}.sp-bd h2{font-size:22px}}';
    document.head.appendChild(st); } catch (e) {} })();

})();
