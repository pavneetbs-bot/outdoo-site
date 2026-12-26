// outrr design studio — built-in fixed seating (417, owner: "fixed seating ka customiser"): one design (MTO-BN-FS) drawn
// live from the customer's picks — shape (straight / L / curved), seats (one seat ≈ 2 ft of run), build (civil = plastered,
// soft edges / fabricated = crisp cement-board box on a recessed plinth), seat depth, backrest, outside finish, seat top,
// cushions + colour, planters behind / at the ends, LED under the seat edge. Units: feet, y up; the sitting side faces +z,
// the wall is behind (−z). Also used by the planner for a fixed seating item customised in this studio.
import * as THREE from './vendor/three/three.module.min.js';
import { studioFloor, wall as sWall, person } from './studio3d.js?v=10';
import { plantModel } from './plants3d.js?v=5';
import { rboxGeo } from './real3d.js?v=10';

const M = {};
const mt = (k, o) => M[k] || (M[k] = new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.8 }, o)));
function tex(k, draw, rep) {   // a small canvas texture, cached
  if (M['t' + k]) return M['t' + k]; const cv = document.createElement('canvas'); cv.width = cv.height = 256; draw(cv.getContext('2d'));
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.userData = { rep: rep || 2 }; return (M['t' + k] = t); }
const SH = 1.5, BACKT = 0.35, PD = 1.5;   // seat height, backrest thickness, planter depth (ft)
const CUSH = { 'beige': 0xD9CBB0, 'sand': 0xD9CBB0, 'light grey': 0xC9C9C4, 'grey': 0xC9C9C4, 'charcoal': 0x3D3D3F, 'olive': 0x6B7350, 'terracotta': 0xB8673F, 'navy': 0x22304E };

function g0(o, name) { const v = String(((o && o.groups) || {})[name] || ''); return v.toLowerCase(); }
// the picks → a spec (sku / m are not needed: everything comes from the option names)
export function fseatSpec(sku, m, o, over) {
  o = o || {}; over = over || {}; const sh = g0(o, 'Shape'), bk = g0(o, 'Backrest'), out = g0(o, 'Finish · Outside'), top = g0(o, 'Finish · Seat top'), cu = g0(o, 'Finish · Cushions'), cc = g0(o, 'Finish · Cushion colour'), pl = g0(o, 'Planter'), li = g0(o, 'Lights');
  const n = Math.max(1, Math.round(+o.n || 4));
  return {
    n, len: over.len || null, shape: over.shape || (/^l/.test(sh) ? 'L' : /curv/.test(sh) ? 'curve' : 'straight'),
    civil: !/fabric/i.test(String(o.material || '')), dep: over.dep || (/2′ 6|2' 6|deep/.test(g0(o, 'Seat depth')) ? 2.5 : 2),
    back: /no back/.test(bk) ? 'none' : /high|slat/.test(bk) ? 'high' : 'low',
    out: /stone/.test(out) ? 'stone' : /wpc|slat/.test(out) ? 'wpc' : /tile/.test(out) ? 'tiles' : 'paint',
    top: /teak/.test(top) ? 'teak' : /granite/.test(top) ? 'granite' : /cushion only/.test(top) ? 'plain' : 'wpc',
    cush: /back/.test(cu) ? 'both' : /seat/.test(cu) ? 'seat' : /only/.test(top) ? 'seat' : 'none',
    ccol: CUSH[Object.keys(CUSH).find(k => cc.indexOf(k) >= 0)] || CUSH.beige,
    pb: /behind/.test(pl), pe: /ends/.test(pl), led: /led/.test(li),
  };
}
function bx(g, w, h, d, x, y, z, m, soft) { const b = new THREE.Mesh(soft ? rboxGeo(w, h, d, Math.min(0.12, h / 3, d / 3)) : new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; }
function faceMat(S) {   // outside finish
  if (S.out === 'stone') return mt('fs_stone', { map: tex('stone', x => { x.fillStyle = '#9C9384'; x.fillRect(0, 0, 256, 256); let y = 0, r = 1; while (y < 256) { const h = 22 + (r * 37) % 20; let xx = -(r * 53) % 60; while (xx < 256) { const w = 50 + (r * 31 + xx) % 60; x.fillStyle = ['#A89F8F', '#8E8576', '#B3AA99', '#958B7B'][(r + Math.round(xx)) % 4]; x.fillRect(xx + 2, y + 2, w - 4, h - 4); xx += w; r++; } y += h; } }), roughness: 0.95 });
  if (S.out === 'wpc') return mt('fs_wpcv', { map: tex('wpcv', x => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#7A4A2C' : '#83532F'; x.fillRect(i * 32, 0, 29, 256); x.fillStyle = '#3A2516'; x.fillRect(i * 32 + 29, 0, 3, 256); } }), roughness: 0.65 });
  if (S.out === 'tiles') return mt('fs_tile', { map: tex('tile', x => { x.fillStyle = '#B9B2A6'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#CFC9BE'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) x.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); }), roughness: 0.4 });
  return S.civil ? mt('fs_plaster', { color: 0xEAE4D8, roughness: 0.97 }) : mt('fs_paint', { color: 0xE2DDD3, roughness: 0.85 });
}
function uvFeet(mesh, per) {   // repeat a face texture by size (box geometries only)
  const p = mesh.geometry.parameters; if (!p || p.width == null || !mesh.material.map) return; const uv = mesh.geometry.attributes.uv, n = mesh.geometry.attributes.normal;
  for (let i = 0; i < uv.count; i++) { const ax = Math.abs(n.getX(i)) > 0.5 ? [p.depth, p.height] : Math.abs(n.getY(i)) > 0.5 ? [p.width, p.depth] : [p.width, p.height]; uv.setXY(i, uv.getX(i) * ax[0] / per, uv.getY(i) * ax[1] / per); }
  uv.needsUpdate = true; }
function topMat(S) {
  if (S.top === 'granite') return mt('fs_gran', { color: 0x2A2A2C, roughness: 0.22, metalness: 0.1 });
  if (S.top === 'teak') return mt('fs_teak', { color: 0x9A6438, roughness: 0.55 });
  if (S.top === 'plain') return faceMat(S);
  return mt('fs_wpc', { color: 0x7A4628, roughness: 0.62 });
}
// one straight run: `len` along x centred on 0, seat front at +z; ends = [left open?, right open?] for end planters
function run(g, S, len, ends) {
  const D = S.dep + (S.back !== 'none' ? BACKT : 0), z0 = -D / 2, zs = z0 + (S.back !== 'none' ? BACKT : 0), zf = D / 2, fm = faceMat(S), soft = S.civil;
  // body: civil = one plastered mass with soft edges; fabricated = a box on a recessed dark plinth
  if (S.civil) { const b = bx(g, len, SH - 0.12, S.dep, 0, (SH - 0.12) / 2, zs + S.dep / 2, fm, true); uvFeet(b, 2); }
  else { bx(g, len - 0.3, 0.3, S.dep - 0.3, 0, 0.15, zs + S.dep / 2 - 0.1, mt('fs_plinth', { color: 0x2E2E2E, roughness: 0.6 })); const b = bx(g, len, SH - 0.42, S.dep, 0, 0.3 + (SH - 0.42) / 2, zs + S.dep / 2, fm); uvFeet(b, 2); }
  // seat top
  if (S.top === 'wpc' || S.top === 'teak') { const nsl = Math.max(3, Math.round((S.dep + 0.1) / 0.47)), sw = (S.dep + 0.1 - 0.03 * (nsl - 1)) / nsl; for (let i = 0; i < nsl; i++) bx(g, len + 0.05, 0.1, sw, 0, SH - 0.06, zs - 0.0 + sw / 2 + i * (sw + 0.03), topMat(S)); }
  else if (S.top === 'granite') bx(g, len + 0.08, 0.1, S.dep + 0.12, 0, SH - 0.06, zs + S.dep / 2 + 0.06, topMat(S));
  else bx(g, len, 0.1, S.dep, 0, SH - 0.06, zs + S.dep / 2, fm, soft);
  // backrest: low = a solid back to 2′ 9″; high = a lower solid back + slats to 3′ 6″
  if (S.back !== 'none') { const bh = S.back === 'high' ? 2.2 : 2.75, bb = bx(g, len, bh, BACKT, 0, bh / 2, z0 + BACKT / 2, fm, soft); uvFeet(bb, 2);
    bx(g, len + 0.04, 0.08, BACKT + 0.06, 0, bh + 0.04, z0 + BACKT / 2, S.top === 'plain' ? fm : topMat(S));
    if (S.back === 'high') { const tk = mt('fs_wpc', { color: 0x7A4628, roughness: 0.62 }), ns = Math.max(3, Math.round(len / 0.33)); for (let k = 0; k < ns; k++) bx(g, 0.2, 1.3, 0.1, -len / 2 + (k + 0.5) * len / ns, bh + 0.7, z0 + BACKT / 2, tk);
      bx(g, len + 0.04, 0.08, 0.2, 0, bh + 1.38, z0 + BACKT / 2, tk); } }
  // cushions
  if (S.cush !== 'none') { const cm = mt('fs_c' + S.ccol, { color: S.ccol, roughness: 1 }), nc = Math.max(1, Math.round(len / 2)), cw = len / nc;
    for (let k = 0; k < nc; k++) bx(g, cw - 0.08, 0.32, S.dep - 0.12, -len / 2 + (k + 0.5) * cw, SH + 0.16, zs + S.dep / 2 + 0.02, cm, true);
    if (S.cush === 'both' && S.back !== 'none') for (let k = 0; k < nc; k++) { const c = bx(g, cw - 0.15, 1.1, 0.32, -len / 2 + (k + 0.5) * cw, SH + 0.82, zs + 0.24, cm, true); c.rotation.x = -0.14; } }
  // LED under the seat's front edge
  if (S.led) { const L = mt('fs_led', { color: 0xFFE2B0, emissive: 0xFFB86B, emissiveIntensity: 1.3 }); bx(g, len - 0.3, 0.04, 0.05, 0, S.civil ? 0.12 : 0.28, zf - (S.civil ? 0.04 : 0.17), L).castShadow = false; }
  // planters: behind the back, and at the open ends
  if (S.pb) planterBox(g, len, 2.4, PD, 0, z0 - PD / 2, 0);
  if (S.pe) (ends || [true, true]).forEach((on, i) => { if (on) planterBox(g, PD, 2.0, D, (i ? 1 : -1) * (len / 2 + PD / 2), 0, 0); });
  return D;
}
function planterBox(g, w, h, d, x, z, ry) {
  const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = ry || 0; g.add(s); const cb = mt('fs_pl', { color: 0xD3CDC1, roughness: 0.92 });
  bx(s, w, h, d, 0, h / 2, 0, cb); bx(s, w - 0.25, 0.04, d - 0.25, 0, h - 0.1, 0, mt('fs_soil', { color: 0x4A3424, roughness: 1 }));
  const n = Math.max(1, Math.round(Math.max(w, d) / 1.6)), K = ['SYNGONIUM', 'ZZ', 'MONEYPLANT', 'DRACAENA'];
  for (let i = 0; i < n; i++) { try { const p = plantModel(THREE, K[i % K.length], 1.6, { seed: i + 5, pot: 'none' }), t = (i + 0.5) / n - 0.5; p.position.set(w >= d ? t * w : 0, h - 0.12, w >= d ? 0 : t * d); p.scale.setScalar(Math.min(0.8, Math.min(w, d) / 1.6)); s.add(p); } catch (e) {} }
}
// the whole seating, centred on its footprint; returns its size + whether it stands against walls
export function fseatModel(S) {
  const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
  const total = S.len || S.n * 2;
  if (S.shape === 'L') {   // the longer arm along the back wall, the other along the left wall, joined in the back-left corner
    const a = Math.max(2, Math.ceil(S.n / 2) * 2), b = Math.max(2, total - a), A = new THREE.Group(), B = new THREE.Group(); inner.add(A, B);
    const D = run(A, S, a, [false, true]); A.position.set(a / 2, 0, D / 2);
    run(B, S, b, [true, false]); B.rotation.y = Math.PI / 2; B.position.set(D / 2, 0, D + b / 2);
  } else if (S.shape === 'curve') {   // a quarter arc hugging the back-left corner, backs to the walls, the sitting side facing the open floor
    const segN = Math.max(4, Math.round(total)), D = S.dep + (S.back !== 'none' ? BACKT : 0), Rs = total / (Math.PI / 2), c = Rs + D / 2, sl = 2 * Rs * Math.sin(Math.PI / 4 / segN) + 0.06;
    for (let k = 0; k < segN; k++) { const th = Math.PI + (k + 0.5) / segN * Math.PI / 2, sg = new THREE.Group(); inner.add(sg);
      run(sg, Object.assign({}, S, { pe: S.pe && (k === 0 || k === segN - 1) }), sl, [k === segN - 1, k === 0]);
      sg.position.set(c + Rs * Math.cos(th), 0, c + Rs * Math.sin(th)); sg.lookAt(c, 0, c); }
  } else run(inner, S, total, [true, true]);
  const b = new THREE.Box3().setFromObject(inner); inner.position.x -= (b.min.x + b.max.x) / 2; inner.position.z -= (b.min.z + b.max.z) / 2;
  return { g, L: b.max.x - b.min.x, D: b.max.z - b.min.z, H: S.back === 'high' ? 3.6 : 3 };
}
// the studio: grey tiles, a 3 ft parapet behind (and on the left for an L / curve), a person for scale
export function fseatStudio(S) {
  const st = new THREE.Group(), B = fseatModel(S); st.add(B.g);
  const W = Math.max(B.L + 8, 14), zb = -B.D / 2, xl = -B.L / 2, corner = S.shape !== 'straight';
  sWall(st, corner ? xl - 0.75 : -W / 2, zb - 0.375, W / 2, zb - 0.375, 3, 0.75);
  if (corner) sWall(st, xl - 0.375, zb - 0.75, xl - 0.375, B.D / 2 + 6, 3, 0.75);
  studioFloor(st, -W / 2, zb - 0.75, W, B.D + 10);
  person(st, Math.min(B.L / 2 + 2.2, W / 2 - 1), B.D / 2 + 1.5, -0.5);
  return { g: st, L: B.L, D: B.D, H: B.H, span: Math.max(B.L + 5, B.D + 5, 12) };
}
