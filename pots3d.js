// 603 (owner): ready-made planters in 3D — Credo Planters (S141-*). One shape per design (read off its photos), the size from the
// variant's own dims (inches), its colour and finish (Matte / Gloss / Concrete). Empty planter with soil — they are sold without plants.
// Models are centred on (0, 0), stand on y = 0, in feet (like rts3d). Used through rts3d (planner / Complete the look / AR).
import * as THREE from './vendor/three/three.module.min.js';

const COL = { white: 0xECEAE5, grey: 0x7D8DA4, utopia: 0x9B8B85, red: 0x9C1E2A, yellow: 0xDF9F1C, black: 0x2A2A2A };
// profile rows [y (0..1 of height), width (of L), depth (of B)]; cr = corner radius (1 = round); fl = flutes
const SH = {
  barrel: { cr: 1, sm: 1, p: [[0, .62], [.03, .7], [.1, .8], [.3, .92], [.55, .985], [.8, 1], [.96, .975], [1, .965]] },
  bowl: { cr: 1, sm: 1, p: [[0, .56], [.04, .68], [.18, .87], [.36, .975], [.52, 1], [.68, .975], [.82, .9], [.94, .8], [1, .76]] },
  cone: { cr: 1, p: [[0, .66], [.03, .69], [.88, .975], [.9, 1], [1, 1]] },
  belly: { cr: 1, sm: 1, p: [[0, .62], [.05, .68], [.3, .82], [.6, .94], [.82, .995], [.93, 1], [1, .985]] },
  flute: { cr: 1, fl: 22, p: [[0, .64], [.02, .66], [.97, 1], [1, 1]] },
  sqtaper: { cr: .07, p: [[0, .76], [.035, .76], [.04, .8], [1, 1]] },
  cube: { cr: .09, p: [[0, .9], [.03, .9], [.035, .935], [1, 1]] },
  trough: { cr: .16, p: [[0, .94], [.055, .94], [.06, .985], [1, 1]] },
  box: { cr: .06, p: [[0, .95], [.04, .95], [.045, .99], [1, 1]] },
};
function shapeOf(sku, n) {
  const s = String(n || '').toLowerCase(), k = String(sku || '');
  if (/elon/.test(s) || /-10\.\d/.test(k)) return 'barrel';
  if (/rou com/.test(s) || /-5(\.\d)?-/.test(k)) return 'bowl';
  if (/attr vis/.test(s) || /-14\.\d/.test(k)) return 'cone';
  if (/nov exp/.test(s) || /-18\.\d/.test(k)) return 'belly';
  if (/ed rad/.test(s) || /-19\.\d/.test(k)) return 'flute';
  if (/te[xr] dex/.test(s) || /-13\.\d/.test(k)) return 'sqtaper';
  if (/cl per/.test(s) || /-25\.\d/.test(k)) return 'cube';
  if (/cav sli/.test(s) || /-23\.\d/.test(k)) return 'trough';
  if (/mod aura/.test(s) || /-37/.test(k)) return 'box';
  return null;
}
const PR = sku => (typeof PRODS !== 'undefined' && PRODS[sku]) || (globalThis.PRODS && globalThis.PRODS[sku]) || null;
// L x B x H in inches → ft; a list of sizes ("Large: …; Medium: …") picks the variant's own size
export function potDims(x) { if (!x) return null; let t = String(x.dim || x.dims || ''); const vs = String(x.vs || '').toLowerCase();
  if (/;/.test(t)) { const parts = t.split(';'); t = (vs && parts.find(p => p.toLowerCase().includes(vs.split(' ')[0]))) || (/table/.test(vs) ? parts[parts.length - 1] : parts[0]); }   // a table-top pot = the smallest size
  const m = /L\s*([\d.]+)\D+B\s*([\d.]+)\D+H\s*([\d.]+)/i.exec(t) || /([\d.]+)\s*"?\s*[x×]\s*([\d.]+)\s*"?\s*[x×]\s*([\d.]+)/.exec(t);
  return m ? [+m[1] / 12, +m[2] / 12, +m[3] / 12] : null; }
export function potsHas(sku) { const x = PR(sku); return /^S141-/.test(sku || '') && !!x && !!shapeOf(sku, x.n) && !!potDims(x); }

const MC = {};
function noise(fin) {   // concrete: soft speckle + pores; matte / gloss: very faint
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256);
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const n = fin === 'concrete' ? 2600 : 500;
  for (let i = 0; i < n; i++) { const v = fin === 'concrete' ? 150 + r() * 95 : 225 + r() * 30; g.fillStyle = `rgba(${v},${v},${v},${fin === 'concrete' ? .55 : .25})`; const z = r() * (fin === 'concrete' ? 2.4 : 1.4); g.fillRect(r() * 256, r() * 256, z, z); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; }
function potMat(col, fin) { const k = col + '|' + fin; if (MC[k]) return MC[k];
  const m = new THREE.MeshStandardMaterial({ color: COL[col] || COL.white, roughness: fin === 'gloss' ? .22 : fin === 'concrete' ? .95 : .7, metalness: 0 });
  try { m.map = noise(fin); } catch (e) {}
  return (MC[k] = m); }
const SOIL = () => MC.soil || (MC.soil = new THREE.MeshStandardMaterial({ color: 0x3B2A1E, roughness: 1 }));

// a rounded-rectangle ring (n points), w along x, d along z, corner radius r; flutes push the outline in
function ring(w, d, r, n, fl) { const P = [], hw = w / 2, hd = d / 2; r = Math.min(r, hw, hd);
  if (r >= Math.min(hw, hd) - 1e-6 && Math.abs(hw - hd) < 1e-6) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, f = fl ? .955 + .045 * Math.abs(Math.cos(fl * a / 2)) : 1; P.push([Math.cos(a) * hw * f, Math.sin(a) * hd * f]); } return P; }
  const q = n / 4, C = [[hw - r, hd - r, 0], [-(hw - r), hd - r, .5], [-(hw - r), -(hd - r), 1], [hw - r, -(hd - r), 1.5]];
  C.forEach(([cx, cz, a0]) => { for (let i = 0; i < q; i++) { const a = (a0 + i / (q - 1) * .5) * Math.PI; P.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } });
  return P; }
// loft rings [{y, P}] into one surface (u = along the outline, v = height in feet)
function loft(R, close) { const n = R[0].P.length, pos = [], uv = [], ix = [];
  R.forEach(({ y, P }) => { let L = 0; const per = P.reduce((a, p, i) => a + Math.hypot(p[0] - P[(i + 1) % n][0], p[1] - P[(i + 1) % n][1]), 0);
    for (let i = 0; i <= n; i++) { const p = P[i % n]; if (i) L += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]); pos.push(p[0], y, p[1]); uv.push(L / Math.max(per, .01) * Math.max(1, per / 1.2), y / 1.2); } });
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, e = c + 1; ix.push(a, c, b, b, c, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  if (close) g.userData.flip = true; return g; }
function cap(P, y, up) { const sh = new THREE.Shape(P.map(p => new THREE.Vector2(p[0], -p[1]))), g = new THREE.ShapeGeometry(sh, 6); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
  if (!up) { const a = g.index.array; for (let i = 0; i + 2 < a.length; i += 3) { const t = a[i]; a[i] = a[i + 2]; a[i + 2] = t; } const nm = g.attributes.normal.array; for (let i = 0; i < nm.length; i++) nm[i] = -nm[i]; }
  return g; }
function rim(Po, Pi, y) { const n = Po.length, pos = [], ix = []; Po.forEach((p, i) => { pos.push(p[0], y, p[1], Pi[i][0], y, Pi[i][1]); });
  for (let i = 0; i < n; i++) { const a = i * 2, b = ((i + 1) % n) * 2; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(pos.map((v, i) => i % 3 === 1 ? 0 : v).filter((v, i) => i % 3 !== 1), 2)); g.setIndex(ix); g.computeVertexNormals(); return g; }

function smooth(p, n) {   // Catmull-Rom through the profile rows (round pots: no facets)
  const o = [], c = i => p[Math.max(0, Math.min(p.length - 1, i))];
  for (let i = 0; i < p.length - 1; i++) { const a = c(i - 1), b = c(i), e = c(i + 1), f = c(i + 2), k = Math.max(2, Math.round(n * (e[0] - b[0])));
    for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t, h = (q0, q1, q2, q3) => .5 * (2 * q1 + (-q0 + q2) * t + (2 * q0 - 5 * q1 + 4 * q2 - q3) * t2 + (-q0 + 3 * q1 - 3 * q2 + q3) * t3); o.push([h(a[0], b[0], e[0], f[0]), h(a[1], b[1], e[1], f[1])]); } }
  o.push(p[p.length - 1]); return o; }
export function potsModel(sku, w, d, h) {
  const x = PR(sku), sh = x && SH[shapeOf(sku, x.n)], D = potDims(x); if (!sh || !D) return null;
  const L = w || D[0], B = d || D[1], H = h || D[2], nm = String(x.n || '').toLowerCase();
  const col = (String(x.vc || '').toLowerCase() || (nm.match(/white|grey|gray|utopia|red|yellow|black/) || ['white'])[0]).replace('gray', 'grey');
  const fin = /gloss/.test(nm) || /-GF-/.test(sku) ? 'gloss' : /concrete/.test(nm) || /-CF-/.test(sku) ? 'concrete' : 'matte';
  const m = potMat(col, fin), g = new THREE.Group(), N = 96, rr = sh.cr >= 1 ? 9 : sh.cr * Math.min(L, B) / 2, T = Math.min(.07, Math.min(L, B) * .045);
  const pr = sh.sm ? smooth(sh.p, 40) : sh.p;
  const R = pr.map(([y, f]) => ({ y: y * H, P: ring(L * f, B * f, sh.cr >= 1 ? 9 : rr * f, N, sh.fl) }));
  const o = new THREE.Mesh(loft(R), m); o.castShadow = o.receiveShadow = true; g.add(o);
  const bot = new THREE.Mesh(cap(R[0].P, 0, false), m); g.add(bot);
  // rim + inner wall down to the soil
  const top = pr[pr.length - 1][1], Pi = ring(L * top - 2 * T, B * top - 2 * T, Math.max(0, (sh.cr >= 1 ? 9 : rr * top) - T), N, sh.fl), sy = H - Math.min(.16, H * .09);
  g.add(new THREE.Mesh(rim(R[R.length - 1].P, Pi, H), m));
  const iw = new THREE.Mesh(loft([{ y: sy, P: Pi }, { y: H, P: Pi }]), m); iw.material = m.clone(); iw.material.side = THREE.BackSide; iw.material.map = m.map; g.add(iw);
  const so = new THREE.Mesh(cap(Pi, sy, true), SOIL()); so.receiveShadow = true; g.add(so);
  // self-watering: a small water-level window low on the front
  if (false && /self watering/.test(nm)) { const ww = Math.min(.16, L * .12), win = new THREE.Mesh(new THREE.BoxGeometry(ww * .5, ww * 1.4, .02), new THREE.MeshStandardMaterial({ color: 0x3A3A3A, roughness: .4 }));
    const yy = H * .14, f = sh.p.find(p => p[0] >= .14) || sh.p[1]; win.position.set(0, yy, (B * f[1]) / 2 - .002); g.add(win); }
  g.userData.pot = { L, B, H };
  return g;
}
