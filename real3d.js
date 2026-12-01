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
  if (!F || !F.on || cam.isOrthographicCamera) { host.renderer.render(scene, cam); return; }
  fxCam(host, cam); const now = performance.now();
  if (moved) { F.ao.enabled = false; F.still = 0; F.comp.render(); return; }
  if (F.still && now - F.last < 80 && !host.dirty) return;
  F.ao.enabled = !F.night; F.still = 1; F.last = now; host.dirty = false; F.comp.render();
}
export function fxNight(host, on) { if (host && host.fx) { host.fx.bl.enabled = false; host.fx.night = !!on; } }   /* 410 (owner: night flicker + odd ovals): no AO at night — it switched on / off as the view moved and drew the glow sprites as solid shapes */

// the night look shared by every viewer: Neutral tone mapping keeps a warm lamp warm, a cool moon, a dim blue sky light
export function nightTone(renderer, on, dayExp) {
  renderer.toneMapping = on && THREE.NeutralToneMapping != null ? THREE.NeutralToneMapping : THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = on ? 0.95 : (dayExp || 1);
}
export function nightLights(hemi, sun, on, day) {   // day = { hemi, sun, sunC, sky, gnd } to go back to
  if (hemi) { hemi.intensity = on ? 0.27 : day.hemi; hemi.color.set(on ? 0x4A5A7C : (day.sky || 0xffffff)); hemi.groundColor.set(on ? 0x1E1C1A : (day.gnd || 0xb8ad98)); }
  if (sun) { sun.intensity = on ? 0.16 : day.sun; sun.color.set(on ? 0x9DB4FF : (day.sunC || 0xffffff)); }
}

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
