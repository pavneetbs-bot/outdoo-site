// outrr design studio — bar counters (295, owner): ONE bar frame (plinth, counter body, overhanging top) and every
// design's look on it from what the customer picks: the front finish (= the design's material), the top, a raised serving
// ledge (designs that have one), sink / grill cut-outs and fridge bays on the bartender's side, back storage shutters
// (open / HDHMR / HPL / steel), bar stools in front, SS foot rail, LED under the top, a back-bar bottle shelf on the wall.
// L-shaped designs get a return arm. Units: feet, y up; the customer's side faces +z, the bartender's side −z.
import * as THREE from './vendor/three/three.module.min.js';
import { studioFloor, wall as sWall, person } from './studio3d.js?v=10';

const M = {}, T = {};
const mt = (k, o) => M[k] || (M[k] = new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.75 }, o)));
const bx0 = (...a) => bx(...a), cy0 = (...a) => cy(...a);
function bx(g, w, h, d, x, y, z, m, sh = true) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = sh; b.receiveShadow = true; g.add(b); return b; }
function cy(g, r1, r2, h, x, y, z, m, seg = 18) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), m); c.position.set(x, y, z); c.castShadow = c.receiveShadow = true; g.add(c); return c; }
// a canvas texture, cached, repeating every `per` feet
function ctex(k, px, draw) { if (T[k]) return T[k]; const cv = document.createElement('canvas'); cv.width = cv.height = px; draw(cv.getContext('2d'), px); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (T[k] = t); }
function rnd(s) { let x = s; return () => (x = (x * 16807) % 2147483647) / 2147483647; }

// the front finishes — matched on the design's material name
const FRONTS = [
  [/onyx/i, 'onyx'], [/mosaic.*(emerald|green)|emerald/i, 'mosaicG'], [/smoke/i, 'mosaicS'], [/pearl|penny/i, 'penny'], [/mosaic/i, 'mosaic'],
  [/subway.*black|black.*subway/i, 'subwayB'], [/subway|tile/i, 'subway'], [/fluted.*charcoal/i, 'flutedC'], [/fluted/i, 'fluted'],
  [/louv/i, 'louver'], [/slat/i, 'slats'], [/terrazzo/i, 'terrazzo'], [/ledge stone|stone cladding/i, 'ledge'], [/pu stone|stone look/i, 'pustone'],
  [/mirror/i, 'mirror'], [/designer|inlay|brass/i, 'designer'], [/hpl|wpc|wood/i, 'wood'], [/cement board/i, 'cement'],
  [/paint|microcement|plaster/i, 'paint']];
export function frontKind(name) { for (const [re, k] of FRONTS) if (re.test(name || '')) return k; return 'paint'; }
function frontMat(k) {
  const tile = (key, bg, jc, cw, ch, pal) => ctex(key, 256, (c, n) => { const r = rnd(7); c.fillStyle = jc; c.fillRect(0, 0, n, n); for (let y = 0; y < n; y += ch) for (let x = ((y / ch) % 2 ? cw / 2 : 0) - cw; x < n; x += cw) { c.fillStyle = pal ? pal[Math.floor(r() * pal.length)] : bg; c.fillRect(x + 2, y + 2, cw - 4, ch - 4); } });
  switch (k) {
    case 'onyx': return mt('f_onyx', { map: ctex('onyx', 256, (c, n) => { const g = c.createLinearGradient(0, 0, n, n); g.addColorStop(0, '#F6E2B8'); g.addColorStop(0.5, '#E9C487'); g.addColorStop(1, '#F7E6C4'); c.fillStyle = g; c.fillRect(0, 0, n, n); const r = rnd(3); c.strokeStyle = 'rgba(150,95,40,.35)'; for (let i = 0; i < 18; i++) { c.lineWidth = 1 + r() * 3; c.beginPath(); c.moveTo(0, r() * n); c.bezierCurveTo(n * 0.3, r() * n, n * 0.6, r() * n, n, r() * n); c.stroke(); } }), emissive: 0xE9B870, emissiveIntensity: 0.35, roughness: 0.3 });
    case 'mosaic': case 'mosaicG': case 'mosaicS': { const P = { mosaic: ['#2F6F86', '#3C8DA4', '#E3E7E5', '#1F4F63', '#7FB6C4'], mosaicG: ['#1E5E45', '#2B7A57', '#14432F', '#3E9068', '#0E3324'], mosaicS: ['#3A3D42', '#55585E', '#2A2C30', '#6D7076', '#46494F'] }[k];
      return mt('f_' + k, { map: tile('t_' + k, '#fff', '#D8D4CC', 32, 32, P), roughness: 0.25, metalness: 0.05 }); }
    case 'penny': return mt('f_penny', { map: ctex('penny', 256, (c, n) => { c.fillStyle = '#CFC9BF'; c.fillRect(0, 0, n, n); for (let y = 0; y < n + 20; y += 22) for (let x = (y / 22) % 2 ? 11 : 0; x < n + 20; x += 22) { c.fillStyle = ['#F4F0E8', '#EDE6DA', '#F9F6F0'][(x + y) % 3]; c.beginPath(); c.arc(x, y, 9.5, 0, 7); c.fill(); } }), roughness: 0.2 });
    case 'subway': return mt('f_subway', { map: tile('t_sub', '#EFEDE6', '#B9B4AA', 96, 48, ['#F2F0EA', '#ECE9E1', '#F6F4EF']), roughness: 0.2 });
    case 'subwayB': return mt('f_subwayB', { map: tile('t_subB', '#222', '#B08D57', 96, 48, ['#1E1E1F', '#262628', '#1A1A1B']), roughness: 0.2 });
    case 'fluted': case 'flutedC': { const dk = k === 'flutedC'; return mt('f_' + k, { map: ctex('t_' + k, 256, (c, n) => { for (let x = 0; x < n; x += 32) { const g = c.createLinearGradient(x, 0, x + 32, 0); g.addColorStop(0, dk ? '#262422' : '#6E4A2E'); g.addColorStop(0.5, dk ? '#4A4743' : '#A87A52'); g.addColorStop(1, dk ? '#262422' : '#6E4A2E'); c.fillStyle = g; c.fillRect(x, 0, 32, n); } }), roughness: 0.55 }); }
    case 'slats': case 'louver': return mt('f_' + k, { map: ctex('t_' + k, 256, (c, n) => { c.fillStyle = '#2E2B28'; c.fillRect(0, 0, n, n); for (let x = 4; x < n; x += 32) { c.fillStyle = k === 'louver' ? '#8C6A4A' : '#9A6F48'; c.fillRect(x, 0, 22, n); } }), roughness: 0.6 });
    case 'terrazzo': return mt('f_terrazzo', { map: ctex('t_terr', 256, (c, n) => { c.fillStyle = '#E8E2D8'; c.fillRect(0, 0, n, n); const r = rnd(11); for (let i = 0; i < 420; i++) { c.fillStyle = ['#B8AFA2', '#7E766B', '#C9A37A', '#5E5A54', '#D9D2C6'][Math.floor(r() * 5)]; c.beginPath(); c.ellipse(r() * n, r() * n, 2 + r() * 7, 2 + r() * 5, r() * 3, 0, 7); c.fill(); } }), roughness: 0.35 });
    case 'ledge': return mt('f_ledge', { map: ctex('t_ledge', 256, (c, n) => { const r = rnd(5); for (let y = 0; y < n; y += 12) { let x = -r() * 40; while (x < n) { const w = 24 + r() * 60; c.fillStyle = ['#8A8279', '#9C948A', '#6F6861', '#B0A79B', '#7C756D'][Math.floor(r() * 5)]; c.fillRect(x, y, w - 2, 10); x += w; } } }), roughness: 0.95 });
    case 'pustone': return mt('f_pustone', { map: ctex('t_pus2', 256, (c, n) => blocks(c, n, n, 64, 5)), roughness: 0.9 });   // 629: beige stone blocks (was colourful patches)
    case 'mirror': return mt('f_mirror', { color: 0xC9CED3, metalness: 0.9, roughness: 0.08 });
    case 'designer': return mt('f_designer', { map: ctex('t_des', 256, (c, n) => { c.fillStyle = '#2C2A28'; c.fillRect(0, 0, n, n); c.fillStyle = '#B08D57'; for (let x = 0; x < n; x += 64) c.fillRect(x, 0, 4, n); c.fillStyle = '#3B3835'; for (let x = 10; x < n; x += 64) c.fillRect(x, 10, 48, n - 20); c.strokeStyle = '#B08D57'; c.lineWidth = 2; c.strokeRect(18, 30, 32, 60); }), roughness: 0.4, metalness: 0.15 });
    case 'wood': return mt('f_wood', { map: ctex('t_wood', 256, (c, n) => { const r = rnd(13); for (let x = 0; x < n; x += 32) { c.fillStyle = ['#8A5A36', '#94633D', '#7E5230'][Math.floor(r() * 3)]; c.fillRect(x, 0, 31, n); c.strokeStyle = 'rgba(60,35,18,.25)'; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(x + r() * 30, 0); c.lineTo(x + r() * 30, n); c.stroke(); } } }), roughness: 0.6 });
    case 'cement': return mt('f_cement', { map: ctex('t_cem', 256, (c, n) => { const r = rnd(17); c.fillStyle = '#9C9890'; c.fillRect(0, 0, n, n); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(60,58,54,${r() * 0.12})`; c.fillRect(r() * n, r() * n, 2, 2); } c.fillStyle = '#7E7A73'; c.fillRect(0, n / 2 - 1, n, 2); c.fillRect(n / 2 - 1, 0, 2, n); }), roughness: 0.9 });
    default: return mt('f_paint', { color: 0xD8CFC2, roughness: 0.85 });
  }
}
const TOPS = [[/onyx/i, () => mt('t_onyx', { color: 0xF2D7A6, emissive: 0xE7B66C, emissiveIntensity: 0.45, roughness: 0.25 })],
  [/brass/i, () => mt('t_brass', { color: 0xB08D57, metalness: 0.85, roughness: 0.3 })], [/stainless|\bss\b|steel/i, () => mt('t_ss', { color: 0xC9CBCD, metalness: 0.9, roughness: 0.28 })],
  [/teak|wood/i, () => mt('t_teak', { color: 0x8A5530, roughness: 0.5 })], [/marble|nero/i, () => mt('t_nero', { color: 0x141414, roughness: 0.12 })],
  [/quartz|sintered/i, () => mt('t_quartz', { color: 0xEDEAE4, roughness: 0.18 })], [/terrazzo/i, () => mt('t_terr', { map: frontMat('terrazzo').map, roughness: 0.3 })],
  [/kota/i, () => mt('t_kota', { color: 0x6F7F72, roughness: 0.5 })], [/microcement|cement/i, () => mt('t_mc', { color: 0xB7B0A4, roughness: 0.7 })],
  [/granite/i, () => mt('t_gran', { map: ctex('t_gran', 128, (c, n) => { const r = rnd(21); c.fillStyle = '#232323'; c.fillRect(0, 0, n, n); for (let i = 0; i < 700; i++) { c.fillStyle = ['#3A3A3A', '#555', '#111', '#6B6B6B'][Math.floor(r() * 4)]; c.fillRect(r() * n, r() * n, 1 + r() * 2, 1 + r() * 2); } }), roughness: 0.22 })]];
function topMat(name) { for (const [re, f] of TOPS) if (re.test(name || '')) return f(); return TOPS[TOPS.length - 1][1](); }
const count = s => { const m = /(\d+)\s*[×x]/.exec(s || ''); return m ? +m[1] : /^no\b/i.test(s || '') ? 0 : 0; };
const SS = () => mt('ss', { color: 0xC4C7CA, metalness: 0.9, roughness: 0.3 }), BLK = () => mt('blk', { color: 0x1A1A1A, roughness: 0.6 });

// 629 (owner 24 Dec, bar audit): each design's own front as in its photo — used while the customer keeps the design's own
// front finish (its first material). Drawn once over the whole front (feet → canvas), plus the colour of the finished ends.
const LC = { blk: '#1C1B1A', cream: '#E9DFCF', terra: '#C0643F', olive: '#8D9A6E', sage: '#A9B394', wood: '#9A6638', woodD: '#6E4626', brass: '#B08D57', char: '#2A2A2C', white: '#F1EEE7', grey: '#C9C7C2', green: '#2F6B49' };
const LOOKS = {
  'MTO-BR-ARCH': { ends: LC.blk, d(c, W, H, f) { fill(c, LC.cream, 0, 0, W, H); const n = Math.max(2, Math.round(W / f / 3)), w = W / n; for (let i = 0; i < n; i++) arch(c, LC.terra, i * w + w * 0.18, H * 0.12, w * 0.64, H * 0.88); fill(c, LC.terra, 0, 0, W, H * 0.06); } },
  'MTO-BR-BLACKSUBWAY': { ends: LC.blk, d(c, W, H, f) { tiles(c, W, H, f * 0.25, f * 0.75, ['#1D1D1E', '#232325', '#18181A'], '#3C3B39', 0, 1); fill(c, LC.brass, 0, H * 0.82, W, f * 0.08); } },
  'MTO-BR-BLOCKS': { ends: LC.blk, d(c, W, H, f) { const p = [['m', ['#C9643C', '#E08A5A', '#F0D9BF', '#B5532E']], ['s', LC.sage], ['m', ['#2F7A5A', '#3E9070', '#9FC9A9', '#1E5C40']]]; const w = W / 3; p.forEach(([k, v], i) => { if (k === 's') fill(c, v, i * w, 0, w, H); else mosaic(c, i * w, 0, w, H, f / 6, v, i * 7 + 3); }); } },
  'MTO-BR-CEMENT': { ends: LC.blk, d(c, W, H, f) { fill(c, '#D2CFC8', 0, 0, W, H); const n = Math.max(2, Math.round(W / f / 1.6)), w = W / n; c.strokeStyle = '#A8A49C'; c.lineWidth = 2; for (let i = 0; i < n; i++) { c.strokeRect(i * w + 1, 1, w - 2, H - 2); c.fillStyle = '#5A5853'; for (const yy of [0.12, 0.5, 0.88]) for (const xx of [0.1, 0.9]) { c.beginPath(); c.arc(i * w + w * xx, H * yy, 2.5, 0, 7); c.fill(); } } } },
  'MTO-BR-CHEVRON': { ends: LC.blk, d(c, W, H, f) { fill(c, '#B8703F', 0, 0, W, H); const s = f * 0.5; c.strokeStyle = '#7E4422'; c.lineWidth = s * 0.28; for (let y = -s; y < H + s; y += s * 0.75) { c.beginPath(); for (let x = 0; x <= W + s; x += s) c.lineTo(x, y + ((x / s) % 2 ? s * 0.4 : 0)); c.stroke(); } } },
  'MTO-BR-COLOURBLOCK': { ends: LC.blk, d(c, W, H) { fill(c, LC.terra, 0, 0, W * 0.3, H); fill(c, LC.cream, W * 0.3, 0, W * 0.32, H); fill(c, LC.olive, W * 0.62, 0, W * 0.38, H); } },
  'MTO-BR-DIAG': { ends: LC.blk, d(c, W, H) { fill(c, LC.blk, 0, 0, W, H); woodTri(c, W, H, LC.wood); } },
  'MTO-BR-DIAGPAINT': { ends: LC.blk, d(c, W, H) { fill(c, LC.blk, 0, 0, W, H); woodTri(c, W, H, LC.cream); } },
  'MTO-BR-EMERALD': { ends: LC.blk, d(c, W, H, f) { slatsV(c, 0, 0, W, H, f * 0.22, LC.wood, LC.woodD); diamond(c, W * 0.1, H * 0.12, W * 0.8, H * 0.76, f / 5, ['#2E7D55', '#9CCB8A', '#C7DE9F', '#1F5C3E']); fill(c, LC.brass, W * 0.1, H * 0.1, W * 0.8, 3); } },
  'MTO-BR-GREENTILE': { ends: LC.blk, d(c, W, H, f) { tiles(c, W, H, f * 0.25, f * 0.75, ['#2E6B47', '#357552', '#28603F'], '#E7E2D6', 0, 1); fill(c, LC.brass, 0, H - f * 0.1, W, f * 0.1); } },
  'MTO-BR-HERRING': { ends: LC.blk, d(c, W, H, f) { herring(c, W, H, f * 0.3, ['#F1EDE4', '#E9E3D8', '#F6F3EC'], '#CFC8BB'); } },
  'MTO-BR-LOUVER': { ends: LC.cream, d(c, W, H, f) { fill(c, LC.cream, 0, 0, W, H); slatsV(c, W * 0.3, 0, W * 0.32, H, f * 0.2, '#262422', '#111'); } },
  'MTO-BR-LOUVERMIRROR': { ends: LC.blk, d(c, W, H, f) { fill(c, LC.cream, 0, 0, W, H); for (const [a, b] of [[0.04, 0.28], [0.58, 0.82]]) slatsV(c, W * a, 0, W * (b - a), H, f * 0.2, LC.wood, LC.woodD); } },
  'MTO-BR-MIRROR': { ends: LC.blk, d(c, W, H, f) { slatsV(c, 0, 0, W, H, f * 0.25, '#2C2B2A', '#1A1918'); fill(c, '#151515', W * 0.42, 0, W * 0.16, H); } },
  'MTO-BR-MIRRORSTRIP': { ends: LC.char, d(c, W, H, f) { fill(c, LC.char, 0, 0, W, H); for (const a of [0.36, 0.56]) mirror(c, W * a, 0, f * 0.35, H); } },
  'MTO-BR-PEARL': { ends: LC.blk, d(c, W, H, f) { terr(c, 0, 0, W, H, '#ECE6DB', 9); } },
  'MTO-BR-PU-STONE': { ends: '#BDB3A3', d(c, W, H, f) { blocks(c, W, H, f, 5) } }, 'MTO-BR-DL-PU': { ends: '#C8C1B4', d(c, W, H, f) { blocks(c, W, H, f, 6) } }, 'MTO-BR-DL-POOL': { ends: '#C8C1B4', d(c, W, H, f) { blocks(c, W, H, f, 7) } },
  'MTO-BR-SLATPAINT': { ends: LC.char, d(c, W, H, f) { fill(c, LC.char, 0, 0, W, H); slatsV(c, W * 0.42, H * 0.1, W * 0.34, H * 0.8, f * 0.2, LC.wood, LC.woodD); } },
  'MTO-BR-SLATS': { ends: '#BDB3A3', d(c, W, H, f) { blocks(c, W, H, f, 8); diagSlats(c, W * 0.34, 0, W * 0.3, H, f * 0.22); } },
  'MTO-BR-SMOKE': { ends: '#E6E0D5', d(c, W, H, f) { terr(c, 0, 0, W, H, '#E6E0D5', 4); mosaic(c, W * 0.12, 0, W * 0.76, H, f / 6, ['#1E1F22', '#3A3C40', '#5A5D62', '#D8D9DB'], 5); } },
  'MTO-BR-STRIPE': { ends: LC.terra, d(c, W, H, f) { const s = f * 0.5; for (let x = 0, i = 0; x < W; x += s, i++) fill(c, i % 2 ? LC.white : LC.terra, x, 0, s, H); } },
  'MTO-BR-SUBWAY': { ends: LC.wood, d(c, W, H, f) { tiles(c, W, H, f * 0.75, f * 0.25, ['#F2F0EA', '#ECE9E1', '#F6F4EF'], '#BDB8AE', 1, 0); } },
  'MTO-BR-TERRAZZO': { ends: LC.blk, d(c, W, H, f) { const n = Math.max(2, Math.round(W / f / 2.6)), w = W / n; terr(c, 0, 0, W, H, '#ECE6DB', 2); for (let i = 0; i <= n; i++) fill(c, LC.blk, Math.min(W - f * 0.35, Math.max(0, i * w - f * 0.17)), 0, f * 0.35, H); } },
  'MTO-BR-TWOTONE': { ends: LC.cream, d(c, W, H) { fill(c, LC.terra, 0, 0, W * 0.26, H); fill(c, LC.sage, W * 0.26, 0, W * 0.06, H); fill(c, LC.cream, W * 0.32, 0, W * 0.68, H); } },
  'MTO-BR-ONYXBOX': { ends: LC.blk, d(c, W, H, f) { slatsV(c, 0, 0, W, H, f * 0.18, '#232220', '#111'); const g = c.createLinearGradient(0, 0, W * 0.25, H); g.addColorStop(0, '#F7E3B5'); g.addColorStop(1, '#E7B970'); c.fillStyle = g; c.fillRect(0, 0, W * 0.25, H); } },
};
function fill(c, col, x, y, w, h) { c.fillStyle = col; c.fillRect(x, y, w, h); }
function arch(c, col, x, y, w, h) { const b = y + h, t = y + w / 2; c.fillStyle = col; c.beginPath(); c.moveTo(x, b); c.lineTo(x, t); c.arc(x + w / 2, t, w / 2, Math.PI, 0); c.lineTo(x + w, b); c.closePath(); c.fill(); }   // round top, standing on the floor
function tiles(c, W, H, tw, th, pal, jc, horiz, stagger) { const r = rnd(5); fill(c, jc, 0, 0, W, H); for (let y = 0, j = 0; y < H; y += th, j++) for (let x = (stagger && !horiz ? 0 : (j % 2 ? -tw / 2 : 0)); x < W; x += tw) { c.fillStyle = pal[Math.floor(r() * pal.length)]; const oy = stagger && !horiz && (Math.round(x / tw) % 2) ? th / 2 : 0; c.fillRect(x + 1.5, y + 1.5 - oy, tw - 3, th - 3); if (oy) c.fillRect(x + 1.5, y + th - oy + 1.5, tw - 3, th - 3); } }
function mosaic(c, x0, y0, w, h, s, pal, seed) { const r = rnd(seed || 3); fill(c, '#D9D4CA', x0, y0, w, h); for (let y = y0; y < y0 + h; y += s) for (let x = x0; x < x0 + w; x += s) { c.fillStyle = pal[Math.floor(r() * pal.length)]; c.fillRect(x + 1, y + 1, Math.min(s, x0 + w - x) - 2, Math.min(s, y0 + h - y) - 2); } }
function diamond(c, x0, y0, w, h, s, pal) { mosaic(c, x0, y0, w, h, s / 2, [pal[0], pal[3]], 4); c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip(); for (let y = y0 - s; y < y0 + h + s; y += s * 1.4) for (let x = x0 - s; x < x0 + w + s; x += s * 1.4) { c.fillStyle = pal[1]; c.beginPath(); c.moveTo(x, y - s * 0.6); c.lineTo(x + s * 0.6, y); c.lineTo(x, y + s * 0.6); c.lineTo(x - s * 0.6, y); c.fill(); c.fillStyle = pal[2]; c.fillRect(x - s * 0.15, y - s * 0.15, s * 0.3, s * 0.3); } c.restore(); }
function slatsV(c, x0, y0, w, h, s, a, b) { fill(c, b, x0, y0, w, h); for (let x = x0 + s * 0.12; x < x0 + w - s * 0.3; x += s) fill(c, a, x, y0, s * 0.72, h); }
function diagSlats(c, x0, y0, w, h, s) { fill(c, '#2A2420', x0, y0, w, h); c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip(); c.strokeStyle = LC.wood; c.lineWidth = s * 0.6; for (let x = x0 - h; x < x0 + w + h; x += s) { c.beginPath(); c.moveTo(x, y0 + h); c.lineTo(x + h, y0); c.stroke(); } c.restore(); }
function woodTri(c, W, H, col) { c.fillStyle = col; c.beginPath(); c.moveTo(W * 0.35, H); c.lineTo(W, 0); c.lineTo(W, H); c.closePath(); c.fill(); if (col === LC.wood) { c.strokeStyle = 'rgba(70,40,20,.35)'; c.lineWidth = 2; for (let x = W * 0.4; x < W; x += 9) { c.beginPath(); c.moveTo(x, H); c.lineTo(x, H - (x - W * 0.35) / (W * 0.65) * H); c.stroke(); } } }
function herring(c, W, H, s, pal, jc) { const r = rnd(8); fill(c, jc, 0, 0, W, H); for (let y = -s * 2; y < H + s * 2; y += s) for (let x = -s * 2, k = 0; x < W + s * 2; x += s, k++) { c.save(); c.translate(x, y + (k % 2) * s / 2); c.rotate(k % 2 ? Math.PI / 4 : -Math.PI / 4); c.fillStyle = pal[Math.floor(r() * pal.length)]; c.fillRect(-s * 0.7, -s * 0.17, s * 1.4 - 2, s * 0.34 - 2); c.restore(); } }
function mirror(c, x, y, w, h) { const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#9EA5AB'); g.addColorStop(0.5, '#E8ECEF'); g.addColorStop(1, '#8E959B'); c.fillStyle = g; c.fillRect(x, y, w, h); }
function terr(c, x0, y0, w, h, bg, seed) { const r = rnd(seed); fill(c, bg, x0, y0, w, h); for (let i = 0; i < w * h / 90; i++) { c.fillStyle = ['#B8AFA2', '#7E766B', '#C9A37A', '#5E5A54', '#9A8F80', '#3E3B37'][Math.floor(r() * 6)]; c.beginPath(); c.ellipse(x0 + r() * w, y0 + r() * h, 1.5 + r() * 4.5, 1.2 + r() * 3, r() * 3, 0, 7); c.fill(); } }
function blocks(c, W, H, f, seed) { const r = rnd(seed); fill(c, '#9F978A', 0, 0, W, H); const bh = H / 3; for (let y = 0, j = 0; y < H; y += bh, j++) for (let x = j % 2 ? -f * 0.9 : 0; x < W; x += f * 1.8) { const t = 190 + r() * 30 | 0; c.fillStyle = `rgb(${t},${t - 6},${t - 16})`; c.fillRect(x + 2, y + 2, f * 1.8 - 4, bh - 4); for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(110,100,85,${r() * 0.18})`; c.fillRect(x + r() * f * 1.8, y + r() * bh, 2 + r() * 6, 1 + r() * 3); } } }
function lookMat(sku, L, H) { const lk = LOOKS[sku]; if (!lk) return null; const k = 'lk_' + sku + '_' + L.toFixed(2) + '_' + H.toFixed(2); if (M[k]) return M[k];
  const f = Math.max(24, Math.min(64, Math.floor(2048 / L))), cv = document.createElement('canvas'); cv.width = Math.max(64, Math.round(L * f)); cv.height = Math.max(32, Math.round(H * f));
  const c = cv.getContext('2d'); lk.d(c, cv.width, cv.height, f);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (M[k] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })); }
const lookEnds = sku => LOOKS[sku] ? mt('le_' + sku, { color: LOOKS[sku].ends, roughness: 0.7 }) : null;

// one straight run of counter, `L` long, centred on x = 0, customer side +z. spec = the picks.
function run(g, L, D, sp, ends) {
  const H = sp.ledge ? 3 : 3.4, lkm = sp.look && lookMat(sp.look, L, H - 0.47), fm = lkm || frontMat(sp.front), tm = topMat(sp.top), lm = topMat(sp.ledgeTop || sp.top), body = mt('body', { color: 0x3A3836, roughness: 0.8 });
  bx(g, L - 0.3, 0.35, D - 0.4, 0, 0.175, -0.05, BLK());                                   // toe kick, set back
  const f = bx(g, L, H - 0.35 - 0.12, 0.12, 0, 0.35 + (H - 0.47) / 2, D / 2 - 0.06, fm);      // the front face
  if (fm.map && !lkm) { fm.map.repeat.set(L / 2, (H - 0.47) / 2); }
  if (ends.hollow) bx(g, L - 0.01, 0.06, D - 0.25, 0, 0.38, -0.06, body);                         // 429: open storage — the carcass is hollow (bottom board only; shelves + dividers come from barModel)
  else bx(g, L - 0.01, H - 0.47, D - 0.25, 0, 0.35 + (H - 0.47) / 2, -0.06, body);                      // the carcass
  // finished ends just outside the body (they used to share faces with the front + carcass — flickered)
  // their texture repeats by the end's own size (the front's repeat squeezed it into dense dark stripes that shimmered)
  let em = fm; if (lkm) em = lookEnds(sp.look); else if (fm.map) { em = M['e_' + fm.uuid] || (M['e_' + fm.uuid] = fm.clone()); em.map = T['e_' + fm.uuid] || (T['e_' + fm.uuid] = fm.map.clone()); em.map.needsUpdate = true; em.map.repeat.set(D / 2, (H - 0.47) / 2); }
  if (sp.ledge && /onyx/i.test(sp.ledgeTop || '')) em = tm;   // 430 (owner): onyx only on the serving top + the customer's front face — ends are granite like the counter
  if (ends.l) bx(g, 0.12, H - 0.47, D, -L / 2 - 0.062, 0.35 + (H - 0.47) / 2, 0, em);
  if (ends.r) bx(g, 0.12, H - 0.47, D, L / 2 + 0.062, 0.35 + (H - 0.47) / 2, 0, em);
  const ov = sp.ledge ? 0.15 : 0.75; bx(g, L + 0.3, 0.12, D + ov, 0, H - 0.06, ov / 2, tm);   // the top, overhanging the front
  if (sp.ledge) {                                                                               // a raised serving ledge on the customer's side
    const onx = /onyx/i.test(sp.ledgeTop || '');
    if (onx) {   // 428 / 429 (owner): no brackets — MS posts inside the upstand carry a 20 × 20 frame that runs 6″ out (cantilever); 20 mm onyx on 10 mm toughened glass, lit by a 12 mm edge-lit LED panel (even light, no dark patches); underside closed by a plain black sheet (no LED, 435); ~2½″ black steel edge on the front + ends
      const F = D / 2, zb = F - 0.375, zf = F + 0.625, dz = zf - zb, zc = (zb + zf) / 2, W = L + 0.1, st = mt('blksteel', { color: 0x1A1A1A, metalness: 0.55, roughness: 0.4 }), gl = mt('ledgeglass', { color: 0xBFD3CF, roughness: 0.15, transparent: true, opacity: 0.6 }), lp = mt('ledpanel', { color: 0xFFF3DC, emissive: 0xFFE1A8, emissiveIntensity: 0.6 });
      bx(g, L, 0.44, 0.28, 0, H + 0.22, F - 0.16, tm); bx(g, L, 0.44, 0.02, 0, H + 0.22, F - 0.01, fm);   // 430: the upstand = granite (bartender side) with an onyx skin only on the customer's face
      bx(g, W - 0.04, 0.01, dz - 0.02, 0, H + 0.445, zc - 0.01, st);                            // underside sheet
      bx(g, W - 0.04, 0.066, dz - 0.02, 0, H + 0.483, zc - 0.01, st);                           // 20 × 20 MS frame (as one box; the inside is hidden)
      bx(g, W - 0.04, 0.04, dz - 0.02, 0, H + 0.531, zc - 0.01, lp);                            // 12 mm LED light panel
      bx(g, W - 0.04, 0.033, dz - 0.02, 0, H + 0.5675, zc - 0.01, gl);                          // 10 mm toughened glass
      bx(g, W - 0.04, 0.066, dz - 0.02, 0, H + 0.617, zc - 0.01, lm);                           // 20 mm onyx
      bx(g, W, 0.21, 0.02, 0, H + 0.545, zf - 0.01, st);                                        // steel edge — front
      bx(g, 0.02, 0.21, dz, -W / 2 + 0.01, H + 0.545, zc, st); bx(g, 0.02, 0.21, dz, W / 2 - 0.01, H + 0.545, zc, st);
      // 435 (owner 24 Dec): no LED profile under the ledge — the onyx front has its own light; plain black underside
    } else {
      bx(g, L, 0.55, 0.3, 0, H + 0.27, D / 2 - 0.15, lkm ? lookEnds(sp.look) : fm);
      bx(g, L + 0.1, 0.1, 1, 0, H + 0.6, D / 2 + 0.125, lm)   /* 436: 12″ */;
    }
  }
  const topY = sp.ledge ? H + 0.65 : H;
  if (sp.led) { const s = new THREE.Mesh(new THREE.BoxGeometry(L - 0.2, 0.03, 0.03), mt('led', { color: 0xFFD9A0, emissive: 0xFFC27A, emissiveIntensity: 1.4 })); s.position.set(0, (sp.ledge ? (/onyx/i.test(sp.ledgeTop || '') ? H + 0.425 : H + 0.5) : H - 0.14), D / 2 + (sp.ledge ? (/onyx/i.test(sp.ledgeTop || '') ? 0.4 : 0.55) : 0.7)); g.add(s); }
  if (sp.rail) { const r = cy(g, 0.05, 0.05, L - 0.6, 0, 0.75, D / 2 + 0.5, SS(), 10); r.rotation.z = Math.PI / 2; for (let x = -L / 2 + 0.6; x <= L / 2 - 0.5; x += Math.max(2, (L - 1.2) / Math.max(1, Math.round((L - 1.2) / 3)))) { bx(g, 0.06, 0.06, 0.5, x, 0.75, D / 2 + 0.25, SS()); } }
  return { H, topY };
}

// the whole bar for a spec: { L, D, front, top, ledgeTop, ledge, lshape, sinks, grills, fridges, stools, storage, led, rail, shelf }
export function barModel(sp) {
  const g = new THREE.Group(), D = sp.D || 2, A = sp.lshape ? Math.max(3, Math.min(sp.L * 0.38, sp.L - 4)) : 0, L = sp.L - A;
  const main = new THREE.Group(); g.add(main); const R = run(main, L, D, sp, { l: true, r: !A, hollow: sp.storage === 'open' });
  if (A) { const ret = new THREE.Group(); ret.rotation.y = Math.PI / 2; ret.position.set(L / 2 - D / 2, 0, -A / 2 - D / 2 + 0.06); g.add(ret); run(ret, A, D, sp, { l: true, r: false }); }
  // the bartender's side (−z): sinks + grills cut into the top, fridge bays + storage under it
  const back = -D / 2, wy = R.H, prep = sp.ledge ? R.H : R.H;
  const FX = sp.flip ? -1 : 1, bx = (g9, w, h, d, x9, ...r9) => bx0(g9, w, h, d, x9 * FX, ...r9), cy = (g9, a, b, h, x9, ...r9) => cy0(g9, a, b, h, x9 * FX, ...r9);   // 442: the sink end picked on the other side — sinks, grills, fridge bays and sockets swap ends
  let x = -L / 2 + 1.1;
  const sinkX = [];   // 429: the bays under a sink stay empty (pipes + waste trap)
  for (let i = 0; i < sp.sinks; i++) { sinkX.push([x - 0.25, x + 1.25]); bx(main, 1.5, 0.02, 1.1, x + 0.5, wy + 0.005, back + 0.75, mt('sinkb', { color: 0x8E9296, metalness: 0.8, roughness: 0.35 })); bx(main, 1.3, 0.03, 0.9, x + 0.5, wy + 0.01, back + 0.75, mt('sinkd', { color: 0x4C5054, metalness: 0.7, roughness: 0.4 }));
    const t = cy(main, 0.04, 0.04, 0.9, x + 0.5, wy + 0.45, back + 1.45, SS(), 10); const sp2 = cy(main, 0.035, 0.035, 0.5, x + 0.5, wy + 0.88, back + 1.23, SS(), 10); sp2.rotation.x = Math.PI / 2; x += 1.9; }
  for (let i = 0; i < sp.grills; i++) { bx(main, 1.9, 0.03, 1.3, x + 0.8, wy + 0.01, back + 0.8, SS()); bx(main, 1.6, 0.04, 1.0, x + 0.8, wy + 0.02, back + 0.8, BLK()); for (let k = 0; k < 4; k++) bx(main, 1.5, 0.05, 0.05, x + 0.8, wy + 0.05, back + 0.45 + k * 0.23, mt('grate', { color: 0x2A2A2A, metalness: 0.6, roughness: 0.5 })); x += 2.2; }
  const ch = R.H - 0.47 - 0.15;                                                                  // under-counter height
  let ux = -L / 2 + 0.25; const ue = L / 2 - 0.25;
  for (let i = 0; i < sp.fridges && ux + 2 <= ue; i++) { bx(main, 1.9, ch, 0.06, ux + 0.95, 0.35 + 0.08 + ch / 2, back - 0.03, SS()); for (let k = 0; k < 5; k++) bx(main, 1.5, 0.04, 0.02, ux + 0.95, 0.55 + k * 0.12, back - 0.07, BLK()); bx(main, 0.06, ch * 0.5, 0.06, ux + 1.75, 0.35 + ch * 0.55, back - 0.09, BLK()); ux += 2.05; }
  const chm = mt('sh_char', { color: 0x2A2A2C, roughness: 0.9, metalness: 0 }), sm = { hdhmr: chm, hpl: chm, steel: SS() }[sp.storage];   // 431: shutters charcoal black matte (owner 24 Dec)
  while (ux + 1.4 <= ue) { const w = Math.min(2, ue - ux);
    if (sm) { bx(main, w - 0.04, ch, 0.06, ux + w / 2, 0.35 + 0.08 + ch / 2, back - 0.03, sm); bx(main, 0.05, 0.5, 0.05, ux + w - 0.2, 0.35 + ch * 0.6, back - 0.08, sp.storage === 'steel' ? BLK() : SS()); }
    else { const sh = mt('shelf', { color: 0x6A645D, roughness: 0.7 }), us = sinkX.some(([a, b]) => ux < b && ux + w > a); bx(main, w - 0.04, ch, 0.02, ux + w / 2, 0.35 + 0.08 + ch / 2, D / 2 - 0.2, mt('cav', { color: 0x3A3632 }));   // open shelves: two shelves + a divider (no middle shelf under a sink — its trap + pipes are there)
      if (us) { const pv = mt('pvc', { color: 0xD8D6D0, roughness: 0.5 }); for (const [a, b] of sinkX) if (ux < b && ux + w > a) { const cx = Math.max(ux + 0.3, Math.min(ux + w - 0.3, (a + b) / 2)); cy(main, 0.06, 0.06, ch - 0.25, cx, 0.45 + (ch - 0.25) / 2 + 0.1, -0.2, pv, 12); cy(main, 0.1, 0.1, 0.25, cx, R.H - 0.55, -0.2, pv, 12); } }
      else bx(main, w - 0.1, 0.06, D - 0.45, ux + w / 2, 0.35 + ch * 0.5, -0.05, sh);
      bx(main, w - 0.1, 0.06, D - 0.45, ux + w / 2, 0.45, -0.05, sh); bx(main, 0.06, ch, D - 0.45, ux + w - 0.03, 0.35 + 0.08 + ch / 2, -0.05, sh); }
    ux += w; }
  // 425: sockets on the bartender side, under the top (white modular plates, 16 A ones a little bigger)
  { const n = (sp.s16 || 0) + (sp.s6 || 0); for (let i = 0; i < n; i++) { const big = i < (sp.s16 || 0), sx = L / 2 - 0.6 - i * 0.7;
    bx(main, big ? 0.42 : 0.32, big ? 0.32 : 0.26, 0.03, sx, R.H - 0.5, back - 0.14, mt('sock', { color: 0xF4F2EE, roughness: 0.4 }), false);
    bx(main, 0.08, 0.08, 0.02, sx, R.H - 0.5, back - 0.16, mt('sockh', { color: 0x2A2A2A }), false); } }
  // bar stools in front, along the main run
  if (sp.stools > 0) { const n = sp.stools, gap = Math.max(1.55, Math.min(2.3, (L - 0.8) / n)), sy = sp.ledge ? 2.55 + 0.6 : 2.55, cs = mt('stseat', { color: 0x3B2A20, roughness: 0.6 }), fr = mt('stfr', { color: 0x1E1E1E, metalness: 0.4, roughness: 0.5 });
    for (let i = 0; i < n; i++) { const s = new THREE.Group(); s.position.set(-((n - 1) * gap) / 2 + i * gap, 0, D / 2 + 1.25); g.add(s);
      cy(s, 0.62, 0.6, 0.14, 0, sy, 0, cs); cy(s, 0.07, 0.07, sy - 0.1, 0, sy / 2, 0, fr, 8); cy(s, 0.55, 0.6, 0.05, 0, 0.03, 0, fr); const r = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.03, 6, 20), fr); r.rotation.x = Math.PI / 2; r.position.y = sy * 0.36; s.add(r);
    } }
  return { g, L, A, D, H: R.topY };
}

// the studio: grey tiles, a 9 ft wall 3 ft behind the bar (the bartender's space), a back-bar shelf on it when picked, a person in front
export function barStudio(sp) {
  const S = new THREE.Group(), B = barModel(sp); S.add(B.g);
  const D = B.D, wz = -D / 2 - 3 - 0.375, W = B.L + 8;
  const bk = sp.view === 'back';
  // owner 23 Dec: no wall behind any bar design; a back-bar shelf (add-on) stands as its own unit
  if (sp.shelf && !bk) { const sw = Math.min(B.L, W - 1); bx(S, sw + 0.3, 5.2, 0.15, 0, 3.6 + 2.6, wz + 0.3, mt('shbk', { color: 0x4A3220, roughness: 0.7 })); bx(S, sw + 0.3, 3.6, 0.6, 0, 1.8, wz + 0.6, mt('shbs', { color: 0x3A2A1C, roughness: 0.7 }));
    const wood = mt('shw', { color: 0x5A3B24, roughness: 0.6 }), bot = [0x2F5D3A, 0x6B2E1F, 0xC9A45C, 0x1F3B5A, 0x8C8C8C];
    for (let k = 0; k < 3; k++) { const y = 4.2 + k * 1.3; bx(S, sw, 0.1, 0.8, 0, y, wz + 0.8, wood); const led = new THREE.Mesh(new THREE.BoxGeometry(sw - 0.2, 0.02, 0.02), mt('led', { color: 0xFFD9A0, emissive: 0xFFC27A, emissiveIntensity: 1.4 })); led.position.set(0, y - 0.06, wz + 1.1); S.add(led);
      for (let x = -sw / 2 + 0.35; x < sw / 2 - 0.2; x += 0.42) { const c = bot[Math.floor(Math.abs(Math.sin(x * 7 + k)) * bot.length)]; cy(S, 0.12, 0.13, 0.75, x, y + 0.42, wz + 0.75, mt('bt' + c, { color: c, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.88 }), 10); cy(S, 0.04, 0.05, 0.22, x, y + 0.9, wz + 0.75, mt('bt' + c, { color: c }), 8); } } }
  const fz0 = wz - 0.4, fz1 = D / 2 + 9;
  studioFloor(S, -W / 2 - 2, fz0, W + 4, fz1 - fz0);
  person(S, B.L / 2 + 2.2, D / 2 + 2.6, -0.6);
  return { g: S, L: B.L, D, H: B.H, span: Math.max(B.L + 6, 14) };
}

// the spec from a design + the customer's picks (mto = the design's price list, o = the picks)
export function barSpec(sku, m, o) {
  const gp = Object.assign({}, o.groups || {}), ad = o.addons || [], has = re => ad.some(a => re.test(a));
  const mats = (m.materials || []).filter(x => x && x.name), mat = mats.find(x => x.name === o.material) || mats[0] || {};
  const gname = re => Object.keys(gp).find(k => re.test(k));
  const first = re => { const gr = (m.groups || []).find(x => re.test(x.name)); return gr && gr.options && gr.options[0] ? gr.options[0].name : ''; };
  const pick = re => gp[gname(re)] || first(re);
  const st = pick(/storage/i);
  return {
    L: Math.max(3, +o.l || +(m.min_size) || 6), D: 2, front: frontKind(mat.name), look: LOOKS[sku] && mat === mats[0] ? sku : null, top: pick(/^top$/i), ledgeTop: pick(/serving ledge/i),
    ledge: (m.groups || []).some(x => /serving ledge/i.test(x.name)), lshape: /-L$/.test(sku || ''),
    sinks: count(pick(/sink/i)), grills: count(pick(/grill|burner/i)), fridges: count(pick(/fridge|cooler/i)), stools: count(pick(/stool/i)),
    storage: /hdhmr/i.test(st) ? 'hdhmr' : /hpl/i.test(st) ? 'hpl' : /steel|ss\b/i.test(st) ? 'steel' : 'open',
    s16: count(pick(/16 a/i)), s6: count(pick(/6 a/i)), flip: ((o.pts || {}).wt === 'l') && count(pick(/sink/i)) > 0, led: has(/LED strip/i), rail: has(/foot rail/i), shelf: has(/back bar|bottle shelf/i) };
}
