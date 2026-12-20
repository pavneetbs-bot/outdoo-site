// 604: The Garden Room furniture (MTO-FN-<COL>-<piece>) in 3D — one recipe per collection, read from its photos.
// Sofas / chairs: frame (picked colour: Charcoal / Bronze beige), woven arms + back (the photo's rope colour and weave),
// legs, cushions, pillows. Coffee tables: top + base per collection. Units: feet, y up, the sitting side faces +z,
// centred on the floor. Used by AR ("View in your space"), the planner and Complete the look (through rts3d).
import * as THREE from './vendor/three/three.module.min.js';
import { FH } from './furn3d.js?v=8';
const { weave, cush, rod, tube, bx, cy, setDepth, mt, topGeo } = FH;

const IN = v => v / 12;
const FRC = { charcoal: 0x3A3B3C, bronze: 0x9A8468 };
// pl: plan shape of the woven body (box | u | tub), wv / wc: weave + rope colour, tile: weave scale (ft), ha / hb: arm / back top (ft),
// leg: straight | sq | splay | sled | sqsled | sqloop, fab: cushion colour, bk: back cushion colour, pil: pillows, cap: teak arm tops
const R = {
  CAR: { pl: 'box', wv: 'grid', wc: 0xB08A5C, tile: 0.7, ha: 2.0, hb: 2.05, leg: 'sq', fab: 0x5C5C5E, low: 1, t: { top: 'rect', tm: 'glassk', base: 'legs4', th: 0.06, apron: 1 } },
  GOG: { pl: 'box', wv: 'vert', wc: 0x8C8274, tile: 0.42, ha: 2.05, hb: 2.1, leg: 'sq', fab: 0xDCD8D0, low: 1, t: { top: 'round', tm: 'teak', base: 'legs4', th: 0.12, apron: 1, slat: 1 } },
  JUN: { pl: 'u', wv: 'vert', wc: 0xA48E6C, tile: 0.36, ha: 2.15, hb: 2.35, leg: 'sled', fab: 0xA29E98, r: 0.55, t: { top: 'rect', tm: 'stonew', base: 'slab2', th: 0.2 } },
  MAX: { pl: 'tub', wv: 'basket', wc: 0xE2DDD2, tile: 0.4, ha: 1.62, hb: 1.72, leg: 'splay', fab: 0xEDE9E0, big: 1, t: { top: 'soft', tm: 'woodr', base: 'cyl4', th: 0.25 } },
  MOV: { pl: 'u', wv: 'grid', wc: 0xD8CDB6, tile: 0.32, ha: 2.0, hb: 2.35, leg: 'splay', fab: 0xD7D0C2, r: 0.7, t: null },
  NOL: { pl: 'box', wv: 'vert', wc: 0x6E5A48, tile: 0.36, ha: 2.05, hb: 2.1, leg: 'sq', fab: 0x9E8C7C, low: 1, t: { top: 'rect', tm: 'glassc', base: 'legs4', th: 0.05, apron: 1, shelf: 'weave', swc: 0xCFC4B0 } },
  OPH: { pl: 'box', wv: 'vert', wc: 0x6F6658, tile: 0.36, ha: 1.95, hb: 2.0, leg: 'sq', fab: 0xE6E2DA, low: 1, t: { top: 'rect', tm: 'stoneg', base: 'legs4', th: 0.08, apron: 1, sides: 1, swc: 0x6F6658 } },
  PAN: { pl: 'u', wv: 'net', wc: 0x3E3E40, tile: 0.55, ha: 2.0, hb: 2.2, leg: 'splay', fab: 0x5E5E60, r: 0.6, pil: [0xE9B520], t: { top: 'oval', tm: 'frame', base: 'splay4', th: 0.06 } },
  PAT: { pl: 'u', wv: 'net', wc: 0x48484A, tile: 0.5, ha: 2.0, hb: 2.2, leg: 'splay', fab: 0x5A7A90, r: 0.55, t: { top: 'soft', tm: 'glassk', base: 'splay4', th: 0.08 } },
  PEG: { pl: 'tub', wv: 'coil', wc: 0x8D8475, tile: 0.4, ha: 2.0, hb: 2.35, leg: 'splay', fab: 0xD9D2C4, pil: [0x8D8475], t: { top: 'oval', tm: 'glassk', base: 'basket', th: 0.06 } },
  PLU: { pl: 'u', wv: 'vert', wc: 0xB09468, tile: 0.36, ha: 2.05, hb: 2.3, leg: 'sq', fab: 0xBDBBB8, r: 0.6, t: { top: 'rect', tm: 'teak', base: 'splay4', th: 0.1 } },
  POR: { pl: 'u', wv: 'vert', wc: 0xC9B79C, tile: 0.36, ha: 2.1, hb: 2.35, leg: 'sqsled', fab: 0xC7B69A, bk: 0xE4DCCC, r: 0.45, pil: [0xB95A36], t: { top: 'rect', tm: 'stonew', base: 'slab2', th: 0.2 } },
  REN: { t: { top: 'round', tm: 'stoneg', base: 'ped', th: 0.06 } },
  SEL: { pl: 'tub', wv: 'fan', wc: 0x4A4A4C, tile: 0.4, ha: 2.0, hb: 2.2, leg: 'cage', fab: 0xE6E1D8, frameWv: 1, t: { top: 'round', tm: 'weavep', base: 'cross', th: 0.25 } },
  SND: { pl: 'box', wv: null, ha: 1.95, hb: 2.2, leg: 'sqloop', fab: 0xBEBEBE, cap: 1, t: { top: 'rect', tm: 'frame', base: 'box2', th: 0.06 } },
  TOR: { pl: 'u', wv: 'vert', wc: 0xC4522E, tile: 0.34, ha: 2.05, hb: 2.35, leg: 'splay', fab: 0xD99A8A, r: 0.6, pil: [0xC4522E], t: { top: 'rect', tm: 'stoneg', base: 'legs4b', th: 0.06 } },
  TRE: { pl: 'tub', wv: 'net', wc: 0x4A3626, tile: 0.42, ha: 2.0, hb: 2.35, leg: 'splay', fab: 0xE3C9A8, pil: [0xE3C9A8], t: { top: 'rect', tm: 'glassc', base: 'splayx', th: 0.06, edge: 0x4A3626 } },
  TUL: { pl: 'tub', wv: 'net', wc: 0x434345, tile: 0.42, ha: 2.0, hb: 2.4, leg: 'splay', fab: 0xD8D0C2, pil: [0xE8B4A6, 0x7C8456], t: { top: 'pill', tm: 'stonew', base: 'ped2', th: 0.12 } },
  VAL: { pl: 'u', wv: 'lattice', wc: 0x3C3C3E, tile: 0.6, ha: 2.05, hb: 2.3, leg: 'splay', fab: 0xDCD6CB, r: 0.5, t: { top: 'oval', tm: 'stoneg', base: 'splay3', th: 0.06 } },
};
const PIECE = /^MTO-FN-([A-Z]+)-(3S|2S|1S|1H|1L|LC|T)$/;
export function grHas(sku) { const m = PIECE.exec(sku || ''); return !!(m && R[m[1]] && (m[2] === 'T' ? R[m[1]].t : R[m[1]].pl)); }

function frameM(o) { const c = String((o && o.colour) || '').toLowerCase(), alu = /alumin/i.test((o && o.material) || ''), k = /bronze|beige/.test(c) ? 'bronze' : 'charcoal';
  return mt('gr' + k + (alu ? 'a' : 'm'), { color: FRC[k], roughness: 0.45, metalness: alu ? 0.3 : 0.2 }); }
function topM(k, fm, t) {
  if (k === 'frame') return fm;
  if (k === 'glassk') return mt('grgk', { color: 0x1C1D20, roughness: 0.08, metalness: 0.4 });
  if (k === 'glassc') return mt('grgc', { color: 0xBFD0CF, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.4 });
  if (k === 'stonew') return mt('grsw', { color: 0xE9E5DD, roughness: 0.55 });
  if (k === 'stoneg') return mt('grsg', { color: 0x8F8A83, roughness: 0.5 });
  if (k === 'teak') return mt('grtk', { color: 0xA8743F, roughness: 0.6 });
  if (k === 'woodr') return mt('grwr', { color: 0xB46A38, roughness: 0.62 });
  if (k === 'weavep') return weave('basket', 0xB45F62, 0.18);
  return fm;
}
// size from the label: "30" × 32" × 28" H", "Dia 24" × 15"", "58" × 32""
function labSize(lab, piece, col) {
  const s = String(lab || ''), d = /dia\s*([\d.]+)\D+([\d.]+)/i.exec(s);
  if (d) return { W: IN(+d[1]), D: IN(+d[1]), H: IN(+d[2]), round: 1 };
  const n = (s.match(/[\d.]+/g) || []).map(Number);
  if (piece === 'T') return n.length >= 3 ? { W: IN(n[0]), D: IN(n[1]), H: IN(n[2]) } : { W: 4, D: 2.5, H: 1.25 };
  const W = IN(n[0] || (piece === '3S' ? 82 : piece === '2S' ? 58 : 30)), D = IN(n[1] || 32), hH = /([\d.]+)"?\s*H\b/.exec(s);
  return { W, D, H: hH ? IN(+hH[1]) : piece === '1H' ? (col === 'SEL' ? IN(55) : 3.4) : 2.35 };
}

// ---------- seats ----------
// plan path of the woven body: front-left → back → front-right; k = 0 on the arms, 1 on the back
function plan(r, W, D) {
  const P = [], a = W / 2 - 0.05, zf = D / 2 - 0.12, zb = -D / 2 + 0.05;
  if (r.pl === 'tub') { const b = Math.min(zf - zb, D * 0.7), zc = zb + b, n = 36, st = Math.max(0, Math.ceil((zf - zc) / 0.25));
    for (let i = 0; i < st; i++) P.push([-a, zf - (zf - zc) * i / st, 0]);
    for (let i = 0; i <= n; i++) { const t = Math.PI * i / n; P.push([-a * Math.cos(t), zc - b * Math.sin(t), Math.pow(Math.sin(t), 1.5)]); }
    for (let i = st - 1; i >= 0; i--) P.push([a, zf - (zf - zc) * i / st, 0]); return P; }
  const rr = r.pl === 'u' ? Math.min(r.r || 0.5, a - 0.05, (zf - zb) * 0.8) : 0.02, add = (x, z, k) => P.push([x, z, k]);
  for (let i = 0; i <= 5; i++) add(-a, zf - (zf - zb - rr) * i / 5, 0);
  for (let i = 1; i <= 8; i++) { const t = Math.PI / 2 * i / 8; add(-a + rr - rr * Math.cos(t), zb + rr - rr * Math.sin(t), i / 8); }
  for (let i = 1; i < 8; i++) add(-a + rr + (2 * a - 2 * rr) * i / 8, zb, 1);
  for (let i = 0; i <= 8; i++) { const t = Math.PI / 2 * i / 8; add(a - rr + rr * Math.sin(t), zb + rr - rr * Math.cos(t), 1 - i / 8); }
  for (let i = 1; i <= 5; i++) add(a, zb + rr + (zf - zb - rr) * i / 5, 0);
  return P;
}
function wall(g, P, y0, top, m) {
  const pos = [], uv = [], idx = [], tile = m.userData.tile || 0.4; let s = 0;
  for (let i = 0; i < P.length; i++) { if (i) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); pos.push(P[i][0], y0, P[i][1], P[i][0], top[i], P[i][1]); uv.push(s / tile, y0 / tile, s / tile, top[i] / tile); }
  for (let i = 0; i < P.length - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); return o;
}
function legs(g, r, W, D, y, fm) {
  const ix = W / 2 - 0.07, zf = D / 2 - 0.14, zb = -D / 2 + 0.1, rd = 0.045, mid = W > 4 ? [0] : [], L = r.leg;
  if (L === 'sq' || L === 'straight') { [-ix, ix].concat(mid).forEach(x => [zb, zf].forEach(z => { if (mid.length && x === 0 && z === zf) return; rod(g, [x, 0, z], [x, y, z], rd, fm, L === 'sq'); })); return; }
  if (L === 'splay' || L === 'cage') { const sp = 0.22, iz = 0.16; [-ix + 0.12, ix - 0.12].concat(mid).forEach(x => [zb + iz, zf - iz].forEach(z => { if (mid.length && x === 0 && z > 0) return; rod(g, [x + Math.sign(x) * sp, 0, z + Math.sign(z) * sp], [x, y, z], 0.042, fm); }));
    return; }
  if (L === 'sled' || L === 'sqsled') { const sq = L === 'sqsled'; [-ix + 0.05, ix - 0.05].forEach(x => { const zz = [zb + 0.05, zf - 0.05];
      if (sq) { rod(g, [x, 0.04, zz[0]], [x, 0.04, zz[1]], 0.06, fm, 1); zz.forEach(z => rod(g, [x, 0.04, z], [x, y, z], 0.06, fm, 1)); }
      else tube(g, [[x, y, zz[0] + 0.15], [x, 0.18, zz[0]], [x, 0.04, zz[0] + 0.25], [x, 0.04, zz[1] - 0.25], [x, 0.18, zz[1]], [x, y, zz[1] - 0.15]], 0.045, fm); });
    if (mid.length) rod(g, [0, 0, 0], [0, y, 0], 0.045, fm); return; }
  if (L === 'sqloop') { [-ix, ix].forEach(x => { const P = [[x, 0.04, zb], [x, 0.04, zf], [x, r.ha, zf], [x, r.ha, zb]]; for (let i = 0; i < 4; i++) rod(g, P[i], P[(i + 1) % 4], 0.06, fm, 1); }); return; }
}
function seat(sku, r, piece, sz, o) {
  const g = new THREE.Group(), W = sz.W, D = sz.D, n = piece === '3S' ? 3 : piece === '2S' ? 2 : 1, fm = frameM(o), fab = mt('grfab' + r.fab, { color: r.fab, roughness: 0.95 }), bkm = r.bk ? mt('grfab' + r.bk, { color: r.bk, roughness: 0.95 }) : fab;
  const high = piece === '1H', hb = high ? sz.H : Math.min(r.hb, sz.H), ha = r.ha, yD = 0.92;   // deck (seat frame) top
  const rr = Object.assign({}, r, high && r.pl !== 'tub' ? { pl: 'u', r: 0.55 } : {}, high && r.wv === 'fan' ? { wc: 0xC4847F, pl: 'tub' } : {});
  const wm = rr.wv ? weave(rr.wv, rr.wc, rr.tile) : null;
  // frame: deck ring + legs
  bx(g, W - 0.1, 0.1, 0.1, 0, yD - 0.05, D / 2 - 0.14, fm); bx(g, W - 0.1, 0.1, 0.1, 0, yD - 0.05, -D / 2 + 0.1, fm);
  bx(g, 0.1, 0.1, D - 0.24, -W / 2 + 0.07, yD - 0.05, -0.02, fm); bx(g, 0.1, 0.1, D - 0.24, W / 2 - 0.07, yD - 0.05, -0.02, fm);
  legs(g, rr, W, D, yD - 0.08, fm);
  // woven body
  let P = plan(rr, W, D), inX, zBack;
  const top = P.map(p => ha + (hb - ha) * Math.pow(p[2], rr.pl === 'tub' ? 1.4 : 3));
  if (rr.pl === 'box' && !wm) {   // SND: open square frame, a back bar, teak arm tops
    const a = W / 2 - 0.07, zf = D / 2 - 0.14, zb = -D / 2 + 0.1;
    [-a, a].forEach(x => { rod(g, [x, ha, zb], [x, ha, zf], 0.06, fm, 1); if (r.cap) bx(g, 0.22, 0.06, D - 0.3, x, ha + 0.09, -0.02, mt('grtk', { color: 0xA8743F, roughness: 0.6 })); });
    rod(g, [-a, ha, zb], [a, ha, zb], 0.06, fm, 1); [-a, a].forEach(x => rod(g, [x, ha, zb], [x, hb, zb], 0.06, fm, 1)); rod(g, [-a, hb, zb], [a, hb, zb], 0.06, fm, 1);
    inX = W - 0.3; zBack = zb + 0.08;
  } else {
    const y0 = rr.leg === 'cage' ? 0.35 : yD - 0.1;
    wall(g, P, y0, top, wm);
    tube(g, P.map((p, i) => [p[0], top[i], p[1]]), 0.045, rr.frameWv ? wm : fm);   // top rail
    tube(g, P.map(p => [p[0], y0, p[1]]), 0.035, fm);
    if (rr.pl === 'box') { const a = W / 2 - 0.05, zf = D / 2 - 0.12; [-a, a].forEach(x => rod(g, [x, y0, zf], [x, ha, zf], 0.045, fm, 1)); }   // arm front posts
    else { [P[0], P[P.length - 1]].forEach((p, i) => rod(g, [p[0], y0, p[1]], [p[0], top[i ? top.length - 1 : 0], p[1]], 0.04, fm)); }
    const armT = rr.pl === 'tub' ? 0.32 : 0.22; inX = W - 2 * armT; zBack = -D / 2 + 0.12;
  }
  // cushions
  const sd = D / 2 - 0.12 - zBack - 0.05, ch = 0.42, cw = inX / n;
  for (let i = 0; i < n; i++) cush(g, cw - 0.03, ch, sd, -inX / 2 + cw * (i + 0.5), yD + ch / 2, zBack + sd / 2 + 0.05, fab);
  const bh = Math.max(0.9, Math.min((high ? 1.3 : 1.55), hb - yD - ch + 0.35, sz.H + 0.05 - (yD + ch - 0.08)));
  if (r.big) { for (let i = 0; i < n; i++) cush(g, cw - 0.04, 1.2, 0.5, -inX / 2 + cw * (i + 0.5), yD + ch + 0.5, zBack + 0.3, bkm, -0.32); }
  else for (let i = 0; i < n; i++) cush(g, cw - 0.06, bh, 0.42, -inX / 2 + cw * (i + 0.5), yD + ch + bh / 2 - 0.08, zBack + 0.28, bkm, -0.14);
  (r.pil || []).forEach((c, j) => { const pm = mt('grfab' + c, { color: c, roughness: 0.95 }), k = r.pil.length;
    for (let i = 0; i < n; i++) { const off = k > 1 ? (j - (k - 1) / 2) * Math.min(0.55, cw / 3) : 0; cush(g, 1.15, 1.1, 0.32, -inX / 2 + cw * (i + 0.5) + off, yD + ch + 0.55, zBack + 0.62 + j * 0.04, pm, -0.2); } });
  return g;
}

// ---------- coffee tables ----------
function table(r, t, sz, o) {
  const g = new THREE.Group(), fm = frameM(o), W = sz.W, D = sz.D, H = sz.H, th = t.th || 0.08, yT = H - th, tm = topM(t.tm, fm, t), round = sz.round || t.top === 'round';
  const shape = round ? 'round' : t.top === 'oval' ? 'oval' : t.top === 'pill' ? 'pill' : t.top === 'soft' ? 'soft' : 'sq';
  if (t.slat && round) { const o2 = new THREE.Mesh(topGeo('round', W - 0.1, D - 0.1, th), tm); o2.position.y = yT; g.add(o2); const n = Math.round(W / 0.3); for (let i = 1; i < n; i++) { const x = -W / 2 + W * i / n, h = Math.sqrt(Math.max(0.01, ((W - 0.1) / 2) ** 2 - x * x)) * 2; bx(g, 0.02, 0.01, h - 0.02, x, H + 0.002, 0, mt('grtkd', { color: 0x6E4826, roughness: 0.7 })); }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(W / 2 - 0.04, 0.05, 8, 48), fm); ring.rotation.x = Math.PI / 2; ring.position.y = yT + th / 2; g.add(ring); }
  else { const o2 = new THREE.Mesh(topGeo(shape, W, D, th), tm); o2.position.y = yT; o2.castShadow = o2.receiveShadow = true; g.add(o2); }
  if (t.edge) { const e = new THREE.Mesh(topGeo(shape, W + 0.1, D + 0.1, th * 1.6), weave('net', t.edge, 0.3)); e.position.y = yT - th * 0.4; g.add(e); }
  const ix = W / 2 - 0.12, iz = D / 2 - 0.12, C = round || shape === 'oval' ? [[-ix * 0.7, -iz * 0.7], [ix * 0.7, -iz * 0.7], [-ix * 0.7, iz * 0.7], [ix * 0.7, iz * 0.7]] : [[-ix, -iz], [ix, -iz], [-ix, iz], [ix, iz]];
  const B = t.base;
  if (B === 'legs4' || B === 'legs4b') { C.forEach(([x, z]) => rod(g, [x, 0, z], [x, yT, z], 0.04, fm, !round)); if (t.apron && round) { const ar = new THREE.Mesh(new THREE.TorusGeometry(Math.hypot(C[0][0], C[0][1]), 0.035, 8, 48), fm); ar.rotation.x = Math.PI / 2; ar.position.y = yT - 0.05; g.add(ar); }
    else if (t.apron) { bx(g, 2 * ix, 0.08, 0.06, 0, yT - 0.04, -iz, fm); bx(g, 2 * ix, 0.08, 0.06, 0, yT - 0.04, iz, fm); bx(g, 0.06, 0.08, 2 * iz, -ix, yT - 0.04, 0, fm); bx(g, 0.06, 0.08, 2 * iz, ix, yT - 0.04, 0, fm); }
    if (t.shelf) bx(g, 2 * ix, 0.05, 2 * iz, 0, 0.32, 0, weave('basket', t.swc, 0.35));
    if (t.sides) [-ix, ix].forEach(x => bx(g, 0.04, yT - 0.15, 2 * iz, x, (yT - 0.15) / 2 + 0.1, 0, weave('vert', t.swc, 0.3))); }
  else if (B === 'splay4' || B === 'splayx') { C.forEach(([x, z]) => rod(g, [x * 1.12, 0, z * 1.12], [x * 0.92, yT, z * 0.92], 0.04, fm)); if (B === 'splayx') { rod(g, [C[0][0], 0.35, C[0][1]], [C[3][0], 0.35, C[3][1]], 0.025, fm); rod(g, [C[1][0], 0.35, C[1][1]], [C[2][0], 0.35, C[2][1]], 0.025, fm); } }
  else if (B === 'splay3') { for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + Math.PI / 2, rx = W * 0.3, rz = D * 0.3; rod(g, [Math.cos(a) * rx * 1.35, 0, Math.sin(a) * rz * 1.35], [Math.cos(a) * rx * 0.8, yT, Math.sin(a) * rz * 0.8], 0.045, fm); } }
  else if (B === 'slab2') { const wm2 = topM('woodr', fm); [-1, 1].forEach(s => bx(g, 0.18, yT, D * 0.65, s * W * 0.3, yT / 2, 0, wm2)); }
  else if (B === 'cyl4') { C.forEach(([x, z]) => cy(g, 0.17, 0.17, yT, x * 0.85, yT / 2, z * 0.8, tm, 20)); }
  else if (B === 'ped') { cy(g, 0.06, 0.06, yT, 0, yT / 2, 0, fm, 12); cy(g, Math.min(W, D) * 0.33, Math.min(W, D) * 0.35, 0.05, 0, 0.025, 0, fm, 40); }
  else if (B === 'ped2') { [-1, 1].forEach(s => { cy(g, 0.09, 0.09, yT, s * W * 0.25, yT / 2, 0, fm, 14); }); const p = new THREE.Mesh(topGeo('pill', W * 0.72, D * 0.6, 0.06), fm); g.add(p); }
  else if (B === 'cross') { const wm2 = topM('woodr', fm); [0, Math.PI / 2].forEach(a => bx(g, W * 0.5, yT, 0.22, 0, yT / 2, 0, wm2, a)); cy(g, W * 0.18, W * 0.18, 0.1, 0, yT - 0.05, 0, wm2, 30); }
  else if (B === 'basket') { const n = Math.round((W + D) * 4), rxT = W / 2 - 0.04, rzT = D / 2 - 0.04; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; rod(g, [Math.cos(a) * rxT * 0.72, 0.12, Math.sin(a) * rzT * 0.72], [Math.cos(a) * rxT, yT, Math.sin(a) * rzT], 0.022, fm); }
    const bt = new THREE.Mesh(topGeo('oval', W * 0.72, D * 0.72, 0.06), weave('basket', 0x8D8475, 0.35)); bt.position.y = 0.12; g.add(bt); const bb = new THREE.Mesh(topGeo('oval', W * 0.74, D * 0.74, 0.08), fm); bb.position.y = 0.04; g.add(bb); }
  else if (B === 'box2') { [-1, 1].forEach(s => { const x = s * (W / 2 - 0.05); rod(g, [x, 0, -iz - 0.05], [x, 0, iz + 0.05], 0.05, fm, 1); }); bx(g, W - 0.04, 0.05, D - 0.04, 0, 0.1, 0, fm); C.forEach(([x, z]) => rod(g, [x * 1.04, 0, z * 1.04], [x * 1.04, yT, z * 1.04], 0.05, fm, 1)); }
  return g;
}

export function grModel(sku, o, w, d, h, labs) {
  const m = PIECE.exec(sku || ''); if (!m) return null; const col = m[1], piece = m[2], r = R[col]; if (!r) return null; o = o || {};
  let sz = labSize(o.size || (labs && labs[0]), piece, col);
  if (w && d) { sz = Object.assign({}, sz, { W: w, D: d }); if (h && piece === 'T') sz.H = h; }
  const g = piece === 'T' ? (r.t ? table(r, r.t, sz, o) : null) : (r.pl ? seat(sku, r, piece, sz, o) : null); if (!g) return null;
  setDepth(g); g.userData.gr = { W: sz.W, D: sz.D, H: sz.H }; return g;
}
export function grSize(sku, lab) { const m = PIECE.exec(sku || ''); if (!m) return null; const s = labSize(lab, m[2], m[1]); return [s.W, s.D, s.H]; }
