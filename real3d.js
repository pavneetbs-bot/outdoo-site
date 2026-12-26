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
  if (host.skOn && host.skOn()) { if (!moved && !host.dirty && now - (host._lr || 0) < 700) return; host._lr = now; host.dirty = false; skDraw(host, host.renderer, scene, cam, host.group, host.night); return; }   /* 589: 3D sketch in the planner's cabin inside view */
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

/* 588 / 589: the concept-sketch (3D sketch) renderer, shared by the planner (space3d) and the cabin inside view (cabin3d). H = any object that keeps its render targets (H._sk). */
function skNat(g) { if (!g) return; g.traverse(o => { if (!o.isMesh) return; const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m) return; let nat = !!o.isInstancedMesh || !!(m.map && m.map.userData && m.map.userData.grass);   /* 593: grass green */ if (!nat && m.color) { const h = {}; m.color.getHSL(h); if (h.h > 0.45 && h.h < 0.58 && h.s > 0.45 && h.l > 0.3) nat = true; if (h.h > 0.2 && h.h < 0.45 && h.s > 0.35 && h.l < 0.6 && !m.map) nat = true; } if (!nat && m.emissive && (m.emissiveIntensity || 0) > 0.4 && m.emissive.r > 0.6 && m.emissive.b < 0.35) nat = true; let p = o.parent; while (!nat && p) { if (p.userData && p.userData.plant) nat = true; p = p.parent; } if (nat) o.layers.enable(1); else o.layers.disable(1); }); }
function skNm(dp) {   /* 644: normal + distance from the camera in alpha (0 = sky). 645: dp = the distance packed into RGBA (8-bit targets) */
  const m = new THREE.MeshNormalMaterial();
  m.onBeforeCompile = sh => { sh.vertexShader = 'varying float vSkD;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n\tvSkD = -mvPosition.z;');
    sh.fragmentShader = 'varying float vSkD;\n' + sh.fragmentShader.replace('void main() {', 'void skMain() {') + (dp ? '\nvoid main(){ skMain(); gl_FragColor = packDepthToRGBA(clamp(vSkD / 4000., 0., 0.999)); }' : '\nvoid main(){ skMain(); gl_FragColor.a = max(vSkD, 0.001); }'); };
  m.customProgramCacheKey = () => dp ? 'skDp645' : 'skNm644'; return m;
}
function skInit(r, lo) {
  const sz = r.getDrawingBufferSize(new THREE.Vector2()), w = sz.x, h = sz.y;
  const ms = 0;   /* 643: no multisampled targets — on phones / Macs the multisampled depth texture broke the 3D Sketch (blank); the lines are still averaged inside each pixel in the shader */
  const mk = () => new THREE.WebGLRenderTarget(w, h, { type: lo ? THREE.UnsignedByteType : THREE.HalfFloatType, samples: ms });   /* 645: lo = plain 8-bit targets (some PCs can't draw into half-float ones — sketch came out blank) */   /* 644: no depth texture at all — on some Windows PCs it read as empty (sketch all white); distance is written in the normal pass's alpha */
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: { tC: { value: null }, tN: { value: null }, tM: { value: null }, tD: { value: null }, px: { value: new THREE.Vector2(1 / w, 1 / h) }, nr: { value: 0.3 }, fr: { value: 1500 }, ex: { value: 1 }, nt: { value: 0 }, dpr: { value: 1 } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `#define TAPS ${LITE ? 2 : 4}
      ${lo ? '#define LO 1\n#include <packing>' : ''}
      uniform sampler2D tC, tN, tM, tD; uniform vec2 px; uniform float nr, fr, ex, nt, dpr; varying vec2 vU;
      vec3 aces(vec3 x){ x *= ex * 0.8; return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0., 1.); }
      vec3 cl(vec2 u){ return pow(aces(texture2D(tC, u).rgb), vec3(1./2.2)); }
      #ifdef LO
      float ld(vec2 u){ return -unpackRGBAToDepth(texture2D(tD, u)) * 4000.; }
      bool skyAt(vec2 u){ return texture2D(tN, u).a < .5; }
      #else
      float ld(vec2 u){ return -texture2D(tN, u).a; }
      bool skyAt(vec2 u){ return texture2D(tN, u).a < 1e-4; }
      #endif
      float lu(vec3 c){ return dot(c, vec3(.299,.587,.114)); }
      /* 606: lines worked out at several points inside each pixel and averaged, so a line slides smoothly instead of jumping pixel to pixel when the view moves */
      vec2 edg(vec2 u, vec2 o, bool sky, float L0){
        vec3 n0 = texture2D(tN, u).xyz; float d0 = -ld(u);
        float e = 0., det = 0., sk = 0., i0 = 1. / max(d0, .01); vec2 iv = vec2(0.);
        for (int i = 0; i < 4; i++) { vec2 dd = i == 0 ? vec2(o.x,0.) : i == 1 ? vec2(-o.x,0.) : i == 2 ? vec2(0.,o.y) : vec2(0.,-o.y);
          vec3 n1 = texture2D(tN, u+dd).xyz; float d1 = -ld(u+dd); float s1 = skyAt(u+dd) ? 1. : 0.;
          e = max(e, smoothstep(0.25, 0.5, length(n1-n0)));
          if (i < 2) iv.x += 1. / max(d1, .01); else iv.y += 1. / max(d1, .01);
          sk = max(sk, sky != (s1 > 0.5) ? 1. : 0.);
          det = max(det, abs(lu(cl(u+dd*0.8)) - L0)); }
        /* depth edges from the bend of 1 / depth across the pixel (flat on any plane), so a floor or wall seen at a low angle draws no false lines that flicker */
        float dz = max(abs(iv.x - 2.*i0), abs(iv.y - 2.*i0)) / i0;
        if (!sky) e = max(e, smoothstep(0.02, 0.05, dz));
        return vec2(max(e, sk), det); }
      void main(){
        vec2 o = px * 1.25 * dpr;
        bool sky = skyAt(vU);
        vec3 c = cl(vU); float L0 = lu(c); float L = clamp((L0 - 0.12) * 1.3, 0., 1.);
        float d0 = -ld(vU);
        vec2 ed = vec2(0.);
        for (int k = 0; k < TAPS; k++) { vec2 q = k == 0 ? vec2(.125,.375) : k == 1 ? vec2(-.375,.125) : k == 2 ? vec2(.375,-.125) : vec2(-.125,-.375); ed += edg(vU + q * px, o, sky, L0); }
        ed /= float(TAPS); float e = ed.x, det = ed.y;
        det = clamp((det - 0.015) * 2.4, 0., 1.) * 0.8 * (1. - smoothstep(28., 70., d0));   /* 606: fine texture lines fade out far away — they only sparkled there */
        float m = texture2D(tM, vU).r; m = sky ? 0. : m;
        vec2 p = gl_FragCoord.xy / dpr;
        float h1 = step(mod(p.x + p.y*0.35, 8.), 1.15), h2 = step(mod(p.x*0.35 - p.y, 8.), 1.15);
        float lv = floor(L*5.+.5)/5.;
        float g = sky ? 1. : 0.34 + 0.66*mix(L, lv, 0.35);
        float hat = (h1*clamp((0.62-L)*2.2,0.,1.)*0.7 + h2*clamp((0.3-L)*3.,0.,1.)*0.6) * 0.42;
        if (sky) { hat = 0.; det = 0.; }
        vec3 paper = vec3(.972,.972,.966), inkc = vec3(.11,.11,.12);
        vec3 nat = clamp(mix(vec3(L0), c, 1.2) * 1.05, 0., 1.);
        vec3 base = mix(vec3(g)*paper, nat, m);
        float ink = clamp(e*0.92*(1.-m*0.4) + (det + hat)*(1.-m), 0., 1.);
        vec3 col = mix(base, inkc, ink);
        if (nt > 0.5) {
          float wm = clamp((c.r - c.b)*2.5, 0., 1.) * smoothstep(0.35, 0.75, L);
          vec3 dk = sky ? vec3(.10,.13,.22) : mix(vec3(.13,.16,.24), vec3(.30,.33,.40), smoothstep(0.05, 0.4, L));
          vec3 nb = mix(dk, nat, max(m, 0.)) ;
          nb = mix(nb, c*1.15, wm);
          float inkn = clamp(e*0.6*(1.-m*0.4) + det*0.5*(1.-m), 0., 1.);
          col = mix(nb, vec3(.78,.80,.84), inkn*(1.-wm));
        }
        gl_FragColor = vec4(col, 1.);
      }` }));
  const sc = new THREE.Scene(); sc.add(q); q.frustumCulled = false;
  return { w, h, lo: !!lo, C: mk(), N: mk(), M: mk(), D: lo ? mk() : null, dp: lo ? skNm(1) : null, q, sc, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), nm: skNm(), bk: new THREE.MeshBasicMaterial({ color: 0x000000 }), wh: new THREE.MeshBasicMaterial({ color: 0xffffff }), g: null, gn: -1 };
}
export function skDraw(H, r, sc, cam, group, night) {
  if (H._skBad) { r.setRenderTarget(null); r.render(sc, cam); return; }
  const lay0 = cam.layers.mask, bg0 = sc.background, ac0 = r.autoClear;
  try { skDraw0(H, r, sc, cam, group, night); }
  catch (e) { console.warn('[sketch] off', e); H._skBad = 1; sc.overrideMaterial = null; r.autoClear = ac0; cam.layers.mask = lay0; sc.background = bg0; r.setRenderTarget(null); r.render(sc, cam); }   /* 643: a sketch error never leaves the 3D blank */
}
function skDraw0(H, r, sc, cam, group, night) {
  let SK = H._sk; const sz = r.getDrawingBufferSize(new THREE.Vector2());
  const lo = H._skLo || (globalThis.__skLo ? 1 : 0);
  if (!SK || SK.w !== sz.x || SK.h !== sz.y || SK.lo !== !!lo) { if (SK) { SK.C.dispose(); SK.N.dispose(); SK.M.dispose(); if (SK.D) SK.D.dispose(); if (SK.T) SK.T.dispose(); } SK = H._sk = skInit(r, lo); SK.chk = 0; }
  let n = 0; if (group) group.traverse(() => { n++; }); if (SK.g !== group || SK.gn !== n) { skNat(group); SK.g = group; SK.gn = n; }
  const bg = sc.background, lay = cam.layers.mask, hid = [];
  sc.traverse(o => { if (o.isSprite && o.visible) { hid.push(o); o.visible = false; } });
  r.setRenderTarget(SK.C); r.render(sc, cam);
  /* 588b (owner: jali screens came out empty): cut-out materials (alphaTest + map / alphaMap) keep their holes in the normal / mask passes —
     the scene-wide override ignores them, so the jali was one flat sheet with no lines */
  const A = []; sc.traverse(o => { const m = o.material; if (o.isMesh && o.visible && m && !Array.isArray(m) && m.alphaTest > 0 && (m.alphaMap || m.map) && !o.layers.isEnabled(1)) { A.push(o); o.visible = false; } });
  const cut = (o, kind) => { const m = o.material, c = SK.ac || (SK.ac = new Map()), k = m.uuid + kind; let x = c.get(k);
    if (!x) { const t = m.alphaMap || m.map, ga = m.alphaMap ? 1 : 0; t.updateMatrix();
      x = kind === 'd' ? new THREE.ShaderMaterial({ side: m.side, uniforms: { tx: { value: t }, ux: { value: t.matrix }, at: { value: m.alphaTest }, ga: { value: ga } },
          vertexShader: 'uniform mat3 ux; varying vec2 vU; varying float vD; void main(){ vU = (ux * vec3(uv, 1.)).xy; vec4 mv = modelViewMatrix * vec4(position, 1.); vD = -mv.z; gl_Position = projectionMatrix * mv; }',
          fragmentShader: '#include <packing>\nuniform sampler2D tx; uniform float at, ga; varying vec2 vU; varying float vD; void main(){ vec4 q = texture2D(tx, vU); float a = ga > .5 ? q.g : q.a; if (a < at) discard; gl_FragColor = packDepthToRGBA(clamp(vD / 4000., 0., 0.999)); }' })
        : kind === 'n' ? new THREE.ShaderMaterial({ side: m.side, uniforms: { tx: { value: t }, ux: { value: t.matrix }, at: { value: m.alphaTest }, ga: { value: ga } },
          vertexShader: 'uniform mat3 ux; varying vec2 vU; varying vec3 vN; varying float vD; void main(){ vU = (ux * vec3(uv, 1.)).xy; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.); vD = -mv.z; gl_Position = projectionMatrix * mv; }',
          fragmentShader: 'uniform sampler2D tx; uniform float at, ga; varying vec2 vU; varying vec3 vN; varying float vD; void main(){ vec4 q = texture2D(tx, vU); float a = ga > .5 ? q.g : q.a; if (a < at) discard; vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; gl_FragColor = vec4(n * .5 + .5, max(vD, 0.001)); }' })
        : new THREE.MeshBasicMaterial({ color: 0x000000, map: m.map || null, alphaMap: m.alphaMap || null, alphaTest: m.alphaTest, side: m.side });
      c.set(k, x); } return x; };
  const cutPass = (kind) => { if (!A.length) return; const sv = A.map(o => o.material), ac0 = r.autoClear, bk0 = sc.background; r.autoClear = false; sc.background = null; sc.overrideMaterial = null;
    A.forEach(o => { o.material = cut(o, kind); o.visible = true; o.layers.enable(3); }); cam.layers.set(3); r.render(sc, cam);
    A.forEach((o, i) => { o.material = sv[i]; o.visible = false; o.layers.disable(3); }); cam.layers.mask = lay; r.autoClear = ac0; sc.background = bk0; };
  const cc0 = r.getClearColor(new THREE.Color()), ca0 = r.getClearAlpha();
  sc.overrideMaterial = SK.nm; sc.background = null; r.setClearColor(0x000000, 0); r.setRenderTarget(SK.N); r.render(sc, cam); cutPass('n');
  if (SK.lo) { sc.overrideMaterial = SK.dp; r.setRenderTarget(SK.D); r.render(sc, cam); cutPass('d'); }
  r.setClearColor(cc0, ca0);
  sc.overrideMaterial = SK.bk; sc.background = new THREE.Color(0x000000); r.setRenderTarget(SK.M); r.render(sc, cam); cutPass('b');
  const ac = r.autoClear; r.autoClear = false; sc.overrideMaterial = SK.wh; cam.layers.set(1); const bg2 = sc.background; sc.background = null; r.render(sc, cam);
  r.autoClear = ac; cam.layers.mask = lay; sc.overrideMaterial = null; sc.background = bg; A.forEach(o => { o.visible = true; });
  hid.forEach(o => { o.visible = true; });
  const u = SK.q.material.uniforms; u.tC.value = SK.C.texture; u.tN.value = SK.N.texture; u.tM.value = SK.M.texture; u.tD.value = SK.D ? SK.D.texture : null; u.px.value.set(1 / sz.x, 1 / sz.y); u.nr.value = cam.near; u.fr.value = cam.far; u.ex.value = r.toneMappingExposure || 1; u.nt.value = night ? 1 : 0; u.dpr.value = r.getPixelRatio();
  r.setRenderTarget(null); r.render(SK.sc, SK.cam);
  if (SK.chk < 3) skCheck(H, r, SK, sc);
}
/* 646: the normal pass can be fine and still the last step (the sketch shader on screen) draw nothing on some Windows GPUs — no error, screen white.
   Draw that step once into a small 8-bit target cleared to magenta: still magenta = nothing drawn; all plain paper although things are there = wrong too */
function skComp(r, SK) {
  if (globalThis.__skFail) return 'test';
  try {
    const pr = r.properties.get(SK.q.material), pg = pr && pr.currentProgram;
    if (pg && pg.diagnostics && pg.diagnostics.runnable === false) return 'shader error';
    const W = 64, Hh = 48, t = SK.T || (SK.T = new THREE.WebGLRenderTarget(W, Hh, { type: THREE.UnsignedByteType }));
    const cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(), ac = r.autoClear;
    r.setClearColor(0xff00ff, 1); r.autoClear = true; r.setRenderTarget(t); r.render(SK.sc, SK.cam); r.setClearColor(cc, ca); r.autoClear = ac;
    const b = new Uint8Array(W * Hh * 4); r.readRenderTargetPixels(t, 0, 0, W, Hh, b); r.setRenderTarget(null);
    let mag = 0, pap = 0; const n = W * Hh;
    for (let i = 0; i < n; i++) { const R = b[i * 4], G = b[i * 4 + 1], B = b[i * 4 + 2];
      if (R > 240 && G < 20 && B > 240) mag++; else if (Math.abs(R - 248) < 5 && Math.abs(G - 248) < 5 && Math.abs(B - 246) < 5) pap++; }
    if (mag > n * 0.9) return 'nothing drawn';
    if (pap > n * 0.998) return 'all blank paper';
    return 'ok';
  } catch (e) { console.warn('[sketch] check', e); return 'ok'; }
}
/* 645: the first frames check that the normal pass really drew something (some PCs draw nothing into half-float targets, no error — the sketch showed blank).
   Nothing found → try plain 8-bit targets; still nothing → the normal 3D, never a blank screen */
function skCheck(H, r, SK, sc) {
  SK.chk++; let meshes = 0; sc.traverse(o => { if (o.isMesh && o.visible) meshes++; }); if (meshes < 3) { SK.chk--; return; }
  const w = SK.w, h = SK.h, n = 48, hit = { v: 0 };
  try {
    const rd = (x, y) => { if (SK.lo) { const b = new Uint8Array(4); r.readRenderTargetPixels(SK.N, x, y, 1, 1, b); return b[3] > 127; } const b = new Uint16Array(4); r.readRenderTargetPixels(SK.N, x, y, 1, 1, b); return b[3] > 0; };
    for (let i = 0; i < n && !hit.v; i++) { const x = Math.floor((i % 8 + 0.5) / 8 * w), y = Math.floor((Math.floor(i / 8) + 0.5) / 6 * h); if (rd(x, y)) hit.v = 1; }
  } catch (e) { hit.v = -1; }
  if (hit.v === 1) { const cv = skComp(r, SK); if (cv === 'ok') { SK.chk = 9; console.info('[sketch] ok', SK.lo ? '8-bit' : 'half-float'); return; } hit.v = 0; SK.chk = 9; console.warn('[sketch] final picture', cv); }   /* 646: also check the final picture */
  if (SK.chk < 2 && hit.v === 0) return;   /* one more frame — the first can be empty while things load */
  console.warn('[sketch] not drawn', SK.lo ? '(8-bit too) → normal 3D' : '→ 8-bit targets');
  if (!SK.lo) { H._skLo = 1; SK.chk = 9; } else { H._skBad = 1; SK.chk = 9; }
  if (H.dirty !== undefined) H.dirty = true;
}
