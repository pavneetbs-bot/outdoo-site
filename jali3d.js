// outrr jali pergolas in 3D (draft for the owner's review — not on the store yet).
// Laser-cut MS jali on the roof and sides, terracotta jali block walls, and 1–1.5 ft jali strips that rise from a planter
// beside a post up to the beam with a climber on them. Units feet; x along the length, z across (front = z max), y up.
import * as THREE from './vendor/three/three.module.min.js';

const M = {}, TX = {};
const mat = (k, o) => M[k] || (M[k] = new THREE.MeshStandardMaterial(o));
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

// ---------- jali textures: colour canvas with the cut-outs transparent; one tile = `ft` feet ----------
function jaliCanvas(pat) {
  if (TX[pat]) return TX[pat];
  const tc = pat.startsWith('tc_'), N = 512, NH = pat === 'hexa' ? Math.round(512 / 18 * Math.sqrt(3) * 10) : N, cv = document.createElement('canvas'); cv.width = N; cv.height = NH; const x = cv.getContext('2d');
  let ft = 2;   // MS tile = 2 ft; terracotta tile = 2 × 2 blocks of 8 in (1′ 4″)
  if (tc) {   // clay blocks with lime mortar joints
    ft = 4 / 3; const b = N / 2, r = rng(pat.length * 97 + 11), jt = 9;
    x.fillStyle = '#CFC6B4'; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const t = r(), c = [0xB0, 0x5A, 0x34].map((v, k) => Math.round(v * (0.86 + t * 0.26) + (k === 1 ? r() * 10 : 0)));
      x.fillStyle = `rgb(${c})`; x.fillRect(i * b + jt / 2, j * b + jt / 2, b - jt, b - jt);
      for (let k = 0; k < 700; k++) { x.fillStyle = `rgba(${r() < 0.5 ? '70,30,15' : '230,170,130'},${0.05 + r() * 0.08})`; x.fillRect(i * b + r() * b, j * b + r() * b, 2 + r() * 3, 2 + r() * 3); }
    }
  } else { x.fillStyle = '#fff'; x.fillRect(0, 0, N, N); const r = rng(5); for (let k = 0; k < 1500; k++) { x.fillStyle = `rgba(0,0,0,${r() * 0.05})`; x.fillRect(r() * N, r() * N, 3, 3); } }
  x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; x.strokeStyle = '#000';
  const P = pts => { x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); };
  const C = (a, b, rr) => { x.beginPath(); x.arc(a, b, rr, 0, Math.PI * 2); x.fill(); };
  const E = (a, b, rx, ry, rot) => { x.beginPath(); x.ellipse(a, b, rx, ry, rot || 0, 0, Math.PI * 2); x.fill(); };
  const wrap = f => { for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) f(dx, dy); };
  const star = (a, b, R, rr, n) => { const p = []; for (let i = 0; i < n * 2; i++) { const q = i % 2 ? rr : R, t = i * Math.PI / n + Math.PI / n / 2; p.push([a + q * Math.cos(t), b + q * Math.sin(t)]); } P(p); };
  if (pat === 'star') {   // Mughal 8-point stars on a square grid, small crosses between
    for (let a = 0; a <= N; a += 128) for (let b = 0; b <= N; b += 128) { if ((a + b) % 256 === 0) star(a, b, 50, 30, 8); else { P([[a - 34, b - 8], [a + 34, b - 8], [a + 34, b + 8], [a - 34, b + 8]]); P([[a - 8, b - 34], [a + 8, b - 34], [a + 8, b + 34], [a - 8, b + 34]]); } }
  } else if (pat === 'leaf') {   // dense leaves, dappled shade
    const r = rng(31); for (let k = 0; k < 46; k++) { const a = r() * N, b = r() * N, t = r() * Math.PI, L = 30 + r() * 26; wrap((dx, dy) => { x.save(); x.translate(a + dx, b + dy); x.rotate(t); x.beginPath(); x.moveTo(-L, 0); x.quadraticCurveTo(0, -L * 0.42, L, 0); x.quadraticCurveTo(0, L * 0.42, -L, 0); x.fill(); x.restore(); }); }
    x.globalCompositeOperation = 'source-over'; x.strokeStyle = '#fff'; x.lineWidth = 7; const r2 = rng(31); for (let k = 0; k < 46; k++) { const a = r2() * N, b = r2() * N, t = r2() * Math.PI, L = 30 + r2() * 26; wrap((dx, dy) => { x.beginPath(); x.moveTo(a + dx - Math.cos(t) * L, b + dy - Math.sin(t) * L); x.lineTo(a + dx + Math.cos(t) * L, b + dy + Math.sin(t) * L); x.stroke(); }); }
    x.globalCompositeOperation = 'destination-out';
  } else if (pat === 'hexa') {
    const rr = 512 / 18, h3 = rr * Math.sqrt(3); for (let row = -1; row * h3 / 2 < NH + rr; row++) for (let col = -1; col * rr * 3 < N + rr; col++) { const a = col * rr * 3 + (row % 2 ? rr * 1.5 : 0), b = row * h3 / 2, p = []; for (let i = 0; i < 6; i++) p.push([a + (rr - 8) * Math.cos(i * Math.PI / 3), b + (rr - 6) * Math.sin(i * Math.PI / 3)]); P(p); }
  } else if (pat === 'ogee') {   // Indian ogee (onion) lattice
    const w = 128, h = 512 / 3; x.globalAlpha = 1; for (let row = -1; row * h / 2 < N + h; row++) for (let col = -1; col * w < N + w; col++) { const a = col * w + (row % 2 ? w / 2 : 0), b = row * h / 2, s = 0.76, hw = w / 2 * s, hh = h / 2 * s;
      x.beginPath(); x.moveTo(a, b - hh); x.bezierCurveTo(a + hw * 0.1, b - hh * 0.55, a + hw, b - hh * 0.45, a + hw, b); x.bezierCurveTo(a + hw, b + hh * 0.45, a + hw * 0.1, b + hh * 0.55, a, b + hh); x.bezierCurveTo(a - hw * 0.1, b + hh * 0.55, a - hw, b + hh * 0.45, a - hw, b); x.bezierCurveTo(a - hw, b - hh * 0.45, a - hw * 0.1, b - hh * 0.55, a, b - hh); x.fill(); }
  } else if (pat === 'floral') {   // rosettes
    for (let a = 0; a <= N; a += 256) for (let b = 0; b <= N; b += 256) { C(a, b, 18); for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4; E(a + Math.cos(t) * 56, b + Math.sin(t) * 56, 30, 13, t); E(a + Math.cos(t + 0.39) * 104, b + Math.sin(t + 0.39) * 104, 16, 8, t + 0.39); } }
    for (let a = 128; a <= N; a += 256) for (let b = 128; b <= N; b += 256) { star(a, b, 30, 14, 4); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([u, v]) => C(a + u * 50, b + v * 50, 9)); }
  } else if (pat === 'moroccan') {   // lantern (quatrefoil-arch) tiles
    const s = 128; for (let a = 0; a < N + s; a += s) for (let b = 0; b < N + s; b += s) { const cx = a + (Math.floor(b / s) % 2 ? s / 2 : 0), cy = b, hw = s * 0.34, hh = s * 0.44;
      x.beginPath(); x.moveTo(cx, cy - hh); x.quadraticCurveTo(cx + hw * 0.55, cy - hh, cx + hw * 0.6, cy - hh * 0.55); x.quadraticCurveTo(cx + hw * 1.25, cy - hh * 0.55, cx + hw, cy); x.quadraticCurveTo(cx + hw * 1.25, cy + hh * 0.55, cx + hw * 0.6, cy + hh * 0.55); x.quadraticCurveTo(cx + hw * 0.55, cy + hh, cx, cy + hh);
      x.quadraticCurveTo(cx - hw * 0.55, cy + hh, cx - hw * 0.6, cy + hh * 0.55); x.quadraticCurveTo(cx - hw * 1.25, cy + hh * 0.55, cx - hw, cy); x.quadraticCurveTo(cx - hw * 1.25, cy - hh * 0.55, cx - hw * 0.6, cy - hh * 0.55); x.quadraticCurveTo(cx - hw * 0.55, cy - hh, cx, cy - hh); x.fill(); }
  } else if (pat === 'tc_quatre') {   // each 8 in block: four-circle quatrefoil
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const a = i * 256 + 128, b = j * 256 + 128; [[0, -44], [0, 44], [-44, 0], [44, 0]].forEach(([u, v]) => C(a + u, b + v, 42)); C(a, b, 40); }
  } else if (pat === 'tc_diamond') {   // central diamond + four corner triangles
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const a = i * 256, b = j * 256, m = 40, c = 128; P([[a + c, b + m + 22], [a + 256 - m - 22, b + c], [a + c, b + 256 - m - 22], [a + m + 22, b + c]]);
      P([[a + m, b + m], [a + c - 30, b + m], [a + m, b + c - 30]]); P([[a + 256 - m, b + m], [a + 256 - m, b + c - 30], [a + c + 30, b + m]]); P([[a + m, b + 256 - m], [a + m, b + c + 30], [a + c - 30, b + 256 - m]]); P([[a + 256 - m, b + 256 - m], [a + c + 30, b + 256 - m], [a + 256 - m, b + c + 30]]); }
  } else if (pat === 'tc_petal') {   // four petals round a small hole — the classic clay jali block
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const a = i * 256 + 128, b = j * 256 + 128; for (let k = 0; k < 4; k++) { const t = k * Math.PI / 2 + Math.PI / 4; E(a + Math.cos(t) * 56, b + Math.sin(t) * 56, 50, 24, t); } C(a, b, 16); }
  }
  x.globalCompositeOperation = 'source-over';
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  return (TX[pat] = { t, ft, tc, ar: NH / N });
}
function jaliMat(pat, hex) {
  const J = jaliCanvas(pat), k = 'j_' + pat + '_' + hex; if (M[k]) return M[k];
  const m = new THREE.MeshStandardMaterial({ map: J.t, color: J.tc ? 0xffffff : hex, alphaTest: 0.5, alphaToCoverage: true, side: THREE.DoubleSide, roughness: J.tc ? 0.95 : 0.55, metalness: J.tc ? 0 : 0.3 });
  m.userData.dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: J.t, alphaTest: 0.5, side: THREE.DoubleSide });
  return (M[k] = m);
}
// a jali sheet w × h, bottom-left at (0, 0) of its own group; tile offset keeps the pattern continuous along a run
function sheet(w, h, pat, hex, u0, k) {
  const J = jaliCanvas(pat), F = J.ft * (k || 1), geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, ((u0 || 0) + uv.getX(i) * w) / F, uv.getY(i) * h / (F * (J.ar || 1)));
  const m = new THREE.Mesh(geo, jaliMat(pat, hex)); m.customDepthMaterial = m.material.userData.dm; m.castShadow = m.receiveShadow = true; m.position.set(w / 2, h / 2, 0); return m;
}
function box(g, w, h, d, x, y, z, m) { const b = new THREE.Mesh(new THREE.BoxGeometry(Math.max(w, 0.01), Math.max(h, 0.01), Math.max(d, 0.01)), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; }

const FIN = { black: 0x1C1C1C, corten: 0x7A3E22, white: 0xECEAE4, bronze: 0x4A3A2A };
// a framed jali panel along a run from (x0, z0) to (x1, z1), y0..y1; split into modules ≤ mod ft; tc = terracotta block wall
function panel(g, x0, z0, x1, z1, y0, y1, pat, hex, mod, tc) {
  const L = Math.hypot(x1 - x0, z1 - z0), run = new THREE.Group(); run.position.set(x0, 0, z0); run.rotation.y = -Math.atan2(z1 - z0, x1 - x0); g.add(run);
  const fm = mat('fr' + hex, { color: hex, roughness: 0.5, metalness: 0.35 }), h = y1 - y0;
  if (tc) {   // clay blocks, 4 in thick: two faces + a mortar frame round it
    const s1 = sheet(L, h, pat, hex, 0); s1.position.set(L / 2, y0 + h / 2, 0.16); run.add(s1); const s2 = sheet(L, h, pat, hex, 0); s2.position.set(L / 2, y0 + h / 2, -0.16); run.add(s2);
    const mo = mat('mortar', { color: 0xCFC6B4, roughness: 0.95 }); box(run, L, 0.12, 0.36, L / 2, y0 - 0.06, 0, mo); box(run, L, 0.1, 0.36, L / 2, y1 + 0.05, 0, mo); return run;
  }
  const n = Math.max(1, Math.ceil(L / (mod || 4) - 0.01)), w = L / n, b = 0.12, t = 0.06;
  for (let i = 0; i < n; i++) { const s = sheet(w - b, h - b, pat, hex, i * w); s.position.set(i * w + w / 2, y0 + h / 2, 0); run.add(s); }
  box(run, L, b, t * 2, L / 2, y0, 0, fm); box(run, L, b, t * 2, L / 2, y1, 0, fm);
  for (let i = 0; i <= n; i++) box(run, b, h, t * 2, i * w, y0 + h / 2, 0, fm);
  return run;
}
// climber on a jali strip: leaves + a few blossoms, thicker low down
function climber(g, x0, z0, x1, z1, y0, y1, seed, bloom) {
  const r = rng(seed || 7), L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, n = Math.round(90 + L * 40);
  const geo = new THREE.SphereGeometry(0.13, 6, 4), leaf = new THREE.InstancedMesh(geo, mat('leaf', { color: 0xffffff, roughness: 0.8 }), n), q = new THREE.Object3D(), c = new THREE.Color();
  const shades = [0x2F6A2A, 0x3D7A33, 0x4A8838, 0x285C24], fl = [];
  for (let i = 0; i < n; i++) { const t = Math.pow(r(), 1.6), y = y0 + t * (y1 - y0) * (0.55 + r() * 0.5), u = r() * L, off = (r() - 0.5) * 0.5;
    q.position.set(x0 + ux * u - uz * off, Math.min(y, y1 - 0.2), z0 + uz * u + ux * off); q.scale.set(1, 0.45, 0.8 + r() * 0.5); q.rotation.set(r() * 3, r() * 3, r() * 3); q.updateMatrix(); leaf.setMatrixAt(i, q.matrix); leaf.setColorAt(i, c.setHex(shades[i % 4]));
    if (bloom && r() < 0.18) fl.push(q.position.clone()); }
  leaf.castShadow = true; g.add(leaf);
  if (fl.length) { const fm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 6, 4), mat('bloom' + bloom, { color: bloom, roughness: 0.7 }), fl.length); fl.forEach((p, i) => { q.position.copy(p).add(new THREE.Vector3((r() - 0.5) * 0.2, (r() - 0.5) * 0.2, (r() - 0.5) * 0.2)); q.scale.set(1, 1, 1); q.updateMatrix(); fm.setMatrixAt(i, q.matrix); }); g.add(fm); }
}
// planter at a post with a jali strip rising from it to the beam; dir = which way the strip runs from the post (+1 / −1 along x or z)
function strip(g, D, px, pz, ax, dir, sw, H, seed) {
  const pw = sw + 0.3, pd = 1.3, ph = 1.6, tc = D.planter === 'tc', pm = tc ? mat('tcpot', { color: 0xA4532E, roughness: 0.9 }) : mat('fr' + D.fin, { color: D.fin, roughness: 0.5, metalness: 0.35 });
  const a0 = 0.18, a1 = a0 + sw, cx = ax === 'x' ? px + dir * (a0 + sw / 2) : px, cz = ax === 'z' ? pz + dir * (a0 + sw / 2) : pz;
  const bw = ax === 'x' ? pw : pd, bd = ax === 'x' ? pd : pw; box(g, bw, ph, bd, cx, ph / 2, cz, pm);
  box(g, bw - 0.12, 0.05, bd - 0.12, cx, ph - 0.08, cz, mat('soil', { color: 0x3B2A1E, roughness: 1 }));
  const xa = ax === 'x' ? px + dir * a0 : px, xb = ax === 'x' ? px + dir * a1 : px, za = ax === 'z' ? pz + dir * a0 : pz, zb = ax === 'z' ? pz + dir * a1 : pz;
  panel(g, Math.min(xa, xb), Math.min(za, zb), Math.max(xa, xb) + (ax === 'z' ? 0 : 0), Math.max(za, zb), ph, H, D.spat || D.pat, D.fin, 2, D.stc);
  climber(g, Math.min(xa, xb), Math.min(za, zb), Math.max(xa, xb), Math.max(za, zb), ph, H, seed, D.bloom);
}
function brickMat(w, h) { const bk = 'brick' + w + '_' + h; if (M[bk]) return M[bk]; const B = brickTex(); const t = B.clone(); t.needsUpdate = true; t.repeat.set(w / 2, h / 2); return (M[bk] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 })); }
function brickTex() { if (M._bt) return M._bt; const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d'), r = rng(3); x.fillStyle = '#D8CFC0'; x.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) for (let col = -1; col < 3; col++) { const t = r(); x.fillStyle = `rgb(${Math.round(150 + t * 40)},${Math.round(70 + t * 22)},${Math.round(48 + t * 16)})`; x.fillRect(col * 128 + (row % 2 ? 64 : 0) + 3, row * 32 + 3, 122, 26); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return (M._bt = t); }

// ---------- the designs ----------
export const JALI_DESIGNS = {
  'MTO-PG-JL-MUG': { name: 'Mughal Star Jali Pergola', fin: FIN.black, pat: 'star', roof: 1, sides: ['back'], strips: 'front', sw: 1.5, bloom: 0xC2185B },
  'MTO-PG-JL-LEAF': { name: 'Leaf Canopy Jali Pergola', fin: FIN.corten, pat: 'leaf', roof: 1, sides: [], strips: 'all', sw: 1.5, bloom: 0xF2E6C9 },
  'MTO-PG-JL-HEX': { name: 'Hexa Jali Pergola', fin: FIN.black, pat: 'hexa', roof: 1, sides: ['left', 'right'], strips: 'none' },
  'MTO-PG-JL-CRN': { name: 'Corner Jali Lounge', fin: FIN.bronze, pat: 'ogee', roof: 1, sides: ['back', 'left'], strips: 'front', sw: 1, bloom: 0xE65A2A },
  'MTO-PG-JL-GLO': { name: 'Backlit Floral Jali Pergola', fin: FIN.white, pat: 'floral', roof: 1, sides: ['back'], led: 1, strips: 'front', sw: 1.5, bloom: 0xC2185B },
  'MTO-PG-JL-WAL': { name: 'Wall-mounted Moroccan Jali Pergola', fin: FIN.black, pat: 'moroccan', roof: 1, wall: 1, sides: [], strips: 'front', sw: 1.5, bloom: 0xFFFFFF },
  'MTO-PG-JL-TCP': { name: 'Terracotta Jali Pavilion', fin: FIN.bronze, pat: 'tc_petal', tcwall: 1, piers: 1, roof: 0, sides: ['back', 'left'], strips: 'none' },
  'MTO-PG-JL-TCC': { name: 'Terracotta Jali Column Pergola', fin: FIN.black, pat: 'star', roof: 1, tccol: 'tc_quatre', strips: 'none' },
  'MTO-PG-JL-TCS': { name: 'Terracotta Jali Screen Pergola', fin: FIN.black, pat: 'hexa', roof: 1, sides: ['back'], tcwall: 1, spat: 'tc_diamond', stc: 1, planter: 'tc', strips: 'front', sw: 1.33, bloom: 0xC2185B, tpat: 'tc_diamond' },
};

// o: { l, w, h, poly }  →  { g, L, W, H }
export function jaliModel(code, o) {
  const D0 = JALI_DESIGNS[code]; if (!D0) return null; o = o || {}; const D = Object.assign({}, D0);
  const L = +o.l || 12, W = +o.w || 10, H = +o.h || 9, g = new THREE.Group(), fm = mat('fr' + D.fin, { color: D.fin, roughness: 0.5, metalness: 0.35 });
  const P = 0.33, BH = 0.5, tp = D.tpat || D.pat;
  const posts = D.wall ? [[0, W], [L, W]] : [[0, 0], [L, 0], [0, W], [L, W]];
  if (D.piers) posts.forEach(([x, z]) => box(g, 1.5, H + BH, 1.5, x, (H + BH) / 2, z, brickMat(1.5, H + BH)));
  else posts.forEach(([x, z]) => { box(g, P, H, P, x, H / 2, z, fm); box(g, 0.7, 0.04, 0.7, x, 0.02, z, fm); });
  if (D.wall) { const wm = mat('wallp', { color: 0xE6E1D8, roughness: 0.95 }); box(g, L + 6, H + 2.5, 0.75, L / 2, (H + 2.5) / 2, -0.55, wm); box(g, L, 0.5, 0.25, L / 2, H + 0.25, 0, fm); }
  // beams round the top
  box(g, L + 0.8, BH, 0.25, L / 2, H + BH / 2, 0, fm); box(g, L + 0.8, BH, 0.25, L / 2, H + BH / 2, W, fm);
  box(g, 0.25, BH, W, 0, H + BH / 2, W / 2, fm); box(g, 0.25, BH, W, L, H + BH / 2, W / 2, fm);
  const nr = Math.max(2, Math.round(L / 3)); for (let i = 1; i < nr; i++) box(g, 0.15, BH * 0.8, W, i * L / nr, H + BH * 0.6, W / 2, fm);   // rafters
  if (D.roof) {   // jali sheets laid flat over the frame
    const r = sheet(L, W, tp === 'tc_diamond' ? 'hexa' : D.pat, D.fin, 0, 1.5); r.rotation.x = -Math.PI / 2; r.position.set(L / 2, H + BH + 0.02, W / 2); g.add(r);
  } else { for (let i = 0; i <= Math.round(W / 1); i++) box(g, L + 0.6, 0.3, 0.15, L / 2, H + BH + 0.15, i * W / Math.round(W / 1), mat('timber', { color: 0x6B4A30, roughness: 0.8 })); }
  if (o.poly) { const p = new THREE.Mesh(new THREE.PlaneGeometry(L + 0.6, W + 0.6), new THREE.MeshPhysicalMaterial({ color: 0xEAF2F4, transparent: true, opacity: 0.32, roughness: 0.15, transmission: 0.2, side: THREE.DoubleSide })); p.rotation.x = -Math.PI / 2; p.position.set(L / 2, H + BH + 0.16, W / 2); g.add(p); }
  // side walls
  const sideRun = { back: [0, 0, L, 0], front: [0, W, L, W], left: [0, 0, 0, W], right: [L, 0, L, W] };
  (D.sides || []).forEach(s => { const [a, b, c, d] = sideRun[s], tc = !!D.tcwall, pat = tc ? (D.spat || D.pat) : D.pat, ins = D.piers ? 0.75 : 0.17;
    const dx = a === c ? 0 : ins, dz = b === d ? 0 : ins; panel(g, a + dx, b + dz, c - dx, d - dz, tc ? 0.05 : 0.3, H - 0.05, pat, D.fin, 4, tc);
    if (D.led) { const lm = new THREE.MeshBasicMaterial({ color: 0xFFC27A }); lm.userData.night = 1; const gl = box(g, (a === c ? 0.05 : L - 0.4), H - 0.6, (a === c ? W - 0.4 : 0.05), (a + c) / 2 + (a === c ? -0.35 : 0), H / 2, (b + d) / 2 + (b === d ? -0.35 : 0), lm); gl.castShadow = false; gl.userData.glow = 1; } });
  // terracotta jali columns at each post (2 ft wide, both ways round the post)
  if (D.tccol) posts.forEach(([x, z], k) => { const sx = x === 0 ? 1 : -1, sz = z === 0 ? 1 : -1;
    panel(g, x + sx * 0.17, z, x + sx * 2.2, z, 0.05, H - 0.05, D.tccol, D.fin, 4, true); panel(g, x, z + sz * 0.17, x, z + sz * 2.2, 0.05, H - 0.05, D.tccol, D.fin, 4, true);
    const pc = mat('tcpot', { color: 0xA4532E, roughness: 0.9 }); box(g, 1.6, 1.4, 1.6, x + sx * 1.3, 0.7, z + sz * 1.3, pc); climber(g, x + sx * 0.5, z + sz * 0.5, x + sx * 2.1, z + sz * 0.5, 1.4, H * 0.8, 40 + k, 0xC2185B); });
  // planter + jali strips by the posts
  if (D.strips !== 'none') { const fr = D.wall ? posts : posts.filter(([, z]) => z === W), list = D.strips === 'all' ? posts : fr;
    list.forEach(([x, z], k) => { if (z === W || D.strips === 'all') strip(g, D, x, z, 'x', x === 0 ? 1 : -1, D.sw || 1.5, H, 11 + k * 7); }); }
  return { g, L, W, H, D };
}

// 357: the jali add-on on outrr's pergolas — J from pergola3d.build: { pat (choice name), hex (frame colour), y0 (beam underside), ty (top of the roof frame),
//   cols, rows, P, wall, x0, x1, z0, z1 (roof extent), top (bool), side (choice name), strip (choice name) }
const PATN = [[/star|mughal/i, 'star'], [/leaf/i, 'leaf'], [/hex/i, 'hexa'], [/ogee|arch/i, 'ogee'], [/floral|rosette/i, 'floral'], [/morocc/i, 'moroccan']];
export function jaliPat(name) { const f = PATN.find(p => p[0].test(String(name || ''))); return f ? f[1] : 'star'; }
export function jaliAddon(g, J) {
  const pat = jaliPat(J.pat), hex = J.hex, c0 = J.cols[0], c1 = J.cols[J.cols.length - 1], r0 = J.rows[0], r1 = J.rows[J.rows.length - 1], hp = J.P / 2, sd = String(J.side || '').toLowerCase();
  if (J.top) { const r = sheet(J.x1 - J.x0, J.z1 - J.z0, pat, hex, 0, 1.5); r.rotation.x = -Math.PI / 2; r.position.set((J.x0 + J.x1) / 2, J.ty - 0.03, (J.z0 + J.z1) / 2); g.add(r); }
  const S = { back: !J.wall && /back/.test(sd), left: /left/.test(sd), right: /right/.test(sd) }, yb = 0.3, yt = J.y0 - 0.04;
  if (S.back) panel(g, c0 + hp, r0, c1 - hp, r0, yb, yt, pat, hex, 4);
  if (S.left) panel(g, c0, (J.wall ? 0 : r0) + hp, c0, r1 - hp, yb, yt, pat, hex, 4);
  if (S.right) panel(g, c1, (J.wall ? 0 : r0) + hp, c1, r1 - hp, yb, yt, pat, hex, 4);
  const n = +((String(J.strip || '').match(/^(\d)/) || [])[1] || 0); if (!n) return;
  const sw = /1\.5/.test(String(J.strip)) ? 1.5 : 1, D = { fin: hex, pat, bloom: 0xC2185B }, H = J.y0 - 0.04;
  const list = [[c0, r1, 1], [c1, r1, -1]]; if (n >= 4 && !J.wall) list.push([c0, r0, 1], [c1, r0, -1]);
  list.forEach(([x, z, dir], k) => { if (z === r0 && S.back) { if (!S[dir > 0 ? 'left' : 'right']) strip(g, D, x, z, 'z', 1, sw, H, 31 + k * 7); return; } strip(g, D, x, z, 'x', dir, sw, H, 11 + k * 7); });
}

// ---------------------------------------------------------------- 357b: signature jali pergolas — boxes, some jali, some open, some solid (owner: "random rakho, alternate boxes")
// A design = frame finish + faces (a grid of boxes on a side) + a roof grid. Box codes (rows top → bottom):
//   j / J jali (J = second pattern) · o open · s solid (design's own solid) · l lime plaster · t terracotta jali block · p planter box with plants · g polycarbonate · w timber slats
//   upper case S / T / P / L = the box set 4 in out (staggered depth)
const SOLID = { teak: 0x8A5A36, oak: 0xC9A57A, corten: 0x7A3E22, lime: 0xECE5D8, char: 0x3A3836 };
const leafy = (g, x, y, z, w, d, seed) => { const r = rng(seed), n = Math.round(30 + w * d * 30), geo = new THREE.SphereGeometry(0.16, 6, 4), m = new THREE.InstancedMesh(geo, mat('leaf', { color: 0xffffff, roughness: 0.8 }), n), q = new THREE.Object3D(), c = new THREE.Color(), sh = [0x2F6A2A, 0x3D7A33, 0x4A8838, 0x285C24];
  for (let i = 0; i < n; i++) { const hang = r() < 0.3; q.position.set(x + (r() - 0.5) * w, y + (hang ? -r() * 0.9 : r() * 0.6), z + (r() - 0.5) * d * (hang ? 1.6 : 1)); q.scale.set(1, 0.5, 0.9 + r() * 0.5); q.rotation.set(r() * 3, r() * 3, r() * 3); q.updateMatrix(); m.setMatrixAt(i, q.matrix); m.setColorAt(i, c.setHex(sh[i % 4])); }
  m.castShadow = true; g.add(m); };
function face(g, A, B, y0, y1, F, D) {   // F = { c (cols), rows: ['jso…', …] top → bottom, a, b (part of the run, 0..1) }
  const L0 = Math.hypot(B[0] - A[0], B[1] - A[1]), a = (F.a || 0) * L0, b = (F.b == null ? 1 : F.b) * L0, run = new THREE.Group(); run.position.set(A[0], 0, A[1]); run.rotation.y = -Math.atan2(B[1] - A[1], B[0] - A[0]); g.add(run);
  const rows = F.rows, nr = rows.length, nc = rows[0].length, cw = (b - a) / nc, chh = ((F.y1 || y1) - y0) / nr, fm = mat('fr' + D.fin, { color: D.fin, roughness: 0.5, metalness: 0.35 }), out = F.out || 1;
  const sm = (k) => k === 'l' ? mat('lime', { color: SOLID.lime, roughness: 0.95 }) : mat('sol' + D.solid, { color: SOLID[D.solid] || SOLID.teak, roughness: 0.7, metalness: D.solid === 'corten' ? 0.2 : 0 });
  for (let j = 0; j < nr; j++) for (let i = 0; i < nc; i++) { const ch = rows[nr - 1 - j][i], k = ch.toLowerCase(), st = ch !== k ? 0.33 * out : 0, x0 = a + i * cw, yb = y0 + j * chh, cx = x0 + cw / 2, cy = yb + chh / 2, bw = cw - 0.1, bh = chh - 0.1;
    if (k === 'j' || ch === 'J') { const s = sheet(bw, bh, ch === 'J' ? (D.pat2 || D.pat) : D.pat, D.fin, x0); s.position.set(cx, cy, st); run.add(s); }
    else if (k === 't') { [-0.16, 0.16].forEach(dz => { const s = sheet(bw, bh, D.tpat || 'tc_petal', D.fin, x0); s.position.set(cx, cy, st + dz); run.add(s); }); const mo = mat('mortar', { color: 0xCFC6B4, roughness: 0.95 }); box(run, bw, 0.06, 0.36, cx, yb + 0.08, st, mo); box(run, bw, 0.06, 0.36, cx, yb + chh - 0.08, st, mo); }
    else if (k === 's' || k === 'l') { box(run, bw, bh, 0.12, cx, cy, st, sm(k)); if (k === 's' && D.solid !== 'corten' && D.solid !== 'char') for (let q = 1; q < Math.round(bh / 0.35); q++) box(run, bw, 0.02, 0.135, cx, yb + 0.05 + q * bh / Math.round(bh / 0.35), st, mat('grv', { color: 0x4A3220, roughness: 0.9 })); }
    else if (k === 'w') for (let q = 0; q < Math.round(bh / 0.3); q++) box(run, bw, 0.18, 0.06, cx, yb + 0.15 + q * bh / Math.round(bh / 0.3), st, mat('sol' + 'teak', { color: SOLID.teak, roughness: 0.7 }));
    else if (k === 'g') { const p = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), mat('polyv', { color: 0xEAF2F4, transparent: true, opacity: 0.35, roughness: 0.15, side: THREE.DoubleSide })); p.position.set(cx, cy, st); run.add(p); }
    else if (k === 'p') { const pm = mat('fr' + D.fin, { color: D.fin, roughness: 0.5, metalness: 0.35 }); box(run, bw, 0.9, 1.1, cx, yb + 0.45, st + 0.3 * out, pm); leafy(run, cx, yb + 0.95, st + 0.3 * out, bw * 0.9, 1, 7 + i * 13 + j * 31); }
    if (st) { box(run, cw, 0.08, Math.abs(st), cx, yb + 0.04, st / 2, fm); box(run, cw, 0.08, Math.abs(st), cx, yb + chh - 0.04, st / 2, fm); }
  }
  for (let i = 0; i <= nc; i++) box(run, 0.1, (F.y1 || y1) - y0, 0.14, a + i * cw, (y0 + (F.y1 || y1)) / 2, 0, fm);   // the MS grid
  for (let j = 0; j <= nr; j++) box(run, b - a, 0.1, 0.14, (a + b) / 2, y0 + j * chh, 0, fm);
}
function roofGrid(g, x0, z0, x1, z1, y, R, D) {   // R = rows of box codes (front → back across, along the length)
  const nr = R.length, nc = R[0].length, cw = (x1 - x0) / nc, cd = (z1 - z0) / nr, fm = mat('fr' + D.fin, { color: D.fin, roughness: 0.5, metalness: 0.35 });
  for (let j = 0; j < nr; j++) for (let i = 0; i < nc; i++) { const k = R[j][i], cx = x0 + (i + 0.5) * cw, cz = z0 + (j + 0.5) * cd;
    if (k === 'j' || k === 'J') { const s = sheet(cw - 0.1, cd - 0.1, k === 'J' ? (D.pat2 || D.pat) : D.pat, D.fin, i * cw, 1.5); s.rotation.x = -Math.PI / 2; s.position.set(cx, y, cz); g.add(s); }
    else if (k === 'g') { const p = new THREE.Mesh(new THREE.PlaneGeometry(cw - 0.1, cd - 0.1), mat('polyr', { color: 0xEAF2F4, transparent: true, opacity: 0.32, roughness: 0.15, side: THREE.DoubleSide })); p.rotation.x = -Math.PI / 2; p.position.set(cx, y + 0.01, cz); g.add(p); }
    else if (k === 's') box(g, cw - 0.1, 0.1, cd - 0.1, cx, y, cz, mat('sol' + D.solid, { color: SOLID[D.solid] || SOLID.teak, roughness: 0.7 }));
    else if (k === 'w') for (let q = 0; q < Math.round(cd / 0.4); q++) box(g, cw - 0.1, 0.16, 0.18, cx, y + 0.05, z0 + j * cd + 0.2 + q * cd / Math.round(cd / 0.4), mat('solteak', { color: SOLID.teak, roughness: 0.7 }));
  }
  for (let i = 0; i <= nc; i++) box(g, 0.14, 0.3, z1 - z0, x0 + i * cw, y - 0.1, (z0 + z1) / 2, fm);
  for (let j = 0; j <= nr; j++) box(g, x1 - x0, 0.3, 0.14, (x0 + x1) / 2, y - 0.1, z0 + j * cd, fm);
}
export const JX_DESIGNS = {
  'MTO-PG-JX-CHK': { name: 'Chequer Jali Pergola', fin: FIN.black, solid: 'teak', pat: 'star', roof: ['jojoj', 'ojojo', 'jojoj'], faces: { back: { rows: ['jsjs', 'sjsj', 'jsjs'] } } },
  'MTO-PG-JX-CAS': { name: 'Cascade Jali Pergola', fin: FIN.corten, solid: 'corten', pat: 'leaf', roof: ['gjgjg', 'gjgjg', 'gjgjg'], faces: { back: { rows: ['jjooo', 'ojjoo', 'oojjs'] }, left: { rows: ['ooj', 'ojj', 'jjs'] } } },
  'MTO-PG-JX-ZEN': { name: 'Zen Box Pergola', fin: FIN.white, solid: 'oak', pat: 'hexa', roof: ['wwjww', 'wowjw', 'jwwow'], faces: { back: { rows: ['osoo', 'ojos', 'sooj'] }, right: { rows: ['oo', 'so', 'sj'], b: 0.62 } } },
  'MTO-PG-JX-TER': { name: 'Terracotta Box Pavilion', fin: FIN.bronze, solid: 'teak', pat: 'star', tpat: 'tc_petal', roof: ['wwww', 'wjjw', 'wwww'], faces: { back: { rows: ['tltl', 'ltlt', 'tltl'] }, left: { rows: ['tot', 'lol', 'tlt'] } } },
  'MTO-PG-JX-BND': { name: 'Jali Band Pergola', fin: FIN.bronze, solid: 'teak', pat: 'ogee', roof: ['gggg', 'gggg', 'gggg'], faces: { back: { rows: ['jjjj', 'oooo', 'oooo', 'jjjj'] }, left: { rows: ['jjj', 'ooo', 'ooo', 'jjj'] }, right: { rows: ['jjj', 'ooo', 'ooo', 'jjj'] }, front: { rows: ['jjjj'], top: 1 } } },
  'MTO-PG-JX-STG': { name: 'Staggered Jali Screen Pergola', fin: FIN.black, solid: 'char', pat: 'moroccan', pat2: 'star', roof: ['jgjgj', 'gjgjg', 'jgjgj'], faces: { back: { rows: ['JjJoJ', 'jSjJo', 'JojSj'] }, left: { rows: ['jJo', 'Jjj', 'oJj'] } } },
  'MTO-PG-JX-GRD': { name: 'Garden Box Pergola', fin: FIN.black, solid: 'teak', pat: 'floral', roof: ['gggg', 'gggg', 'gggg'], faces: { back: { rows: ['pjpj', 'jpjp', 'pjpj'] }, left: { rows: ['jpj', 'pjp', 'jpj'] } } },
  'MTO-PG-JX-TCL': { name: 'Terracotta Lantern Corner', fin: FIN.black, solid: 'teak', pat: 'star', tpat: 'tc_quatre', roof: ['jgjg', 'jgjg', 'jgjg'], faces: { back: { rows: ['TlTlT', 'lTltl', 'TlTlT'] }, left: { rows: ['lTl', 'TlT', 'lTl'] } } },
};
export function jxModel(code, o) {
  const D = JX_DESIGNS[code]; if (!D) return null; o = o || {}; const L = +o.l || 14, W = +o.w || 11, H = +o.h || 9, g = new THREE.Group(), fm = mat('fr' + D.fin, { color: D.fin, roughness: 0.5, metalness: 0.35 }), P = 0.33, BH = 0.5;
  [[0, 0], [L, 0], [0, W], [L, W]].forEach(([x, z]) => { box(g, P, H + BH, P, x, (H + BH) / 2, z, fm); box(g, 0.7, 0.04, 0.7, x, 0.02, z, fm); });
  box(g, L + 0.8, BH, 0.25, L / 2, H + BH / 2, 0, fm); box(g, L + 0.8, BH, 0.25, L / 2, H + BH / 2, W, fm); box(g, 0.25, BH, W, 0, H + BH / 2, W / 2, fm); box(g, 0.25, BH, W, L, H + BH / 2, W / 2, fm);
  roofGrid(g, 0.12, 0.12, L - 0.12, W - 0.12, H + BH - 0.05, D.roof, D);
  if (o.poly) { const p = new THREE.Mesh(new THREE.BoxGeometry(L + 0.4, 0.03, W + 0.4), mat('polytop', { color: 0xEAF2F4, transparent: true, opacity: 0.3, roughness: 0.12 })); p.position.set(L / 2, H + BH + 0.1, W / 2); g.add(p); }   // 357b: optional polycarbonate over the whole top
  const RUN = { back: [[P / 2, 0], [L - P / 2, 0], 1], left: [[0, W - P / 2], [0, P / 2], -1], right: [[L, P / 2], [L, W - P / 2], -1], front: [[L - P / 2, W], [P / 2, W], 1] };
  Object.entries(D.faces || {}).forEach(([sd, F]) => { const [A, B] = RUN[sd], y0 = F.top ? H - (H - 0.3) / 4 : 0.3; face(g, A, B, y0, H, Object.assign({ out: -1 }, F), D); });
  return { g, L, W, H, D };
}
