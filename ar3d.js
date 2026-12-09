// 540: "View in your space" — the product's own 3D model, in its real size, through the phone camera.
// iPhone / iPad: the model is written as a USDZ file on the device and opened in Apple's AR Quick Look.
import * as THREE from './vendor/three/three.module.min.js';
import { USDZExporter } from './vendor/three/USDZExporter.js';
import { rtsHas, rtsModel, isLamp, DIM } from './rts3d.js?v=3';
import { pergolaModel, PERGOLA_SKUS } from './pergola3d.js?v=350';

const FT = 0.3048;
const PG = new Set(PERGOLA_SKUS), PG_O = { l: 12, w: 10, height: '9', colour: 'Black' };   // pergola: a usual 12 x 10 ft, 9 ft clear — for size and shape before customising
const isPg = sku => PG.has(sku);
export function arHas(sku) { return isPg(sku) || (rtsHas(sku) && !isLamp(sku)); }
export function arSize(sku) { if (isPg(sku)) return { w: PG_O.l, d: PG_O.w, h: +PG_O.height }; const d = DIM[sku]; return d ? { w: d[0], d: d[1], h: d[2] } : null; }

// only what an AR file can carry: plain solid meshes (no glow sprites, flames, night-only washes)
function clean(g) {
  const out = [];
  g.traverse(o => {
    if (o === g) return;
    if (o.isSprite || o.isLight || o.isLine || o.isPoints) { out.push(o); return; }
    if (!o.isMesh) return;
    const m = o.material;
    if (!m || Array.isArray(m) || !m.isMeshStandardMaterial || m.visible === false || o.visible === false) { out.push(o); return; }
    if (o.userData && (o.userData.nightOnly || o.userData.lbl)) { out.push(o); return; }
    if (m.blending === THREE.AdditiveBlending || (m.emissive && m.emissiveIntensity > 1)) { out.push(o); return; }
  });
  out.forEach(o => { if (o.parent) o.parent.remove(o); });
  // AR files draw one face of a sheet: a two-sided sheet (laser-cut panels…) gets a second, turned copy
  const two = [];
  g.traverse(o => { if (o.isMesh && o.material && o.material.side !== THREE.FrontSide) two.push(o); });
  const MC = new Map(), fm = m => { let c = MC.get(m); if (!c) { c = m.clone(); c.side = THREE.FrontSide; MC.set(m, c); } return c; };
  two.forEach(o => {
    const side = o.material.side, m = fm(o.material);
    if (side === THREE.DoubleSide) { const k = new THREE.Mesh(flip(o.geometry), m); k.position.copy(o.position); k.quaternion.copy(o.quaternion); k.scale.copy(o.scale); o.parent.add(k); o.material = m; }
    else { o.geometry = flip(o.geometry); o.material = m; }
  });
  return g;
}
function flip(g0) {
  const g = g0.clone();
  if (g.index) { const a = g.index.array; for (let i = 0; i + 2 < a.length; i += 3) { const t = a[i]; a[i] = a[i + 2]; a[i + 2] = t; } g.index.needsUpdate = true; }
  else { const ix = [], n = g.attributes.position.count; for (let i = 0; i + 2 < n; i += 3) ix.push(i + 2, i + 1, i); g.setIndex(ix); }
  const nm = g.attributes.normal; if (nm) { const a = nm.array; for (let i = 0; i < a.length; i++) a[i] = -a[i]; nm.needsUpdate = true; }
  return g;
}
export function arModel(sku, o) {
  if (!arHas(sku)) return null;
  const m = isPg(sku) ? pergolaModel(sku, Object.assign({}, PG_O, o || {})).g : rtsModel(sku); if (!m) return null;
  clean(m);
  const root = new THREE.Group(); root.add(m);
  // stand it on the floor, centred
  root.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(root);
  if (isFinite(b.min.y)) m.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
  root.scale.setScalar(FT);            // our models are in feet, AR works in metres
  root.updateMatrixWorld(true);
  return root;
}
export async function arUsdz(sku, o) {
  const root = arModel(sku, o); if (!root) throw new Error('No 3D model for this product yet');
  const scene = new THREE.Scene(); scene.add(root); scene.updateMatrixWorld(true);
  const buf = await new USDZExporter().parseAsync(scene, { quickLookCompatible: true, maxTextureSize: 1024, ar: { anchoring: { type: 'plane' }, planeAnchoring: { alignment: 'horizontal' } } });
  return new Blob([buf], { type: 'model/vnd.usdz+zip' });
}
export function arStats(sku) {
  const root = arModel(sku); if (!root) return null; let n = 0, tri = 0;
  root.traverse(o => { if (o.isMesh) { n++; const g = o.geometry; tri += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
  const b = new THREE.Box3().setFromObject(root), s = b.getSize(new THREE.Vector3());
  return { meshes: n, tris: Math.round(tri), m: [s.x, s.y, s.z].map(v => +v.toFixed(3)) };
}
