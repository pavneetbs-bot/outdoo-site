// 375: shared realism for every 3D viewer (planner, cabin studio, pergola studio, customisers):
// a real sky in reflections (Poly Haven, CC0), surface detail on plain materials (normal + roughness maps),
// soft contact shadows (GTAO) + a little bloom on lamps at night (desktop only), the night look (Neutral tone mapping, moon, dim sky).
import * as THREE from './vendor/three/three.module.min.js';

export const LITE = (() => { try { return matchMedia('(pointer: coarse)').matches || (window.innerWidth || 1000) < 760; } catch (e) { return false; } })();
export const LT = { k27: 0xFFB86B, k30: 0xFFC994, k22: 0xFF9E50, lens: 0xFFDDB0 };   // one light table: 2700K, 3000K (Modern), 2200K lanterns / fire, lens

const REDRAW = new Set();
export function onTex(fn) { REDRAW.add(fn); }   // a viewer that draws only on change asks to be told when a texture arrives
function redraw() { REDRAW.forEach(f => { try { f(); } catch (e) {} }); }

let SKYP = null;
export function skyEnv(renderer, cb) {   // cb(texture) once the sky is loaded; one PMREM per renderer
  if (!SKYP) SKYP = new Promise(res => new THREE.TextureLoader().load('/img/pbr/sky.jpg', tx => { tx.mapping = THREE.EquirectangularReflectionMapping; tx.colorSpace = THREE.SRGBColorSpace; res(tx); }, undefined, () => res(null)));
  SKYP.then(tx => { if (!tx) return; try { const pm = new THREE.PMREMGenerator(renderer); cb(pm.fromEquirectangular(tx).texture); pm.dispose(); } catch (e) {} });
}

const PBRT = {};
function pbrTex(k) { if (PBRT[k]) return PBRT[k]; const L = new THREE.TextureLoader(), ld = (f) => { const t = L.load('/img/pbr/pbr_' + k + '_' + f + '.jpg', redraw); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }; return (PBRT[k] = { n: ld('n'), r: ld('r') }); }
function pbrFam(m) {
  if (!m || !m.isMeshStandardMaterial || m.map || m.transparent || m.metalness > 0.5 || (m.userData && m.userData.pbrNo)) return null;
  if (m.emissive && m.emissiveIntensity > 0.3 && (m.emissive.r + m.emissive.g + m.emissive.b) > 0.2) return null;
  const c = {}; m.color.getHSL(c);
  if (c.s > 0.22 && c.h > 0.02 && c.h < 0.13 && c.l < 0.6) return ['wood', 3, 0.7];
  if (c.l > 0.68 && c.s < 0.25) return ['plastered', 5, 0.45];
  return ['concrete', 6, 0.55];
}
function boxUV(geo, T) {   // world-sized UVs so a 10 ft wall and a 1 ft cap show the same grain
  if (!geo || geo.userData.wuv === T || !geo.attributes.normal || !geo.attributes.uv) return;
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); let u, v; if (ax >= ay && ax >= az) { u = p.getZ(i); v = p.getY(i); } else if (ay >= az) { u = p.getX(i); v = p.getZ(i); } else { u = p.getX(i); v = p.getY(i); } uv.setXY(i, u / T, v / T); }
  uv.needsUpdate = true; geo.userData.wuv = T;
}
export function pbrDress(g) {
  if (!g) return;
  try { g.traverse(o => { if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material)) return; const m = o.material, f = pbrFam(m); if (!f) return;
    if (!m.userData.pbr) { const t = pbrTex(f[0]); m.normalMap = t.n; m.normalScale = new THREE.Vector2(f[2], f[2]); m.roughnessMap = t.r; m.roughness = Math.min(1, (m.roughness || 0.8) * 1.12); m.userData.pbr = f[0]; m.needsUpdate = true; }
    if (o.geometry && o.geometry.type === 'BoxGeometry') boxUV(o.geometry, f[1]); }); } catch (e) {}
}
export function dressTick(host, g) {   // call each frame: dresses the group once it is new or got new parts
  if (!g) return; const k = g.children.length; if (host._dg === g && host._dk === k) return; host._dg = g; host._dk = k; pbrDress(g); host.dirty = true; window.__pbr3 = (window.__pbr3 || 0) + 1;
}
export function pbrCount(g) { let n = 0; if (g) g.traverse(o => { if (o.isMesh && o.material && o.material.userData && o.material.userData.pbr) n++; }); return n; }

// post-processing: host = { renderer, scene, cam, el } — sets host.fx = { comp, rp, ao, bl, on } when ready (desktop only)
export function fxInit(host, ready) {
  if (LITE || host.fxp || !window.Promise) return;
  host.fxp = Promise.all(['EffectComposer', 'RenderPass', 'GTAOPass', 'UnrealBloomPass', 'OutputPass'].map(n => import('./vendor/three/pp/' + n + '.js'))).then(([E, Rp, G, U, O]) => {
    const w = host.el.clientWidth || 600, h = host.el.clientHeight || 400, comp = new E.EffectComposer(host.renderer), rp = new Rp.RenderPass(host.scene, host.cam); comp.addPass(rp);
    const ao = new G.GTAOPass(host.scene, host.cam, w, h); ao.blendIntensity = 0.8;
    ao.updateGtaoMaterial({ radius: 1.6, distanceExponent: 1.5, thickness: 1.5, scale: 1, samples: 12, distanceFallOff: 1 }); ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 12 }); comp.addPass(ao);
    const bl = new U.UnrealBloomPass(new THREE.Vector2(w, h), 0.32, 0.5, 0.9); bl.enabled = false;   /* 416: no bloom — NaN pixels spread into black boxes at night */ comp.addPass(bl); comp.addPass(new O.OutputPass());
    host.fx = { comp, rp, ao, bl, on: true }; comp.setSize(w, h); window.__fx3 = (window.__fx3 || 0) + 1; if (ready) ready();
  }).catch(e => { if (window.console) console.warn('fx', e); });
}
export function fxSize(host, w, h) { if (host && host.fx) host.fx.comp.setSize(w, h); }
export function fxCam(host, cam) { if (host && host.fx && host.fx.rp.camera !== cam) { host.fx.rp.camera = cam; host.fx.ao.camera = cam; } }
// draw one frame: AO only while the view is still; a still view is drawn with AO at most ~12 times a second
export function fxRender(host, scene, cam, moved) {
  const F = host.fx;
  const now = performance.now();
  if (!F || !F.on || cam.isOrthographicCamera) { if (!moved && !host.dirty && now - (host._lr || 0) < 700) return; host._lr = now; host.dirty = false; host.renderer.render(scene, cam); return; }   /* 421: draw only on change (+ a 0.7 s refresh), like the planner */
  fxCam(host, cam);
  if (moved) { F.still = 0; host.renderer.render(scene, cam); return; }   /* 421 (owner: "customiser heavy"): while the view moves, one plain draw — no post-processing passes */
  if (F.still && now - F.last < 80 && !host.dirty) return;
  F.ao.enabled = !F.night; F.still = 1; F.last = now; host.dirty = false; F.comp.render();
}
export function fxNight(host, on) { if (host && host.fx) { host.fx.bl.enabled = false; host.fx.night = !!on; } }   /* 410 (owner: night flicker + odd ovals): no AO at night — it switched on / off as the view moved and drew the glow sprites as solid shapes */

// the night look shared by every viewer: Neutral tone mapping keeps a warm lamp warm, a cool moon, a dim blue sky light
export function nightTone(renderer, on, dayExp) {
  renderer.toneMapping = on && THREE.NeutralToneMapping != null ? THREE.NeutralToneMapping : THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = on ? 1.1 : (dayExp || 1);   /* 531: night a little lighter */
}
export function nightLights(hemi, sun, on, day) {   // day = { hemi, sun, sunC, sky, gnd } to go back to
  if (hemi) { hemi.intensity = on ? 0.62 : day.hemi; hemi.color.set(on ? 0x6B7BA2 : (day.sky || 0xffffff)); hemi.groundColor.set(on ? 0x2E2A26 : (day.gnd || 0xb8ad98)); }
  if (sun) { sun.intensity = on ? 0.42 : day.sun; sun.color.set(on ? 0xA9BCE8 : (day.sunC || 0xffffff)); }
}

// 421: the same feel as the planner for every viewer's orbit controls — a short glide (none on phones), move the model with right-drag / two fingers
export function snappy(C) { C.enableDamping = !LITE; C.dampingFactor = 0.25; C.screenSpacePanning = true; C.enablePan = true; C.rotateSpeed = 1; C.zoomSpeed = 1.15; C.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN }; return C; }
export function panOne(C, on) { C.touches.ONE = on ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE; C.mouseButtons.LEFT = on ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE; return !!on; }   // ✋ move mode: one finger / left drag moves the model

// 420: evening — a painted sunset sky (deep blue overhead, peach-orange horizon warmest towards the sun, a low sun, soft clouds lit from below);
// below the horizon it is the fog colour, so the ground meets the sky with no edge. rot turns the sky (and the sun with it) round the viewer.
export const EVE_SUN = (() => { const v = [-0.93, 0.19, 0.31], l = Math.hypot(...v); return v.map(x => x / l); })();
export const EVE_FOG = 0xC8968F;
let EVE = null; export function eveSky() { if (EVE) return EVE; const W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const su = Math.atan2(EVE_SUN[2], EVE_SUN[0]) / (2 * Math.PI) + 0.5, sv = Math.asin(EVE_SUN[1]) / Math.PI + 0.5, sx = su * W, sy = (1 - sv) * H, hz = H / 2;
  const g = x.createLinearGradient(0, 0, 0, H); [[0, '#1C2A55'], [0.22, '#33467C'], [0.36, '#6A5E93'], [0.44, '#C9849A'], [0.485, '#F2A27A'], [0.5, '#FFC489'], [0.505, '#C8968F'], [0.8, '#C8968F'], [1, '#B08583']].forEach(([o, k]) => g.addColorStop(o, k)); x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (const ox of [-W, 0, W]) { const r = x.createRadialGradient(sx + ox, sy, 0, sx + ox, sy, W * 0.42); r.addColorStop(0, 'rgba(255,214,150,0.95)'); r.addColorStop(0.08, 'rgba(255,170,100,0.75)'); r.addColorStop(0.35, 'rgba(255,130,90,0.28)'); r.addColorStop(1, 'rgba(255,120,90,0)'); x.fillStyle = r; x.fillRect(0, 0, W, hz + 12); }
  x.fillStyle = '#FFF1CF'; x.beginPath(); x.arc(sx, sy, 15, 0, Math.PI * 2); x.fill();
  let k = 7; const rnd = () => (k = (k * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 70; i++) { const y = hz - 40 - Math.pow(rnd(), 1.6) * hz * 0.55, cx = rnd() * W, len = 140 + rnd() * 420, th = 8 + rnd() * 22, near = Math.max(0, 1 - Math.min(Math.abs(cx - sx), W - Math.abs(cx - sx)) / (W * 0.45)), up = (hz - y) / hz;
    for (let q = 0; q < 6; q++) { const px = cx + (rnd() - 0.5) * len * 0.8, py = y + (rnd() - 0.5) * th, rx = len * (0.25 + rnd() * 0.35), ry = th * (0.5 + rnd() * 0.6), cg = x.createRadialGradient(px, py, 0, px, py, rx);
      const lr = Math.round(150 + 105 * near - 60 * up), lg = Math.round(110 + 70 * near - 30 * up), lb = Math.round(120 + 40 * (1 - near)); cg.addColorStop(0, `rgba(${lr},${lg},${lb},${0.42 - up * 0.2})`); cg.addColorStop(1, `rgba(${lr},${lg},${lb},0)`);
      x.save(); x.translate(px, py); x.scale(1, ry / rx); x.translate(-px, -py); x.fillStyle = cg; x.beginPath(); x.arc(px, py, rx, 0, Math.PI * 2); x.fill(); x.restore(); } }
  const tx = new THREE.CanvasTexture(c); tx.mapping = THREE.EquirectangularReflectionMapping; tx.colorSpace = THREE.SRGBColorSpace; return (EVE = tx); }
// 421: the studios look down at the model, so the horizon is out of view — they get a sunset backdrop fixed to the screen instead (sky at the top, the sun's glow, clouds, haze = the fog colour at the bottom)
let EVEF = null; export function eveFlat() { if (EVEF) return EVEF; const W = 1024, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, H); [[0, '#2A3A6E'], [0.18, '#55548C'], [0.34, '#B47A97'], [0.46, '#F29A72'], [0.55, '#FFC08A'], [0.62, '#E9A88E'], [0.72, '#C8968F'], [1, '#C8968F']].forEach(([o, k]) => g.addColorStop(o, k)); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const sx = W * 0.22, sy = H * 0.56, r = x.createRadialGradient(sx, sy, 0, sx, sy, W * 0.7); r.addColorStop(0, 'rgba(255,222,160,0.95)'); r.addColorStop(0.06, 'rgba(255,180,110,0.7)'); r.addColorStop(0.3, 'rgba(255,140,95,0.25)'); r.addColorStop(1, 'rgba(255,130,95,0)'); x.fillStyle = r; x.fillRect(0, 0, W, H);
  x.fillStyle = '#FFF0CC'; x.beginPath(); x.arc(sx, sy, 16, 0, Math.PI * 2); x.fill();
  let k = 11; const rnd = () => (k = (k * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) { const y = H * (0.08 + Math.pow(rnd(), 0.8) * 0.45), cx = rnd() * W, len = 120 + rnd() * 340, th = 10 + rnd() * 26, near = Math.max(0, 1 - Math.hypot(cx - sx, (y - sy) * 2) / (W * 0.9)), up = 1 - y / (H * 0.55);
    for (let q = 0; q < 5; q++) { const px = cx + (rnd() - 0.5) * len * 0.8, py = y + (rnd() - 0.5) * th, rx = len * (0.25 + rnd() * 0.35), ry = th * (0.5 + rnd() * 0.6), cg = x.createRadialGradient(px, py, 0, px, py, rx);
      const lr = Math.round(165 + 90 * near - 50 * up), lg = Math.round(115 + 70 * near - 25 * up), lb = Math.round(125 + 35 * (1 - near)); cg.addColorStop(0, `rgba(${lr},${lg},${lb},${0.4 - up * 0.15})`); cg.addColorStop(1, `rgba(${lr},${lg},${lb},0)`);
      x.save(); x.translate(px, py); x.scale(1, ry / rx); x.translate(-px, -py); x.fillStyle = cg; x.beginPath(); x.arc(px, py, rx, 0, Math.PI * 2); x.fill(); x.restore(); } }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return (EVEF = tx); }
// apply / leave the evening look on a viewer (host = { renderer, scene, hemi, sun }); c = point the sun is aimed at, rot = sky turn (radians)
export function eveOn(host, c, rot, fog, flat) { const S = host.scene, sky = eveSky(); S.background = flat ? eveFlat() : sky; if (S.backgroundRotation) S.backgroundRotation.set(0, rot || 0, 0); if (S.environmentRotation) S.environmentRotation.set(0, rot || 0, 0);
  if (!host._envEve) { try { const pm = new THREE.PMREMGenerator(host.renderer); host._envEve = pm.fromEquirectangular(sky).texture; } catch (e) {} } if (host._envEve) S.environment = host._envEve; if ('environmentIntensity' in S) S.environmentIntensity = 0.45;
  if (fog === 'auto') { const C = host.controls, d = host.cam && C ? host.cam.position.distanceTo(C.target) : 30, n = Math.max(22, d * 1.05); fog = [n, n + 40]; }   /* the haze starts just behind the model */
  if (fog) S.fog = new THREE.Fog(EVE_FOG, fog[0], fog[1]); else if (S.fog) S.fog.color.set(EVE_FOG);
  if (flat) S.traverse(o => { if (!o.isMesh || !o.visible || !o.geometry || Math.abs(o.rotation.x + Math.PI / 2) > 0.02) return; const gp = o.geometry.parameters || {}; if ((gp.radius || 0) > 45 || (gp.width || 0) > 90) { o.visible = false; o.userData.eveHid = 1; } });   /* the studio's big ground goes, so the sunset shows behind the model */
  const a = Math.atan2(EVE_SUN[2], EVE_SUN[0]) - (rot || 0), r = Math.hypot(EVE_SUN[0], EVE_SUN[2]), cx = c ? c.x : 0, cy = c ? c.y : 0, cz = c ? c.z : 0, D = 60;
  if (host.sun) { host.sun.color.set(0xFFB070); host.sun.intensity = flat ? 2.1 : 1.5; host.sun.position.set(cx + Math.cos(a) * r * D, cy + EVE_SUN[1] * D, cz + Math.sin(a) * r * D); if (host.sun.target) { host.sun.target.position.set(cx, cy, cz); host.sun.target.updateMatrixWorld(); } }
  if (host.hemi) { host.hemi.intensity = flat ? 0.55 : 0.62; host.hemi.color.set(flat ? 0xB3A5C9 : 0x9497C4); host.hemi.groundColor.set(0x4A3B3A); }
  host.renderer.toneMapping = THREE.NeutralToneMapping != null ? THREE.NeutralToneMapping : THREE.ACESFilmicToneMapping; host.renderer.toneMappingExposure = 1.05; host.dirty = true; }
export function eveOff(host) { const S = host.scene; S.traverse(o => { if (o.userData && o.userData.eveHid) { o.visible = true; delete o.userData.eveHid; } }); if (S.backgroundRotation) S.backgroundRotation.set(0, 0, 0); if (S.environmentRotation) S.environmentRotation.set(0, 0, 0); }

// rounded edges on slabs (counter / bar tops, seats, table tops, coping): a box whose edges catch the light like a real eased stone edge
const RGEO = {};
export function rboxGeo(w, h, d, r) {
  r = Math.max(0.004, Math.min(r, h / 2 - 0.002, w / 2 - 0.002, d / 2 - 0.002)); const k = [w, h, d, r].map(v => v.toFixed(3)).join(',');
  if (RGEO[k]) return RGEO[k];
  const sh = new THREE.Shape(), x = w / 2, z = d / 2, c = Math.min(r * 1.4, x - 0.001, z - 0.001);
  sh.moveTo(-x + c, -z); sh.lineTo(x - c, -z); sh.quadraticCurveTo(x, -z, x, -z + c); sh.lineTo(x, z - c); sh.quadraticCurveTo(x, z, x - c, z); sh.lineTo(-x + c, z); sh.quadraticCurveTo(-x, z, -x, z - c); sh.lineTo(-x, -z + c); sh.quadraticCurveTo(-x, -z, -x + c, -z);
  const g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.001, h - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelOffset: -r, bevelSegments: 3, curveSegments: 3 });
  g.rotateX(-Math.PI / 2); g.translate(0, -(h - 2 * r) / 2, 0); g.computeVertexNormals();
  const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 5, (p.getZ(i) + p.getY(i)) / 5); uv.needsUpdate = true;   // world-sized UVs (5 ft)
  g.parameters = Object.assign({}, g.parameters, { width: w, height: h, depth: d }); g.userData.rounded = 1; g.userData.wuv = 5;
  return (RGEO[k] = g);
}
export function roundSlabs(g, r) {   // every flat slab in g (thin, at least 1 ft each way) gets eased edges
  try { g.traverse(o => { if (!o.isMesh || o.isInstancedMesh || !o.geometry || o.geometry.type !== 'BoxGeometry') return; const q = o.geometry.parameters, w = q.width, h = q.height, d = q.depth;
    if (!(h <= 0.45 && w >= 1 && d >= 0.9 && h >= 0.04) || (o.material && o.material.transparent)) return;
    o.geometry = rboxGeo(w, h, d, r || Math.min(0.05, h * 0.3)); }); } catch (e) {}
}
