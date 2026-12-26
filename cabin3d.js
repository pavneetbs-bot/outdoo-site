// outrr "Customise your cabin" — 3D model of the layout (three.js). Views: 3D, roof off, top, elevations, inside, 360.
// Tap a wall panel or a room to change it, drag rooms / partitions to move them (they snap to walls, corners and each other).
// Furniture (for ideas only) and day / evening lighting for the inside and 360 views.
// One renderer is kept and moved into the builder each time it redraws; the scene is rebuilt only when the layout changes.
import * as THREE from './vendor/three/three.module.min.js';
import { Reflector } from './vendor/three/Reflector.js';
import { OrbitControls } from './vendor/three/OrbitControls.js';
import { RoomEnvironment } from './vendor/three/RoomEnvironment.js';
import { studioFloor, wall as sWall, person } from './studio3d.js?v=10';
import { rboxGeo, skyEnv, fxInit, fxRender, fxSize, fxNight, nightTone, nightLights, dressTick, snappy, eveOn, eveOff, LITE } from './real3d.js?v=10';   // 375: the planner's realism in the cabin studio too   // 283: the design studio setting

const SIDES = ['front', 'right', 'back', 'left'];
let R = null;   // { renderer, scene, cam, ortho, controls, key, view, group, L, W, H, raf, el }

const M = {};
function mat(name) {
  if (M[name]) return M[name];
  const S = (o) => new THREE.MeshStandardMaterial(o);
  const t = {
    puf: S({ color: 0xF2F0EB, roughness: 0.85 }), pufIn: S({ color: 0xF7F5F0, roughness: 0.9 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xBFDCE6, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }),
    frost: new THREE.MeshPhysicalMaterial({ color: 0xE3ECEF, roughness: 0.6, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }),
    deck: S({ color: 0x5A564F, roughness: 0.9 }), floor: S({ color: 0xC9B79C, roughness: 0.7 }), ground: S({ color: 0xDCD5C6, roughness: 1 }),
    roofPuf: S({ color: 0xE4E1DA, roughness: 0.8 }), roofSheet: S({ color: 0x8F908E, roughness: 0.5, metalness: 0.3 }), roofMetal: S({ color: 0xA9AAA6, roughness: 0.5, metalness: 0.4 }),
    roofGlass: new THREE.MeshPhysicalMaterial({ color: 0xBFDCE6, roughness: 0.05, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }),
    poly: new THREE.MeshPhysicalMaterial({ color: 0xF4F6F2, roughness: 0.4, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }),
    hpl: S({ color: 0x9C7650, roughness: 0.6 }), wood: S({ color: 0x8B5A2B, roughness: 0.6 }), gutter: S({ color: 0xC4C8CC, roughness: 0.35, metalness: 0.35 }),
    light: S({ color: 0xFFF0DC, emissive: 0xFFCB8C, emissiveIntensity: 1.6 }), cement: S({ color: 0xB3AFA8, roughness: 0.95 }), wpc: S({ color: 0x7A5537, roughness: 0.7 }), ceiling: S({ color: 0xFBFAF7, roughness: 0.9 }),
    white: S({ color: 0xFFFFFF, roughness: 0.3 }), grass: S({ color: 0x8FA86A, roughness: 1 }), pave: S({ color: 0xCFC6B6, roughness: 0.95 }), leaf: S({ color: 0x4F7A3A, roughness: 0.9 }), leaf2: S({ color: 0x6B8F4A, roughness: 0.9 }), bark: S({ color: 0x6B4A2F, roughness: 1 }),
    hit: new THREE.MeshBasicMaterial({ visible: false }), sel: new THREE.MeshBasicMaterial({ color: 0xC26445, transparent: true, opacity: 0.28, depthWrite: false }),
    fab: S({ color: 0xBFAF96, roughness: 0.95 }), fab2: S({ color: 0x55634A, roughness: 0.95 }), terra: S({ color: 0xC26445, roughness: 0.9 }), oak: S({ color: 0x9A6B43, roughness: 0.6 }), blk: S({ color: 0x2B2B2B, roughness: 0.5 }),
    rug: S({ color: 0xD9CCB4, roughness: 1 }), linen: S({ color: 0xF4F1EA, roughness: 0.9 }), desk: S({ color: 0xEDEAE4, roughness: 0.5 }), screen: S({ color: 0x15171A, roughness: 0.2 }), pot: S({ color: 0xC9B8A0, roughness: 0.9 }),
    lamp: S({ color: 0xFFF3D6, emissive: 0xFFD99A, emissiveIntensity: 0.6 }), counter: S({ color: 0x6E6A63, roughness: 0.5 }), steel: S({ color: 0xBFC3C7, roughness: 0.3, metalness: 0.8 }),
  };
  return (M[name] = t[name] || S({ color: name }));
}
function floorTex(kind, L, W) {   // 188: planks / vinyl look, drawn once
  if (kind === 'tiles' || kind === 'granite') return stoneFloor(kind, L, W);   /* 502 */
  const key = 'fl_' + kind; if (M[key]) return M[key];
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const x = cv.getContext('2d');
  if (kind === 'wood') { const cs = ['#A87A4E', '#9C6E43', '#B3865A', '#94673F']; for (let r = 0; r < 8; r++) { let px = -((r * 53) % 256); while (px < 256) { const w = 120 + ((r * 31 + px) % 60); x.fillStyle = cs[(r + Math.abs(px)) % 4]; x.fillRect(px, r * 32, w, 32); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(px + w - 2, r * 32, 2, 32); px += w; } x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(0, r * 32 + 31, 256, 1.5); } }
  else if (kind === 'vinyl') { const cs = ['#C9A57E', '#BE9970', '#D2AF88', '#C49E75']; for (let r = 0; r < 8; r++) { let px = -((r * 71) % 256); while (px < 256) { const w = 150 + ((r * 37 + px) % 70); x.fillStyle = cs[(r * 3 + Math.abs(px)) % 4]; x.fillRect(px, r * 32, w, 32); x.fillStyle = 'rgba(80,50,20,.10)'; for (let k = 0; k < 4; k++) x.fillRect(px + 8, r * 32 + 6 + k * 6, w - 16, 1); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(px, r * 32, 1.5, 32); px += w; } x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(0, r * 32 + 31, 256, 1.5); } }   /* 365 (owner): vinyl = wood-look planks */
  else { x.fillStyle = '#D6CDBF'; x.fillRect(0, 0, 256, 256); x.strokeStyle = 'rgba(0,0,0,.12)'; x.lineWidth = 2; for (let i = 0; i <= 256; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(256, i); x.stroke(); } }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4);
  return (M[key] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 }));
}
/* 502 (owner): tiles = 2 × 2 ft vitrified tiles with grout joints, granite = polished 2 × 4 ft slabs with grain — sized in feet on the cabin floor */
function stoneFloor(kind, L, W) { const rx = Math.max(1, (+L || 12) / 4), rz = Math.max(1, (+W || 10) / 4), key = 'fl_' + kind + '_' + rx.toFixed(2) + '_' + rz.toFixed(2); if (M[key]) return M[key];
  let base = M['flc_' + kind];
  if (!base) { const cv = document.createElement('canvas'); cv.width = cv.height = 512; const x = cv.getContext('2d'); let sd = kind === 'tiles' ? 7 : 13; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    if (kind === 'tiles') { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const v = 222 + Math.round(rnd() * 10); x.fillStyle = `rgb(${v},${v - 4},${v - 10})`; x.fillRect(i * 256, j * 256, 256, 256); for (let k = 0; k < 900; k++) { const a = rnd() * 0.06; x.fillStyle = `rgba(120,110,95,${a})`; x.fillRect(i * 256 + rnd() * 256, j * 256 + rnd() * 256, 2 + rnd() * 3, 2 + rnd() * 3); } }
      x.fillStyle = '#B9B0A3'; for (let i = 0; i <= 2; i++) { x.fillRect(i * 256 - 2, 0, 4, 512); x.fillRect(0, i * 256 - 2, 512, 4); } }
    else { x.fillStyle = '#2A2826'; x.fillRect(0, 0, 512, 512); for (let k = 0; k < 9000; k++) { const c = rnd(); x.fillStyle = c < 0.55 ? 'rgba(15,14,13,.8)' : c < 0.85 ? 'rgba(95,90,84,.7)' : c < 0.96 ? 'rgba(150,140,128,.7)' : 'rgba(120,60,40,.6)'; x.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 3, 1 + rnd() * 3); }
      x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(0, 254, 512, 3); x.fillRect(254, 0, 3, 256); x.fillRect(510, 0, 2, 512); x.fillRect(0, 510, 512, 2); x.fillRect(126, 256, 3, 256); }   /* 2 × 4 slabs, staggered */
    base = M['flc_' + kind] = cv; }
  const t = new THREE.CanvasTexture(base); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, rz); t.anisotropy = 4;
  return (M[key] = new THREE.MeshStandardMaterial({ map: t, roughness: kind === 'granite' ? 0.22 : 0.35, metalness: kind === 'granite' ? 0.1 : 0 }));
}
function frameMat(lay) { const f = (lay.frame || '').toLowerCase(); return mat(/grey/.test(f) ? 0x8A8A8A : /white/.test(f) ? 0xE8E8E8 : /wood/.test(f) ? 0x8B5A2B : 0x2B2B2B); }
const FIX = { wc: [1.3, 2.2], sink: [1.8, 1.5] };   // 358: same as mto.js CB_FIX / cbFixes / cbFixAt
function fixAt(k, x, y, w, d, t, f) { const F = FIX[k]; if (!f) { const ds = { b: y, f: d - y, l: x, r: w - x }; f = 'b'; for (const s2 in ds) if (ds[s2] < ds[f]) f = s2; }
  const hz = f === 'b' || f === 'f', fw = hz ? F[0] : F[1], fd = hz ? F[1] : F[0];
  if (f === 'b') y = t + fd / 2; else if (f === 'f') y = d - t - fd / 2; else if (f === 'l') x = t + fw / 2; else x = w - t - fw / 2;
  return { k, x: Math.max(t + fw / 2, Math.min(w - t - fw / 2, x)), y: Math.max(t + fd / 2, Math.min(d - t - fd / 2, y)), f }; }
function fixesOf(p, w, d, t) { const fx = p.fx || {}; return ['wc', 'sink'].map((k, j) => { const q = fx[k] || { f: 'b', x: j ? w - 0.25 - FIX[k][0] / 2 : 0.25 + FIX[k][0] / 2, y: 0 }; return fixAt(k, +q.x, +q.y || 0, w, d, t, q.f); }); }
function cer() { return M.cer || (M.cer = new THREE.MeshPhysicalMaterial({ color: 0xFBFBF9, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08 })); }
function wc3() {   // back on -z, faces +z; 1.3 wide × 2.2 deep
  const g = new THREE.Group(), C = cer();
  box(g, 1.25, 1.35, 0.5, 0, 2.05, -0.85, C);   // cistern
  box(g, 1.3, 0.06, 0.55, 0, 2.75, -0.85, C); box(g, 0.34, 0.03, 0.18, 0, 2.79, -0.85, mat('steel'));   // lid + flush button
  const bw = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.36, 1.25, 28), C); bw.scale.set(1, 1, 1.35); bw.position.set(0, 0.62, 0.1); bw.castShadow = true; g.add(bw);
  const st = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.07, 10, 30), mat('white')); st.rotation.x = Math.PI / 2; st.scale.set(1, 1.35, 1); st.position.set(0, 1.3, 0.1); g.add(st);
  const ld = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 28), mat('white')); ld.scale.set(1, 1, 1.35); ld.position.set(0, 1.36, 0.1); g.add(ld);
  box(g, 0.75, 0.55, 0.5, 0, 1.0, -0.45, C);   // neck into the cistern
  return g; }
function basin3() {   // vanity + basin + tap + mirror, back on -z; 1.8 × 1.5
  const g = new THREE.Group(), C = cer(), V = M.van || (M.van = new THREE.MeshStandardMaterial({ color: 0x8A6A4C, roughness: 0.6 }));
  box(g, 1.8, 2.3, 1.45, 0, 1.35, 0, V); box(g, 1.7, 0.12, 1.3, 0, 0.13, 0.02, mat(0x3A3631));   // cabinet on a kick
  box(g, 0.02, 1.7, 0.02, 0, 1.35, 0.73, mat(0x3A3631)); box(g, 0.5, 0.05, 0.05, -0.3, 2.2, 0.74, mat('steel')); box(g, 0.5, 0.05, 0.05, 0.3, 2.2, 0.74, mat('steel'));   // two doors + handles
  box(g, 1.84, 0.12, 1.5, 0, 2.56, 0, mat(0x2F2F2F));   // top
  const bs = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.5, 0.42, 30, 1, true), C); bs.scale.set(1, 1, 0.82); bs.position.set(0, 2.83, 0.08); g.add(bs);
  const bb = new THREE.Mesh(new THREE.CircleGeometry(0.5, 28), C); bb.rotation.x = -Math.PI / 2; bb.scale.set(1, 0.82, 1); bb.position.set(0, 2.64, 0.08); g.add(bb);
  const tp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.75, 12), mat('steel')); tp.position.set(0, 2.98, -0.6); g.add(tp); box(g, 0.08, 0.08, 0.42, 0, 3.32, -0.42, mat('steel'));   // tap
  box(g, 1.5, 2.1, 0.05, 0, 4.7, -0.72, M.mir || (M.mir = new THREE.MeshStandardMaterial({ color: 0xCFD8DC, roughness: 0.04, metalness: 0.95 })));   // mirror
  return g; }
/* 364 (owner): what goes inside, design only — fittings, pantry setup, furniture, inside walls (mto.js cbIns) */
function cvMat(key, wpx, hpx, draw, rx, ry, extra) { if (M[key]) return M[key]; const cv = document.createElement('canvas'); cv.width = wpx; cv.height = hpx; draw(cv.getContext('2d'), wpx, hpx);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return (M[key] = new THREE.MeshStandardMaterial(Object.assign({ map: t, roughness: 0.6 }, extra || {}))); }
function tileMat3() { return cvMat('in_tile', 256, 256, (x, w, h) => { x.fillStyle = '#E4E2DC'; x.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = 'hsl(40,6%,' + (84 + ((i * 7 + j * 3) % 5)) + '%)'; x.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } }, 1, 1); }
function tilePlane(g, w, h, x, y, z, ry) { const m = tileMat3().clone(); m.map = m.map.clone(); m.map.needsUpdate = true; m.map.repeat.set(Math.max(1, w / 2), Math.max(1, h / 2)); const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.y = ry || 0; g.add(p); return p; }
function grafMat() { return cvMat('in_graf', 512, 512, (x, w, h) => { x.fillStyle = '#F4EFE6'; x.fillRect(0, 0, w, h); const C = ['#E2725B', '#2E86AB', '#F6C445', '#3BB273', '#7B4B94', '#1F2A44']; let r = 7; const rn = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < 18; i++) { x.fillStyle = C[i % C.length]; x.globalAlpha = 0.85; x.beginPath(); x.ellipse(rn() * w, rn() * h, 30 + rn() * 90, 20 + rn() * 60, rn() * 3, 0, Math.PI * 2); x.fill(); }
  x.globalAlpha = 1; x.lineWidth = 10; x.strokeStyle = '#1F2A44'; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(rn() * w, rn() * h); x.bezierCurveTo(rn() * w, rn() * h, rn() * w, rn() * h, rn() * w, rn() * h); x.stroke(); } }, 1, 1); }
function finMat(k) { if (k === 'paint') return mat(0xF1ECE3);
  if (k === 'wallpaper') return cvMat('in_wp2', 256, 256, (x, w, h) => { x.fillStyle = '#E9E0D1'; x.fillRect(0, 0, w, h); let sd = 5; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647, C = ['#BFAE91', '#A8957A', '#CBBDA4', '#B3A285'];   /* 509 (owner): normal wallpaper = beige with a small abstract print */
    const W = (fn) => [-w, 0, w].forEach(dx => [-h, 0, h].forEach(dy => { x.save(); x.translate(dx, dy); fn(); x.restore(); }));
    for (let i = 0; i < 34; i++) { const px = r() * w, py = r() * h, c = C[i % 4], t = i % 4, z = 9 + r() * 9, a = r() * 6.3; W(() => { x.save(); x.translate(px, py); x.rotate(a); x.strokeStyle = c; x.fillStyle = c; x.lineWidth = 3.2; x.lineCap = 'round';
      if (t === 0) { x.beginPath(); x.arc(0, 0, z, 0.2, 2.6); x.stroke(); } else if (t === 1) { x.beginPath(); x.arc(0, 0, z * 0.35, 0, 7); x.fill(); } else if (t === 2) { x.beginPath(); x.moveTo(-z, 0); x.bezierCurveTo(-z / 3, -z, z / 3, z, z, 0); x.stroke(); } else { x.fillRect(-z * 0.5, -1.2, z, 2.4); x.fillRect(-1.2, -z * 0.5, 2.4, z); }
      x.restore(); }); } }, 2, 4);
  if (k === 'fwp') return cvMat('in_fwp2', 512, 1024, (x, w, h) => { x.fillStyle = '#F3EEE6'; x.fillRect(0, 0, w, h); let sd = 9; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;   /* 509 (owner): feature wallpaper = a custom-printed mural — big pastel leaves + flowers, one print per 4 ft panel, seamless side to side */
    const W = (fn) => [-w, 0, w].forEach(dx => [-h, 0, h].forEach(dy => { x.save(); x.translate(dx, dy); fn(); x.restore(); }));
    const leaf = (cx, cy, L, a, c, v) => W(() => { x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = c; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(L * 0.35, -L * 0.42, L * 0.85, -L * 0.3, L, 0); x.bezierCurveTo(L * 0.85, L * 0.3, L * 0.35, L * 0.42, 0, 0); x.fill(); x.strokeStyle = v; x.lineWidth = 2.5; x.beginPath(); x.moveTo(0, 0); x.lineTo(L * 0.95, 0); x.stroke(); x.lineWidth = 1.4; for (let i = 1; i < 7; i++) { const t = i / 7; x.beginPath(); x.moveTo(L * t, 0); x.lineTo(L * t + L * 0.1, -L * 0.17 * Math.sin(t * 3.1)); x.moveTo(L * t, 0); x.lineTo(L * t + L * 0.1, L * 0.17 * Math.sin(t * 3.1)); x.stroke(); } x.restore(); });
    const flower = (cx, cy, R, c1, c2, n) => W(() => { x.save(); x.translate(cx, cy); for (let k = 0; k < 3; k++) { const rr = R * (1 - k * 0.28); x.fillStyle = k % 2 ? c2 : c1; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + k * 0.4; x.beginPath(); x.ellipse(Math.cos(a) * rr * 0.55, Math.sin(a) * rr * 0.55, rr * 0.5, rr * 0.3, a, 0, 7); x.fill(); } } x.fillStyle = '#E9C987'; x.beginPath(); x.arc(0, 0, R * 0.14, 0, 7); x.fill(); x.restore(); });
    const LG = [['#BFD3BC', '#9FB79C'], ['#CFE1D3', '#A9C4B0'], ['#D6DDC2', '#B4BE98'], ['#C5D6D8', '#9DB6BA']], FL = [['#F3C9C6', '#F8DEDB'], ['#F6D6B9', '#FAE6D2'], ['#DCD2EA', '#ECE6F5'], ['#F4E1B5', '#F9EDD0']];
    for (let i = 0; i < 16; i++) { const g2 = LG[i % 4]; leaf(r() * w, r() * h, 260 + r() * 180, r() * 6.3, g2[0], g2[1]); }
    for (let i = 0; i < 7; i++) { const f2 = FL[i % 4]; flower(r() * w, r() * h, 95 + r() * 60, f2[0], f2[1], 7 + (i % 3)); }
    for (let i = 0; i < 8; i++) { const g2 = LG[(i + 1) % 4]; leaf(r() * w, r() * h, 120 + r() * 90, r() * 6.3, g2[0], g2[1]); } }, 1, 1);
  if (k === 'fluted') return cvMat('in_fl', 128, 64, (x, w, h) => { for (let i = 0; i < 8; i++) { const gr = x.createLinearGradient(i * 16, 0, i * 16 + 16, 0); gr.addColorStop(0, '#CFC6B8'); gr.addColorStop(0.5, '#F1ECE3'); gr.addColorStop(1, '#BFB5A6'); x.fillStyle = gr; x.fillRect(i * 16, 0, 16, h); } }, 3, 1);
  if (k === 'slats') return cvMat('in_sl', 128, 64, (x, w, h) => { x.fillStyle = '#2E2620'; x.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { x.fillStyle = ['#9A6E48', '#8C6240', '#A3774F'][i % 3]; x.fillRect(i * 16 + 2, 0, 12, h); } }, 3, 1);
  if (k === 'mirror') return M.in_mir || (M.in_mir = new THREE.MeshStandardMaterial({ color: 0xDDE5E8, roughness: 0.05, metalness: 0.95 }));   /* 365: gym mirror wall */
  if (k === 'stone') return cvMat('in_st', 256, 256, (x, w, h) => { x.fillStyle = '#6E6A63'; x.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) { let u = (j % 2) * -20; while (u < w) { const L = 40 + ((u * 7 + j * 13) % 50); x.fillStyle = 'hsl(35,' + (6 + j % 3 * 3) + '%,' + (55 + ((u + j * 11) % 20)) + '%)'; x.fillRect(u + 2, j * 32 + 2, L - 4, 28); u += L; } } }, 2, 2);
  return cvMat('in_fw', 256, 256, (x, w, h) => { x.fillStyle = '#2F3B36'; x.fillRect(0, 0, w, h); x.fillStyle = '#C9A65B'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(i * 64 + 32 + (j % 2) * 16, j * 64 + 32, 9, 0, 7); x.fill(); } }, 2, 3); }
function wcWall() { const g = new THREE.Group(), C = cer(); box(g, 1.4, 3.6, 0.35, 0, 1.8, -0.95, mat(0xE9E6E0));   // 364: wall-hung WC — cistern hidden in a boxed-in frame, bowl off the floor
  box(g, 0.5, 0.32, 0.03, 0, 3.1, -0.76, mat('steel')); const bw = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.4, 0.9, 28), C); bw.scale.set(1, 1, 1.3); bw.position.set(0, 1.0, -0.15); g.add(bw);
  const ld = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 28), mat('white')); ld.scale.set(1, 1, 1.3); ld.position.set(0, 1.48, -0.15); g.add(ld); return g; }
function basinK(wa) { const g = new THREE.Group(), C = cer(), V = M.van || (M.van = new THREE.MeshStandardMaterial({ color: 0x8A6A4C, roughness: 0.6 }));
  if (wa.basin === 'plain') { const pd = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 2.6, 16), C); pd.position.set(0, 1.3, -0.35); g.add(pd); }
  else if (wa.cab && wa.cab.wall) { box(g, 1.8, 1.4, 1.45, 0, 1.85, 0, V); box(g, 0.02, 1.1, 0.02, 0, 1.85, 0.73, mat(0x3A3631)); }
  else { box(g, 1.8, 2.3, 1.45, 0, 1.35, 0, V); box(g, 1.7, 0.12, 1.3, 0, 0.13, 0.02, mat(0x3A3631)); box(g, 0.02, 1.7, 0.02, 0, 1.35, 0.73, mat(0x3A3631)); }
  box(g, 1.84, 0.12, 1.5, 0, 2.56, 0, wa.basin === 'plain' ? C : mat(0x2F2F2F));
  const bs = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.5, 0.42, 30, 1, true), C); bs.scale.set(1, 1, 0.82); bs.position.set(0, 2.83, 0.08); g.add(bs);
  const bb = new THREE.Mesh(new THREE.CircleGeometry(0.5, 28), C); bb.rotation.x = -Math.PI / 2; bb.scale.set(1, 0.82, 1); bb.position.set(0, 2.64, 0.08); g.add(bb);
  const tp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.75, 12), mat('steel')); tp.position.set(0, 2.98, -0.6); g.add(tp); box(g, 0.08, 0.08, 0.42, 0, 3.32, -0.42, mat('steel'));
  const MR = M.mir || (M.mir = new THREE.MeshStandardMaterial({ color: 0xCFD8DC, roughness: 0.04, metalness: 0.95 }));
  if (wa.mirror) { box(g, 1.7, 2.1, 0.45, 0, 4.75, -0.5, mat('white')); box(g, 1.6, 2.0, 0.02, 0, 4.75, -0.27, MR); } else box(g, 1.5, 2.1, 0.05, 0, 4.7, -0.72, MR);
  return g; }
function washIn(g, wa, x0, z0, x1, z1, sd, TI, wh, dg) {   /* 364: shower + glass, washing machine, storage, tiles, graffiti inside the washroom */
  const fx = x0 + (sd.l ? TI : 0) + 0.015, bx = x1 - (sd.r ? TI : 0) - 0.015, bz = z0 + (sd.b ? TI : 0) + 0.015, fz = z1 - (sd.f ? TI : 0) - 0.015, w = bx - fx, d = fz - bz;
  const th = wa.tiles === 'full' ? wh : wa.tiles === '5' ? Math.min(5, wh) : 0;
  const fl = tilePlane(g, w, d, (fx + bx) / 2, 0.06, (bz + fz) / 2);   /* 367: above the cabin floor (0.045) — the tiles were hidden under it */ fl.rotation.x = -Math.PI / 2;
  if (th > 0) { tilePlane(g, w, th, (fx + bx) / 2, th / 2, bz, 0); tilePlane(g, d, th, fx, th / 2, (bz + fz) / 2, Math.PI / 2); tilePlane(g, d, th, bx, th / 2, (bz + fz) / 2, -Math.PI / 2); if (w - dg > 0.2) tilePlane(g, w - dg, th, fx + (w - dg) / 2, th / 2, fz, Math.PI); }
  if (wa.graf) { const gw = wa.gwall || 'b', y0 = 1, y1 = wh - 0.6, GM = grafMat(), pl = (L2, cx, cz, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(L2, y1 - y0), GM); m.position.set(cx, (y0 + y1) / 2, cz); m.rotation.y = ry; g.add(m); };
    if (gw === 'b') pl(w - 0.2, (fx + bx) / 2, bz + 0.02, 0); else if (gw === 'l') pl(d - 0.2, fx + 0.02, (bz + fz) / 2, Math.PI / 2); else if (gw === 'r') pl(d - 0.2, bx - 0.02, (bz + fz) / 2, -Math.PI / 2); else if (w - dg > 0.6) pl(w - dg - 0.2, fx + (w - dg) / 2, fz - 0.02, Math.PI); }
  if (wa.shower && wa.shower !== 'none') { const sw = Math.min(2.8, w - dg - 0.1), sz0 = fz - Math.min(3, d * 0.45);
    if (sw > 1.4) { box(g, sw, 0.06, fz - sz0, fx + sw / 2, 0.06, (sz0 + fz) / 2, chevTray(sw, fz - sz0));   // shower tray
      box(g, 0.08, 0.08, 0.7, fx + 0.04, 6.9, (sz0 + fz) / 2, mat('steel')); const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 24), mat('steel')); hd.position.set(fx + 0.6, 6.85, (sz0 + fz) / 2); g.add(hd); box(g, 0.6, 0.05, 0.05, fx + 0.3, 6.9, (sz0 + fz) / 2, mat('steel'));
      const mx = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 16), mat('steel')); mx.rotation.z = Math.PI / 2; mx.position.set(fx + 0.05, 3.6, (sz0 + fz) / 2); g.add(mx);
      if (wa.shower === 'div') { box(g, 0.04, 2.2, 0.06, fx + 0.04, 4.6, (sz0 + fz) / 2 + 0.5, mat('steel')); box(g, 0.12, 0.6, 0.12, fx + 0.1, 5.3, (sz0 + fz) / 2 + 0.5, mat('steel')); }
      if (wa.glass) { const GL = M.shg || (M.shg = new THREE.MeshPhysicalMaterial({ color: 0xDDEEF2, roughness: 0.05, transmission: 0.6, transparent: true, opacity: 0.32 })); box(g, sw, 6.6, 0.03, fx + sw / 2, 3.35, sz0, GL); box(g, 0.03, 6.6, Math.max(0.5, (fz - sz0) - 1.6), fx + sw, 3.35, sz0 + Math.max(0.5, (fz - sz0) - 1.6) / 2, GL); box(g, sw, 0.05, 0.05, fx + sw / 2, 6.68, sz0, mat('steel')); } } }
  if (wa.wm) { box(g, 1.95, 2.8, 1.95, (fx + bx) / 2, 1.4, bz + 1.05, mat('white')); const dr = new THREE.Mesh(new THREE.CircleGeometry(0.55, 28), mat(0x9FB3BC)); dr.position.set((fx + bx) / 2, 1.3, bz + 2.04); g.add(dr); }
  const side = (h3, d3) => box(g, d3, h3, 1.5, bx - d3 / 2, h3 / 2, Math.min(fz - 2.6, bz + 3.4), mat(0xEDE7DC));
  if (wa.tall) side(6.5, 1.2); else if (wa.basin === 'cab' && wa.cab && wa.cab.floor && wa.cab.wall) side(3, 1.2);
}
function pantryIn(g, pa, p, w, d, H, rx) {   /* 364: wall-hung cabinets (2 ft modules, 2 ft above the counter), chimney, tiles behind the counter */
  const top = 3.05, along = p.rot === 90 ? d : w, cab = M.pcab || (M.pcab = new THREE.MeshStandardMaterial({ color: 0xE7E1D6, roughness: 0.55 })), n = Math.max(0, Math.min(Math.floor(along / 2), +pa.wall || 0)), cy0 = top + 2, ch = 2.3;
  const P = (u, h0, h1, dep, m) => { if (p.rot === 90) box(g, dep, h1 - h0, 1.95, p.x + dep / 2 + 0.01, (h0 + h1) / 2, p.y + u, m); else box(g, 1.95, h1 - h0, dep, p.x + u, (h0 + h1) / 2, p.y + dep / 2 + 0.01, m); };
  const tH = pa.tiles === 'full' ? H - 0.2 : pa.tiles === 'cab' ? cy0 + ch : top + 2;
  const tp = p.rot === 90 ? tilePlane(g, along, tH - top, p.x + 0.02, (top + tH) / 2, p.y + along / 2, Math.PI / 2) : tilePlane(g, along, tH - top, p.x + along / 2, (top + tH) / 2, p.y + 0.02, 0); void tp;
  let u = 1; const chU = pa.chim ? along - 1.2 : null;
  for (let i = 0; i < n; i++) { if (chU != null && Math.abs(u - chU) < 1.9) u += 2; if (u > along - 0.9) break; P(u, cy0, cy0 + ch, 1.17, cab); u += 2; }
  if (pa.chim) { P(chU, top + 2.5, top + 3.4, 1.7, mat('steel')); P(chU, top + 3.4, H - 0.2, 0.9, mat('steel'));
    if (p.rot === 90) box(g, 1.4, 0.06, 1.6, p.x + 1, top + 0.06, p.y + chU, mat(0x161616)); else box(g, 1.6, 0.06, 1.4, p.x + chU, top + 0.06, p.y + 1, mat(0x161616)); }
  void rx; }
function rackBox(g, ax, az, bxx, bzz, top) { const ST = mat(0x6E7378), SH = mat(0x9AA0A6), BX = [mat(0xC9A87A), mat(0xB89468), mat(0x8FA3B0)], w = bxx - ax, d = bzz - az, al = w >= d;   /* 368: one rack, where the customer put it */
  [[ax, az], [bxx, az], [ax, bzz], [bxx, bzz]].forEach(([px, pz]) => box(g, 0.1, top, 0.1, px + (px === ax ? 0.05 : -0.05), top / 2, pz + (pz === az ? 0.05 : -0.05), ST));
  for (let k = 0; k < 5; k++) { const y = 0.5 + k * (top - 0.6) / 4; box(g, w, 0.05, d, ax + w / 2, y, az + d / 2, SH); if (k < 4) for (let j = 0; j < Math.floor((al ? w : d) / 1.3); j++) if ((j + k) % 3) { if (al) box(g, 0.9, 0.7, Math.min(1.1, d - 0.2), ax + 0.7 + j * 1.3, y + 0.38, az + d / 2, BX[(j + k) % 3]); else box(g, Math.min(1.1, w - 0.2), 0.7, 0.9, ax + w / 2, y + 0.38, az + 0.7 + j * 1.3, BX[(j + k) % 3]); } } }
function racksAt(g, lay, r, top) { for (const q of lay.racks) { if (q.r !== r) continue; const v = q.rot === 90, w = v ? +q.d : +q.l, d = v ? +q.l : +q.d; rackBox(g, +q.x, +q.y, +q.x + w, +q.y + d, top); } }
function racks3(g, x0, z0, x1, z1, sd, TI, wh, dg) {   /* 366: slotted-angle racks, 1′ 6″ deep, along the back and the side away from the door */
  const fx = x0 + (sd.l ? TI : 0), bx = x1 - (sd.r ? TI : 0), bz = z0 + (sd.b ? TI : 0), fz = z1 - (sd.f ? TI : 0), D = 1.5, top = Math.min(7, wh - 0.4), ST = mat(0x6E7378), SH = mat(0x9AA0A6), BX = [mat(0xC9A87A), mat(0xB89468), mat(0x8FA3B0)];
  const rack = (ax, az, bxx, bzz) => { const w = bxx - ax, d = bzz - az; [[ax, az], [bxx, az], [ax, bzz], [bxx, bzz]].forEach(([px, pz]) => box(g, 0.1, top, 0.1, px + (px === ax ? 0.05 : -0.05), top / 2, pz + (pz === az ? 0.05 : -0.05), ST));
    for (let k = 0; k < 5; k++) { const y = 0.5 + k * (top - 0.6) / 4; box(g, w, 0.05, d, ax + w / 2, y, az + d / 2, SH); if (k < 4) for (let j = 0; j < Math.floor(w / 1.3); j++) if ((j + k) % 3) box(g, 0.9, 0.7, Math.min(1.1, d - 0.2), ax + 0.7 + j * 1.3, y + 0.38, az + d / 2, BX[(j + k) % 3]); } };
  rack(fx + 0.05, bz + 0.05, bx - 0.05, bz + D);
  if (fz - bz - D > 2.2) rack(fx + 0.05, bz + D + 0.1, fx + D, fz - 0.1 - (dg > 0 ? 0 : 0)); }
function curtains(wg, sf, runs, lay, H, T) {   /* 365 (owner): curtains / blinds on the glass, inside — drawn open, gathered at both ends of each glass run */
  const cu = lay.inside && lay.inside.curt; if (!cu || !cu.on || !runs.length) return;
  const col = { white: 0xF4F1EA, beige: 0xD9C7A8, grey: 0x9A9A96 }[cu.col] || 0xF4F1EA, kind = cu.kind || 'sheer', top = H - 0.35;
  const SH = M['sh_' + col] || (M['sh_' + col] = new THREE.MeshStandardMaterial({ color: col, roughness: 0.95, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false }));
  const BO = M['bo_' + col] || (M['bo_' + col] = new THREE.MeshStandardMaterial({ color: col === 0xF4F1EA ? 0xE6DCCB : col, roughness: 0.95, side: THREE.DoubleSide }));
  const ROD = mat(0x2B2B2B), o0 = -(T + 0.32);
  const gather = (a, e, m, off) => {   /* 444 (owner: looked like louvres): one soft fabric sheet in deep round folds, a little fuller at the hem — not slats */
    const nf = Math.max(3, Math.round((e - a) / 0.3)), SU = nf * 10, SV = 10, y0 = 0.15, y1 = top - 0.06, pos = [], idx = [];
    for (let j = 0; j <= SV; j++) { const t = j / SV, y = y0 + (y1 - y0) * t, amp = 0.1 + 0.06 * (1 - t); for (let i = 0; i <= SU; i++) { const f = i / SU, u = a + (e - a) * f, o = off + amp * Math.sin(f * nf * Math.PI * 2) + 0.012 * Math.sin(f * nf * 7 + t * 3), [x, z] = sf.at(u, o); pos.push(x, y, z); } }
    for (let j = 0; j < SV; j++) for (let i = 0; i < SU; i++) { const k = j * (SU + 1) + i; idx.push(k, k + 1, k + SU + 1, k + 1, k + SU + 2, k + SU + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    m.userData.pbrNo = 1; m.userData.keep = 1; const ms = new THREE.Mesh(geo, m); ms.userData.keep = 1; ms.castShadow = false; ms.receiveShadow = true; ms.name = 'curtain'; wg.add(ms);
    for (let i = 0; i < nf; i++) { const u = a + (e - a) * (i + 0.5) / nf, [x, z] = sf.at(u, off); const r = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 12), ROD); r.position.set(x, top + 0.03, z); r.rotation.y = sf.along === 'x' ? 0 : Math.PI / 2; wg.add(r); } };
  for (const [a, e] of runs) { const L = e - a; if (L < 1) continue;
    if (kind === 'roller') { piece(wg, sf, a + 0.05, e - 0.05, top - 0.25, top, ROD, 0.25, o0 + 0.15); piece(wg, sf, a + 0.08, e - 0.08, top * 0.45, top - 0.25, BO, 0.03, o0 + 0.15); continue; }
    piece(wg, sf, a - 0.25, e + 0.25, top, top + 0.06, ROD, 0.06, o0);
    const pw = Math.min(1.4, L / 3); gather(a - 0.2, a - 0.2 + pw, kind === 'blackout' ? BO : SH, o0 + 0.05); gather(e + 0.2 - pw, e + 0.2, kind === 'blackout' ? BO : SH, o0 + 0.05);
    if (kind === 'both') { const pb = Math.min(0.9, L / 4); gather(a - 0.25, a - 0.25 + pb, BO, o0 - 0.12); gather(e + 0.25 - pb, e + 0.25, BO, o0 - 0.12); piece(wg, sf, a - 0.25, e + 0.25, top, top + 0.06, ROD, 0.06, o0 - 0.17); } } }
function inWalls(g, lay, sides) {   /* 364: inside face of every solid wall panel — paint / wallpaper, and one feature wall */
  const s0 = lay.inside && lay.inside.walls; if (!s0 || !s0.on) return; const ft = s0.feat && s0.feat !== 'none' ? s0.feat : null;
  const fs = !ft ? null : s0.on2 === 'bed' ? (sides.bed || 'back') : s0.on2 === 'tv' ? (sides.tv || 'left') : s0.on2 === 'gym' ? (sides.gym || 'back') : s0.on2;
  const WDS = (lay.inside && lay.inside.wdes) || {}; for (const sd of SIDES) { const wg = g.getObjectByName('wall-' + sd); if (!wg) continue; const m = sd === fs && !WDS[sd] && !(ft === 'mirror' && !lay.use) ? finMat(ft === 'wallpaper' ? 'fwp' : ft) : finMat(s0.fin);
    wg.children.forEach(o => { if (!o.isMesh || o.userData.inF == null) return; const f = o.userData.inF; if (Array.isArray(o.material)) { o.material = o.material.slice(); o.material[f] = m; } else { const out = o.material; o.material = [0, 1, 2, 3, 4, 5].map(i => i === f ? m : out); } }); } }
function dfrMat() { return M.dfr || (M.dfr = new THREE.MeshPhysicalMaterial({ color: 0xEDF2F3, roughness: 0.75, transparent: true, opacity: 0.9, side: THREE.DoubleSide })); }
function pdoor3(g, p, w, d, DH, dep) {   /* 380 (owner): every kind of door in a partition */
  const t = p.t || (p.flush ? 'flush' : p.key === 'gdoorp' ? 'gswing' : 'swing');
  if (t === 'swing' || t === 'flush') return pdoorSwing(g, t === 'flush' ? Object.assign({}, p, { flush: true }) : p, w, d, DH, dep);
  const v = p.rot === 90, len = v ? d : w, cx = p.x + w / 2, cz = p.y + d / 2, A = M.alu || (M.alu = new THREE.MeshStandardMaterial({ color: 0xA7ACB1, roughness: 0.35, metalness: 0.7 })), S2 = mat('steel');
  const frost = p.frost != null ? !!p.frost : p.key === 'pdoor', GL = frost ? dfrMat() : mat('glass'), sw = +p.sw || 0, hs = sw & 1 ? -1 : 1, out = sw & 2 ? -1 : 1;
  const dg = new THREE.Group(); dg.position.set(cx, 0, cz); dg.rotation.y = v ? Math.PI / 2 : 0; g.add(dg);
  const fr = 0.164, jamb = () => { box(dg, fr, DH, dep, -len / 2 + fr / 2, DH / 2, 0, A); box(dg, fr, DH, dep, len / 2 - fr / 2, DH / 2, 0, A); box(dg, len, fr, dep, 0, DH - fr / 2, 0, A); };
  if (t === 'gswing') {   // frameless glass leaf on top / bottom patch fittings, long pull handle
    const lw = len - 0.1, lh = DH - 0.06; box(dg, lw, lh, 0.04, 0, lh / 2 + 0.03, 0, GL, false); box(dg, 0.35, 0.18, 0.08, -hs * (lw / 2 - 0.2), lh - 0.06, 0, S2); box(dg, 0.35, 0.18, 0.08, -hs * (lw / 2 - 0.2), 0.12, 0, S2);
    for (const sd of [1, -1]) { box(dg, 0.05, 1.8, 0.05, hs * (lw / 2 - 0.3), 3.6, sd * 0.12, S2); box(dg, 0.04, 0.04, 0.1, hs * (lw / 2 - 0.3), 2.8, sd * 0.07, S2); box(dg, 0.04, 0.04, 0.1, hs * (lw / 2 - 0.3), 4.4, sd * 0.07, S2); }
    return; }
  if (t === 'double') { jamb(); const lw = (len - 2 * fr) / 2 - 0.01, lh = DH - fr - 0.04, st = 0.16;   // two aluminium + glass leaves meeting in the middle
    for (const sg of [-1, 1]) { const lx = sg * (lw / 2 + 0.005); box(dg, st, lh, 0.105, lx - lw / 2 + st / 2, lh / 2 + 0.02, 0, A); box(dg, st, lh, 0.105, lx + lw / 2 - st / 2, lh / 2 + 0.02, 0, A); box(dg, lw, st, 0.105, lx, lh - st / 2 + 0.02, 0, A); box(dg, lw, 0.36, 0.105, lx, 0.2, 0, A);
      box(dg, lw - 2 * st, lh - st - 0.36, 0.03, lx, 0.38 + (lh - st - 0.36) / 2, 0, GL, false); for (const sd of [1, -1]) box(dg, 0.05, 1.2, 0.05, sg * 0.25, 3.5, sd * 0.1, S2); }
    return; }
  if (t === 'slide' || t === 'gslide') {   // two panels: one fixed, one sliding past it on a top track
    const lh = DH - 0.12, pw = len / 2 + 0.1, z1 = -dep * 0.22, z2 = dep * 0.22, open = 0.25;
    box(dg, len, 0.12, dep + 0.04, 0, DH - 0.06, 0, t === 'gslide' ? S2 : A); box(dg, len, 0.04, dep, 0, 0.02, 0, A);
    const pane = (x0, z) => { if (t === 'gslide') box(dg, pw, lh - 0.02, 0.04, x0, lh / 2, z, GL, false); else { const st = 0.13; box(dg, st, lh, 0.08, x0 - pw / 2 + st / 2, lh / 2, z, A); box(dg, st, lh, 0.08, x0 + pw / 2 - st / 2, lh / 2, z, A); box(dg, pw, st, 0.08, x0, lh - st / 2, z, A); box(dg, pw, st, 0.08, x0, st / 2, z, A); box(dg, pw - 2 * st, lh - 2 * st, 0.03, x0, lh / 2, z, GL, false); } };
    const fx = hs * (len / 2 - pw / 2), mx = -hs * (len / 2 - pw / 2) + hs * open * pw; pane(fx, z1); pane(mx, z2);
    for (const sd of [1, -1]) box(dg, 0.05, 1.4, 0.05, mx - hs * (pw / 2 - 0.25), 3.5, z2 + sd * 0.07, S2);
    return; }
  if (t === 'barn') {   // a planked panel on the face of the wall, sliding on a black rail longer than the opening
    const zf = out * (dep / 2 + 0.1), pw = len + 0.35, ph = DH + 0.2, wd = M.barn || (M.barn = new THREE.MeshStandardMaterial({ color: 0x8A5F3C, roughness: 0.75 })), bk = mat(0x1E1E1E), sh = hs * len * 0.45;
    box(dg, len * 2 + 0.4, 0.12, 0.08, 0, ph + 0.18, zf, bk); for (const ex of [-len - 0.15, len + 0.15]) box(dg, 0.1, 0.3, 0.14, ex, ph + 0.15, zf - out * 0.03, bk);
    box(dg, pw, ph, 0.12, sh, ph / 2 + 0.02, zf + out * 0.08, wd); for (let i = 1; i < 5; i++) box(dg, 0.02, ph - 0.1, 0.13, sh - pw / 2 + i * pw / 5, ph / 2, zf + out * 0.08, mat(0x6E4A2D), false);
    box(dg, pw - 0.3, 0.14, 0.14, sh, ph * 0.5, zf + out * 0.1, mat(0x6E4A2D)); for (const hx of [-pw / 2 + 0.3, pw / 2 - 0.3]) box(dg, 0.08, 0.4, 0.04, sh + hx, ph + 0.05, zf + out * 0.06, bk);
    box(dg, 0.06, 1.2, 0.08, sh - hs * (pw / 2 - 0.3), 3.6, zf + out * 0.2, bk);
    return; }
  return pdoorSwing(g, p, w, d, DH, dep);
}
function pdoorSwing(g, p, w, d, DH, dep) {   // 358 (owner): aluminium glass swing door in a partition — chaukhat 50 mm, leaf 32 mm, frosted or clear glass, handle both sides
  const v = p.rot === 90, len = v ? d : w, cx = p.x + w / 2, cz = p.y + d / 2, A = M.alu || (M.alu = new THREE.MeshStandardMaterial({ color: 0xA7ACB1, roughness: 0.35, metalness: 0.7 }));
  const fr = 0.164, lt = 0.105, sw = +p.sw || 0, hg = (sw & 1 ? -1 : 1) * (v ? 1 : -1) /* hinge on the same end as the 2D */, frost = p.frost != null ? !!p.frost : p.key === 'pdoor';
  const dg = new THREE.Group(); dg.position.set(cx, 0, cz); dg.rotation.y = v ? Math.PI / 2 : 0; g.add(dg);   // local x along the door, z across
  box(dg, fr, DH, dep, -len / 2 + fr / 2, DH / 2, 0, A); box(dg, fr, DH, dep, len / 2 - fr / 2, DH / 2, 0, A); box(dg, len, fr, dep, 0, DH - fr / 2, 0, A);   // chaukhat
  const lw = len - 2 * fr - 0.02, lh = DH - fr - 0.04, st = 0.16, br = 0.36, lx = 0;
  box(dg, st, lh, lt, lx - lw / 2 + st / 2, lh / 2 + 0.02, 0, A); box(dg, st, lh, lt, lx + lw / 2 - st / 2, lh / 2 + 0.02, 0, A);   // leaf stiles
  box(dg, lw, st, lt, lx, lh - st / 2 + 0.02, 0, A); box(dg, lw, br, lt, lx, br / 2 + 0.02, 0, A); box(dg, lw, 0.1, lt, lx, 3.1, 0, A);   // top, bottom + mid rails
  if (p.flush) { box(dg, lw, lh, lt + 0.02, lx, lh / 2 + 0.02, 0, M.flush || (M.flush = new THREE.MeshStandardMaterial({ color: 0xD9CBB4, roughness: 0.6 }))); }   /* 368 (owner): flush door (laminated) instead of aluminium + glass */
  else box(dg, lw - 2 * st, lh - st - br, 0.03, lx, br + (lh - st - br) / 2 + 0.02, 0, frost ? (M.dfr || (M.dfr = new THREE.MeshPhysicalMaterial({ color: 0xEDF2F3, roughness: 0.75, transparent: true, opacity: 0.9, side: THREE.DoubleSide }))) : mat('glass'), false);
  const hx = -hg * (lw / 2 - st - 0.12), S2 = mat('steel');   // handle on the latch side, both faces
  for (const sd of [1, -1]) { box(dg, 0.06, 0.06, 0.12, hx, 3.45, sd * (lt / 2 + 0.06), S2); box(dg, 0.5, 0.06, 0.06, hx + hg * 0.22, 3.45, sd * (lt / 2 + 0.14), S2); box(dg, 0.12, 0.45, 0.02, hx, 3.3, sd * (lt / 2 + 0.01), S2); }
  for (const hy of [0.9, 3.4, lh - 0.9]) box(dg, 0.06, 0.3, lt + 0.04, hg * (lw / 2 - 0.02), hy, 0, S2);   // hinges
}
function cutClip(g, cg, pre, FM, H) {   /* 361: everything flat (floor, plinth, roof, ceiling, frame, lights) cut along the slanted wall, 0.3 ft outside it */
  const off = 0.3, inside = (x, z) => (x - cg.A[0]) * cg.nx + (z - cg.A[1]) * cg.nz <= off, v = new THREE.Vector3();
  const clip = (P) => { const o = []; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], ip = inside(p[0], p[1]), iq = inside(q[0], q[1]); if (ip) o.push(p); if (ip !== iq) { const fp = (p[0] - cg.A[0]) * cg.nx + (p[1] - cg.A[1]) * cg.nz - off, fq = (q[0] - cg.A[0]) * cg.nx + (q[1] - cg.A[1]) * cg.nz - off, t = fp / (fp - fq); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } return o; };
  g.updateMatrixWorld(true); const todo = [];
  g.children.forEach(ch => { if (pre.has(ch) || ['walls', 'hits', 'labels', 'wing'].includes(ch.name)) return; ch.traverse(m => { if (m.isMesh || m.isLight) todo.push(m); }); });
  for (const m of todo) { if (m.userData && m.userData.noclip) continue;
    m.getWorldPosition(v); if (!m.isMesh || !(m.geometry && m.geometry.type === 'BoxGeometry') || Math.abs(m.rotation.x) + Math.abs(m.rotation.y) + Math.abs(m.rotation.z) > 1e-6) { if (!inside(v.x, v.z)) m.parent.remove(m); continue; }
    const pr = m.geometry.parameters, hx = pr.width / 2, hz = pr.depth / 2, P = [[v.x - hx, v.z - hz], [v.x + hx, v.z - hz], [v.x + hx, v.z + hz], [v.x - hx, v.z + hz]];
    if (P.every(p => inside(p[0], p[1]))) continue; const Q = clip(P); if (Q.length < 3) { m.parent.remove(m); continue; }
    const sh = new THREE.Shape(Q.map(p => new THREE.Vector2(p[0] - v.x, p[1] - v.z))), eg = new THREE.ExtrudeGeometry(sh, { depth: pr.height, bevelEnabled: false });
    eg.rotateX(Math.PI / 2); eg.translate(0, pr.height / 2, 0); m.geometry.dispose(); m.geometry = eg;
  }
  const ln = cg.len + 0.6, cx = (cg.A[0] + cg.B[0]) / 2 + cg.nx * 0.25, cz = (cg.A[1] + cg.B[1]) / 2 + cg.nz * 0.25, fa = box(g, ln, 0.5, 0.3, cx, H + 0.25, cz, FM); fa.rotation.y = -Math.atan2(cg.uz, cg.ux);   // fascia along the slant
}
function box(g, w, h, d, x, y, z, m, cast = true) { const b = new THREE.Mesh(new THREE.BoxGeometry(Math.max(w, 0.01), Math.max(h, 0.01), Math.max(d, 0.01)), m); b.position.set(x, y, z); b.castShadow = cast; b.receiveShadow = true; g.add(b); return b; }
// a wall piece on one side: u runs along the wall (0..len), returns world position for (u, y, depth offset)
function cutGeo(c, lay) {   // 361: = mto.js cbCut — the slanted wall from A to B across a corner
  const t = lay && lay.cut; if (!t || !['fl', 'fr', 'bl', 'br'].includes(t.corner)) return null;
  const bay = +(c.bay || 4), L = +lay.L, W = +lay.W, nL = Math.ceil(L / bay), nW = Math.ceil(W / bay), lf = /l$/.test(t.corner), fr = /^f/.test(t.corner), r12 = v => Math.round(v * 12) / 12;
  let ax, bz; if (t.ax != null) { ax = +t.ax; bz = +t.bz; } else { const a = Math.max(1, Math.min(nL - 1, Math.floor(+t.a || 1))), b = Math.max(1, Math.min(nW - 1, Math.floor(+t.b || 1))); ax = lf ? a * bay : L - (nL - a) * bay; bz = fr ? b * bay : W - (nW - b) * bay; }   /* 362: ft + inches (old saves: panels) */
  ax = r12(Math.max(1, Math.min(L - 2, ax || bay))); bz = r12(Math.max(1, Math.min(W - 2, bz || bay)));
  const C = [lf ? 0 : L, fr ? W : 0], A = [lf ? ax : L - ax, C[1]], B = [C[0], fr ? W - bz : bz], len = Math.hypot(ax, bz), ux = (B[0] - A[0]) / len, uz = (B[1] - A[1]) / len;
  let nx = uz, nz = -ux; if ((L / 2 - A[0]) * nx + (W / 2 - A[1]) * nz > 0) { nx = -nx; nz = -nz; }   // outward normal
  return { A, B, C, len, ux, uz, nx, nz, xs: fr ? 'front' : 'back', zs: lf ? 'left' : 'right', xc: lf ? [0, ax] : [L - ax, L], zc: fr ? [0, bz] : [W - bz, W] };
}
function cutU(cg, side, a, e) { const cc = !cg ? null : side === cg.xs ? cg.xc : side === cg.zs ? cg.zc : null; if (!cc) return [a, e]; if (cc[0] <= a + 1e-6) a = Math.max(a, cc[1]); if (cc[1] >= e - 1e-6) e = Math.min(e, cc[0]); return [a, Math.max(a, e)]; }   /* 362: = mto.js cbCutU — a panel the cut runs through keeps its uncut part */
/* 418 (owner): a gap joined into the cabin (planner: the strip between the cabin and a parapet that steps / slants) — lay.ext {side: [[[u, d]…]…]} = how far the floor runs out past that side's wall, along it */
export function extRuns(lay, L, W) { const out = []; const E = lay && lay.ext; if (!E || typeof E !== 'object') return out; for (const side of SIDES) for (const P of (Array.isArray(E[side]) ? E[side] : [])) { if (!Array.isArray(P) || P.length < 2) continue; const len = side === 'front' || side === 'back' ? L : W, Q = P.map(q => [Math.max(-80, Math.min(len + 80, +q[0])), Math.max(0, Math.min(80, +q[1]))])   /* 470: a fitted cabin's joined area can be deep and run past the box's corners */.filter(q => isFinite(q[0]) && isFinite(q[1])).sort((a, b) => a[0] - b[0]); if (Q.length >= 2 && Q[Q.length - 1][0] - Q[0][0] > 0.5) out.push({ side, P: Q, u0: Q[0][0], u1: Q[Q.length - 1][0] }); } return out; }
export function extDepth(runs, side, u) { for (const r of runs) { if (r.side !== side || u < r.u0 - 0.01 || u > r.u1 + 0.01) continue; for (let k = 0; k < r.P.length - 1; k++) { const a = r.P[k], b = r.P[k + 1]; if (u >= a[0] - 0.01 && u <= b[0] + 0.01) { const t = b[0] - a[0] > 1e-6 ? (u - a[0]) / (b[0] - a[0]) : 0; return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, t)); } } } return 0; }
function extIn(runs, L, W, x, z, wt) { let side, u, d; if (z < 0) { side = 'back'; u = x; d = -z; } else if (z > W) { side = 'front'; u = x; d = z - W; } else if (x < 0) { side = 'left'; u = W - z; d = -x; } else if (x > L) { side = 'right'; u = W - z; d = x - L; } else return true; for (const r of runs) if (r.side === side && u >= r.u0 + (wt || 0) && u <= r.u1 - (wt || 0) && d <= extDepth(runs, side, u) - (wt || 0)) return true; return false; }
function shapeIn(lay, L, W, runs) { runs = runs || extRuns(lay, L, W); const polys = runs.map(r => { const sf = sideFrame(r.side, L, W); return [sf.at(r.u0, 0)].concat(r.P.map(q => sf.at(q[0], q[1])), [sf.at(r.u1, 0)]); });
  const IN = (x, z) => (x > 0 && x < L && z > 0 && z < W) || polys.some(P => pinP(P, x, z)); return { polys, IN }; }
function pinP(P, x, z) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
/* 531 (owner: shaped cabin walls white, not in the theme): a joined-area wall is a back wall (plain) only where it stands on the parapet — the planner sends the parapet's inner face (lay.olp, cabin feet) */
function onParapet(lay, x, z) { const O = lay && lay.olp; if (!Array.isArray(O) || O.length < 3) return true; if (!pinP(O, x, z)) return true; for (let i = 0; i < O.length; i++) { const a = O[i], b = O[(i + 1) % O.length], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)); if (Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz) < 0.45) return true; } return false; }
/* 532 (owner: shaped / fitted cabin — "cut wali wall ko cabin ki wall nahi maan rha"): every straight outside wall of the joined area is a side of its own ('x0', 'x1'…) — openings, the wall's 2D, paintings and tiles treat it like the box's walls. A = its start on the outer line, U = along it (left → right seen from inside), N = outward */
const XSC = new Map();
export function extSides(lay, L, W) { const runs = extRuns(lay, L, W); if (!runs.length) return [];
  let key = ''; try { key = JSON.stringify([lay.ext, lay.blk, lay.olp, lay.panel, L, W]); } catch (e) {} if (key && XSC.has(key)) return XSC.get(key);
  const T = 0.246 /* 546 (owner): Aerocon 75 mm everywhere */, { polys, IN } = shapeIn(lay, L, W, runs), BK = Array.isArray(lay.blk) ? lay.blk : [], R0 = [];
  for (const P of polys) for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], dx = b[0] - a[0], dz = b[1] - a[1], ln = Math.hypot(dx, dz); if (ln < 0.05) continue;
    const ex = dx / ln, ez = dz / ln, nx = ez, nz = -ex, n = Math.max(1, Math.ceil(ln / 0.5)); let cur = null; const fin = () => { if (cur) R0.push(cur); cur = null; };
    for (let s = 0; s < n; s++) { const t0 = s / n * ln, t1 = (s + 1) / n * ln, mx = a[0] + ex * (t0 + t1) / 2, mz = a[1] + ez * (t0 + t1) / 2, i1 = IN(mx + nx * 0.12, mz + nz * 0.12), i2 = IN(mx - nx * 0.12, mz - nz * 0.12); if (i1 === i2) { fin(); continue; }
      const sg = i1 ? 1 : -1, qx = mx - nx * sg * 0.3, qz = mz - nz * sg * 0.3; if (BK.some(r => qx > r[0] && qx < r[2] && qz > r[1] && qz < r[3])) { fin(); continue; }
      const Nx = -nx * sg, Nz = -nz * sg, pr = onParapet(lay, mx + Nx * 0.6, mz + Nz * 0.6);
      if (cur && cur.sg === sg && Math.abs(cur.t1 - t0) < 1e-6) { cur.t1 = t1; cur.pp += pr ? 1 : 0; cur.n++; cur.v1 = s === n - 1; } else { fin(); cur = { a, ex, ez, t0, t1, sg, Nx, Nz, pp: pr ? 1 : 0, n: 1, v0: s === 0, v1: s === n - 1 }; } }
    fin(); }
  let RS = R0.map(r => { const p0 = [r.a[0] + r.ex * r.t0, r.a[1] + r.ez * r.t0], p1 = [r.a[0] + r.ex * r.t1, r.a[1] + r.ez * r.t1], ux = -r.Nz, uz = r.Nx, fw = ux * r.ex + uz * r.ez > 0; return { A: fw ? p0 : p1, B: fw ? p1 : p0, ux, uz, nx: r.Nx, nz: r.Nz, e0: fw ? r.v0 : r.v1, e1: fw ? r.v1 : r.v0, pp: r.pp, n: r.n }; });
  for (let ch = true; ch;) { ch = false; for (const p of RS) for (const q of RS) { if (p === q || p.dead || q.dead || p.ux * q.ux + p.uz * q.uz < 0.999) continue; if (Math.hypot(p.B[0] - q.A[0], p.B[1] - q.A[1]) < 0.02) { p.B = q.B; p.e1 = q.e1; p.pp += q.pp; p.n += q.n; q.dead = true; ch = true; } } }
  const out = []; for (const r of RS) { if (r.dead) continue; const e0 = r.e0 ? T / 2 : 0, e1 = r.e1 ? T / 2 : 0, len = Math.hypot(r.B[0] - r.A[0], r.B[1] - r.A[1]) + e0 + e1; if (len < 0.05) continue;
    out.push({ id: 'x' + out.length, A: [+(r.A[0] - r.ux * e0).toFixed(4), +(r.A[1] - r.uz * e0).toFixed(4)], ux: r.ux, uz: r.uz, nx: r.nx, nz: r.nz, len: +len.toFixed(4), par: r.pp * 2 >= r.n }); }
  if (key) { if (XSC.size > 60) XSC.clear(); XSC.set(key, out); } return out; }
/* 613 (owner: "partition wall pe walls inside ke options nahi"): each solid partition wall's two faces = walls of their own (wall designer, paintings, AC) — id 'pt_<pid><a|b>', u along it seen from that room (like the back wall), N into the partition; its doors cut out */
export function partSides(lay) { const out = [], TI = 0.246, PL = (lay && lay.places) || []; let n = 0;
  PL.forEach((p, i) => { if (!p || p.key !== 'ppart') return; n++; const len = +p.len || 1, v = p.rot === 90, id0 = 'pt_' + (p.pid || ('n' + i)), x = +p.x || 0, y = +p.y || 0;
    const cuts = PL.filter(o => o && (o.key === 'pdoor' || o.key === 'gdoorp') && (o.rot === 90) === v).map(o => { const dw = +o.w || 3; return v ? (Math.abs(+o.x + 0.3 - (x + TI / 2)) < 0.2 ? [+o.y - y, +o.y - y + dw] : null) : (Math.abs(+o.y + 0.3 - (y + TI / 2)) < 0.2 ? [+o.x - x, +o.x - x + dw] : null); }).filter(Boolean);
    const F = v ? [{ f: 'a', A: [x + TI, y], ux: 0, uz: 1, nx: 1, nz: 0, fl: false, face: 'left' }, { f: 'b', A: [x, y + len], ux: 0, uz: -1, nx: -1, nz: 0, fl: true, face: 'right' }]
      : [{ f: 'a', A: [x + len, y + TI], ux: -1, uz: 0, nx: 0, nz: 1, fl: true, face: 'back' }, { f: 'b', A: [x, y], ux: 1, uz: 0, nx: 0, nz: -1, fl: false, face: 'front' }];
    for (const q of F) out.push({ id: id0 + q.f, A: q.A, ux: q.ux, uz: q.uz, nx: q.nx, nz: q.nz, len, par: false, part: true, pid: p.pid || null, pn: n, face: q.face, cut: cuts.map(c => q.fl ? [len - c[1], len - c[0], 7] : [c[0], c[1], 7]) }); });
  return out; }
function xsOf(lay, L, W, side) { return /^x\d+$/.test(side || '') ? extSides(lay, L, W).find(x => x.id === side) || null : null; }
function extWalls(eg, lay, L, W, H, T, WM, runs) {   /* 470: walls only on the outside of the cabin + its joined area (an edge between two parts is inside the room) — on an existing lower wall only the Aerocon above it */
  const polys = runs.map(r => { const sf = sideFrame(r.side, L, W); return [sf.at(r.u0, 0)].concat(r.P.map(q => sf.at(q[0], q[1])), [sf.at(r.u1, 0)]); });
  const pin = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const IN = (x, z) => (x > 0 && x < L && z > 0 && z < W) || polys.some(P => pin(P, x, z)), BK = Array.isArray(lay.blk) ? lay.blk : [];
  const AE = M.aero || (M.aero = new THREE.MeshStandardMaterial({ color: 0xD3CFC6, roughness: 0.92 })), w0 = (lay.inside || {}).walls, SK = w0 && w0.on ? finMat(w0.fin) : mat('puf');
  const wall = (a, b, y0, m, keep, pr, fi) => { const dx = b[0] - a[0], dz = b[1] - a[1], ln = Math.hypot(dx, dz); if (ln < 0.05 || H - y0 < 0.05) return; if (fi != null && !keep) m = [0, 1, 2, 3, 4, 5].map(i => i === fi ? SK : m);   /* 531: the inside face takes the cabin's inside finish */ const ms = box(eg, ln, H - y0, T, (a[0] + b[0]) / 2, y0 + (H - y0) / 2, (a[1] + b[1]) / 2, m); ms.rotation.y = -Math.atan2(dz, dx); if (pr !== false) ms.userData.par = 1; if (keep) { ms.userData.keep = 1; ms.name = 'aerocon'; } else if (fi != null) ms.userData.inF = fi; };   /* 531: its inside face (the theme dresses only the outside) */
  for (const P of polys) for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], dx = b[0] - a[0], dz = b[1] - a[1], ln = Math.hypot(dx, dz); if (ln < 0.05) continue;
    const nx = dz / ln, nz = -dx / ln, n = Math.max(1, Math.ceil(ln / 0.5));
    for (let s = 0; s < n; s++) { const t0 = s / n, t1 = (s + 1) / n, p = [a[0] + dx * t0, a[1] + dz * t0], q = [a[0] + dx * t1, a[1] + dz * t1], mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, i1 = IN(mx + nx * 0.12, mz + nz * 0.12), i2 = IN(mx - nx * 0.12, mz - nz * 0.12); if (i1 === i2) continue;
      const sg = i1 ? 1 : -1, ox = nx * sg * T / 2, oz = nz * sg * T / 2, ex = mx - nx * sg * 0.3, ez = mz - nz * sg * 0.3, bk = BK.find(r => ex > r[0] && ex < r[2] && ez > r[1] && ez < r[3]);
      const pa = [p[0] + ox - (dx / ln) * (s === 0 ? T / 2 : 0), p[1] + oz - (dz / ln) * (s === 0 ? T / 2 : 0)], pb = [q[0] + ox + (dx / ln) * (s === n - 1 ? T / 2 : 0), q[1] + oz + (dz / ln) * (s === n - 1 ? T / 2 : 0)];
      if (bk) { const qa = [pa[0] - 2 * ox, pa[1] - 2 * oz], qb = [pb[0] - 2 * ox, pb[1] - 2 * oz];   /* 521 (owner): the Aerocon stands on the existing wall, in line with its face (it stood T inside it); inside, the existing wall gets the cabin's inside finish */
        if (bk[4] < H - 0.05) wall(qa, qb, Math.max(0, bk[4]), AE, 1);
        const sx = ox * 0.04 / T, sz = oz * 0.04 / T, dx2 = b[0] - a[0], dz2 = b[1] - a[1], l2 = Math.hypot(dx2, dz2), ms = box(eg, Math.hypot(q[0] - p[0], q[1] - p[1]), H, 0.04, mx + sx / 2, H / 2, mz + sz / 2, SK); ms.rotation.y = -Math.atan2(dz2, dx2); ms.userData.par = 1; ms.userData.keep = 1; }
      /* 532: the rest are sides of their own (extSides), drawn with the box's walls */ } } }
function extFl(m, L, W) { if (!m || !m.map) return m; const k = '__xf' + m.uuid + '_' + (+L).toFixed(2) + '_' + (+W).toFixed(2); if (M[k]) return M[k]; const n = m.clone(); n.map = m.map.clone(); n.map.repeat.set(m.map.repeat.x / Math.max(1, +L), m.map.repeat.y / Math.max(1, +W)); n.map.needsUpdate = true; ['bumpMap', 'roughnessMap', 'normalMap'].forEach(q => { if (m[q]) { n[q] = m[q].clone(); n[q].repeat.copy(n.map.repeat); n[q].needsUpdate = true; } }); return (M[k] = n); }   /* 616: a box floor's map spans the cabin (UV 0..1); the joined area's slab has UVs in feet */
function extDraw(g, roof, lay, L, W, H, T, WM, FLm, RM) { const runs = extRuns(lay, L, W); if (!runs.length) return; const eg = new THREE.Group(); eg.name = 'ext'; g.add(eg);
  for (const r of runs) { const sf = sideFrame(r.side, L, W), O = [sf.at(r.u0, -0.02)].concat(r.P.map(q => sf.at(q[0], q[1])), [sf.at(r.u1, -0.02)]), sh = new THREE.Shape(); O.forEach((q, k) => k ? sh.lineTo(q[0], q[1]) : sh.moveTo(q[0], q[1])); sh.closePath();
    const slab = (y0, t, m, par) => { const gm = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }); gm.rotateX(Math.PI / 2); const ms = new THREE.Mesh(gm, m); ms.position.y = y0 + t; ms.castShadow = ms.receiveShadow = true; par.add(ms); return ms; };
    slab(-0.6, 0.58, mat('deck'), eg); { const fm = slab(-0.02, 0.04, extFl(FLm, L, W), eg); fm.name = 'cfloor'; } slab(H, 0.45, RM, roof);   /* 616: the main floor's own look at the same size per foot (its pattern ran 4 times a foot — read as plain beige), dressed by the theme like the main floor */
  }
  extWalls(eg, lay, L, W, H, T, WM, runs); }
export function cabShapes(lay, L, W, o, eo, CG) {   /* 420 (owner: "pure ko ek unit"): the cabin's outline from above — its box (grown by o) + every joined gap (its outer edge grown by eo), local feet */
  let B0 = [[-o, -o], [L + o, -o], [L + o, W + o], [-o, W + o]]; if (CG) { const off = 0.3, f = q => (q[0] - CG.A[0]) * CG.nx + (q[1] - CG.A[1]) * CG.nz - off, o2 = []; for (let i = 0; i < 4; i++) { const p = B0[i], q = B0[(i + 1) % 4], fp = f(p), fq = f(q); if (fp <= 0) o2.push(p); if ((fp <= 0) !== (fq <= 0)) { const t = fp / (fp - fq); o2.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } B0 = o2; }   /* the cut corner off */
  const out = [B0]; for (const r of extRuns(lay, L, W)) { const sf = sideFrame(r.side, L, W); out.push([sf.at(r.u0, -o)].concat(r.P.map(q => sf.at(q[0], q[1] + eo)), [sf.at(r.u1, -o)])); } return out; }
function lineIv(PS, ax, c) {   /* where the line (x = c, or z = c) runs inside the shapes — merged [lo, hi] ranges along the other axis */
  let iv = []; for (const P of PS) { const hit = []; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], a0 = ax ? p[1] : p[0], a1 = ax ? q[1] : q[0]; if ((a0 <= c && c < a1) || (a1 <= c && c < a0)) { const t = (c - a0) / (a1 - a0), b0 = ax ? p[0] : p[1], b1 = ax ? q[0] : q[1]; hit.push(b0 + (b1 - b0) * t); } } hit.sort((x, y) => x - y); for (let k = 0; k + 1 < hit.length; k += 2) iv.push([hit[k], hit[k + 1]]); }
  iv.sort((x, y) => x[0] - y[0]); const m = []; for (const v of iv) { const l = m[m.length - 1]; if (l && v[0] <= l[1] + 0.01) l[1] = Math.max(l[1], v[1]); else m.push(v.slice()); } return m; }
function roofSheet(roof, lay, L, W, H, CG) {   /* 419 → 420: grey trapezoidal sheet over the whole cabin + its joined gaps as ONE roof — strips between the ribs, no overlaps (the overlap flickered as dark dashes) */
  const SM = mat('roofSheet'); SM.userData.keep = 1;   /* 421: no theme / palette recolours it */ const y = H + 0.45, P = 0.82, PS = cabShapes(lay, L, W, 0.3, 0.25, CG), ax = W <= L ? 0 : 1;   // ax 0: ribs run along z, stepping along x
  let lo = 1e9, hi = -1e9; for (const S of PS) for (const q of S) { const v = ax ? q[1] : q[0]; lo = Math.min(lo, v); hi = Math.max(hi, v); }
  const pt = (a, b) => ax ? [b, a] : [a, b];
  const quad = (Q) => { const sh = new THREE.Shape(Q.map(q => new THREE.Vector2(q[0], -q[1]))), gm = new THREE.ShapeGeometry(sh); gm.rotateX(-Math.PI / 2); const ms = new THREE.Mesh(gm, SM); ms.position.y = y + 0.03; ms.receiveShadow = true; ms.userData.noclip = 1; roof.add(ms); };
  const CU = []; for (let a = lo; a < hi - 0.02; a += P) CU.push(a); for (const S of PS) for (const q of S) { const v = ax ? q[1] : q[0]; if (v > lo + 0.02 && v < hi - 0.02) CU.push(v); } CU.push(hi); CU.sort((m, n) => m - n);   /* 488 (owner: "roof ke edges distorted"): the sheet strips also break at every corner of the shape — a strip spanning a step was drawn as a slanted quad (triangles at the edges) */
  for (let i = 0; i < CU.length - 1; i++) { const a = CU[i], a1 = CU[i + 1]; if (a1 - a < 0.02) continue; const A = lineIv(PS, ax ? 1 : 0, a + 0.005), B = lineIv(PS, ax ? 1 : 0, a1 - 0.005);
    if (A.length === B.length) A.forEach((v, k) => quad([pt(a, v[0]), pt(a1, B[k][0]), pt(a1, B[k][1]), pt(a, v[1])]));
    else lineIv(PS, ax ? 1 : 0, (a + a1) / 2).forEach(v => quad([pt(a, v[0]), pt(a1, v[0]), pt(a1, v[1]), pt(a, v[1])])); }
  for (let a = lo; a < hi - 0.02; a += P) { const a1 = Math.min(hi, a + P);
    if (a1 < hi - 0.15) for (const v of lineIv(PS, ax ? 1 : 0, a1)) { const len = v[1] - v[0]; if (len < 0.05) continue; const [cx, cz] = pt(a1, (v[0] + v[1]) / 2); box(roof, ax ? len : 0.26, 0.085, ax ? 0.26 : len, cx, y + 0.03 + 0.0425, cz, SM, false); } }
}
function cabEdges(lay, L, W, CG) { const XR = extRuns(lay, L, W); if (!XR.length) return null;   /* 420 → 474 (owner: Ashutosh's shaped cabin — trim lines ran across the roof where the pieces meet): the trim follows the outline of the whole unit — every edge of the box + the joined gaps, kept only where one side is the cabin and the other open air */
  const PS = cabShapes(lay, L, W, 0, 0, CG), inP = (P, x, z) => { let c = false; for (let i = 0, k = P.length - 1; i < P.length; k = i++) { const a = P[i], b = P[k]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }, inU = (x, z) => PS.some(P => inP(P, x, z));
  const E = [], seen = new Set();
  for (const P of PS) for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz); if (l < 0.05) continue; const nx0 = dz / l, nz0 = -dx / l, n = Math.max(1, Math.ceil(l / 0.2)); let cur = null;
    const flush = () => { if (cur) { E.push(cur); cur = null; } };
    for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n, mx = p[0] + dx * (t0 + t1) / 2, mz = p[1] + dz * (t0 + t1) / 2, a = inU(mx + nx0 * 0.06, mz + nz0 * 0.06), b = inU(mx - nx0 * 0.06, mz - nz0 * 0.06), key = Math.round(mx * 8) + ',' + Math.round(mz * 8);
      if (a === b || seen.has(key)) { flush(); continue; } seen.add(key); const nx = a ? -nx0 : nx0, nz = a ? -nz0 : nz0, x0 = p[0] + dx * t0, z0 = p[1] + dz * t0, x1 = p[0] + dx * t1, z1 = p[1] + dz * t1;
      if (cur && Math.abs(cur[4] - nx) < 1e-6 && Math.abs(cur[5] - nz) < 1e-6 && Math.hypot(cur[2] - x0, cur[3] - z0) < 1e-6) { cur[2] = x1; cur[3] = z1; } else { flush(); cur = [x0, z0, x1, z1, nx, nz]; } }
    flush(); }
  E.forEach(e => { const l = Math.hypot(e[2] - e[0], e[3] - e[1]), ux = (e[2] - e[0]) / l, uz = (e[3] - e[1]) / l; e[6] = inU(e[0] - ux * 0.2 + e[4] * 0.2, e[1] - uz * 0.2 + e[5] * 0.2) || inU(e[0] - ux * 0.2 - e[4] * 0.2, e[1] - uz * 0.2 - e[5] * 0.2) ? 0 : 0.3; e[7] = inU(e[2] + ux * 0.2 + e[4] * 0.2, e[3] + uz * 0.2 + e[5] * 0.2) || inU(e[2] + ux * 0.2 - e[4] * 0.2, e[3] + uz * 0.2 - e[5] * 0.2) ? 0 : 0.3; });   /* how far each end runs on: 0.3 at an outside corner, 0 where it meets the roof (inside corner) */
  return E; }
function uMinus(a, e, R) { let out = [[a, e]]; for (const [p, q] of R || []) out = out.flatMap(([x, y]) => q <= x || p >= y ? [[x, y]] : [[x, Math.min(y, p)], [Math.max(x, q), y]].filter(([m, n]) => n - m > 0.05)); return out; }   /* 420: a range less the openings */
/* 520 (owner): openings v2 in lay.wins — c 'g' glass (full height), c 'd' door, else window */
function opsOf(lay, side) { return (Array.isArray(lay && lay.wins) ? lay.wins : []).filter(x => x && x.side === side); }
function opDoor(x) { return x.c === 'd' || (x.c === 'g' && x.t && x.t !== 'gfix'); }
function opDoors(lay, side) { return opsOf(lay, side).filter(opDoor).map(x => [Math.max(0, +x.u || 0), (+x.u || 0) + (+x.w || 3), x.c === 'g' && x.t !== 'gdoor' ? 2 : 1]); }
function opHit(lay, side, u0, u1) { return opsOf(lay, side).some(x => (+x.u || 0) < u1 - 0.05 && (+x.u || 0) + (+x.w || 3) > u0 + 0.05); }
/* 531 (owner: "projection pure mei nahi aa rha"): a fitted / shaped cabin — the projection runs along every outside edge of the whole shape that faces a projection side, not only the box's own side (never over the parapet, a room or the cabin itself) */
function projShape(pg, lay, L, W, H, dep, pj, FM, RF, XR) {
  const { polys, IN } = shapeIn(lay, L, W, XR), BK = Array.isArray(lay.blk) ? lay.blk : [], y = H + 0.1, design = pj.design || '', top = /glass/i.test(pj.top || '') ? mat('roofGlass') : mat('poly'), stp = /grid/i.test(design) ? 1.5 : 0.75;
  const DIR = { front: [0, 1], back: [0, -1], right: [1, 0], left: [-1, 0] }, want = pj.sides.map(sd => DIR[sd]).filter(Boolean), all = [[0, 0], [L, 0], [L, W], [0, W]];
  const free = (x, z) => !IN(x, z) && !onParapet(lay, x, z) && !BK.some(r => x > r[0] - 0.1 && x < r[2] + 0.1 && z > r[1] - 0.1 && z < r[3] + 0.1);
  const segs = []; for (const P of [all].concat(polys)) for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], dx = b[0] - a[0], dz = b[1] - a[1], ln = Math.hypot(dx, dz); if (ln < 0.3) continue;
    const ux = dx / ln, uz = dz / ln, n = Math.max(1, Math.ceil(ln / 0.25)); let nx = uz, nz = -ux; { const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (IN(mx + nx * 0.12, mz + nz * 0.12) && !IN(mx - nx * 0.12, mz - nz * 0.12)) { nx = -nx; nz = -nz; } }
    if (!want.some(w => w[0] * nx + w[1] * nz > 0.97)) continue; let run = null;
    const fin = () => { if (run && run[1] - run[0] > 0.9) segs.push({ A: [a[0] + ux * run[0], a[1] + uz * run[0]], ux, uz, nx, nz, len: run[1] - run[0] }); run = null; };
    for (let s = 0; s < n; s++) { const t0 = s / n * ln, t1 = (s + 1) / n * ln, tm = (t0 + t1) / 2, px = a[0] + ux * tm, pz = a[1] + uz * tm, ok = IN(px - nx * 0.12, pz - nz * 0.12) && free(px + nx * 0.15, pz + nz * 0.15) && free(px + nx * (dep - 0.1), pz + nz * (dep - 0.1));
      if (ok) { if (run && Math.abs(run[1] - t0) < 0.01) run[1] = t1; else { fin(); run = [t0, t1]; } } else fin(); } fin(); }
  if (!segs.length) return true;
  for (const g of segs) { const cg = { A: g.A, ux: g.ux, uz: g.uz, nx: g.nx, nz: g.nz }, sf = sideFrame('cut', L, W, cg), len = g.len;
    piece(pg, sf, -0.1, len + 0.1, y - 0.5, y, FM, 0.25, dep + 0.12);
    for (let u = 0.3; u < len; u += stp) { const [xa, za] = sf.at(u, 0.2), [xb, zb] = sf.at(u, dep + 0.1), m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.35, 1), RF); m.scale.z = Math.hypot(xb - xa, zb - za); m.position.set((xa + xb) / 2, y - 0.2, (za + zb) / 2); m.lookAt(xb, y - 0.2, zb); if (/slanted/i.test(design)) m.rotateZ(0.6); m.castShadow = true; pg.add(m); }
    piece(pg, sf, -0.1, len + 0.1, y + 0.02, y + 0.06, top, dep + 0.2, dep / 2);
    if (/hpl/i.test(pj.under || '')) piece(pg, sf, 0, len, y - 0.62, y - 0.55, mat('hpl'), dep, dep / 2 + 0.1);
    const lyp = /hpl/i.test(pj.under || '') ? y - 0.645 : y - 0.4; for (let u = Math.min(1.5, len / 2); u < len; u += 3) { const [lx, lz] = sf.at(u, dep / 2 + 0.1), [wx, wz] = sf.at(u, 0.04), l = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 16), mat('light')); l.position.set(lx, lyp, lz); l.userData.pjl = { wx, wz, nx: g.nx, nz: g.nz, solid: false }; pg.add(l); } }
  return true; }
function sideFrame(side, L, W, cg) {
  if (side === 'cut' && cg) return { at: (u, o) => [cg.A[0] + cg.ux * u + cg.nx * o, cg.A[1] + cg.uz * u + cg.nz * o], along: 'd', ang: Math.atan2(cg.uz, cg.ux) };
  // front: z = W, x = u (left → right); back: z = 0, x = u; right: x = L, z = W - u (front → back); left: x = 0, z = W - u
  if (side === 'front') return { at: (u, o) => [u, W + o], along: 'x' };
  if (side === 'back') return { at: (u, o) => [u, -o], along: 'x' };
  if (side === 'right') return { at: (u, o) => [L + o, W - u], along: 'z' };
  return { at: (u, o) => [-o, W - u], along: 'z' };
}
/* 521: runs of a side flush on an existing wall (planner lay.bw) — [u0, u1, its height above the cabin floor, how far its face is outside the cabin's outer line (− = the cabin runs into it)] */
export function bwRuns(lay, side, len) { return (((lay && lay.bw) || {})[side] || []).map(q => [Math.max(0, +q[0]), Math.min(len, +q[1]), +q[2] || 0, Math.max(-0.35, Math.min(0.35, +q[3] || 0))]).filter(q => q[1] - q[0] > 0.3); }
function inDep(BW, T, u0, u1) { const q = BW.find(r => u0 >= r[0] - 0.05 && u1 <= r[1] + 0.05); return q ? Math.max(T, 0.04 - q[3]) : T; }   /* 521: how far in the inside face is — on an existing wall it is that wall's face */
function piece(g, sf, a, e, y0, y1, m, t, off = 0) {   // a panel between u = a..e and height y0..y1, thickness t
  const [x0, z0] = sf.at(a, off), [x1, z1] = sf.at(e, off), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, len = Math.abs(e - a);
  if (sf.along === 'd') { const bx = box(g, len, y1 - y0, t, cx, (y0 + y1) / 2, cz, m); bx.rotation.y = -sf.ang; return bx; }   /* 361: the slanted wall */
  return sf.along === 'x' ? box(g, len, y1 - y0, t, cx, (y0 + y1) / 2, cz, m) : box(g, t, y1 - y0, len, cx, (y0 + y1) / 2, cz, m);
}
// 188: a big readable label (sprite) and floor symbols (swing arc / slide arrows) drawn on a canvas
function label(text, w = 3.4) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const x = cv.getContext('2d');
  x.fillStyle = 'rgba(255,255,255,0.92)'; const r = 28; x.beginPath(); x.moveTo(r, 4); x.arcTo(508, 4, 508, 124, r); x.arcTo(508, 124, 4, 124, r); x.arcTo(4, 124, 4, 4, r); x.arcTo(4, 4, 508, 4, r); x.fill();
  x.strokeStyle = '#C26445'; x.lineWidth = 5; x.stroke();
  x.fillStyle = '#2E2E2E'; let fs = 58; x.font = `700 ${fs}px Inter, Arial, sans-serif`; while (x.measureText(text).width > 470 && fs > 28) { fs -= 2; x.font = `700 ${fs}px Inter, Arial, sans-serif`; }
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 256, 66);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 })); sp.renderOrder = 10; return sp;   // flat on the wall, facing out
}
function floorSym(kind, len, dep) {   // a flat symbol inside the room: canvas bottom edge = the wall, up = into the room
  const cv = document.createElement('canvas'), px = 64; cv.width = Math.max(64, Math.round(len * px)); cv.height = Math.max(64, Math.round(dep * px)); const x = cv.getContext('2d'), W2 = cv.width, H2 = cv.height;
  x.strokeStyle = '#C26445'; x.fillStyle = '#C26445'; x.lineWidth = 7; x.setLineDash([]);
  const head = (x0, y0, ang) => { x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0 - 26 * Math.cos(ang - 0.45), y0 - 26 * Math.sin(ang - 0.45)); x.lineTo(x0 - 26 * Math.cos(ang + 0.45), y0 - 26 * Math.sin(ang + 0.45)); x.closePath(); x.fill(); };
  if (kind === 'swing' || kind === 'swing2') {   // door leaf(s) opening into the room: arc from the wall
    const leaves = kind === 'swing2' ? 2 : 1, lw = W2 / leaves;
    for (let i = 0; i < leaves; i++) { const hx = i === 0 ? 0 : W2, dir = i === 0 ? 1 : -1, rad = Math.min(lw, H2);
      x.setLineDash([14, 10]); x.beginPath(); x.arc(hx, H2, rad - 6, dir > 0 ? -Math.PI / 2 : Math.PI, dir > 0 ? 0 : -Math.PI / 2); x.stroke(); x.setLineDash([]);
      x.beginPath(); x.moveTo(hx, H2); x.lineTo(hx, H2 - rad + 6); x.stroke(); head(hx + dir * (rad - 6) * Math.cos(Math.PI / 4) , H2 - (rad - 6) * Math.sin(Math.PI / 4), dir > 0 ? -Math.PI * 0.75 + Math.PI : -Math.PI / 4 - Math.PI / 2); }
  } else {   // sliding / folding: arrows along the wall
    const y0 = H2 * 0.45; x.beginPath(); x.moveTo(40, y0); x.lineTo(W2 - 40, y0); x.stroke(); head(W2 - 14, y0, 0); head(14, y0, Math.PI);
    if (kind === 'fold') { x.beginPath(); for (let i = 0; i <= 6; i++) x.lineTo(40 + (W2 - 80) * i / 6, y0 + (i % 2 ? 22 : -22)); x.stroke(); }
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(len, dep), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; const g = new THREE.Group(); g.add(m); return g;
}
const BAY_LABEL = { puf: 'Wall', window: 'Wall + window', vent: 'Wall + vent', glass: 'Fixed glass', frost: 'Fixed glass (frosted)', door: 'Swing door', gdoor: 'Swing door · glass', pdouble: 'Swing door · double', double: 'Swing door · glass double', slide: 'Sliding door', fold: 'Tilt & fold door' };
function shadeHex(c, lay, side) {   // 188: wall finish + shade of one wall → a colour (WPC looks like wood)
  const wf = (lay.wall_fin || {})[side] || {}, fin = String(wf.fin || ''), sh = (c.shades || []).find(x => x.name === wf.shade) || (c.shades || [])[0];
  if (/wpc|laminate|wood/i.test(fin)) return 'wpc';
  return sh && sh.hex ? sh.hex : null;
}
function bayOf(c, k) { return (c.bays || []).find(b => b.key === k) || null; }
function spanOf(c, k) { const b = bayOf(c, k); return b ? Math.max(Math.trunc(+b.span || 1), 1) : 1; }

function build(c, lay, opts) {
  const g = new THREE.Group(), L = +lay.L, W = +lay.W, H = Math.min(+lay.hclear > 6 ? +lay.hclear : /^10/.test(lay.height || '') ? 10 : 8.5 /* 355 */, +lay.hcap > 6 ? +lay.hcap : 99) /* 351: lowered to fit under a chajja */, bay = +(c.bay || 4), FM = frameMat(lay), T = 0.246 /* 546 (owner): Aerocon 75 mm everywhere */, TI = 0.246, DH = lay.full_doors ? H : Math.min(8, H - 0.2);   // 327 (owner): PUF walls 50 mm (75 mm upgrade) inside the outer line; inside walls TI
  const tracks = Math.max(2, parseInt(lay.tracks || '2', 10) || 2);
  if (opts && opts.bare) {} else if (opts && opts.site && opts.site.kind === 'terrace') terrace(g, L, W, opts.site); else if (opts && opts.studio) { studio(g, L, W, lay, c); if (opts.look && opts.look.items && opts.look.items.length) { const lg = new THREE.Group(); lg.position.y = -0.6; g.add(lg); aroundOn(lg, { around: opts.look.items, nolab: true }, 0); } } else site(g, L, W);   // 299: Complete the look round the cabin   // 192: bare = the cabin alone (space planner)
  const PRE = new Set(g.children);   /* 361: the setting (terrace / studio) is never cut */
  box(g, L - 0.08, 0.6, W - 0.08, L / 2, -0.3, W / 2, mat('deck')).userData.under = 1;   /* 457: the MS base sits just inside; each side's skin below the wall is the wall's own finish */   /* 453 (owner: "niche black deck jaisa border kyu"): the MS base runs flush under the walls — no 3.6″ ledge round the cabin */
  const ff = String(lay.floor || ''), FL = /wood|plank|laminate/i.test(ff) ? floorTex('wood') : /no finish|client/i.test(ff) ? mat('cement') : /granite/i.test(ff) ? floorTex('granite', L, W) : /tile/i.test(ff) ? floorTex('tiles', L, W) : /vinyl/i.test(ff) || !ff ? floorTex('vinyl') : mat('floor');   /* 502: none picked = vinyl (the price takes the first floor, vinyl); tiles / granite their own look */   // 188: floor finish
  { const fm9 = box(g, L - 0.06, 0.05, W - 0.06, L / 2, 0.02, W / 2, FL, false); fm9.userData.under = 1; fm9.name = 'cfloor'; }   /* 457: its edge never shows outside the wall */
  /* 428 (owner): the deck under the projection — MS frame + cement board at the cabin floor level, its own floor finish (lay.proj.floor, else the cabin's) */
  const pjS = false && lay.proj && Array.isArray(lay.proj.sides) && lay.proj.floor !== 'none' && c && c.proj && c.proj.deck ? lay.proj.sides.filter(x => SIDES.includes(x)) : [], pjD = +(c && c.proj && c.proj.depth || 1.5);
  if (pjS.length) { const pf = String((lay.proj && lay.proj.floor) || lay.floor || ''), PF = /wood|plank|laminate/i.test(pf) ? floorTex('wood') : /no finish|client/i.test(pf) ? mat('cement') : /vinyl/i.test(pf) ? floorTex('vinyl') : mat('floor'), near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05;
    for (const sd of pjS) { const sf = sideFrame(sd, L, W), ln = sd === 'front' || sd === 'back' ? L : W, p0 = sf.at(0, 0), p1 = sf.at(ln, 0); let e0 = 0, e1 = 0;
      for (const s2 of pjS) { if (s2 === sd) continue; const f2 = sideFrame(s2, L, W), l2 = s2 === 'front' || s2 === 'back' ? L : W, q = [f2.at(0, 0), f2.at(l2, 0)], ord = SIDES.indexOf(sd) < SIDES.indexOf(s2); if (q.some(x => near(x, p0)) && ord) e0 = pjD; if (q.some(x => near(x, p1)) && ord) e1 = pjD; }   /* the corner square once */
      const db = piece(g, sf, -e0, ln + e1, -0.6, -0.01, mat('deck'), pjD, pjD / 2); db.userData.under = 1; db.name = 'pdeck'; piece(g, sf, -e0, ln + e1, -0.01, 0.045, PF, pjD - 0.02, pjD / 2 + 0.01).userData.under = 1; } }
  // 188: deck profile lights along the deck edge on the sides picked
  for (const sd of (Array.isArray(lay.deck_lights) ? lay.deck_lights : [])) { if (!SIDES.includes(sd)) continue; const sf = sideFrame(sd, L, W), ln = sd === 'front' || sd === 'back' ? L : W; const st = piece(g, sf, pjS.includes(sd) ? -0.25 : 0.05, pjS.includes(sd) ? ln + 0.25 : ln - 0.05, -0.2, -0.12, mat('light'), 0.05, pjS.includes(sd) ? pjD + 0.02 : 0.025);   /* 457 (owner: "deck ki profile light bahar hai"): no deck there → on the cabin's own base edge */ st.castShadow = false; st.name = 'decklight'; }
  const walls = new THREE.Group(); walls.name = 'walls'; g.add(walls);
  const labels = new THREE.Group(); labels.name = 'labels'; g.add(labels);   // 188: "Wall", "Fixed glass", "Swing door"… + door direction on the floor
  const hits = new THREE.Group(); hits.name = 'hits'; g.add(hits);
  const wallOf = {}, CG = cutGeo(c, lay), XS = opts && opts.sub ? [] : extSides(lay, L, W);   /* 361 · 532: the joined area's walls are sides too */
  for (const side of (CG && (lay.walls || {}).cut ? SIDES.concat(['cut']) : SIDES).concat(XS.map(x => x.id))) {
    const XG = XS.find(x => x.id === side) || null, CGs = XG || CG;
    const wg = new THREE.Group(); wg.name = 'wall-' + side; walls.add(wg); wallOf[side] = wg;
    const ks = XG ? Array(Math.max(1, Math.ceil(XG.len / bay - 1e-6))).fill('puf') : (lay.walls || {})[side] || [], len = XG ? XG.len : side === 'cut' ? CG.len : side === 'front' || side === 'back' ? L : W, sf0 = sideFrame(XG ? 'cut' : side, L, W, CGs), sf = { at: (u, o) => sf0.at(u, o - T / 2), along: sf0.along, ang: sf0.ang };   // 327: the wall stands inside the cabin's outer line
    const sh = shadeHex(c, lay, side), WM = sh === 'wpc' ? mat('wpc') : sh ? mat(sh) : mat('puf');   // 188: wall finish / shade
    if (side !== 'cut' || CG) { const [sa, se] = cutU(CG, side, 0, len); for (const [a3, e3] of uMinus(sa, se, ((lay.open || {})[side] || []).map(q => [+q[0], +q[1]]))) if (e3 - a3 > 0.05) { const sk = piece(wg, sf0, a3, e3, -0.6, 0.002, WM, 0.03, -0.011); sk.userData.under = 1; sk.userData.skin = side; } }   /* 457 (owner: "deck walls wale hisse mei walls wale color ya cladding ki, black nahi") */
    const S0 = Math.max(0, +((lay.sill || {})[side]) || 0);   // 302 (owner): a side on the parapet rests on it — frame, glass and wall start at the parapet top
    let prevSolid = false, prevGl = false, endU = null, endSolid = true; const runs = [], wide = Array.isArray(lay.wide) && lay.wide.includes(side), gRuns = [], cRuns = [];   // 269 (owner): a wide side = one long glass run with MS posts every ~10 ft
    const OPN = ((lay.open || {})[side] || []).map(q => [Math.max(0, +q[0]), Math.min(len, +q[1])]).filter(q => q[1] - q[0] > 0.5);   /* 352: where a joined gap opens the wall */
    const BWR = bwRuns(lay, side, len);   /* 444 (owner): flush on a stairs room / room / lift — that wall is the cabin's wall there; above a lower one an Aerocon infill to the roof */
    const OPS = opsOf(lay, side).map(x => { const u0 = Math.max(0, +x.u || 0), u1 = Math.min(len, u0 + (+x.w || 3)), y0 = x.c === 'g' ? S0 : x.c === 'd' ? 0 : Math.max(+x.s || 3, S0 ? S0 + 0.1 : 0.3), y1 = x.c === 'g' ? H : x.c === 'd' ? Math.min(H - 0.1, +x.h || 7) : Math.min(H - 0.3, y0 + (+x.h || 3.5)); return [u0, u1, y0, y1]; }).filter(q => q[1] - q[0] > 0.3).sort((p, q) => p[0] - q[0]);   /* 520 (owner): the wall is cut where the glass / doors / windows are */
    const wallCut = (a, e, y0b, y1b) => { const hs = OPS.filter(q => q[0] < e - 0.01 && q[1] > a + 0.01); if (!hs.length) return piece(wg, sf, a, e, y0b, y1b, WM, T); let cur = a;
      for (const q of hs) { const q0 = Math.max(a, q[0]), q1 = Math.min(e, q[1]); if (q0 > cur + 0.01) piece(wg, sf, cur, q0, y0b, y1b, WM, T); if (q[2] > y0b + 0.01) piece(wg, sf, q0, q1, y0b, q[2], WM, T); if (q[3] < y1b - 0.01) piece(wg, sf, q0, q1, q[3], y1b, WM, T); cur = Math.max(cur, q1); }
      if (e > cur + 0.01) piece(wg, sf, cur, e, y0b, y1b, WM, T); };
    for (let i = 0; i < ks.length;) {
      const k = ks[i], b = bayOf(c, k), sp = spanOf(c, k), [a, e] = cutU(CG, side, i * bay, Math.min((i + sp) * bay, len)), solid = !b || (!b.glass && !b.door);
      if (k === 'open' || k === 'cutx' || e - a < 0.05) { prevSolid = false; prevGl = false; i += sp; continue; }   /* 360: open into the wing / 361: cut off — no wall */
      const post = (u) => piece(wg, sf, u - 0.06, u + 0.06, S0, H, FM, T + 0.04);
      { const bw = BWR.filter(q => q[0] < e - 0.05 && q[1] > a + 0.05); if (bw.length) { const AE = M.aero || (M.aero = new THREE.MeshStandardMaterial({ color: 0xD3CFC6, roughness: 0.92 })); AE.userData.keep = 1;
          for (const [p0, p1] of uMinus(a, e, bw)) if (p1 - p0 > 0.04) wallCut(p0, p1, 0, H);   /* 553 (owner: "2D mei three track glass, 3D mei wall"): the rest of a bay beside an existing wall is cut for glass / doors / windows too */
          for (const q of bw) { const p0 = Math.max(a, q[0]), p1 = Math.min(e, q[1]), of = q[3]; if (p1 - p0 <= 0.04) continue;   /* 521 (owner: "aerocon existing wall se flush aage badhe, overlap na kare; andar cabin ki wall jaisi"): the Aerocon stands on the existing wall, its face in line with that wall's face — and inside, that face is finished like a cabin wall (paint / wallpaper / the wall's own 2D) */
            if (q[2] < H - 0.05) { const m = piece(wg, sf0, p0, p1, Math.max(0, q[2]), H, AE, T, of + T / 2); m.userData.keep = 1; m.userData.par = 1; m.name = 'aerocon'; }
            const sk = of + T >= 0.04 ? piece(wg, sf0, p0, p1, 0, H, WM, of + T, (of - T) / 2) : piece(wg, sf0, p0, p1, 0, H, WM, 0.04, of - 0.02); sk.userData.bwIn = 1; sk.userData.par = 1; }   /* 528 (owner: "aerocon wall alag se bahar nikli, ek wall jaisi nahi"): the lining fills from the existing wall's face to the cabin's own inner wall line — one flat wall with the rest of that side */
          prevSolid = true; prevGl = false; endU = e; endSolid = true; i += sp; continue; } }
      { const ov = OPN.find(q => q[0] < e - 0.2 && q[1] > a + 0.2); if (ov) { const p0 = Math.max(a, ov[0]), p1 = Math.min(e, ov[1]); if (p0 > a + 0.05) piece(wg, sf, a, p0, 0, H, WM, T); if (p1 < e - 0.05) piece(wg, sf, p1, e, 0, H, WM, T); /* 420 (owner: one unit): no post / header where the gap opens — the cabin and its gap are one room */ prevSolid = false; prevGl = false; i += sp; continue; } }   // 332 (owner: "pattiyan kyu"): on a parapet side the post starts at the sill — below it the knee wall hides it   // 329 (owner): MS posts run from the floor on every side, parapet sides too — the glass starts after the frame
      if (!XG) { const hb = piece(hits, sf, a + 0.05, e - 0.05, 0, H, mat('hit'), 0.8); hb.userData = { bay: { side, i } }; hb.castShadow = false; }
      const gl = !!(b && b.glass && !b.door); if (gl || k === 'window') { const c9 = cRuns[cRuns.length - 1]; if (c9 && Math.abs(c9[1] - a) < 0.05) c9[1] = e; else cRuns.push([a, e]); }   /* 365: glass to curtain */
      if (wide && gl) { const r0 = gRuns[gRuns.length - 1]; if (r0 && prevGl && r0[1] === a) r0[1] = e; else gRuns.push([a, e]); }
      if ((i === 0 ? !solid : !(prevSolid && solid)) && !(wide && gl && prevGl && i > 0)) post(a);   // 333 (owner): no black post on a solid wall, not even at the corner — only beside doors / glass   // 188: no steel posts inside a run of solid wall — only at corners and beside doors / glass
      prevSolid = solid; prevGl = gl; endU = e; endSolid = solid;   /* 380: where the last drawn panel ends */
      { const lt = BAY_LABEL[k] || BAY_LABEL[String(k).replace(/\d+$/, '')] || (b && b.name) || 'Wall', run = runs[runs.length - 1];   // one label per run of the same kind (not one per panel)
        if (run && run.t === lt && run.e === a && !(b && b.door)) run.e = e; else runs.push({ t: lt, a, e });
        if (b && b.door) { const kind = /^slide/.test(k) ? 'slide' : /^fold/.test(k) ? 'fold' : sp > 1 || k === 'double' || k === 'pdouble' ? 'swing2' : 'swing', dep = kind === 'slide' || kind === 'fold' ? 1.6 : Math.min(e - a - 0.2, 3.2);
          const fs = floorSym(kind, e - a - 0.2, dep), [fx, fz] = sf.at((a + e) / 2, -dep / 2 - 0.2); fs.position.set(fx, 0.08, fz); fs.rotation.y = (side === 'cut' || XG) ? Math.atan2(CGs.nx, CGs.nz) : side === 'front' ? 0 : side === 'back' ? Math.PI : side === 'right' ? Math.PI / 2 : -Math.PI / 2; labels.add(fs); } }
      if (!b || (!b.glass && !b.door)) {
        wallCut(a, e, 0, H);   // 330 (owner): a solid panel on a parapet side runs floor to roof — one seamless wall inside, no black strip
        if (k === 'window') { const z = (lay.winsz || {})[side + ':' + i];   /* 356: each window its own width / height / height from the floor */
          let x0 = a + (e - a) * (S0 ? 0.1 : 0.18), x1 = e - (e - a) * (S0 ? 0.1 : 0.18), w0 = S0 ? S0 + 0.35 : 3, w1 = 6.4;
          if (z) { const ww = Math.min(+z[0] || 2.5, e - a - 0.3), m = (a + e) / 2; x0 = m - ww / 2; x1 = m + ww / 2; w0 = Math.max(+z[2] || 3, S0 ? S0 + 0.1 : 0.3); w1 = Math.min(H - 0.3, w0 + (+z[1] || 3.5)); }
          piece(wg, sf, x0, x1, w0, w1, mat('glass'), T + 0.06, 0.01); piece(wg, sf, x0, x1, w0 - 0.06, w0, FM, T + 0.1); piece(wg, sf, x0, x1, w1, w1 + 0.06, FM, T + 0.1); piece(wg, sf, x0 - 0.06, x0, w0, w1, FM, T + 0.1); piece(wg, sf, x1, x1 + 0.06, w0, w1, FM, T + 0.1); piece(wg, sf, (x0 + x1) / 2 - 0.03, (x0 + x1) / 2 + 0.03, w0, w1, FM, T + 0.1); }   // 302: on the parapet a big window from just above it
        if (k === 'vent') piece(wg, sf, a + (e - a) * 0.3, e - (e - a) * 0.3, 6.6, 7.5, mat('glass'), T + 0.06);
      } else if (b.door) {
        const fold = /^fold/.test(k), slide = /^slide/.test(k), leaves = fold ? Math.max(3, +((lay.leaves || {})[side]) || Math.max(3, Math.round((e - a) / 3))) : slide ? tracks : sp > 1 ? 2 : 1, dh = Math.min(DH, H);   /* 359: tilt & fold = the glass panels the customer picked */
        if (dh < H) piece(wg, sf, a, e, dh, H, WM, T);   // PUF above a standard 8 ft door
        piece(wg, sf, a, e, dh - 0.08, dh, FM, T + 0.06);
        for (let j = 0; j < leaves; j++) {
          const la = a + 0.08 + j * (e - a - 0.16) / leaves, le = a + 0.08 + (j + 1) * (e - a - 0.16) / leaves, off = slide ? (j % 2 ? 0.06 : -0.06) : 0;
          piece(wg, sf, la, le, 0.05, dh - 0.1, b.glass ? (lay.use === 'wash' ? dfrMat() : mat('glass')) : mat('pufIn'), 0.12, off).userData.door = 1;   /* 368: a washroom pod's aluminium door has frosted glass */   /* 349: themes find doors by this tag (a glass door the same height as the fixed glass looked like a window) */
          piece(wg, sf, la, la + 0.08, 0.05, dh - 0.1, FM, 0.16, off); piece(wg, sf, le - 0.08, le, 0.05, dh - 0.1, FM, 0.16, off);
          piece(wg, sf, la, le, 0.05, 0.15, FM, 0.16, off); piece(wg, sf, la, le, dh - 0.2, dh - 0.1, FM, 0.16, off);
        }
        if (fold) { const fd = (lay.fdir || {})[side] || 'r', W1 = (e - a - 0.16) / leaves;   /* 359: a handle on every second panel, on the side away from where they stack */
          for (let j = 0; j < leaves; j++) { const la = a + 0.08 + j * W1, hx = fd === 'l' ? la + W1 - 0.18 : fd === 'r' ? la + 0.18 : (j < leaves / 2 ? la + W1 - 0.18 : la + 0.18); if (fd === 's' ? (j === Math.floor(leaves / 2) - 1 || j === Math.floor(leaves / 2)) : (fd === 'r' ? j === 0 : j === leaves - 1) || j % 2 === 1) piece(wg, sf, hx - 0.02, hx + 0.02, 3.3, 4.2, mat('steel'), 0.3); } }
        else piece(wg, sf, (a + e) / 2 - 0.02, (a + e) / 2 + 0.02, 3.3, 4.2, mat('steel'), 0.3);   // handle
      } else {
        piece(wg, sf, a, e, S0, H, k === 'frost' ? mat('frost') : mat('glass'), 0.1);
        piece(wg, sf, a, e, S0, S0 + 0.12, FM, T); piece(wg, sf, a, e, H - 0.12, H, FM, T);
      }
      i += sp;
    }
    if (endU != null && !endSolid) piece(wg, sf, endU - 0.06, endU + 0.06, S0, H, FM, T + 0.04);   /* 380 (owner: "alag se khamba"): the end post goes where the last drawn panel ends — a cut corner / wing at the end left a lone post at the old corner */   // 333: end post only when the last bay is glass / a door
    if (S0) { let i2 = 0; while (i2 < ks.length) { const k2 = ks[i2], b2 = bayOf(c, k2), sp2 = spanOf(c, k2), [a2, e2] = cutU(CG, side, i2 * bay, Math.min((i2 + sp2) * bay, len)); if (b2 && (b2.glass || b2.door) && k2 !== 'cutx' && k2 !== 'open' && e2 - a2 > 0.05) for (const [a3, e3] of uMinus(a2, e2, OPN.concat(BWR))) { piece(wg, sf, a3, e3, 0, S0, WM, T); piece(wg, sf, a3, e3, S0 - 0.06, S0 + 0.04, FM, T * 0.4, T * 0.3);   /* 332: the glass profile sits on the outer half only — inside the knee wall runs up clean */ } i2 += sp2; } }   // 329 / 330: under a glass bay on a parapet side a PUF knee wall + the MS profile the glass sits on (only there — solid walls stay seamless)
    for (const [ga, ge] of gRuns) { const n = Math.ceil((ge - ga) / 10 - 0.01); for (let j = 1; j < n; j++) { const u = ga + (ge - ga) * j / n; piece(wg, sf, u - 0.08, u + 0.08, 0, H, FM, T + 0.06); } }
    if (XG) runs.length = 0;
    if (lay.v2) { runs.length = 0; for (const x of opsOf(lay, side)) { const u0 = Math.max(0, +x.u || 0), u1 = Math.min(len, u0 + (+x.w || 3)); if (u1 - u0 > 1) runs.push({ t: x.c === 'd' ? (x.t === 'd2' ? 'Double door' : 'Door') + (x.m === 'g' ? ' · glass' : '') : x.c === 'g' ? ({ gsl: 'Sliding glass', gfold: 'Tilt & fold', gdoor: 'Glass swing door' })[x.t] || 'Fixed glass' : 'Window', a: u0, e: u1 }); } }   /* 520: labels on the openings */
    for (const r of runs) { const lb = label(r.t, Math.min(3.8, Math.max(2.8, r.e - r.a - 0.4))), [lx, lz] = sf.at((r.a + r.e) / 2, T / 2 + 0.16); lb.position.set(lx, 4.4, lz);
      lb.rotation.y = (side === 'cut' || XG) ? Math.atan2(CGs.nx, CGs.nz) : side === 'front' ? 0 : side === 'back' ? Math.PI : side === 'right' ? Math.PI / 2 : -Math.PI / 2; labels.add(lb); }
    for (const x of (Array.isArray(lay.wins) ? lay.wins : [])) {   /* 295 (owner): windows anywhere on a solid wall, any size — fixed / sliding 2 or 3 track / casement; a corner (L) window runs to the corner on both sides · 520: glass + doors too */
      if (!x || x.side !== side) continue; const u0 = Math.max(0, +x.u || 0), u1 = Math.min(len, u0 + (+x.w || 3)); if (u1 - u0 < 0.5) continue;
      const tt = T + 0.1, fr = 0.07, MS = x.mesh ? (() => { const k = 'mesh_' + (x.mc || 'black') + (x.mesh === 'roll' ? 'r' : 'p'); if (!M[k]) { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; const g2 = cv.getContext('2d'), col = x.mc === 'white' ? '#E8E8E4' : x.mc === 'grey' ? '#8A8A86' : '#262626'; g2.fillStyle = col; g2.globalAlpha = 0.55; for (let i = 0; i < 64; i += 4) g2.fillRect(i, 0, 1, 64); g2.globalAlpha = 0.35; for (let j = 0; j < 64; j += 4) g2.fillRect(0, j, 64, 1); if (x.mesh !== 'roll') { g2.globalAlpha = 0.6; for (let i = 0; i < 64; i += 16) g2.fillRect(i, 0, 2, 64); } const tx = new THREE.CanvasTexture(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(4, 4); M[k] = new THREE.MeshStandardMaterial({ map: tx, transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 0.9 }); M[k].userData.keep = 1; } return M[k]; })() : null;
      if (x.c === 'g') {   /* glass, full height — splits into 3–4 ft panels by itself */
        const tr = Math.max(2, Math.min(4, parseInt(x.tr, 10) || 2)), n = Math.max(x.t === 'gsl' ? tr : x.t === 'gfold' ? 2 : 1, Math.ceil((u1 - u0) / 4 - 1e-6)), pw = (u1 - u0) / n, y0 = S0, gm = x.fr ? mat('frost') : mat('glass'), mv = x.t === 'gsl' || x.t === 'gfold' || x.t === 'gdoor';
        piece(wg, sf, u0, u1, y0, y0 + 0.12, FM, tt); piece(wg, sf, u0, u1, H - 0.12, H, FM, tt); piece(wg, sf, u0, u0 + 0.1, y0, H, FM, tt); piece(wg, sf, u1 - 0.1, u1, y0, H, FM, tt);
        for (let j = 0; j < n; j++) { const la = u0 + j * pw, le = la + pw, off = x.t === 'gsl' ? ((j % tr) - (tr - 1) / 2) * 0.07 : 0, gp = piece(wg, sf, la + 0.04, le - 0.04, y0 + 0.1, H - 0.1, gm, 0.08, off); if (mv) gp.userData.door = 1;
          if (j) piece(wg, sf, la - 0.035, la + 0.035, y0, H, FM, x.t === 'gsl' ? 0.12 : tt, off);
          if (x.t === 'gsl' || x.t === 'gfold') { piece(wg, sf, la + 0.04, la + 0.1, y0 + 0.1, H - 0.1, FM, 0.12, off); piece(wg, sf, le - 0.1, le - 0.04, y0 + 0.1, H - 0.1, FM, 0.12, off); }
          if ((x.t === 'gsl' && j % 2 === 0) || (x.t === 'gfold' && j % 2 === 1)) { const hx = j % 2 ? la + 0.2 : le - 0.2; piece(wg, sf, hx - 0.02, hx + 0.02, 3.3, 4.2, mat('steel'), 0.3, off); } }
        if (x.t === 'gdoor') { const hx = u0 + Math.min(3, u1 - u0) - 0.25; piece(wg, sf, hx - 0.02, hx + 0.02, 3.3, 4.2, mat('steel'), 0.3); }
        cRuns.push([u0, u1]); if (MS) piece(wg, sf, u0 + 0.1, u1 - 0.1, y0 + 0.12, H - 0.12, MS, 0.01, -T / 2 - 0.06);
        { const [fx, fz] = sf.at((u0 + u1) / 2, -1); if (mv && x.t !== 'gdoor') { const fs = floorSym(x.t === 'gfold' ? 'fold' : 'slide', u1 - u0 - 0.2, 1.6); fs.position.set(fx, 0.08, fz - 0); fs.rotation.y = XG ? Math.atan2(XG.nx, XG.nz) : side === 'front' ? 0 : side === 'back' ? Math.PI : side === 'right' ? Math.PI / 2 : -Math.PI / 2; const [gx, gz] = sf.at((u0 + u1) / 2, -0.8 - 0.2); fs.position.set(gx, 0.08, gz); labels.add(fs); } }
        continue; }
      if (x.c === 'd') {   /* a door — single / double, glass or solid */
        const dh = Math.min(H - 0.1, +x.h || 7), two = x.t === 'd2', lv = two ? 2 : 1, gl = x.m === 'g', lw = (u1 - u0 - 0.16) / lv;
        piece(wg, sf, u0, u0 + 0.08, 0, dh, FM, tt); piece(wg, sf, u1 - 0.08, u1, 0, dh, FM, tt); piece(wg, sf, u0, u1, dh - 0.08, dh, FM, tt);
        for (let j = 0; j < lv; j++) { const la = u0 + 0.08 + j * lw, le = la + lw; const dp = piece(wg, sf, la + 0.02, le - 0.02, 0.05, dh - 0.1, gl ? (lay.use === 'wash' ? dfrMat() : mat('glass')) : mat('pufIn'), gl ? 0.08 : 0.14); dp.userData.door = 1;
          if (gl) { piece(wg, sf, la, la + 0.08, 0.05, dh - 0.1, FM, 0.16); piece(wg, sf, le - 0.08, le, 0.05, dh - 0.1, FM, 0.16); piece(wg, sf, la, le, 0.05, 0.2, FM, 0.16); piece(wg, sf, la, le, dh - 0.2, dh - 0.1, FM, 0.16); }
          const hx = two ? (j ? la + 0.2 : le - 0.2) : le - 0.25; piece(wg, sf, hx - 0.02, hx + 0.02, 3.2, 4.1, mat('steel'), 0.3); }
        const fs = floorSym(two ? 'swing2' : 'swing', u1 - u0 - 0.2, Math.min(u1 - u0 - 0.2, 3.2)), [fx, fz] = sf.at((u0 + u1) / 2, -Math.min(u1 - u0, 3.2) / 2 - 0.2); fs.position.set(fx, 0.08, fz); fs.rotation.y = XG ? Math.atan2(XG.nx, XG.nz) : side === 'front' ? 0 : side === 'back' ? Math.PI : side === 'right' ? Math.PI / 2 : -Math.PI / 2; labels.add(fs);
        if (MS) piece(wg, sf, u0 + 0.08, u1 - 0.08, 0.05, dh - 0.08, MS, 0.01, -T / 2 - 0.06);
        continue; }
      const w0 = Math.max(+x.s || 3, S0 ? S0 + 0.1 : 0.3), w1 = Math.min(H - 0.3, w0 + (+x.h || 3.5)), t = x.t || 'slide2', atS = u0 < 0.05, atE = u1 > len - 0.05;
      const gm = piece(wg, sf, u0, u1, w0, w1, mat('glass'), 0.08, 0.01); gm.userData.win = 1;
      piece(wg, sf, u0, u1, w0 - fr, w0, FM, tt); piece(wg, sf, u0, u1, w1, w1 + fr, FM, tt);
      if (!atS || !x.cr) piece(wg, sf, u0, u0 + fr, w0, w1, FM, tt); else piece(wg, sf, u0, u0 + 0.04, w0, w1, FM, tt);
      if (!atE || !x.cr) piece(wg, sf, u1 - fr, u1, w0, w1, FM, tt); else piece(wg, sf, u1 - 0.04, u1, w0, w1, FM, tt);
      const n = t === 'slide3' ? 3 : t === 'fixed' ? 1 : 2; for (let j = 1; j < n; j++) { const m = u0 + (u1 - u0) * j / n; piece(wg, sf, m - 0.04, m + 0.04, w0, w1, FM, tt + 0.03); }
      /* 530 (owner): no handles / pulls drawn on windows */
      if (MS) piece(wg, sf, u0 + 0.05, u1 - 0.05, w0, w1, MS, 0.01, -T / 2 - 0.06);
      cRuns.push([u0, u1]); }
    cRuns.sort((p, q) => p[0] - q[0]);
    curtains(wg, sf, cRuns, lay, H, T);   /* 365 */
    { const [ox, oz] = sf0.at(0, 0), [ix, iz] = sf0.at(0, -1), fi = sf0.along === 'd' ? ((-Math.sin(sf0.ang)) * (ix - ox) + Math.cos(sf0.ang) * (iz - oz) > 0 ? 4 : 5) : Math.abs(ix - ox) > Math.abs(iz - oz) ? (ix > ox ? 0 : 1) : (iz > oz ? 4 : 5), PM = mat('puf');   /* 532: a slanted / joined wall is a rotated box — its inside face is local ±z */   // 331 (owner): the wall finish / shade is outside only — the face looking into the cabin stays plain PUF
      wg.children.forEach(o => { if (!o.isMesh || o.material !== WM) return; o.userData.inF = fi; if (S0 || (XG && XG.par)) o.userData.par = 1; if (WM !== PM) o.material = [0, 1, 2, 3, 4, 5].map(i => i === fi ? PM : WM); }); }
  }
  // roof (+ lights on the ceiling: always included) and false ceiling
  const roof = new THREE.Group(); roof.name = 'roof'; g.add(roof);
  const rm = /glass/i.test(lay.roof || '') ? mat('roofGlass') : /metal/i.test(lay.roof || '') ? mat('roofMetal') : mat('roofPuf');
  box(roof, L + 0.5, 0.45, W + 0.5, L / 2, H + 0.22, W / 2, rm);
  try { extDraw(g, roof, lay, L, W, H, T, mat('puf'), FL, rm); } catch (e) { console.warn(e); }   /* 418 */
  if (!/glass/i.test(lay.roof || '')) { try { roofSheet(roof, lay, L, W, H, CG); } catch (e) { console.warn(e); } }   /* 419 (owner): from above the roof is a grey trapezoidal metal sheet */
  if (/glass/i.test(lay.roof || '')) {   // a glass roof sits on MS members: purlins every ~2 ft across, a ridge beam along — never one big sheet of glass
    const n = Math.max(2, Math.round(L / 2)); for (let i = 1; i < n; i++) box(roof, 0.16, 0.32, W + 0.3, i * L / n, H + 0.02, W / 2, FM, false)
    const m = Math.max(1, Math.round(W / 5)); for (let j = 1; j <= m; j++) box(roof, L + 0.3, 0.2, 0.14, L / 2, H + 0.08, j * W / (m + 1), FM, false)
  }
  const EDG = cabEdges(lay, L, W, CG); if (EDG) EDG.forEach(([x0, z0, x1, z1, nx, nz, ea, eb]) => { const l = Math.hypot(x1 - x0, z1 - z0); if (l < 0.05) return; const ux = (x1 - x0) / l, uz = (z1 - z0) / l, sh = ((eb || 0) - (ea || 0)) / 2; const fb = box(roof, l + (ea || 0) + (eb || 0), 0.62, 0.3, (x0 + x1) / 2 + ux * sh + nx * 0.25, H + 0.31, (z0 + z1) / 2 + uz * sh + nz * 0.25, FM); fb.rotation.y = -Math.atan2(z1 - z0, x1 - x0); fb.userData.noclip = 1; }); if (EDG) g.userData.edges = EDG;   /* 420 (owner: one unit): the roof edge trim runs round the real outline — none across the joined gap */
  else { [[-0.25, W / 2, 0.3, W + 0.5], [L + 0.25, W / 2, 0.3, W + 0.5]].forEach(([x, z, w, d]) => box(roof, w, 0.62, d, x, H + 0.31, z, FM));   /* 474: trim a touch taller than the roof sheet's ribs — their ends no longer show over it as teeth */
  [[L / 2, -0.25, L + 0.8, 0.3], [L / 2, W + 0.25, L + 0.8, 0.3]].forEach(([x, z, w, d]) => box(roof, w, 0.62, d, x, H + 0.31, z, FM));   /* 474: trim a touch taller than the roof sheet's ribs — their ends no longer show over it as teeth */ }
  const items = lay.items || {}, ceil = +items.ceiling > 0, pufU = !ceil && !/glass|metal/i.test(lay.roof || ''), ly = ceil ? H - 0.62 : pufU ? H - 0.34 : H - 0.03;   /* 353: lights hang under the MS frame */
  let LP = null;   /* 354: lights placed by the roof / ceiling (mini surface lights on the MS frame, downlights in the PVC band) */
  if (pufU) {   /* 353 (owner): a PUF roof seen from inside = plain white ribbed liner (1 m panels) on an MS frame that shows below it */
    const ug = new THREE.Group(); ug.name = 'pufUnder'; roof.add(ug); const LN = mat(0xF6F5F1), RB = mat(0xE7E5DF);
    box(ug, L - 0.1, 0.02, W - 0.1, L / 2, H - 0.012, W / 2, LN, false);
    for (let x = 0.55; x < L - 0.1; x += 0.55) box(ug, 0.05, 0.025, W - 0.12, x, H - 0.03, W / 2, RB, false);   // liner ribs
    for (let x = 3.28; x < L - 0.3; x += 3.28) box(ug, 0.03, 0.04, W - 0.12, x, H - 0.04, W / 2, mat(0xCFCCC4), false);   // panel joints
    const pw = 0.16, ph = 0.33, py = H - 0.02 - ph / 2;
    box(ug, L - 0.1, ph, pw, L / 2, py, 0.05 + pw / 2, FM, false); box(ug, L - 0.1, ph, pw, L / 2, py, W - 0.05 - pw / 2, FM, false);   // ring beam on the walls
    box(ug, pw, ph, W - 0.1, 0.05 + pw / 2, py, W / 2, FM, false); box(ug, pw, ph, W - 0.1, L - 0.05 - pw / 2, py, W / 2, FM, false);
    const n = Math.max(1, Math.round(L / 4)), PX = []; for (let i = 1; i < n; i++) { box(ug, 0.13, 0.28, W - 0.3, i * L / n, H - 0.16, W / 2, FM, false); PX.push(i * L / n); }   // MS purlins across, ~4 ft apart
    if (W > 11) box(ug, L - 0.3, 0.3, 0.13, L / 2, H - 0.17, W / 2, FM, false);   // a beam along the middle on wide cabins
    if (!PX.length) PX.push(0.05 + pw / 2, L - 0.05 - pw / 2);   /* 354 (owner): mini surface lights fixed on the MS purlins */
    const nz = Math.max(1, Math.round((W - 1) / 3.2)); LP = []; PX.forEach(x => { for (let j = 0; j < nz; j++) { const z = (j + 0.5) * W / nz; if (W > 11 && Math.abs(z - W / 2) < 0.4) continue; LP.push([x, H - 0.30, z, 's']); } });
  }
  if (ceil) { const cg = new THREE.Group(); cg.name = 'ceiling'; g.add(cg); const ct = String(lay.ceiling_type || '');   // 188: the false ceiling type shows
    if (/pvc/i.test(ct)) {   /* 354 (owner): PVC panel ceiling, modern — a drop band all round with downlights, a raised panel field with a warm cove, fine panel grooves, two linear LED lines */
      const wd = /wood/i.test(ct), BM = mat(0xF7F6F2), PV = wd ? mat(0x8E6545) : mat(0xEDECE7), GR = wd ? mat(0x4A3020) : mat(0xB7B3AA), B = Math.min(1.2, Math.max(0.8, Math.min(L, W) * 0.12)), y0 = H - 0.62, y1 = H - 0.36, x0 = 0.15, z0 = 0.15, x1 = L - 0.15, z1 = W - 0.15, fl = x1 - x0 - 2 * B, fw = z1 - z0 - 2 * B;
      box(cg, x1 - x0, 0.08, B, L / 2, y0, z0 + B / 2, BM, false); box(cg, x1 - x0, 0.08, B, L / 2, y0, z1 - B / 2, BM, false); box(cg, B, 0.08, fw, x0 + B / 2, y0, W / 2, BM, false); box(cg, B, 0.08, fw, x1 - B / 2, y0, W / 2, BM, false);
      box(cg, fl, 0.05, fw, L / 2, y1, W / 2, PV, false);   // the raised panel field
      for (let z = z0 + B + 0.5; z < z1 - B - 0.2; z += 0.5) box(cg, fl - 0.04, 0.012, 0.026, L / 2, y1 - 0.03, z, GR, false);   // 6 in panel joints
      [[fl, 0.03, L / 2, z0 + B + 0.015], [fl, 0.03, L / 2, z1 - B - 0.015]].forEach(([w, d, x, z]) => box(cg, w, y1 - y0, d, x, (y0 + y1) / 2, z, BM, false)); [[x0 + B + 0.015], [x1 - B - 0.015]].forEach(([x]) => box(cg, 0.03, y1 - y0, fw, x, (y0 + y1) / 2, W / 2, BM, false));   // risers
      LP = [];   // cove LED on the band's inside edge, linear LEDs in the field, downlights in the band
      [[fl - 0.2, 0.1, L / 2, z0 + B + 0.1], [fl - 0.2, 0.1, L / 2, z1 - B - 0.1]].forEach(([w, d, x, z]) => LP.push([x, y1 - 0.035, z, 'c', w, d])); [[x0 + B + 0.1], [x1 - B - 0.1]].forEach(([x]) => LP.push([x, y1 - 0.035, W / 2, 'c', 0.1, fw - 0.2]));   /* 354b: cove line seen from below, round the raised field */
      const RW = M.rwash || (M.rwash = new THREE.MeshStandardMaterial({ color: 0xFFF4E2, emissive: 0xFFB86B, emissiveIntensity: 0.45 }));   // risers lit by the cove
      cg.children.slice(-4).forEach(m => { m.material = RW; });
      if (fw > 3) [W / 2 - fw / 4, W / 2 + fw / 4].forEach(z => LP.push([L / 2, y1 - 0.04, z, 'l', Math.max(1, fl - 1.2), 0.08]));
      const xs = []; { const n2 = Math.max(1, Math.round((x1 - x0) / 3)); for (let i = 0; i < n2; i++) xs.push(x0 + (i + 0.5) * (x1 - x0) / n2); } xs.forEach(x => { LP.push([x, y0 - 0.045, z0 + B / 2, 'd'], [x, y0 - 0.045, z1 - B / 2, 'd']); });
    } else {
    const CM = /real wood/i.test(ct) ? mat('oak') : /pvc wooden/i.test(ct) ? mat(0xB08A62) : mat('ceiling');
    box(cg, L - 0.3, 0.1, W - 0.3, L / 2, H - 0.6, W / 2, CM, false);
    if (/grid/i.test(ct)) { for (let x = 2; x < L - 0.3; x += 2) box(cg, 0.06, 0.05, W - 0.3, x, H - 0.66, W / 2, mat(0xBDBDB8), false); for (let z = 2; z < W - 0.3; z += 2) box(cg, L - 0.3, 0.05, 0.06, L / 2, H - 0.66, z, mat(0xBDBDB8), false); }
    else if (/wood/i.test(ct)) for (let z = 0.6; z < W - 0.3; z += 0.6) box(cg, L - 0.3, 0.04, 0.03, L / 2, H - 0.66, z, mat(0x6B4A2F), false);
    else box(cg, L - 2.2, 0.06, W - 2.2, L / 2, H - 0.67, W / 2, mat('light'), false); } }
  const lg = new THREE.Group(); lg.name = 'lights'; g.add(lg);
  if (LP) LP.forEach(p => { const [x, y, z, k, w, d] = p;   /* 354 */
    if (k === 's') { const hs = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 20), mat(0xF1F0EC)); hs.position.set(x, y - 0.05, z); lg.add(hs); const ln = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.012, 20), mat('light')); ln.position.set(x, y - 0.105, z); lg.add(ln); }
    else if (k === 'd') { const rg = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.01, 24), mat(0x2B2B2B)); rg.position.set(x, y, z); lg.add(rg); const ln = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.012, 20), mat('light')); ln.position.set(x, y - 0.004, z); lg.add(ln); }
    else box(lg, w, k === 'c' ? 0.03 : 0.02, d, x, y, z, k === 'c' ? (M.cove || (M.cove = new THREE.MeshStandardMaterial({ color: 0xFFE2B0, emissive: 0xFFB86B, emissiveIntensity: 1.6 }))) : mat('light'), false); });
  else for (let x = 2; x < L; x += 4) for (let z = 2; z < W; z += 4) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 20), mat('light')); l.position.set(x, ly - 0.03, z); lg.add(l); }
  const pl = new THREE.PointLight(0xFFC994, LP && ceil ? 28 : 60, Math.max(L, W) * 1.6, 1.4); pl.position.set(L / 2, ly - 0.5, W / 2); lg.add(pl);
  const nl = new THREE.Group(); nl.name = 'night'; g.add(nl); nl.visible = false;   // evening: warm light from every ceiling light (max 6) and under the projection
  const spots = []; for (let x = 2; x < L; x += 4) for (let z = 2; z < W; z += 4) spots.push([x, z]);
  spots.filter((_, j) => spots.length <= 6 || j % Math.ceil(spots.length / 6) === 0).slice(0, 6).forEach(([x, z]) => { const p = new THREE.PointLight(0xFFC994, LP && ceil ? 10 : 26, 16, 1.6); p.position.set(x, ly - (LP && ceil ? 1.2 : 0.6), z);   /* 354b: a PVC ceiling is close — softer evening light */ nl.add(p); });
  // things inside
  const FOOT = { toilet: [4, 6], wc: [4, 4], pantry: [6, 2], store: [5, 5], pdoor: [3, 0.6], gdoorp: [3, 0.6] };
  const placesG = new THREE.Group(); placesG.name = 'places'; g.add(placesG);
  (lay.places || []).forEach((p, n) => {
    const it = (c.items || []).find(x => x.key === p.key); if (!it) return;
    const pgp = new THREE.Group(); pgp.userData = { pl: n }; placesG.add(pgp); const g0 = g; { const g = pgp;   // eslint-disable-line no-shadow
    if (it.unit === 'rft') {
      const m = p.key === 'gpart' ? mat('glass') : p.key === 'fpart' ? mat('frost') : mat('pufIn'), len = +p.len || 1;
      const DOH = Math.min(7, H - 0.3), cuts = (lay.places || []).filter(o => (o.key === 'pdoor' || o.key === 'gdoorp') && (o.rot === 90) === (p.rot === 90)).map(o => { const dw = +o.w || 3; return p.rot === 90 ? (Math.abs(o.x + 0.3 - (p.x + TI / 2)) < 0.2 ? [o.y - p.y, o.y - p.y + dw] : null) : (Math.abs(o.y + 0.3 - (p.y + TI / 2)) < 0.2 ? [o.x - p.x, o.x - p.x + dw] : null); }).filter(Boolean).sort((a, b) => a[0] - b[0]);
      const seg = (a, b, y0, y1) => { if (b - a < 0.02 || y1 - y0 < 0.02) return; if (p.rot === 90) box(g, TI, y1 - y0, b - a, p.x + TI / 2, (y0 + y1) / 2, p.y + (a + b) / 2, m); else box(g, b - a, y1 - y0, TI, p.x + (a + b) / 2, (y0 + y1) / 2, p.y + TI / 2, m); };
      const HT = H - 0.1; let u = 0; for (const cu of cuts) { seg(u, Math.max(u, cu[0]), 0, HT); seg(Math.max(u, cu[0]), Math.min(len, cu[1]), DOH, HT); u = Math.max(u, cu[1]); } seg(u, len, 0, HT);   /* 399 (owner): the wall stops under its MS cap — their tops were the same plane and flickered */   /* 358 (owner): the door's opening is cut out of its partition, wall above it */
      if (p.rot === 90) box(g, TI + 0.02, 0.1, len, p.x + TI / 2, H - 0.05, p.y + len / 2, FM); else box(g, len, 0.1, TI + 0.02, p.x + len / 2, H - 0.05, p.y + TI / 2, FM);
      return;
    }
    if (lay.use === 'wash' && (p.key === 'toilet' || p.key === 'wc')) p = Object.assign({}, p, { x: T, y: T, rot: 0, w: L - 2 * T, d: W - 2 * T });   /* 367: a washroom pod = wall to wall */
    const f0 = FOOT[p.key]; if (!f0) return; const f = [+p.w || f0[0], +p.d || f0[1]];   // 188: rooms can be bigger
    const w = p.rot === 90 ? f[1] : f[0], d = p.rot === 90 ? f[0] : f[1], cx = p.x + w / 2, cz = p.y + d / 2;
    if (p.key === 'pantry') { box(g, w, 3, d, cx, 1.5, cz, mat('counter')); box(g, w, 0.1, d, cx, 3.05, cz, mat('white')); box(g, 1.4, 0.15, 1, cx, 3.1, cz, mat('steel')); if (lay.inside && lay.inside.pan) pantryIn(g, lay.inside.pan, p, w, d, H); }
    else if (p.key === 'pdoor' || p.key === 'gdoorp') pdoor3(g, p._staff && ((lay.inside || {}).rdoor || {}).staff === 'flush' ? Object.assign({}, p, { flush: true }) : p, w, d, Math.min(7, H - 0.3), Math.max(TI, 0.164));
    else {   // toilet / WC room: frosted walls, WC + basin
      const x0 = p.x, z0 = p.y, x1 = p.x + w, z1 = p.y + d, wh = Math.min(7.5, H - 0.3);   // 327 (owner): PUF walls TI thick inside the room's footprint, only where it doesn't share the cabin wall or a partition
      const fw = (ax, az, bx, bz) => box(g, Math.max(bx - ax, 0.02), wh, Math.max(bz - az, 0.02), (ax + bx) / 2, wh / 2, (az + bz) / 2, mat('pufIn'));
      const IN = () => T, tol = 0.12, sd = { l: x0 > IN('left') + tol, r: x1 < L - IN('right') - tol, b: z0 > IN('back') + tol, f: z1 < W - T - tol };
      for (const o of lay.places || []) { if (o === p || !/part$/.test(o.key)) continue; const ol = +o.len || 1, ox0 = o.x, oz0 = o.y, ox1 = o.rot === 90 ? o.x + TI : o.x + ol, oz1 = o.rot === 90 ? o.y + ol : o.y + TI;
        if (Math.min(z1, oz1) - Math.max(z0, oz0) > Math.min(d, 2) * 0.8) { if (Math.abs(ox1 - x0) < tol) sd.l = false; if (Math.abs(ox0 - x1) < tol) sd.r = false; }
        if (Math.min(x1, ox1) - Math.max(x0, ox0) > Math.min(w, 2) * 0.8) { if (Math.abs(oz1 - z0) < tol) sd.b = false; if (Math.abs(oz0 - z1) < tol) sd.f = false; } }
      const dg = Math.min(2.4, w * 0.6);
      if (sd.l) fw(x0, z0, x0 + TI, z1); if (sd.r) fw(x1 - TI, z0, x1, z1); if (sd.b) fw(x0, z0, x1, z0 + TI); if (sd.f) { fw(x0, z1 - TI, x1 - dg, z1); box(g, dg, 0.6, TI, x1 - dg / 2, wh - 0.3, z1 - TI / 2, mat('pufIn')); pdoor3(g, { x: x1 - dg, y: z1 - TI / 2 - 0.3, rot: 0, sw: 1, frost: true, flush: ((lay.inside || {}).rdoor || {})[p.key === 'store' ? 'store' : 'wash'] === 'flush' }, dg - (sd.r ? TI + 0.01 : 0), 0.6, wh - 0.6, Math.max(TI, 0.164)); }   /* 358: the toilet's own door = the same aluminium door, frosted */
      const WA = lay.inside && lay.inside.wash;   /* 364: the fittings the customer picked */
      if (p.key === 'store') { if (Array.isArray(lay.racks)) racksAt(g, lay, 'store', Math.min(7, wh - 0.4)); else if (!(lay.inside && lay.inside.store && lay.inside.store.racks === false)) racks3(g, x0, z0, x1, z1, sd, TI, wh, dg); }   /* 366: storage room — racks or empty */
      else for (const q of fixesOf(p, w, d, TI)) { const fg = q.k === 'wc' ? (WA && WA.wc === 'wall' ? wcWall() : wc3()) : (WA ? basinK(WA) : basin3()); fg.position.set(x0 + q.x, 0, z0 + q.y); fg.rotation.y = { b: 0, f: Math.PI, l: Math.PI / 2, r: -Math.PI / 2 }[q.f]; g.add(fg); }   /* 358: a real WC + basin, where the customer put them on the 2D */
      if (WA && p.key !== 'store') washIn(g, WA, x0, z0, x1, z1, sd, TI, wh, dg);
    }
    void g0; }
  });
  if (lay.use === 'store' && Array.isArray(lay.racks)) racksAt(placesG, lay, 'pod', Math.min(7, H - 0.7)); else if (lay.use === 'store' && !(lay.inside && lay.inside.racks === false)) racks3(placesG, 0, 0, L, W, { l: true, r: true, b: true, f: true }, T, Math.min(7.5, H - 0.3), 0);   /* 367: a storage pod — racks on the walls */
  // exhaust fans: one in each wet area, on the wall behind it
  let ex = +items.exhaust || 0;
  for (const p of lay.places || []) { if (ex <= 0 || !['toilet', 'wc', 'pantry'].includes(p.key)) continue; const ef = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 24), mat(0x6E6E6E)); ef.rotation.x = Math.PI / 2; ef.position.set(p.x + 1.5, 7.2, Math.max(0.2, p.y + 0.15)); g.add(ef); ex--; }
  // pergola projection (1.5 ft), top, underside, soffit lights
  const pj = lay.proj; if (pj && Array.isArray(pj.sides)) {
    const dep = +(c.proj && c.proj.depth || 1.5), pg = new THREE.Group(); pg.name = 'proj'; g.add(pg);
    const design = pj.design || '', RF = /wood/i.test(design) ? mat('wood') : FM;
    const XR = extRuns(lay, L, W), SHP = XR.length ? projShape(pg, lay, L, W, H, dep, pj, FM, RF, XR) : false;
    for (const side of (SHP ? [] : pj.sides)) {
      const len = side === 'front' || side === 'back' ? L : W, sf = sideFrame(side, L, W), y = H + 0.1;
      piece(pg, sf, -0.1, len + 0.1, y - 0.5, y, FM, 0.25, dep + 0.12);   // fascia beam
      const slat = (u, rot) => { const [xa, za] = sf.at(u, 0.2), [xb, zb] = sf.at(u, dep + 0.1), m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.35, 1), RF);
        m.scale.z = Math.hypot(xb - xa, zb - za); m.position.set((xa + xb) / 2, y - 0.2, (za + zb) / 2); m.lookAt(xb, y - 0.2, zb); if (rot) m.rotateZ(rot); m.castShadow = true; pg.add(m); };
      const stp = /grid/i.test(design) ? 1.5 : 0.75;
      for (let u = 0.3; u < len; u += stp) slat(u, /slanted/i.test(design) ? 0.6 : 0);
      if (/grid/i.test(design)) for (let o = 0.6; o < dep; o += 0.6) piece(pg, sf, 0, len, y - 0.35, y - 0.05, RF, 0.1, o);
      piece(pg, sf, -0.1, len + 0.1, y + 0.02, y + 0.06, /glass/i.test(pj.top || '') ? mat('roofGlass') : mat('poly'), dep + 0.2, dep / 2);
      if (/hpl/i.test(pj.under || '')) piece(pg, sf, 0, len, y - 0.62, y - 0.55, mat('hpl'), dep, dep / 2 + 0.1);
      if (/louver/i.test(pj.under || '')) for (let u = 0.25; u < len; u += 0.5) piece(pg, sf, u, u + 0.15, y - 0.7, y - 0.55, mat('hpl'), dep, dep / 2 + 0.1);
      const lyp = /hpl/i.test(pj.under || '') ? y - 0.645 : /louver/i.test(pj.under || '') ? y - 0.725 : y - 0.4;   // 188: lights sit on the underside, not in the air
      const wb = (lay.walls || {})[side] || [], bw0 = wb.length ? len / wb.length : 4; for (let u = 1.5; u < len; u += 3) { const [lx, lz] = sf.at(u, dep / 2 + 0.1), [wx, wz] = sf.at(u, 0.04), [ox, oz] = sf.at(u, 1), bt = String(wb[Math.min(wb.length - 1, Math.floor(u / bw0))] || ''), l = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 16), mat('light')); l.position.set(lx, lyp, lz); l.userData.pjl = { wx, wz, nx: ox - wx, nz: oz - wz, solid: !!bt && bt !== '-' && !/glass|door|window|slide|fold|open|cutx|gdoor/i.test(bt) };   /* 455: planner draws its pool on the floor + the wash on a solid wall below */ pg.add(l); }
    }
    // 188: where two projection sides meet, the corner square is built too (fascia, rafters, top, underside, a light)
    const y = H + 0.1, top = /glass/i.test(pj.top || '') ? mat('roofGlass') : mat('poly'), stp = /grid/i.test(design) ? 1.5 : 0.75, D = dep + 0.12;
    for (const [s1, s2] of [['front', 'right'], ['right', 'back'], ['back', 'left'], ['left', 'front']]) {
      if (SHP || !pj.sides.includes(s1) || !pj.sides.includes(s2)) continue;
      const sx = [s1, s2].includes('right') ? 1 : -1, sz = [s1, s2].includes('front') ? 1 : -1, x0 = sx > 0 ? L : 0, z0 = sz > 0 ? W : 0, cx = x0 + sx * D / 2, cz = z0 + sz * D / 2;
      box(pg, D + 0.25, 0.5, 0.25, x0 + sx * (D + 0.25) / 2, y - 0.25, z0 + sz * D, FM); box(pg, 0.25, 0.5, D + 0.25, x0 + sx * D, y - 0.25, z0 + sz * (D + 0.25) / 2, FM);
      for (let u = 0.3; u < D; u += stp) box(pg, 0.12, 0.35, D, x0 + sx * u, y - 0.2, cz, RF);
      box(pg, D + 0.2, 0.04, D + 0.2, cx, y + 0.04, cz, top);
      if (/hpl|louver/i.test(pj.under || '')) box(pg, D, 0.07, D, cx, y - 0.585, cz, mat('hpl'));
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 16), mat('light')); l.position.set(cx, /hpl/i.test(pj.under || '') ? y - 0.645 : /louver/i.test(pj.under || '') ? y - 0.725 : y - 0.4, cz); l.userData.pjl = {}; pg.add(l);
    }
  }
  // rain gutter with a downpipe at the end
  if (SIDES.includes(lay.gutter)) {
    const side = lay.gutter, len = side === 'front' || side === 'back' ? L : W, sf = sideFrame(side, L, W), off = (pj && pj.sides && pj.sides.includes(side)) ? (+(c.proj && c.proj.depth || 1.5) + 0.45) : 0.45;
    piece(g, sf, -0.2, len + 0.2, H + 0.05, H + 0.4, mat('gutter'), 0.4, off);
    const [px, pz] = sf.at(len + 0.1, off); box(g, 0.3, H + 0.4, 0.3, px, (H + 0.4) / 2, pz, mat('gutter'));
  }
  try { furnMig(lay); } catch (e) {}   /* 385 */
  { let fsd = {}; const fon = opts && opts.furn && opts.furn !== 'none'; if (fon) { const fg = new THREE.Group(); fg.name = 'furn'; g.add(fg); fsd = furnish(fg, c, lay, L, W, H, opts.furn) || {}; } else if (!(opts && opts.sub)) { FURN.length = 0; MISS.length = 0; } if (!opts || !opts.sub) { const rg = new THREE.Group(); rg.name = 'rfurn'; g.add(rg); try { const gr = roomFurn(rg, c, lay, L, W); if (gr) Object.keys(gr).forEach(k => { if (!fsd[k]) fsd[k] = gr[k]; }); } catch (e) { console.warn('[cabin3d] room furniture', e); } inWalls(g, lay, fsd); } }   /* 364 */
  if (!(opts && opts.sub)) acUnits(g, c, lay, L, W, H, T);   /* 370 */
  if (!(opts && opts.sub)) { try { artWalls(g, c, lay, L, W, H, T); } catch (e) { console.warn('[cabin3d] art', e); } }   /* 512 */
  if (opts && opts.site && opts.site.kind === 'terrace' && opts.site.place) { const hide = new THREE.Group(); hide.name = 'cabhide'; hide.visible = false; g.children.slice().forEach(ch => { if (ch.name !== 'site') hide.add(ch); }); g.add(hide); }   // 193e: while the terrace is set up, the terrace alone — the cabin comes after Next
  if (CG) cutClip(g, CG, PRE, FM, H);
  const wg = lay.wing; if (wg && typeof wg === 'object' && SIDES.includes(wg.side) && wg.walls && !(opts && opts.sub)) {   /* 360: L / T cabin — the wing is a cabin of its own, joined where its walls are open */
    const bw = +(c.bay || 4), hz = wg.side === 'front' || wg.side === 'back', len0 = hz ? L : W, u0 = (+wg.at || 0) * bw, u1 = Math.min(((+wg.at || 0) + (+wg.n || 2)) * bw, len0), wd = +wg.d || 8;
    const x = hz ? u0 : wg.side === 'right' ? L : -wd, z = wg.side === 'front' ? W : wg.side === 'back' ? -wd : W - u1, mp = (o, pre) => { const r = {}; for (const kk in (o || {})) if (kk.indexOf(pre) === 0) r[kk.slice(pre.length)] = o[kk]; return r; };
    const wl = Object.assign({}, lay, { L: +wg.L || (hz ? u1 - u0 : wd), W: +wg.W || (hz ? wd : u1 - u0), walls: wg.walls, places: [], proj: null, gutter: null, deck_lights: [], sill: {}, wide: [], open: {}, onPar: null, touch: null, wing: null, winsz: mp(lay.winsz, 'w_'), leaves: mp(lay.leaves, 'w_'), fdir: mp(lay.fdir, 'w_'), items: Object.assign({}, lay.items, { exhaust: 0 }) });
    const r2 = build(c, wl, { bare: true, sub: true }); r2.g.position.set(x, 0, z); r2.g.name = 'wing'; g.add(r2.g);
  }
  if (opts && opts.dress && !opts.sub) { const set = [...PRE]; set.forEach(o => g.remove(o)); try { opts.dress(g); } catch (e) { console.warn('[cabin3d] dress', e); } set.forEach(o => g.add(o)); }   /* 542: a theme cabin design (Bali villa, Santorini…) dressed by space3d — the setting is left alone */
  return { g, L, W, H };
}

// ---- the garden around it: grass, a paved apron, a few trees and shrubs (same every time: seeded)
// 283 design studio: a terrace corner — grey 2 × 4 tiles, a 3 ft parapet behind and on the left (the cabin's usual spot),
// a person in front for scale; the gap to the parapet leaves room for the projection on those sides
function studio(g, L, W, lay, c) {
  const sg = new THREE.Group(); sg.name = 'site'; g.add(sg); const Y = -0.6, sd = lay && lay.proj && Array.isArray(lay.proj.sides) ? lay.proj.sides : [], pj = sd.includes('back') || sd.includes('left') ? +(c && c.proj && c.proj.depth || 1.5) : 0, fl = !!(lay && lay.sill && (lay.sill.back != null || lay.sill.left != null)), gp0 = lay && Array.isArray(lay.onPar) && lay.onPar.length ? 0 : fl ? 0.3 : pj + 1.25, xD = sd2 => extRuns(lay, L, W).filter(r => r.side === sd2).reduce((m, r) => Math.max(m, ...r.P.map(q => q[1])), 0), gb = xD('back') > 0 ? Math.max(gp0, xD('back') + 0.05) : gp0, gl = xD('left') > 0 ? Math.max(gp0, xD('left') + 0.05) : gp0, gp = Math.max(gb, gl);   /* 420: each parapet beyond its own side's gap */   /* 418: the studio parapet stands beyond a joined gap */   // 329 (owner): against the parapet = the cabin stands at its inner edge (touching)   // 314: against the parapet = the plinth touches it
  studioFloor(sg, -gl - 0.75, -gb - 0.75, L + gl + 14, W + gb + 14, Y);
  sWall(sg, -gl - 0.75, -gb - 0.375, L + 12, -gb - 0.375, 3, 0.75, Y);   // back
  sWall(sg, -gl - 0.375, -gb - 0.75, -gl - 0.375, W + 12, 3, 0.75, Y);   // left
  person(sg, L + 2.8, W + 3.2, -0.6, Y);
}
function site(g, L, W) {
  const sg = new THREE.Group(); sg.name = 'site'; g.add(sg);
  const gr = new THREE.Mesh(new THREE.CircleGeometry(140, 64), mat('grass')); gr.rotation.x = -Math.PI / 2; gr.position.set(L / 2, -0.63, W / 2); gr.receiveShadow = true; sg.add(gr);
  box(sg, L + 9, 0.06, W + 9, L / 2, -0.6, W / 2, mat('pave'), false);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tree = (x, z, s) => { const t = new THREE.Group(); t.position.set(x, -0.6, z); sg.add(t);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.25 * s, 0.35 * s, 5 * s, 8), mat('bark')); tr.position.y = 2.5 * s; tr.castShadow = true; t.add(tr);
    [[0, 6.5, 0, 2.6], [1.2, 5.6, 0.6, 1.9], [-1.1, 5.8, -0.5, 2], [0.2, 7.6, -0.3, 1.8]].forEach(([a, b, c2, r], j) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r * s, 1), mat(j % 2 ? 'leaf2' : 'leaf')); m.position.set(a * s, b * s, c2 * s); m.castShadow = true; t.add(m); }); };
  const R0 = Math.max(L, W) / 2 + 14;
  for (let j = 0; j < 9; j++) { const a = -Math.PI * 0.95 + j * (Math.PI * 1.9 / 8) + rnd() * 0.25, r = R0 + rnd() * 14; tree(L / 2 + Math.cos(a) * r, W / 2 - Math.sin(a) * r * 0.9 - 4, 0.8 + rnd() * 0.6); }
  const shrub = (x, z) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9 + rnd() * 0.5, 1), mat(rnd() > 0.5 ? 'leaf' : 'leaf2')); m.scale.y = 0.75; m.position.set(x, 0, z); m.castShadow = true; sg.add(m); };
  for (let x = -3; x <= L + 3; x += 3.2 + rnd()) { if (x > L * 0.3 && x < L * 0.7) continue; shrub(x, W + 5.3); }
  for (let z = 0; z <= W; z += 3.4 + rnd()) { shrub(-5.3, z); shrub(L + 5.3, z); }
}

// ---- 2026-11-18 a Delhi builder-floor terrace around it (close, not exact): slab + parapet, blocks already on the roof
// (mumty / lift room / shafts / rooms — userData.st for dragging), water tanks, the building below, neighbours, roads.
// Plot coords: x across the width (0 = left), z front-to-back (0 = back, pd = front / road). t.rot = where the cabin's front
// faces (0 road, 90 right, 180 back, 270 left); (cx, cz) = the back-left corner of the cabin's footprint on the plot.
// 'site' (at the cabin's centre, turned) holds 'plot' (in plot coords), so every drag converts with plot.worldToLocal().
const BH_ = { mumty: 9, lift: 11, shaft: 3, room: 9, ac: 2.4, troom: 8, col: 3 };
/* 608 (owner): a door can stand anywhere along its wall (b.dpos = its middle, ft from the wall's start: front / back from the left, left / right from the back); windows b.wins [{sd, u (middle, same way), w, h, s (sill)}] */
/* 614 (owner): more doors on a stairs room / room / lift — b.xd [{sd, u (middle, as blkDoorC), w, h, nw (new = cut in the design, priced), t ms | wood | glass}]; a new one only in the design views */
export function blkXD(b, t) { return (Array.isArray(b && b.xd) ? b.xd : []).filter(d => d && d.sd && (!d.nw || !t || t.hiOn !== false)); }
export function blkDoorC(b, sd) { const L = sd === 'front' || sd === 'back' ? +b.w : +b.d, hw = Math.min(1.6, L / 2); return b.dpos != null && b.dpos !== '' && isFinite(+b.dpos) ? Math.max(hw, Math.min(L - hw, +b.dpos)) : L / 2; }
// 193: a terrace may have its corners cut (t.cuts {bl|br|fl|fr: {type: notch | slant, a: ft across, b: ft deep}}; b = back, f = front / road, l / r = left / right)
// 244: or any shape — t.outline [[x, z], …] (ft, plot coords; mid-side cuts, L / U / T / plus, penthouse roofs); it wins over cuts
export function olPts(t) { const O = t && t.outline; if (!Array.isArray(O) || O.length < 3) return null; let P = O.map(q => [+q[0], +q[1]]), a = 0;
  P.forEach((q, i) => { const n = P[(i + 1) % P.length]; a += q[0] * n[1] - n[0] * q[1]; }); return a < 0 ? P.reverse() : P; }   // same turn as the corner walk below
export function inPoly(P, x, z) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; }
export function olRectOut(P, r, M) {   // does rect r (grown by M) reach outside polygon P?
  const x0 = r.x - M + 0.02, x1 = r.x + r.w + M - 0.02, z0 = r.z - M + 0.02, z1 = r.z + r.d + M - 0.02;
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) if (!inPoly(P, x0 + (x1 - x0) * i / 4, z0 + (z1 - z0) * j / 4)) return true;
  return P.some(q => q[0] > x0 && q[0] < x1 && q[1] > z0 && q[1] < z1);   // a notch corner poking in
}
export function plotOutline(t) {
  const OP = olPts(t); if (OP) return OP;
  const pw = +t.pw || 30, pd = +t.pd || 60, C = t.cuts || {}, pts = [];
  const cut = k => { const c = C[k]; if (!c || (c.type !== 'notch' && c.type !== 'slant')) return null; const a = Math.max(0.5, Math.min(pw - 2, +c.a || 0)), b = Math.max(0.5, Math.min(pd - 2, +c.b || 0)); return { type: c.type, a, b }; };
  const corner = (k, X, Z, sx, sz, first) => {   // walking round: back-left → back-right → front-right → front-left; (sx, sz) point into the plot
    const c = cut(k); if (!c) { pts.push([X, Z]); return; }
    const pA = [X + sx * c.a, Z], pB = [X, Z + sz * c.b], inn = [X + sx * c.a, Z + sz * c.b], along = first ? [pB, pA] : [pA, pB];   // first = the side we arrive on runs along z
    if (c.type === 'slant') pts.push(along[0], along[1]); else pts.push(along[0], inn, along[1]);
  };
  corner('bl', 0, 0, 1, 1, true); corner('br', pw, 0, -1, 1, false); corner('fr', pw, pd, -1, -1, true); corner('fl', 0, pd, 1, -1, false);
  return pts;
}
export function cutHit(t, r, P) {   // does rect r (x, z, w, d) reach into a cut corner (grown by the parapet P)?
  if (!t || t.kind === 'ground') return false; const OP = olPts(t); if (OP) return olRectOut(OP, r, P);
  const C = t.cuts; if (!C) return false; const pw = +t.pw, pd = +t.pd;
  return ['bl', 'br', 'fl', 'fr'].some(k => { const c = C[k]; if (!c || (c.type !== 'notch' && c.type !== 'slant')) return false; const a = +c.a || 0, b = +c.b || 0; if (!(a > 0 && b > 0)) return false;
    const x0 = k[1] === 'r' ? pw - (r.x + r.w) : r.x, z0 = k[0] === 'f' ? pd - (r.z + r.d) : r.z;
    return c.type === 'notch' ? x0 < a + P - 0.01 && z0 < b + P - 0.01 : x0 / a + z0 / b < 1 + P * Math.hypot(1 / a, 1 / b) - 0.001; });
}
function tsFootDims(t, L, W) { return (+t.rot || 0) % 180 ? [W, L] : [L, W]; }
function terrace(g, L, W, t) {
  const sg = new THREE.Group(); sg.name = 'site'; g.add(sg); sg.position.set(L / 2, 0, W / 2); sg.rotation.y = -(+t.rot || 0) * Math.PI / 180;
  const tg = new THREE.Group(); tg.name = 'plot'; sg.add(tg); const [fw, fd] = tsFootDims(t, L, W); tg.position.set(-(+t.cx + fw / 2), 0, -(+t.cz + fd / 2));
  drawPlot(tg, t);
  if (Array.isArray(t.around) && t.around.some(Boolean)) aroundOn(tg, t, -0.6);   // 193j: the plan's other things on the terrace
  // red when the cabin doesn't fit there; terracotta outline while it is being placed
  if (t.clash || t.place) { const Y = -0.6, col = t.clash ? 0xE0352B : 0xC26445, ln = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(L + 0.8, 0.2, W + 0.8)), new THREE.LineBasicMaterial({ color: col })); ln.position.set(L / 2, Y + 0.15, W / 2); g.add(ln);
    const pl = new THREE.Mesh(new THREE.BoxGeometry(L + 0.8, 0.06, W + 0.8), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.22, depthWrite: false })); pl.position.set(L / 2, Y + 0.1, W / 2); g.add(pl); }
}
// the terrace itself in plot coords (slab surface at y = -0.6): slab, parapet, building below, neighbours, roads, blocks on the roof
let CLAD = null;
function cladMat() { if (CLAD) return CLAD; const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const x = cv.getContext('2d'); x.fillStyle = '#8E8174'; x.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) { const off = r % 2 ? 32 : 0, sh = 150 + ((r * 7 + c * 13) % 40); x.fillStyle = `rgb(${sh + 20},${sh + 8},${sh - 10})`; x.fillRect(c * 64 + off - 64 + 3, r * 32 + 3, 58, 26); x.fillRect(c * 64 + off + 3, r * 32 + 3, 58, 26); }
  const tx = new THREE.CanvasTexture(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(3, 2); tx.colorSpace = THREE.SRGBColorSpace; return (CLAD = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.9 })); }
// 245: the tiles already on the walls — brick look / plain 2 × 2 / 2 × 4 ft / stone, in the customer's colour
const TCOL = { red: '#A4553A', beige: '#D8C7A8', grey: '#9A9A96', white: '#ECE9E2', charcoal: '#4A4A48', wood: '#8B6440' }, TMAT = {};
function tileMat(wt) { const k = (wt.k || 'brick') + ':' + (wt.c || 'red'); if (TMAT[k]) return TMAT[k]; if (wt.k === 'stone') return (TMAT[k] = cladMat());
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const x = cv.getContext('2d'), base = TCOL[wt.c] || TCOL.red, jt = wt.c === 'white' || wt.c === 'beige' ? '#B9B2A6' : '#E8E2D6';
  x.fillStyle = jt; x.fillRect(0, 0, 256, 256); const sh = (hex, d) => { const n = parseInt(hex.slice(1), 16), c = v => Math.max(0, Math.min(255, v + d)); return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`; };
  let rep = [2, 4];
  if (wt.k === 'brick') { for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) { x.fillStyle = sh(base, ((r * 7 + c * 13) % 5 - 2) * 8); x.fillRect(c * 64 + (r % 2 ? 32 : 0) + 2, r * 32 + 2, 60, 28); } rep = [3, 3]; }
  else { const tall = wt.k === 't24'; for (let r = 0; r < (tall ? 2 : 4); r++) for (let c = 0; c < 4; c++) { x.fillStyle = sh(base, ((r * 5 + c * 3) % 3 - 1) * 5); x.fillRect(c * 64 + 1.5, r * (tall ? 128 : 64) + 1.5, 61, (tall ? 128 : 64) - 3); } rep = tall ? [2, 1.5] : [2, 1.5]; }
  const tx = new THREE.CanvasTexture(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(rep[0], rep[1]); tx.colorSpace = THREE.SRGBColorSpace; return (TMAT[k] = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.6 })); }
/* 398 (owner): a railing where the parapet wall is metal / glass — site.rails [{p:[x,z], q:[x,z], k: ms | ss | glass}] lie on outline edges (old site.rail = railing all round). Returns per edge index the [t0, t1] runs + kind, or null. */
export function railRuns(t, OL) {
  OL = OL || plotOutline(t); const n = OL.length; if (n < 3) return null;
  const R = Array.isArray(t.rails) && t.rails.length ? t.rails : t.rail ? OL.map((q, i) => ({ p: q, q: OL[(i + 1) % n], k: t.railK || 'ms' })) : null; if (!R) return null;
  const out = {}; let any = 0;
  R.forEach(r => { if (!r || !r.p || !r.q || r.k === 'cut' || (r.k === 'high' && r.nb && !t.hiOn)) return;   /* 576: new brick on the parapet shows only in the design views */ for (let i = 0; i < n; i++) {   /* 514: an opening still to be cut = the parapet stands (design views get it through t.parOff) */ const A = OL[i], B = OL[(i + 1) % n], dx = B[0] - A[0], dz = B[1] - A[1], L2 = dx * dx + dz * dz; if (L2 < 0.01) continue;
      const tp = ((r.p[0] - A[0]) * dx + (r.p[1] - A[1]) * dz) / L2, tq = ((r.q[0] - A[0]) * dx + (r.q[1] - A[1]) * dz) / L2, L = Math.sqrt(L2);
      const dp = Math.abs((r.p[0] - A[0]) * dz - (r.p[1] - A[1]) * dx) / L, dq = Math.abs((r.q[0] - A[0]) * dz - (r.q[1] - A[1]) * dx) / L;
      if (dp > 0.7 || dq > 0.7) continue; const t0 = Math.max(0, Math.min(tp, tq)), t1 = Math.min(1, Math.max(tp, tq)); if ((t1 - t0) * L < 0.5) continue;
      (out[i] = out[i] || []).push([t0 < 0.3 / L ? 0 : t0, t1 > 1 - 0.3 / L ? 1 : t1, r.k || 'ms', r]); any = 1; break; } });
  return any ? out : null; }
function parRails(tg, t, OL, RR, o) {
  const { Y, par, PT, BH, shaped, tile, plaster, wallm, cop, cw, ct } = o;
  const sh = new THREE.Shape(); OL.forEach(([x, z], i) => i ? sh.lineTo(x, z) : sh.moveTo(x, z)); sh.closePath();
  const prism = (depth, top, m) => { const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }); g.rotateX(Math.PI / 2); const me = new THREE.Mesh(g, m); me.position.y = top; me.receiveShadow = true; me.userData.under = 1; tg.add(me); return me; };
  prism(0.5, Y, tile); prism(BH, Y - 0.5, plaster);
  const Q = OL, nq = Q.length;
  const nrm = i => { const a = Q[i], b = Q[(i + 1) % nq], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; };
  const sar = A => A.reduce((s0, q, i) => s0 + q[0] * A[(i + 1) % A.length][1] - A[(i + 1) % A.length][0] * q[1], 0);
  const SG = Math.abs(sar(Q.map((q, i) => { const n0 = nrm((i - 1 + nq) % nq), n1 = nrm(i); return [q[0] + (n0[0] + n1[0]), q[1] + (n0[1] + n1[1])]; }))) > Math.abs(sar(Q)) ? -1 : 1;
  const off = dd => Q.map((q, i) => { const n0 = nrm((i - 1 + nq) % nq), n1 = nrm(i), dt = n0[0] * n1[0] + n0[1] * n1[1], k = dd * SG / Math.max(0.25, 1 + dt); return [q[0] + (n0[0] + n1[0]) * k, q[1] + (n0[1] + n1[1]) * k]; });
  /* a point d ft in from the outline at t along edge i — mitred at the corners, square to the wall in between */
  const at = (i, tt, d, OF) => { if (tt <= 1e-6) return OF[i]; if (tt >= 1 - 1e-6) return OF[(i + 1) % nq]; const a = Q[i], b = Q[(i + 1) % nq], n = nrm(i); return [a[0] + (b[0] - a[0]) * tt + n[0] * SG * d, a[1] + (b[1] - a[1]) * tt + n[1] * SG * d]; };
  const slab = (pts, top, depth, m) => { const sp = new THREE.Shape(); pts.forEach(([x, z], k) => k ? sp.lineTo(x, z) : sp.moveTo(x, z)); sp.closePath(); const g = new THREE.ExtrudeGeometry(sp, { depth, bevelEnabled: false }); g.rotateX(Math.PI / 2); const me = new THREE.Mesh(g, m); me.position.y = top; me.castShadow = true; me.receiveShadow = true; tg.add(me); return me; };
  const piece = (i, t0, t1, d0, d1, OF0, OF1, top, depth, m) => slab([at(i, t0, d0, OF0), at(i, t1, d0, OF0), at(i, t1, d1, OF1), at(i, t0, d1, OF1)], top, depth, m);
  const O0 = off(0), OP = off(PT), OC0 = off(-cw / 2), OC1 = off(PT + cw / 2);
  const KB = 0.5, RH = Math.max(3.5, par), ms = M.t_rl_ms || (M.t_rl_ms = new THREE.MeshStandardMaterial({ color: 0x222426, roughness: 0.45, metalness: 0.5 })), ss = M.t_rl_ss || (M.t_rl_ss = new THREE.MeshStandardMaterial({ color: 0xC9CDD1, roughness: 0.25, metalness: 0.9 })),
    gl = M.t_rl_gl || (M.t_rl_gl = new THREE.MeshPhysicalMaterial({ color: 0xDDEFF2, roughness: 0.05, transmission: 0.6, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
  for (let i = 0; i < nq; i++) {
    const runs = (RR[i] || []).slice().sort((x, y) => x[0] - y[0]), gaps = []; let c = 0;
    runs.forEach(r => { if (r[0] > c + 1e-4) gaps.push([c, r[0]]); c = Math.max(c, r[1]); }); if (c < 1 - 1e-4) gaps.push([c, 1]);
    gaps.forEach(([t0, t1]) => { piece(i, t0, t1, 0, PT, O0, OP, Y + par, par, wallm); piece(i, t0, t1, -cw / 2, PT + cw / 2, OC0, OC1, Y + par + ct, ct, cop); });   // the wall that stays
    runs.forEach(([t0, t1, k, rr]) => {   // a low kerb + the railing on it
      if (k === 'high') { const H = Math.max(par + 0.25, +(rr && rr.h) || par + 3), nb = rr && rr.nb, th = nb ? (+nb.t === 4 ? 0.375 : 0.75) : PT, m2 = nb && nb.fin === 'e' ? (M.t_brk || (M.t_brk = new THREE.MeshStandardMaterial({ color: 0xA0573A, roughness: 0.95 }))) : wallm;   /* 576 (owner): a taller stretch of the parapet — what is there today, or new brick built on it */
        piece(i, t0, t1, 0, PT, O0, OP, Y + par, par, wallm); piece(i, t0, t1, 0, th, O0, off(th), Y + H, H - par, m2); piece(i, t0, t1, -cw / 2, th + cw / 2, OC0, off(th + cw / 2), Y + H + ct, ct, cop); return; }
      if (k === 'off' || k === 'open') return;   /* 455: no parapet there (taken down, or open today) */
      if (/^cut_/.test(k)) { const use = k.slice(4);   /* 514 (owner): an opening cut in the parapet — outside stairs coming up to it, or a gate in it */
        if (use === 'stairs') { const SM = M.t_step || (M.t_step = new THREE.MeshStandardMaterial({ color: 0xB8B2A8, roughness: 0.9 })); for (let s9 = 0; s9 < 8; s9++) { const d0 = -s9 * 0.9 - 0.02, d1 = -(s9 + 1) * 0.9; piece(i, t0, t1, d0, d1, off(d0), off(d1), Y - s9 * 0.6, 0.6 + (s9 ? 0 : 0.05), SM); } }
        else if (use === 'gate') { const A = at(i, t0, PT / 2, off(PT / 2)), B = at(i, t1, PT / 2, off(PT / 2)), L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 0.6) return; const g = new THREE.Group(); g.position.set(A[0], Y, A[1]); g.rotation.y = -Math.atan2(B[1] - A[1], B[0] - A[0]); tg.add(g); const H = Math.max(3.5, par + 0.5), w2 = L / 2;
          [0.08, L - 0.08].forEach(x => box(g, 0.2, H + 0.2, 0.2, x, (H + 0.2) / 2, 0, ms)); for (const x0 of [0.2, w2 + 0.02]) { const lw = w2 - 0.22; box(g, lw, 0.12, 0.1, x0 + lw / 2, H - 0.1, 0, ms); box(g, lw, 0.12, 0.1, x0 + lw / 2, 0.2, 0, ms); const nb = Math.max(2, Math.floor(lw / 0.4)); for (let j = 0; j <= nb; j++) box(g, 0.06, H - 0.3, 0.06, x0 + lw * j / nb, H / 2 + 0.05, 0, ms); } }
        return; }
      piece(i, t0, t1, 0, PT, O0, OP, Y + KB, KB, wallm);
      const A = at(i, t0, PT / 2, off(PT / 2)), B = at(i, t1, PT / 2, off(PT / 2)), L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 0.3) return;
      const g = new THREE.Group(); g.position.set(A[0], Y + KB, A[1]); g.rotation.y = -Math.atan2(B[1] - A[1], B[0] - A[0]); tg.add(g);
      if (t.railsOff) return;   /* 432: the railing is taken down — only its kerb stays */
      const m = k === 'ss' ? ss : ms, H = RH - KB, np = Math.max(1, Math.ceil(L / 4));
      for (let j = 0; j <= np; j++) box(g, 0.16, H, 0.16, Math.min(L - 0.08, Math.max(0.08, L * j / np)), H / 2, 0, m);   // posts every ≤ 4 ft
      box(g, L, 0.12, 0.2, L / 2, H - 0.06, 0, m);   // handrail
      if (k === 'glass') { const gp = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(0.1, L - 0.3), H - 0.45), gl); gp.position.set(L / 2, (H - 0.3) / 2 + 0.12, 0); g.add(gp); box(g, L, 0.1, 0.12, L / 2, 0.1, 0, m); }
      else { box(g, L, 0.08, 0.12, L / 2, 0.3, 0, m); const nb = Math.max(1, Math.floor(L / 0.42)), geo = new THREE.BoxGeometry(0.05, H - 0.42, 0.05), im = new THREE.InstancedMesh(geo, m, nb), mx = new THREE.Matrix4();
        for (let j = 0; j < nb; j++) { mx.makeTranslation((j + 0.5) * L / nb, 0.3 + (H - 0.42) / 2, 0); im.setMatrixAt(j, mx); } im.castShadow = true; g.add(im); }
    });
  }
}
function drawPlot(tg, t) {
  const pw = +t.pw || 30, pd = +t.pd || 60, Y = -0.6, par = +t.par || 3, PT = 0.75, BH = 50, hi = t.high || {};
  const P = (n, col) => M[n] || (M[n] = new THREE.MeshStandardMaterial({ color: col, roughness: 0.95 }));
  const plaster = P('t_pl', 0xEAE5DC), tile = P('t_tile', 0xC4BDB1), side2 = P('t_side', 0xDCD3C4), dark = P('t_dark', 0x2F3437), road = P('t_road', 0x6E6C68), win = P('t_win', 0x55626B);
  const wallm = t.wallFin === 'tiles' ? (t.wallTile ? tileMat(t.wallTile) : cladMat()) : t.wallFin === 'paint' ? (t.paintC ? P('t_paint_' + t.paintC, +t.paintC) : P('t_paint', 0xF7F2EA)) : plaster;   // 274: the theme's paint colour   // 237: the stairs room, parapet and other walls — paint / tiles / as they are
  const CPM = { aluminium: [0x3A3A3C, 0.4], cement: [0xDCD3C4, 0.95], kota: [0x9AA596, 0.6], granite: [0x34322F, 0.25], marble: [0xF1EEE8, 0.3], sandstone: [0xD8C9A8, 0.85], tiles: [0xC4BDB1, 0.5] }, cp = t.coping && CPM[t.coping.mat] ? t.coping.mat : null;   // 273 (owner): the coping on the parapet — as it is now, or the new one
  const cop = cp ? M['t_cop_' + cp] || (M['t_cop_' + cp] = new THREE.MeshStandardMaterial({ color: CPM[cp][0], roughness: CPM[cp][1] })) : side2, cw = cp && cp !== 'cement' ? 0.35 : 0.1, ct = cp && cp !== 'cement' ? 0.12 : 0.15;
  const OL = plotOutline(t), shaped = OL.length > 4; let RLS = railRuns(t, OL);
  if (Array.isArray(t.parOff) && t.parOff.length) { const PO = railRuns({ rails: t.parOff.map(g => ({ p: g.p, q: g.q, k: g.cut ? 'cut_' + (g.use || 'stairs') : 'off' })) }, OL); if (PO) { RLS = RLS || {}; Object.keys(PO).forEach(i => { RLS[i] = (RLS[i] || []).filter(r => !PO[i].some(o => r[0] < o[1] - 1e-4 && r[1] > o[0] + 1e-4)).concat(PO[i]); }); } }   /* 455 (owner): a stretch of the parapet taken down in the design — nothing stands there */
  if (RLS) parRails(tg, t, OL, RLS, { Y, par, PT, BH, shaped, tile, plaster, wallm, cop, cw, ct });   /* 398 (owner): railing runs in place of the parapet wall */
  else if (!shaped) {
    box(tg, pw, 0.5, pd, pw / 2, Y - 0.25, pd / 2, tile).userData.under = 1;
    [[pw / 2, PT / 2, pw, PT], [pw / 2, pd - PT / 2, pw, PT], [PT / 2, pd / 2, PT, pd], [pw - PT / 2, pd / 2, PT, pd]].forEach(([x, z, w, d]) => { box(tg, w, par, d, x, Y + par / 2, z, wallm); const cb = box(tg, w + cw, ct, d + cw, x, Y + par + ct / 2, z, cop); cb.geometry = rboxGeo(w + cw, ct, d + cw, Math.min(0.04, ct * 0.3)); });   /* 375: eased coping edge */
    box(tg, pw, BH, pd, pw / 2, Y - 0.5 - BH / 2, pd / 2, plaster, false).userData.under = 1;
  } else {   // 193: corners cut — slab + building follow the outline, a parapet along every edge
    const sh = new THREE.Shape(); OL.forEach(([x, z], i) => i ? sh.lineTo(x, z) : sh.moveTo(x, z)); sh.closePath();
    const prism = (depth, top, m, cast) => { const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }); g.rotateX(Math.PI / 2); const me = new THREE.Mesh(g, m); me.position.y = top; me.castShadow = !!cast; me.receiveShadow = true; me.userData.under = 1; tg.add(me); return me; };
    prism(0.5, Y, tile); prism(BH, Y - 0.5, plaster);
    /* 345 (owner): the parapet is one ring round the outline, mitred at every corner — the old per-wall boxes ran PT / 2 past each end and stuck out at inner corners */
    const Q = OL.filter((q, i) => Math.hypot(q[0] - OL[(i + 1) % OL.length][0], q[1] - OL[(i + 1) % OL.length][1]) > 0.05), nq = Q.length;
    const nrm = i => { const a = Q[i], b = Q[(i + 1) % nq], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; };
    const sar = A => A.reduce((s0, q, i) => s0 + q[0] * A[(i + 1) % A.length][1] - A[(i + 1) % A.length][0] * q[1], 0), SG = Math.abs(sar(Q.map((q, i) => { const n0 = nrm((i - 1 + nq) % nq), n1 = nrm(i); return [q[0] + (n0[0] + n1[0]), q[1] + (n0[1] + n1[1])]; }))) > Math.abs(sar(Q)) ? -1 : 1;   /* off(+d) = d ft inward (the parapet stands inside the outline, like the planner's PAR) */
    const off = dd => (dd *= SG, 0) || Q.map((q, i) => { const n0 = nrm((i - 1 + nq) % nq), n1 = nrm(i), dt = n0[0] * n1[0] + n0[1] * n1[1], k = dd / Math.max(0.25, 1 + dt); return [q[0] + (n0[0] + n1[0]) * k, q[1] + (n0[1] + n1[1]) * k]; });
    const ring = (o, inn, top, depth, m) => { const shp = new THREE.Shape(); o.forEach(([x, z], i) => i ? shp.lineTo(x, z) : shp.moveTo(x, z)); shp.closePath(); const hl = new THREE.Path(); inn.slice().reverse().forEach(([x, z], i) => i ? hl.lineTo(x, z) : hl.moveTo(x, z)); hl.closePath(); shp.holes.push(hl);
      const gg = new THREE.ExtrudeGeometry(shp, { depth, bevelEnabled: false }); gg.rotateX(Math.PI / 2); const me = new THREE.Mesh(gg, m); me.position.y = top; me.castShadow = true; me.receiveShadow = true; tg.add(me); return me; };
    if (nq >= 3) { ring(Q, off(PT), Y + par, par, wallm); ring(off(-cw / 2), off(PT + cw / 2), Y + par + ct, ct, cop); }
  }
  for (let f = 0; f < 4; f++) { const yb = Y - 0.5 - 10 * f - 5.5; box(tg, pw * 0.7, 4, 0.1, pw / 2, yb, pd + 0.05, win, false); box(tg, pw, 0.4, 3, pw / 2, yb - 2.6, pd + 1.5, side2, false); }
  const gy = Y - 0.5 - BH; const gr = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), P('t_gnd', 0xA9A296)); gr.rotation.x = -Math.PI / 2; gr.position.set(pw / 2, gy, pd / 2); tg.add(gr);
  const rf = t.road_front !== false, rb = !!t.road_back;   // roads in front (the usual) and / or at the back
  if (rf) box(tg, 400, 0.1, 24, pw / 2, gy + 0.05, pd + 15, road, false);
  if (rb) box(tg, 400, 0.1, 24, pw / 2, gy + 0.05, -15, road, false);
  const cs = t.corner === 'left' || t.corner === 'right' ? t.corner : '';   // a corner plot: the road on that side
  if (cs) box(tg, 24, 0.1, 400, cs === 'left' ? -15 : pw + 15, gy + 0.06, pd / 2, road, false);
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const nb = (x, z, w, d) => { const h = BH - 1 - rnd() * 4,   /* 258 (owner): neighbours at about our height, their stairs rooms not towering over us */ m = P('t_nb' + (seed % 3), [0xD9CBB5, 0xE6DDD0, 0xCFC2AE][seed % 3]); box(tg, w, h, d, x, gy + h / 2, z, m, false); box(tg, w, 3, 0.6, x, gy + h + 1.5, z + d / 2 - 0.3, m, false);
    if (rnd() > 0.5) box(tg, 9, 8, 14, x + (rnd() > 0.5 ? w / 2 - 5 : -w / 2 + 5), gy + h + 4, z, m, false); };
  if (cs !== 'left') { nb(-pw / 2 - 0.3, pd / 2, pw, pd); if (!rb) nb(-pw / 2 - 0.3, -pd / 2 - 0.3, pw, pd); }
  if (cs !== 'right') { nb(pw * 1.5 + 0.3, pd / 2, pw, pd); if (!rb) nb(pw * 1.5 + 0.3, -pd / 2 - 0.3, pw, pd); }
  if (rb) nb(pw / 2, -30 - pd / 2, pw * 3, pd); else nb(pw / 2, -pd / 2 - 0.3, pw, pd);
  if (rf) nb(pw / 2, pd + 30 + pd / 2, pw * 3, pd); else nb(pw / 2, pd + pd / 2 + 0.3, pw, pd);
  // a neighbour's wall that rises above our parapet on a side
  const HW = 12, hw = P('t_hw', 0xD4C6B0);
  const hwo = t.hw || {}, hH = sd => Math.max(3, +((hwo[sd] || {}).h) || HW), hL = (sd, full) => Math.max(1, Math.min(full, +((hwo[sd] || {}).l) || full));   // 233: its height + length (from the back / the left)
  if (hi.left && cs !== 'left') { const H = hH('left'), L = hL('left', pd); box(tg, 0.75, H, L, -0.4, Y + H / 2, L / 2, hw); }
  if (hi.right && cs !== 'right') { const H = hH('right'), L = hL('right', pd); box(tg, 0.75, H, L, pw + 0.4, Y + H / 2, L / 2, hw); }
  if (hi.back && !rb) { const H = hH('back'), L = hL('back', pw); box(tg, L, H, 0.75, L / 2, Y + H / 2, -0.4, hw); }
  // what's already on the roof
  const drawMst = (M0, GM) => { if (!GM) return;   /* 446: shared by the stairs-room roof stairs and every structure's own stairs (b.st) */
    const sd = GM.sd, H = GM.H, ms = P('t_mst', 0x2E2E2E), tr = P('t_mstr', 0x4A4A4A), xs = sd === 'left' || sd === 'right', L = xs ? +M0.d : +M0.w, n = { left: [-1, 0], right: [1, 0], back: [0, -1], front: [0, 1] }[sd];
    const o = xs ? [sd === 'left' ? +M0.x : +M0.x + +M0.w, +M0.z] : [+M0.x, sd === 'back' ? +M0.z : +M0.z + +M0.d], u = xs ? [0, 1] : [1, 0], at = (a, off, y) => [o[0] + u[0] * a + n[0] * off, Y + y, o[1] + u[1] * a + n[1] * off];
    const dr = M0.door === sd, put = (m, a, off, y) => { const p = at(a, off, y); m.position.set(p[0], p[1], p[2]); tg.add(m); m.castShadow = true; return m; }, bx = (w, h, d, a, off, y, mt) => put(new THREE.Mesh(new THREE.BoxGeometry(xs ? d : w, h, xs ? w : d), mt), a, off, y);
    if (GM.type === 'ladder') { const a = GM.a; [-0.7, 0.7].forEach(e => bx(0.1, H + 3, 0.1, a + e, 0.45, (H + 3) / 2, ms)); for (let y = 1; y < H + 2.5; y += 1) bx(1.4, 0.06, 0.06, a, 0.45, y, tr); bx(0.1, 0.1, 0.5, a - 0.7, 0.25, H - 0.5, ms); bx(0.1, 0.1, 0.5, a + 0.7, 0.25, H - 0.5, ms); }
    else if (GM.type === 'spiral') { const a = GM.a, c = at(a, 2.7, 0), col = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, H + 3, 10), ms); col.position.set(c[0], Y + (H + 3) / 2, c[2]); tg.add(col); const ns = Math.round(H / 0.62);
      for (let k = 0; k < ns; k++) { const ang = k * 0.42 + Math.atan2(n[0], n[1]) + Math.PI, st = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 0.75), tr); st.position.set(c[0] + Math.cos(ang) * 1.25, Y + (k + 1) * H / ns, c[2] - Math.sin(ang) * 1.25); st.rotation.y = ang; st.castShadow = true; tg.add(st); } }
    else { const run = GM.run, a0 = GM.a0, W2 = GM.w, rv = GM.rev ? -1 : 1, ns = Math.round(H / 0.6);   // a straight MS flight along the wall — rising away from its foot (302: the foot is the end away from the parapet; width / length / place from the 2D plan)
      for (let k = 0; k < ns; k++) bx(run / ns + 0.05, 0.1, W2, rv > 0 ? a0 + (k + 0.5) * run / ns : a0 + run - (k + 0.5) * run / ns, W2 / 2 + 0.05, (k + 1) * H / ns, tr);
      const sl = Math.hypot(run, H), ang = Math.atan2(H, run) * rv, mk = off => { const m = new THREE.Mesh(new THREE.BoxGeometry(sl, 0.35, 0.1), ms); const p = at(a0 + run / 2, off, H / 2); m.position.set(p[0], p[1], p[2]); if (xs) { m.rotation.y = Math.PI / 2; m.rotation.x = 0; m.rotateZ(-ang); } else m.rotation.z = ang; m.castShadow = true; tg.add(m); };
      mk(0.1); mk(W2 + 0.05); const hr = new THREE.Mesh(new THREE.BoxGeometry(sl, 0.06, 0.06), ms), p2 = at(a0 + run / 2, W2 + 0.05, H / 2 + 3); hr.position.set(p2[0], p2[1], p2[2]); if (xs) { hr.rotation.y = Math.PI / 2; hr.rotateZ(-ang); } else hr.rotation.z = ang; tg.add(hr); }
    if (GM.land) { const Ld = GM.land; bx(Ld.a1 - Ld.a0, 0.12, Ld.f, (Ld.a0 + Ld.a1) / 2, Ld.f / 2, H - 0.06, tr); [[Ld.a0 + 0.1, Ld.f - 0.1], [Ld.a1 - 0.1, Ld.f - 0.1]].forEach(([aa, ff]) => bx(0.1, H, 0.1, aa, ff, H / 2, ms)); bx(Ld.a1 - Ld.a0, 0.06, 0.06, (Ld.a0 + Ld.a1) / 2, Ld.f - 0.05, H + 3, ms); [Ld.a0 + 0.05, Ld.a1 - 0.05].forEach(aa => bx(0.06, 3, 0.06, aa, Ld.f - 0.05, H + 1.5, ms)); } };   /* a landing in front of a raised door */
  if (t.mstair && GM.type) { const M0 = (t.blocks || []).find(b => b.type === 'mumty'); if (M0) drawMst(M0, mstGeom(t, M0)); }
  (t.blocks || []).forEach(bk => { if (bk.st && bk.st.type && ['mumty', 'room', 'lift'].includes(bk.type) && (bk.st.state !== 'new' || t.hiOn !== false)) drawMst(bk, bstGeom(t, bk)); });
  if (t.pipes && t.pipes.face) { const M0 = (t.blocks || []).find(b => b.type === 'mumty'); if (M0) { const pv = P('t_pvc', 0x8C8C88), f = t.pipes.face, H0 = +M0.h || 9;   // 246: open plumbing pipes on the stairs-room wall
    const po = +t.pipes.off || 0; [-0.7, 0, 0.7].forEach((u0, k) => { const u = u0 + po, r = k === 1 ? 0.22 : 0.16, cx = f === 'left' ? M0.x - 0.3 : f === 'right' ? M0.x + M0.w + 0.3 : M0.x + M0.w / 2 + u, cz = f === 'back' ? M0.z - 0.3 : f === 'front' ? M0.z + M0.d + 0.3 : M0.z + M0.d / 2 + u;
      const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, H0 + 0.6, 12), pv); c.position.set(cx, Y + (H0 + 0.6) / 2, cz); c.castShadow = true; tg.add(c); }); } }
  (t.blocks || []).forEach((bk, i) => {
    const xb = !!(bk.xin && t.hiOn); if (xb && bk.type !== 'mumty') return;   /* 614 (owner): a stairs room with work inside keeps its chajja / tanks / screen (they go with Roof off); its walls are drawn by the 'xroom' item */
    if (false) return;   /* 579: an existing room with new work inside — drawn by its 'xroom' item (walls as they are, roof off shows the inside) */
    const bg = new THREE.Group(); bg.userData.st = { i }; if (xb) bg.userData.xin = 1; tg.add(bg); const x = +bk.x + bk.w / 2, z = +bk.z + bk.d / 2, h = bk.type === 'shaft' && bk.h != null && bk.h !== '' && +bk.h >= 0 && +bk.h < 1 ? Math.max(0.08, +bk.h) : (bk.type !== 'ac' && +bk.h > 0 ? +bk.h : 0) || BH_[bk.type] || 9;   // a height the customer typed
    if (bk.type === 'ac') {   // 222: split AC outdoor units of a standard size (~2.75 × 1 × 2 ft) on low stands, one per 3 ft of the block, fans facing the open terrace
      const acm = P('t_ac', 0xD9DCDD), grill = P('t_acg', 0x3A3F44), alongX = bk.w >= bk.d, L = alongX ? bk.w : bk.d, n = Math.max(1, Math.round(L / 3)), ul = Math.min(2.75, L / n - 0.25), ud = Math.min(1.05, alongX ? bk.d : bk.w), uh = Math.min(2, h - 0.4);
      const dx = pw / 2 - x, dz = pd / 2 - z, sx = alongX ? 0 : Math.sign(dx || 1) * ((bk.w - ud) / 2), sz = alongX ? Math.sign(dz || 1) * ((bk.d - ud) / 2) : 0;
      for (let k = 0; k < n; k++) { const off = -L / 2 + (k + 0.5) * (L / n), ux = alongX ? x + off : x + sx, uz = alongX ? z + sz : z + off;
        box(bg, alongX ? ul : ud, uh, alongX ? ud : ul, ux, Y + 0.4 + uh / 2, uz, acm); box(bg, alongX ? ul - 0.2 : 0.2, 0.4, alongX ? 0.2 : ul - 0.2, ux, Y + 0.2, uz, grill, false);
        const fan = new THREE.Mesh(new THREE.CircleGeometry(Math.min(uh, ul) * 0.34, 24), grill);
        if (alongX) { fan.position.set(ux - ul * 0.15, Y + 0.4 + uh / 2, uz + Math.sign(dz || 1) * (ud / 2 + 0.02)); if (dz < 0) fan.rotation.y = Math.PI; }
        else { fan.position.set(ux + Math.sign(dx || 1) * (ud / 2 + 0.02), Y + 0.4 + uh / 2, uz - ul * 0.15); fan.rotation.y = dx > 0 ? Math.PI / 2 : -Math.PI / 2; }
        bg.add(fan); }
      return;
    }
    if (bk.type === 'col') {   // 608 (owner): a column left on the roof for a future floor — plain cement, bars sticking out, or a granite top
      box(bg, bk.w, h, bk.d, x, Y + h / 2, z, P('t_colc', 0xB8B2A7));
      if (bk.top === 'bar') { const rm = P('t_rebar', 0x5A3A28); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, c]) => { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.8, 6), rm); r.position.set(x + a * (bk.w / 2 - 0.2), Y + h + 0.9, z + c * (bk.d / 2 - 0.2)); r.rotation.z = a * 0.04; r.castShadow = true; bg.add(r); }); }
      else if (bk.top === 'granite') box(bg, +bk.w + 0.17, 0.08, +bk.d + 0.17, x, Y + h + 0.04, z, P('t_gran', 0x2B2A29));
      return; }
    if (bk.type === 'shaft') { const th = 0.33; box(bg, bk.w, h, th, x, Y + h / 2, z - bk.d / 2 + th / 2, plaster); box(bg, bk.w, h, th, x, Y + h / 2, z + bk.d / 2 - th / 2, plaster);
      box(bg, th, h, bk.d, x - bk.w / 2 + th / 2, Y + h / 2, z, plaster); box(bg, th, h, bk.d, x + bk.w / 2 - th / 2, Y + h / 2, z, plaster); box(bg, bk.w - 0.6, 0.05, bk.d - 0.6, x, Y + 0.3, z, dark, false); return; }
    if (bk.type === 'troom') {   // 273 (owner): a temporary room — MS posts + a sloped sheet roof, walls of net (jaal) or PVC sheet
      const ms = P('t_trms', 0x3A3D40), net = bk.mat === 'pvc', H1 = h, H2 = h + 0.9, wl = new THREE.MeshStandardMaterial(net ? { color: 0x2F5A3A, transparent: true, opacity: 0.45, roughness: 1, side: THREE.DoubleSide } : { color: 0xE3ECF0, transparent: true, opacity: 0.55, roughness: 0.35, side: THREE.DoubleSide });
      const x0 = +bk.x, z0 = +bk.z, nx = Math.max(1, Math.round(bk.w / 5)), nz = Math.max(1, Math.round(bk.d / 5)), post = (px, pz, ph) => box(bg, 0.17, ph, 0.17, px, Y + ph / 2, pz, ms);
      for (let i = 0; i <= nx; i++) { const px = x0 + bk.w * i / nx; post(px, z0, H2); post(px, z0 + bk.d, H1); }
      for (let j = 1; j < nz; j++) { const pz = z0 + bk.d * j / nz, ph = H2 - (H2 - H1) * j / nz; post(x0, pz, ph); post(x0 + bk.w, pz, ph); }
      const wall = (L, ph, px, pz, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(L, ph), wl); m.position.set(px, Y + ph / 2, pz); m.rotation.y = ry; bg.add(m); };
      wall(bk.w, H2, x, z0, 0); wall(bk.w, H1, x, z0 + bk.d, 0); wall(bk.d, (H1 + H2) / 2, x0, z, Math.PI / 2); wall(bk.d, (H1 + H2) / 2, x0 + bk.w, z, Math.PI / 2);
      [z0, z0 + bk.d].forEach((pz, k) => box(bg, bk.w, 0.12, 0.12, x, Y + (k ? H1 : H2), pz, ms, false)); [x0, x0 + bk.w].forEach(px => { const rl = box(bg, 0.12, 0.12, Math.hypot(bk.d, H2 - H1), px, Y + (H1 + H2) / 2, z, ms, false); rl.rotation.x = Math.atan2(H2 - H1, bk.d); });
      const rf = new THREE.Mesh(new THREE.BoxGeometry(bk.w + 0.6, 0.06, Math.hypot(bk.d, H2 - H1) + 0.6), net ? P('t_trrf', 0x8FA0A8) : P('t_trrf2', 0xC9D5DC)); rf.position.set(x, Y + (H1 + H2) / 2 + 0.1, z); rf.rotation.x = Math.atan2(H2 - H1, bk.d); rf.castShadow = true; bg.add(rf);
      for (let i = 0; i < 6; i++) box(bg, 0.04, 0.05, Math.hypot(bk.d, H2 - H1) + 0.5, x0 + bk.w * (i + 0.5) / 6, Y + (H1 + H2) / 2 + 0.15, z, ms, false).rotation.x = Math.atan2(H2 - H1, bk.d);   // roof purlins
      const dm = net ? wl : P('t_trdr', 0xB7C3CA), dz2 = bk.door || (Math.abs(pw / 2 - x) / pw > Math.abs(pd / 2 - z) / pd ? (pw / 2 > x ? 'right' : 'left') : (pd / 2 > z ? 'front' : 'back')); if (dz2 === 'front' || dz2 === 'back') box(bg, 3, 7, 0.06, x, Y + 3.5, dz2 === 'front' ? z0 + bk.d + 0.04 : z0 - 0.04, ms, false) && box(bg, 2.7, 6.7, 0.07, x, Y + 3.45, dz2 === 'front' ? z0 + bk.d + 0.05 : z0 - 0.05, dm, false);
      else { box(bg, 0.06, 7, 3, dz2 === 'left' ? x0 - 0.04 : x0 + bk.w + 0.04, Y + 3.5, z, ms, false); box(bg, 0.07, 6.7, 2.7, dz2 === 'left' ? x0 - 0.05 : x0 + bk.w + 0.05, Y + 3.45, z, dm, false); }
      return; }
    if (!xb) box(bg, bk.w, h, bk.d, x, Y + h / 2, z, wallm);
    if (bk.type === 'mumty' || bk.type === 'room') { const e = mumtyProj(t, bk), G = bk.type === 'mumty' ? mstGap(t, bk) : null, yS = Y + h + 0.17; mumtyCols(t, bk).forEach(c => box(bg, c.w, h + 0.02, c.d, c.x + c.w / 2 - (+bk.x + +bk.w / 2) + x, Y + h / 2, c.z + c.d / 2 - (+bk.z + +bk.d / 2) + z, side2));   /* 349e: RCC columns under a deep chajja */   // 285 (owner): a built room has the same chajja (none where it joins the stairs room); a temp room none   // 266 (owner): the stairs up come through a proper opening in the chajja
      if (!G) box(bg, bk.w + e.l + e.r, 0.35, bk.d + e.b + e.f, x + (e.r - e.l) / 2, yS, z + (e.f - e.b) / 2, side2);
      else { const k = { left: 'l', right: 'r', back: 'b', front: 'f' }[G.sd], e2 = Object.assign({}, e, { [k]: 0 }), X0 = +bk.x - e.l, X1 = +bk.x + +bk.w + e.r, Z0 = +bk.z - e.b, Z1 = +bk.z + +bk.d + e.f, xs = G.sd === 'left' || G.sd === 'right';
        box(bg, bk.w + e2.l + e2.r, 0.35, bk.d + e2.b + e2.f, x + (e2.r - e2.l) / 2, yS, z + (e2.f - e2.b) / 2, side2);
        const s0 = xs ? (G.sd === 'left' ? X0 : +bk.x + +bk.w) : (G.sd === 'back' ? Z0 : +bk.z + +bk.d), sw = e[k], A0 = xs ? Z0 : X0, A1 = xs ? Z1 : X1, o0 = (xs ? +bk.z : +bk.x), g0 = Math.max(A0, o0 + G.g0), g1 = Math.min(A1, o0 + G.g1);
        [[A0, g0], [g1, A1]].forEach(([a, b]) => { if (b - a > 0.1) { if (xs) box(bg, sw, 0.35, b - a, s0 + sw / 2, yS, (a + b) / 2, side2); else box(bg, b - a, 0.35, sw, (a + b) / 2, yS, s0 + sw / 2, side2); } }); } }   // 263 (owner): the usual 2 ft chajja round the stairs room (none where a room joins it)
    else box(bg, bk.w + 0.6, 0.35, bk.d + 0.6, x, Y + h + 0.17, z, side2);
    if (bk.rbw && Array.isArray(bk.rbw.s) && bk.rbw.s.length && ['mumty', 'room', 'lift'].includes(bk.type)) { const th = +bk.rbw.t === 4 ? 0.375 : 0.75, hh = Math.max(1, Math.min(12, +bk.rbw.h || 3)), yb = Y + h + 0.35 + hh / 2, bm = bk.rbw.f === 'e' ? P('t_rbwe', 0xA85A3E) : wallm, cap = P('t_rbwc', 0xB9B1A4);   /* 442: the client's brick wall on the roof edge */
      bk.rbw.s.forEach(sd => { const xs = sd === 'left' || sd === 'right', sg = sd === 'right' || sd === 'front' ? 1 : -1; if (xs) { const px = x + sg * (bk.w / 2 - th / 2); box(bg, th, hh, bk.d, px, yb, z, bm); box(bg, th + 0.06, 0.06, bk.d + 0.06, px, Y + h + 0.35 + hh + 0.03, z, cap, false); } else { const pz = z + sg * (bk.d / 2 - th / 2); box(bg, bk.w, hh, th, x, yb, pz, bm); box(bg, bk.w + 0.06, 0.06, th + 0.06, x, Y + h + 0.35 + hh + 0.03, pz, cap, false); } }); }
    if (!xb && (bk.type !== 'lift' || bk.door) && bk.type !== 'col' && !/tank|counter|column/i.test(bk.name || '')) {   /* 446: a lift room has a door once one is set (often raised: bk.ds) */   // a door on the side that faces the open terrace (382: never on a water tank / counter / column)
      const DD = { front: [0, 1], back: [0, -1], left: [-1, 0], right: [1, 0] }[bk.door], dx = DD ? DD[0] * pw : pw / 2 - x, dz = DD ? DD[1] * pd : pd / 2 - z, door = P('t_door', 0x6B4A2F);   // 221: bk.door = the side the door opens to (asked in the wizard)
      const ds = Math.max(0, Math.min(h - 4.5, +bk.ds || 0)), dh = Math.min(7, h - 1 - ds), xs = Math.abs(dx) / pw > Math.abs(dz) / pd, dsd = xs ? (dx > 0 ? 'right' : 'left') : (dz > 0 ? 'front' : 'back'), dc = blkDoorC(bk, dsd) - (xs ? bk.d : bk.w) / 2;   /* 608: where along the wall · 446: ds = raised from the floor */
      if (dh >= 3.5) if (xs) box(bg, 0.1, dh, Math.min(3.2, bk.d - 1), x + Math.sign(dx) * (bk.w / 2 + 0.05), Y + ds + dh / 2, z + dc, door); else box(bg, Math.min(3.2, bk.w - 1), dh, 0.1, x + dc, Y + ds + dh / 2, z + Math.sign(dz) * (bk.d / 2 + 0.05), door);
    }
    if (!xb) blkXD(bk, t).forEach(d => { const xs = d.sd === 'left' || d.sd === 'right', L = xs ? +bk.d : +bk.w, dw = Math.max(2, Math.min(+d.w || 3, L - 0.6)), dh = Math.max(4, Math.min(+d.h || 7, h - 0.6)), u = Math.max(dw / 2 + 0.2, Math.min(L - dw / 2 - 0.2, +d.u || L / 2)) - L / 2, sg = d.sd === 'right' || d.sd === 'front' ? 1 : -1;   /* 614 */
      const m = d.t === 'glass' ? P('t_wgl', 0x9DB7C4) : d.t === 'ms' ? P('t_xdms', 0x4A4F54) : P('t_door', 0x6B4A2F), fr = P('t_wfr', 0x2E2E2E), yc = Y + dh / 2, px = xs ? x + sg * (bk.w / 2 + 0.05) : x + u, pz = xs ? z + u : z + sg * (bk.d / 2 + 0.05);
      if (xs) { box(bg, 0.1, dh, dw, px, yc, pz, m); box(bg, 0.14, 0.12, dw + 0.24, px, Y + dh + 0.06, pz, fr, false); box(bg, 0.14, dh, 0.12, px, yc, pz - dw / 2 - 0.06, fr, false); box(bg, 0.14, dh, 0.12, px, yc, pz + dw / 2 + 0.06, fr, false); }
      else { box(bg, dw, dh, 0.1, px, yc, pz, m); box(bg, dw + 0.24, 0.12, 0.14, px, Y + dh + 0.06, pz, fr, false); box(bg, 0.12, dh, 0.14, px - dw / 2 - 0.06, yc, pz, fr, false); box(bg, 0.12, dh, 0.14, px + dw / 2 + 0.06, yc, pz, fr, false); } });
    if (!xb && Array.isArray(bk.wins) && bk.wins.length) { const fr = P('t_wfr', 0x2E2E2E), gl = P('t_wgl', 0x9DB7C4);   /* 608 (owner): windows on its walls, like doors */
      bk.wins.forEach(w => { if (!w || !w.sd) return; const xs = w.sd === 'left' || w.sd === 'right', L = xs ? +bk.d : +bk.w, ww = Math.max(1, Math.min(+w.w || 3, L - 0.6)), wh = Math.max(1, Math.min(+w.h || 3, h - 1)), sl = Math.max(0.5, Math.min(+w.s != null && w.s !== '' ? +w.s : 3, h - wh - 0.4)), u = Math.max(ww / 2 + 0.2, Math.min(L - ww / 2 - 0.2, +w.u || L / 2)) - L / 2, yc = Y + sl + wh / 2;
        const sg = w.sd === 'right' || w.sd === 'front' ? 1 : -1, px = xs ? x + sg * (bk.w / 2 + 0.03) : x + u, pz = xs ? z + u : z + sg * (bk.d / 2 + 0.03), T = 0.12;
        if (xs) { box(bg, 0.06, wh, ww, px, yc, pz, gl, false); box(bg, 0.12, T, ww + T, px, yc + wh / 2, pz, fr, false); box(bg, 0.12, T, ww + T, px, yc - wh / 2, pz, fr, false); box(bg, 0.12, wh, T, px, yc, pz - ww / 2, fr, false); box(bg, 0.12, wh, T, px, yc, pz + ww / 2, fr, false); box(bg, 0.12, wh, 0.06, px, yc, pz, fr, false); box(bg, 0.3, 0.08, ww + 0.3, px + sg * 0.1, yc - wh / 2 - 0.08, pz, side2, false); }
        else { box(bg, ww, wh, 0.06, px, yc, pz, gl, false); box(bg, ww + T, T, 0.12, px, yc + wh / 2, pz, fr, false); box(bg, ww + T, T, 0.12, px, yc - wh / 2, pz, fr, false); box(bg, T, wh, 0.12, px - ww / 2, yc, pz, fr, false); box(bg, T, wh, 0.12, px + ww / 2, yc, pz, fr, false); box(bg, 0.06, wh, 0.12, px, yc, pz, fr, false); box(bg, ww + 0.3, 0.08, 0.3, px, yc - wh / 2 - 0.08, pz + sg * 0.1, side2, false); } }); }
    if (bk.type === 'mumty' && t.tanks !== false && t.tankScreen === 'existing') { const sm = P('t_tscr', 0x9C8F80), H = 4.5, y = Y + h + 0.35 + H / 2, ins = 0.4;   // 238: the screen already round the tanks (kept)
      box(bg, bk.w - ins * 2, H, 0.15, x, y, z - bk.d / 2 + ins, sm); box(bg, bk.w - ins * 2, H, 0.15, x, y, z + bk.d / 2 - ins, sm); box(bg, 0.15, H, bk.d - ins * 2, x - bk.w / 2 + ins, y, z, sm); box(bg, 0.15, H, bk.d - ins * 2, x + bk.w / 2 - ins, y, z, sm); }
    if (bk.type === 'mumty' && t.tanks !== false) { const n = Math.max(bk.w, bk.d) >= 12 ? 2 : 1, along = bk.d >= bk.w; for (let j = 0; j < n; j++) { const tk = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 4, 20), P('t_tank', 0x1F2224)); const o = n > 1 ? (j ? 3 : -3) : 0; tk.position.set(x + (along ? 0 : o), Y + h + 2.35, z + (along ? o : 0)); tk.castShadow = true; bg.add(tk); } }
    if (xb) bg.traverse(o => { if (o.isMesh) o.userData.roofPart = true; });   /* 614: chajja / tanks / screens of a stairs room with work inside go with Roof off */
  });
}
// 193j: things around the cabin (sofa, planters, a pergola…) drawn by space3d's own models, loaded the first time they're needed
let AROUND = null, AROUND_LOADING = false;
function aroundOn(tg, t, y) {
  if (!AROUND) { if (!AROUND_LOADING) { AROUND_LOADING = true; import('./space3d.js?v=458').then(m => { AROUND = m.itemsGroup; if (R.last) { R.key = ''; show(...R.last); } }).catch(() => {}); } return; }
  try { const r = AROUND(t.around, { sel: t.asel != null ? t.asel : null, labels: !t.nolab }); r.g.position.y = y; tg.add(r.g); } catch (e) { if (window.console) console.warn(e); }
}
function itemAt(hits) { const h = hits[0]; if (!h) return null; let o = h.object, hd = null; while (o) { if (hd == null && o.userData && o.userData.it != null) hd = o; if (o.name === 'planitems') return hd; o = o.parent; } return null; }
function plotOf() { return R.group && R.group.getObjectByName('plot'); }
function toPlot(p) { const tg = plotOf(); return tg ? tg.worldToLocal(p.clone()) : p; }

// ---- furniture (shown for ideas only): built from simple shapes; local origin = centre of its footprint, back towards -z
function F() { return new THREE.Group(); }
function legs(g, w, d, h, m, t = 0.16) { [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => box(g, t, h, t, a * (w / 2 - t), h / 2, b * (d / 2 - t), m)); }
function table(w, d, h = 2.5, top = 'oak', leg = 'blk') { const g = F(); box(g, w, 0.12, d, 0, h, 0, mat(top)); legs(g, w, d, h, mat(leg)); return g; }
function chair(m = 'blk') { const g = F(); rb(g, 1.5, 0.22, 1.45, 0, 1.52, 0.02, mat(m), 0.08); const bk = rb(g, 1.45, 1.35, 0.16, 0, 2.35, -0.66, mat(m), 0.07); bk.rotation.x = -0.08; legs(g, 1.4, 1.4, 1.42, mat('blk'), 0.09); return g; }   /* 439: softer seat + back */
function at(parent, child, x, z, ry = 0) { child.position.set(x, 0, z); child.rotation.y = ry; parent.add(child); return child; }
/* 439 (owner: "cabin customiser mei furniture sahi nahi"): one upholstered build for every sofa / armchair — legs, a base frame, one seat cushion per seat, a back frame + back cushions, rounded arms, two throw pillows; the L / U shapes are runs + corner seats of the same build */
function rb(g, w, h, d, x, y, z, m, r = 0.12, cast = true) { const b = new THREE.Mesh(rboxGeo(Math.max(w, 0.05), Math.max(h, 0.05), Math.max(d, 0.05), r), m); b.position.set(x, y, z); b.castShadow = cast; b.receiveShadow = true; g.add(b); return b; }
const SO = { d: 3, leg: 0.35, base: 0.55, cush: 0.42, back: 2.65, arm: 2.05, aw: 0.55, bk: 0.5 };
function upRun(len, o) {   // a straight run, local x −len/2…len/2, back at z = −d/2, seat front at +d/2; o = {armL, armR, backL, backR, seats, fab, pil}
  o = o || {}; const g = F(), d = o.d || SO.d, fab = mat(o.fab || 'fab'), cus = mat(o.fab || 'fab'), y0 = SO.leg, yS = y0 + SO.base, aL = o.armL ? SO.aw : 0, aR = o.armR ? SO.aw : 0, bL = o.backL ? SO.bk : 0, bR = o.backR ? SO.bk : 0;
  rb(g, len, SO.base, d, 0, y0 + SO.base / 2, 0, fab, 0.06);   // base frame
  rb(g, len, SO.back - y0, SO.bk, 0, y0 + (SO.back - y0) / 2, -d / 2 + SO.bk / 2, fab, 0.1);   // back frame
  if (o.armL) rb(g, SO.aw, SO.arm - y0, d, -len / 2 + SO.aw / 2, y0 + (SO.arm - y0) / 2, 0, fab, 0.16);
  if (o.armR) rb(g, SO.aw, SO.arm - y0, d, len / 2 - SO.aw / 2, y0 + (SO.arm - y0) / 2, 0, fab, 0.16);
  if (o.backL) rb(g, SO.bk, SO.back - y0, d, -len / 2 + SO.bk / 2, y0 + (SO.back - y0) / 2, 0, fab, 0.1);
  if (o.backR) rb(g, SO.bk, SO.back - y0, d, len / 2 - SO.bk / 2, y0 + (SO.back - y0) / 2, 0, fab, 0.1);
  const x0 = -len / 2 + Math.max(aL, bL), x1 = len / 2 - Math.max(aR, bR), sw = x1 - x0, n = Math.max(1, o.seats || Math.round(sw / 2.3)), cw = sw / n, zs = SO.bk + 0.42, cd = d - zs - 0.04;
  for (let j = 0; j < n; j++) { const cx = x0 + cw * (j + 0.5);
    rb(g, cw - 0.06, SO.cush, cd, cx, yS + SO.cush / 2, -d / 2 + zs + cd / 2, cus, 0.14);   // seat cushion
    const bc = rb(g, cw - 0.08, 1.15, 0.42, cx, yS + SO.cush + 0.55, -d / 2 + SO.bk + 0.2, cus, 0.17); bc.rotation.x = -0.12; }   // back cushion, leaning
  if (o.backL) { const bc = rb(g, 0.42, 1.15, cd - 0.1, x0 + 0.21 - 0.0, yS + SO.cush + 0.55, -d / 2 + zs + cd / 2 + 0.05, cus, 0.17); bc.rotation.z = 0.12; }
  if (o.backR) { const bc = rb(g, 0.42, 1.15, cd - 0.1, x1 - 0.21, yS + SO.cush + 0.55, -d / 2 + zs + cd / 2 + 0.05, cus, 0.17); bc.rotation.z = -0.12; }
  if (o.pil !== false) { const pl = (x, c, r) => { const q = rb(g, 0.9, 0.9, 0.28, x, yS + SO.cush + 0.5, -d / 2 + SO.bk + 0.5, mat(c), 0.13); q.rotation.set(-0.3, r, 0); };
    if (o.armL || o.pil === 'L') pl(x0 + 0.6, 'terra', 0.35); if (o.armR || o.pil === 'R') pl(x1 - 0.6, 'fab2', -0.35); }
  const lm = mat('blk'); [[x0 + 0.1 - Math.max(aL, bL) + 0.12, -1], [x1 - 0.1 + Math.max(aR, bR) - 0.12, -1], [x0 + 0.1 - Math.max(aL, bL) + 0.12, 1], [x1 - 0.1 + Math.max(aR, bR) - 0.12, 1]].forEach(([x, b]) => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, y0, 10), lm); l.position.set(x, y0 / 2, b * (d / 2 - 0.18)); g.add(l); });
  return g; }
function sofa(w = 7) { return upRun(w, { armL: true, armR: true }); }
function armchair() { return upRun(2.8, { armL: true, armR: true, seats: 1, fab: 'fab2', pil: false }); }
function rug(w, d) { const g = F(); box(g, w, 0.04, d, 0, 0.06, 0, mat('rug'), false); return g; }
function plant() { const g = F(); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 1.4, 16), mat('pot')); p.position.y = 0.7; p.castShadow = true; g.add(p);
  [[0, 2.3, 0, 0.9], [0.4, 2.9, 0.2, 0.7], [-0.35, 3.2, -0.2, 0.65], [0.1, 3.7, 0, 0.55]].forEach(([x, y, z, r], j) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat(j % 2 ? 'leaf' : 'leaf2')); m.position.set(x, y, z); m.castShadow = true; g.add(m); }); return g; }
/* 531 (owner: 'table lamp bas glow, effect nahi'): every lamp shade carries a warm lamp of its own (on at night) */
function lampLt(g, x, y, z, i) { const l = new THREE.PointLight(0xFFB070, i || 6, 11, 2); l.position.set(x, y, z); l.userData.lampPt = 1; l.visible = !!(R && R.night); g.add(l); return l; }
function chevTray(w, d) { const m = chevMat().clone(); m.map = m.map.clone(); m.map.needsUpdate = true; m.map.repeat.set(Math.max(0.5, w / 2), Math.max(0.5, d / 2)); return m; }   /* 531: the shower area's floor = the washroom's own chevron tiles */
function floorLamp() { const g = F(); box(g, 0.08, 5, 0.08, 0, 2.5, 0, mat('blk')); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 0.8, 20, 1, true), mat('lamp')); s.position.y = 5.2; g.add(s); lampLt(g, 0, 5.0, 0, 8); box(g, 0.9, 0.06, 0.9, 0, 0.03, 0, mat('blk')); return g; }
function deskSet() { const g = F(); at(g, table(5, 2.4, 2.5, 'desk'), 0, -1.05); box(g, 1.9, 1.2, 0.08, 0, 3.25, -1.8, mat('screen')); box(g, 0.2, 0.6, 0.2, 0, 2.85, -1.8, mat('blk')); at(g, chair(), 0, 0.9, Math.PI); return g; }
function meetSet(w = 6) { const g = F(); at(g, table(w, 3, 2.5, 'oak'), 0, 0); const n = Math.max(2, Math.floor(w / 2.2)); for (let j = 0; j < n; j++) { const x = -w / 2 + w / n * (j + 0.5); at(g, chair(), x, -2.1); at(g, chair(), x, 2.1, Math.PI); } return g; }
function cafeSet() { const g = F(); const t = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.1, 28), mat('oak')); t.position.y = 2.5; t.castShadow = true; g.add(t); box(g, 0.15, 2.5, 0.15, 0, 1.25, 0, mat('blk')); at(g, chair('terra'), 0, -1.7); at(g, chair('terra'), 0, 1.7, Math.PI); return g; }
function diningSet() { const g = F(); at(g, table(5, 3, 2.5, 'oak'), 0, 0); [-1.6, 0, 1.6].forEach(x => { at(g, chair('fab2'), x, -2.1); at(g, chair('fab2'), x, 2.1, Math.PI); }); return g; }
function bedSet() { const g = F(); box(g, 5.2, 1.0, 6.6, 0, 0.6, 0.4, mat('oak')); box(g, 5.0, 0.7, 6.3, 0, 1.4, 0.45, mat('linen')); box(g, 5.05, 0.25, 3.2, 0, 1.8, 1.9, mat('fab2'));
  box(g, 1.8, 0.45, 1.0, -1.2, 1.95, -2.2, mat('linen')); box(g, 1.8, 0.45, 1.0, 1.2, 1.95, -2.2, mat('linen')); box(g, 5.6, 3.6, 0.35, 0, 1.8, -2.95, mat('fab'));
  [-3.5, 3.5].forEach(x => { box(g, 1.4, 1.8, 1.4, x, 0.9, -2.3, mat('oak')); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.6, 16), mat('lamp')); l.position.set(x, 2.3, -2.3); g.add(l); lampLt(g, x, 2.5, -2.0); }); return g; }
function bedSmall() { const g = F(); box(g, 4.2, 1.0, 6.6, 0, 0.6, 0.3, mat('oak')); box(g, 4.0, 0.7, 6.3, 0, 1.4, 0.35, mat('linen')); box(g, 4.05, 0.25, 3, 0, 1.8, 1.8, mat('fab2')); box(g, 2.6, 0.45, 1.0, 0, 1.95, -2.3, mat('linen')); box(g, 4.6, 3.4, 0.35, 0, 1.7, -3.05, mat('fab')); return g; }
function wardrobe(ww = 4) { return wardF(ww); }   /* 508: the fancy wardrobe (wardF) everywhere */
function shelf() { const g = F(); at(g, bookK(4), 0, 1.15); return g; }   /* 439: open shelves, same as the catalogue bookshelf */
function counter() { const g = F(); box(g, 6, 3.4, 2, 0, 1.7, 0, mat('oak')); box(g, 6.2, 0.12, 2.2, 0, 3.45, 0, mat('desk')); [-2, 0, 2].forEach(x => { box(g, 0.9, 0.12, 0.9, x, 2.6, 1.9, mat('terra')); box(g, 0.1, 2.6, 0.1, x, 1.3, 1.9, mat('blk')); }); return g; }
function lounge(sm) { const g = F(), w = sm ? 6 : 7; at(g, rug(w + 1.5, 5.5), 0, 0.2); at(g, sofa(w), 0, -2.1); at(g, table(3.2, 1.8, 1.3, 'oak'), 0, 0.3); if (!sm) { at(g, armchair(), -w / 2 + 0.6, 2.4, Math.PI * 0.85); at(g, armchair(), w / 2 - 0.6, 2.4, -Math.PI * 0.85); } return g; }
// what each use gets: [maker, width, depth, where: wall | centre | corner, how many]
const SETS = {
  lounge: (A) => [[() => lounge(A < 110), A < 110 ? 7.5 : 9, A < 110 ? 6 : 7.6, 'wall', 1, [[() => lounge(true), 7.5, 6], [() => sofa(6), 6, 3.1], [armchair, 2.6, 2.6]]], [diningSet, 7, 6.6, 'centre', A >= 200 ? 1 : 0], [plant, 1.4, 1.4, 'corner', 2], [floorLamp, 1.2, 1.2, 'corner', 1]],
  office: (A) => [[deskSet, 5, 4.4, 'wall', Math.max(1, Math.min(4, Math.round(A / 70))), [[deskSet, 5, 4.4, 'centre']]], [() => meetSet(A >= 260 ? 8 : 6), A >= 260 ? 8 : 6, 6.4, 'centre', A >= 170 ? 1 : 0], [shelf, 4, 1.2, 'wall', A >= 120 ? 1 : 0], [plant, 1.4, 1.4, 'corner', 2]],
  cafe: (A) => [[counter, 6, 3.8, 'wall', A >= 90 ? 1 : 0], [cafeSet, 3.6, 4.6, 'centre', Math.max(1, Math.min(8, Math.floor(A / 38)))], [plant, 1.4, 1.4, 'corner', 3]],
  stay: (A) => [[bedSet, 8.6, 7.4, 'wall', 1, [[bedSmall, 4.8, 7], [bedSmall, 4.8, 7, 'centre']]], [wardrobe, 4, 2, 'wall', A >= 110 ? 1 : 0], [armchair, 2.6, 2.6, 'corner', A >= 130 ? 1 : 0], [plant, 1.4, 1.4, 'corner', 1], [() => lounge(true), 7.5, 6, 'wall', A >= 240 ? 1 : 0]],
};
/* 512 (owner): framed abstract paintings on the cabin's inside walls — only where the wall is paint / wallpaper and nothing else is on it (no feature wall, glass, door, window, AC, tall furniture, rooms). Sets of 3 / 2, one on a narrow wall; 3″ clear of wall ends, other frames and furniture. Off per wall: lay.inside.walls.noArt[side] / all: walls.art === false */
const ART = [], ARTJ = new Map(); let ARTSIDE = [];
const ART_PAL = [['#C26445', '#55634A', '#EADCC8', '#2E2E2E', '#D9A441'], ['#2F4058', '#E8B4A0', '#F3EDE3', '#9CAF88', '#C9A27E'], ['#8A5A44', '#D6D2C7', '#3E5C5A', '#E7C98F', '#1F1F1F'], ['#B5654A', '#F2E3CF', '#6F7F62', '#D4A373', '#33415C'], ['#7D4E57', '#E9D8C4', '#A3B18A', '#C08552', '#2B2D42']];
function artTex(seed, pal, st) { const key = 'art' + seed + (st || ''); if (M[key]) return M[key];
  let s = (seed * 9301 + 49297) % 233280 || 7; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 320; const x = cv.getContext('2d'), AP = (st && ART_ST[st]) || ART_PAL, P = AP[pal % AP.length];
  x.fillStyle = '#FBF8F2'; x.fillRect(0, 0, 256, 320); const m = 22, iw = 256 - 2 * m, ih = 320 - 2 * m;   // white mount round the print
  x.save(); x.beginPath(); x.rect(m, m, iw, ih); x.clip(); x.fillStyle = P[2]; x.fillRect(m, m, iw, ih);
  const kind = Math.floor(rnd() * 4);
  for (let i = 0; i < 6; i++) { x.fillStyle = P[(i + Math.floor(rnd() * 5)) % 5]; x.globalAlpha = 0.75 + rnd() * 0.25; const cx = m + rnd() * iw, cy = m + rnd() * ih, r = 25 + rnd() * 70;
    x.beginPath(); if (kind === 0 || (kind === 3 && i % 2)) x.arc(cx, cy, r, 0, Math.PI * 2); else if (kind === 1) { x.arc(cx, cy, r, Math.PI * (rnd() > 0.5 ? 0 : 1), Math.PI * (rnd() > 0.5 ? 1 : 2)); x.lineTo(cx, cy); } else if (kind === 2) x.rect(cx - r / 2, cy - r, r, r * 1.6); else { x.moveTo(cx - r, cy); x.bezierCurveTo(cx - r, cy - r * 1.2, cx + r, cy - r * 0.4, cx + r * 0.8, cy + r * 0.3); x.bezierCurveTo(cx + r * 0.5, cy + r, cx - r * 0.6, cy + r * 0.8, cx - r, cy); } x.fill(); }
  x.globalAlpha = 1; x.strokeStyle = P[3]; x.lineWidth = 3; x.beginPath(); x.moveTo(m + rnd() * iw, m); x.bezierCurveTo(m + rnd() * iw, m + ih * 0.4, m + rnd() * iw, m + ih * 0.6, m + rnd() * iw, m + ih); x.stroke(); x.restore();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const mm = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }); mm.userData = { keep: 1, pbrNo: 1, art: [seed, pal] }; return (M[key] = mm); }
function artWalls(g, c, lay, L, W, H, T) {
  ART.length = 0; ARTSIDE = []; try { const j = JSON.stringify(lay); if (ARTJ.size > 40) ARTJ.clear(); ARTJ.set(j, ARTSIDE); } catch (e) {}
  const s0 = (lay.inside || {}).walls || {}, all = s0.art !== false && !lay.use, off = s0.noArt || {}, bay = +(c.bay || 4);
  const ft = s0.on && s0.feat && s0.feat !== 'none' ? s0.feat : null, fs = !ft ? null : ({ bed: 'back', gym: 'back', tv: 'left' })[s0.on2] || s0.on2;
  g.updateMatrixWorld(true); const OB = [];   // things standing in the room: [x0, z0, x1, z1, top, name]
  for (const nm of ['furn', 'rfurn', 'places']) { const gr = g.getObjectByName(nm); if (gr) gr.children.forEach(ch => { if (nm === 'places' && ch.userData && /part$/.test(((lay.places || [])[ch.userData.pl] || {}).key || '')) return;   /* 613: a partition is a wall, not a thing in front of one */ const b = new THREE.Box3().setFromObject(ch); if (!b.isEmpty()) OB.push([b.min.x, b.min.z, b.max.x, b.max.z, b.max.y]); }); }
  g.children.forEach(ch => { if (ch.name === 'ac') { const b = new THREE.Box3().setFromObject(ch); OB.push([b.min.x, b.min.z, b.max.x, b.max.z, 99]); } });
  const FR = M.artFr || (M.artFr = (() => { const m = new THREE.MeshStandardMaterial({ color: 0x1E1C1A, roughness: 0.5 }); m.userData = { keep: 1, pbrNo: 1 }; return m; })());
  const ag = new THREE.Group(); ag.name = 'art'; g.add(ag); let seed = 1; const zg = new THREE.Group(); zg.name = 'wzone'; g.add(zg); const WDS = (lay.inside || {}).wdes || {};
  const CAND = [];
  const XS = extSides(lay, L, W).concat(lay.use ? [] : partSides(lay));   /* 532: the joined area's walls too */   /* 613: and both faces of every partition wall */
  for (const side of ['back', 'left', 'right', 'front'].concat(XS.map(x => x.id))) {
    const XG = XS.find(x => x.id === side) || null;
    const WD = lay.use ? null : WDS[side], fsS = WD && fs === side ? null : fs;   /* 514: a wall designed on its own 2D keeps only what was put on it */
    const len = XG ? XG.len : side === 'front' || side === 'back' ? L : W, sf = XG ? sideFrame('cut', L, W, XG) : sideFrame(side, L, W), ks = XG ? [] : (lay.walls || {})[side] || [], A0 = sf.at(0, 0), Uv = (q => [q[0] - A0[0], q[1] - A0[1]])(sf.at(1, 0)), Nv = (q => [q[0] - A0[0], q[1] - A0[1]])(sf.at(0, 1)), RY = Math.atan2(-Nv[0], -Nv[1]);
    const pu = (x, z) => (x - A0[0]) * Uv[0] + (z - A0[1]) * Uv[1], pd = (x, z) => -((x - A0[0]) * Nv[0] + (z - A0[1]) * Nv[1]) - T, bU = (r) => { const us = [pu(r[0], r[1]), pu(r[2], r[1]), pu(r[0], r[3]), pu(r[2], r[3])]; return [Math.min(...us), Math.max(...us)]; }, bD = (r) => Math.min(pd(r[0], r[1]), pd(r[2], r[1]), pd(r[0], r[3]), pd(r[2], r[3]));   /* 532: any wall — u along it, d = how far in from its inside face */
    const rec = { side, part: !!(XG && XG.part), pn: XG && XG.pn, face: XG && XG.face, xs: XG ? { A: XG.A, ux: XG.ux, uz: XG.uz, nx: XG.nx, nz: XG.nz } : null, len, H, wd: !!WD, hand: !!(WD && Array.isArray(WD.art)), cut: [], near: [], acs: [], arts: [], fin: side === fsS ? 'feature' : (s0.on && s0.fin === 'wallpaper' ? 'wallpaper' : 'paint'), feat: side === fsS ? ft : null, n: 0, off: !!off[side] || !all, why: '' };
    const BWS = bwRuns(lay, side, len); rec.bw = BWS.map(q => [q[0], q[1], q[2]]);   /* 521: where this wall is an existing wall (its own 2D shows it) */
    ARTSIDE.push(rec); rec.items = FURN.filter(f => { const r = f.body || f.r; if (!r) return false; const d = bD(r), ur = bU(r); return d < 1 && d > -0.5 && ur[1] > 0 && ur[0] < len; }).map(f => f.key); rec.ac = ACS.filter(a => a.side === side).length; rec.win = (Array.isArray(lay.wins) ? lay.wins : []).filter(x => x && x.side === side).length + ks.filter(k => /window/.test(k)).length;
    
    let free = XG ? [[0, len]] : [], cut = [];   // solid stretches of this wall
    for (let i = 0; i < ks.length;) { let j = i; while (j > 0 && ks[j] === '-') j--; const k = ks[j], sp = ks[i] === '-' ? 1 : spanOf(c, k), b = bayOf(c, k), a = i * bay, e = Math.min(len, (i + sp) * bay); if (b && !b.glass && !b.door && !/window|vent|open|cutx|slide|fold/.test(k)) free.push([a, e]); else cut.push([a, e]); i += sp; }
    const SUB = cut.concat(((lay.open || {})[side] || []).map(q => [+q[0], +q[1]])); if (XG && XG.cut) XG.cut.forEach(q => SUB.push([q[0], q[1]]));   /* 613: a partition's doors */
    for (const x of (Array.isArray(lay.wins) ? lay.wins : [])) if (x && x.side === side) { const u0 = Math.max(0, +x.u || 0); SUB.push([u0, Math.min(len, u0 + (+x.w || 3))]); }
    // things against this wall (within 2 ft of its inside face), in u along the wall
    const near = []; for (const o of OB) { const d = bD(o), [p0, p1] = bU(o);
      if (d < 2 && d > -0.5 && p1 > 0 && p0 < len) near.push([p0, p1, o[4]]); }
    { let i0 = 0; for (let i = 0; i < ks.length;) { let j = i; while (j > 0 && ks[j] === '-') j--; const k = ks[j], sp = ks[i] === '-' ? 1 : spanOf(c, k), b = bayOf(c, k), a = i * bay, e = Math.min(len, (i + sp) * bay);   /* 514: what the wall's own 2D shows, with heights */
        if (k === 'window') { const z = (lay.winsz || {})[side + ':' + i]; let x0 = a + (e - a) * 0.18, x1 = e - (e - a) * 0.18, w0 = 3, w1 = 6.4; if (z) { const ww = Math.min(+z[0] || 2.5, e - a - 0.3), m = (a + e) / 2; x0 = m - ww / 2; x1 = m + ww / 2; w0 = Math.max(+z[2] || 3, 0.3); w1 = Math.min(H - 0.3, w0 + (+z[1] || 3.5)); } rec.cut.push([x0, x1, w0, w1, 'Window']); }
        else if (!b || b.glass || b.door || /vent|open|cutx|slide|fold/.test(k)) rec.cut.push([a, e, 0, H, b && b.door || /slide|fold/.test(k) ? 'Door' : /open|cutx/.test(k) || !b ? 'Open' : 'Glass']);
        i += sp; i0++; }
      for (const q of ((lay.open || {})[side] || [])) rec.cut.push([+q[0], +q[1], 0, H, 'Open']); if (XG && XG.cut) XG.cut.forEach(q => rec.cut.push([q[0], q[1], 0, Math.min(H - 0.3, q[2]), 'Door']));
      for (const x of (Array.isArray(lay.wins) ? lay.wins : [])) if (x && x.side === side) { const u0 = Math.max(0, +x.u || 0), og = x.c === 'g' || x.c === 'd', s1 = og ? 0 : +x.s || 3; rec.cut.push([u0, Math.min(len, u0 + (+x.w || 3)), s1, x.c === 'g' ? H : Math.min(H, s1 + (+x.h || (og ? 7 : 3.5))), x.c === 'd' ? 'Door' : x.c === 'g' ? 'Glass' : 'Window']); }   /* 520 */
      for (const a of ACS) if (a.side === side) rec.acs.push([a.u - 1.4, a.u + 1.4, H - 1.73, H - 0.77]);
      const FB = FURN.filter(f => f.body).map(f => ({ key: f.key, p: bU(f.body) }));
      for (const q of near) { if (q[1] - q[0] < 0.2) continue; let kk = ''; for (const f of FB) { const ov = Math.min(q[1], f.p[1]) - Math.max(q[0], f.p[0]); if (ov > 0.5 * Math.min(q[1] - q[0], f.p[1] - f.p[0])) { kk = f.key; break; } } rec.near.push([Math.max(0, q[0]), Math.min(len, q[1]), q[2], kk]); } }
    if (WD) { wallZones(zg, WD, side, sf, len, H, T, rec.cut, BWS); } else if (!lay.use && side === fsS && ft === 'mirror') wallZones(zg, { z: [{ k: 'mirror', u0: 0.15, u1: len - 0.15, y0: 0.35, y1: H - 0.3 }] }, side, sf, len, H, T, rec.cut, BWS);   /* 548: the old 'mirror wall' feature = the same real mirror */
    const zTh = (u0, u1, y0, y1) => { let m = 0; if (WD && Array.isArray(WD.z)) for (const z of WD.z) if (z && +z.u0 < u1 && +z.u1 > u0 && +z.y0 < y1 && +z.y1 > y0) m = Math.max(m, ZTH[z.k] || 0.01); return m; };
    if (WD && (Array.isArray(WD.art) || Array.isArray(WD.sh))) { let n = 0;   /* 514: paintings / shelves put by hand on the wall's 2D */
      for (const a of (Array.isArray(WD.art) ? WD.art : [])) { if (!a) continue; const fw = Math.max(0.6, +a.w || 2), h = Math.max(0.6, +a.h || 2.6), u = +a.u || len / 2, yc = +a.y || 5.2, pal = a.pal != null ? (+a.pal) % ART_PAL.length : (Math.round(+a.p || seed) * 3 + side.length) % ART_PAL.length, [x, z] = sf.at(u, -(inDep(BWS, T, u - fw / 2, u + fw / 2) + 0.05 + zTh(u - fw / 2, u + fw / 2, yc - h / 2, yc + h / 2))), fr = 0.07;
        if (rec.cut.some(c => c[0] < u + fw / 2 - 0.05 && c[1] > u - fw / 2 + 0.05 && c[2] < yc + h / 2 - 0.05 && c[3] > yc - h / 2 + 0.05)) continue;   /* 530 (owner): a window / glass / door added later where a painting hangs — the painting goes */
        const pc = new THREE.Group(); pc.position.set(x, yc, z); pc.rotation.y = RY; ag.add(pc);
        const cvs = new THREE.Mesh(new THREE.PlaneGeometry(fw - 2 * fr, h - 2 * fr), artTex(Math.round(+a.p || seed), pal)); seed++; cvs.position.z = 0.051; pc.add(cvs);
        box(pc, fw, fr, 0.1, 0, h / 2 - fr / 2, 0, FR, false); box(pc, fw, fr, 0.1, 0, -h / 2 + fr / 2, 0, FR, false); box(pc, fr, h, 0.1, -fw / 2 + fr / 2, 0, 0, FR, false); box(pc, fr, h, 0.1, fw / 2 - fr / 2, 0, 0, FR, false); box(pc, fw - 2 * fr, h - 2 * fr, 0.02, 0, 0, 0.035, FR, false);
        ART.push({ side, u, w: fw, h, y: yc, p: Math.round(+a.p || seed - 1), pal }); n++; }
      for (const sh of (Array.isArray(WD.sh) ? WD.sh : [])) { if (!sh) continue; const sw = Math.max(1, +sh.w || 3), u = +sh.u || len / 2, y = +sh.y || 5, [x, z] = sf.at(u, -(inDep(BWS, T, u - sw / 2, u + sw / 2) + 0.375 + zTh(u - sw / 2, u + sw / 2, y - 0.1, y + 0.1))); shelf3(ag, x, y, z, RY, sw); }
      rec.n = n; rec.arts = ART.filter(a => a.side === side).map(a => ({ u: a.u, y: a.y, w: a.w, h: a.h, p: a.p, pal: a.pal })); if (!n) rec.why = 'hand'; if (Array.isArray(WD.art)) continue; }
    if (side === fsS) { rec.why = 'feature'; continue; }
    const tall = near.filter(q => q[2] >= Math.min(5.8, H - 1.6)); SUB.push(...tall);
    if (WD && Array.isArray(WD.z)) for (const z of WD.z) if (z && z.k === 'mirror') SUB.push([+z.u0 || 0, +z.u1 || 0]); if (!WD && side === fsS && ft === 'mirror') SUB.push([0, len]);   /* 548: no painting on a mirror */
    let runs = []; for (const f of free) runs = runs.concat(uMinus(f[0], f[1], SUB.map(q => [q[0] - 0.25, q[1] + 0.25])));
    // merge touching solid stretches (bay joints)
    runs.sort((a, b) => a[0] - b[0]); const RU = []; for (const r of runs) { const l = RU[RU.length - 1]; if (l && r[0] - l[1] < 0.02) l[1] = r[1]; else RU.push(r.slice()); }
    // a stretch beside a wall end: 3″ from the end
    for (const r of RU) { if (r[0] < 0.25) r[0] = 0.25; if (r[1] > len - 0.25) r[1] = len - 0.25; }
    if (rec.off) { rec.why = 'off'; rec.room = RU.some(r => r[1] - r[0] >= 1.75); continue; }
    let any = false;
    for (const [a, e] of RU) { if (e - a < 1.75) continue; const sofa = rec.near.some(q => /^A_(s[123]|sofa|arm)|sofa/i.test(q[3] || '') && q[1] > a + 0.5 && q[0] < e - 0.5);   /* 534 (owner: 'museum jaisa'): paintings only behind a sofa or on the one big empty wall — candidates first, chosen after every wall is read */
      CAND.push({ side, a, e, sofa, near, rec, sf, BWS, zTh, H, RY }); }
    rec.arts = []; if (!RU.some(r => r[1] - r[0] >= 1.75)) rec.why = RU.length ? 'small' : 'none'; }
  const pickA = CAND.filter(q => q.sofa).sort((p, q) => (q.e - q.a) - (p.e - p.a)).slice(0, 2); if (!pickA.length) { const big = CAND.filter(q => q.e - q.a >= 6.5 && !q.near.some(n => n[1] > q.a && n[0] < q.e)).sort((p, q) => (q.e - q.a) - (p.e - p.a))[0]; if (big) pickA.push(big); }
  CAND.forEach(q => { if (pickA.indexOf(q) < 0 && !q.rec.n && !q.rec.why) q.rec.why = 'few'; });
  for (const C of pickA) { const { side, a, e, near, rec, sf, BWS, zTh, RY } = C; let any = false; { const S = e - a;
      const low = near.filter(q => q[2] < Math.min(5.8, H - 1.6) && q[1] > a && q[0] < e), lowTop = low.reduce((m, q) => Math.max(m, q[2]), 0);
      const n = S >= 6.5 ? 3 : S >= 4 ? 2 : 1, G = Math.min(S, n === 3 ? 7.25 : n === 2 ? 5 : 3), fw = Math.min(n === 1 ? 3 : 2.25, (G - (n - 1) * 0.25) / n);
      const bot0 = Math.max(3.6, lowTop + 0.5), top = H - 0.7; let h = n === 1 ? (fw > 2.4 ? fw * 0.72 : fw * 1.3) : fw * 1.3; h = Math.min(h, 3, top - bot0); if (h < 1.1 || fw < 1.2) continue;
      const gw = n * fw + (n - 1) * 0.25; let cu = (a + e) / 2;   // over the sofa / bed when one is there
      const big = low.filter(q => q[2] > 1.2).sort((p, q) => (q[1] - q[0]) - (p[1] - p[0]))[0]; if (big) cu = Math.min(e - gw / 2, Math.max(a + gw / 2, (big[0] + big[1]) / 2));
      const yc = Math.min(top - h / 2, Math.max(bot0 + h / 2, 5.1)), pal = (seed * 3 + side.length) % ART_PAL.length;
      for (let i = 0; i < n; i++) { const u = cu - gw / 2 + fw / 2 + i * (fw + 0.25), [x, z] = sf.at(u, -(inDep(BWS, T, u - fw / 2, u + fw / 2) + 0.05 + zTh(u - fw / 2, u + fw / 2, yc - h / 2, yc + h / 2))), ax = sf.along === 'x', fr = 0.07;
        const pc = new THREE.Group(); pc.position.set(x, yc, z); pc.rotation.y = RY; ag.add(pc);
        const sd0 = seed++, cvs = new THREE.Mesh(new THREE.PlaneGeometry(fw - 2 * fr, h - 2 * fr), artTex(sd0, pal)); cvs.position.z = 0.051; pc.add(cvs);
        box(pc, fw, fr, 0.1, 0, h / 2 - fr / 2, 0, FR, false); box(pc, fw, fr, 0.1, 0, -h / 2 + fr / 2, 0, FR, false); box(pc, fr, h, 0.1, -fw / 2 + fr / 2, 0, 0, FR, false); box(pc, fr, h, 0.1, fw / 2 - fr / 2, 0, 0, FR, false);
        box(pc, fw - 2 * fr, h - 2 * fr, 0.02, 0, 0, 0.035, FR, false);
        ART.push({ side, u, w: fw, h, y: yc, p: sd0, pal }); }
      rec.n += n; any = true; }
    rec.arts = ART.filter(a => a.side === side).map(a => ({ u: a.u, y: a.y, w: a.w, h: a.h, p: a.p, pal: a.pal })); if (any) delete rec.why; }
}
/* 514 (owner): a wall designed on its own 2D — finish zones (wallpaper / fluted / stone / slats / mural / mirror / paint) over the inside face, cut round glass, doors and windows */
const ZTH = { fluted: 0.06, slats: 0.08, stone: 0.08, mirror: 0.025, wallpaper: 0.012, fwp: 0.012, paint: 0.012 };
function rsub(R, C) { let out = [R]; for (const c of C) { const nx = []; for (const r of out) { if (c[0] >= r[1] || c[1] <= r[0] || c[2] >= r[3] || c[3] <= r[2]) { nx.push(r); continue; }
      if (c[0] > r[0]) nx.push([r[0], c[0], r[2], r[3]]); if (c[1] < r[1]) nx.push([c[1], r[1], r[2], r[3]]); const a = Math.max(r[0], c[0]), b = Math.min(r[1], c[1]); if (c[2] > r[2]) nx.push([a, b, r[2], c[2]]); if (c[3] < r[3]) nx.push([a, b, c[3], r[3]]); } out = nx; } return out.filter(r => r[1] - r[0] > 0.02 && r[3] - r[2] > 0.02); }
/* 548 (owner): a mirror wall is a real mirror — the room shows in it (planar reflection), tinted by the theme, in slim metal-framed panels */
const MIR_T = { def: 0xE4EAEE, con: 0xBFC4C8, nat: 0xE6CFAE, trp: 0xE6CFAE, san: 0xD9E6F2, tur: 0xEED7A2 }, MIR_F = { def: 0x1E1E1E, con: 0x161616, nat: 0x8A6440, trp: 0x4A3020, san: 0xF2F0EA, tur: 0xB08A4A };
const MIR_SH = { name: 'outrrMirror', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } }, vertexShader: Reflector.ReflectorShader.vertexShader,
  fragmentShader: `uniform vec3 color; uniform sampler2D tDiffuse; varying vec4 vUv;
#include <logdepthbuf_pars_fragment>
void main() {
#include <logdepthbuf_fragment>
  vec4 base = texture2DProj(tDiffuse, vUv); vec3 c = base.rgb * color * 0.9 + color * 0.035; gl_FragColor = vec4(c, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` };
function mirPanel(zg, sf, u0, u1, y0, y1, dep) { const w = u1 - u0, h = y1 - y0; if (w < 0.3 || h < 0.3) return;
  const [x, z] = sf.at((u0 + u1) / 2, -dep), [x2, z2] = sf.at((u0 + u1) / 2, -dep - 1), th = Math.atan2(x2 - x, z2 - z), ph = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
  const mg = new THREE.Group(); mg.position.set(x, (y0 + y1) / 2, z); mg.rotation.y = th; mg.userData.wz = 1; zg.add(mg);
  const tw = Math.round(Math.min(ph ? 512 : 1024, Math.max(256, 160 * w))), r = new Reflector(new THREE.PlaneGeometry(w, h), { textureWidth: tw, textureHeight: Math.round(tw * h / w), multisample: ph ? 0 : 4, shader: MIR_SH, color: MIR_T.def, clipBias: 0.003 });
  r.position.z = 0.004; r.userData = { mirT: 1, keep: 1, pbrNo: 1 }; mg.add(r);
  const fm = new THREE.MeshStandardMaterial({ color: MIR_F.def, roughness: 0.32, metalness: 0.75 }); fm.userData = { keep: 1, pbrNo: 1, inSt: 'mir', mirF: 1 };
  const bx = (bw, bh, cx, cy, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, d || 0.05), fm); m.position.set(cx, cy, (d || 0.05) / 2); m.userData = { mirF: 1, keep: 1 }; mg.add(m); };
  const F = 0.09; bx(w, F, 0, h / 2 - F / 2, 0.07); bx(w, F, 0, -h / 2 + F / 2, 0.07); bx(F, h, -w / 2 + F / 2, 0, 0.07); bx(F, h, w / 2 - F / 2, 0, 0.07);   // frame
  const n = Math.max(1, Math.round(w / 1.9)), pw = w / n; for (let i = 1; i < n; i++) bx(0.035, h - 2 * F, -w / 2 + i * pw, 0, 0.03);   // slim strips between the panels
  if (h > 5) { const yb = -h / 2 + Math.min(2.6, h * 0.3); bx(w - 2 * F, 0.035, 0, yb, 0.03); }   // a band low down, like a panelled mirror
}
function wallZones(zg, WD, side, sf, len, H, T, cut, BWS) { const Z = Array.isArray(WD.z) ? WD.z : [], BX = []; for (const q of (BWS || [])) BX.push(q[0], q[1]);
  Z.forEach((z, zi) => { if (!z || !z.k) return; const r = [Math.max(0, +z.u0 || 0), Math.min(len, +z.u1 || 0), Math.max(0, +z.y0 || 0), Math.min(H, +z.y1 || 0)]; if (r[1] - r[0] < 0.05 || r[3] - r[2] < 0.05) return;
    const th = ZTH[z.k] || 0.012, bm = finMat(z.k);
    const P0 = rsub(r, cut.map(q => [q[0], q[1], q[2], q[3]])), PS = []; for (const p of P0) { let a = p[0]; for (const b of BX.filter(v => v > p[0] + 0.02 && v < p[1] - 0.02).sort((m, n) => m - n).concat([p[1]])) { PS.push([a, b, p[2], p[3]]); a = b; } }   /* 521: split where the wall becomes an existing wall (another depth) */
    if (z.k === 'mirror') { for (const p of PS) mirPanel(zg, sf, p[0], p[1], p[2], p[3], inDep(BWS || [], T, p[0], p[1]) + 0.012 + zi * 0.002); return; }
    for (const p of PS) { const w = p[1] - p[0], h = p[3] - p[2], m = bm.clone(); if (bm.map) { m.map = bm.map.clone(); m.map.needsUpdate = true; m.map.repeat.set(bm.map.repeat.x * w / 4, bm.map.repeat.y * h / 8.5); } m.userData = { keep: 1, pbrNo: 1 };
      const [x, zz] = sf.at((p[0] + p[1]) / 2, -(inDep(BWS || [], T, p[0], p[1]) + th / 2 + 0.004 + zi * 0.002)), ax = sf.along === 'x'; const mm = sf.along === 'd' ? box(zg, w, h, th, x, (p[2] + p[3]) / 2, zz, m, false) : box(zg, ax ? w : th, h, ax ? th : w, x, (p[2] + p[3]) / 2, zz, m, false); if (mm && sf.along === 'd') mm.rotation.y = -sf.ang; if (mm) mm.userData.wz = 1; } }); }
function shelf3(g, x, y, z, side, w) { const sg = new THREE.Group(); sg.position.set(x, y, z); sg.rotation.y = typeof side === 'number' ? side : side === 'front' ? Math.PI : side === 'back' ? 0 : side === 'left' ? Math.PI / 2 : -Math.PI / 2; g.add(sg);   /* 514: a floating oak shelf with a few things on it */
  const OK = M.shOak || (M.shOak = (() => { const m = new THREE.MeshStandardMaterial({ color: 0xB08660, roughness: 0.6 }); m.userData = { keep: 1, pbrNo: 1 }; return m; })()); box(sg, w, 0.12, 0.75, 0, 0, 0, OK);
  const C = [0xC26445, 0x55634A, 0xEADCC8, 0x2E2E2E, 0xD9A441]; let u = -w / 2 + 0.3, i = 0; while (u < w / 2 - 0.4) { const kd = i % 3; if (kd === 0) { for (let b = 0; b < 4; b++) box(sg, 0.09, 0.55 + (b % 2) * 0.1, 0.5, u + b * 0.1, 0.33 + (b % 2) * 0.05, 0, mat(C[(i + b) % 5]), false); u += 0.7; }
    else if (kd === 1) { const v = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.6, 16), mat(0xEDE6DA)); v.position.set(u + 0.15, 0.36, 0); sg.add(v); u += 0.6; }
    else { const pt = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.3, 14), mat(0x8A5A44)); pt.position.set(u + 0.15, 0.21, 0); sg.add(pt); const lf = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), mat(0x55634A)); lf.position.set(u + 0.15, 0.5, 0); sg.add(lf); u += 0.65; } i++; } }
function artPlan(c, lay) {   // what goes on each wall — for the panel, without drawing
  let j0 = ''; try { j0 = JSON.stringify(lay); } catch (e) {} if (ARTJ.has(j0)) return ARTJ.get(j0); const sv = [FURN.slice(), MISS.slice(), ACS.slice(), ART.slice(), ARTSIDE];
  let out = []; try { const f = lay.inside && ((lay.inside.furn && lay.inside.furn.on) || lay.inside.staff) ? 'custom' : 'none'; build(c, lay, { bare: true, furn: f }); out = ARTSIDE; } catch (e) { console.warn('[cabin3d] artPlan', e); }
  FURN.length = 0; FURN.push(...sv[0]); MISS.length = 0; MISS.push(...sv[1]); ACS.length = 0; ACS.push(...sv[2]); ART.length = 0; ART.push(...sv[3]); ARTSIDE = sv[4]; return out; }
const FURN = [], MISS = [], ACS = [], MISSZ = {};   /* 368: where the customer's furniture went — the studio's 2D layout draws it (window.Cabin3D.furnOut) */
function acUnits(g, c, lay, L, W, H, T) {   /* 370 (owner): split AC indoor units on a solid wall, high up, clear of the rooms inside */
  ACS.length = 0; const EL = (lay.inside || {}).elec || {}, n = (EL.acOk || lay.use) ? Math.max(0, Math.min(3, +EL.ac || 0)) : 0; if (!n) return;   /* 490 (owner): no AC until the customer answers the AC step */ const bay = +(c.bay || 4), AW = 2.8, FOOT = { toilet: [4, 6], wc: [4, 4], pantry: [6, 2], store: [5, 5] };
  const rooms = (lay.places || []).filter(p => FOOT[p.key]).map(p => { const f = [+p.w || FOOT[p.key][0], +p.d || FOOT[p.key][1]], w = p.rot === 90 ? f[1] : f[0], d = p.rot === 90 ? f[0] : f[1]; return [p.x - 0.3, p.y - 0.3, p.x + w + 0.3, p.y + d + 0.3]; });
  const sp = (lay.places || []).find(q => q._staff && q.rot === 90); if (sp) rooms.push([sp.x - 0.3, -1, L + 1, W + 1]);
  for (const q of lay.racks || []) { const v = q.rot === 90, w = v ? +q.d : +q.l, d = v ? +q.l : +q.d; rooms.push([+q.x - 0.2, +q.y - 0.2, +q.x + w + 0.2, +q.y + d + 0.2]); }
  const PSD = lay.use ? [] : partSides(lay), PX = sd => PSD.find(x => x.id === sd) || null, sfOf = sd => { const X = PX(sd); return X ? sideFrame('cut', L, W, X) : sideFrame(sd, L, W); }, lenOf = sd => { const X = PX(sd); return X ? X.len : (sd === 'front' || sd === 'back') ? L : W; };   /* 613: an AC on a partition wall too */
  const ok = (side, u0, u1) => { const X = PX(side); if (X) { if (X.cut.some(q => u0 < q[1] + 0.2 && u1 > q[0] - 0.2)) return false; const sf = sfOf(side); for (const u of [u0, (u0 + u1) / 2, u1]) { const [x, z] = sf.at(u, -1); if (rooms.some(r => x > r[0] && x < r[2] && z > r[1] && z < r[3])) return false; } return u0 >= 0.3 && u1 <= X.len - 0.3; }
    if (opHit(lay, side, u0, u1)) return false; const ks = (lay.walls || {})[side] || []; for (let i = Math.max(0, Math.floor(u0 / bay)); i < Math.min(ks.length, Math.ceil(u1 / bay)); i++) { let j = i; while (j > 0 && ks[j] === '-') j--; const k = ks[j], b = bayOf(c, k); if (!b || b.glass || b.door || /window|vent|open|cutx/.test(k)) return false; }
    const sf = sideFrame(side, L, W); for (const u of [u0, (u0 + u1) / 2, u1]) { const [x, z] = sf.at(u, -1); if (rooms.some(r => x > r[0] && x < r[2] && z > r[1] && z < r[3])) return false; } return u0 >= 0.3 && u1 <= ((side === 'front' || side === 'back') ? L : W) - 0.3; };
  const spots = []; for (const side of ['back', 'left', 'right', 'front'].concat(PSD.map(x => x.id))) { const len = lenOf(side); for (let u = AW / 2 + 0.4; u <= len - AW / 2 - 0.4; u += 0.5) if (ok(side, u - AW / 2, u + AW / 2)) spots.push([side, u, Math.abs(u - len / 2)]); }
  if (!M.acW) { M.acW = new THREE.MeshStandardMaterial({ color: 0xF4F4F2, roughness: 0.4 }); M.acK = new THREE.MeshStandardMaterial({ color: 0x9A9A9A, roughness: 0.6 }); M.acW.userData = { keep: 1, pbrNo: 1 }; M.acK.userData = { keep: 1, pbrNo: 1 }; }   /* 444 (owner: AC looked wood): own materials, never themed / paletted / textured */
  const AM = M.acW, K = M.acK, got = [];
  const clash = (q) => got.some(o => o && o[0] === q[0] && Math.abs(o[1] - q[1]) < AW + 0.3);
  const HP = Array.isArray(EL.acp) ? EL.acp : [];   /* 490: an AC put on a wall by hand (2D) — that spot, else the nearest free spot on that wall */
  for (let i = 0; i < n; i++) { const h = HP[i]; got[i] = null; if (!h || !h.side) continue; const c2 = spots.filter(q => q[0] === h.side && !clash(q)).sort((a, b) => Math.abs(a[1] - (+h.u || 0)) - Math.abs(b[1] - (+h.u || 0))); if (c2[0]) got[i] = c2[0]; }
  for (let i = 0; i < n; i++) { if (got[i]) continue; for (const sd of ['back', 'left', 'right', 'front']) { const c2 = spots.filter(q => q[0] === sd).sort((a, b) => a[2] - b[2]).filter(q => !got.some(o => o && o[0] === q[0] && Math.abs(o[1] - q[1]) < AW + 1.5)); if (c2[0]) { got[i] = c2[0]; break; } } }
  for (let i = 0; i < n; i++) { if (!got[i]) continue; const [side, u] = got[i]; const sf = sfOf(side), X9 = PX(side), ax = X9 ? Math.abs(X9.ux) > 0.5 : sf.along === 'x', [x, z] = sf.at(u, -(T + 0.4)), y = H - 1.25, [kx, kz] = sf.at(u, -(T + 0.78));
    { const m0 = box(g, ax ? AW : 0.75, 0.95, ax ? 0.75 : AW, x, y, z, AM); m0.name = 'ac'; m0.userData.keep = 1; } ACS.push({ i, side, u, x, z, w: ax ? AW : 0.75, d: ax ? 0.75 : AW }); { const m1 = box(g, ax ? AW - 0.3 : 0.04, 0.06, ax ? 0.04 : AW - 0.3, kx, y - 0.32, kz, K, false); if (m1) m1.userData.keep = 1; } }
}
/* 380 (owner): the rooms the partition walls make (same grid as mto.js cbRooms) — the main room keeps the main furniture, each other room what it is for */
function roomsOf(c, lay, L, W) {
  const XR = extRuns(lay, L, W), OX = XR.length ? Math.min(81, Math.ceil(1 + Math.max(4, ...XR.map(r => { const len = r.side === 'front' || r.side === 'back' ? L : W; return Math.max(-r.u0, r.u1 - len, ...r.P.map(q => q[1])); })))) : 0, OZ = OX;   /* 514 (Ashutosh: WC wouldn't go into the room in the joined area): the grid takes in the whole joined area — it stopped 4 ft out, so rooms deeper in it were cut off */   /* 418: with a joined gap the grid runs 4 ft past the cabin box — the gap's floor is part of the rooms */
  const G = 0.25, nx = Math.max(1, Math.round((L + 2 * OX) / G)), nz = Math.max(1, Math.round((W + 2 * OZ) / G)), bl = new Uint8Array(nx * nz), T = 0.246 /* 546 (owner): Aerocon 75 mm everywhere */, TI = 0.246;
  const FT = { toilet: [4, 6], wc: [4, 4], store: [5, 5] };
  const mk = (x0, z0, x1, z1) => { for (let i = Math.max(0, Math.floor((x0 + OX) / G)); i < Math.min(nx, Math.ceil((x1 + OX) / G)); i++) for (let j = Math.max(0, Math.floor((z0 + OZ) / G)); j < Math.min(nz, Math.ceil((z1 + OZ) / G)); j++) bl[j * nx + i] = 1; };
  mk(0, 0, L, T); mk(0, W - T, L, W); mk(0, 0, T, W); mk(L - T, 0, L, W);
  if (XR.length) { const OP = lay.open || {}, opn = (sd, u) => (Array.isArray(OP[sd]) ? OP[sd] : []).some(q => u >= +q[0] + 0.1 && u <= +q[1] - 0.1);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = (i + 0.5) * G - OX, z = (j + 0.5) * G - OZ, k = j * nx + i; if (x < 0 || z < 0 || x > L || z > W) { bl[k] = extIn(XR, L, W, x, z, T + 0.02) ? 0 : 1; continue; }
      if (z < T && x > T && x < L - T) { if (opn('back', x)) bl[k] = 0; } else if (z > W - T && x > T && x < L - T) { if (opn('front', x)) bl[k] = 0; } else if (x < T && z > T && z < W - T) { if (opn('left', W - z)) bl[k] = 0; } else if (x > L - T && z > T && z < W - T) { if (opn('right', W - z)) bl[k] = 0; } }
    }
  for (const p of lay.places || []) { if (/part$/.test(p.key)) { const ln = +p.len || 1; if (p.rot === 90) mk(p.x - 0.05, p.y, p.x + TI + 0.05, p.y + ln); else mk(p.x, p.y - 0.05, p.x + ln, p.y + TI + 0.05); } else if (FT[p.key]) { const f = [+p.w || FT[p.key][0], +p.d || FT[p.key][1]], w = p.rot === 90 ? f[1] : f[0], d = p.rot === 90 ? f[0] : f[1]; mk(p.x, p.y, p.x + w, p.y + d); } }
  const id = new Int16Array(nx * nz).fill(-1), R = [];
  for (let s0 = 0; s0 < nx * nz; s0++) { if (bl[s0] || id[s0] >= 0) continue; const q = [s0], ri = R.length; let n = 0, x0 = 1e9, z0 = 1e9, x1 = -1, z1 = -1; id[s0] = ri;
    while (q.length) { const k = q.pop(), i = k % nx, j = (k - i) / nx; n++; x0 = Math.min(x0, i); x1 = Math.max(x1, i); z0 = Math.min(z0, j); z1 = Math.max(z1, j);
      for (const [a, b] of [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]]) { if (a < 0 || b < 0 || a >= nx || b >= nz) continue; const kk = b * nx + a; if (bl[kk] || id[kk] >= 0) continue; id[kk] = ri; q.push(kk); } }
    R.push({ i: ri, n, area: n * G * G, x0: x0 * G - OX, z0: z0 * G - OZ, x1: (x1 + 1) * G - OX, z1: (z1 + 1) * G - OZ }); }
  const at = (x, z) => { const i = Math.floor((x + OX) / G), j = Math.floor((z + OZ) / G); return i < 0 || j < 0 || i >= nx || j >= nz ? -1 : id[j * nx + i]; };
  const big = R.filter(r => r.area >= 12).sort((a, b) => b.area - a.area);
  const st = lay.inside && lay.inside.staff ? (lay.places || []).find(p => p._staff && p.rot === 90) : null; for (const r of big) r.staff = !!(st && at(st.x + 1, W / 2) === r.i);
  return { rooms: big, id, nx, nz, G, at, ox: OX, oz: OZ };
}
/* 388 (owner): a piece's own size (width / length ± on the 2D) and, when it doesn't fit with its walking space, the piece alone */
function boxOf(g) { g.updateMatrixWorld(true); return new THREE.Box3().setFromObject(g); }
function reanchor(mk, sx, sz, D2, back, sy) { return () => { const inner = mk(); inner.scale.set(sx, sy || 1, sz); const b = boxOf(inner); inner.position.x = -(b.min.x + b.max.x) / 2; inner.position.z = -D2 / 2 + back - b.min.z; const o = F(); o.add(inner); return o; }; }
function custT(T, A) { if (!T || !T.length) return T; const out = [], fb = [];
  T.forEach((t, ti) => { const b = boxOf(t[0]()), bw = b.max.x - b.min.x, bd = b.max.z - b.min.z, back = Math.max(0, b.min.z + t[2] / 2); if (bw < 0.1 || bd < 0.1) { out.push(t); return; }
    const aw = A && +A.w > 0.5 ? +A.w : bw, ad = A && +A.d > 0.5 ? +A.d : bd, sx = aw / bw, sz = ad / bd, W2 = Math.max(aw, t[1] - bw + aw), D2 = Math.max(ad, t[2] - bd + ad);
    const sy = A && +A.y > 0.2 ? Math.max(0.5, Math.min(2, +A.y)) : 1;   /* 521b (owner): a corner resize scales the height too — the piece keeps its proportion */
    if (!A || ti === 0) out.push(A ? [reanchor(t[0], sx, sz, D2, back, sy), W2, D2, t[3]] : t);
    if (!A || ti === 0) fb.push([reanchor(t[0], sx, sz, ad + 0.04, 0.02, sy), aw + 0.04, ad + 0.04, t[3] === 'c' ? 'c' : t[3]]); });
  return fb; }   /* 432 (owner: "circulation space ka logic hata do"): every piece is placed by its own body only — no walking space round it (only door openings stay clear) */
/* 420 (owner: "cabin ke andar har element chipak jae"): every solid wall inside the cabin as polygons (outer walls less openings / open / cut bays, the slanted wall, the joined gaps' outer walls, partitions, washroom / WC / storage rooms) — and how far a ray goes before it meets one */
function wallPolys(c, lay, L, W) { const T = 0.246 /* 546 (owner): Aerocon 75 mm everywhere */, TI = 0.246, bay = +(c.bay || 4), CG = cutGeo(c, lay), out = [];
  const quad = (p, q, nx, nz, t) => out.push([p, q, [q[0] + nx * t, q[1] + nz * t], [p[0] + nx * t, p[1] + nz * t]]);
  for (const sd of SIDES) { const sf = sideFrame(sd, L, W), ln = sd === 'front' || sd === 'back' ? L : W, ks = (lay.walls || {})[sd] || [], OP = ((lay.open || {})[sd] || []).map(q => [+q[0], +q[1]]);
    for (let i = 0; i < ks.length;) { const sp = spanOf(c, ks[i]); if (ks[i] === 'open' || ks[i] === 'cutx') OP.push([i * bay, Math.min(ln, (i + sp) * bay)]); i += sp; }
    const BW = bwRuns(lay, sd, ln);   /* 521: on an existing wall the inside face is that wall's face */
    for (const [a, b] of uMinus(0, ln, OP)) for (const [a2, b2] of uMinus(a, b, BW)) { const p = sf.at(a2, 0), q = sf.at(b2, 0), m = sf.at(a2, -1); quad(p, q, m[0] - p[0], m[1] - p[1], T); }
    for (const r of BW) for (const [a, b] of [[r[0], r[1]]]) { if (0.04 - r[3] <= T) { const p = sf.at(a, 0), q = sf.at(b, 0), m = sf.at(a, -1); quad(p, q, m[0] - p[0], m[1] - p[1], T); continue; } const p = sf.at(a, r[3]), q = sf.at(b, r[3]), m = sf.at(a, r[3] - 1); quad(p, q, m[0] - p[0], m[1] - p[1], 0.04); } }
  if (CG) { const A = CG.A, B = [CG.A[0] + CG.ux * CG.len, CG.A[1] + CG.uz * CG.len]; quad(A, B, -CG.nx, -CG.nz, T); }
  for (const r of extRuns(lay, L, W)) { const sf = sideFrame(r.side, L, W), Q = [sf.at(r.u0, 0)].concat(r.P.map(q => sf.at(q[0], q[1])), [sf.at(r.u1, 0)]);
    for (let k = 0; k + 1 < Q.length; k++) { const dx = Q[k + 1][0] - Q[k][0], dz = Q[k + 1][1] - Q[k][1], l = Math.hypot(dx, dz); if (l < 0.05) continue; let nx = dz / l, nz = -dx / l; const md = [(Q[k][0] + Q[k + 1][0]) / 2, (Q[k][1] + Q[k + 1][1]) / 2];
      if ((md[0] + nx - L / 2) ** 2 + (md[1] + nz - W / 2) ** 2 > (md[0] - L / 2) ** 2 + (md[1] - W / 2) ** 2) { nx = -nx; nz = -nz; } quad(Q[k], Q[k + 1], nx, nz, T); } }
  const FT = { toilet: [4, 6], wc: [4, 4], store: [5, 5] };
  for (const p of lay.places || []) { let w, d; if (/part$/.test(p.key)) { const ln = +p.len || 1; w = p.rot === 90 ? TI : ln; d = p.rot === 90 ? ln : TI; } else if (FT[p.key]) { const f = [+p.w || FT[p.key][0], +p.d || FT[p.key][1]]; w = p.rot === 90 ? f[1] : f[0]; d = p.rot === 90 ? f[0] : f[1]; } else continue;
    out.push([[p.x, p.y], [p.x + w, p.y], [p.x + w, p.y + d], [p.x, p.y + d]]); }
  return out; }
function rayGap(PL, px, pz, dx, dz) { let best = Infinity; for (const P of PL) for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], ex = b[0] - a[0], ez = b[1] - a[1], den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) continue;
    const t = ((a[0] - px) * ez - (a[1] - pz) * ex) / den, u = ((a[0] - px) * dz - (a[1] - pz) * dx) / den; if (u < -1e-6 || u > 1 + 1e-6 || t < -0.03) continue; if (t < best) best = t; } return best; }
/* move a placed piece (its body box r) flush against the wall behind it (≤ lim), and into a corner when a side wall is close; never into another piece */
function wallSnap(PL, bdy, ry, lim, others, hand) { if (!bdy) return null; const q = Math.round(ry / (Math.PI / 2)), dirs = [[0, -1], [-1, 0], [0, 1], [1, 0]], k = ((q % 4) + 4) % 4, back = dirs[k === 0 ? 0 : k === 1 ? 1 : k === 2 ? 2 : 3];
  const gapDir = (bx, dx, dz) => { const [x0, z0, x1, z1] = bx, pts = []; const n = 6; for (let i = 0; i <= n; i++) { const f = 0.06 + (0.88 * i) / n; if (dx) pts.push([dx < 0 ? x0 : x1, z0 + (z1 - z0) * f]); else pts.push([x0 + (x1 - x0) * f, dz < 0 ? z0 : z1]); } let g = Infinity; for (const [px, pz] of pts) g = Math.min(g, rayGap(PL, px + dx * 0.001, pz + dz * 0.001, dx, dz)); return g; };
  const hitO = bx => (others || []).some(o => o && bx[0] < o[2] - 0.02 && bx[2] > o[0] + 0.02 && bx[1] < o[3] - 0.02 && bx[3] > o[1] + 0.02);
  const gapO = (bx, dx, dz) => { let g = Infinity; for (const o of others || []) { if (!o) continue; if (dx) { if (Math.min(bx[3], o[3]) - Math.max(bx[1], o[1]) < 0.05) continue; const t = dx < 0 ? bx[0] - o[2] : o[0] - bx[2]; if (t > -0.01 && t < g) g = t; } else { if (Math.min(bx[2], o[2]) - Math.max(bx[0], o[0]) < 0.05) continue; const t = dz < 0 ? bx[1] - o[3] : o[1] - bx[3]; if (t > -0.01 && t < g) g = t; } } return g; };   /* 512 (owner: cabinet + wardrobe didn't stick): gap to the next piece that side */
  if (hand) { let bx = bdy.slice(), mx = 0, mz = 0; for (const ax of [0, 1]) { let best = null; for (const d of ax ? [[0, -1], [0, 1]] : [[-1, 0], [1, 0]]) { const g = gapDir(bx, d[0], d[1]), gp = gapO(bx, d[0], d[1]); if (g > 0.005 && g <= 0.25 + 1e-6 && (!best || g < best[0])) best = [g, d]; if (gp > 0.005 && gp <= 0.17 && gp < g && (!best || gp < best[0])) best = [gp, d]; }   /* a piece within 2″ of another sticks to it */ if (best) { const tx = best[1][0] * best[0], tz = best[1][1] * best[0], nb = [bx[0] + tx, bx[1] + tz, bx[2] + tx, bx[3] + tz]; if (!hitO(nb)) { bx = nb; mx += tx; mz += tz; } } } return mx || mz ? { dx: mx, dz: mz, r: bx } : null; }   /* 436 (owner): a piece put by hand sticks to a wall only when it is within 3 inches of it (any side) — else it stays where it was dropped */
  let bx = bdy.slice(), mx = 0, mz = 0; const g0 = gapDir(bx, back[0], back[1]); if (g0 > 0.015 && g0 <= lim) { const tx = back[0] * g0, tz = back[1] * g0, nb = [bx[0] + tx, bx[1] + tz, bx[2] + tx, bx[3] + tz]; if (!hitO(nb)) { bx = nb; mx += tx; mz += tz; } }
  for (const sdir of back[0] ? [[0, -1], [0, 1]] : [[-1, 0], [1, 0]]) { const g1 = gapDir(bx, sdir[0], sdir[1]); if (g1 > 0.015 && g1 <= 0.6) { const tx = sdir[0] * g1, tz = sdir[1] * g1, nb = [bx[0] + tx, bx[1] + tz, bx[2] + tx, bx[3] + tz]; if (!hitO(nb)) { bx = nb; mx += tx; mz += tz; break; } } }
  return mx || mz ? { dx: mx, dz: mz, r: bx } : null; }
function roomFurn(fg, c, lay, L, W) {   /* 380 → 384 (owner): pieces the customer adds (any number of each) go into the rooms the partitions make — side rooms first, then the main room */
  const IS = lay.inside || {}, PR = IS.proom || [], AD = IS.adds || {}, WK = new Set(ADDS.filter(a => a[2] === 'Washroom').map(a => a[0])), aOn = k => WK.has(k) ? !!(IS.wfit && IS.wfit.on) : !(IS.furn && IS.furn.on === false), hasA = !lay.use && Object.keys(AD).some(k => +AD[k] > 0 && aOn(k));   /* 387: washroom fittings have their own switch */   /* 385: the Furniture switch off = none shown */
  if (!PR.some(q => q && q.use && q.use !== 'none') && !hasA) return; const RM = roomsOf(c, lay, L, W); if (!RM.rooms.length || (!hasA && RM.rooms.length < 2)) return;
  const { G, nx, nz, id } = RM, occ = new Uint8Array(nx * nz), bay = +(c.bay || 4), FP = IS.fpos || {}, OX = RM.ox || 0, OZ = RM.oz || 0; const WP = wallPolys(c, lay, L, W);
  const mark = (x0, z0, x1, z1, v) => { for (let i = Math.max(0, Math.floor((x0 + OX) / G)); i < Math.min(nx, Math.ceil((x1 + OX) / G)); i++) for (let j = Math.max(0, Math.floor((z0 + OZ) / G)); j < Math.min(nz, Math.ceil((z1 + OZ) / G)); j++) { const k = j * nx + i; if (v === 2 ? !occ[k] : true) occ[k] = v || 1; } };   /* 516: v 2 = in front of a sliding / folding glass door — a piece put there by hand may stand in it */
  for (const p of lay.places || []) { if (p.key === 'pdoor' || p.key === 'gdoorp') { const dw = +p.w || 3, cl = Math.min(3, dw + 0.2), sl = /slide|barn/.test(p.t || ''), out = (+p.sw || 0) & 2 ? -1 : 1, two = cl * 0.67;   /* 532 (owner: Ashutosh washroom — basin went back on every move): a partition door blocked 3 ft on BOTH sides; now only the side its leaf swings into is kept clear, the other side (and a sliding door's both sides) is a soft walkway that pieces placed by hand may use */
      const zone = (sd, dep, v) => { if (p.rot === 90) { const x0 = p.x + 0.3; mark(sd > 0 ? x0 : x0 - dep, p.y - 0.2, sd > 0 ? x0 + dep : x0, p.y + dw + 0.2, v); } else { const z0 = p.y + 0.3; mark(p.x - 0.2, sd > 0 ? z0 : z0 - dep, p.x + dw + 0.2, sd > 0 ? z0 + dep : z0, v); } };
      if (sl) { zone(1, two, 2); zone(-1, two, 2); } else { zone(out, cl); zone(-out, two, 2); } } else if (p.key === 'pantry') mark(p.x - 0.3, p.y - 0.3, p.x + 6.3, p.y + 2.3); }
  for (const side of SIDES) { const ks = (lay.walls || {})[side] || []; for (let i = 0; i < ks.length; i++) { const b = bayOf(c, ks[i]); if (!b || !b.door) continue; const a = i * bay - 0.5, e = (i + spanOf(c, ks[i])) * bay + 0.5, v = /^(slide|fold)/.test(ks[i]) ? 2 : 1;
    if (side === 'front') mark(a, W - 3.5, e, W, v); else if (side === 'back') mark(a, 0, e, 3.5, v); else if (side === 'right') mark(L - 3.5, W - e, L, W - a, v); else mark(0, W - e, 3.5, W - a, v); } }
  for (const side of SIDES) for (const [a0, e0, v] of opDoors(lay, side)) { const a = a0 - 0.5, e = e0 + 0.5; if (side === 'front') mark(a, W - 3.5, e, W, v); else if (side === 'back') mark(a, 0, e, 3.5, v); else if (side === 'right') mark(L - 3.5, W - e, L, W - a, v); else mark(0, W - e, 3.5, W - a, v); }   /* 520 */
  for (const x of extSides(lay, L, W)) for (const [a0, e0, v] of opDoors(lay, x.id)) { const sfx = sideFrame('cut', L, W, x), P4 = [sfx.at(a0 - 0.5, 0), sfx.at(e0 + 0.5, 0), sfx.at(a0 - 0.5, -3.5), sfx.at(e0 + 0.5, -3.5)], xs = P4.map(q => q[0]), zs = P4.map(q => q[1]); mark(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), v); }   /* 532: doors in the joined area's walls */
  for (const f of FURN) if (f.r) mark(f.r[0], f.r[1], f.r[2], f.r[3]);   /* 384: what the main room's furniture already took */
  const ROT = { back: 0, front: Math.PI, left: Math.PI / 2, right: -Math.PI / 2 };
  /* 432 (owner: counter +1″ with a foot to spare still moved): the ¼ ft grid cut up to 3″ off every room edge — edge cells count only when the piece covers most of them, and the real walls (axis-aligned wall polygons) are checked exactly */
  const WR = WP.map(P => { const xs = P.map(q => q[0]), zs = P.map(q => q[1]), b = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]; const ax = P.every((q, i) => { const n = P[(i + 1) % P.length]; return Math.abs(q[0] - n[0]) < 1e-3 || Math.abs(q[1] - n[1]) < 1e-3; }); return ax ? b : null; }).filter(Boolean);
  const okIn = (r, X0, Z0, X1, Z1, soft) => { if (X0 < r.x0 - 0.13 || Z0 < r.z0 - 0.13 || X1 > r.x1 + 0.13 || Z1 > r.z1 + 0.13) return false; const i0 = Math.floor((X0 + OX) / G + 0.45), i1 = Math.ceil((X1 + OX) / G - 0.45), j0 = Math.floor((Z0 + OZ) / G + 0.45), j1 = Math.ceil((Z1 + OZ) / G - 0.45); for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) { const k = j * nx + i, edge = i === i0 || i === i1 - 1 || j === j0 || j === j1 - 1; if (i < 0 || j < 0 || i >= nx || j >= nz || (occ[k] && !(soft && occ[k] === 2)) || (id[k] !== r.i && !(edge && id[k] < 0))) return false; }   /* a wall's grid cell at the edge is fine — the walls themselves are checked exactly below */
    for (const b of WR) if (X0 < b[2] - 0.025 && X1 > b[0] + 0.025 && Z0 < b[3] - 0.025 && Z1 > b[1] + 0.025) return false; return true; };
  const spotIn = (r, w, D, corner) => { let best = null; for (const side of ['back', 'left', 'right', 'front']) { const along = side === 'back' || side === 'front', a0 = along ? r.x0 : r.z0, a1 = along ? r.x1 : r.z1;
      for (let u = a0 + w / 2; u <= a1 - w / 2 + 1e-6; u += 0.25) { let X0, Z0, X1, Z1; if (along) { X0 = u - w / 2; X1 = u + w / 2; Z0 = side === 'back' ? r.z0 : r.z1 - D; Z1 = Z0 + D; } else { Z0 = u - w / 2; Z1 = u + w / 2; X0 = side === 'left' ? r.x0 : r.x1 - D; X1 = X0 + D; }
        if (!okIn(r, X0, Z0, X1, Z1)) continue; const sc = corner ? Math.min(u - a0, a1 - u) : Math.abs(u - (a0 + a1) / 2); if (!best || sc < best.s) best = { s: sc, x: (X0 + X1) / 2, z: (Z0 + Z1) / 2, ry: ROT[side], r: [X0, Z0, X1, Z1], w: along ? w : D, d: along ? D : w }; } } return best; };
  const roomNear = (x, z) => { let i = RM.at(x, z); if (i == null || i < 0) for (let d = 0.25; d <= 1 && (i == null || i < 0); d += 0.25) for (const [a, b] of [[d, 0], [-d, 0], [0, d], [0, -d]]) { const k = RM.at(x + a, z + b); if (k != null && k >= 0) { i = k; break; } } return i; };   /* 430: a drop on a partition line still finds its room */
  const fixedIn = (r, fk, w, D, nr) => { const f = FP[fk]; if (!f || !isFinite(+f.x) || f.park) return null; const ry = +f.ry || 0, sw = Math.abs(Math.sin(ry)) > 0.5, ww = sw ? D : w, dd = sw ? w : D, ri = roomNear(+f.x, +f.z); if (r && ri !== r.i) return null; const rr = r || RM.rooms.find(q => q.i === ri); if (!rr) return null;
    const chk = (px, pz) => { const X0 = px - ww / 2, Z0 = pz - dd / 2; return okIn(rr, X0, Z0, X0 + ww, Z0 + dd, true) ? { x: px, z: pz, ry, r: [X0, Z0, X0 + ww, Z0 + dd], w: ww, d: dd } : null; }; return chk(+f.x, +f.z) || (f.near ? nearSpot(chk, +f.x, +f.z) : nr ? nearSpot(chk, +f.x, +f.z, nr) : null); };   /* 430 (owner's video: basin / bed dropped by hand were put back) — nearest spot that fits within nr ft */   /* 385: turned → nearest spot that fits */
  const putB = (mk, b, fk) => { const o = mk(); o.updateMatrixWorld(true); const bb0 = new THREE.Box3().setFromObject(o), bsz = { bw: +(bb0.max.x - bb0.min.x).toFixed(3), bd: +(bb0.max.z - bb0.min.z).toFixed(3) }; o.position.set(b.x, 0, b.z); o.rotation.y = b.ry; o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); fg.add(o); o.updateMatrixWorld(true); const wb = new THREE.Box3().setFromObject(o), wp = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld), qx = wp.x - o.position.x, qz = wp.z - o.position.z, bdy0 = isFinite(wb.min.x) ? [wb.min.x - qx, wb.min.z - qz, wb.max.x - qx, wb.max.z - qz] : null;
    let bdy = null; if (bdy0 && b.r) { const sh = (lo, hi, a0, a1) => (hi - lo > a1 - a0 + 0.01) ? 0 : lo < a0 ? a0 - lo : hi > a1 ? a1 - hi : 0, dx = sh(bdy0[0], bdy0[2], b.r[0], b.r[2]), dz = sh(bdy0[1], bdy0[3], b.r[1], b.r[3]);   /* 398: a model built for another try stuck out of its spot (a wardrobe into the wall) — slide it back inside its spot */
      if (dx || dz) { o.position.x += dx; o.position.z += dz; o.updateMatrixWorld(true); } bdy = [bdy0[0] + dx, bdy0[1] + dz, bdy0[2] + dx, bdy0[3] + dz].map(v => +v.toFixed(3)); } else if (bdy0) bdy = bdy0.map(v => +v.toFixed(3)); const kk = (/^A_([a-z]+\d?)-/.exec(fk) || [])[1] || '', cen = b.c || /^(ctab|din\d|meet|pool|tt|foos|ymat)$/.test(kk);   /* 420: wall pieces end flush on the wall behind them (and in a corner when one is close) — tables / games stay where they are */
    const hnd = !!(FP[fk] && !FP[fk].park); if (bdy && (!cen || hnd)) { try { const sn = wallSnap(WP, bdy, b.ry, 60, FURN.map(f => f.body), hnd);   /* 432 (owner: "har item walls se chipak jae"): any distance — a wall piece always goes flush to the wall behind it */ if (sn) { o.position.x += sn.dx; o.position.z += sn.dz; o.updateMatrixWorld(true); bdy = sn.r.map(v => +v.toFixed(3)); b = Object.assign({}, b, { x: b.x + sn.dx, z: b.z + sn.dz, r: [b.r[0] + sn.dx, b.r[1] + sn.dz, b.r[2] + sn.dx, b.r[3] + sn.dz] }); } } catch (e) { console.warn(e); } }
    mark(b.r[0], b.r[1], b.r[2], b.r[3]); FURN.push({ key: fk, x: b.x, z: b.z, w: b.w, d: b.d, ry: b.ry, r: b.r, bw: bsz.bw, bd: bsz.bd, body: bdy }); };
  const placeIn = (r, fk, tries) => { for (const [mk, w, D, corner] of tries) { const b = fixedIn(r, fk, w, D) || spotIn(r, w, D, corner); if (b) { putB(mk, b, fk); return true; } } return false; };
  RM.rooms.forEach((r, ri) => { if (ri === 0 || r.staff) return; const e = PR.find(q => q && RM.at(+q.x, +q.y) === r.i); if (!e || !e.use || e.use === 'none') return;   /* old plans: a room picked as bedroom / storage / pantry */
    const kb = 'R' + Math.round(+e.x) + '_' + Math.round(+e.y) + '_', place = (key, tries) => { if (placeIn(r, kb + key, tries)) return true; MISS.push(kb + key); return false; };
    if (e.use === 'bed') { const bw = { single: 3, double: 4.5, queen: 5 }[e.bed] || 4.5;
      place('bed', [[() => bedK(bw, true, 9.45), bw + 4, 9.45], [() => bedK(bw, false, 9.45), bw + 3, 9.45], [() => bedK(bw, false, 6.95), bw + 0.4, 6.95], [() => bedK(3, false, 6.95), 3.4, 6.95, true]]);
      place('ward', [[() => { const g = F(); at(g, wardrobe(4), 0, -2.5); return g; }, 4, 5], [() => { const g = F(); at(g, wardrobe(3), 0, -2.5); return g; }, 3, 5]]); }
    else if (e.use === 'store') { for (let k = 0; k < 3; k++) { const side = Math.max(r.x1 - r.x0, r.z1 - r.z0), l = Math.max(2, Math.min(6, side - 0.5)); if (!place('rack' + k, [[() => { const g = F(); rackBox(g, -l / 2, -3.5 / 2, l / 2, -3.5 / 2 + 1.5, Math.min(7, 6.5)); return g; }, l, 3.5], [() => { const g = F(); rackBox(g, -1.5, -1.75, 1.5, -0.25, 6.5); return g; }, 3, 3.5]])) { MISS.pop(); break; } } }
    else if (e.use === 'pantry') { const fl = Math.max(4, Math.min(8, Math.max(r.x1 - r.x0, r.z1 - r.z0) - 1)); place('food', [[() => foodK(fl), fl + 0.4, 4.5], [() => foodK(4), 4.4, 4.5]]); }
  });
  if (!hasA) return;
  const ORD = RM.rooms.slice(1).filter(r => !r.staff).sort((p, q) => q.area - p.area).concat([RM.rooms[0]]), SZ = IS.asz || {}, got = {};
  const spotC = (r, w, D) => { let best = null; const mx = (r.x0 + r.x1) / 2, mz = (r.z0 + r.z1) / 2; for (const sw of [false, true]) { const ww = sw ? D : w, dd = sw ? w : D;   /* 385: tables / games stand in the room's middle, either way round */
      for (let X0 = r.x0; X0 + ww <= r.x1 + 1e-6; X0 += 0.25) for (let Z0 = r.z0; Z0 + dd <= r.z1 + 1e-6; Z0 += 0.25) { if (!okIn(r, X0, Z0, X0 + ww, Z0 + dd)) continue; const sc = Math.hypot(X0 + ww / 2 - mx, Z0 + dd / 2 - mz) + (sw ? 0.5 : 0); if (!best || sc < best.s) best = { s: sc, x: X0 + ww / 2, z: Z0 + dd / 2, ry: sw ? Math.PI / 2 : 0, r: [X0, Z0, X0 + ww, Z0 + dd], w: ww, d: dd, c: true }; } } return best; };
  const placeA = (r, fk, tries) => { for (const [mk, w, D, wh] of tries) { const b = fixedIn(r, fk, w, D) || (wh === 'c' ? spotC(r, w, D) : spotIn(r, w, D, wh === true)); if (b) { putB(mk, b, fk); return true; } } return false; };
  const SDN = { 0: 'back', [Math.PI]: 'front', [Math.PI / 2]: 'left', [-Math.PI / 2]: 'right' };
  const wet = new Set(), ORDW = ORD.slice(0, -1).sort((p, q) => p.area - q.area).concat([ORD[ORD.length - 1]]), ADDW = ADDS.filter(a => WK.has(a[0])).concat(ADDS.filter(a => !WK.has(a[0]) && a[0] !== 'bar' && a[0] !== 'brack'), ADDS.filter(a => a[0] === 'brack'), ADDS.filter(a => a[0] === 'bar'));   /* 506: the bottle unit before the bar — the bar stands in front of it */   /* 388: washroom fittings first, into the smallest side room; furniture keeps out of that room */
  const TVS = fk => /^A_tvb?-/.test(fk) ? ((IS.tvo || {})[fk] || 'full') : null;   /* 613: a TV unit is just the TV or the full unit */
  for (const [k] of ADDW) { if (!aOn(k)) continue; const n = Math.max(0, Math.min(9, Math.round(+AD[k] || 0))); for (let j = 0; j < n; j++) { if (FP['A_' + k + '-' + j] && FP['A_' + k + '-' + j].park) continue;   /* 398: parked outside the cabin on the 2D — not placed, not 'missing' */
    const fk = 'A_' + k + '-' + j, AJ = (IS.adim || {})[fk], isBed = !!BEDW[k], mw = isBed ? (AJ && +AJ.w > 1 ? +AJ.w : +SZ[fk] || addDef(k)) : 0, T = isBed ? custT(bedT(mw), AJ && +AJ.d > 1 ? { d: +AJ.d + 0.65 } : null) : (AJ && ADD_R[k] && +AJ.w > 1 && +AJ.d > 1 ? custT(ADD_R[k](+AJ.w, +AJ.d), { w: +AJ.w, d: +AJ.d }) : custT(addTries(k, +SZ[fk] || addDef(k, TVS(fk)), TVS(fk)), AJ)); if (!T) continue;   /* 389 (owner): a bed's width / length = the mattress, not the side stools */
    let bi = T.findIndex(t => fixedIn(null, fk, t[1], t[2])); if (bi < 0) bi = T.findIndex(t => fixedIn(null, fk, t[1], t[2], 3)); let b0 = bi >= 0 ? (fixedIn(null, fk, T[bi][1], T[bi][2]) || fixedIn(null, fk, T[bi][1], T[bi][2], 3)) : null;   /* 430: dropped by hand — exact spot with any try first, then the nearest spot within 3 ft */
    if (!b0 && k === 'ctab') { const sf = FURN.filter(f => /^A_s[23]-/.test(f.key) && !FURN.some(o => o.tab === f.key)).pop();   /* 385: a coffee table goes in front of a sofa (in its walking space) */
      if (sf) { const v = +SZ[fk] || addDef(k), sw = Math.abs(Math.sin(sf.ry)) > 0.5, fx = Math.sin(sf.ry), fz = Math.cos(sf.ry), cx = sf.x + fx * 2.7, cz = sf.z + fz * 2.7, ww = sw ? 2 : v, dd = sw ? v : 2;
        b0 = { x: cx, z: cz, ry: sf.ry, r: [cx - ww / 2, cz - dd / 2, cx + ww / 2, cz + dd / 2], w: ww, d: dd }; putB(() => ctabF(v, 2), b0, fk); FURN[FURN.length - 1].tab = sf.key; continue; } }
    if (!b0 && k === 'bar') { const bk = FURN.find(f => /^A_brack-/.test(f.key) && !f.barOf); if (bk) {   /* 506 (owner): bar counter in front of the bottle unit, 3 ft for the bartender between, stools on the far side */
      const v = +SZ[fk] || addDef(k), fx = Math.sin(bk.ry), fz = Math.cos(bk.ry), sw = Math.abs(fx) > 0.5, cx = bk.x + fx * 5.6, cz = bk.z + fz * 5.6, ww = sw ? 5 : v + 0.4, dd = sw ? v + 0.4 : 5, ri = roomNear(cx, cz), rr = RM.rooms.find(q => q.i === ri);
      const gx0 = bk.x + fx * 1.55, gz0 = bk.z + fz * 1.55, gx1 = bk.x + fx * 3.1, gz1 = bk.z + fz * 3.1, gw = (sw ? 0 : v / 2), gd = (sw ? v / 2 : 0), aisle = [Math.min(gx0, gx1) - gw, Math.min(gz0, gz1) - gd, Math.max(gx0, gx1) + gw, Math.max(gz0, gz1) + gd];
      if (rr && okIn(rr, cx - ww / 2, cz - dd / 2, cx + ww / 2, cz + dd / 2) && okIn(rr, aisle[0], aisle[1], aisle[2], aisle[3])) { putB(() => barIn(v, 5), { x: cx, z: cz, ry: bk.ry, r: [cx - ww / 2, cz - dd / 2, cx + ww / 2, cz + dd / 2], w: ww, d: dd, c: true }, fk); mark(aisle[0], aisle[1], aisle[2], aisle[3]); bk.barOf = fk; continue; } } }
    if (b0) { putB(T[bi][0], b0, fk); FURN[FURN.length - 1].hand = 1; } else if (!(WK.has(k) ? ORDW : ORD.filter(r => !wet.has(r.i)).concat(ORD.filter(r => wet.has(r.i)))).some(r => { if (placeA(r, fk, T)) { if (WK.has(k) && r !== RM.rooms[0]) wet.add(r.i); return true; } return false; })) { MISS.push(fk); try { const o = T[0][0](); o.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(o); MISSZ[fk] = isFinite(bb.min.x) ? [+(bb.max.x - bb.min.x).toFixed(3), +(bb.max.z - bb.min.z).toFixed(3), T[0][1], T[0][2]] : [T[0][1], T[0][2], T[0][1], T[0][2]]; } catch (e) {} continue; }   /* 518: its size, so the 2D can park it outside the cabin */
    const f = FURN[FURN.length - 1]; if (WK.has(k) && f && f.key === fk) { const ri = RM.at(f.x, f.z); if (ri >= 0 && ri !== RM.rooms[0].i) wet.add(ri); } if (k === 'shower' && f && f.key === fk) shGlass(fg.children[fg.children.length - 1], f, RM, !!IS.shg); if (f && f.key === fk && /^(food|fcab|fchim)$/.test(k) && f.body) splash(fg, f); if (isBed && f && f.key === fk) { f.bw = mw; f.bd = AJ && +AJ.d > 1 ? +AJ.d : 6.3; } const tg = /^bed|^bunk/.test(k) ? 'bed' : /^tvb?$/.test(k) ? 'tv' : /^(tread|cycle|weights)$/.test(k) ? 'gym' : null; if (tg && !got[tg] && f) got[tg] = SDN[f.ry] || 'back'; } }
  wetFin(fg, lay, RM, wet, L, W, WR, WP);
  return got;
}
/* 523 (owner): a washroom made with partitions + a door and a WC / shower in it — wall tiles on every inside wall up to 8 ft, black & white zig-zag Moroccan tiles on its floor, by themselves */
function cabHt(lay) { return Math.min(+lay.hclear > 6 ? +lay.hclear : /^10/.test(lay.height || '') ? 10 : 8.5, +lay.hcap > 6 ? +lay.hcap : 99); }
function chevMat() { return cvMat('in_chev', 256, 256, (x, w, h) => { x.fillStyle = '#F4F2EE'; x.fillRect(0, 0, w, h); x.fillStyle = '#1C1C1C'; const r = 8, ph = h / r;
    for (let j = 0; j < r; j += 2) { x.beginPath(); for (let i = 0; i <= 4; i++) { const xx = i * w / 4, yy = j * ph + (i % 2 ? ph : 0); i ? x.lineTo(xx, yy) : x.moveTo(xx, yy); } for (let i = 4; i >= 0; i--) { const xx = i * w / 4, yy = (j + 1) * ph + (i % 2 ? ph : 0); x.lineTo(xx, yy); } x.closePath(); x.fill(); }
    x.strokeStyle = 'rgba(120,120,120,0.35)'; x.lineWidth = 1; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * w / 8, 0); x.lineTo(i * w / 8, h); x.stroke(); } }, 1, 1, { roughness: 0.35 }); }
function wetFin(fg, lay, RM, wet, L, W, WR, WP) { if (!wet || !wet.size) return; const H = Math.min(8, cabHt(lay)), PL = lay.places || [];
  for (const r0 of RM.rooms) { if (!wet.has(r0.i)) continue; const r = Object.assign({}, r0), ovZ = b => b[1] < r0.z1 - 0.3 && b[3] > r0.z0 + 0.3, ovX = b => b[0] < r0.x1 - 0.3 && b[2] > r0.x0 + 0.3;   /* the grid's room edge snapped onto the real wall face */
    for (const b of WR || []) { if (ovZ(b) && b[2] <= r0.x0 + 0.05 && b[2] >= r0.x0 - 0.35) r.x0 = Math.max(r.x0 === r0.x0 ? -1e9 : r.x0, b[2]); if (ovZ(b) && b[0] >= r0.x1 - 0.05 && b[0] <= r0.x1 + 0.35) r.x1 = Math.min(r.x1 === r0.x1 ? 1e9 : r.x1, b[0]); if (ovX(b) && b[3] <= r0.z0 + 0.05 && b[3] >= r0.z0 - 0.35) r.z0 = Math.max(r.z0 === r0.z0 ? -1e9 : r.z0, b[3]); if (ovX(b) && b[1] >= r0.z1 - 0.05 && b[1] <= r0.z1 + 0.35) r.z1 = Math.min(r.z1 === r0.z1 ? 1e9 : r.z1, b[1]); }
    const w = r.x1 - r.x0, d = r.z1 - r.z0; if (w < 1 || d < 1) continue;
    const fm = chevMat().clone(); fm.map = fm.map.clone(); fm.map.needsUpdate = true; fm.map.repeat.set(w / 2, d / 2); const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), fm); fl.rotation.x = -Math.PI / 2; fl.position.set((r.x0 + r.x1) / 2, 0.065, (r.z0 + r.z1) / 2); fl.receiveShadow = true; fl.userData.wet = 1; fg.add(fl);
    const isD = p => p.key === 'pdoor' || p.key === 'gdoorp', OPW = [];   /* 532 (owner: tiles missed in the joined area): tiles on every wall face the room sees — the box's walls, the joined area's walls, partitions — less doors / glass / windows */
    for (const sd of SIDES.concat(extSides(lay, L, W).map(x => x.id))) { const xg = xsOf(lay, L, W, sd), sf = xg ? sideFrame('cut', L, W, xg) : sideFrame(sd, L, W); for (const o of opsOf(lay, sd)) { const u0 = +o.u || 0, u1 = u0 + (+o.w || 0); OPW.push([sf.at(u0, 0), sf.at(u1, 0)]); } }
    for (const p of PL) if (isD(p)) OPW.push(p.rot === 90 ? [[+p.x + 0.1, +p.y], [+p.x + 0.1, +p.y + (+p.w || 3)]] : [[+p.x, +p.y + 0.1], [+p.x + (+p.w || 3), +p.y + 0.1]]);
    const inOp = (x, z) => OPW.some(([p, q]) => { const dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1, t = ((x - p[0]) * dx + (z - p[1]) * dz) / l; return t > 0 && t < l && Math.abs(((x - p[0]) * dz - (z - p[1]) * dx) / l) < 0.75; });
    const seeR = (x, z, nx, nz) => [0.2, 0.35, 0.5].some(o => RM.at(x + nx * o, z + nz * o) === r0.i);
    for (const Q of WP || []) { const cx = Q.reduce((m, q) => m + q[0], 0) / Q.length, cz = Q.reduce((m, q) => m + q[1], 0) / Q.length;
      for (let k = 0; k < Q.length; k++) { const a = Q[k], b = Q[(k + 1) % Q.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < 0.2) continue; const ux = dx / l, uz = dz / l; let nx = uz, nz = -ux; if ((a[0] + dx / 2 + nx * 0.05 - cx) ** 2 + (a[1] + dz / 2 + nz * 0.05 - cz) ** 2 < (a[0] + dx / 2 - cx) ** 2 + (a[1] + dz / 2 - cz) ** 2) { nx = -nx; nz = -nz; }
        const n = Math.max(1, Math.ceil(l / 0.2)); let run = null;
        const flush = () => { if (run && run[1] - run[0] > 0.15) { const m = (run[0] + run[1]) / 2, t = tilePlane(fg, run[1] - run[0], H, a[0] + ux * m + nx * 0.012, H / 2, a[1] + uz * m + nz * 0.012, Math.atan2(nx, nz)); t.userData.wet = 1; } run = null; };
        for (let s2 = 0; s2 < n; s2++) { const t0 = s2 * l / n, t1 = (s2 + 1) * l / n, tm = (t0 + t1) / 2, px = a[0] + ux * tm, pz = a[1] + uz * tm; if (seeR(px, pz, nx, nz) && !inOp(px, pz)) { if (run) run[1] = t1; else run = [t0, t1]; } else flush(); } flush(); } } } }
/* 523 (owner: "glass galat taraf"): the shower's side glass goes on the side away from the wall; no glass unless picked in Washroom fittings */
function shGlass(o, f, RM, on) { if (!o) return; const gs = []; o.traverse(m => { if (m.userData && m.userData.shG) gs.push(m); }); if (!on) { gs.forEach(m => { m.visible = false; }); return; }
  const b = f.body || f.r, i = RM.at(f.x, f.z), r = RM.rooms.find(q => q.i === i); if (!b || !r) return; const dx = Math.cos(f.ry), dz = -Math.sin(f.ry), gap = (ax, az) => ax > 0.5 ? r.x1 - b[2] : ax < -0.5 ? b[0] - r.x0 : az > 0.5 ? r.z1 - b[3] : b[1] - r.z0;
  const dP = gap(dx, dz), dM = gap(-dx, -dz); for (const m of gs) { if (m.userData.shG !== 's') continue; if (dP < 0.4 && dM < 0.4) m.visible = false; else m.position.x = (dP < dM ? -1 : 1) * Math.abs(m.position.x); } }
/* 523 (owner): tiles 2 ft above a pantry counter, on the wall behind it */
function splash(fg, f) { const b = f.body, s = Math.sin(f.ry), c = Math.cos(f.ry), y0 = 3.08, h = 2;
  const t = Math.abs(c) > 0.5 ? tilePlane(fg, b[2] - b[0], h, (b[0] + b[2]) / 2, y0 + h / 2, c > 0 ? b[1] + 0.01 : b[3] - 0.01, c > 0 ? 0 : Math.PI) : tilePlane(fg, b[3] - b[1], h, s > 0 ? b[0] + 0.01 : b[2] - 0.01, y0 + h / 2, (b[1] + b[3]) / 2, s > 0 ? Math.PI / 2 : -Math.PI / 2); t.userData.wet = 1; }
// 385 (owner): one furniture catalogue — nothing is put in by itself; each piece the customer adds (any number) goes into a free room, else the next one; every piece moves / turns / resizes on the 2D (asz = its size)
// ADD_T[k](size) = tries [maker, width with its walking space, depth with its walking space, where: false = against a wall, true = in a corner, 'c' = in the middle]
const behind = (mk, dz) => () => { const g = F(); at(g, mk(), 0, dz); return g; };
function seatRun(g, len, x, z, ry, armL, armR) { at(g, upRun(len, { armL, armR }), x, z, ry); }
/* 508 (owner: "cabinet choti, wardrobe bilkul fancy, TV ke piche back board + shelves"): fluted panels as one texture (bump + colour), not hundreds of boxes */
function fluteM(col, key, pitch = 0.16) { const k = 'fl' + key; if (M[k]) return M[k]; const cv = document.createElement('canvas'); cv.width = 128; cv.height = 8; const x = cv.getContext('2d'), c = new THREE.Color(col), rgb = (f) => `rgb(${Math.round(c.r * 255 * f)},${Math.round(c.g * 255 * f)},${Math.round(c.b * 255 * f)})`;
  const gr = x.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, rgb(0.62)); gr.addColorStop(0.12, rgb(0.92)); gr.addColorStop(0.5, rgb(1.08)); gr.addColorStop(0.88, rgb(0.92)); gr.addColorStop(1, rgb(0.62)); x.fillStyle = gr; x.fillRect(0, 0, 128, 8);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; const bc = document.createElement('canvas'); bc.width = 128; bc.height = 8; const bx = bc.getContext('2d'), bg = bx.createLinearGradient(0, 0, 128, 0); bg.addColorStop(0, '#000'); bg.addColorStop(0.15, '#aaa'); bg.addColorStop(0.5, '#fff'); bg.addColorStop(0.85, '#aaa'); bg.addColorStop(1, '#000'); bx.fillStyle = bg; bx.fillRect(0, 0, 128, 8); const bt = new THREE.CanvasTexture(bc); bt.wrapS = bt.wrapT = THREE.RepeatWrapping;
  const m = new THREE.MeshStandardMaterial({ map: t, bumpMap: bt, bumpScale: 2, roughness: 0.55 }); m.userData.pitch = pitch; return (M[k] = m); }
/* a flat fluted panel w × h facing +z, centre (x, y, z) — UVs set so a flute is `pitch` ft wide whatever the size */
function flutP(g, w, h, x, y, z, m, d = 0.04) { const geo = new THREE.BoxGeometry(Math.max(w, 0.02), Math.max(h, 0.02), d), uv = geo.attributes.uv, n = w / (m.userData.pitch || 0.16); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * n, uv.getY(i)); const b = new THREE.Mesh(geo, m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; g.add(b); return b; }
const greigeM = () => M.greige || (M.greige = new THREE.MeshStandardMaterial({ color: 0xD8CFC2, roughness: 0.55 }));
const bronzeGlM = () => M.bzgl || (M.bzgl = new THREE.MeshStandardMaterial({ color: 0x9C7A5C, roughness: 0.08, transparent: true, opacity: 0.2, metalness: 0.2, depthWrite: false }));
/* wardrobe: walnut frame, fluted greige doors, full-height brass pulls, a lit bronze-glass section with clothes hanging (5 ft+), drawers under the glass, recessed black plinth, loft line */
function wardF(ww = 6) { const g = F(), H = 7.6, D = 2, zf = D / 2, W8 = walnutM(), FL = fluteM(0xD8CFC2, 'gw'), PL = mat(0x1A1A1A);
  box(g, ww - 0.1, 0.3, D - 0.15, 0, 0.15, -0.05, PL); box(g, ww, H - 0.3, D, 0, 0.3 + (H - 0.3) / 2, 0, W8);
  const gw = ww >= 7.5 ? 3 : ww >= 5 ? 1.6 : 0, gx0 = ww / 2 - 0.05 - gw, sw = ww - 0.1 - gw, nd = Math.max(2, Math.round(sw / 1.5)), dw = sw / nd, y0 = 0.36, y1 = H - 0.06, ly = H - 1.35;
  for (let i = 0; i < nd; i++) { const cx = -ww / 2 + 0.05 + dw * (i + 0.5); flutP(g, dw - 0.04, ly - y0 - 0.03, cx, (y0 + ly) / 2, zf + 0.02, FL); flutP(g, dw - 0.04, y1 - ly - 0.04, cx, (ly + y1) / 2, zf + 0.02, FL);
    const px = cx + (i % 2 ? -1 : 1) * (dw / 2 - 0.12); box(g, 0.035, 3.6, 0.06, px, 3.7, zf + 0.09, brassM()); box(g, 0.035, 0.035, 0.06, px, 1.92, zf + 0.06, brassM()); box(g, 0.035, 0.035, 0.06, px, 5.48, zf + 0.06, brassM()); }
  if (gw) { const cx = gx0 + gw / 2, gy0 = 2.2; box(g, gw - 0.04, gy0 - y0, 0.05, cx, (y0 + gy0) / 2, zf + 0.02, W8); [0.7, 1.45].forEach(yy => box(g, Math.min(1, gw * 0.5), 0.03, 0.06, cx, y0 + yy * 0.95, zf + 0.06, brassM()));
    box(g, gw - 0.1, ly - gy0, 0.02, cx, (gy0 + ly) / 2, -zf + 0.08, glowM()); box(g, gw - 0.12, 0.04, 0.06, cx, ly - 0.1, zf - 0.25, ledM());
    const rodY = ly - 0.35; cyl(g, 0.025, 0.025, gw - 0.2, cx, rodY, 0, brassM(), 8).rotation.z = Math.PI / 2; const CC = [0xEDE6DA, 0x2F3B4A, 0xB9A58A, 0x6E2B22, 0x9AA3A8, 0x1E1E1E, 0xD9C7A8];
    for (let i = 0, n = Math.floor((gw - 0.3) / 0.22); i < n; i++) { const xx = cx - gw / 2 + 0.22 + i * 0.22, hh = 2 + (i * 37 % 7) / 10; box(g, 0.08, hh, 1.15, xx, rodY - 0.12 - hh / 2, 0, mat(CC[i % CC.length])); }
    box(g, gw - 0.08, 0.05, D - 0.2, cx, gy0 + 0.03, 0, W8); for (let i = 0; i < Math.floor((gw - 0.2) / 0.5); i++) rb(g, 0.38, 0.35, 0.7, cx - gw / 2 + 0.35 + i * 0.5, gy0 + 0.24, 0.1, mat([0x2B2B2B, 0x8A5A2B, 0xC9B8A0][i % 3]), 0.06);
    const ng = gw > 2 ? 2 : 1; for (let i = 0; i < ng; i++) { const dx = cx - gw / 2 + (gw / ng) * (i + 0.5), w1 = gw / ng; box(g, w1 - 0.04, ly - gy0 - 0.02, 0.04, dx, (gy0 + ly) / 2, zf + 0.02, bronzeGlM()); [-1, 1].forEach(sg => box(g, 0.06, ly - gy0, 0.06, dx + sg * (w1 / 2 - 0.05), (gy0 + ly) / 2, zf + 0.03, W8)); box(g, 0.035, 2.4, 0.06, dx + (i % 2 ? -1 : 1) * (w1 / 2 - 0.15), 3.7, zf + 0.09, brassM()); }
    flutP(g, gw - 0.04, y1 - ly - 0.04, cx, (ly + y1) / 2, zf + 0.02, FL); }
  box(g, ww + 0.02, 0.04, 0.04, 0, ly, zf + 0.04, brassM(), false); box(g, ww + 0.06, 0.08, D + 0.04, 0, H + 0.02, 0, W8);
  return g; }
/* sideboard: walnut body on slim brass legs, fluted doors, a marble top, LED under, a lamp + vase + books on top. Back of the footprint at z = -1.25 */
function credF(w = 6) { const g = F(), z0 = -1.25, D = 1.6, zc = z0 + D / 2, H = 2.85, lg = 0.5, W8 = walnutM(), FL = fluteM(0x9A6A46, 'wn', 0.14);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const l = cyl(g, 0.045, 0.03, lg, a * (w / 2 - 0.25), lg / 2, zc + b * (D / 2 - 0.2), brassM(), 10); l.rotation.z = a * 0.06; });
  box(g, w, H - lg - 0.1, D, 0, lg + (H - lg - 0.1) / 2, zc, W8); const nd = Math.max(2, Math.round(w / 1.5)), dw = (w - 0.1) / nd;
  for (let i = 0; i < nd; i++) { const cx = -w / 2 + 0.05 + dw * (i + 0.5); flutP(g, dw - 0.04, H - lg - 0.3, cx, lg + (H - lg - 0.1) / 2, zc + D / 2 + 0.02, FL); box(g, 0.32, 0.035, 0.06, cx + (i % 2 ? -1 : 1) * (dw / 2 - 0.3), H - 0.5, zc + D / 2 + 0.07, brassM()); }
  rb(g, w + 0.12, 0.1, D + 0.08, 0, H - 0.02, zc, marbleM(), 0.03); box(g, w - 0.4, 0.03, 0.05, 0, lg - 0.03, zc + D / 2 - 0.15, ledM(), false);
  const lx = -w / 2 + 0.7; cyl(g, 0.22, 0.28, 0.08, lx, H + 0.07, zc, brassM()); cyl(g, 0.03, 0.03, 1.2, lx, H + 0.7, zc, brassM(), 8); cyl(g, 0.35, 0.45, 0.6, lx, H + 1.45, zc, mat('lamp'), 20); lampLt(g, lx, H + 1.4, zc + 0.3);
  cyl(g, 0.17, 0.12, 0.6, w / 2 - 0.6, H + 0.33, zc, mat(0x1F2A2A), 16); if (w >= 4) { [0x2F4A5A, 0xD9CBB4, 0x8C6D46].forEach((c, i) => box(g, 0.95 - i * 0.08, 0.09, 0.7, 0.2, H + 0.07 + i * 0.09, zc, mat(c))); cyl(g, 0.22, 0.18, 0.12, 0.2, H + 0.34, zc, brassM(), 16); }
  return g; }
/* TV wall: a fluted walnut back board (8 ft) with an LED cove, the TV on it, open shelves either side with books / vases (7 ft+), a floating fluted low unit with a marble top + light under it. Back at z = -2 */
function tvF(w = 8) { const g = F(), z0 = -2, Hb = 8, W8 = walnutM(), FL = fluteM(0x9C6B45, 'wt', 0.12), sh = w >= 7 ? Math.min(1.8, (w - 5) / 2) : 0, cw = w - 2 * sh;
  flutP(g, cw, Hb - 0.2, 0, 0.1 + (Hb - 0.2) / 2, z0 + 0.08, FL, 0.12); box(g, cw, 0.06, 0.04, 0, Hb - 0.12, z0 + 0.17, ledM(), false); [-1, 1].forEach(sg => box(g, 0.04, Hb - 0.4, 0.04, sg * (cw / 2 - 0.02), Hb / 2, z0 + 0.17, ledM(), false));
  const tw = Math.min(6.2, cw - 1), th = tw * 0.565, ty = 4.3; box(g, tw + 0.06, th + 0.06, 0.12, 0, ty, z0 + 0.22, mat(0x0D0D0D)); const sc = box(g, tw, th, 0.02, 0, ty, z0 + 0.29, M.tvsc || (M.tvsc = new THREE.MeshPhysicalMaterial({ color: 0x0E1116, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.05 })), false);
  box(g, Math.min(3.2, tw * 0.55), 0.22, 0.3, 0, 1.95, z0 + 1.15, mat(0x1A1A1A));
  const uw = Math.min(w - 0.2, Math.max(cw, 5)), uy0 = 0.55, uh = 1.25, ud = 1.45, uz = z0 + 0.15 + ud / 2; box(g, uw, uh, ud, 0, uy0 + uh / 2, uz, W8); const nd = Math.max(2, Math.round(uw / 2)), dw = (uw - 0.1) / nd;
  for (let i = 0; i < nd; i++) { const cx = -uw / 2 + 0.05 + dw * (i + 0.5); flutP(g, dw - 0.04, uh - 0.1, cx, uy0 + uh / 2, uz + ud / 2 + 0.02, fluteM(0xD8CFC2, 'gw')); box(g, 0.4, 0.035, 0.06, cx, uy0 + uh - 0.22, uz + ud / 2 + 0.07, brassM()); }
  rb(g, uw + 0.06, 0.08, ud + 0.04, 0, uy0 + uh + 0.04, uz, marbleM(), 0.02); box(g, uw - 0.3, 0.03, 0.05, 0, uy0 - 0.03, uz + ud / 2 - 0.15, ledM(), false);
  cyl(g, 0.16, 0.12, 0.55, uw / 2 - 0.5, uy0 + uh + 0.36, uz, mat(0xC9B8A0), 16); const pl = cyl(g, 0.3, 0.2, 0.5, -uw / 2 + 0.5, uy0 + uh + 0.33, uz, mat(0x2B2B2B), 16); { const lf = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), mat(0x4E6B3A)); lf.position.set(-uw / 2 + 0.5, uy0 + uh + 0.95, uz); lf.scale.y = 1.2; g.add(lf); }
  if (sh) [-1, 1].forEach(sg => { const sx = sg * (w / 2 - sh / 2), dp = 1.1, sz = z0 + 0.1 + dp / 2; box(g, sh, Hb - 0.2, 0.08, sx, 0.1 + (Hb - 0.2) / 2, z0 + 0.06, greigeM()); [-1, 1].forEach(q => box(g, 0.08, Hb - 0.2, dp, sx + q * (sh / 2 - 0.04), 0.1 + (Hb - 0.2) / 2, sz, W8));
    box(g, sh, 2, dp, sx, 1.1, sz, W8); flutP(g, sh - 0.12, 1.85, sx, 1.1, sz + dp / 2 + 0.02, fluteM(0xD8CFC2, 'gw')); const BK = [0x2F4A5A, 0x8C6D46, 0xD9CBB4, 0x6E2B22];
    [3.2, 4.6, 6.0].forEach((yy, r) => { box(g, sh - 0.16, 0.07, dp - 0.1, sx, yy, sz, W8); box(g, sh - 0.3, 0.03, 0.04, sx, yy - 0.06, sz + dp / 2 - 0.1, ledM(), false);
      if (r !== 1) { for (let i = 0; i < 4; i++) box(g, 0.12, 0.75 - (i % 2) * 0.12, 0.6, sx - sh / 2 + 0.25 + i * 0.14, yy + 0.4 - (i % 2) * 0.06, sz, mat(BK[(i + r) % 4])); cyl(g, 0.14, 0.1, 0.45, sx + sh / 2 - 0.35, yy + 0.26, sz, r ? brassM() : mat(0xE9E2D6), 14); }
      else { cyl(g, 0.22, 0.16, 0.55, sx, yy + 0.31, sz, mat(0x1F2A2A), 16); } });
    box(g, sh - 0.16, 0.07, dp - 0.1, sx, 7.4, sz, W8); });
  return g; }
/* 506 (owner: "sab kuch fancy dikhao"): marble, brass, walnut + LED — coffee table, bar, bottle unit */
function marbleM() { if (M.marble) return M.marble; const cv = document.createElement('canvas'); cv.width = cv.height = 512; const x = cv.getContext('2d'); x.fillStyle = '#F3F0EA'; x.fillRect(0, 0, 512, 512); let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 1800; k++) { x.fillStyle = `rgba(160,150,140,${rnd() * 0.05})`; x.fillRect(rnd() * 512, rnd() * 512, 3, 3); }
  const vein = (wd, al, col) => { x.strokeStyle = `rgba(${col},${al})`; x.lineWidth = wd; x.beginPath(); let px = rnd() * 512, py = -20; x.moveTo(px, py); while (py < 540) { const nx = px + (rnd() - 0.4) * 90, ny = py + 40 + rnd() * 70; x.quadraticCurveTo(px + (rnd() - 0.5) * 80, (py + ny) / 2, nx, ny); px = nx; py = ny; } x.stroke(); };
  x.filter = 'blur(1.2px)'; for (let k = 0; k < 3; k++) vein(0.8 + rnd() * 1.4, 0.22, '128,120,112'); for (let k = 0; k < 2; k++) vein(0.7 + rnd() * 0.6, 0.3, '176,140,88'); x.filter = 'none'; for (let k = 0; k < 6; k++) vein(0.4, 0.1, '110,104,98');
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return (M.marble = new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.18, clearcoat: 0.6, clearcoatRoughness: 0.12 })); }
const brassM = () => M.brass || (M.brass = new THREE.MeshStandardMaterial({ color: 0xB8924F, roughness: 0.28, metalness: 0.9 }));
const walnutM = () => M.walnut || (M.walnut = new THREE.MeshStandardMaterial({ color: 0x5B3B27, roughness: 0.5 }));
const ledM = () => M.led || (M.led = new THREE.MeshStandardMaterial({ color: 0xFFE6BF, emissive: 0xFFC27A, emissiveIntensity: 1.8 }));
const glowM = () => M.glow || (M.glow = new THREE.MeshStandardMaterial({ color: 0xF4DCB2, emissive: 0xF2C98C, emissiveIntensity: 0.55, roughness: 0.6 }));
function cyl(g, r0, r1, h, x, y, z, m, seg = 14) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); c.position.set(x, y, z); c.castShadow = true; g.add(c); return c; }
/* a bottle standing at (x, y = its foot, z) */
function bottle(g, x, y, z, col, k = 0) { const m = M['btl' + col] || (M['btl' + col] = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.1, transmission: 0.25, transparent: true, opacity: 0.92 })), h = [0.78, 0.62, 0.9][k % 3], r = [0.11, 0.14, 0.1][k % 3];
  cyl(g, r, r, h, x, y + h / 2, z, m, 12); cyl(g, 0.035, r * 0.9, 0.14, x, y + h + 0.07, z, m, 10); cyl(g, 0.034, 0.034, 0.16, x, y + h + 0.22, z, m, 8); cyl(g, 0.04, 0.04, 0.05, x, y + h + 0.31, z, k % 2 ? brassM() : mat(0x1E1E1E), 8); }
/* coffee table: rounded marble top on a fluted walnut pedestal with a brass band, a tray + vase + books on it */
function ctabF(w, d = 2.2) { const g = F(), h = 1.35, pw = Math.max(1, w * 0.62), pd = Math.max(0.8, d * 0.55);
  rb(g, w, 0.12, d, 0, h - 0.06, 0, marbleM(), Math.min(0.5, d * 0.25));
  rb(g, pw, h - 0.22, pd, 0, (h - 0.22) / 2 + 0.06, 0, walnutM(), 0.12); for (let i = 0; i < Math.floor(pw / 0.18); i++) { const xx = -pw / 2 + 0.1 + i * 0.18; box(g, 0.04, h - 0.4, 0.02, xx, (h - 0.22) / 2 + 0.06, pd / 2 + 0.005, mat(0x4A2F1F), false); box(g, 0.04, h - 0.4, 0.02, xx, (h - 0.22) / 2 + 0.06, -pd / 2 - 0.005, mat(0x4A2F1F), false); }
  rb(g, pw + 0.06, 0.07, pd + 0.06, 0, 0.04, 0, brassM(), 0.03); rb(g, pw + 0.04, 0.05, pd + 0.04, 0, h - 0.16, 0, brassM(), 0.02);
  const tw = Math.min(1.3, w * 0.35); rb(g, tw, 0.05, 0.75, -w * 0.18, h + 0.02, 0, brassM(), 0.03); const vs = cyl(g, 0.16, 0.11, 0.42, -w * 0.18 - 0.25, h + 0.26, 0, mat(0x1F2A2A), 16); vs.castShadow = true;
  [[0.1, 0.1], [-0.08, 0.15], [0.02, -0.12]].forEach(([a, b], j) => { const s = cyl(g, 0.012, 0.012, 0.7, -w * 0.18 - 0.25 + a * 0.6, h + 0.75, b * 0.6, mat(0x5E7444), 5); s.rotation.set(b * 1.2, 0, -a * 1.2); const l = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), mat(j ? 0xE8DCC8 : 0xC9A76E)); l.position.set(-w * 0.18 - 0.25 + a * 1.4, h + 1.08, b * 1.3); g.add(l); });
  box(g, 0.8, 0.08, 0.55, w * 0.18, h + 0.04, 0.05, mat(0x2F4A5A)); box(g, 0.72, 0.07, 0.5, w * 0.18, h + 0.115, 0.03, mat(0xD9CBB4)); return g; }
/* a soft rug with a border */
function rugF(w, d) { const g = F(); box(g, w, 0.03, d, 0, 0.03, 0, mat(0xCDBFA8), false); box(g, w - 0.5, 0.032, d - 0.5, 0, 0.032, 0, mat(0xE8DFCF), false); box(g, w - 0.9, 0.034, d - 0.9, 0, 0.034, 0, mat(0xDCD0BC), false); return g; }
/* bar stool: padded seat with a low back, brass foot ring, slim black legs — faces −z (the counter) */
function barStool() { const s = F(), b = mat(0x1F1F1F); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, c]) => { const l = cyl(s, 0.035, 0.045, 2.45, a * 0.42, 1.22, c * 0.42, b, 8); l.rotation.set(-c * 0.05, 0, a * 0.05); });
  const rg = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.035, 8, 24), brassM()); rg.rotation.x = Math.PI / 2; rg.position.y = 0.85; s.add(rg);
  rb(s, 1.25, 0.28, 1.2, 0, 2.55, 0, mat('fab'), 0.12); const bk = rb(s, 1.2, 0.75, 0.16, 0, 3.05, 0.55, mat('fab'), 0.08); bk.rotation.x = 0.12; return s; }
/* 439: L = the back run (arm on the right) + a corner seat with a side back + the return along the left (arm at its end); U = both sides; coffee table in the open middle */
function sofaL(w, D = 9) { const g = F(), d = D >= 9 ? 3.4 : SO.d, z0 = -D / 2, rl = D - d; at(g, rugF(Math.max(4, w - d - 0.4), Math.max(4, rl - 0.6)), d / 2 - 0.1, z0 + d + rl / 2 - 0.2); at(g, upRun(w - d, { armR: true, pil: 'L', d }), d / 2, z0 + d / 2); at(g, upRun(d, { backL: true, seats: 1, pil: false, d }), -w / 2 + d / 2, z0 + d / 2);
  at(g, upRun(rl, { armL: true, pil: false, d }), -w / 2 + d / 2, z0 + d + rl / 2, Math.PI / 2); const tw = Math.max(2, Math.min(3.6, w - d - 2)); at(g, ctabF(tw, 2.2), (-w / 2 + d + w / 2) / 2, z0 + d + 1.7 + 1.1); return g; }
/* 506 (owner: U sofa "luxurious, thoda faila hua"): deeper seats (3′ 5″), returns set 11 ft apart, a rug and a marble coffee table in the open middle */
function sofaU(w, D = 11) { const g = F(), d = D >= 10.5 ? 3.4 : SO.d, z0 = -D / 2, rl = D - d; at(g, rugF(Math.max(3, w - 2 * d - 0.3), Math.max(3, rl - 0.4)), 0, z0 + d + rl / 2 - 0.1); at(g, upRun(w - 2 * d, { pil: false, d }), 0, z0 + d / 2);
  [-1, 1].forEach(sg => { at(g, upRun(d, sg < 0 ? { backL: true, seats: 1, pil: false, d } : { backR: true, seats: 1, pil: false, d }), sg * (w / 2 - d / 2), z0 + d / 2); at(g, upRun(rl, sg < 0 ? { armL: true, pil: sg < 0 ? 'R' : false, d } : { armR: true, pil: 'L', d }), sg * (w / 2 - d / 2), z0 + d + rl / 2, -sg * Math.PI / 2); });
  const tw = Math.max(1.8, Math.min(4.5, w - 2 * d - 4)); at(g, ctabF(tw, Math.max(1.6, Math.min(2.4, rl - 5))), 0, z0 + d + rl / 2); return g; }   /* 507: ~2 ft walking space round the table */
function dressK(w) { const g = F(), z0 = -2; box(g, w, 0.1, 1.5, 0, 2.5, z0 + 0.75, mat('oak')); box(g, w, 2.3, 1.4, 0, 1.2, z0 + 0.7, mat('oak')); box(g, 0.02, 2, 0.02, 0, 1.2, z0 + 1.41, mat('blk'), false); box(g, Math.min(2.4, w - 0.6), 3, 0.08, 0, 4.2, z0 + 0.1, M.mir || (M.mir = new THREE.MeshStandardMaterial({ color: 0xCFD8DC, roughness: 0.04, metalness: 0.95 }))); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.5, 16), mat('fab2')); st.position.set(0, 0.75, z0 + 2.3); g.add(st); return g; }
function deskW(w, office) { const g = F(), D = 4.4; at(g, table(w, office ? 2.6 : 2.4, 2.5, office ? 'oak' : 'desk'), 0, -D / 2 + 1.25); box(g, 1.9, 1.2, 0.08, 0, 3.25, -D / 2 + 0.35, mat('screen')); box(g, 0.2, 0.6, 0.2, 0, 2.85, -D / 2 + 0.35, mat('blk'));
  if (office) { box(g, 1.4, 2.3, 2.2, w / 2 - 0.85, 1.15, -D / 2 + 1.25, mat('oak')); for (let k = 0; k < 3; k++) box(g, 0.5, 0.04, 0.04, w / 2 - 0.85, 0.5 + k * 0.7, -D / 2 + 2.37, mat('steel'), false); }
  at(g, officeChair(), 0, D / 2 - 1.0); return g; }
function officeChair() { const ch = F(), b = mat('blk'), st = mat('steel');   /* 439: a real office chair — 5-star base on castors, gas lift, padded seat, mesh back, armrests; back on +z, it faces −z (the desk) */
  for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5, leg = box(ch, 0.12, 0.08, 1.05, Math.sin(a) * 0.5, 0.22, Math.cos(a) * 0.5, st); leg.rotation.y = a; const w = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), b); w.position.set(Math.sin(a) * 1.0, 0.1, Math.cos(a) * 1.0); ch.add(w); }
  const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.2, 12), st); gl.position.y = 0.85; ch.add(gl);
  rb(ch, 1.65, 0.3, 1.6, 0, 1.6, 0, b, 0.12); const bk = rb(ch, 1.55, 1.9, 0.18, 0, 2.75, 0.85, mat(0x3A3D40), 0.12); bk.rotation.x = 0.1; box(ch, 0.12, 0.9, 0.12, 0, 2.0, 0.82, b);
  [-1, 1].forEach(sg => { box(ch, 0.1, 0.5, 0.1, sg * 0.8, 1.95, 0.1, b); rb(ch, 0.22, 0.1, 0.9, sg * 0.8, 2.22, 0.05, b, 0.04); }); return ch; }
function diningN(n) { const g = F(), tl = n <= 2 ? 2.6 : n <= 4 ? 4 : n <= 6 ? 5.5 : 7, td = n <= 2 ? 2.6 : 3; at(g, table(tl, td, 2.5, 'oak'), 0, 0); const per = Math.max(1, n / 2); for (let j = 0; j < per; j++) { const x = -tl / 2 + tl / per * (j + 0.5); at(g, chair('fab2'), x, -td / 2 - 0.6); at(g, chair('fab2'), x, td / 2 + 0.6, Math.PI); } return g; }
const DIN_W = n => (n <= 2 ? 2.6 : n <= 4 ? 4 : n <= 6 ? 5.5 : 7) + 3, DIN_D = n => (n <= 2 ? 2.6 : 3) + 5.5;
function meetN(n) { const g = F(), tl = Math.max(4, n / 2 * 2.3), td = n >= 8 ? 3.5 : 3; at(g, table(tl, td, 2.5, 'oak'), 0, 0); const per = n / 2; for (let j = 0; j < per; j++) { const x = -tl / 2 + tl / per * (j + 0.5); at(g, chair(), x, -td / 2 - 0.6); at(g, chair(), x, td / 2 + 0.6, Math.PI); } return g; }
const MEET_W = n => Math.max(4, n / 2 * 2.3) + 3, MEET_D = n => (n >= 8 ? 3.5 : 3) + 5.5;
function bookK(w) { const g = F(), z0 = -1.75, O = mat('oak'), t = 0.1, H = 6.5, dp = 1.2;   /* 439: open shelves (sides, back, shelves) with books, boxes and a plant — it was a solid block hiding the books */
  [-1, 1].forEach(sg => box(g, t, H, dp, sg * (w / 2 - t / 2), H / 2, z0 + dp / 2, O)); box(g, w, H, 0.06, 0, H / 2, z0 + 0.03, O); box(g, w, 0.35, dp, 0, 0.175, z0 + dp / 2, O); box(g, w, t, dp, 0, H - t / 2, z0 + dp / 2, O);
  const BK = ['terra', 'fab2', 'linen', 0x2F4A5A, 0x8C6D46]; let sd = 7;
  for (let y = 0.35, r = 0; y < H - 0.6; y += 1.3, r++) { if (r) box(g, w - 2 * t, 0.07, dp - 0.06, 0, y, z0 + dp / 2 + 0.03, O);
    let x = -w / 2 + t + 0.08; const xe = w / 2 - t - 0.08 - (r % 2 ? 0.9 : 0.3); while (x < xe) { sd = (sd * 9301 + 49297) % 233280; const q = sd / 233280, bw = 0.12 + q * 0.12, bh = 0.7 + q * 0.35; box(g, bw, bh, 0.75, x + bw / 2, y + bh / 2 + 0.04, z0 + 0.5, mat(BK[(sd >> 3) % 5])); x += bw + 0.01; }
    if (r % 2) box(g, 0.7, 0.55, 0.8, w / 2 - t - 0.45, y + 0.32, z0 + 0.55, mat(0xD9CBB4)); }
  return g; }
function cabK(w) { return credF(w); }   /* 508: a fancy sideboard (credF) */
function rackK(w) { const g = F(); rackBox(g, -w / 2, -1.75, w / 2, -0.25, 6.5); return g; }
function tvW(w) { return tvF(w); }   /* 508: a TV wall (tvF) */
/* 613 (owner: "sirf TV chahiye ya with racks and cabinet"): just the TV on the wall — w = the screen's width (43″ … 75″) */
function tvOnlyF(w = 4.7) { const g = F(), z0 = -0.5, th = w * 0.565, ty = Math.max(3.6, 4.3); box(g, 0.9, 0.55, 0.05, 0, ty, z0 + 0.03, mat('steel'), false);
  box(g, w + 0.05, th + 0.05, 0.1, 0, ty, z0 + 0.1, mat(0x0D0D0D)); box(g, w, th, 0.02, 0, ty, z0 + 0.16, M.tvsc || (M.tvsc = new THREE.MeshPhysicalMaterial({ color: 0x0E1116, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.05 })), false); return g; }
const TVSZ = [[3.2, '43″ TV'], [4, '55″ TV'], [4.7, '65″ TV'], [5.4, '75″ TV']];
function poolK(len) { const g = F(), w = len / 2, F8 = mat(0x2E6B4A), W8 = mat(0x5A3A24); box(g, len + 0.6, 0.5, w + 0.6, 0, 2.55, 0, W8); box(g, len, 0.06, w, 0, 2.83, 0, F8); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => box(g, 0.5, 2.3, 0.5, a * (len / 2 - 0.2), 1.15, b * (w / 2 - 0.2), W8)); box(g, len * 0.6, 1.2, w * 0.5, 0, 1.3, 0, W8);
  [[-1, -1], [0, -1], [1, -1], [-1, 1], [0, 1], [1, 1]].forEach(([a, b]) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 12), mat('blk')); p.position.set(a * len / 2, 2.84, b * w / 2); g.add(p); });
  [0xF2F2F2, 0xC0392B, 0xF1C40F, 0x2E4E8C, 0x1E1E1E].forEach((col, k) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), mat(col)); b.position.set(len * 0.2 + (k % 3) * 0.22, 2.96, (k - 2) * 0.13); g.add(b); }); const cue = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.04, 4.8, 8), mat('oak')); cue.rotation.z = Math.PI / 2 - 0.05; cue.position.set(-len * 0.1, 2.95, w * 0.3); g.add(cue); return g; }
function ttK(len) { const g = F(), w = len === 9 ? 5 : 3, T8 = mat(0x1F4E7A); box(g, len, 0.1, w, 0, 2.5, 0, T8); box(g, len, 0.012, 0.03, 0, 2.56, 0, mat('linen'), false); box(g, 0.03, 0.012, w, 0, 2.56, 0, mat('linen'), false); box(g, 0.04, 0.5, w + 0.3, 0, 2.8, 0, mat('linen'));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => box(g, 0.12, 2.45, 0.12, a * (len / 2 - 0.6), 1.22, b * (w / 2 - 0.4), mat('blk'))); return g; }
export const JAC_SZ = { 2: [6.5, 5], 4: [7, 7], 6: [7.5, 7.5] };
export const jacSz = v => JAC_SZ[Math.round(v)] || (v > 5 ? JAC_SZ[6] : v > 3 ? JAC_SZ[4] : JAC_SZ[2]);
function jacK(w, d, D) {   /* 445 (owner): a jacuzzi inside the cabin — teak skirting, white acrylic shell + rim, seats, headrests, water with jets, one step in front; its back against the wall (z0) */
  const g = F(), z0 = -D / 2, cz = z0 + d / 2, H = 2.8, rim = 0.5, iw = w - 2 * rim, id = d - 2 * rim, B = H - 1.2;
  const acr = M.jacr || (M.jacr = new THREE.MeshStandardMaterial({ color: 0xF4F4F2, roughness: 0.25 })), sk = M.jsk || (M.jsk = new THREE.MeshStandardMaterial({ color: 0x6E4B33, roughness: 0.8 })), sk2 = M.jsk2 || (M.jsk2 = new THREE.MeshStandardMaterial({ color: 0x5A3C28, roughness: 0.8 }));
  const wat = M.jwat || (M.jwat = new THREE.MeshStandardMaterial({ color: 0x5FC4D9, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.82, emissive: 0x0E5B6A, emissiveIntensity: 0.25 }));
  box(g, w - 0.1, B, d - 0.1, 0, B / 2, cz, sk); box(g, w, 0.12, d, 0, 0.06, cz, sk2);
  [[w, 'z', d / 2], [w, 'z', -d / 2], [d, 'x', w / 2], [d, 'x', -w / 2]].forEach(([L, ax, o]) => { if (ax === 'z') box(g, L, H - 0.15, 0.06, 0, (H - 0.15) / 2, cz + o, sk, false); else box(g, 0.06, H - 0.15, L, o, (H - 0.15) / 2, cz, sk, false);
    const n = Math.max(3, Math.round(L / 0.45)); for (let k = 1; k < n; k++) { const u = -L / 2 + L * k / n; if (ax === 'z') box(g, 0.04, H - 0.45, 0.04, u, (H - 0.2) / 2, cz + o + Math.sign(o) * 0.04, sk2, false); else box(g, 0.04, H - 0.45, 0.04, o + Math.sign(o) * 0.04, (H - 0.2) / 2, cz + u, sk2, false); } });
  box(g, w + 0.06, 0.12, rim, 0, H + 0.02, cz - d / 2 + rim / 2, acr); box(g, w + 0.06, 0.12, rim, 0, H + 0.02, cz + d / 2 - rim / 2, acr); box(g, rim, 0.12, id, -w / 2 + rim / 2, H + 0.02, cz, acr); box(g, rim, 0.12, id, w / 2 - rim / 2, H + 0.02, cz, acr);
  box(g, iw, 0.04, id, 0, B + 0.02, cz, acr, false);
  const sd = Math.min(1.3, id * 0.3); box(g, iw, 0.45, sd, 0, B + 0.225, cz - id / 2 + sd / 2, acr, false); box(g, sd, 0.45, id - sd, -iw / 2 + sd / 2, B + 0.225, cz + sd / 2, acr, false); box(g, sd * 1.6, 0.2, sd, iw / 2 - sd * 0.8, B + 0.1, cz + id / 2 - sd / 2, acr, false);
  box(g, iw - 0.02, 0.05, id - 0.02, 0, H - 0.42, cz, wat, false).castShadow = false;
  const hr = mat(0x3A3A3A); [[-iw / 4, cz - d / 2 + rim / 2, 1, 0.4], [iw / 4, cz - d / 2 + rim / 2, 1, 0.4], [-w / 2 + rim / 2, cz + id / 6, 0.4, 1]].forEach(([x, z, a, b]) => { box(g, a, 0.14, b, x, H + 0.14, z, hr).castShadow = false; });
  const fo = M.jfoam || (M.jfoam = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.9, transparent: true, opacity: 0.85 })); for (let k = 0; k < 14; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.05 + (k % 3) * 0.03, 8, 6), fo); b.position.set(Math.sin(k * 2.3) * 0.42 * iw, H - 0.38, cz + Math.cos(k * 1.7) * 0.4 * id); g.add(b); }
  box(g, 0.7, 0.08, 0.35, w / 2 - rim / 2, H + 0.02, cz + d / 2 - rim / 2, mat(0x1E1E1E), false);
  if (D - d > 1) box(g, Math.min(3, w * 0.5), H * 0.4, 0.8, 0, H * 0.2, cz + d / 2 + 0.4, sk);
  return g; }
function foosK() { const g = F(), W8 = mat(0x6B4A33); box(g, 4.6, 0.25, 2.5, 0, 2.2, 0, W8); [-1, 1].forEach(sg => { box(g, 4.6, 0.75, 0.12, 0, 2.65, sg * 1.19, W8); box(g, 0.12, 0.75, 2.5, sg * 2.24, 2.65, 0, W8); }); box(g, 4.3, 0.04, 2.25, 0, 2.34, 0, mat(0x2E7D4A)); box(g, 0.04, 0.01, 2.2, 0, 2.37, 0, mat('linen'), false); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => box(g, 0.3, 2.2, 0.3, a * 2.1, 1.1, b * 1.05, W8));
  for (let k = 0; k < 8; k++) { const x = -1.9 + k * 0.54, r = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 4.2, 8), mat('steel')); r.rotation.x = Math.PI / 2; r.position.set(x, 2.75, 0); g.add(r); const h = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.45, 10), mat('blk')); h.rotation.x = Math.PI / 2; h.position.set(x, 2.75, k % 2 ? 2.3 : -2.3); g.add(h); for (let m = 0; m < 3; m++) box(g, 0.12, 0.4, 0.12, x, 2.55, -0.7 + m * 0.7, mat(k % 2 ? 0xC0392B : 0x2E4E8C)); }
  return g; }
function showerK(v) { const g = F(), D = v + 2.2, z0 = -D / 2, GL = M.shg || (M.shg = new THREE.MeshPhysicalMaterial({ color: 0xDDEEF2, roughness: 0.05, transmission: 0.6, transparent: true, opacity: 0.32 }));   /* 387: shower area — tray, head, mixer, glass on the open sides */
  box(g, v, 0.06, v, 0, 0.06, z0 + v / 2, chevTray(v, v)); const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 24), mat('steel')); hd.position.set(0, 6.85, z0 + 0.7); g.add(hd); box(g, 0.05, 0.05, 0.6, 0, 6.9, z0 + 0.35, mat('steel'));
  const mx = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 16), mat('steel')); mx.rotation.x = Math.PI / 2; mx.position.set(0, 3.6, z0 + 0.05); g.add(mx); box(g, v, 6.6, 0.03, 0, 3.35, z0 + v, GL).userData.shG = 'f'; box(g, 0.03, 6.6, v * 0.6, v / 2, 3.35, z0 + v * 0.3, GL).userData.shG = 's'; box(g, v, 0.05, 0.05, 0, 6.68, z0 + v, mat('steel')).userData.shG = 'f'; return g; }   /* 523: glass tagged — only when picked, side glass on the open side (roomFurn) */
function foodPlus(L, k) { const g = foodK(L), z0 = -2.25, top = 3.05, cab = M.pcab || (M.pcab = new THREE.MeshStandardMaterial({ color: 0xE7E1D6, roughness: 0.55 }));   /* 387: counter + wall cabinets, or + hob + chimney */
  if (k === 'cab') { const n = Math.max(1, Math.floor(L / 2)); for (let i = 0; i < n; i++) box(g, 1.95, 2.3, 1.17, -L / 2 + 1 + i * (L / n), top + 3.15, z0 + 0.6, cab); }
  else { const x = L / 2 - 1.2; box(g, 1.6, 0.06, 1.4, x, top + 0.06, z0 + 1, mat(0x161616)); box(g, 1.95, 0.12, 1.6, x, top + 2.6, z0 + 0.86, mat('steel')); { const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 1.36, 0.7, 4, 1), mat('steel')); hd.rotation.y = Math.PI / 4; hd.scale.set(1, 1, 0.82); hd.position.set(x, top + 3.01, z0 + 0.86); hd.castShadow = true; g.add(hd); } box(g, 0.6, 2.4, 0.6, x, top + 4.55, z0 + 0.56, mat('steel')); box(g, 1.2, 0.03, 0.4, x, top + 2.53, z0 + 1.2, mat(0x161616), false); }   /* 439: a hood — canopy, tapered body, duct */
  return g; }
const BEDW = { bed_s: 3, bed_d: 4.5, bed_q: 5, bed_k: 6 };
const bedT = w => w <= 3 ? [[() => bedK(3, false, 8.95), 3.4, 8.95, true], [() => bedK(3, false, 6.95), 3.4, 6.95, true]] : [[() => bedK(w, true, 9.45), w + 4, 9.45], [() => bedK(w, false, 9.45), w + 3, 9.45], [() => bedK(w, false, 6.95), w + 0.4, 6.95]];
export const ADDS = [   // [key, name, group, sizes [[value, label]…] | null, default size] — mto.js ADD_G is the same list
  ['s1', '1 seater sofa', 'Seating', null], ['s2', '2 seater sofa', 'Seating', [[4.5, '4′ 6″'], [5, '5′'], [5.5, '5′ 6″']], 5], ['s3', '3 seater sofa', 'Seating', [[6.5, '6′ 6″'], [7, '7′'], [7.5, '7′ 6″']], 7], ['sofaL', 'L-shape sofa', 'Seating', [[7, '7′'], [8, '8′'], [9, '9′']], 8], ['sofaU', 'U-shape sofa', 'Seating', [[12, '12′'], [13, '13′'], [14, '14′']], 13], ['arm', 'Armchair', 'Seating', null], ['ctab', 'Coffee table', 'Seating', [[3, '3′'], [4, '4′']], 3],
  ['bed_s', 'Single bed', 'Bedroom', 'bed'], ['bed_d', 'Double bed', 'Bedroom', 'bed'], ['bed_q', 'Queen bed', 'Bedroom', 'bed'], ['bed_k', 'King bed', 'Bedroom', 'bed'], ['bunk', 'Bunk bed', 'Bedroom', null], ['ward', 'Wardrobe', 'Bedroom', [[3, '3′'], [4, '4′'], [6, '6′'], [8, '8′'], [10, '10′']], 6], ['dress', 'Dressing table', 'Bedroom', [[3, '3′'], [4, '4′']], 3],
  ['din2', '2 seater dining', 'Dining', 'din'], ['din4', '4 seater dining', 'Dining', 'din'], ['din6', '6 seater dining', 'Dining', 'din'],
  ['desk', 'Study table', 'Work', [[3.5, '3′ 6″'], [4, '4′'], [5, '5′']], 4], ['odesk', 'Office desk', 'Work', [[4, '4′'], [5, '5′'], [6, '6′']], 5], ['meet', 'Meeting table', 'Work', [[4, '4 seats'], [6, '6 seats'], [8, '8 seats'], [10, '10 seats']], 6], ['tv', 'TV unit', 'Seating', [[6, '6′'], [8, '8′'], [10, '10′']], 8], ['tvb', 'TV unit', 'Bedroom', [[6, '6′'], [8, '8′'], [10, '10′']], 8],
  ['rack', 'Storage rack', 'Storage', [[3, '3′'], [4, '4′'], [6, '6′']], 4], ['cab', 'Cabinet', 'Storage', [[4, '4′'], [6, '6′'], [8, '8′']], 6], ['book', 'Bookshelf', 'Storage', [[2.5, '2′ 6″'], [3, '3′'], [4, '4′']], 3],
  ['food', 'Pantry counter', 'Kitchen & bar', [[4, '4′'], [6, '6′'], [8, '8′']], 6], ['bar', 'Bar counter + stools', 'Kitchen & bar', [[4.5, '4′ 6″'], [6, '6′'], [8, '8′']], 6], ['brack', 'Bottle rack', 'Kitchen & bar', [[3, '3′'], [4, '4′'], [6, '6′']], 4],
  ['wc', 'WC (floor)', 'Washroom', null], ['wcw', 'WC (wall-hung)', 'Washroom', null], ['basin', 'Basin + vanity', 'Washroom', null], ['shower', 'Shower area', 'Washroom', [[3, '3′ × 3′'], [3.5, '3′ 6″ × 3′ 6″'], [4, '4′ × 4′']], 3], ['wmach', 'Washing machine', 'Washroom', null], ['mcab', 'Mirror cabinet', 'Washroom', [[2, '2′'], [3, '3′']], 2], ['tstore', 'Tall storage', 'Washroom', null],
  ['fcab', 'Counter + wall cabinets', 'Kitchen & bar', [[4, '4′'], [6, '6′'], [8, '8′']], 6], ['fchim', 'Counter + hob + chimney', 'Kitchen & bar', [[4, '4′'], [6, '6′'], [8, '8′']], 6], ['fridge', 'Fridge', 'Kitchen & bar', null],
  ['pool', 'Pool table', 'Games', [[6, '6 ft'], [7, '7 ft'], [8, '8 ft']], 7], ['tt', 'Table tennis', 'Games', [[9, 'Full size'], [6, 'Mini']], 9], ['foos', 'Foosball', 'Games', null],
  ['tread', 'Treadmill', 'Gym', null], ['cycle', 'Exercise cycle', 'Gym', null], ['weights', 'Weights rack + bench', 'Gym', null], ['ymat', 'Yoga mat', 'Gym', null],
  ['jac', 'Jacuzzi', 'Spa', [[2, '2 seater'], [4, '4 seater'], [6, '6 seater']], 4]];   /* 445 (owner): a jacuzzi inside the cabin */
const BEDSZ = [[3, 'Single'], [4.5, 'Double'], [5, 'Queen'], [6, 'King']], DINSZ = [[2, '2 seats'], [4, '4 seats'], [6, '6 seats'], [8, '8 seats']];
export function addSizes(k, st) { if (/^tvb?$/.test(k) && st === 'tv') return TVSZ; const a = ADDS.find(q => q[0] === k); if (!a) return null; return a[3] === 'bed' ? BEDSZ : a[3] === 'din' ? DINSZ : a[3]; }
export function addDef(k, st) { if (/^tvb?$/.test(k) && st === 'tv') return 4.7; const a = ADDS.find(q => q[0] === k); if (!a) return null; return a[3] === 'bed' ? BEDW[k] : a[3] === 'din' ? +k.slice(3) : a[4]; }
/* 522 (owner: "sofa resize kiya to seats broad ho, kam jagah pe seats kam"): a resized sofa is built again at its new size — every run works out its own seats (≈ 2′ 4″ each, broader as it grows, fewer on a short return), nothing is stretched */
const sdp = d => Math.max(2.6, Math.min(4, d));
const ADD_R = {
  s2: (w, d) => [[behind(() => upRun(w, { armL: true, armR: true, d: sdp(d) }), -1.25), w, 5.5]], s3: (w, d) => [[behind(() => upRun(w, { armL: true, armR: true, d: sdp(d) }), -1.25), w, 5.5]],
  sofaL: (w, d) => [[() => sofaL(Math.max(6, w), Math.max(6, d)), w, d, true]], sofaU: (w, d) => [[() => sofaU(Math.max(8, w), Math.max(7, d)), w, d]] };
const ADD_T = {
  s1: () => [[behind(() => armchair(), -0.95), 2.8, 4.5]], arm: () => [[behind(() => armchair(), -0.95), 2.8, 4.5]],
  s2: v => [[behind(() => sofa(v), -1.25), v, 5.5]], s3: v => [[behind(() => sofa(v), -1.25), v, 5.5], [behind(() => sofa(6), -1.25), 6, 5.5]],
  sofaL: v => [[() => sofaL(v, 9), v, 9, true], [() => sofaL(v, 8), v, 8, true]], sofaU: v => [[() => sofaU(v, 11), v, 11], [() => sofaU(Math.max(11, v - 2), 11), Math.max(11, v - 2), 11], [() => sofaU(v, 9), v, 9]],
  ctab: v => [[() => ctabF(v, 2.2), v + 3, 5, 'c']],
  bed: v => bedT(v),
  bunk: () => [[() => { const g = F(); at(g, bunkK(7), 0, -1.25); return g; }, 4.4, 9.5, true], [() => bunkK(7), 3.4, 7, true]],
  ward: v => [[() => { const g = F(); at(g, wardrobe(v), 0, -2.5); return g; }, v, 5]].concat(v > 4 ? [[() => { const g = F(); at(g, wardrobe(Math.max(4, v - 2)), 0, -2.5); return g; }, Math.max(4, v - 2), 5]] : v > 3 ? [[() => { const g = F(); at(g, wardrobe(3), 0, -2.5); return g; }, 3, 5]] : []),
  dress: v => [[() => dressK(v), v, 4]],
  din: v => [[() => diningN(v), DIN_W(v), DIN_D(v), 'c']],
  desk: v => [[() => deskW(v, false), v, 4.4]], odesk: v => [[() => deskW(v, true), v, 4.4]],
  meet: v => [[() => meetN(v), MEET_W(v), MEET_D(v), 'c']],
  tv: v => [[() => tvW(v), v + 0.4, 4]].concat(v > 6 ? [[() => tvW(v - 2), v - 1.6, 4]] : []), tvb: v => [[() => tvW(v), v + 0.4, 4]].concat(v > 6 ? [[() => tvW(v - 2), v - 1.6, 4]] : []),
  rack: v => [[() => rackK(v), v, 3.5]], cab: v => [[() => cabK(v), v + 0.2, 2.6]].concat(v > 4 ? [[() => cabK(v - 2), v - 1.8, 2.6]] : []), book: v => [[() => bookK(v), v, 3.5]],
  food: v => [[() => foodK(v), v + 0.4, 4.5]], bar: v => [[() => barIn(v, 5), v + 0.4, 5]], brack: v => [[() => brackK(v), v + 0.4, 3]],
  pool: v => [[() => poolK(v), v + 0.6 + 6, v / 2 + 0.6 + 6, 'c'], [() => poolK(v), v + 0.6 + 4, v / 2 + 0.6 + 4, 'c']],
  tt: v => [[() => ttK(v), v + 6, (v === 9 ? 5 : 3) + 4, 'c']],
  foos: () => [[() => foosK(), 5.4, 7.5, 'c']],
  jac: v => { const [jw, jd] = jacSz(v); return [[() => jacK(jw, jd, jd + 2.4), jw + 0.1, jd + 2.4, true], [() => jacK(jw, jd, jd + 2.4), jw + 0.1, jd + 2.4, false], [() => jacK(jw, jd, jd + 0.6), jw + 0.1, jd + 0.6, true]]; },
  wc: () => [[behind(() => wc3(), -1.25), 2.6, 4.7]], wcw: () => [[behind(() => wcWall(), -1.22), 2.6, 4.7]], basin: () => [[behind(() => basin3(), -1.25), 2.4, 4]],
  shower: v => [[() => showerK(v), v + 0.2, v + 2.2, true]], wmach: () => [[() => { const g = F(); box(g, 1.95, 2.8, 1.95, 0, 1.4, -1.2, mat('white')); const dr = new THREE.Mesh(new THREE.CircleGeometry(0.55, 28), mat(0x9FB3BC)); dr.position.set(0, 1.3, -0.2); g.add(dr); return g; }, 2.2, 4.4]],
  mcab: v => [[() => { const g = F(); box(g, v, 2.3, 0.5, 0, 5, -0.6, mat(0xEDE7DC)); box(g, v - 0.15, 2.1, 0.03, 0, 5, -0.33, M.mir || (M.mir = new THREE.MeshStandardMaterial({ color: 0xCFD8DC, roughness: 0.04, metalness: 0.95 }))); return g; }, v, 1.7]],
  tstore: () => [[() => { const g = F(); box(g, 1.5, 6.5, 1.2, 0, 3.25, -1.15, mat(0xEDE7DC)); box(g, 0.03, 6.1, 0.03, 0, 3.25, -0.54, mat(0x9A9286), false); return g; }, 1.6, 3.7]],
  fcab: v => [[() => foodPlus(v, 'cab'), v + 0.4, 4.5]], fchim: v => [[() => foodPlus(v, 'chim'), v + 0.4, 4.5]],
  fridge: () => [[() => { const g = F(); box(g, 2.5, 6, 2.3, 0, 3, -1.25, mat('white')); box(g, 2.45, 0.03, 0.03, 0, 4.2, -0.09, mat(0x9A9286), false); [3.4, 5].forEach(y => box(g, 0.06, 0.8, 0.08, 1, y, -0.05, mat('steel'), false)); return g; }, 2.7, 4.8]],
  tread: () => [[() => treadK(7.5), 3, 7.5]], cycle: () => [[() => cycleK(5.5), 2.2, 5.5]], weights: () => [[() => weightsK(5), 5, 5]],
  ymat: () => [[() => { const g = F(); box(g, 2.2, 0.04, 6, 0, 0.03, 0, mat(0x5E7A6E), false); return g; }, 4, 8, 'c']],
};
function addTries(k, v, st) { if (/^tvb?$/.test(k) && st === 'tv') return [[() => tvOnlyF(v), v + 0.3, 1]]; const f = ADD_T[k] || (BEDW[k] ? ADD_T.bed : /^din\d$/.test(k) ? ADD_T.din : null); return f ? f(v) : null; }
/* 385: an old plan's furniture choices (bed, wardrobe, study, TV, bar, gym…) move into the catalogue once */
export function furnMig(lay) { if (!lay || lay.use) return; const IS = lay.inside; if (!IS) return; const wasOn = !!(IS.furn && IS.furn.on);
  if ((IS.proom || []).some(q => q && q.use && q.use !== 'none')) { const AD = IS.adds = Object.assign({}, IS.adds), ad = k => { AD[k] = (+AD[k] || 0) + 1; };   /* 387 (owner): a side room's bedroom / storage / pantry → catalogue pieces, so they resize / remove like the rest */
    IS.proom.forEach(q => { if (!q) return; if (q.use === 'bed') { ad({ single: 'bed_s', queen: 'bed_q' }[q.bed] || 'bed_d'); ad('ward'); } else if (q.use === 'store') { ad('rack'); ad('rack'); } else if (q.use === 'pantry') ad('food'); });
    IS.proom = []; IS.furn = Object.assign({}, IS.furn, { on: true }); }
  if (IS.fmig) return; IS.fmig = 1; const f = Object.assign({}, IS.furn, { on: wasOn }); if (Object.keys(IS.adds || {}).length && !(IS.furn && IS.furn.on)) IS.furn = Object.assign({}, IS.furn, { on: true }); if (!f.on) return;
  const AD = IS.adds = Object.assign({}, IS.adds), SZ = IS.asz = Object.assign({}, IS.asz), FP = IS.fpos = Object.assign({}, IS.fpos), Z = IS.fsz || {};
  const add = (k, old, sz) => { const n = +AD[k] || 0, key = 'A_' + k + '-' + n; AD[k] = n + 1; if (sz != null) SZ[key] = sz; if (old && FP[old]) { FP[key] = FP[old]; } };
  const bk = { single: 'bed_s', double: 'bed_d', queen: 'bed_q', king: 'bed_k', bunk: 'bunk' }[f.bed]; if (bk) add(bk, 'bed');
  if (f.ward) add('ward', 'ward', +Z.ward || null); if (f.study) add('desk', 'study', 5); if (f.tv) add('tv', 'tv'); if (f.bar) add('bar', 'bar', +Z.bar || null); if (f.brack) add('brack', 'brack', +Z.brack || null); if (f.food) add('food', 'food', +Z.food || null);
  const gy = f.gym || {}; if (gy.tread) add('tread', 'tread'); if (gy.cycle) add('cycle', 'cycle'); if (gy.weights) add('weights', 'weights'); if (gy.mat) add('ymat', 'mat'); }
function nearSpot(chk, x, z, mx) { const st = r => r <= 0.5 + 1e-6 ? 1 / 24 : r <= 1 + 1e-6 ? 1 / 12 : 0.25; for (let r = 1 / 24; r <= (mx || 6) + 1e-6; r += st(r)) { let best = null; const s = st(r); for (let dx = -r; dx <= r + 1e-6; dx += s) for (let dz = -r; dz <= r + 1e-6; dz += s) { if (Math.max(Math.abs(dx), Math.abs(dz)) < r - 1e-6) continue;   /* 432: inch steps for the first foot — a piece that fits by an inch is found */ const b = chk(x + dx, z + dz); if (b && (!best || Math.hypot(dx, dz) < best.h)) { best = b; best.h = Math.hypot(dx, dz); } } if (best) return best; } return null; }
function furnish(fg, c, lay, L, W, H, style) {
  const S2 = 0.5, G = 0.25, nx = Math.round(L / G), nz = Math.round(W / G), occ = new Uint8Array(nx * nz), dz = new Uint8Array(nx * nz), bay = +(c.bay || 4);   /* 370: dz = walking space in front of the doors — a piece's own walking space may share it */
  const mark = (x0, z0, x1, z1) => { for (let i = Math.max(0, Math.floor(x0 / G)); i < Math.min(nx, Math.ceil(x1 / G)); i++) for (let j = Math.max(0, Math.floor(z0 / G)); j < Math.min(nz, Math.ceil(z1 / G)); j++) occ[j * nx + i] = 1; };
  const markD = (x0, z0, x1, z1) => { for (let i = Math.max(0, Math.floor(x0 / G)); i < Math.min(nx, Math.ceil(x1 / G)); i++) for (let j = Math.max(0, Math.floor(z0 / G)); j < Math.min(nz, Math.ceil(z1 / G)); j++) dz[j * nx + i] = 1; };
  const hit = (Q, x0, z0, x1, z1) => { for (let i = Math.max(0, Math.floor(x0 / G + 1e-6)); i < Math.min(nx, Math.ceil(x1 / G - 1e-6)); i++) for (let j = Math.max(0, Math.floor(z0 / G + 1e-6)); j < Math.min(nz, Math.ceil(z1 / G - 1e-6)); j++) if (Q[j * nx + i]) return true; return false; };
  const free = (x0, z0, x1, z1, b) => { if (x0 < 0.25 || z0 < 0.25 || x1 > L - 0.25 || z1 > W - 0.25) return false; if (hit(occ, x0, z0, x1, z1)) return false; return !hit(dz, ...(b || [x0, z0, x1, z1])); };
  const FOOT = { toilet: [4, 6], wc: [4, 4], pantry: [6, 2], store: [5, 5], pdoor: [3, 0.6], gdoorp: [3, 0.6] };
  for (const p of lay.places || []) {   // rooms, partitions (with room to walk past) and doors in them
    const it = (c.items || []).find(x => x.key === p.key); if (!it) continue;
    if (it.unit === 'rft') { const len = +p.len || 1; if (p.rot === 90) mark(p.x - 1, p.y, p.x + 1.2, p.y + len); else mark(p.x, p.y - 1, p.x + len, p.y + 1.2); continue; }
    const f0 = FOOT[p.key] || [3, 3], f = [+p.w || f0[0], +p.d || f0[1]], w = p.rot === 90 ? f[1] : f[0], d = p.rot === 90 ? f[0] : f[1];   /* 364: rooms keep their own size */
    if (p.key === 'pdoor' || p.key === 'gdoorp') mark(p.x - 3, p.y - 3, p.x + w + 3, p.y + d + 3); else mark(p.x - 0.4, p.y - 0.4, p.x + w + 0.4, p.y + d + 0.4);
  }
  for (const side of SIDES) {   // keep the way in clear in front of every door
    const ks = (lay.walls || {})[side] || [];
    for (let i = 0; i < ks.length; i++) { const b = bayOf(c, ks[i]); if (!b || !b.door) continue; const a = i * bay - 0.5, e = (i + spanOf(c, ks[i])) * bay + 0.5;
      if (side === 'front') markD(a, W - 3.5, e, W); else if (side === 'back') markD(a, 0, e, 3.5); else if (side === 'right') markD(L - 3.5, W - e, L, W - a); else markD(0, W - e, 3.5, W - a); }   /* 370: 3′ 6″ clear inside a door */
    for (const [a0, e0] of opDoors(lay, side)) { const a = a0 - 0.5, e = e0 + 0.5; if (side === 'front') markD(a, W - 3.5, e, W); else if (side === 'back') markD(a, 0, e, 3.5); else if (side === 'right') markD(L - 3.5, W - e, L, W - a); else markD(0, W - e, 3.5, W - a); }   /* 520 */
  }
  for (const x of extSides(lay, L, W)) for (const [a0, e0] of opDoors(lay, x.id)) { const sfx = sideFrame('cut', L, W, x), P4 = [sfx.at(a0 - 0.5, 0), sfx.at(e0 + 0.5, 0), sfx.at(a0 - 0.5, -3.5), sfx.at(e0 + 0.5, -3.5)], xs = P4.map(q => q[0]), zs = P4.map(q => q[1]); markD(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)); }   /* 532 */
  let fx = 0, fz = 0, fn = 0; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if (!occ[j * nx + i]) { fx += i; fz += j; fn++; }
  const cx = fn ? (fx / fn + 0.5) * G : L / 2, cz = fn ? (fz / fn + 0.5) * G : W / 2, A = fn * G * G;
  const put = (mk, w, d, x0, z0, ry) => { const o = mk(); o.position.set(x0, 0, z0); o.rotation.y = ry; o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); fg.add(o); o.updateMatrixWorld(true); const wb = new THREE.Box3().setFromObject(o), wp = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld), qx = wp.x - o.position.x, qz = wp.z - o.position.z, bdy = isFinite(wb.min.x) ? [+(wb.min.x - qx).toFixed(3), +(wb.min.z - qz).toFixed(3), +(wb.max.x - qx).toFixed(3), +(wb.max.z - qz).toFixed(3)] : null; return bdy; };   /* 396: the piece's own box (no walking space) for the 2D */
  const ROT = { back: 0, front: Math.PI, left: Math.PI / 2, right: -Math.PI / 2 };
  const solidAt = (side, z0, z1) => {   /* 370: is this stretch of the wall solid (no glass, door or window)? z0..z1 along the wall in the door-marking frame */
    if (opHit(lay, side, z0, z1)) return false; const ks = (lay.walls || {})[side] || []; for (let i = Math.max(0, Math.floor(z0 / bay)); i < Math.min(ks.length, Math.ceil(z1 / bay)); i++) { let j = i; while (j > 0 && ks[j] === '-') j--; const k = ks[j], b = bayOf(c, k); if (!b || b.glass || b.door || /window|vent|open|cutx/.test(k)) return false; } return true; };
  const bodyR = (side, X0, Z0, X1, Z1, sf, bw, cx0, cz0) => { const r = side === 'back' ? [X0, Z0, X1, Z1 - sf] : side === 'front' ? [X0, Z0 + sf, X1, Z1] : side === 'left' ? [X0, Z0, X1 - sf, Z1] : side === 'right' ? [X0 + sf, Z0, X1, Z1] : [X0, Z0, X1, Z1];   /* 370: the piece itself (its walkway left out) */
    if (bw && side) { if (side === 'back' || side === 'front') { const m = cx0 != null ? cx0 : (X0 + X1) / 2, h = Math.min(bw, X1 - X0) / 2; r[0] = m - h; r[2] = m + h; } else { const m = cz0 != null ? cz0 : (Z0 + Z1) / 2, h = Math.min(bw, Z1 - Z0) / 2; r[1] = m - h; r[3] = m + h; } } return r; };
  const find = (w, d, where0, soft = 0, bw = 0, all = null) => {
      let best = null; const sol = /!$/.test(where0 || ''), where = String(where0 || '').replace('!', '');
      if (where === 'centre') {
        for (let x = w / 2; x <= L - w / 2; x += S2) for (let z = d / 2; z <= W - d / 2; z += S2) { if (!free(x - w / 2 - 0.9, z - d / 2 - 0.9, x + w / 2 + 0.9, z + d / 2 + 0.9)) continue; const s = Math.hypot(x - cx, z - cz); if (!best || s < best.s) best = { x, z, ry: 0, s, w, d }; }
      } else {
        for (const side of ['back', 'left', 'right', 'front']) {
          const along = side === 'back' || side === 'front', len = along ? L : W, fw = w, fd = d;
          const hw = (bw ? Math.min(fw, bw) : fw) / 2;   /* 370: with a body width the walkway may stop at a side wall (a single bed in a corner) */
          for (let u = hw + 0.3; u <= len - hw - 0.3; u += S2) {
            const x = along ? u : side === 'left' ? 0.3 + fd / 2 : L - 0.3 - fd / 2, z = along ? (side === 'back' ? 0.3 + fd / 2 : W - 0.3 - fd / 2) : u;
            const ww = along ? fw : fd, dd = along ? fd : fw, X0 = Math.max(0.3, x - ww / 2), Z0 = Math.max(0.3, z - dd / 2), X1 = Math.min(L - 0.3, x + ww / 2), Z1 = Math.min(W - 0.3, z + dd / 2), sf = Math.min(soft, fd - 0.5);
            const body = bodyR(side, X0, Z0, X1, Z1, sf, bw, x, z); if (!free(X0, Z0, X1, Z1, body)) continue;
            if (sol && !(along ? solidAt(side, u - hw, u + hw) : solidAt(side, W - u - hw, W - u + hw))) continue;
            const s = (where === 'corner' ? Math.min(u, len - u) : Math.abs(u - len / 2)) + (side === 'back' ? 0 : side === 'front' ? 6 : 3);
            const cd = { x, z, ry: ROT[side], s, w: ww, d: dd, body, r: [X0, Z0, X1, Z1], side }; if (all) all.push(cd); if (!best || s < best.s) best = cd;
          }
        }
      }
      return best;
  };
  if (lay.inside && lay.inside.staff) staffRoom(fg, lay, W, mark);
  { const RM = roomsOf(c, lay, L, W); if (RM.rooms.length > 1 && RM.nx === nx && RM.nz === nz) { const keep = RM.rooms[0].i; for (let k = 0; k < occ.length; k++) if (RM.id[k] !== keep) occ[k] = 1; } }   /* 380: other rooms get their own furniture (roomFurn) */
  const SIDE = {}; SIDE[0] = 'back'; SIDE[Math.PI] = 'front'; SIDE[Math.PI / 2] = 'left'; SIDE[-Math.PI / 2] = 'right'; const got = {};
  if (style === 'custom') { FURN.length = 0; MISS.length = 0; }
  const FP = (lay.inside && lay.inside.fpos) || {}, LIST = style === 'custom' ? custSet(lay) : (SETS[style] || SETS.lounge)(A), occ0 = occ.slice(), dz0 = dz.slice();
  const run = (alt) => {   /* 370: one try at the whole layout; alt = which spot the first piece takes (the rest follow) */
    occ.set(occ0); dz.set(dz0); const P = [], M = []; let first = true;
    for (const [mk0, w0, d0, where0, n, alts, tag, key, soft0, bw0] of LIST) {
      for (let k = 0; k < n; k++) {
        let mk = mk0, best = null; const fp = key && FP[key]; if (fp && fp.park) continue;   /* 398 */   /* 368: a piece moved on the 2D layout stays there when it fits */
        if (fp && isFinite(+fp.x)) { const ry = +fp.ry || 0, sw = Math.abs(Math.sin(ry)) > 0.5, ww = sw ? d0 : w0, dd = sw ? w0 : d0; const sd9 = SIDE[Object.keys(SIDE).map(Number).find(r => Math.abs(Math.atan2(Math.sin(r - ry), Math.cos(r - ry))) < 0.1)];
          const chk = (px, pz) => { const X0 = Math.max(0.3, px - ww / 2), Z0 = Math.max(0.3, pz - dd / 2), X1 = Math.min(L - 0.3, px + ww / 2), Z1 = Math.min(W - 0.3, pz + dd / 2), bd = bodyR(sd9, X0, Z0, X1, Z1, Math.min(soft0 || 0, (sw ? ww : dd) - 0.5), bw0 || 0, px, pz); return bd[0] >= 0.29 && bd[1] >= 0.29 && bd[2] <= L - 0.29 && bd[3] <= W - 0.29 && free(X0, Z0, X1, Z1, bd) ? { x: px, z: pz, ry, w: ww, d: dd, body: bd, r: [X0, Z0, X1, Z1] } : null; };
          best = chk(+fp.x, +fp.z); if (!best && fp.near) best = nearSpot(chk, +fp.x, +fp.z); }   /* 385: a piece turned on the 2D slides to the nearest spot where it fits that way round */
        if (!best && first && alt > 0 && style === 'custom') { const cs = []; find(w0, d0, where0, soft0 || 0, bw0 || 0, cs); cs.sort((a, b) => a.s - b.s); const div = []; for (const q of cs) if (!div.some(o => o.side === q.side && Math.hypot(o.x - q.x, o.z - q.z) < 2)) div.push(q); best = div[alt] || null; if (!best) return null; }
        if (!best) best = find(w0, d0, where0, soft0 || 0, bw0 || 0);
        for (const [m2, w2, d2, wh2, sf2, bw2] of (k === 0 && !best ? alts || [] : [])) { best = find(w2, d2, wh2 || where0, sf2 != null ? sf2 : soft0 || 0, bw2 || 0); if (best) { mk = m2; break; } }
        if (!fp) first = false;
        if (!best) { if (style === 'custom' && key && !M.includes(key)) M.push(key); break; }
        P.push([mk, best, tag, key]); if (style === 'custom' && best.body) { const bb = best.body; mark(bb[0] - 0.2, bb[1] - 0.2, bb[2] + 0.2, bb[3] + 0.2); markD(...(best.r || [best.x - best.w / 2, best.z - best.d / 2, best.x + best.w / 2, best.z + best.d / 2])); } else mark(best.x - best.w / 2 - 0.4, best.z - best.d / 2 - 0.4, best.x + best.w / 2 + 0.4, best.z + best.d / 2 + 0.4);
      }
    }
    return { P, M };
  };
  let plan = run(0);
  if (style === 'custom' && plan.M.length) for (let a = 1; a <= 8; a++) { const t = run(a); if (!t) break; if (t.M.length < plan.M.length) plan = t; if (!plan.M.length) break; }   /* something left out → try the first piece elsewhere */
  for (const [mk, best, tag, key] of plan.P) { const bdy9 = put(mk, best.w, best.d, best.x, best.z, best.ry); if (tag) got[tag] = SIDE[best.ry]; if (style === 'custom' && key) FURN.push({ key, x: best.x, z: best.z, w: best.w, d: best.d, ry: best.ry, r: best.r || null, body: bdy9 }); }
  if (style === 'custom') MISS.push(...plan.M);
  return got;
}
// 364 (owner): the customer's own furniture, set to standard clearances — bed 2 ft each side (side stools + lamps there) and 2′ 6″ at its foot, wardrobe 3 ft clear in front, desk 2′ 6″ for the chair, TV unit on its own wall
function bedK(bw, stools, D) { const g = F(), z0 = -D / 2;   /* 439: upholstered bed — low wooden base, rounded mattress, folded duvet, soft pillows, padded headboard */
  rb(g, bw + 0.3, 0.75, 6.65, 0, 0.55, z0 + 3.62, mat('oak'), 0.06); box(g, bw + 0.1, 0.2, 6.4, 0, 0.1, z0 + 3.65, mat('blk'));
  rb(g, bw, 0.72, 6.3, 0, 1.28, z0 + 3.7, mat('linen'), 0.16); rb(g, bw + 0.12, 0.2, 3.6, 0, 1.68, z0 + 5.05, mat('fab2'), 0.09); rb(g, bw + 0.14, 0.24, 0.55, 0, 1.73, z0 + 3.3, mat('fab2'), 0.11);
  const np = bw >= 4.5 ? 2 : 1; for (let i = 0; i < np; i++) { const pw = np > 1 ? bw / 2 - 0.25 : bw - 0.7, q = rb(g, pw, 0.5, 1.05, np > 1 ? (i ? 1 : -1) * bw / 4 : 0, 1.85, z0 + 1.05, mat('linen'), 0.22); q.rotation.x = -0.22; }
  rb(g, bw + 0.6, 3.5, 0.45, 0, 1.75, z0 + 0.22, mat('fab'), 0.14); const nb = Math.max(2, Math.round(bw / 1.5)); for (let i = 0; i < nb; i++) rb(g, (bw + 0.5) / nb - 0.06, 2.0, 0.14, -(bw + 0.5) / 2 + (bw + 0.5) / nb * (i + 0.5), 2.35, z0 + 0.5, mat('fab'), 0.06);
  if (stools) [-1, 1].forEach(sg => { const x = sg * (bw / 2 + 1.0); box(g, 1.4, 1.8, 1.4, x, 0.9, z0 + 0.9, mat('oak')); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.6, 16), mat('lamp')); l.position.set(x, 2.3, z0 + 0.9); g.add(l); lampLt(g, x, 2.5, z0 + 1.2); box(g, 0.06, 0.5, 0.06, x, 1.95, z0 + 0.9, mat('blk')); });
  return g; }
function tvK(D) { const g = F(), z0 = -D / 2; box(g, 6, 1.5, 1.4, 0, 0.95, z0 + 0.7, mat('oak')); box(g, 5.8, 0.06, 1.3, 0, 1.72, z0 + 0.7, mat('desk')); box(g, 4.4, 2.5, 0.12, 0, 4.0, z0 + 0.08, mat('screen')); return g; }
function custSet(lay) { if (!lay.use) return [];   /* 385: a cabin's furniture is the catalogue (roomFurn); pods keep their own set */
  const f = (lay.inside && lay.inside.furn) || {}, Z = (lay.inside && lay.inside.fsz) || {}, out = [], BW = { single: 3, double: 4.5, queen: 5, king: 6 };   /* 370: TV, wardrobe, bed head, bottle rack go on a solid wall ('wall!'); sizes from the 2D (fsz) */
  const zl = (k, d, ok) => { const v = +Z[k]; return ok.includes(v) ? v : d; };
  if (f.bed === 'bunk') out.push([() => bunkK(7), 3.4 + 1, 7 + 2.5, 'corner!', 1, [[() => bunkK(7), 3.4 + 1, 7 + 2.5, 'wall', 2.5, 3.6], [() => bunkK(7), 3.4, 7, 'corner']], 'bed', 'bed', 2.5, 3.6]);   /* 367: staff room pod */
  else if (BW[f.bed]) { const bw = BW[f.bed], st = f.stools !== false, D = 6.6 + 0.35 + 2.5, Wd = bw + (st ? 4 : 3);   /* 370: no side stools → 1′ 6″ each side */ out.push([() => bedK(bw, st, D), Wd, D, bw <= 3 ? 'corner!' : 'wall!', 1, [[() => bedK(bw, st, D), Wd, D, 'wall', 2.5, bw + (st ? 2.9 : 0.4)], [() => bedK(bw, false, 8.95), bw + 3, 8.95, 'wall!'], [() => bedK(bw, false, 8.95), bw + 3, 8.95, 'wall'], [() => bedK(bw, false, 8.95), bw + 3, 8.95, 'centre']].concat(bw <= 3 ? [[() => bedK(bw, false, 6.95), bw + 0.4, 6.95, 'corner', 0]] : []), 'bed', 'bed', 2.5, bw + (st ? 2.9 : 0.4)]); }   /* tight room: 1′ 6″ sides, 2 ft foot, no stools */
  if (f.ward) { const ww = zl('ward', 4, [3, 4, 6]); out.push([() => { const g = F(); at(g, wardrobe(ww), 0, -2.5); return g; }, ww, 5, 'wall!', 1, ww > 3 ? [[() => { const g = F(); at(g, wardrobe(3), 0, -2.5); return g; }, 3, 5, 'wall!']] : null, null, 'ward', 3]); }
  if (f.tv) out.push([() => tvK(4), 6.4, 4, 'wall!', 1, null, 'tv', 'tv', 2.5]);
  if (f.study) out.push([deskSet, 5, 4.4, 'wall', 1, null, null, 'study', 1.2]);
  const gy = f.gym || {};   /* 365: gym corner — treadmill / cycle facing a wall, weights + bench, yoga mat */
  if (gy.tread) out.push([() => treadK(5.5), 3, 5.5 + 2, 'wall', 1, null, 'gym', 'tread', 2]);
  if (gy.cycle) out.push([() => cycleK(4.5), 2.2, 4.5 + 1, 'wall', 1, null, 'gym', 'cycle']);
  if (gy.weights) out.push([() => weightsK(5), 5, 5, 'wall', 1, null, 'gym', 'weights']);
  if (gy.mat) out.push([() => { const g = F(); box(g, 2.2, 0.04, 6, 0, 0.03, 0, mat(0x5E7A6E), false); return g; }, 4, 8, 'centre', 1, null, null, 'mat']);
  if (f.bar) { const bl = zl('bar', 6, [4.5, 6, 8]); out.push([() => barIn(bl, 5), bl + 0.4, 5, 'wall!', 1, [[() => barIn(bl, 5), bl + 0.4, 5, 'wall'], [() => barIn(4.5, 5), 4.9, 5]], null, 'bar', 1.4]); }   /* 368 (owner): bar counter + stools, bottle rack, food counter inside */
  if (f.brack) { const rl = zl('brack', 4, [3, 4, 6]); out.push([() => brackK(rl), rl + 0.4, 3, 'wall!', 1, [[() => brackK(3), 3.4, 3, 'wall!']], null, 'brack', 2]); }
  if (f.food) { const fl = zl('food', 6, [4, 6, 8]); out.push([() => foodK(fl), fl + 0.4, 4.5, 'wall!', 1, [[() => foodK(fl), fl + 0.4, 4.5, 'wall'], [() => foodK(4), 4.4, 4.5]], null, 'food', 2.4]); }
  return out; }
function barIn(L, D) { const g = F(), z0 = -D / 2, W8 = walnutM();   /* 506: bar counter 3′ 6″ — fluted walnut front, marble top over the stools, LED under its lip, brass foot rail, padded stools with backs; back (−z) = the bartender's side */
  box(g, L - 0.2, 0.3, 1.5, 0, 0.15, z0 + 0.95, mat(0x1E1E1E)); box(g, L, 3.05, 1.7, 0, 1.82, z0 + 0.95, W8);
  for (let i = 0, n = Math.floor((L - 0.1) / 0.2); i < n; i++) { const c = cyl(g, 0.07, 0.07, 2.95, -L / 2 + 0.15 + i * 0.2, 1.82, z0 + 1.8, W8, 8); c.castShadow = false; }
  box(g, L - 0.1, 0.05, 0.05, 0, 0.42, z0 + 1.86, brassM()); rb(g, L + 0.35, 0.14, 2.35, 0, 3.42, z0 + 1.1, marbleM(), 0.05); box(g, L, 0.03, 0.05, 0, 3.32, z0 + 2.1, ledM(), false);
  box(g, L - 0.4, 0.06, 0.9, 0, 2.6, z0 + 0.5, W8);   // bartender's shelf under the top
  const rl = cyl(g, 0.045, 0.045, L - 0.3, 0, 0.62, z0 + 2.35, brassM(), 10); rl.rotation.z = Math.PI / 2; [-1, 1].forEach(sg => box(g, 0.05, 0.05, 0.6, sg * (L / 2 - 0.3), 0.62, z0 + 2.08, brassM()));
  const n = Math.max(2, Math.floor(L / 2)); for (let i = 0; i < n; i++) at(g, barStool(), -L / 2 + (i + 0.5) * L / n, z0 + 3.05);
  return g; }
/* 506 (owner: "bottle rack bookshelf jaisi — niche bar height buffet counter, upar rack, bar ke piche wali wall pe"): one unit on the wall — a 3′ 6″ walnut buffet with fluted doors + marble top, above it a backlit bottle display: glass shelves with LED, bottles, wine glasses hanging under the lowest shelf, wine cells either side */
function brackK(L) { const g = F(), z0 = -3 / 2, W8 = walnutM(), BT = [0x2F5A3A, 0x6E2B22, 0xC9A66B, 0x1F3B2E, 0x8A5A2B, 0xD9E4E6];
  box(g, L - 0.2, 0.3, 1.5, 0, 0.15, z0 + 0.85, mat(0x1E1E1E)); box(g, L, 3.2, 1.7, 0, 1.9, z0 + 0.85, W8); const nd = Math.max(2, Math.round(L / 1.5)), dw = L / nd;
  for (let i = 0; i < nd; i++) { const cx = -L / 2 + dw * (i + 0.5); for (let k = 0, nf = Math.floor((dw - 0.2) / 0.16); k < nf; k++) box(g, 0.05, 2.85, 0.03, cx - (nf - 1) * 0.08 + k * 0.16, 1.9, z0 + 1.715, mat(0x4A2F1F), false); box(g, 0.03, 2.95, 0.035, cx - dw / 2, 1.9, z0 + 1.72, mat(0x2A1A10), false); box(g, 0.04, 0.7, 0.06, cx + (i % 2 ? -1 : 1) * (dw / 2 - 0.15), 2.1, z0 + 1.76, brassM(), false); }
  rb(g, L + 0.1, 0.13, 1.85, 0, 3.565, z0 + 0.9, marbleM(), 0.04);
  const y0 = 3.65, y1 = 7.8, dp = 1.05, cw = L >= 3.9 ? 0.85 : 0, xin = L / 2 - 0.1 - cw;   /* upper display */
  box(g, L - 0.2, y1 - y0, 0.06, 0, (y0 + y1) / 2, z0 + 0.04, glowM(), false);   // backlit panel
  [-1, 1].forEach(sg => box(g, 0.1, y1 - y0, dp, sg * (L / 2 - 0.05), (y0 + y1) / 2, z0 + dp / 2, W8)); box(g, L, 0.25, dp + 0.1, 0, y1 + 0.12, z0 + (dp + 0.1) / 2, W8); box(g, L - 0.3, 0.03, 0.05, 0, y1 - 0.02, z0 + dp - 0.1, ledM(), false);
  if (cw) [-1, 1].forEach(sg => { const cx = sg * (L / 2 - 0.1 - cw / 2); box(g, 0.08, y1 - y0, dp, cx - sg * cw / 2, (y0 + y1) / 2, z0 + dp / 2, W8);   /* wine cells: diamond lattice, bottles lying */
    for (let y = y0 + 0.45; y < y1 - 0.3; y += 0.55) { [-1, 1].forEach(t => { const b = box(g, 0.04, Math.hypot(cw, 0.55) + 0.02, dp - 0.1, cx, y, z0 + dp / 2, W8, false); b.rotation.z = t * Math.atan2(cw, 0.55); });
      const bt = cyl(g, 0.1, 0.1, 0.8, cx, y + 0.27, z0 + 0.55, mat(BT[Math.round(y * 3) % 4]), 10); bt.rotation.x = Math.PI / 2; } });
  const ys = [y0 + 1.35, y0 + 2.65]; ys.forEach((y, r) => { box(g, xin * 2, 0.04, dp - 0.08, 0, y, z0 + dp / 2, mat('glass'), false); box(g, xin * 2 - 0.1, 0.02, 0.04, 0, y - 0.04, z0 + dp - 0.12, ledM(), false);
    const nb = Math.max(2, Math.floor((xin * 2 - 0.3) / 0.42)); for (let i = 0; i < nb; i++) bottle(g, -xin + 0.25 + i * (xin * 2 - 0.5) / Math.max(1, nb - 1), y + 0.02, z0 + 0.45 + (i % 2) * 0.15, BT[(i * 2 + r) % 6], i + r); });
  for (let i = 0, ng = Math.max(3, Math.floor((xin * 2 - 0.3) / 0.32)); i < ng; i++) { const gx = -xin + 0.2 + i * (xin * 2 - 0.4) / Math.max(1, ng - 1), gm = mat('glass');   /* stemware hanging under the lowest shelf */
    cyl(g, 0.012, 0.012, 0.25, gx, ys[0] - 0.17, z0 + 0.55, gm, 6); const bw = cyl(g, 0.12, 0.03, 0.28, gx, ys[0] - 0.43, z0 + 0.55, gm, 12); bw.rotation.x = Math.PI; cyl(g, 0.08, 0.08, 0.01, gx, ys[0] - 0.05, z0 + 0.55, gm, 10); }
  for (let i = 0; i < 2; i++) bottle(g, -L / 2 + 0.45 + i * 0.32, 3.63, z0 + 1.35, BT[i + 1], i); box(g, 0.9, 0.05, 0.5, L / 2 - 0.65, 3.66, z0 + 1.35, brassM()); for (let i = 0; i < 2; i++) { const gx = L / 2 - 0.85 + i * 0.4; cyl(g, 0.1, 0.07, 0.3, gx, 3.84, z0 + 1.35, mat('glass'), 12); }
  return g; }
function foodK(L) { const g = F(), z0 = -4.5 / 2, C8 = mat(0xE9E3D8), T8 = mat(0x3A3A3A);   /* food counter: cabinets + granite top, 2′ 10″ */
  box(g, L, 0.3, 1.8, 0, 0.15, z0 + 1, mat(0x2B2B2B)); box(g, L, 2.5, 2, 0, 1.55, z0 + 1, C8); box(g, L + 0.1, 0.12, 2.1, 0, 2.86, z0 + 1.05, T8);
  for (let i = 1; i < Math.round(L / 2); i++) box(g, 0.02, 2.3, 0.02, -L / 2 + i * 2, 1.55, z0 + 2.01, mat(0x9A9286), false);
  return g; }
function treadK(D) { const g = F(), z0 = -D / 2; box(g, 2.6, 0.5, 5.6, 0, 0.3, z0 + 3, mat(0x2B2B2B)); box(g, 1.8, 0.04, 4.6, 0, 0.57, z0 + 3.1, mat(0x161616)); [-1, 1].forEach(s => box(g, 0.12, 3.6, 0.12, s * 1.15, 2.1, z0 + 0.6, mat(0x3A3A3A))); box(g, 2.5, 0.7, 0.5, 0, 4, z0 + 0.6, mat(0x2B2B2B)); box(g, 1.2, 0.5, 0.05, 0, 4.1, z0 + 0.86, mat('screen')); return g; }
function cycleK(D) { const g = F(), z0 = -D / 2; box(g, 1.2, 0.2, 3.6, 0, 0.1, z0 + 2, mat(0x2B2B2B)); box(g, 0.3, 2.6, 0.3, 0, 1.5, z0 + 3, mat(0x3A3A3A)); box(g, 0.9, 0.2, 1.2, 0, 2.9, z0 + 3.1, mat(0x161616)); box(g, 0.25, 3.4, 0.25, 0, 1.8, z0 + 1, mat(0x3A3A3A)); box(g, 1.6, 0.12, 0.15, 0, 3.5, z0 + 0.9, mat(0x2B2B2B)); const fw = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.25, 24), mat(0x555555)); fw.rotation.z = Math.PI / 2; fw.position.set(0, 1, z0 + 1.6); g.add(fw); return g; }
function weightsK(D) { const g = F(), z0 = -D / 2; box(g, 4, 0.15, 1.2, 0, 1.5, z0 + 0.7, mat(0x2B2B2B)); box(g, 4, 0.15, 1.2, 0, 2.6, z0 + 0.7, mat(0x2B2B2B)); [-1.9, 1.9].forEach(x => box(g, 0.15, 3, 0.15, x, 1.5, z0 + 0.7, mat(0x3A3A3A)));
  for (let i = 0; i < 6; i++) { const db = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.7, 12), mat(0x1E1E1E)); db.rotation.z = Math.PI / 2; db.position.set(-1.5 + i * 0.6, 1.75, z0 + 0.7); g.add(db); }
  box(g, 1.2, 0.4, 4, 0, 1.4, z0 + 3.2, mat(0x2B2B2B)); box(g, 0.2, 1.2, 0.2, 0, 0.6, z0 + 2, mat(0x3A3A3A)); box(g, 0.2, 1.2, 0.2, 0, 0.6, z0 + 4.4, mat(0x3A3A3A)); return g; }
function bunkK(D) { const g = F(), z0 = -D / 2, W2 = 3.2, M2 = mat('oak');   /* 366: bunk bed for the staff room */
  [[-1, 0.15], [1, 0.15], [-1, 6.55], [1, 6.55]].forEach(([sx, zz]) => box(g, 0.25, 6, 0.25, sx * W2 / 2, 3, z0 + zz, M2));
  [1.1, 4.4].forEach(y => { box(g, W2, 0.3, 6.5, 0, y, z0 + 3.35, M2); box(g, W2 - 0.2, 0.55, 6.2, 0, y + 0.42, z0 + 3.4, mat('linen')); box(g, W2 - 0.6, 0.35, 1, 0, y + 0.85, z0 + 0.8, mat('linen')); });
  box(g, W2, 0.6, 0.12, 0, 5.4, z0 + 6.6, M2); for (let k = 0; k < 4; k++) box(g, 0.9, 0.1, 0.12, W2 / 2 - 0.55, 1.6 + k * 0.8, z0 + 6.68, M2); return g; }
function staffRoom(fg, lay, W, mark) {   /* 365: the staff room = the strip behind its partition — a single bed + a small wardrobe, kept out of the main layout */
  const p = (lay.places || []).find(q => q._staff && q.rot === 90); if (!p) return; const x0 = p.x + 0.2, x1 = (+lay.L) - 0.3, w = x1 - x0; if (w < 4) return; mark(p.x - 0.5, 0, +lay.L, W);
  const bunk = lay.inside.sbed === 'bunk', b = bunk ? bunkK(7) : bedK(3, false, 7), bw = 3.4; b.position.set(Math.min(x1 - bw / 2 - 0.2, x0 + bw / 2 + 0.3), 0, 0.3 + 3.5); fg.add(b);
  if (w >= 6.5) { const wd = F(); box(wd, 3, 7, 2, 0, 3.5, 0, mat('oak')); box(wd, 0.05, 6.6, 0.05, 0, 3.5, 1.02, mat('blk')); wd.position.set(x1 - 1.6, 0, Math.max(5, W - 6)); wd.rotation.y = -Math.PI / 2; fg.add(wd); } }

// ---- sky, day / evening
function sky(top, bottom) { const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256; const x = cv.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, top); gr.addColorStop(0.62, bottom); gr.addColorStop(1, bottom); x.fillStyle = gr; x.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }
function setNight(md) {   // 420: md = false (day) | true (night) | 'eve' (evening: sunset sky, the lights on)
  const on = !!md, eve = md === 'eve'; R.md = md; R.night = on; const S0 = R.scene; eveOff(R); if (R.envDay) S0.environment = R.envDay; if (R.fog0) S0.fog = R.fog0;
  S0.background = on ? R.skyN : R.skyD; S0.fog.color.set(on ? 0x2E3852 : 0xEFEDE6);
  nightLights(R.hemi, R.sun, on, { hemi: 1.1, sun: 2.2, sunC: 0xFFF4E0, gnd: 0xB8AE9C }); S0.environmentIntensity = on ? 0.16 : (R.envDay ? 0.7 : 0.45);   /* 375: the planner's night (moon, dim blue sky, Neutral tone mapping) */
  mat('light').emissiveIntensity = on ? 5 : 1.6; mat('lamp').emissiveIntensity = on ? 4 : 0.6; nightTone(R.renderer, on, 1.05); fxNight(R, on); R.dirty = true;
  if (eve) { const cx = (R.L || 12) / 2, cz = (R.W || 10) / 2; R.sun.position.set(cx + 40, 60, cz + 30); eveOn(R, { x: cx, y: 0, z: cz }, -0.85, 'auto', true); mat('light').emissiveIntensity = 3.5; mat('lamp').emissiveIntensity = 2.8; } else if (R.sunDay) R.sun.position.copy(R.sunDay);
  const n = R.group && R.group.getObjectByName('night'); if (n) n.visible = on && R.view !== 'top';
  if (R.group) R.group.traverse(o => { if (o.userData && o.userData.lampPt) o.visible = on; });
}

function ensure(el) {
  if (!R) {
    const renderer = new THREE.WebGLRenderer({ antialias: !LITE, alpha: false, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, LITE ? 1.5 : 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xEFEDE6, 140, 300);
    try { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.45; } catch (e) { /* no environment: plain lights only */ }
    skyEnv(renderer, tx => { if (!R) return; R.envDay = tx; scene.environment = tx; if (!R.night) scene.environmentIntensity = 0.7; R.dirty = true; });   /* 375: a real sky in glass / metal */
    const hemi = new THREE.HemisphereLight(0xFFFFFF, 0xB8AE9C, 1.1); scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xFFF4E0, 2.2); sun.position.set(40, 60, 50); sun.castShadow = true; sun.shadow.mapSize.set(LITE ? 1024 : 2048, LITE ? 1024 : 2048); sun.shadow.bias = -0.0004;
    Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 200 }); scene.add(sun); scene.add(sun.target);
    const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 1000), ortho = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 1000);
    const controls = new OrbitControls(cam, renderer.domElement); snappy(controls); controls.maxPolarAngle = Math.PI * 0.49; controls.addEventListener('change', () => { if (R && R.active === cam && cam.position.y < 1) cam.position.y = 1; });   // 266: look up from below, never under the floor
    renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:none;border-radius:16px';
    R = { renderer, scene, cam, ortho, controls, sun, hemi, key: '', view: '', group: null, skyD: sky('#BFD8EA', '#F1EEE7'), skyN: sky('#1A2740', '#46506E'), night: false, md: false, sunDay: sun.position.clone(), fog0: scene.fog }; R.skOn = () => { try { return !!(window.__skEff && window.__skCab && window.__skCab(R.renderer.domElement)); } catch (e) { return false; } };   /* 589: 3D sketch inside the planner */
    scene.background = R.skyD;
    const loop = () => { R.raf = requestAnimationFrame(loop); if (!R.el || !R.el.isConnected || R.el.offsetParent === null) return; const mv = R.controls.update() || R.pd; keepNear(); under(); dressTick(R, R.group); fxRender(R, R.scene, R.active || R.cam, mv); };   /* 375: surface detail, AO when still, bloom at night (desktop) */
    loop();
    window.addEventListener('resize', () => R.el && size());
    const cv = renderer.domElement; fxInit(R);
    cv.addEventListener('pointerdown', () => { R.pd = true; }); window.addEventListener('pointerup', () => { R.pd = false; R.dirty = true; });
    cv.addEventListener('pointerdown', pDown, true); cv.addEventListener('pointermove', pMove); cv.addEventListener('pointerup', pUp); cv.addEventListener('pointercancel', () => { if (R.sdrag) { R.sdrag.obj.position.set(0, 0, 0); R.sdrag = null; R.controls.enabled = R.ctlOn; } if (R.cdrag) { R.cdrag = null; R.controls.enabled = R.ctlOn; R.key = ''; } if (R.drag) { R.drag.obj.position.set(0, 0, 0); R.drag = null; R.controls.enabled = R.ctlOn; } });
  }
  if (R.el !== el) { R.el = el; el.innerHTML = ''; el.appendChild(R.renderer.domElement); }
  size();
}
function buttons() {   // ✋ move mode: one finger / left drag moves the model, right drag turns it
  const C = R.controls, p = !!R.pan
  C.mouseButtons = { LEFT: p ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: p ? THREE.MOUSE.ROTATE : THREE.MOUSE.PAN }
  C.touches = { ONE: p ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN }
}
function keepNear() {   // the model can be moved, but never lost: the point it turns around stays near the cabin
  if (!R.group || R.active !== R.cam || !['3d', 'cut', '360'].includes(R.view)) return
  const t = R.controls.target, m = Math.max(R.L, R.W) * 0.6 + 4 + (R.ts ? Math.max(R.ts.pw, R.ts.pd) : 0), x = Math.min(R.L + m, Math.max(-m, t.x)), y = Math.min(R.H * 1.6, Math.max(-R.H * 0.8, t.y)), z = Math.min(R.W + m, Math.max(-m, t.z))
  if (x !== t.x || y !== t.y || z !== t.z) { const dx = x - t.x, dy = y - t.y, dz = z - t.z; t.set(x, y, z); R.cam.position.x += dx; R.cam.position.y += dy; R.cam.position.z += dz }
}
function under() {   // orbiting below the floor: the ground, deck and floor fade out so the ceiling / false ceiling is seen from under
  if (!R.group) return; const b = (R.active || R.cam) === R.cam && R.view !== 'inside' && R.cam.position.y < -0.2
  if (b === R.below) return; R.below = b
  const st = R.group.getObjectByName('site'); if (st) st.visible = !b && !(['top', 'front', 'right', 'back', 'left'].includes(R.view) && !(R.ts && R.view === 'top'))
  R.group.traverse(o => { if (o.userData && o.userData.under) o.visible = !b })
}
function size() { const w = R.el.clientWidth || 360, h = R.el.clientHeight || 220; R.renderer.setSize(w, h, false); fxSize(R, w, h); R.dirty = true; R.cam.aspect = w / h; R.cam.updateProjectionMatrix(); fitOrtho(); }
function fitOrtho() {
  if (!R.group) return; const a = (R.el.clientWidth || 360) / (R.el.clientHeight || 220), v = R.view, L = R.L, W = R.W, H = R.H, pad = 1.18;
  const wide = R.ts && (R.ts.place || R.ts.whole); let w, h; if (v === 'top' && wide) { w = R.ts.pw + 4; h = R.ts.pd + 4; } else if (v === 'top') { w = L + 6; h = W + 6; } else if (v === 'front' || v === 'back') { w = L + 6; h = H + 4; } else { w = W + 6; h = H + 4; }
  if (w / h > a) h = w / a; else w = h * a;
  Object.assign(R.ortho, { left: -w / 2 * pad, right: w / 2 * pad, top: h / 2 * pad, bottom: -h / 2 * pad }); R.ortho.updateProjectionMatrix();
}
const PERSP = ['3d', 'cut', 'inside', '360'];
function visible(v) {   // what each view shows
  const g = R.group, by = (n) => g.getObjectByName(n), top = v === 'top', elev = ['front', 'right', 'back', 'left'].includes(v), open = v === 'cut' || top;
  by('roof').visible = !open; const ce = by('ceiling'); if (ce) ce.visible = !open; by('lights').visible = !open;
  const pj = by('proj'); if (pj) pj.visible = !top; const fu = by('furn'); if (fu) fu.visible = PERSP.includes(v); const st = by('site'); if (st) st.visible = (!top || !!R.ts) && !elev;
  const n = by('night'); if (n) n.visible = R.night && !top;
  const lb = by('labels'); if (lb) lb.visible = !['inside', '360'].includes(v);   // 188: labels and door arrows only when looking at the model
  R.sun.castShadow = !top && !elev; R.below = undefined;
}
function topCam() {   // from above: a terrace is seen whole, road at the bottom; else the cabin
  const tg = R.ts && (R.ts.place || R.ts.whole) && plotOf();   // 192: the whole terrace only while placing / on 'Whole terrace'
  if (tg) { tg.updateWorldMatrix(true, false); const c0 = tg.localToWorld(new THREE.Vector3(R.ts.pw / 2, 0, R.ts.pd / 2)), up = tg.localToWorld(new THREE.Vector3(R.ts.pw / 2, 0, 0)).sub(c0).normalize();
    R.ortho.position.set(c0.x, 100, c0.z + 0.001); R.ortho.up.copy(up); R.ortho.lookAt(c0.x, 0, c0.z); }
  else { R.ortho.position.set(R.L / 2, 100, R.W / 2 + 0.001); R.ortho.up.set(0, 0, -1); R.ortho.lookAt(R.L / 2, 0, R.W / 2); }
}
function setView(v, keepCam) {
  R.vreq = v; const up = v === 'ceil'; if (up) v = 'inside';   /* 353: the roof step looks up at the ceiling from inside */
  R.view = v; const L = R.L, W = R.W, H = R.H, cx = L / 2, cz = W / 2, d = Math.max(L, W), C = R.controls;
  visible(v);
  C.maxPolarAngle = Math.PI * 0.58; C.minPolarAngle = 0; R.cam.fov = 40; C.enableZoom = true; C.rotateSpeed = 1; C.autoRotate = v === '360'; C.enabled = true; C.enableRotate = true; C.autoRotateSpeed = 1.1; C.enablePan = false;
  if (v === 'top') { R.active = R.ortho; topCam(); C.enabled = false; }
  else if (['front', 'back', 'right', 'left'].includes(v)) {
    R.active = R.ortho; R.ortho.up.set(0, 1, 0);
    const p = { front: [cx, H / 2, W + 100], back: [cx, H / 2, -100], right: [L + 100, H / 2, cz], left: [-100, H / 2, cz] }[v];
    R.ortho.position.set(p[0], p[1], p[2]); R.ortho.lookAt(cx, H / 2, cz); C.enabled = false;
  } else if (v === 'inside') {   // stand just inside the main door, eyes at 5 ft, turn on the spot; tap the floor to walk
    R.active = R.cam; R.cam.fov = 70;
    if (!keepCam) { const st = R.start || [cx, Math.max(1.5, W - 2.5), cx, cz]; R.cam.position.set(st[0], 5, st[1]); const dx = st[2] - st[0], dz = st[3] - st[1], n = Math.hypot(dx, dz) || 1; if (up) { R.cam.position.set(st[0] + dx / n * 1.2, 4.6, st[1] + dz / n * 1.2); C.target.set(st[0] + dx / n * 1.45, 4.92, st[1] + dz / n * 1.45); } else C.target.set(st[0] + dx / n * 0.4, 4.9, st[1] + dz / n * 0.4); }
    C.minPolarAngle = Math.PI * 0.3; C.maxPolarAngle = Math.PI * (up ? 0.88 : 0.7); C.minDistance = C.maxDistance = 0.4; C.enableZoom = false; C.rotateSpeed = -0.45; C.autoRotateSpeed = 0.6;
  } else {   // 3d / roof off / 360
    R.active = R.cam; C.minDistance = 3; C.maxDistance = Math.max(d * 4, R.ts ? Math.max(R.ts.pw, R.ts.pd) * 2.4 : 0); C.maxPolarAngle = Math.PI * 0.93;   // go round and under: see the ceiling from below
    C.enablePan = true; C.screenSpacePanning = true; buttons();   // move the model: right-drag / two fingers, or the ✋ move mode
    if (!keepCam) { const k = Math.max(1.25, 1.5 / R.cam.aspect) * (R.ts && (R.ts.place || R.ts.whole) ? 2.1 : R.studio ? 1.45 : 1), hi = v === 'cut' ? 1.7 : 1;
      R.cam.position.set(cx + d * 0.95 * k, H * 0.4 + (H * 1.2 + d * 0.25) * k * hi, cz + d * 1.35 * k / (v === 'cut' ? 1.15 : 1)); C.target.set(cx, H * 0.3, cz); }
  }
  R.cam.updateProjectionMatrix(); fitOrtho(); C.update(); selBox();
}

// ---- tap / drag
let HANDLER = null;
export function onEvent(fn) { HANDLER = fn; }
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), FLOOR = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
function cast(e, objs) { const r = R.renderer.domElement.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, R.active || R.cam); return objs ? ray.intersectObjects(objs, true) : null; }
function floorAt(e) { cast(e); const p = new THREE.Vector3(); return ray.ray.intersectPlane(FLOOR, p) ? p : null; }
function tagOf(o) { while (o && !o.userData.pl && o.userData.pl !== 0 && !o.userData.bay) o = o.parent; return o; }
function pickAt(e) {
  const v = R.view, g = R.group; if (!g) return null;   // things inside first (only when the roof is off), then the wall panels
  const sets = []; if (v === 'cut' || v === 'top') sets.push(g.getObjectByName('places')); if (v !== 'inside' && v !== '360') sets.push(g.getObjectByName('hits'));
  for (const s of sets) { if (!s) continue; for (const h of cast(e, [s])) { const tg = tagOf(h.object); if (tg) return tg; } }
  return null;
}
function pDown(e) {
  if (!R.group || !HANDLER || (e.pointerType === 'mouse' && e.button !== 0)) return;
  if (R.ts && ['3d', 'cut', 'top', '360'].includes(R.view)) {   // a terrace: grab a block (mumty, lift, shaft, room) — or, while placing, the whole cabin
    const tg = plotOf(), hits = cast(e, [R.group]), f = floorAt(e);
    const hb = hits.find(h => { let o = h.object; while (o && !o.userData.st) o = o.parent; return o; });
    const ih = !R.ts.place && f ? itemAt(hits) : null, ia = ih && (R.ts.around || [])[ih.userData.it];
    if (ih && ia) { R.down = { x: e.clientX, y: e.clientY, t: Date.now(), tag: null }; R.ctlOn = R.controls.enabled; R.idrag = { obj: ih, i: ih.userData.it, p0: toPlot(f), pos0: ih.position.clone(), x0: +ia.x, z0: +ia.z, can: !ia.lock && !ia.segs && !ia.box, moved: false }; R.controls.enabled = false; e.preventDefault(); return; }
    if (hb && f && R.ts.place) { let o = hb.object; while (!o.userData.st) o = o.parent; const bk = (R.ts.blocks || [])[o.userData.st.i];   // 192: frozen after the Where step
      if (bk && bk.lock) { e.preventDefault(); return; }   // locked: can't be moved by mistake
      if (bk) { R.down = { x: e.clientX, y: e.clientY, t: Date.now(), tag: null }; R.ctlOn = R.controls.enabled; R.sdrag = { obj: o, i: o.userData.st.i, p0: toPlot(f), x0: +bk.x, z0: +bk.z, w: +bk.w, d: +bk.d, side: bk.side || 'free', moved: false }; R.controls.enabled = false; e.preventDefault(); return; } }
    if (R.ts.whole && !R.ts.place && f && hits.some(h => { let o = h.object; while (o && o.name !== 'site') o = o.parent; return !o; })) {   // 193e: on 'Whole terrace' the cabin itself moves on the terrace
      tg.updateWorldMatrix(true, false); R.down = { x: e.clientX, y: e.clientY, t: Date.now(), tag: null }; R.ctlOn = R.controls.enabled;
      R.cdrag = { inv: tg.matrixWorld.clone().invert(), p0: f.clone().applyMatrix4(tg.matrixWorld.clone().invert()), pos0: tg.position.clone(), cx0: +R.ts.cx, cz0: +R.ts.cz, moved: false, shift: new THREE.Vector3() }; R.controls.enabled = false; e.preventDefault(); return; }
    if (R.ts.place) { R.down = { x: e.clientX, y: e.clientY, t: Date.now(), tag: null }; R.ctlOn = R.controls.enabled; return; }   // placing: nothing in the cabin is picked
  }
  const t = pickAt(e); R.down = { x: e.clientX, y: e.clientY, t: Date.now(), tag: t }; R.ctlOn = R.controls.enabled;
  if (t && t.userData.pl != null && (!R.mvGate || (R.mvOn && R.sel && R.sel.pl === t.userData.pl))) {   // grab a room / partition: the view holds still while it moves
    const f = floorAt(e), p = (R.lay.places || [])[t.userData.pl]; if (!f || !p) return;
    R.drag = { obj: t, i: t.userData.pl, f0: f, x0: +p.x, y0: +p.y, moved: false }; R.controls.enabled = false; e.preventDefault();
  }
}
function pMove(e) {
  const id = R.idrag; if (id) { const f = floorAt(e); if (!f || !id.can) return; if (!id.moved && Math.hypot(e.clientX - R.down.x, e.clientY - R.down.y) < 5) return; id.moved = true; const p = toPlot(f);
    id.nx = Math.round((id.x0 + p.x - id.p0.x) * 2) / 2; id.nz = Math.round((id.z0 + p.z - id.p0.z) * 2) / 2; id.obj.position.set(id.pos0.x + id.nx - id.x0, id.pos0.y, id.pos0.z + id.nz - id.z0); return; }
  const sd = R.sdrag; if (sd) { const f = floorAt(e); if (!f) return; if (!sd.moved && Math.hypot(e.clientX - R.down.x, e.clientY - R.down.y) < 5) return; sd.moved = true;
    const t = R.ts, PT = 0.75, p = toPlot(f), x = Math.round(Math.max(PT, Math.min(t.pw - PT - sd.w, sd.x0 + p.x - sd.p0.x)) * 2) / 2, z = Math.round(Math.max(PT, Math.min(t.pd - PT - sd.d, sd.z0 + p.z - sd.p0.z)) * 2) / 2;
    sd.nx = sd.side === 'left' || sd.side === 'right' ? sd.x0 : x; sd.nz = sd.side === 'back' || sd.side === 'front' ? sd.z0 : z;   // on a wall: slides along it only
    sd.obj.position.set(sd.nx - sd.x0, 0, sd.nz - sd.z0); return; }
  const cd = R.cdrag; if (cd) { const f = floorAt(e); if (!f) return; if (!cd.moved && Math.hypot(e.clientX - R.down.x, e.clientY - R.down.y) < 5) return; cd.moved = true;
    const p = f.clone().sub(cd.shift).applyMatrix4(cd.inv), t = R.ts,   // 193e: the camera slid with the terrace — take that out, or the cabin chases itself (flicker)
      [fw, fd] = tsFootDims(t, R.L, R.W);
    const cx = Math.max(-fw / 2, Math.min(t.pw - fw / 2, cd.cx0 + p.x - cd.p0.x)), cz = Math.max(-fd / 2, Math.min(t.pd - fd / 2, cd.cz0 + p.z - cd.p0.z));   // 193e: smooth while dragging, ½ ft on drop
    const tg = plotOf(), sg = tg.parent; tg.position.set(cd.pos0.x - (cx - cd.cx0), 0, cd.pos0.z - (cz - cd.cz0)); cd.ncx = Math.round(cx * 2) / 2; cd.ncz = Math.round(cz * 2) / 2;
    // the terrace slides under the cabin; the camera slides with it, so on screen the cabin is what moves
    const want = new THREE.Vector3(-(cx - cd.cx0), 0, -(cz - cd.cz0)).applyAxisAngle(new THREE.Vector3(0, 1, 0), sg.rotation.y), dv = want.clone().sub(cd.shift); cd.shift.copy(want);
    if (R.active === R.ortho) R.ortho.position.add(dv); else { R.cam.position.add(dv); R.controls.target.add(dv); }
    return; }
  const d = R.drag; if (!d) return; const f = floorAt(e); if (!f) return;
  if (!d.moved && Math.hypot(e.clientX - R.down.x, e.clientY - R.down.y) < 5) return; d.moved = true;
  const s = snap(d.i, d.x0 + f.x - d.f0.x, d.y0 + f.z - d.f0.z); d.nx = s[0]; d.ny = s[1]; d.obj.position.set(s[0] - d.x0, 0, s[1] - d.y0); selBox();
}
function pUp(e) {
  const id = R.idrag; if (id) { R.idrag = null; R.down = null; R.controls.enabled = R.ctlOn; HANDLER(id.moved ? { t: 'moveitem', i: id.i, x: id.nx, z: id.nz } : { t: 'selitem', i: id.i }); return; }
  const sd = R.sdrag; if (sd) { R.sdrag = null; R.down = null; R.controls.enabled = R.ctlOn; if (sd.moved) HANDLER({ t: 'movesite', i: sd.i, x: sd.nx, z: sd.nz }); return; }
  const cd = R.cdrag; if (cd) { R.cdrag = null; R.down = null; R.controls.enabled = R.ctlOn; if (cd.moved) HANDLER({ t: 'movecab', cx: cd.ncx, cz: cd.ncz }); return; }
  if (R.ts && R.ts.place) { R.down = null; return; }
  const d = R.drag, dn = R.down; R.drag = null; R.down = null;
  if (d) { R.controls.enabled = R.ctlOn; if (d.moved) { HANDLER({ t: 'movepl', i: d.i, x: d.nx, y: d.ny }); return; } }
  if (!dn || Math.hypot(e.clientX - dn.x, e.clientY - dn.y) > 6 || Date.now() - dn.t > 700) return;   // that was a turn of the view, not a tap
  if (R.view === 'inside') { const f = floorAt(e); if (f) walk(f); return; }
  const t = dn.tag; if (!t) return HANDLER({ t: 'none' });
  if (t.userData.pl != null) HANDLER({ t: 'selpl', i: t.userData.pl }); else HANDLER({ t: 'selbay', side: t.userData.bay.side, i: t.userData.bay.i });
}
function walk(f) {   // move to where the floor was tapped, keep looking the same way
  const x = Math.max(0.8, Math.min(R.L - 0.8, f.x)), z = Math.max(0.8, Math.min(R.W - 0.8, f.z)), C = R.controls, dir = C.target.clone().sub(R.cam.position);
  R.cam.position.set(x, 5, z); C.target.copy(R.cam.position).add(dir); C.update();
}
const FOOT = { toilet: [4, 6], wc: [4, 4], pantry: [6, 2], store: [5, 5], pdoor: [3, 0.6], gdoorp: [3, 0.6] };
function dimsOf(p) { const it = (R.c.items || []).find(x => x.key === p.key); if (it && it.unit === 'rft') return p.rot === 90 ? [0.4, +p.len || 1] : [+p.len || 1, 0.4]; const f0 = FOOT[p.key] || [3, 3], f = [+p.w || f0[0], +p.d || f0[1]]; return p.rot === 90 ? [f[1], f[0]] : [f[0], f[1]]; }
function snap(i, x, y) {   // to the walls, the corners and the edges of the other things inside (within 0.75 ft), else to ½ ft
  const ps = R.lay.places || [], p = ps[i], [w, d] = dimsOf(p), L = R.L, W = R.W, T = 0.75;
  const xs = [0, L - w], ys = [0, W - d];
  ps.forEach((o, j) => { if (j === i) return; const [ow, od] = dimsOf(o); xs.push(+o.x, +o.x + ow - w, +o.x + ow, +o.x - w); ys.push(+o.y, +o.y + od - d, +o.y + od, +o.y - d); });
  const best = (v, list) => { let b = null; for (const c2 of list) if (Math.abs(c2 - v) <= T && (b == null || Math.abs(c2 - v) < Math.abs(b - v))) b = c2; return b == null ? Math.round(v * 2) / 2 : Math.round(b * 2) / 2; };
  let nx = Math.max(0, Math.min(L - w, best(x, xs))), ny = Math.max(0, Math.min(W - d, best(y, ys)));
  const solid = (o) => { const it = (R.c.items || []).find(z => z.key === o.key); return !(it && it.unit === 'rft') && o.key !== 'pdoor' && o.key !== 'gdoorp'; };
  if (solid(p)) ps.forEach((o, j) => {   // rooms don't sit on top of each other: slide to the nearest free side
    if (j === i || !solid(o)) return; const [ow, od] = dimsOf(o), ox = +o.x, oy = +o.y;
    if (nx < ox + ow && nx + w > ox && ny < oy + od && ny + d > oy) {
      const c2 = [[ox - w, ny], [ox + ow, ny], [nx, oy - d], [nx, oy + od]].filter(([a2, b2]) => a2 >= 0 && b2 >= 0 && a2 <= L - w && b2 <= W - d);
      c2.sort((u, v) => Math.hypot(u[0] - x, u[1] - y) - Math.hypot(v[0] - x, v[1] - y)); if (c2.length) [nx, ny] = c2[0];
    } });
  return [nx, ny];
}
function selBox() {   // the selected panel / room glows terracotta
  const g = R.group; if (!g) return; const old = g.getObjectByName('selbox'); if (old) { g.remove(old); old.traverse(o => o.geometry && o.geometry.dispose()); }
  const s = R.sel; if (!s) return; let src = null;
  if (s.bay) g.getObjectByName('hits').children.forEach(h => { if (h.userData.bay.side === s.bay.side && h.userData.bay.i === s.bay.i) src = h; });
  if (s.pl != null) g.getObjectByName('places').children.forEach(h => { if (h.userData.pl === s.pl) src = h; });
  if (!src || (s.pl != null && !['cut', 'top'].includes(R.view))) return;
  const bb = new THREE.Box3().setFromObject(src, true); if (bb.isEmpty()) return; const sz = bb.getSize(new THREE.Vector3()), ct = bb.getCenter(new THREE.Vector3());
  const sg = new THREE.Group(); sg.name = 'selbox'; g.add(sg);
  const m = new THREE.Mesh(new THREE.BoxGeometry(sz.x + 0.15, sz.y + 0.15, sz.z + 0.15), mat('sel')); m.position.copy(ct); m.renderOrder = 5; sg.add(m);
  const ln = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: 0xC26445 })); ln.position.copy(ct); sg.add(ln);
}
function startSpot(c, lay, L, W) {   // where "Inside" starts: 2½ ft in from the main door, looking into the room
  const bay = +(c.bay || 4);
  for (const side of SIDES) { const d = opDoors(lay, side)[0]; if (!d) continue; const u = (d[0] + d[1]) / 2, p = side === 'front' ? [u, W - 2.5] : side === 'back' ? [u, 2.5] : side === 'right' ? [L - 2.5, W - u] : [2.5, W - u]; return [p[0], p[1], L / 2 + (L / 2 - p[0]) * 0.2, W / 2 + (W / 2 - p[1]) * 0.2]; }   /* 520 */
  for (const side of SIDES) { const ks = (lay.walls || {})[side] || []; for (let i = 0; i < ks.length; i++) { const b = bayOf(c, ks[i]); if (!b || !b.door) continue; const u = (i + spanOf(c, ks[i]) / 2) * bay;
    const p = side === 'front' ? [u, W - 2.5] : side === 'back' ? [u, 2.5] : side === 'right' ? [L - 2.5, W - u] : [2.5, W - u]; return [p[0], p[1], L / 2 + (L / 2 - p[0]) * 0.2, W / 2 + (W / 2 - p[1]) * 0.2]; } }
  return null;
}

export function show(el, c, lay, view, opts) {
  opts = opts || {}; ensure(el); R.dirty = true; R.last = [el, c, lay, view, opts]; R.studio = !!opts.studio;
  const ts = opts.site && opts.site.kind === 'terrace' ? opts.site : null;
  const key = JSON.stringify(lay) + '|' + (opts.furn || 'none') + '|' + JSON.stringify(ts) + (opts.studio ? '|S' + JSON.stringify(opts.look || '') : '') + (opts.dressK ? '|D' + opts.dressK : ''), dimKey = [lay.L, lay.W, lay.height, ts ? 't' + (ts.place || ts.whole ? 'W' : 'c') : 'g'].join('x');
  let reset = view !== (R.vreq || R.view);
  if (key !== R.key) {
    if (R.group) { R.scene.remove(R.group); R.group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    R.ts = ts; if (R.md === 'eve') R.md = null; const b = build(c, lay, opts); R.group = b.g; R.L = b.L; R.W = b.W; R.H = b.H; R.scene.add(b.g); R.key = key; R.c = c; R.lay = lay; R.start = startSpot(c, lay, b.L, b.W);
    R.sun.target.position.set(b.L / 2, 0, b.W / 2);
    if (dimKey !== R.dimKey) { R.dimKey = dimKey; reset = true; }
    if (!reset) { visible(R.view); if (R.view === 'top') topCam(); }
  }
  R.lay = lay; R.c = c; R.sel = ts && ts.place ? null : opts.sel || null; R.mvGate = !!opts.mvGate; R.mvOn = !!opts.mv;   /* 363: in the studio a room moves only after ✥ Move */
  { const md = opts.night === 'eve' ? 'eve' : !!opts.night; if (md !== R.md) setNight(md); }
  if (reset) setView(view, false); else selBox();
  fitOrtho();
}
export function zoom(f) { if (!R || R.active !== R.cam) return; const C = R.controls, v = R.cam.position.clone().sub(C.target), len = Math.max(C.minDistance, Math.min(C.maxDistance, v.length() * f)); R.cam.position.copy(C.target).add(v.setLength(len)); C.update(); }
export function panMode(on) { if (!R) return; R.pan = !!on; buttons(); }
export function home() { if (R && R.group) setView(R.vreq || R.view, false); }
export function resize() { if (R && R.el) size(); }
export function snapshot() { if (R && R.fx) { R.dirty = true; fxRender(R, R.scene, R.active || R.cam, false); } return R ? (window.outrrWMShot ? window.outrrWMShot(R.renderer.domElement, 'image/png') : R.renderer.domElement.toDataURL('image/png')) : null; }   /* 459 */
window.Cabin3D = { extSides, partSides, ADDS, jacSz, addSizes, addDef, furnMig, show, snapshot, onEvent, zoom, resize, panMode, home, furnOut: () => FURN.slice(), furnFor: (c, lay) => { build(c, lay, { bare: true }); return FURN.slice(); }, furnMiss: () => MISS.slice(), furnMissSz: () => Object.assign({}, MISSZ), acOut: () => ACS.slice(), artOut: () => ART.slice(), artSides: () => ARTSIDE.slice(), artPlan: (c, lay) => artPlan(c, lay).slice(), _r: () => R };
// 192: for the space planner — the cabin alone (x 0..L, z 0..W, floor at y 0) and a terrace in plot coords (slab at y -0.6)
export function cabinModel(c, lay) { return build(c, lay, { bare: true }); }
export function plotModel(t) { const tg = new THREE.Group(); tg.name = 'plot'; drawPlot(tg, t); return tg; }
export function sharedMat(n) { return mat(n); }
// 263: the stairs room's roof projection per side (ft) — 2 ft, none on a side touching another room / lift, ≤ the gap to the parapet's inside face
export function mstGeom(t, M0) {   // 302 (owner): the stairs onto the stairs room's roof — where along its wall, how long / wide, which way it rises (moved / sized on the 2D plan: t.mstair.a0 / a / run / w / rev)
  const m = t.mstair; if (!m || !m.type || !M0) return null; const sd = m.side || 'left', xs = sd === 'left' || sd === 'right', L = xs ? +M0.d : +M0.w, dr = M0.door === sd, H = m.H != null ? +m.H : (+M0.h || 9) + 0.35, n = { left: [-1, 0], right: [1, 0], back: [0, -1], front: [0, 1] }[sd];
  const o = xs ? [sd === 'left' ? +M0.x : +M0.x + +M0.w, +M0.z] : [+M0.x, sd === 'back' ? +M0.z : +M0.z + +M0.d], u = xs ? [0, 1] : [1, 0], at2 = (a, off) => [o[0] + u[0] * a + n[0] * off, o[1] + u[1] * a + n[1] * off];
  const P = 0.75, pw = +t.pw || 30, pd = +t.pd || 60, open = a => { const q = at2(a, 1.5); return Math.min(q[0] - P, pw - P - q[0], q[1] - P, pd - P - q[1]); }, cl = (v, a, b) => Math.max(a, Math.min(b, v)), nearA = open(-0.5) < 2.5, nearB = open(L + 0.5) < 2.5;
  const G = { type: m.type, sd, xs, L, H, n, o, u, dr };
  const box = (a0, a1, f0, f1) => { const p = [at2(a0, f0), at2(a1, f0), at2(a0, f1), at2(a1, f1)], xsA = p.map(q => q[0]), zsA = p.map(q => q[1]); return { x: Math.min(...xsA), z: Math.min(...zsA), w: Math.max(...xsA) - Math.min(...xsA), d: Math.max(...zsA) - Math.min(...zsA) }; };
  if (m.type === 'ladder') { G.a = cl(m.a != null ? +m.a : dr ? L - 1.2 : nearA && !nearB ? L * 0.7 : nearB && !nearA ? L * 0.3 : L * 0.7, 0.9, L - 0.9); G.foot = box(G.a - 0.9, G.a + 0.9, 0, 0.9); return G; }
  if (m.type === 'spiral') { G.a = cl(m.a != null ? +m.a : dr ? L - 1.6 : nearA && !nearB ? Math.min(L - 1.6, L * 0.75) : Math.max(1.6, L * 0.25), 1.4, Math.max(1.4, L - 1.4)); G.foot = box(G.a - 1.5, G.a + 1.5, 1.2, 4.2); return G; }
  G.w = cl(+m.w || 2.6, 2, 4); G.run = cl(+m.run || Math.min(L - 0.6, H * 1.05), 4, Math.max(4, L - 0.3));
  if (m.a0 != null) { G.a0 = cl(+m.a0, 0, Math.max(0, L - G.run)); G.rev = !!m.rev; } else if (dr) { G.a0 = L - 0.3 - G.run; G.rev = false; } else { G.a0 = 0.3; G.rev = nearA && !nearB; }   // the foot away from the parapet (it rose from the parapet end)
  G.foot = box(G.a0, G.a0 + G.run, 0, G.w + 0.15); return G; }
/* 446 (owner): a structure's own stairs / ladder — b.st {type ladder | ms | spiral, to roof | door, side, a, a0, rev, run, w, state old | new | refurb};
   to 'door' = up to its raised main door (b.ds ft from the floor), on the door's wall, the top at the door with a landing in front */
export function blkDoorSd(b) { return b.door || 'front'; }
export function bstGeom(t, b) { const st = b && b.st; if (!st || !st.type) return null; const door = st.to === 'door' && +b.ds > 0.5, sd = door ? blkDoorSd(b) : st.side || 'left', H = door ? +b.ds : (+b.h || 9) + 0.35;
  const m = Object.assign({}, st, { side: sd, H }); if (door) { delete m.a; delete m.a0; }
  const G = mstGeom({ mstair: m, pw: t.pw, pd: t.pd, blocks: t.blocks }, b); if (!G || !door) return G;
  const dc = blkDoorC(b, sd), L = G.L, at2 = (a, off) => [G.o[0] + G.u[0] * a + G.n[0] * off, G.o[1] + G.u[1] * a + G.n[1] * off], box = (a0, a1, f0, f1) => { const p = [at2(a0, f0), at2(a1, f0), at2(a0, f1), at2(a1, f1)], xsA = p.map(q => q[0]), zsA = p.map(q => q[1]); return { x: Math.min(...xsA), z: Math.min(...zsA), w: Math.max(...xsA) - Math.min(...xsA), d: Math.max(...zsA) - Math.min(...zsA) }; };
  const un = (A, B) => { const x = Math.min(A.x, B.x), z = Math.min(A.z, B.z); return { x, z, w: Math.max(A.x + A.w, B.x + B.w) - x, d: Math.max(A.z + A.d, B.z + B.d) - z }; };
  if (G.type === 'ladder') { G.a = st.a != null ? +st.a : dc; G.foot = box(G.a - 0.9, G.a + 0.9, 0, 0.9); return G; }
  const lw = 3.2, la0 = dc - lw / 2, la1 = dc + lw / 2, lf = 3; G.land = { a0: la0, a1: la1, f: lf };
  if (G.type === 'spiral') { const left = st.rev ? false : la0 - 3 >= -6; G.a = st.a != null ? +st.a : left ? la0 - 1.5 : la1 + 1.5; G.foot = un(box(G.a - 1.5, G.a + 1.5, 1.2, 4.2), box(la0, la1, 0, lf)); return G; }
  G.w = Math.max(2, Math.min(4, +st.w || 2.6)); G.run = Math.max(3, Math.min(20, +st.run || H * 1.1)); G.rev = !!st.rev;
  G.a0 = st.a0 != null ? +st.a0 : G.rev ? la1 : la0 - G.run; G.foot = un(box(G.a0, G.a0 + G.run, 0, G.w + 0.15), box(la0, la1, 0, lf)); return G; }
export function mstGap(t, M0) {   // 266: where the stairs onto the stairs room's roof pass its chajja (side + a-range from the wall's start)
  const G = mstGeom(t, M0); if (!G) return null; const sd = G.sd;
  if (G.type === 'ladder') return { sd, g0: G.a - 1, g1: G.a + 1 };
  if (G.type === 'spiral') return { sd, g0: G.a - 2.5, g1: G.a + 2.5 };
  return G.rev ? { sd, g0: G.a0 - 0.4, g1: G.a0 + 3 } : { sd, g0: G.a0 + G.run - 3, g1: G.a0 + G.run + 0.4 }; }
export function mumtyProj(t, bk) { if (bk && bk.type === 'room' && ((+bk.h > 0 && +bk.h < 6.5) || /tank|counter|column/i.test(bk.name || ''))) return { l: 0, r: 0, b: 0, f: 0 };   /* 424: a low built thing (counter, tank, column) has no chajja */
  const E = 0.75, P2 = 2, o = { l: P2, r: P2, b: P2, f: P2 }, B = (t.blocks || []).filter(b => b !== bk && b.type !== 'shaft' && b.type !== 'ac' && b.type !== 'col' && b.type !== 'mumty' || (b !== bk && b.type === 'mumty'));
  const ov = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0) > 0.5, X0 = +bk.x, X1 = +bk.x + +bk.w, Z0 = +bk.z, Z1 = +bk.z + +bk.d;
  B.filter(b => b.type !== 'shaft' && b.type !== 'ac').forEach(b => { const x0 = +b.x, x1 = x0 + +b.w, z0 = +b.z, z1 = z0 + +b.d;
    if (Math.abs(x1 - X0) < 0.7 && ov(z0, z1, Z0, Z1)) o.l = 0; if (Math.abs(x0 - X1) < 0.7 && ov(z0, z1, Z0, Z1)) o.r = 0; if (Math.abs(z1 - Z0) < 0.7 && ov(x0, x1, X0, X1)) o.b = 0; if (Math.abs(z0 - Z1) < 0.7 && ov(x0, x1, X0, X1)) o.f = 0; });
  const J = { l: !o.l, r: !o.r, b: !o.b, f: !o.f }, lim = { l: X0 - E, r: (+t.pw || 30) - E - X1, b: Z0 - E, f: (+t.pd || 60) - E - Z1 };
  o.l = Math.max(0.3, Math.min(o.l || 0.3, X0 - E)); o.r = Math.max(0.3, Math.min(o.r || 0.3, (+t.pw || 30) - E - X1)); o.b = Math.max(0.3, Math.min(o.b || 0.3, Z0 - E)); o.f = Math.max(0.3, Math.min(o.f || 0.3, (+t.pd || 60) - E - Z1));
  const pj = bk.pj || {}, cj = bk.cabJ || {}; ['l', 'r', 'b', 'f'].forEach(k => { if (pj[k] != null && !J[k]) o[k] = Math.max(0, Math.min(+pj[k] || 0, 15, Math.max(0, lim[k]))); else if (cj[k] && !J[k]) o[k] = 0; if (J[k]) o[k] = 0; });   /* 437: a side joined to another room / lift has no lip at all (its 3.6″ ran over the lift and read as a chajja the cabin ran under) */   /* 385 (owner): a cabin set flush against that wall → no chajja drawn there (unless one was set by hand) */   /* 349e (owner): each side of the chajja set by hand, 0–15 ft (an RCC semi-covered area) */
  return o; }
export function mumtyCols(t, bk) {   /* 349e (owner): a projection over 4 ft stands on RCC columns (9 in) at its outer corners and every ≤ 12 ft along its edge */
  const e = mumtyProj(t, bk), C = 0.75, h = C / 2, X0 = +bk.x - e.l, X1 = +bk.x + +bk.w + e.r, Z0 = +bk.z - e.b, Z1 = +bk.z + +bk.d + e.f, out = [];
  const add = (x, z) => { if (!out.some(p => Math.abs(p.x - x) < 1 && Math.abs(p.z - z) < 1)) out.push({ x, z, w: C, d: C }); };
  const line = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 12)); for (let k = 0; k <= n; k++) add(ax + (bx - ax) * k / n, az + (bz - az) * k / n); };
  const wx0 = +bk.x, wx1 = +bk.x + +bk.w, wz0 = +bk.z, wz1 = +bk.z + +bk.d;
  if (e.f > 4) line(Math.max(X0 + h, e.l > 4 ? X0 + h : wx0 + h), Z1 - h, Math.min(X1 - h, e.r > 4 ? X1 - h : wx1 - h), Z1 - h);
  if (e.b > 4) line(Math.max(X0 + h, e.l > 4 ? X0 + h : wx0 + h), Z0 + h, Math.min(X1 - h, e.r > 4 ? X1 - h : wx1 - h), Z0 + h);
  if (e.l > 4) line(X0 + h, Math.max(Z0 + h, e.b > 4 ? Z0 + h : wz0 + h), X0 + h, Math.min(Z1 - h, e.f > 4 ? Z1 - h : wz1 - h));
  if (e.r > 4) line(X1 - h, Math.max(Z0 + h, e.b > 4 ? Z0 + h : wz0 + h), X1 - h, Math.min(Z1 - h, e.f > 4 ? Z1 - h : wz1 - h));
  return out.filter(p => !(p.x > wx0 - h && p.x < wx1 + h && p.z > wz0 - h && p.z < wz1 + h)).map(p => ({ x: p.x - h, z: p.z - h, w: C, d: C })); }

/* 524 (owner): the inside of a cabin follows the plan's theme — three looks. Contemporary (Modern / Fusion, and the customiser) = as built;
   Natural (Tropical / Boho / Santorini) = light oak, linen, cane, terracotta, sage; Turkish = dark walnut, sand, kilim colours, antique brass, Iznik tiles.
   Only colours / patterns change (same materials, same price). Floor, furniture, fittings, art, curtains, washroom / pantry tiles, wall finishes and the false ceiling. */
const ART_ST = { nat: [['#B86E4E', '#8F9C7A', '#EFE6D6', '#3E3A33', '#D6B98C'], ['#6F7F5E', '#E3C9A8', '#F4EEE3', '#A3573D', '#C9B48E'], ['#C08552', '#A3B18A', '#F2EADB', '#5E4B3C', '#E6CFA7']],
  san: [['#1F4FA8', '#F4F2EC', '#8FB3D9', '#C23B7A', '#D8C7AA'], ['#2C5AA0', '#E9EEF4', '#F2D8A7', '#1E2B48', '#7FA6CF'], ['#3B66A8', '#FBF8F2', '#C23B7A', '#9DB9D6', '#E3D3B5']],
  trp: [['#3F6B4A', '#B4643E', '#EDE5D3', '#2A2620', '#8FA36E'], ['#5E7F4B', '#D9B78A', '#F2EADB', '#6A4630', '#3F6B4A'], ['#2F5D45', '#C98A55', '#EFE6D3', '#7A8F5A', '#4A3626']],
  tur: [['#1F4E8C', '#B23A2C', '#F3E9D6', '#C9A14A', '#1F5E66'], ['#973A24', '#2D6B8A', '#EFE2C8', '#B8924F', '#2B2B33'], ['#1F5E66', '#C25A3A', '#F4EADA', '#2A3F7A', '#D4AF5A']] };
const IN_T = { con: { wood: 0x6E4A32, wk: 0.5, tk: 0.7, light: [30, 0.08], fab: [0xB9B2A8, 0x4A4846], dark: 0x1F1F1F, stone: [30, 0.05], acc: null, metal: null },
  nat: { wood: 0xC39A6E, wk: 0.5, tk: 0.9, light: [38, 0.3], fab: [0xE9E1D0, 0xC9B79A], dark: 0x2E2A26, stone: [34, 0.16], acc: [0x8A9A74, 0xB86E4E], metal: 0xB8924F },
  san: { wood: 0xD8C7AA, wk: 0.35, tk: 0.5, light: [215, 0.05], fab: [0xF4F2EC, 0x3B66A8], dark: 0x1E2B48, stone: [210, 0.07], acc: [0x1F4FA8, 0xC23B7A], metal: 0x2A2A2E },   /* 550 (owner): Santorini inside — white lime, Aegean blue, whitewashed oak, linen */
  trp: { wood: 0x6A4630, wk: 0.5, tk: 0.7, light: [40, 0.22], fab: [0xE8E0CE, 0x6E7F5C], dark: 0x2A2620, stone: [32, 0.12], acc: [0x3F6B4A, 0xB4643E], metal: 0x2E2A26 },   /* 550: Tropical inside — dark teak, leaf green, linen */
  tur: { wood: 0x4F3020, wk: 0.45, tk: 0.55, light: [34, 0.36], fab: [0x9A4630, 0x7E3424], dark: 0x33231A, stone: [32, 0.26], acc: [0x2A5A5E, 0x8E3A26], metal: 0x8E6B35 } };
export const IN_OF = { tropical: 'trp', boho: 'nat', santorini: 'san', turkish: 'tur', modern: 'con', fusion: 'con' };
const _hs = {}, _c9 = new THREE.Color();
function inCol(hex, st, metal, tx, fab) { const T = IN_T[st]; _c9.setHex(hex); _c9.getHSL(_hs, THREE.SRGBColorSpace); const H = _hs.h * 360, S = _hs.s, Lg = _hs.l;
  if (metal) return T.metal && ((S > 0.25 && H > 25 && H < 60) || S < 0.15) ? T.metal : hex;
  if (Lg > 0.95) return hex;
  const to = (t, l, s0) => { _c9.setHex(t); const q = {}; _c9.getHSL(q, THREE.SRGBColorSpace); _c9.setHSL(q.h, s0 != null ? s0 : q.s, Math.max(0.04, Math.min(0.93, l)), THREE.SRGBColorSpace); return _c9.getHex(); };
  if (S < 0.22 && Lg < 0.3) return to(T.dark, Lg + 0.02);
  if (fab && !(Lg > 0.45 && Lg < 0.9 && S < 0.45) && Lg > 0.12 && Lg <= 0.45) { if (!T.acc) return hex; return to(T.acc[H > 60 && H < 270 ? 0 : 1], Math.max(0.22, Math.min(0.42, Lg))); }
  if (fab && Lg > 0.45 && Lg < 0.9 && (S < 0.45)) { _c9.setHex(T.fab[Lg > 0.62 ? 0 : 1]); const q = {}; _c9.getHSL(q, THREE.SRGBColorSpace); return to(Lg > 0.62 ? T.fab[0] : T.fab[1], q.l + (Lg - (Lg > 0.62 ? 0.72 : 0.52)) * 0.4); }
  if (H >= 10 && H <= 48 && S >= 0.2 && Lg < 0.66) { _c9.setHex(T.wood); const q = {}; _c9.getHSL(q, THREE.SRGBColorSpace); return to(T.wood, q.l + (Lg - 0.42) * (tx ? T.tk : T.wk)); }
  if (Lg > 0.7) { _c9.setHSL(T.light[0] / 360, Math.min(0.55, T.light[1] * (1.15 - Lg) * 2.2 + S * 0.3), st === 'tur' ? Lg * 0.95 : Lg, THREE.SRGBColorSpace); return _c9.getHex(); }
  if (S < 0.22) { _c9.setHSL(T.stone[0] / 360, T.stone[1], Lg, THREE.SRGBColorSpace); return _c9.getHex(); }
  if (!T.acc) return hex; return to(T.acc[H > 60 && H < 270 ? 0 : 1], Math.max(0.22, Math.min(st === 'tur' ? 0.42 : 0.6, Lg))); }
function inPix(cv, st) { const k = '__px' + st, o = cv[k]; if (o) return o; const c2 = document.createElement('canvas'); c2.width = cv.width; c2.height = cv.height; const x = c2.getContext('2d'); x.drawImage(cv, 0, 0);
  try { const d = x.getImageData(0, 0, c2.width, c2.height), a = d.data, Q = new Map(); for (let i = 0; i < a.length; i += 4) { const q = ((a[i] >> 2) << 12) | ((a[i + 1] >> 2) << 6) | (a[i + 2] >> 2); let v = Q.get(q); if (v == null) { v = inCol((a[i] << 16) | (a[i + 1] << 8) | a[i + 2], st, false, 1); Q.set(q, v); } a[i] = v >> 16; a[i + 1] = (v >> 8) & 255; a[i + 2] = v & 255; } x.putImageData(d, 0, 0); } catch (e) {}
  return (cv[k] = c2); }
function cv9(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
function iznik(x, X, Y, s, bg, c1, c2, c3) { x.fillStyle = bg; x.fillRect(X, Y, s, s); x.strokeStyle = c1; x.lineWidth = s * 0.05; x.strokeRect(X + s * 0.03, Y + s * 0.03, s * 0.94, s * 0.94); const cx = X + s / 2, cy = Y + s / 2;
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; x.fillStyle = c1; x.beginPath(); x.ellipse(cx + Math.cos(a) * s * 0.2, cy + Math.sin(a) * s * 0.2, s * 0.16, s * 0.07, a, 0, 7); x.fill(); }
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; x.fillStyle = c3; x.beginPath(); x.ellipse(cx + Math.cos(a) * s * 0.19, cy + Math.sin(a) * s * 0.19, s * 0.08, s * 0.05, a, 0, 7); x.fill(); }
  x.fillStyle = c2; x.beginPath(); x.arc(cx, cy, s * 0.09, 0, 7); x.fill(); x.fillStyle = c1; [[X, Y], [X + s, Y], [X, Y + s], [X + s, Y + s]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, s * 0.16, 0, 7); x.fill(); }); }
const IN_DRAW = {
  in_wp2: { nat: () => cv9(256, 256, (x, w, h) => { x.fillStyle = '#EFE8DA'; x.fillRect(0, 0, w, h); let sd = 3; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 26; i++) { const px = r() * w, py = r() * h, a = r() * 6.3, c = ['#9AA586', '#B7A47F', '#8B9873'][i % 3]; [-w, 0, w].forEach(dx => [-h, 0, h].forEach(dy => { x.save(); x.translate(px + dx, py + dy); x.rotate(a); x.strokeStyle = c; x.fillStyle = c; x.lineWidth = 1.6; x.beginPath(); x.moveTo(0, -16); x.lineTo(0, 16); x.stroke();
        for (let k = -1; k <= 1; k++) [-1, 1].forEach(sg => { x.beginPath(); x.ellipse(sg * 5, k * 9, 6, 2.6, sg * 0.6, 0, 7); x.fill(); }); x.restore(); })); } }),
    tur: () => cv9(256, 256, (x, w, h) => { x.fillStyle = '#E4D3B5'; x.fillRect(0, 0, w, h); x.strokeStyle = '#A8643F'; x.lineWidth = 3;
      for (let i = -1; i <= 2; i++) for (let j = -1; j <= 2; j++) { const cx = i * 128 + (j % 2 ? 64 : 0), cy = j * 128; x.beginPath(); x.moveTo(cx, cy - 64); x.bezierCurveTo(cx + 50, cy - 30, cx + 50, cy + 30, cx, cy + 64); x.bezierCurveTo(cx - 50, cy + 30, cx - 50, cy - 30, cx, cy - 64); x.stroke();
        x.fillStyle = '#1F5E66'; x.beginPath(); x.moveTo(cx, cy - 22); x.bezierCurveTo(cx + 16, cy - 10, cx + 12, cy + 14, cx, cy + 18); x.bezierCurveTo(cx - 12, cy + 14, cx - 16, cy - 10, cx, cy - 22); x.fill(); x.fillStyle = '#B8924F'; x.beginPath(); x.arc(cx, cy + 24, 4, 0, 7); x.fill(); } }) },
  in_fwp2: { tur: () => cv9(512, 1024, (x, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) iznik(x, i * 128, j * 128, 128, '#F4EFE4', '#1F4E8C', '#B23A2C', '#2F8A8A'); }) },
  in_fl: { nat: () => cv9(128, 64, (x, w, h) => { for (let i = 0; i < 8; i++) { const g = x.createLinearGradient(i * 16, 0, i * 16 + 16, 0); g.addColorStop(0, '#B48A5E'); g.addColorStop(0.5, '#D9B98E'); g.addColorStop(1, '#A47A50'); x.fillStyle = g; x.fillRect(i * 16, 0, 16, h); } }),
    tur: () => cv9(128, 64, (x, w, h) => { for (let i = 0; i < 8; i++) { const g = x.createLinearGradient(i * 16, 0, i * 16 + 16, 0); g.addColorStop(0, '#3A2216'); g.addColorStop(0.5, '#6A4430'); g.addColorStop(1, '#301C12'); x.fillStyle = g; x.fillRect(i * 16, 0, 16, h); } }) },
  in_chev: { nat: () => cv9(256, 256, (x, w, h) => { const s = 64; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const X = i * s, Y = j * s; x.fillStyle = '#EFE4D2'; x.fillRect(X, Y, s, s); x.fillStyle = '#B86E4E'; x.beginPath(); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; x.moveTo(X + s / 2, Y + s / 2); x.arc(X + s / 2 + Math.cos(a) * s * 0.22, Y + s / 2 + Math.sin(a) * s * 0.22, s * 0.2, 0, 7); } x.fill();
      x.fillStyle = '#8A9A74'; [[X, Y], [X + s, Y], [X, Y + s], [X + s, Y + s]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, s * 0.18, 0, 7); x.fill(); }); x.fillStyle = '#EFE4D2'; x.beginPath(); x.arc(X + s / 2, Y + s / 2, s * 0.08, 0, 7); x.fill(); x.strokeStyle = 'rgba(90,70,50,.35)'; x.lineWidth = 1.5; x.strokeRect(X, Y, s, s); } }),
    tur: () => cv9(256, 256, (x, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) iznik(x, i * 64, j * 64, 64, '#F3EEE3', '#1F4E8C', '#B23A2C', '#2F8A8A'); }) },
  in_tile: { nat: () => cv9(256, 256, (x, w, h) => { x.fillStyle = '#C8C2B4'; x.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = -1; i < 3; i++) { const X = i * 128 + (j % 2) * 64, v = (i * 7 + j * 5) % 5; x.fillStyle = ['#9FAE90', '#A9B79A', '#93A385', '#B1BEA2', '#A2B093'][(v + 5) % 5]; x.fillRect(X + 2, j * 32 + 2, 124, 28); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(X + 6, j * 32 + 5, 116, 4); } }),
    tur: () => cv9(256, 256, (x, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) iznik(x, i * 64, j * 64, 64, '#F4EFE4', '#1F4E8C', '#B23A2C', '#2F8A8A'); }) },
  flc_tiles: { nat: () => cv9(512, 512, (x, w, h) => { let sd = 21; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647; x.fillStyle = '#D9C9B0'; x.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = r(); x.fillStyle = `rgb(${178 + v * 26 | 0},${104 + v * 20 | 0},${72 + v * 14 | 0})`; x.fillRect(i * 128 + 4, j * 128 + 4, 120, 120); for (let k = 0; k < 120; k++) { x.fillStyle = `rgba(90,40,20,${r() * 0.12})`; x.fillRect(i * 128 + 4 + r() * 118, j * 128 + 4 + r() * 118, 3, 3); } } }),
    tur: () => cv9(512, 512, (x, w, h) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const X = i * 64, Y = j * 64, s = 64; x.fillStyle = '#EADBC2'; x.fillRect(X, Y, s, s); x.fillStyle = (i + j) % 2 ? '#973A24' : '#1F5E66'; x.beginPath(); x.moveTo(X + s / 2, Y + 6); x.lineTo(X + s - 6, Y + s / 2); x.lineTo(X + s / 2, Y + s - 6); x.lineTo(X + 6, Y + s / 2); x.closePath(); x.fill();
      x.fillStyle = '#EADBC2'; x.beginPath(); x.arc(X + s / 2, Y + s / 2, 9, 0, 7); x.fill(); x.fillStyle = '#B8924F'; x.beginPath(); x.arc(X + s / 2, Y + s / 2, 4, 0, 7); x.fill(); x.fillStyle = '#2B2B33'; [[X, Y], [X + s, Y], [X, Y + s], [X + s, Y + s]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 7, 0, 7); x.fill(); }); x.strokeStyle = 'rgba(80,60,40,.4)'; x.lineWidth = 1.2; x.strokeRect(X, Y, s, s); } }) } };
const plk9 = (cs, gr) => () => cv9(256, 256, (x) => { for (let r = 0; r < 8; r++) { let px = -((r * 71) % 256); while (px < 256) { const w = 150 + ((r * 37 + Math.abs(px)) % 70); x.fillStyle = cs[(r * 3 + Math.abs(px)) % 4]; x.fillRect(px, r * 32, w, 32); x.fillStyle = gr; for (let k = 0; k < 4; k++) x.fillRect(px + 8, r * 32 + 6 + k * 6, w - 16, 1); x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(px + w - 2, r * 32, 2, 32); px += w; } x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(0, r * 32, 256, 1); } });
Object.assign(IN_DRAW, { fl_vinyl: { con: plk9(['#8A6346', '#7E5A3E', '#94694A', '#835E42'], 'rgba(40,20,8,.12)'), nat: plk9(['#D8BC93', '#CFB088', '#DEC39C', '#D2B58C'], 'rgba(90,60,25,.09)'), tur: plk9(['#5C3826', '#523020', '#65402B', '#573423'], 'rgba(20,8,2,.14)') } });
IN_DRAW.fl_wood = IN_DRAW.fl_vinyl;
const flu9 = (hex) => () => cv9(128, 8, (x) => { const c = new THREE.Color(hex), rgb = f => `rgb(${Math.min(255, Math.round(c.r * 255 * f))},${Math.min(255, Math.round(c.g * 255 * f))},${Math.min(255, Math.round(c.b * 255 * f))})`, gr = x.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, rgb(0.62)); gr.addColorStop(0.12, rgb(0.92)); gr.addColorStop(0.5, rgb(1.08)); gr.addColorStop(0.88, rgb(0.92)); gr.addColorStop(1, rgb(0.62)); x.fillStyle = gr; x.fillRect(0, 0, 128, 8); });
IN_DRAW.flgw = { nat: flu9(0xD2B48A), tur: flu9(0x5E3A26) };
IN_DRAW.fl_vinyl.san = plk9(['#E2D6C1', '#D9CCB5', '#E8DDCA', '#DCD0BA'], 'rgba(90,80,60,.08)'); IN_DRAW.fl_vinyl.trp = plk9(['#6E4A32', '#64422C', '#785238', '#6A4730'], 'rgba(30,15,6,.12)');   /* 550 */
IN_DRAW.in_chev.san = () => cv9(256, 256, (x, w, h) => { const s = 64; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const X = i * s, Y = j * s; x.fillStyle = '#F4F2EC'; x.fillRect(X, Y, s, s); x.fillStyle = '#1F4FA8'; x.beginPath(); x.moveTo(X + s / 2, Y + 6); x.lineTo(X + s - 6, Y + s / 2); x.lineTo(X + s / 2, Y + s - 6); x.lineTo(X + 6, Y + s / 2); x.closePath(); x.fill(); x.fillStyle = '#F4F2EC'; x.beginPath(); x.arc(X + s / 2, Y + s / 2, 10, 0, 7); x.fill(); x.fillStyle = '#8FB3D9'; x.beginPath(); x.arc(X + s / 2, Y + s / 2, 5, 0, 7); x.fill(); x.strokeStyle = '#D9DEE6'; x.lineWidth = 2; x.strokeRect(X + 1, Y + 1, s - 2, s - 2); } });
IN_DRAW.in_wp2.san = () => cv9(256, 256, (x, w, h) => { x.fillStyle = '#F6F4EF'; x.fillRect(0, 0, w, h); x.strokeStyle = '#3B66A8'; x.lineWidth = 2.5; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const cx = i * 64 + (j % 2) * 32, cy = j * 64 + 32; x.beginPath(); x.arc(cx, cy, 14, Math.PI, 0); x.lineTo(cx + 14, cy + 14); x.lineTo(cx - 14, cy + 14); x.closePath(); x.stroke(); } });
IN_DRAW.flgw.san = flu9(0xEDE8DE); IN_DRAW.flgw.trp = flu9(0x6A4630);
const IN_CEIL = { san: () => cv9(128, 128, (x, w, h) => { x.fillStyle = '#F4F2EC'; x.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { x.fillStyle = 'rgba(30,43,72,.10)'; x.fillRect(i * 16, 0, 1.5, h); } x.fillStyle = '#D8C7AA'; x.fillRect(0, 56, w, 16); }),
  nat: () => cv9(128, 128, (x, w, h) => { x.fillStyle = '#7A5A3A'; x.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const X = i * 16, Y = j * 16, hz = (i + j) % 2; x.fillStyle = hz ? '#D7BC8E' : '#CDAF80'; if (hz) x.fillRect(X + 1, Y + 4, 14, 8); else x.fillRect(X + 4, Y + 1, 8, 14); } x.strokeStyle = '#B79568'; x.lineWidth = 3; x.strokeRect(1, 1, w - 2, h - 2); }),
  trp: () => IN_CEIL.nat(),
  tur: () => cv9(256, 256, (x, w, h) => { x.fillStyle = '#4F3020'; x.fillRect(0, 0, w, h); x.fillStyle = '#6A4430'; x.fillRect(14, 14, w - 28, h - 28); x.strokeStyle = '#B8924F'; x.lineWidth = 4; const c = w / 2, R = 92; x.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, rr = i % 2 ? R * 0.62 : R; x.lineTo(c + Math.cos(a) * rr, c + Math.sin(a) * rr); } x.closePath(); x.stroke();
    x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; x.lineTo(c + Math.cos(a) * R * 0.45, c + Math.sin(a) * R * 0.45); } x.closePath(); x.fillStyle = '#1F5E66'; x.fill(); x.stroke(); x.strokeStyle = '#8E6B35'; x.lineWidth = 3; x.strokeRect(14, 14, w - 28, h - 28); }) };
export function inDress(g, st) { if (!g || !IN_T[st]) return; const CAN = new Map(); for (const k in M) { if (k.startsWith('__')) continue; const v = M[k]; if (typeof HTMLCanvasElement !== 'undefined' && v instanceof HTMLCanvasElement) CAN.set(v, k); else if (v && v.map && v.map.image && !CAN.has(v.map.image)) CAN.set(v.map.image, k); }
  const IN = new Set(); g.traverse(o => { if (['places', 'furn', 'rfurn', 'art', 'wzone', 'ceiling', 'lights'].includes(o.name)) o.traverse(q => IN.add(q)); });
  g.traverse(o => { if (o.userData.mirT && o.material.uniforms) o.material.uniforms.color.value.setHex(MIR_T[st] || MIR_T.def); else if (o.userData.mirF && o.material.color) o.material.color.setHex(MIR_F[st] || MIR_F.def); });   /* 548 */
  const SKIP = new Set([M.acW, M.acK, M.mir, M.in_mir]);
  const sw = (m, curt) => { if (!m || SKIP.has(m) || m.isShaderMaterial || m.userData.inSt) return m; if (m.emissive && m.emissiveIntensity > 0 && m.emissive.getHex() > 0) return m; if (m.transparent && !curt && !m.map) return m; if (m.clearcoat > 0.5 && !m.map) return m;
    const ck = '__in' + st + m.uuid; if (M[ck]) return M[ck]; const n = m.clone(); n.userData = Object.assign({}, m.userData, { inSt: st, inKey: m.map && m.map.image ? (CAN.get(m.map.image) || '?') : '' });
    if (m.map && m.map.image) { const img = m.map.image, key = CAN.get(img) || '', art = m.userData && m.userData.art; let c2 = null;
      if (art) { const a = artTex(art[0], art[1], st); n.map = a.map; }
      else { const pre = Object.keys(IN_DRAW).find(p => key === p); if (st === 'con' && pre && /^in_/.test(pre)) { M[ck] = m; return m; } const dk = '__dr' + pre + st; c2 = pre && IN_DRAW[pre][st] ? (M[dk] || (M[dk] = IN_DRAW[pre][st]())) : (pre === 'in_fwp2' ? null : inPix(img, st)); if (c2) { n.map = m.map.clone(); n.map.source = new THREE.Source(c2); n.map.needsUpdate = true; } } }
    else if (n.color) n.color.setHex(inCol(m.color.getHex(), st, m.metalness > 0.6, false, m.roughness >= 0.85));
    return (M[ck] = n); };
  g.traverse(o => { if (!o.isMesh) return; const curt = o.name === 'curtain', fl = o.name === 'cfloor', inside = IN.has(o) || curt || fl;
    if (o.userData.inF != null && Array.isArray(o.material)) { const a = o.material.slice(); a[o.userData.inF] = sw(a[o.userData.inF]); o.material = a; return; }
    if (!inside) return; o.material = Array.isArray(o.material) ? o.material.map(m => sw(m, curt)) : sw(o.material, curt); });
  const cg = st !== 'con' && g.getObjectByName('ceiling'); if (cg) { let best = null, ba = 0; cg.children.forEach(o => { const p = o.geometry && o.geometry.parameters; if (!o.isMesh || !p || !p.width) return; const a = p.width * p.depth; if (a > ba && !(o.material.emissive && o.material.emissive.getHex() > 0)) { ba = a; best = o; } });
    if (best) { const p = best.geometry.parameters, ck = '__ceil' + st; const base = M[ck] || (M[ck] = (() => { const t = new THREE.CanvasTexture(IN_CEIL[st]()); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; })());
      const m = new THREE.MeshStandardMaterial({ map: base.clone(), roughness: 0.7 }); m.map.needsUpdate = true; m.map.repeat.set(p.width / (st === 'tur' ? 3 : 2), p.depth / (st === 'tur' ? 3 : 2)); m.userData.inSt = st; best.material = m; } } }
export const _b508 = () => ({ wardF, credF, tvF, brackK, barIn, finMat, build });   /* test hook: the furniture builders */
