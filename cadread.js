// outrr — 287: read a customer's CAD terrace drawing (PDF) the way an architect would: the drawing's own lines give the
// exact scale and the exact wall edges; Claude (Edge Function "layouts") only says WHICH box is what, on a gridded picture.
//   prep(u8, pj)  → { img (JPEG base64 of the drawing area with a % grid), words (labels with % positions), scale info, lines }
//   toFeet(R, P)  → Claude's answer in % of that picture → the layout in feet (same shape the planner already reads),
//                   every edge pulled onto the nearest drawn line, sizes from the drawing's own dimension scale.
// pj = the pdf.js module (the store loads it from jsDelivr).

const MM_FT = 304.8;

function mul(m, n) { return [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]]; }
const ap = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

// every straight piece of every path, in viewport pixels (y down)
async function lines(pg, vp, pj) {
  const ol = await pg.getOperatorList(), O = pj.OPS, out = [], rects = [], tri = {}; let ctm = vp.transform.slice(); const stack = [];
  for (let i = 0; i < ol.fnArray.length; i++) { const fn = ol.fnArray[i], a = ol.argsArray[i];
    if (fn === O.save) stack.push(ctm.slice()); else if (fn === O.restore) ctm = stack.pop() || ctm; else if (fn === O.transform) ctm = mul(ctm, a);
    else if (fn === O.constructPath) { const ops = a[0], c = a[1]; let j = 0, cx = 0, cy = 0, sx = 0, sy = 0; const seg = (x0, y0, x1, y1) => { const p = ap(ctm, x0, y0), q = ap(ctm, x1, y1); out.push([p[0], p[1], q[0], q[1]]); };
      let pts = [], curv = false; const flush = () => { if (!curv && pts.length >= 3 && pts.length <= 24) { const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
          if (x1 - x0 > 3 && y1 - y0 > 3 && pts.every(q => (Math.abs(q[0] - x0) < 0.8 || Math.abs(q[0] - x1) < 0.8) && (Math.abs(q[1] - y0) < 0.8 || Math.abs(q[1] - y1) < 0.8))) {
            const cn = new Set(pts.map(q => (Math.abs(q[0] - x0) < 0.8 ? 'l' : 'r') + (Math.abs(q[1] - y0) < 0.8 ? 't' : 'b'))); if (cn.size === 4) rects.push([x0, y0, x1, y1]);
            else if (cn.size === 3) { const k = [x0, y0, x1, y1].map(v => Math.round(v)).join(','); if (tri[k]) rects.push([x0, y0, x1, y1]); else tri[k] = 1; } } } pts = []; curv = false; };   /* a box filled as two triangles (CAD exports do that) counts too */   /* 368: closed boxes (a bar, a planter, a pergola frame…) */
      for (const op of ops) {
        if (op === O.rectangle) { const x = c[j++], y = c[j++], w = c[j++], h = c[j++]; seg(x, y, x + w, y); seg(x + w, y, x + w, y + h); seg(x + w, y + h, x, y + h); seg(x, y + h, x, y); cx = x; cy = y; flush(); const p0 = ap(ctm, x, y), p1 = ap(ctm, x + w, y + h); if (Math.abs(p1[0] - p0[0]) > 3 && Math.abs(p1[1] - p0[1]) > 3) rects.push([Math.min(p0[0], p1[0]), Math.min(p0[1], p1[1]), Math.max(p0[0], p1[0]), Math.max(p0[1], p1[1])]); }
        else if (op === O.moveTo) { cx = sx = c[j++]; cy = sy = c[j++]; pts.push(ap(ctm, cx, cy)); }
        else if (op === O.lineTo) { const x = c[j++], y = c[j++]; seg(cx, cy, x, y); cx = x; cy = y; pts.push(ap(ctm, x, y)); }
        else if (op === O.curveTo) { j += 4; cx = c[j++]; cy = c[j++]; curv = true; }
        else if (op === O.curveTo2 || op === O.curveTo3) { j += 2; cx = c[j++]; cy = c[j++]; curv = true; }
        else if (op === O.closePath) { seg(cx, cy, sx, sy); cx = sx; cy = sy; } }
      flush(); } }
  // keep the straight horizontal / vertical pieces (walls, dimension lines) longer than a few pixels
  const L = out.map(s => { const ax = Math.abs(s[0] - s[2]), ay = Math.abs(s[1] - s[3]), h = ay < 0.6 || ay < ax * 0.004, v = ax < 0.6 || ax < ay * 0.004;   /* 368: a dimension line a hair off level still counts */
    if (h) return s[0] <= s[2] ? [s[0], s[1], s[2], s[1], 'h'] : [s[2], s[1], s[0], s[1], 'h']; if (v) return s[1] <= s[3] ? [s[0], s[1], s[0], s[3], 'v'] : [s[0], s[3], s[0], s[1], 'v']; return null; })
    .filter(s => s && Math.hypot(s[2] - s[0], s[3] - s[1]) >= 4);
  L.rects = rects; return L;
}

// the drawing's scale (mm per viewport pixel) from its dimension strings: a number beside a parallel line of about its length
function scaleOf(words, L) {
  const R = [];
  words.forEach(w => { const m0 = /^(\d{3,5})(?:\s*(?:mm)?\s*(?:\[[^\]]*\]|\([^)]*\))?\s*(?:\/?\s*AS PER SITE)?)$/i.exec(w.s); if (!m0) return; const n = +m0[1], vert = w.h > w.w * 1.3, cx = w.x + w.w / 2, cy = w.y + w.h / 2; let best = null;
    for (const s of L) { if ((s[4] === 'v') !== vert) continue; const Ln = s[4] === 'h' ? s[2] - s[0] : s[3] - s[1]; if (Ln < 8) continue;
      const mx = (s[0] + s[2]) / 2, my = (s[1] + s[3]) / 2, dist = s[4] === 'h' ? Math.abs(cy - my) : Math.abs(cx - mx), along = s[4] === 'h' ? Math.abs(cx - mx) : Math.abs(cy - my), tol = Math.max(w.w, w.h) * 0.9 + 4;
      if (dist < tol && along < Ln / 2) { const sc = dist + along * 0.2; if (!best || sc < best[0]) best = [sc, Ln, s]; } }
    // 368: a dimension line broken for its text — the piece ending just before the number + the piece starting just after it, on one line
    const a0 = vert ? w.y : w.x, a1 = vert ? w.y + w.h : w.x + w.w, gp = Math.max(w.w, w.h) * 0.6 + 12; let lft = null, rgt = null;
    for (const s of L) { if ((s[4] === 'v') !== vert) continue; const pos = vert ? (s[0] + s[2]) / 2 : (s[1] + s[3]) / 2, dist = Math.abs(pos - (vert ? cx : cy)); if (dist > Math.max(w.w, w.h) * 0.5 + 4) continue;
      const s0 = vert ? s[1] : s[0], s1 = vert ? s[3] : s[2]; if (s1 - s0 < 8) continue;
      const am = a0 + (a1 - a0) * 0.45; if (s1 <= am && s1 >= a0 - gp && (!lft || s1 - s0 > lft[1] - lft[0])) lft = [s0, s1, pos]; if (s0 >= am && s0 <= a1 + gp && (!rgt || s1 - s0 > rgt[1] - rgt[0])) rgt = [s0, s1, pos]; }
    if (lft && rgt && Math.abs(lft[2] - rgt[2]) < 3) { const Ln = rgt[1] - lft[0]; if (!best || Math.abs(Ln - best[1]) > 2) R.push({ r: n / Ln, w: Object.assign({}, w, vert ? { y: lft[0], h: Ln } : { x: lft[0], w: Ln }) }); }
    if (best) { const s = best[2]; R.push({ r: n / best[1], w: Object.assign({}, w, vert ? { y: s[1], h: s[3] - s[1] } : { x: s[0], w: s[2] - s[0] }) }); } });   /* 368: the dimension's whole line (the drawing area is ringed by them) */
  if (R.length < 3) return null;
  // the most common ratio (within 3 %) wins
  let top = null; R.forEach(a => { const k = R.filter(b => Math.abs(b.r / a.r - 1) < 0.03); if (!top || k.length > top.length) top = k; });
  if (top.length < 3) return null; const rs = top.map(a => a.r).sort((p, q) => p - q);
  return { mmPx: rs[Math.floor(rs.length / 2)], n: top.length, of: R.length, dims: top.map(a => a.w) };
}

// 345 (owner: "tracing accurate nahi"): the roof's outline straight from the drawing — every filled / stroked path is drawn
// onto a mask, hatching is merged, thin lines (dimensions, text, frames) are dropped, small gaps sealed, and the outer
// edge of the walls is traced and simplified. Claude's outline is used only when this finds nothing that fits.
function morph(M, w, h, r, dil) {   // square dilation (dil) / erosion, separable, running counts — O(n)
  if (r < 1) return M; const T = new Uint8Array(w * h), O = new Uint8Array(w * h), on = dil ? 1 : 0;
  for (let y = 0; y < h; y++) { const o = y * w; let c = 0; for (let x = -r; x < w; x++) { const a = x + r, d = x - r - 1; if (a < w && (M[o + a] === on)) c++; if (d >= 0 && (M[o + d] === on)) c--; if (x >= 0) T[o + x] = c > 0 ? on : 1 - on; } }
  for (let x = 0; x < w; x++) { let c = 0; for (let y = -r; y < h; y++) { const a = y + r, d = y - r - 1; if (a < h && (T[a * w + x] === on)) c++; if (d >= 0 && (T[d * w + x] === on)) c--; if (y >= 0) O[y * w + x] = c > 0 ? on : 1 - on; } }
  return O; }
async function wallOutline(pg, vp, pj, mmPx) {
  const S = Math.min(1, 2200 / Math.max(vp.width, vp.height)), w = Math.round(vp.width * S), h = Math.round(vp.height * S), mpx = mmPx / S, R = v => Math.max(1, Math.round(v / mpx));
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); const cv2 = document.createElement('canvas'); cv2.width = w; cv2.height = h; const g2 = cv2.getContext('2d'); g2.fillStyle = '#fff'; g2.fillRect(0, 0, w, h);   /* 371: the fills in their own colours (a dark projection outside the parapet) */ g.fillStyle = g.strokeStyle = '#000'; g.lineCap = 'butt';
  const ol = await pg.getOperatorList(), O = pj.OPS; let ctm = vp.transform.slice(), fill = [0, 0, 0], lw = 0, path = null; const st = [];
  const dev = (x, y) => { const q = ap(ctm, x, y); return [q[0] * S, q[1] * S]; }, white = c => c[0] > 235 && c[1] > 235 && c[2] > 235;
  for (let i = 0; i < ol.fnArray.length; i++) { const fn = ol.fnArray[i], a = ol.argsArray[i];
    if (fn === O.save) st.push([ctm.slice(), fill, lw]); else if (fn === O.restore) { const z = st.pop(); if (z) [ctm, fill, lw] = z; } else if (fn === O.transform) ctm = mul(ctm, a);
    else if (fn === O.setFillRGBColor) fill = [a[0], a[1], a[2]]; else if (fn === O.setFillGray) fill = [a[0] * 255, a[0] * 255, a[0] * 255]; else if (fn === O.setLineWidth) lw = +a[0] || 0;
    else if (fn === O.constructPath) { const ops = a[0], c = a[1]; let j = 0, cx = 0, cy = 0; path = new Path2D();
      const mv = (x, y) => { const q = dev(x, y); path.moveTo(q[0], q[1]); }, ln = (x, y) => { const q = dev(x, y); path.lineTo(q[0], q[1]); }, bz = (x1, y1, x2, y2, x3, y3) => { const p1 = dev(x1, y1), p2 = dev(x2, y2), p3 = dev(x3, y3); path.bezierCurveTo(p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]); };
      for (const op of ops) {
        if (op === O.rectangle) { const x = c[j++], y = c[j++], ww = c[j++], hh = c[j++]; mv(x, y); ln(x + ww, y); ln(x + ww, y + hh); ln(x, y + hh); path.closePath(); cx = x; cy = y; }
        else if (op === O.moveTo) { cx = c[j++]; cy = c[j++]; mv(cx, cy); } else if (op === O.lineTo) { cx = c[j++]; cy = c[j++]; ln(cx, cy); }
        else if (op === O.curveTo) { const v = c.slice(j, j + 6); j += 6; bz(...v); cx = v[4]; cy = v[5]; }
        else if (op === O.curveTo2) { const v = c.slice(j, j + 4); j += 4; bz(cx, cy, v[0], v[1], v[2], v[3]); cx = v[2]; cy = v[3]; }
        else if (op === O.curveTo3) { const v = c.slice(j, j + 4); j += 4; bz(v[0], v[1], v[2], v[3], v[2], v[3]); cx = v[2]; cy = v[3]; }
        else if (op === O.closePath) path.closePath(); } }
    else if (path && (fn === O.fill || fn === O.eoFill || fn === O.fillStroke || fn === O.eoFillStroke || fn === O.closeFillStroke || fn === O.closeEOFillStroke || fn === O.stroke || fn === O.closeStroke)) {
      const doFill = fn !== O.stroke && fn !== O.closeStroke, doStroke = !(fn === O.fill || fn === O.eoFill);
      if (doFill && !white(fill)) { const fr = fn === O.eoFill || fn === O.eoFillStroke || fn === O.closeEOFillStroke ? 'evenodd' : 'nonzero'; g.fill(path, fr); g2.fillStyle = `rgb(${fill.map(v => Math.round(v)).join(',')})`; g2.fill(path, fr); }
      if (doStroke) { const sc = Math.hypot(ctm[0], ctm[1]) * S; g.lineWidth = Math.max(1, lw * sc); g.stroke(path); }
      path = null; }
    else if (fn === O.endPath) path = null; }
  const D = g.getImageData(0, 0, w, h).data; let M = new Uint8Array(w * h); for (let k = 0; k < w * h; k++) M[k] = D[k * 4] < 128 ? 1 : 0;
  M = morph(morph(M, w, h, R(55), true), w, h, R(55), false);    // hatching / double lines → solid walls
  M = morph(morph(M, w, h, R(70), false), w, h, R(70), true);    // thin lines (dimensions, text, frames) gone
  const rg = R(560); let G = morph(M, w, h, rg, true);              // gaps up to ~1.1 m (a door) sealed for the outside flood
  const ext = new Uint8Array(w * h), q = new Int32Array(w * h); let qh = 0, qt = 0; const push = k => { if (!ext[k] && !G[k]) { ext[k] = 1; q[qt++] = k; } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); } for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (qh < qt) { const k = q[qh++], x = k % w; if (x > 0) push(k - 1); if (x < w - 1) push(k + 1); if (k >= w) push(k - w); if (k < w * (h - 1)) push(k + w); }
  let In = new Uint8Array(w * h); for (let k = 0; k < w * h; k++) In[k] = ext[k] ? 0 : 1; In = morph(In, w, h, rg, false);   // back to the wall's real outer face
  { const D2 = g2.getImageData(0, 0, w, h).data; let Dk = new Uint8Array(w * h); for (let k = 0; k < w * h; k++) { const r = D2[k * 4], gg = D2[k * 4 + 1], b = D2[k * 4 + 2], mx = Math.max(r, gg, b); Dk[k] = mx < 140 && mx - Math.min(r, gg, b) < 28 ? 1 : 0; }
    Dk = morph(morph(Dk, w, h, R(350), false), w, h, R(350), true);   // only dark fills thicker than ~70 cm (a projection / slab, never a 23 cm parapet)
    const cut = new Uint8Array(w * h), Out = new Uint8Array(w * h); let n0 = 0, nc = 0; qh = qt = 0; for (let k = 0; k < w * h; k++) Out[k] = In[k] ? 0 : 1; const nO = morph(Out, w, h, R(1200), true);   /* lines / text drawn just outside merge into the roof shape — seed within ~1.2 m of its edge */   // dark fill reached from outside the roof = not terrace (owner: Aman's projection beyond the pink parapet)
    for (let k = 0; k < w * h; k++) { if (In[k]) n0++; if (In[k] && Dk[k] && nO[k]) { cut[k] = 1; q[qt++] = k; } }
    while (qh < qt) { const k = q[qh++], x = k % w; nc++; for (const nb of [x > 0 ? k - 1 : -1, x < w - 1 ? k + 1 : -1, k - w, k + w]) if (nb >= 0 && nb < w * h && In[nb] && Dk[nb] && !cut[nb]) { cut[nb] = 1; q[qt++] = nb; } }
    if (nc && nc < n0 * 0.3) { for (let k = 0; k < w * h; k++) if (cut[k]) In[k] = 0;
      const cc = morph(morph(cut, w, h, R(1000), true), w, h, R(1000), false);   // a box / gap drawn inside the projection (between its dark parts) goes too
      for (let k = 0; k < w * h; k++) if (cc[k]) In[k] = 0; In = morph(morph(In, w, h, R(120), false), w, h, R(120), true);
      const nz = morph(cc, w, h, R(700), true); let bx0 = w, by0 = h, bx1 = 0, by1 = 0; for (let k = 0; k < w * h; k++) if (In[k] && !nz[k]) { const x = k % w, y = (k / w) | 0; if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; }
      const gm = R(700); for (let k = 0; k < w * h; k++) if (In[k] && nz[k]) { const x = k % w, y = (k / w) | 0; if (x < bx0 - gm || x > bx1 + gm || y < by0 - gm || y > by1 + gm) In[k] = 0; } } }   // a frame line sticking out past the roof's edge by the projection goes too
  // the biggest piece
  const lab = new Int32Array(w * h); let best = 0, bestN = 0, id = 0;
  for (let k0 = 0; k0 < w * h; k0++) { if (!In[k0] || lab[k0]) continue; id++; let n = 0; qh = qt = 0; q[qt++] = k0; lab[k0] = id;
    while (qh < qt) { const k = q[qh++], x = k % w; n++; for (const nb of [x > 0 ? k - 1 : -1, x < w - 1 ? k + 1 : -1, k - w, k + w]) if (nb >= 0 && nb < w * h && In[nb] && !lab[nb]) { lab[nb] = id; q[qt++] = nb; } }
    if (n > bestN) { bestN = n; best = id; } }
  if (!best || bestN < w * h * 0.01) return null;
  const out = simplify(traceOut((x, y) => x >= 0 && y >= 0 && x < w && y < h && lab[y * w + x] === best, w, h), R).map(p => [p[0] / S, p[1] / S]);
  // closed rooms inside the roof (walls all round, doors ≤ ~1.1 m): the open floor (not wall, gaps sealed) splits into pieces — the biggest is the terrace, the rest are rooms
  const fl = new Int32Array(w * h), rooms = [], px2 = (mpx / 304.8) ** 2; let fid = 0, bigN = 0; const comps = [];
  for (let k0 = 0; k0 < w * h; k0++) { if (lab[k0] !== best || G[k0] || fl[k0]) continue; fid++; let n = 0, x0 = w, y0 = h, x1 = 0, y1 = 0; qh = qt = 0; q[qt++] = k0; fl[k0] = fid;
    while (qh < qt) { const k = q[qh++], x = k % w, y = (k / w) | 0; n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (const nb of [x > 0 ? k - 1 : -1, x < w - 1 ? k + 1 : -1, k - w, k + w]) if (nb >= 0 && nb < w * h && lab[nb] === best && !G[nb] && !fl[nb]) { fl[nb] = fid; q[qt++] = nb; } }
    comps.push({ n, b: [x0, y0, x1 + 1, y1 + 1] }); if (n > bigN) bigN = n; }
  const wt = rg + R(230);   // back out to the walls' outer face
  comps.forEach(c => { const sq = c.n * px2; if (c.n === bigN || sq < 20 || sq > 700 || c.n > bigN * 0.35) return; rooms.push([(c.b[0] - wt) / S, (c.b[1] - wt) / S, (c.b[2] + wt) / S, (c.b[3] + wt) / S]); });
  out.rooms = rooms; out.mask = { G, w, h, S, rg }; return out; }
// the outer edge of a pixel shape (pixel corners), walking with the shape on the right
function traceOut(at, w, h) { let sx = -1, sy = -1;
  for (let k = 0; k < w * h && sx < 0; k++) if (at(k % w, (k / w) | 0)) { sx = k % w; sy = (k / w) | 0; } if (sx < 0) return [];
  const pts = []; let x = sx, y = sy, dx = 1, dy = 0, guard = 0;   // walk along pixel edges keeping the shape on the right
  do { pts.push([x, y]);
    const L = (a, b) => at(x + a, y + b); let nd;
    // directions: right (1,0) needs the cell below-right (x, y) in, the cell above-right (x, y-1) out …
    const ok = (ddx, ddy) => ddx === 1 ? L(0, 0) && !L(0, -1) : ddx === -1 ? L(-1, -1) && !L(-1, 0) : ddy === 1 ? L(-1, 0) && !L(0, 0) : L(0, -1) && !L(-1, -1);
    const cand = [[-dy, dx], [dx, dy], [dy, -dx], [-dx, -dy]];   // right turn first (shape on the right), straight, left, back
    nd = cand.find(c => ok(c[0], c[1])) || [-dx, -dy]; dx = nd[0]; dy = nd[1]; x += dx; y += dy;
  } while ((x !== sx || y !== sy) && ++guard < 4 * w * h);
  return pts; }
// straight-line a traced edge: Douglas–Peucker, near-straight walls made exact, tiny jogs (columns, a pipe) dropped; R(mm) = pixels
function simplify(pts, R) { if (pts.length < 4) return [];
  const rdp = (P, e) => { if (P.length < 3) return P; const a = P[0], b = P[P.length - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let mi = 0, md = 0;
    for (let i = 1; i < P.length - 1; i++) { const d = Math.abs((b[0] - a[0]) * (a[1] - P[i][1]) - (a[0] - P[i][0]) * (b[1] - a[1])) / L; if (d > md) { md = d; mi = i; } }
    return md > e ? rdp(P.slice(0, mi + 1), e).slice(0, -1).concat(rdp(P.slice(mi), e)) : [a, b]; };
  let fi = 0, fd = 0; pts.forEach((p, i) => { const d = Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]); if (d > fd) { fd = d; fi = i; } });   // a closed loop: split at the point farthest from the start
  const eps = Math.max(1.2, R(25)); let P = rdp(pts.slice(0, fi + 1), eps).concat(rdp(pts.slice(fi).concat([pts[0]]), eps).slice(1, -1));
  // straight walls: nearly vertical / horizontal edges made exact
  for (let it = 0; it < 2; it++) for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], ax = Math.abs(b[0] - a[0]), ay = Math.abs(b[1] - a[1]);
    if (ax < ay * 0.04 && ax < R(60)) { const m = (a[0] + b[0]) / 2; a[0] = b[0] = m; } else if (ay < ax * 0.04 && ay < R(60)) { const m = (a[1] + b[1]) / 2; a[1] = b[1] = m; } }
  const tidy = () => { P = P.filter((p, i) => { const a = P[(i - 1 + P.length) % P.length], b = P[(i + 1) % P.length]; return Math.abs((a[0] - p[0]) * (b[1] - p[1]) - (a[1] - p[1]) * (b[0] - p[0])) > 0.5 && Math.hypot(a[0] - p[0], a[1] - p[1]) > 0.01; }); };
  const straight = () => { for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], ax = Math.abs(b[0] - a[0]), ay = Math.abs(b[1] - a[1]);
    if (ax < ay * 0.06 && ax < R(180)) { const m = (a[0] + b[0]) / 2; a[0] = b[0] = m; } else if (ay < ax * 0.06 && ay < R(180)) { const m = (a[1] + b[1]) / 2; a[1] = b[1] = m; } } };
  // walls lined up: x of every near-vertical edge (y of near-horizontal) within ~16 cm become one value (length-weighted) — drops columns / pipes / small jogs
  const axE = i => { const a = P[(i + P.length) % P.length], b = P[(i + 1 + P.length) % P.length], d0 = Math.abs(b[0] - a[0]), d1 = Math.abs(b[1] - a[1]); return d0 < d1 * 0.12 || d1 < d0 * 0.12; };   // an arc's pieces (slanted neighbours) are left alone
  const snapAx = ax => { const E = []; P.forEach((a, i) => { const b = P[(i + 1) % P.length], d0 = Math.abs(b[0] - a[0]), d1 = Math.abs(b[1] - a[1]); if ((ax === 0 ? d0 < d1 * 0.12 : d1 < d0 * 0.12) && axE(i - 1) && axE(i + 1)) E.push({ i, v: (a[ax] + b[ax]) / 2, L: Math.hypot(d0, d1) }); });
    E.sort((p, q) => p.v - q.v); const tol = R(170); let g = [];
    const flush = () => { if (!g.length) return; const m = g.reduce((s0, e) => s0 + e.v * e.L, 0) / g.reduce((s0, e) => s0 + e.L, 0); g.forEach(e => { P[e.i][ax] = m; P[(e.i + 1) % P.length][ax] = m; }); g = []; };
    E.forEach(e => { if (g.length && e.v - g[0].v > tol) flush(); g.push(e); }); flush(); };
  snapAx(0); snapAx(1); tidy();
  tidy(); for (let it = 0; it < 30; it++) { const tiny = R(160); let k = P.findIndex((p, i) => { const q = P[(i + 1) % P.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]) < tiny; }); if (k < 0 || P.length < 5) break;
    P.splice((k + 1) % P.length, 1); straight(); straight(); tidy(); }
  return P; }

export async function prep(u8, pj, pageNo) {
  const doc = await pj.getDocument({ data: u8.slice() }).promise, page = Math.min(doc.numPages, pageNo || 1), pg = await doc.getPage(page);
  const v0 = pg.getViewport({ scale: 1 }), k = Math.min(4, 3000 / Math.max(v0.width, v0.height)), vp = pg.getViewport({ scale: k });
  const L = await lines(pg, vp, pj), tc = await pg.getTextContent(), words = [];
  tc.items.forEach(it => { const s = String(it.str || '').trim(); if (!s) return; const m = mul(vp.transform, it.transform), fh = Math.hypot(m[2], m[3]), rot = Math.abs(m[1]) > Math.abs(m[0]);
    const wpx = (it.width || 0) * k, x = m[4], y = m[5]; words.push(rot ? { s, x: x - fh, y: y - wpx, w: fh, h: wpx } : { s, x, y: y - fh, w: wpx, h: fh }); });
  const sc = scaleOf(words, L);
  // the drawing area = round the dimensions that fit the scale (the plan is ringed by them); else the whole sheet
  let box = [0, 0, vp.width, vp.height];
  if (sc && sc.dims.length >= 3) { const xs = sc.dims.flatMap(w => [w.x, w.x + w.w]), ys = sc.dims.flatMap(w => [w.y, w.y + w.h]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), mx = (x1 - x0) * 0.12 + 24, my = (y1 - y0) * 0.12 + 24;
    box = [Math.max(0, x0 - mx), Math.max(0, y0 - my), Math.min(vp.width, x1 + mx), Math.min(vp.height, y1 + my)]; }
  // 368: the roof's traced walls are part of the area too (a planned cabin can stand beyond the last dimension)
  let wall = null, rooms = []; try { if (sc) { wall = await wallOutline(pg, vp, pj, sc.mmPx); rooms = (wall && wall.rooms) || []; } } catch (e) { wall = null; }
  if (wall && wall.length >= 4) { const xs = wall.map(q => q[0]), ys = wall.map(q => q[1]), wx0 = Math.min(...xs), wx1 = Math.max(...xs), wy0 = Math.min(...ys), wy1 = Math.max(...ys), ar = (wx1 - wx0) * (wy1 - wy0);
    if (ar < 0.85 * vp.width * vp.height && ar > 0.02 * vp.width * vp.height) { const mx = (wx1 - wx0) * 0.06 + 16, my = (wy1 - wy0) * 0.06 + 16; box = [Math.max(0, Math.min(box[0], wx0 - mx)), Math.max(0, Math.min(box[1], wy0 - my)), Math.min(vp.width, Math.max(box[2], wx1 + mx)), Math.min(vp.height, Math.max(box[3], wy1 + my))]; } }
  // the picture Claude sees: that area, long side ≤ 1568 px, a light grid every 5 % with numbers every 10 %
  const full = document.createElement('canvas'); full.width = Math.round(vp.width); full.height = Math.round(vp.height); const fx = full.getContext('2d'); fx.fillStyle = '#fff'; fx.fillRect(0, 0, full.width, full.height); await pg.render({ canvasContext: fx, viewport: vp }).promise;
  const bw = box[2] - box[0], bh = box[3] - box[1], f = Math.min(1, 1568 / Math.max(bw, bh)), c = document.createElement('canvas'); c.width = Math.round(bw * f); c.height = Math.round(bh * f);
  const cx = c.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, c.height); cx.drawImage(full, box[0], box[1], bw, bh, 0, 0, c.width, c.height);
  cx.lineWidth = 1; cx.font = '600 13px sans-serif'; for (let p = 5; p < 100; p += 5) { const gx = c.width * p / 100, gy = c.height * p / 100; cx.strokeStyle = p % 10 ? 'rgba(0,140,255,.12)' : 'rgba(0,140,255,.3)';
    cx.beginPath(); cx.moveTo(gx, 0); cx.lineTo(gx, c.height); cx.moveTo(0, gy); cx.lineTo(c.width, gy); cx.stroke(); if (!(p % 10)) { cx.fillStyle = 'rgba(0,110,220,.85)'; cx.fillText(String(p), gx + 2, 13); cx.fillText(String(p), 2, gy - 2); } }
  // 368: planter boxes = dark outlined boxes with plants (green) inside — found on the picture itself (they are drawn as many short strokes)
  const dark = []; try { const f2 = Math.min(1, 3000 / Math.max(full.width, full.height)), w2 = Math.round(full.width * f2), h2 = Math.round(full.height * f2), c2 = document.createElement('canvas'); c2.width = w2; c2.height = h2; const g2 = c2.getContext('2d'); g2.drawImage(full, 0, 0, w2, h2);
    const D = g2.getImageData(0, 0, w2, h2).data, N = w2 * h2, dk = new Uint8Array(N), gr = new Uint8Array(N); for (let k = 0; k < N; k++) { const r = D[k * 4], g = D[k * 4 + 1], b = D[k * 4 + 2]; dk[k] = Math.max(r, g, b) < 80 ? 1 : 0; gr[k] = g > 140 && r < 150 && b < 150 && g > r + 30 ? 1 : 0; }
    const lab = new Int32Array(N), q = new Int32Array(N); let id = 0;
    for (let k0 = 0; k0 < N; k0++) { if (!dk[k0] || lab[k0]) continue; id++; let qh = 0, qt = 0, n = 0, x0 = w2, y0 = h2, x1 = 0, y1 = 0; q[qt++] = k0; lab[k0] = id;
      while (qh < qt) { const k = q[qh++], x = k % w2, y = (k / w2) | 0; n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w2 || yy >= h2) continue; const nb = yy * w2 + xx; if (dk[nb] && !lab[nb]) { lab[nb] = id; q[qt++] = nb; } } }
      const bw2 = x1 - x0 + 1, bh2 = y1 - y0 + 1; if (bw2 < 18 || bh2 < 18 || bw2 > w2 * 0.4 || bh2 > h2 * 0.4 || n > bw2 * bh2 * 0.35) continue;
      let gn = 0; for (let y = y0; y <= y1; y += 2) for (let x = x0; x <= x1; x += 2) gn += gr[y * w2 + x]; if (gn * 4 < bw2 * bh2 * 0.02) continue;
      dark.push([x0 / f2, y0 / f2, (x1 + 1) / f2, (y1 + 1) / f2]); } } catch (e) {}
  L.dark = dark;
  const img = c.toDataURL('image/jpeg', 0.85).split(',')[1], pct = (x, y) => [+((x - box[0]) / bw * 100).toFixed(1), +((y - box[1]) / bh * 100).toFixed(1)];
  const labels = words.filter(w => /[A-Za-z]{3,}/.test(w.s) && w.x >= box[0] && w.x <= box[2] && w.y >= box[1] && w.y <= box[3]).slice(0, 160).map(w => { const p = pct(w.x + w.w / 2, w.y + w.h / 2); return { t: w.s.slice(0, 40), x: p[0], y: p[1] }; });
  // 370: the longest written dimension each way (the overall size round the drawing) — the roof size when no parapet can be traced
  let over = null; if (sc) { const hz = sc.dims.filter(w => w.w >= w.h).sort((a, b) => b.w - a.w)[0], vt = sc.dims.filter(w => w.h > w.w).sort((a, b) => b.h - a.h)[0]; over = { h: hz ? [hz.x, hz.x + hz.w] : null, v: vt ? [vt.y, vt.y + vt.h] : null }; }
  return { page, img, labels, box, wall, rooms, full, over, mmPx: sc ? sc.mmPx : null, dimsUsed: sc ? sc.n : 0, lines: L, W: vp.width, H: vp.height, bgFrac: null };
}

// 368: the sizes each kind can be (ft: longest side min / max, shortest side min / max) — a drawn box outside them is not that thing
const RANGE = { bar: [3, 25, 1.2, 4.5], counter: [3, 25, 1.2, 4.5], fbench: [3, 40, 1.2, 4.5], water: [2, 20, 0.8, 8], feature: [3, 40, 0.2, 3], vgarden: [2, 40, 0.2, 3], privacy: [2, 80, 0.1, 2.5], pergola: [6, 45, 5, 45], deck: [4, 60, 3, 60], turf: [4, 80, 4, 80],
  planter: [1.2, 60, 0.8, 30], shaftcover: [2, 40, 1.5, 30], cabin: [8, 80, 6, 50], sofa: [3, 20, 2, 14], dining: [3, 16, 2.5, 10], jacuzzi: [4, 14, 4, 14], swing: [2.5, 8, 2, 6], firepit: [2, 6, 2, 6], umbrella: [5, 14, 5, 14] };
const BIGK = new Set(['pergola', 'cabin', 'turf', 'deck']);
// 368: a size as written on a drawing → feet: 22'-5"X14'-3", 11'1" x 10'3", 3050 X 3050, 2140, 3030 [9'-11"] (one or two numbers)
export function sizeOf(t) { if (!t) return null; t = String(t).replace(/[″“”]/g, '"').replace(/[′’‘]/g, "'").replace(/\[[^\]]*\]/g, ' ');
  const one = u => { u = u.trim(); let m = /^(\d{1,3})\s*'\s*-?\s*(\d{1,2}(?:\.\d+)?)?\s*"?$/.exec(u); if (m) return +m[1] + (+m[2] || 0) / 12; m = /^(\d{3,5})\s*(mm)?$/i.exec(u); if (m) return +m[1] / MM_FT; m = /^(\d+(?:\.\d+)?)\s*m$/i.exec(u); if (m) return +m[1] * 1000 / MM_FT; return null; };
  const parts = t.split(/\s*[xX×*\/]\s*/).map(one).filter(v => v != null && v > 0.3 && v < 200); return parts.length ? parts.slice(0, 2) : null; }

// 368: a porta cabin drawn with a coloured floor (tiles / hatch) — the floor's own colour round its label, flooded up to its walls, is its exact outline
function cabRegion(P, lab, cb, fpx) { const F = P.full; if (!F || !lab.length) return null;
  const S = Math.min(1, 1600 / Math.max(F.width, F.height)), w = Math.round(F.width * S), h = Math.round(F.height * S), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(F, 0, 0, w, h);
  const D = g.getImageData(0, 0, w, h).data, at = (x, y) => (y * w + x) * 4, q0 = lab[0], lx = Math.round(q0[0] * S), ly = Math.round(q0[1] * S), cnt = {};
  for (let r = 10; r <= 40; r += 6) for (let a = 0; a < 24; a++) { const x = Math.round(lx + Math.cos(a / 24 * 6.283) * r * 1.6), y = Math.round(ly + Math.sin(a / 24 * 6.283) * r); if (x < 0 || y < 0 || x >= w || y >= h) continue; const k = at(x, y), R = D[k], G = D[k + 1], B = D[k + 2];
    if (Math.min(R, G, B) > 238 || Math.max(R, G, B) < 70 || (R > 200 && G < 100 && B > 150)) continue; const key = [R, G, B].map(v => v >> 4).join(','); cnt[key] = (cnt[key] || 0) + 1; }
  const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]; if (!top || top[1] < 6) return null; const col = top[0].split(',').map(v => (+v << 4) + 8);
  let M = new Uint8Array(w * h); for (let k = 0; k < w * h; k++) { const d = Math.max(Math.abs(D[k * 4] - col[0]), Math.abs(D[k * 4 + 1] - col[1]), Math.abs(D[k * 4 + 2] - col[2])); M[k] = d < 26 ? 1 : 0; }
  const r = Math.max(1, Math.round(0.25 / (fpx / S)));   /* tile joints / furniture lines (≤ ~6 in) closed */
  M = morph(morph(M, w, h, r, true), w, h, r, false); for (let y = Math.max(0, ly - 6); y < Math.min(h, ly + 6); y++) for (let x = Math.max(0, lx - 30); x < Math.min(w, lx + 30); x++) M[y * w + x] = 1;   /* the label's white box */
  const lab2 = new Int32Array(w * h), Q = new Int32Array(w * h); let qh = 0, qt = 0; const s0 = ly * w + lx; if (!M[s0]) return null; Q[qt++] = s0; lab2[s0] = 1; let n = 0;
  while (qh < qt) { const k = Q[qh++], x = k % w; n++; for (const nb of [x > 0 ? k - 1 : -1, x < w - 1 ? k + 1 : -1, k - w, k + w]) if (nb >= 0 && nb < w * h && M[nb] && !lab2[nb]) { lab2[nb] = 1; Q[qt++] = nb; } }
  const ft2 = (fpx / S) ** 2, sq = n * ft2; if (sq < 40 || sq > 4000) return null;
  const pts = simplify(traceOut((x, y) => x >= 0 && y >= 0 && x < w && y < h && lab2[y * w + x] === 1, w, h), mm => Math.max(1, Math.round(mm / MM_FT / (fpx / S))));
  if (pts.length < 4) return null; const ex = 0.55 / (fpx / S);   /* the floor stops at the walls' inner face — out to their outer face (~6 in) */
  const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), bx = [Math.min(...xs) - ex, Math.min(...ys) - ex, Math.max(...xs) + ex, Math.max(...ys) + ex].map(v => v / S);
  const ar = r2 => Math.max(0, r2[2] - r2[0]) * Math.max(0, r2[3] - r2[1]), cbA = ar(cb), bA = ar(bx); if (cbA > 0 && (bA < cbA * 0.25 || bA > cbA * 3)) return null;
  const mx = (Math.min(...xs) + Math.max(...xs)) / 2, my = (Math.min(...ys) + Math.max(...ys)) / 2, poly = pts.map(q => [(q[0] + (q[0] < mx ? -ex : ex)) / S, (q[1] + (q[1] < my ? -ex : ex)) / S]);
  return { box: bx, poly: pts.length > 4 ? poly : null }; }

// 369: a porta cabin drawn only as walls (rooms, no coloured floor) — the walls' mask round Claude's box, doors sealed, flooded from the
// crop's edge; what the flood can't reach and holds Claude's box centre is the cabin (its rooms + walls) — traced to its outer edge
function cabWalls(P, cb, fpx, avoid) { const W0 = P.wall && P.wall.mask; if (!W0) return null; const { G, w, h, S, rg } = W0, mpx = (1 / fpx) * S;   /* px of the mask per ft */
  const m = Math.max(cb[2] - cb[0], cb[3] - cb[1]) * 0.25 + 4 / fpx, X0 = Math.max(0, Math.floor((cb[0] - m) * S)), Y0 = Math.max(0, Math.floor((cb[1] - m) * S)), X1 = Math.min(w - 1, Math.ceil((cb[2] + m) * S)), Y1 = Math.min(h - 1, Math.ceil((cb[3] + m) * S)), cw = X1 - X0 + 1, ch = Y1 - Y0 + 1;
  if (cw < 8 || ch < 8) return null; const ext = new Uint8Array(cw * ch), q = new Int32Array(cw * ch); let qh = 0, qt = 0; const g = (x, y) => G[(Y0 + y) * w + X0 + x];
  const push = k => { if (!ext[k] && !g(k % cw, (k / cw) | 0)) { ext[k] = 1; q[qt++] = k; } };
  for (let x = 0; x < cw; x++) { push(x); push((ch - 1) * cw + x); } for (let y = 0; y < ch; y++) { push(y * cw); push(y * cw + cw - 1); }
  while (qh < qt) { const k = q[qh++], x = k % cw; if (x > 0) push(k - 1); if (x < cw - 1) push(k + 1); if (k >= cw) push(k - cw); if (k < cw * (ch - 1)) push(k + cw); }
  let In = new Uint8Array(cw * ch); for (let k = 0; k < cw * ch; k++) In[k] = ext[k] ? 0 : 1; In = morph(In, cw, ch, rg, false);   /* back to the walls' real outer face */
  (avoid || []).forEach(b => { const a0 = Math.max(0, Math.floor(b[0] * S) - X0), b0 = Math.max(0, Math.floor(b[1] * S) - Y0), a1 = Math.min(cw, Math.ceil(b[2] * S) - X0), b1 = Math.min(ch, Math.ceil(b[3] * S) - Y0); for (let y = b0; y < b1; y++) for (let x = a0; x < a1; x++) In[y * cw + x] = 0; });   /* what already stands (stairs room, lift, shafts) is never the cabin */
  const ro = Math.max(1, Math.round(2.2 * mpx)); In = morph(morph(In, cw, ch, ro, false), cw, ch, ro, true);   /* strips under ~4 ft wide (a balcony between the cabin and the parapet) fall away */
  const cx = Math.round(((cb[0] + cb[2]) / 2) * S) - X0, cy = Math.round(((cb[1] + cb[3]) / 2) * S) - Y0; let s0 = -1, bd = 1e9;   /* the inside piece nearest Claude's box centre */
  for (let y = 0; y < ch; y += 2) for (let x = 0; x < cw; x += 2) if (In[y * cw + x]) { const d = (x - cx) ** 2 + (y - cy) ** 2; if (d < bd) { bd = d; s0 = y * cw + x; } }
  if (s0 < 0) return null; const lab = new Uint8Array(cw * ch); qh = qt = 0; q[qt++] = s0; lab[s0] = 1; let n = 0;
  while (qh < qt) { const k = q[qh++], x = k % cw; n++; for (const nb of [x > 0 ? k - 1 : -1, x < cw - 1 ? k + 1 : -1, k - cw, k + cw]) if (nb >= 0 && nb < cw * ch && In[nb] && !lab[nb]) { lab[nb] = 1; q[qt++] = nb; } }
  const sq = n / (mpx * mpx), cbSq = (cb[2] - cb[0]) * (cb[3] - cb[1]) * fpx * fpx; if (sq < 40 || sq > cbSq * 2.5 || sq < cbSq * 0.3) return null;
  const pts = simplify(traceOut((x, y) => x >= 0 && y >= 0 && x < cw && y < ch && lab[y * cw + x] === 1, cw, ch), mm => Math.max(1, Math.round(mm / MM_FT * mpx))); if (pts.length < 4) return null;
  const poly = pts.map(p0 => [(p0[0] + X0) / S, (p0[1] + Y0) / S]), xs = poly.map(p0 => p0[0]), ys = poly.map(p0 => p0[1]);
  return { box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], poly: poly.length > 4 ? poly : null }; }

// 369: walls of a new cabin are drawn in their own colour (teal, green…) — that colour round Claude's box is the cabin's walls: thickened, doors
// sealed, flooded from the crop's edge; the piece it can't reach nearest Claude's box centre = the cabin (rooms + walls), traced
function cabWallCol(P, cb, fpx, avoid) { const F = P.full; if (!F) return null; const S = Math.min(1, 1600 / Math.max(F.width, F.height)), ppf = S / fpx;   /* px per ft on this picture */
  const m = Math.max(cb[2] - cb[0], cb[3] - cb[1]) * 0.25 + 5 / fpx, X0 = Math.max(0, Math.floor((cb[0] - m) * S)), Y0 = Math.max(0, Math.floor((cb[1] - m) * S)), X1 = Math.min(Math.round(F.width * S) - 1, Math.ceil((cb[2] + m) * S)), Y1 = Math.min(Math.round(F.height * S) - 1, Math.ceil((cb[3] + m) * S)), cw = X1 - X0 + 1, ch = Y1 - Y0 + 1;
  if (cw < 20 || ch < 20) return null; const c = document.createElement('canvas'); c.width = cw; c.height = ch; const g = c.getContext('2d'); g.drawImage(F, X0 / S, Y0 / S, cw / S, ch / S, 0, 0, cw, ch);
  const D = g.getImageData(0, 0, cw, ch).data, bx = [cb[0] * S - X0, cb[1] * S - Y0, cb[2] * S - X0, cb[3] * S - Y0], inB = (x, y) => x >= bx[0] && x <= bx[2] && y >= bx[1] && y <= bx[3], cnt = {};
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const k = (y * cw + x) * 4, R = D[k], G = D[k + 1], B = D[k + 2], mx = Math.max(R, G, B), mn = Math.min(R, G, B); if (mx - mn < 45 || mx > 250 && mn > 200) continue; if (R > 190 && G < 120 && B > 140) continue;   /* magenta text */
    const key = [R >> 5, G >> 5, B >> 5].join(','), o = cnt[key] || (cnt[key] = [0, 0]); o[inB(x, y) ? 0 : 1]++; }
  const top = Object.entries(cnt).map(([k, v]) => [k, v[0] * v[0] / (v[0] + v[1] + 1)]).sort((a, b) => b[1] - a[1])[0]; if (!top) return null; const col = top[0].split(',').map(v => (+v << 5) + 16);
  let M = new Uint8Array(cw * ch); for (let k = 0; k < cw * ch; k++) { const d = Math.max(Math.abs(D[k * 4] - col[0]), Math.abs(D[k * 4 + 1] - col[1]), Math.abs(D[k * 4 + 2] - col[2])); M[k] = d < 40 ? 1 : 0; }
  const rg = Math.max(2, Math.round(1.9 * ppf)); let Gm = morph(M, cw, ch, rg, true);   /* doors up to ~3′ 9″ sealed */
  const ext = new Uint8Array(cw * ch), q = new Int32Array(cw * ch); let qh = 0, qt = 0; const push = k => { if (!ext[k] && !Gm[k]) { ext[k] = 1; q[qt++] = k; } };
  for (let x = 0; x < cw; x++) { push(x); push((ch - 1) * cw + x); } for (let y = 0; y < ch; y++) { push(y * cw); push(y * cw + cw - 1); }
  while (qh < qt) { const k = q[qh++], x = k % cw; if (x > 0) push(k - 1); if (x < cw - 1) push(k + 1); if (k >= cw) push(k - cw); if (k < cw * (ch - 1)) push(k + cw); }
  let In = new Uint8Array(cw * ch); for (let k = 0; k < cw * ch; k++) In[k] = ext[k] ? 0 : 1; In = morph(In, cw, ch, rg, false);
  (avoid || []).forEach(b => { const a0 = Math.max(0, Math.floor(b[0] * S) - X0), b0 = Math.max(0, Math.floor(b[1] * S) - Y0), a1 = Math.min(cw, Math.ceil(b[2] * S) - X0), b1 = Math.min(ch, Math.ceil(b[3] * S) - Y0); for (let y = b0; y < b1; y++) for (let x = a0; x < a1; x++) In[y * cw + x] = 0; });
  const cx = (bx[0] + bx[2]) / 2, cy = (bx[1] + bx[3]) / 2; let s0 = -1, bd = 1e12; for (let y = 0; y < ch; y += 2) for (let x = 0; x < cw; x += 2) if (In[y * cw + x]) { const d = (x - cx) ** 2 + (y - cy) ** 2; if (d < bd) { bd = d; s0 = y * cw + x; } }
  if (s0 < 0) return null; const lab = new Uint8Array(cw * ch); qh = qt = 0; q[qt++] = s0; lab[s0] = 1; let n = 0;
  while (qh < qt) { const k = q[qh++], x = k % cw; n++; for (const nb of [x > 0 ? k - 1 : -1, x < cw - 1 ? k + 1 : -1, k - cw, k + cw]) if (nb >= 0 && nb < cw * ch && In[nb] && !lab[nb]) { lab[nb] = 1; q[qt++] = nb; } }
  const sq = n / (ppf * ppf), cbSq = (cb[2] - cb[0]) * (cb[3] - cb[1]) * fpx * fpx; if (sq < 40 || sq > cbSq * 2 || sq < cbSq * 0.35) return null;
  const pts = simplify(traceOut((x, y) => x >= 0 && y >= 0 && x < cw && y < ch && lab[y * cw + x] === 1, cw, ch), mm => Math.max(1, Math.round(mm * 3 / MM_FT * ppf))); if (pts.length < 4) return null;   /* jogs under ~1 ft dropped */
  const poly = pts.map(p0 => [(p0[0] + X0) / S, (p0[1] + Y0) / S]), xs = poly.map(p0 => p0[0]), ys = poly.map(p0 => p0[1]);
  return { box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], poly: poly.length > 4 ? poly : null, col }; }

// 368: the zoom pass — a close, gridded crop round each proposed thing Claude found (planters come from the picture itself, so only labelled ones)
export function crops(R, P) { if (!R || !Array.isArray(R.items) || !P.full) return { crops: [], meta: [] };
  const bw = P.box[2] - P.box[0], bh = P.box[3] - P.box[1], X = v => P.box[0] + v / 100 * bw, Y = v => P.box[1] + v / 100 * bh, ft = (P.mmPx || 10) / MM_FT, out = [], meta = [];
  R.items.forEach((it, idx) => { if (!it || !Array.isArray(it.box) || it.kind === 'projection' || (it.kind === 'planter' && !it.label) || out.length >= 24) return;
    let x0 = X(+it.box[0]), y0 = Y(+it.box[1]), x1 = X(+it.box[2]), y1 = Y(+it.box[3]); if (x1 < x0) [x0, x1] = [x1, x0]; if (y1 < y0) [y0, y1] = [y1, y0];
    const m = Math.max((x1 - x0) * 0.3, (y1 - y0) * 0.3, 3 / ft), cx0 = Math.max(0, x0 - m), cy0 = Math.max(0, y0 - m), cx1 = Math.min(P.full.width, x1 + m), cy1 = Math.min(P.full.height, y1 + m), w = cx1 - cx0, h = cy1 - cy0; if (w < 8 || h < 8) return;
    const f = Math.min(2, 768 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * f); c.height = Math.round(h * f); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(P.full, cx0, cy0, w, h, 0, 0, c.width, c.height);
    g.lineWidth = 1; g.font = '600 12px sans-serif'; for (let p = 5; p < 100; p += 5) { const gx = c.width * p / 100, gy = c.height * p / 100; g.strokeStyle = p % 10 ? 'rgba(0,140,255,.14)' : 'rgba(0,140,255,.32)'; g.beginPath(); g.moveTo(gx, 0); g.lineTo(gx, c.height); g.moveTo(0, gy); g.lineTo(c.width, gy); g.stroke(); if (!(p % 10)) { g.fillStyle = 'rgba(0,110,220,.85)'; g.fillText(String(p), gx + 2, 12); g.fillText(String(p), 2, gy - 2); } }
    out.push({ kind: it.kind, label: it.label || null, img: c.toDataURL('image/jpeg', 0.85).split(',')[1] }); meta.push({ idx, r: [cx0, cy0, w, h] }); });
  return { crops: out, meta }; }
// the zoom answers (% of each crop) → back into Claude's first answer (% of the picture), so toFeet reads them as usual
export function applyRefine(R, P, meta, A) { if (!R || !Array.isArray(A)) return R; const bw = P.box[2] - P.box[0], bh = P.box[3] - P.box[1];
  A.forEach(a => { const mt = meta[a.i]; if (!mt || !Array.isArray(a.box)) return; const it = R.items[mt.idx]; if (!it) return; const [cx, cy, w, h] = mt.r, px = v => (cx + v / 100 * w - P.box[0]) / bw * 100, py = v => (cy + v / 100 * h - P.box[1]) / bh * 100;
    it.box = [px(+a.box[0]), py(+a.box[1]), px(+a.box[2]), py(+a.box[3])]; it.zoom = true;
    if (it.kind === 'cabin') { if (Array.isArray(a.outline) && a.outline.length >= 5) it.outline = a.outline.map(q => [px(+q[0]), py(+q[1])]); else if (a.outline === null || (Array.isArray(a.outline) && !a.outline.length)) delete it.outline; if (Array.isArray(a.walls)) it.walls = a.walls.map(q => [px(+q[0]), py(+q[1]), px(+q[2]), py(+q[3])]); } });
  return R; }

// Claude's boxes (% of the picture) → feet from the roof's top-left, each edge pulled onto the nearest drawn line
export function toFeet(R, P) {
  if (!R || !R.ok || !R.plot || !Array.isArray(R.plot.box)) return null;
  const bw = P.box[2] - P.box[0], bh = P.box[3] - P.box[1], X = v => P.box[0] + v / 100 * bw, Y = v => P.box[1] + v / 100 * bh;
  // feet per pixel: the drawing's own dimensions; else Claude's read plot size
  let fpx = P.mmPx ? P.mmPx / MM_FT : null; const pb = R.plot.box.map(Number);
  if (!fpx) { const wf = +R.plot.w_ft, pxw = (pb[2] - pb[0]) / 100 * bw; if (!(wf > 0 && pxw > 0)) return null; fpx = wf / pxw; }
  const tol = 2.2 / fpx;   // pull an edge onto a drawn line within ~2 ft
  const snap = (v, kind, a0, a1) => { let best = null; const span = Math.max(1, a1 - a0);
    for (const s of P.lines) { if (s[4] !== kind) continue; const pos = kind === 'v' ? s[0] : s[1], d = Math.abs(pos - v); if (d > tol) continue; const s0 = kind === 'v' ? s[1] : s[0], s1 = kind === 'v' ? s[3] : s[2], ov = Math.min(s1, a1) - Math.max(s0, a0); if (ov < span * 0.3) continue;
      const sc = d - ov / span * tol * 0.3; if (!best || sc < best[0]) best = [sc, pos]; }
    return best ? best[1] : v; };
  const rect = b => { let x0 = X(+b[0]), y0 = Y(+b[1]), x1 = X(+b[2]), y1 = Y(+b[3]); if (x1 < x0) [x0, x1] = [x1, x0]; if (y1 < y0) [y0, y1] = [y1, y0];
    return [snap(x0, 'v', y0, y1), snap(y0, 'h', x0, x1), snap(x1, 'v', y0, y1), snap(y1, 'h', x0, x1)]; };
  // 345: the walls traced from the drawing give the roof's exact edge — its box replaces Claude's plot box
  let WL = Array.isArray(P.wall) && P.wall.length >= 4 ? P.wall : null, wb = WL ? [Math.min(...WL.map(q => q[0])), Math.min(...WL.map(q => q[1])), Math.max(...WL.map(q => q[0])), Math.max(...WL.map(q => q[1]))] : null;
  if (wb) { const cb = [X(pb[0]), Y(pb[1]), X(pb[2]), Y(pb[3])], ar = r => Math.max(0, r[2] - r[0]) * Math.max(0, r[3] - r[1]), ix = ar([Math.max(wb[0], cb[0]), Math.max(wb[1], cb[1]), Math.min(wb[2], cb[2]), Math.min(wb[3], cb[3])]);
    if (ix < 0.5 * ar(cb) || ar(wb) > 0.85 * P.W * P.H || wb[2] - wb[0] < 0.75 * (cb[2] - cb[0]) || wb[3] - wb[1] < 0.75 * (cb[3] - cb[1])) { WL = null; wb = null; } }   // the traced walls must be the roof Claude saw (not the sheet's frame / another drawing)
  const pr = wb && P.mmPx ? wb : rect(pb);
  if (!wb && P.mmPx && P.over) { const cb = [X(pb[0]), Y(pb[1]), X(pb[2]), Y(pb[3])], fit = (s, a0, a1) => s && s[1] - s[0] > 0.8 * (a1 - a0) && s[1] - s[0] < 1.35 * (a1 - a0) && Math.min(s[1], a1) - Math.max(s[0], a0) > 0.6 * (a1 - a0);   /* 370 (Rohit): no parapet → the overall written size is the roof */
    if (fit(P.over.h, cb[0], cb[2])) { pr[0] = P.over.h[0]; pr[2] = P.over.h[1]; } if (fit(P.over.v, cb[1], cb[3])) { pr[1] = P.over.v[0]; pr[3] = P.over.v[1]; } }
  const ox = pr[0], oy = pr[1], r5 = v => Math.round(v * 2) / 2, ft = v => r5(v * fpx);
  const W = ft(pr[2] - pr[0]), D = ft(pr[3] - pr[1]); if (!(W >= 8 && D >= 8 && W <= 400 && D <= 400)) return null;
  { const ML = (P.labels || []).filter(l => /MUMT|MUMPT|STAIR ?ROOM|^STAIRCASE$/i.test(l.t || '')); (R.blocks || []).forEach(b => { if (b && b.type === 'room' && Array.isArray(b.box) && ML.some(l => l.x >= Math.min(b.box[0], b.box[2]) && l.x <= Math.max(b.box[0], b.box[2]) && l.y >= Math.min(b.box[1], b.box[3]) && l.y <= Math.max(b.box[1], b.box[3]))) b.type = 'stairs'; }); }   /* 370 (Aman): a room with MUMTY written inside it is the stairs room */
  const blocks = (R.blocks || []).filter(b => Array.isArray(b.box) && b.box.length === 4).map(b => { const q = rect(b.box); let x = ft(q[0] - ox), y = ft(q[1] - oy), w = ft(q[2] - q[0]), d = ft(q[3] - q[1]);
      { const z = /room|toilet|stairs|lift|penthouse/.test(b.type) && sizeOf(b.size); if (z) { const ok = (v, r) => v > r * 0.45 && v < r * 2.2; b._ws = 1; let a = z[0], c = z.length > 1 ? z[1] : null;   /* 370 (owner): a room's own written size wins; its place stays Claude's (centre kept) */
        if (c != null && Math.abs(a - w) + Math.abs(c - d) > Math.abs(c - w) + Math.abs(a - d)) [a, c] = [c, a];
        if (c == null) { if (Math.abs(a - w) / w <= Math.abs(a - d) / d) { if (ok(a, w)) { x += (w - a) / 2; w = a; } } else if (ok(a, d)) { y += (d - a) / 2; d = a; } }
        else if (ok(a, w) && ok(c, d)) { x += (w - a) / 2; y += (d - c) / 2; w = a; d = c; } const ri = v => Math.round(v * 12) / 12; x = ri(x); y = ri(y); w = ri(w); d = ri(d); } }
      x = Math.max(0, Math.min(W - 1, x)); y = Math.max(0, Math.min(D - 1, y)); w = Math.max(1, Math.min(W - x, w)); d = Math.max(1, Math.min(D - y, d));
      return { type: b.type, x, y, w, d, ws: b._ws || undefined, door: b.door || null, h: +b.h_ft || null }; }).filter(b => b.w >= 1 && b.d >= 1 && !(/room|toilet|stairs/.test(b.type) && Math.min(b.w, b.d) < 2.5));   /* 370: no sliver rooms */
  { const R0 = blocks.filter(b => /room|toilet/.test(b.type)), ovA = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.d, b.y + b.d) - Math.max(a.y, b.y));   /* 370: a room box drawn round 2+ other rooms is a group, not a room */
    for (const g of R0) if (!g.ws && R0.filter(o => o !== g && o.ws && ovA(g, o) > 0.6 * o.w * o.d).length >= 2) blocks.splice(blocks.indexOf(g), 1); }
  if (blocks.some(b => b.ws)) { const RB2 = blocks.filter(b => /room|toilet|stairs/.test(b.type)), G3 = 3;   /* 370: rooms read from a house plan sit wall to wall — close gaps up to 3 ft (towards a neighbour or the roof's edge) */
    for (let it = 0; it < 3; it++) RB2.forEach(b => { let mx = null, my = null; const ovZ = o => Math.min(b.y + b.d, o.y + o.d) - Math.max(b.y, o.y) > 1, ovX = o => Math.min(b.x + b.w, o.x + o.w) - Math.max(b.x, o.x) > 1;
      const cand = (v, cur, set) => { if (Math.abs(v) > 0.05 && Math.abs(v) <= G3 && (cur == null || Math.abs(v) < Math.abs(cur))) return v; return cur; };
      mx = cand(-b.x, mx); mx = cand(W - (b.x + b.w), mx); my = cand(-b.y, my); my = cand(D - (b.y + b.d), my);
      RB2.forEach(o => { if (o === b) return; if (ovZ(o)) { mx = cand(o.x + o.w - b.x, mx); mx = cand(o.x - (b.x + b.w), mx); } if (ovX(o)) { my = cand(o.y + o.d - b.y, my); my = cand(o.y - (b.y + b.d), my); } });
      const hit = (nx, ny) => RB2.some(o => o !== b && Math.min(nx + b.w, o.x + o.w) - Math.max(nx, o.x) > 0.3 && Math.min(ny + b.d, o.y + o.d) - Math.max(ny, o.y) > 0.3);
      if (mx != null && !hit(b.x + mx, b.y)) b.x = Math.max(0, Math.min(W - b.w, b.x + mx)); if (my != null && !hit(b.x, b.y + my)) b.y = Math.max(0, Math.min(D - b.d, b.y + my)); }); }
  if (WL && P.mmPx) (P.rooms || []).forEach(rb => { let x = ft(rb[0] - ox), y = ft(rb[1] - oy), w = ft(rb[2] - rb[0]), d = ft(rb[3] - rb[1]);   // 345: rooms found in the drawing's walls that Claude didn't name
    const ov = b => Math.max(0, Math.min(x + w, b.x + b.w) - Math.max(x, b.x)) * Math.max(0, Math.min(y + d, b.y + b.d) - Math.max(y, b.y)); if (blocks.some(b => ov(b) > 0.3 * Math.min(w * d, b.w * b.d))) return;
    x = Math.max(0, x); y = Math.max(0, y); w = Math.min(W - x, w); d = Math.min(D - y, d); if (w >= 3 && d >= 3) blocks.push({ type: 'room', x, y, w, d, door: null, h: null, found: true }); });
  // 347 (owner): floor levels — areas marked LVL+350MM / LVL-420MM. Claude gives the area, the drawing's own LVL text gives / checks the number;
  // a level that is a walled block (a sunken room / area) goes on that block, the rest are raised / sunken floors; the main floor = 0
  const LT = (P.labels || []).map(l => { const m = /LVL\s*([+\-−]?)\s*(\d{1,4}(?:\.\d+)?)\s*(MM|M)?/i.exec(l.t || ''); if (!m) return null; let v = +m[2]; if (/^M$/i.test(m[3] || '') || v < 5 && /\./.test(m[2])) v *= 1000; return { mm: (m[1] === '-' || m[1] === '−' ? -1 : 1) * v, x: ft(X(+l.x) - ox), y: ft(Y(+l.y) - oy) }; }).filter(Boolean);
  let levels = (Array.isArray(R.levels) ? R.levels : []).filter(v => Array.isArray(v.box) && v.box.length === 4 && isFinite(+v.mm)).map(v => { const q = rect(v.box); let x = Math.max(0, ft(q[0] - ox)), y = Math.max(0, ft(q[1] - oy)), w = Math.min(W - x, ft(q[2] - q[0])), d = Math.min(D - y, ft(q[3] - q[1]));
    const lb = LT.find(l => l.x >= x && l.x <= x + w && l.y >= y && l.y <= y + d); return { x, y, w, d, mm: lb ? lb.mm : Math.round(+v.mm) }; }).filter(v => v.w >= 2 && v.d >= 2);
  const big = levels.find(v => v.w * v.d > 0.55 * W * D); if (big) { const b0 = big.mm; levels = levels.filter(v => v !== big).map(v => Object.assign(v, { mm: v.mm - b0 })); LT.forEach(l => { l.mm -= b0; }); }
  blocks.forEach(b => { if (!/room|toilet|penthouse/.test(b.type)) return; const lb = LT.find(l => l.x >= b.x && l.x <= b.x + b.w && l.y >= b.y && l.y <= b.y + b.d); if (lb && lb.mm) b.lvl_mm = lb.mm; });
  for (let i = blocks.length - 1; i >= 0; i--) { const b = blocks[i]; if (b.type === 'room' && b.lvl_mm) { blocks.splice(i, 1); if (!levels.some(v => Math.abs(v.x - b.x) < 2 && Math.abs(v.y - b.y) < 2)) levels.push({ x: b.x, y: b.y, w: b.w, d: b.d, mm: b.lvl_mm }); } }   /* a walled area marked LVL is a lower / higher part of the open roof, not a room with a roof on it */
  levels = levels.filter(v => { const k = blocks.find(b => Math.max(0, Math.min(v.x + v.w, b.x + b.w) - Math.max(v.x, b.x)) * Math.max(0, Math.min(v.y + v.d, b.y + b.d) - Math.max(v.y, b.y)) > 0.5 * Math.min(v.w * v.d, b.w * b.d)); if (k) { if (v.mm && k.lvl_mm == null) k.lvl_mm = v.mm; return false; } return Math.abs(v.mm) >= 20; }).slice(0, 8);
  let outline = null;
  if (WL && P.mmPx) { const i12 = v => Math.round(v * fpx * 12) / 12; outline = WL.map(q => [i12(q[0] - ox), i12(q[1] - oy)]);
    // a stairs room / room / lift on the roof's edge (open on the outside in the drawing) stays part of the roof
    const BK = blocks.filter(b => /mumty|room|lift|penthouse|stair/.test(b.type || '')); if (BK.length) { const G = 4, w = Math.ceil(W * G) + 2, h = Math.ceil(D * G) + 2, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
      g.fillStyle = '#000'; g.beginPath(); outline.forEach((q, i) => i ? g.lineTo(q[0] * G, q[1] * G) : g.moveTo(q[0] * G, q[1] * G)); g.closePath(); g.fill(); BK.forEach(b => g.fillRect(b.x * G, b.y * G, b.w * G, b.d * G));
      const d = g.getImageData(0, 0, w, h).data, at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 128, Rg = mm => mm / MM_FT * G, U = simplify(traceOut(at, w, h), Rg);
      if (U.length >= 4) outline = U.map(q => [Math.round(q[0] / G * 12) / 12, Math.round(q[1] / G * 12) / 12]); } }
  else if (Array.isArray(R.outline) && R.outline.length >= 4) { outline = R.outline.map(p => [ft(snap(X(+p[0]), 'v', Y(+p[1]) - tol, Y(+p[1]) + tol) - ox), ft(snap(Y(+p[1]), 'h', X(+p[0]) - tol, X(+p[0]) + tol) - oy)]).map(p => [Math.max(0, Math.min(W, p[0])), Math.max(0, Math.min(D, p[1]))]); }
  // 368: the proposed things (a planned / concept layout) — boxes snapped onto the drawn lines (within a quarter of their size), a size written for the thing wins
  const RB = (R.blocks || []).filter(b => /room|toilet|stairs/.test(b.type) && Array.isArray(b.box)).map(b => b.box.map(Number)), inRB = (x, y) => RB.some(q => x >= Math.min(q[0], q[2]) && x <= Math.max(q[0], q[2]) && y >= Math.min(q[1], q[3]) && y <= Math.max(q[1], q[3]));
  const ownRooms = it => { if (it.kind !== 'cabin' || /CABIN|GLASS|NEW/i.test(it.label || '') || !RB.length) return false; const b = it.box.map(Number); let n = 0, k = 0; for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { n++; if (inRB(b[0] + (b[2] - b[0]) * (i + 0.5) / 16, b[1] + (b[3] - b[1]) * (j + 0.5) / 16)) k++; } return k > 0.6 * n; };   /* 370 (Rohit): a "cabin" over the house's own existing rooms is those rooms, not a new cabin */
  const items = (Array.isArray(R.items) ? R.items : []).filter(it => it && Array.isArray(it.box) && it.box.length === 4 && !ownRooms(it)).map(it => {
    let x0 = X(+it.box[0]), y0 = Y(+it.box[1]), x1 = X(+it.box[2]), y1 = Y(+it.box[3]); if (x1 < x0) [x0, x1] = [x1, x0]; if (y1 < y0) [y0, y1] = [y1, y0];
    const sn = (v, k, a0, a1, lim) => { const t0 = Math.min(tol, lim); let best = null; for (const s of P.lines) { if (s[4] !== k) continue; const pos = k === 'v' ? s[0] : s[1], d = Math.abs(pos - v); if (d > t0) continue; const s0 = k === 'v' ? s[1] : s[0], s1 = k === 'v' ? s[3] : s[2], ov = Math.min(s1, a1) - Math.max(s0, a0); if (ov < (a1 - a0) * 0.5) continue; const sc = d - ov / Math.max(1, a1 - a0) * t0 * 0.3; if (!best || sc < best[0]) best = [sc, pos]; } return best ? best[1] : v; };
    // a closed box drawn for it: the one round its label (the smallest that fits the kind; for a pergola / cabin / turf / deck the one most like Claude's box), else the box most like Claude's
    const cb = [x0, y0, x1, y1], ar = r => Math.max(0, r[2] - r[0]) * Math.max(0, r[3] - r[1]), iou = (a, b) => { const i = ar([Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])]); return i / (ar(a) + ar(b) - i || 1); };
    const RG = RANGE[it.kind] || [0.8, 120, 0.3, 120], fits = r => { const a = (r[2] - r[0]) * fpx, b = (r[3] - r[1]) * fpx, L0 = Math.max(a, b), S0 = Math.min(a, b); return L0 >= RG[0] && L0 <= RG[1] && S0 >= RG[2] && S0 <= RG[3]; };
    const RC = ((P.lines && P.lines.rects) || []).filter(fits), ex = Math.max(x1 - x0, y1 - y0) * 0.4 + 6;
    const lab = it.label ? (P.labels || []).filter(l => String(l.t).length >= 3 && String(it.label).toUpperCase().includes(String(l.t).toUpperCase())).map(l => [X(+l.x), Y(+l.y)]).filter(q => q[0] > x0 - ex && q[0] < x1 + ex && q[1] > y0 - ex && q[1] < y1 + ex) : [];
    let pick = null;
    if (lab.length) { const q = lab.sort((a, b) => Math.hypot(a[0] - (x0 + x1) / 2, a[1] - (y0 + y1) / 2) - Math.hypot(b[0] - (x0 + x1) / 2, b[1] - (y0 + y1) / 2))[0], cont = RC.filter(r => r[0] <= q[0] && q[0] <= r[2] && r[1] <= q[1] && q[1] <= r[3] && (!BIGK.has(it.kind) || iou(r, cb) > 0.5));
      if (cont.length && it.kind !== 'privacy') pick = BIGK.has(it.kind) ? cont.sort((a, b) => iou(b, cb) - iou(a, cb))[0] : cont.sort((a, b) => ar(a) - ar(b))[0]; }
    const S0 = sizeOf(it.size); if (!pick && S0 && lab.length) { const q = lab[0], ok = r => { const a = (r[2] - r[0]) * fpx, b = (r[3] - r[1]) * fpx, m = (u, v) => Math.abs(u / v - 1) < 0.12; return S0.length === 2 ? (m(a, S0[0]) && m(b, S0[1])) || (m(a, S0[1]) && m(b, S0[0])) : m(a, S0[0]) || m(b, S0[0]); };
      const c4 = RC.filter(r => ok(r) && (S0.length === 2 || iou(r, cb) > 0.3) && r[0] - ex <= q[0] && q[0] <= r[2] + ex && r[1] - ex <= q[1] && q[1] <= r[3] + ex).sort((a, b) => iou(b, cb) - iou(a, cb)); if (c4.length) pick = c4[0]; }   /* a box of the written size round its label */
    if (!pick && it.kind === 'planter') { const c3 = ((P.lines && P.lines.dark) || []).filter(fits).map(r => [iou(r, cb), r]).filter(z => z[0] > 0.25).sort((a, b) => b[0] - a[0]); if (c3.length) pick = c3[0][1]; }
    if (!pick && it.kind !== 'cabin') { const c2 = RC.map(r => [iou(r, cb), r]).filter(z => z[0] > 0.45).sort((a, b) => b[0] - a[0]); if (c2.length) pick = c2[0][1]; }
    let src = 'snap', cr = null; const cbHuge = it.kind === 'cabin' && (cb[2] - cb[0]) * (cb[3] - cb[1]) > 0.6 * (pr[2] - pr[0]) * (pr[3] - pr[1]);   /* 370 (Rohit): a cabin box over most of the roof = a house plan — keep it, the planner cuts it off the open things */
    if (pick) { [x0, y0, x1, y1] = pick; src = lab.length ? 'label box' : ((P.lines && P.lines.dark) || []).includes(pick) ? 'planter box' : 'box'; }
    else if (it.kind === 'cabin' && !cbHuge && (cr = cabRegion(P, lab, cb, fpx))) { [x0, y0, x1, y1] = cr.box; src = 'floor'; }
    else if (it.kind === 'cabin' && !cbHuge && (cr = cabWallCol(P, cb, fpx, blocks.filter(b => /stairs|lift|shaft|tank/.test(b.type)).map(b => [ox + b.x / fpx, oy + b.y / fpx, ox + (b.x + b.w) / fpx, oy + (b.y + b.d) / fpx])))) { [x0, y0, x1, y1] = cr.box; src = 'wall colour'; }
    else if (it.kind === 'cabin' && !cbHuge && (cr = cabWalls(P, cb, fpx, blocks.filter(b => /stairs|lift|shaft|tank/.test(b.type)).map(b => [ox + b.x / fpx, oy + b.y / fpx, ox + (b.x + b.w) / fpx, oy + (b.y + b.d) / fpx])))) { [x0, y0, x1, y1] = cr.box; src = 'walls traced'; }
    else if (it.kind === 'cabin') { const T3 = 3.5 / fpx, wl = (v, k, a0, a1) => { let best = null; for (const s of P.lines) { if (s[4] !== k) continue; const pos = k === 'v' ? s[0] : s[1], d = Math.abs(pos - v); if (d > T3) continue; const s0 = k === 'v' ? s[1] : s[0], s1 = k === 'v' ? s[3] : s[2], ov = Math.min(s1, a1) - Math.max(s0, a0); if (ov < (a1 - a0) * 0.35) continue; const sc = ov - d * 0.6; if (!best || sc > best[0]) best = [sc, pos]; } return best ? best[1] : v; };   /* a cabin's walls are its longest lines */
      const a = wl(x0, 'v', y0, y1), b = wl(x1, 'v', y0, y1), c = wl(y0, 'h', x0, x1), e = wl(y1, 'h', x0, x1); x0 = a; x1 = b; y0 = c; y1 = e; src = 'walls'; }
    else if (it.kind === 'privacy') { /* a screen's ends are where Claude saw them (the lines along a parapet run far past it) */ }
    else { const lw = (x1 - x0) * 0.25, ld = (y1 - y0) * 0.25; x0 = sn(x0, 'v', y0, y1, lw); x1 = sn(x1, 'v', y0, y1, lw); y0 = sn(y0, 'h', x0, x1, ld); y1 = sn(y1, 'h', x0, x1, ld); }
    const i12 = v => Math.round(v * 12) / 12; let x = i12((x0 - ox) * fpx), y = i12((y0 - oy) * fpx), w = i12((x1 - x0) * fpx), d = i12((y1 - y0) * fpx), wr = false;
    const S = sizeOf(it.size); if (S) { const near = (a, b) => b > 0 && Math.abs(a / b - 1) < 0.3;
      if (S.length === 2) { const [a, b] = near(S[0], w) && near(S[1], d) ? S : near(S[1], w) && near(S[0], d) ? [S[1], S[0]] : BIGK.has(it.kind) && it.kind !== 'cabin' && (near(S[0], w) || near(S[1], d)) ? S : BIGK.has(it.kind) && it.kind !== 'cabin' && (near(S[1], w) || near(S[0], d)) ? [S[1], S[0]] : [null, null];   /* a pergola / cabin with its size written: one side matching is enough */ if (a) { x = i12(x + (w - a) / 2); y = i12(y + (d - b) / 2); w = i12(a); d = i12(b); wr = true; } }
      else { const a = S[0]; if (near(a, w) && (!near(a, d) || Math.abs(a - w) <= Math.abs(a - d))) { x = i12(x + (w - a) / 2); w = i12(a); wr = true; } else if (near(a, d)) { y = i12(y + (d - a) / 2); d = i12(a); wr = true; } } }
    const o = { kind: it.kind, x, y, w, d, label: it.label || null, written: wr, src, nrc: RC.length, nlab: lab.length };
    const pt = q => [i12((sn(X(+q[0]), 'v', Y(+q[1]) - tol, Y(+q[1]) + tol, tol) - ox) * fpx), i12((sn(Y(+q[1]), 'h', X(+q[0]) - tol, X(+q[0]) + tol, tol) - oy) * fpx)];
    if (it.kind === 'cabin') {
      if (cr && cr.poly && cr.poly.length >= 5) o.outline = cr.poly.map(q => [i12((q[0] - ox) * fpx), i12((q[1] - oy) * fpx)]);
      else if (cr) { /* a plain rectangle */ }
      else if (Array.isArray(it.outline) && it.outline.length >= 5) { const ol = it.outline.map(pt); const bx = [Math.min(...ol.map(q => q[0])), Math.min(...ol.map(q => q[1])), Math.max(...ol.map(q => q[0])), Math.max(...ol.map(q => q[1]))];
        if (bx[2] - bx[0] > 4 && bx[3] - bx[1] > 4) { o.outline = ol; if (!wr) { o.x = bx[0]; o.y = bx[1]; o.w = i12(bx[2] - bx[0]); o.d = i12(bx[3] - bx[1]); } } }
      o.walls = (it.walls || []).filter(q => Array.isArray(q) && q.length === 4).map(q => { const a = pt([q[0], q[1]]), b = pt([q[2], q[3]]), hz = Math.abs(b[1] - a[1]) < Math.abs(b[0] - a[0]); if (hz) { const m = i12((a[1] + b[1]) / 2); return [Math.min(a[0], b[0]), m, Math.max(a[0], b[0]), m]; } const m = i12((a[0] + b[0]) / 2); return [m, Math.min(a[1], b[1]), m, Math.max(a[1], b[1])]; }).filter(q => Math.hypot(q[2] - q[0], q[3] - q[1]) >= 1.5);
      o.rooms = (it.rooms || []).filter(r => r && Array.isArray(r.box)).map(r => { const a = pt([r.box[0], r.box[1]]), b = pt([r.box[2], r.box[3]]); return { name: r.name || '', x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(b[0] - a[0]), d: Math.abs(b[1] - a[1]) }; }); }
    return o; }).filter(o => o.w >= 0.3 && o.d >= 0.3 && o.w < 200 && o.d < 200);
  // 368: planter boxes found on the picture are exact — they replace Claude's unlabelled planters (labelled ones, e.g. long fabricated planters, stay)
  const DK = ((P.lines && P.lines.dark) || []).map(r => { const i12 = v => Math.round(v * 12) / 12; return { kind: 'planter', x: i12((r[0] - ox) * fpx), y: i12((r[1] - oy) * fpx), w: i12((r[2] - r[0]) * fpx), d: i12((r[3] - r[1]) * fpx), label: null, written: false, src: 'planter box' }; })
    .filter(o => Math.min(o.w, o.d) >= 1.6 && Math.max(o.w, o.d) <= 14 && !(o.w > 6 && o.d > 6) && o.x > -1 && o.y > -1 && o.x + o.w < W + 1 && o.y + o.d < D + 1);
  { const SL = (P.labels || []).filter(l => /SLIDER|SLIDING/i.test(l.t || '')).map(l => [((P.box[0] + l.x / 100 * (P.box[2] - P.box[0])) - ox) * fpx, ((P.box[1] + l.y / 100 * (P.box[3] - P.box[1])) - oy) * fpx]);   /* 370 (Aman): a TWO / THREE TRACK SLIDER written on a cabin's wall = glass + a sliding door on that side */
    items.forEach(it => { if (it.kind !== 'cabin') return; const m = 4, pts = SL.filter(q => q[0] >= it.x - m && q[0] <= it.x + it.w + m && q[1] >= it.y - m && q[1] <= it.y + it.d + m); if (pts.length) it.slide = pts.map(q => q.map(v => Math.round(v * 12) / 12)); }); }
  // 370 (Aman): fixed seating drawn as a filled band — an L in a corner becomes its two arms (the label's white box inside it counts as seating)
  if (P.full) items.forEach(it => { if (it.kind !== 'fbench') return; const F = P.full, S = Math.min(1, 1600 / Math.max(F.width, F.height)), m = 4 / fpx;
    const X0 = Math.max(Math.floor((ox + it.x / fpx - m) * S), Math.floor(pr[0] * S)), Y0 = Math.max(Math.floor((oy + it.y / fpx - m) * S), Math.floor(pr[1] * S)), X1 = Math.min(Math.ceil((ox + (it.x + it.w) / fpx + m) * S), Math.ceil(pr[2] * S)), Y1 = Math.min(Math.ceil((oy + (it.y + it.d) / fpx + m) * S), Math.ceil(pr[3] * S)), w = X1 - X0, h = Y1 - Y0; if (w < 8 || h < 8) return;
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(F, X0 / S, Y0 / S, w / S, h / S, 0, 0, w, h); const D = g.getImageData(0, 0, w, h).data, N = w * h, G = new Uint8Array(N), Wt = new Uint8Array(N);
    for (let k = 0; k < N; k++) { const r = D[k * 4], gg = D[k * 4 + 1], b = D[k * 4 + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b); G[k] = mx - mn < 20 && mx < 150 ? 1 : 0; Wt[k] = mn > 240 ? 1 : 0; }
    const LP = (P.labels || []).filter(l => it.label && String(it.label).toUpperCase().includes(String(l.t || '').toUpperCase().trim().split(/\s+/)[0]) && String(l.t || '').trim().length > 2).map(l => [(P.box[0] + l.x / 100 * (P.box[2] - P.box[0])) * S - X0, (P.box[1] + l.y / 100 * (P.box[3] - P.box[1])) * S - Y0]), lr = 1.6 / fpx * S, run = 12 / fpx * S, H0 = G.slice();   /* the label's own white box (and its text) inside the seat counts as seat — only the runs through the label */
    for (let y = 0; y < h; y++) { const near = LP.filter(p => Math.abs(p[1] - y) <= lr); if (!near.length) continue; let x = 0; while (x < w) { if (!H0[y * w + x]) { let e = x; while (e < w && !H0[y * w + e]) e++; if (x > 0 && e < w && e - x < run && near.some(p => p[0] >= x && p[0] <= e)) for (let t = x; t < e; t++) G[y * w + t] = 1; x = e; } else x++; } }
    const lab = new Int32Array(N), q = new Int32Array(N); let id = 0, best = 0, bn = 0; const bx0 = Math.round((ox + it.x / fpx) * S) - X0, by0 = Math.round((oy + it.y / fpx) * S) - Y0, bx1 = Math.round((ox + (it.x + it.w) / fpx) * S) - X0, by1 = Math.round((oy + (it.y + it.d) / fpx) * S) - Y0, BB = {};
    for (let k0 = 0; k0 < N; k0++) { if (!G[k0] || lab[k0]) continue; id++; let qh = 0, qt = 0, inB = 0, x0 = w, y0 = h, x1 = 0, y1 = 0; q[qt++] = k0; lab[k0] = id;
      while (qh < qt) { const k = q[qh++], x = k % w, y = (k / w) | 0; if (x >= bx0 && x <= bx1 && y >= by0 && y <= by1) inB++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        for (const nb of [x > 0 ? k - 1 : -1, x < w - 1 ? k + 1 : -1, k - w, k + w]) if (nb >= 0 && nb < N && G[nb] && !lab[nb]) { lab[nb] = id; q[qt++] = nb; } }
      BB[id] = [x0, y0, x1 + 1, y1 + 1]; if (inB > bn) { bn = inB; best = id; } }
    if (!best || bn < 30) return; { const r = BB[best]; if ((r[2] - r[0]) * (r[3] - r[1]) < 0.25 * (bx1 - bx0) * (by1 - by0) || Math.min(r[2] - r[0], r[3] - r[1]) < 1 / fpx * S) return; }   /* a line or a scrap, not the seat */ const [a0, b0, a1, b1] = BB[best], bw = a1 - a0, bh = b1 - b0, occC = x => { let n = 0; for (let y = b0; y < b1; y++) if (lab[y * w + x] === best) n++; return n / bh; }, occR = y => { let n = 0; for (let x = a0; x < a1; x++) if (lab[y * w + x] === best) n++; return n / bw; };
    const edge = (len, occ, from, dir) => { let t = 0; while (t < len && occ(from + dir * t) > 0.6) t++; return t; };
    const tl = edge(bw, occC, a0, 1), tr = edge(bw, occC, a1 - 1, -1), tt = edge(bh, occR, b0, 1), tb = edge(bh, occR, b1 - 1, -1), ft = v => v / S * fpx, X = v => ft(v + X0) - ox * fpx, Y = v => ft(v + Y0) - oy * fpx, i12 = v => Math.round(v * 12) / 12;
    const vt = Math.max(tl, tr), ht = Math.max(tt, tb), full = tl >= bw * 0.9 || tt >= bh * 0.9;
    if (!full && vt >= 1 / fpx * S && ht >= 1 / fpx * S && vt < bw * 0.6 && ht < bh * 0.6) {   /* an L: the arm along the long edge keeps the corner */
      const hy = tt >= tb ? b0 : b1 - ht, vx = tl >= tr ? a0 : a1 - vt, vy0 = tt >= tb ? b0 + ht : b0, vy1 = tt >= tb ? b1 : b1 - ht;
      it.arms = [[X(a0), Y(hy), ft(bw), ft(ht)], [X(vx), Y(vy0), ft(vt), ft(vy1 - vy0)]].map(r => r.map(i12)); }
    else it.arms = null;
    it.x = i12(X(a0)); it.y = i12(Y(b0)); it.w = i12(ft(bw)); it.d = i12(ft(bh)); it.src = 'fill'; });
  const GF = (() => { const F = P.full; if (!F) return null; const S = Math.min(1, 1200 / Math.max(F.width, F.height)), c = document.createElement('canvas'); c.width = Math.round(F.width * S); c.height = Math.round(F.height * S); const g = c.getContext('2d'); g.drawImage(F, 0, 0, c.width, c.height); const D = g.getImageData(0, 0, c.width, c.height).data;
    return o => { const x0 = Math.max(0, Math.floor((ox + o.x / fpx) * S)), y0 = Math.max(0, Math.floor((oy + o.y / fpx) * S)), x1 = Math.min(c.width, Math.ceil((ox + (o.x + o.w) / fpx) * S)), y1 = Math.min(c.height, Math.ceil((oy + (o.y + o.d) / fpx) * S)); let n = 0, k = 0;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * c.width + x) * 4, r = D[i], gg = D[i + 1], b = D[i + 2]; n++; if (gg > 120 && gg > r + 25 && gg > b + 15) k++; } return n ? k / n : 0; }; })();   /* 370: how green a box is on the picture (plants / turf are drawn green) */
  if (GF) for (let i = items.length - 1; i >= 0; i--) { const it = items[i]; if (it.kind === 'turf' && GF(it) < 0.25) items.splice(i, 1); }   /* turf read on a floor that isn't green = not turf */
  if (DK.length) { const ovl = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.d, b.y + b.d) - Math.max(a.y, b.y));
    { const cx = o => [o.x + o.w / 2, o.y + o.d / 2], CL = items.filter(it => it.kind === 'planter' && !it.label), M = [], left = [];   /* 370 (Aman): Claude's planters are matched to the boxes on the picture (nearest, ≤ 10 ft); one with no box is kept, moved by the matched ones' median shift */
      const PR = []; CL.forEach(it => { const a = cx(it); DK.forEach(o => { const b = cx(o), dd = Math.hypot(a[0] - b[0], a[1] - b[1]); if (dd <= 10) PR.push([dd, it, o, b[0] - a[0], b[1] - a[1]]); }); });
      PR.sort((p, q) => p[0] - q[0]); const uC = new Set(), uD = new Set(); PR.forEach(p => { if (uC.has(p[1]) || uD.has(p[2])) return; uC.add(p[1]); uD.add(p[2]); M.push([p[0], p[3], p[4]]); }); CL.forEach(it => { if (!uC.has(it)) left.push(it); });   /* one box per planter */
      const med = k => { const v = M.map(m => m[k]).sort((p, q) => p - q); return v.length ? v[v.length >> 1] : 0; }, sx = med(1), sy = med(2);
      for (let i = items.length - 1; i >= 0; i--) if (CL.includes(items[i]) && !left.includes(items[i])) items.splice(i, 1);
      left.forEach(it => { it.x += sx; it.y += sy; if (DK.some(o => ovl(it, o) > 0.3 * Math.min(o.w * o.d, it.w * it.d)) || (GF && GF(it) < 0.03) || Math.max(it.w, it.d) < 1.25 * Math.min(it.w, it.d) || items.some(c => c.kind === 'cabin' && ovl(it, c) > 0.5 * it.w * it.d)) items.splice(items.indexOf(it), 1); });   /* kept only when plants are drawn there, longer than wide (a round shrub isn't a box), never inside a cabin */ }
    DK.forEach(o => { if (!items.some(it => it.kind === 'planter' && ovl(it, o) > 0.4 * o.w * o.d)) items.push(o); }); }
  /* 428 (owner: "drawing ke upar trace / thik karne ka tool"): the drawing's own straight lines in feet from the plot's top-left — the roof plan snaps block edges and corners onto them */
  const SNP = { v: [], h: [] }; try { const i2 = v => Math.round(v * 100) / 100, minL = 1.5 / fpx; (P.lines || []).forEach(s => { const k = s[4]; if (k !== 'v' && k !== 'h') return; const a0 = k === 'v' ? Math.min(s[1], s[3]) : Math.min(s[0], s[2]), a1 = k === 'v' ? Math.max(s[1], s[3]) : Math.max(s[0], s[2]); if (a1 - a0 < minL) return;
      const pos = k === 'v' ? (s[0] - ox) * fpx : (s[1] - oy) * fpx, b0 = (a0 - (k === 'v' ? oy : ox)) * fpx, b1 = (a1 - (k === 'v' ? oy : ox)) * fpx, lim = k === 'v' ? W : D, lim2 = k === 'v' ? D : W; if (pos < -1 || pos > lim + 1 || b1 < -1 || b0 > lim2 + 1) return; SNP[k].push([i2(pos), i2(Math.max(-1, b0)), i2(Math.min(lim2 + 1, b1))]); });
    ['v', 'h'].forEach(k => { SNP[k].sort((a, b) => (b[2] - b[1]) - (a[2] - a[1])); SNP[k].length = Math.min(SNP[k].length, 1400); }); } catch (e) {}
  return { ok: true, snap: SNP, items, page: P.page, plot: { w_ft: W, d_ft: D, box: [pr[0] / P.W, pr[1] / P.H, pr[2] / P.W, pr[3] / P.H].map(v => +v.toFixed(4)), road: R.plot.road || 'bottom', road2: R.plot.road2 || null, north: R.plot.north || null, parapet_ft: +R.plot.parapet_ft || null },
    outline, traced: !!(WL && P.mmPx), cuts: [], blocks, levels, tanks: !!R.tanks_on_stairs, proposed: R.proposed || [], scale: P.mmPx ? 'dimensions' : 'read' };
}
