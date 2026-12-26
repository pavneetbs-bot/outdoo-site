// 540: "View in your space" — the product's own 3D model, in its real size, through the phone camera.
// iPhone / iPad: the model is written as a USDZ file on the device and opened in Apple's AR Quick Look.
import * as THREE from './vendor/three/three.module.min.js';
import { USDZExporter } from './vendor/three/USDZExporter.js';
import { rtsHas, rtsModel, isLamp, DIM } from './rts3d.js?v=4';
import { pergolaModel, PERGOLA_SKUS, pgTheme, pgThemed } from './pergola3d.js?v=418';
import { furnSpec, furnModel } from './furn3d.js?v=8';
import { grHas, grModel, grSize } from './gr3d.js?v=2';   // 604: The Garden Room furniture
import { cabinModel } from './cabin3d.js?v=449';

const FT = 0.3048;
const PG = new Set(PERGOLA_SKUS), PG_O = { l: 12, w: 10, height: '9', colour: 'Black' };   // pergola: a usual 12 x 10 ft, 9 ft clear — for size and shape before customising
const isPg = sku => PG.has(sku);
const isCb = sku => /^MTO-CB-/.test(sku || '');   // 542: cabin designs (cabin3d, theme cabins dressed by space3d)
const isFn = sku => /^S7-WP[CS]-/.test(sku || ''), isPl = sku => /^MTO-PL-[A-Z]{2}$/.test(sku || '');   // Made to Order furniture (furn3d), outrr planters (space3d)
export function arHas(sku) { return grHas(sku) || isCb(sku) || isPg(sku) || isFn(sku) || isPl(sku) || (rtsHas(sku) && !isLamp(sku)); }
export function arSize(sku) { if (grHas(sku)) { const s = grSize(sku); return s && { w: s[0], d: s[1], h: s[2] }; } if (isPg(sku)) return { w: PG_O.l, d: PG_O.w, h: +PG_O.height }; const d = DIM[sku]; return d ? { w: d[0], d: d[1], h: d[2] } : null; }

// only what an AR file can carry: plain solid meshes (no glow sprites, flames, night-only washes)
function split(g) {   /* 547: a box with one material per face (cabin walls: outside / inside) → one mesh per face group, else AR dropped the walls */
  const L = []; g.traverse(o => { if (o.isMesh && Array.isArray(o.material) && o.geometry && o.geometry.groups && o.geometry.groups.length) L.push(o); });
  L.forEach(o => { const g0 = o.geometry.index ? o.geometry : null; const geo = g0 || o.geometry;
    o.geometry.groups.forEach(gr => { const m = o.material[gr.materialIndex]; if (!m) return;
      const ng = new THREE.BufferGeometry(); for (const k in geo.attributes) ng.setAttribute(k, geo.attributes[k]);
      if (geo.index) ng.setIndex(Array.from(geo.index.array.slice(gr.start, gr.start + gr.count)));
      else { const a = []; for (let i = gr.start; i < gr.start + gr.count; i++) a.push(i); ng.setIndex(a); }
      const k = new THREE.Mesh(ng, m); k.position.copy(o.position); k.quaternion.copy(o.quaternion); k.scale.copy(o.scale); k.visible = o.visible; k.userData = o.userData; o.parent.add(k); });
    o.parent.remove(o); });
}
function clean(g) {
  split(g);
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
// a theme cabin's creepers / plants carry thousands of leaves — keep an even share of them so the AR file stays light on a phone
function thin(g, cap) { g.traverse(o => { if (!o.isInstancedMesh) return; const gp = o.geometry.parameters; if (o.geometry.type === 'IcosahedronGeometry' && gp && gp.detail > 0) o.geometry = new THREE.IcosahedronGeometry(gp.radius, 0); if (o.count <= cap) return; const st = o.count / cap, M = new THREE.Matrix4(), c = new THREE.Color(); for (let i = 0; i < cap; i++) { const j = Math.floor(i * st); o.getMatrixAt(j, M); o.setMatrixAt(i, M); if (o.instanceColor) { o.getColorAt(j, c); o.setColorAt(i, c); } } o.count = cap; }); }
// InstancedMesh (plants' leaves) → one plain mesh, so the AR file carries every leaf
function bake(g) {
  const L = []; g.traverse(o => { if (o.isInstancedMesh) L.push(o); });
  L.forEach(o => { const g0 = o.geometry, n = o.count, P0 = g0.attributes.position, N0 = g0.attributes.normal, I0 = g0.index, vc = P0.count, ic = I0 ? I0.count : vc, M = new THREE.Matrix4(), NM = new THREE.Matrix3(), v = new THREE.Vector3(), c = new THREE.Color(), m0 = o.material;
    // leaves carry their own shade (instanceColor): one mesh per shade, a few shades
    const B = new Map(); for (let i = 0; i < n; i++) { c.setRGB(1, 1, 1); if (o.instanceColor) o.getColorAt(i, c); if (m0 && m0.color) c.multiply(m0.color); const q = [c.r, c.g, c.b].map(x => Math.round(x * 6) / 6), k = q.join(','); if (!B.has(k)) B.set(k, { q, ids: [] }); B.get(k).ids.push(i); }
    B.forEach(({ q, ids }) => { const nn = ids.length, pos = new Float32Array(nn * vc * 3), nor = N0 ? new Float32Array(nn * vc * 3) : null, idx = new Uint32Array(nn * ic);
      ids.forEach((id, i) => { o.getMatrixAt(id, M); NM.getNormalMatrix(M);
        for (let k = 0; k < vc; k++) { v.fromBufferAttribute(P0, k).applyMatrix4(M); pos.set([v.x, v.y, v.z], (i * vc + k) * 3); if (nor) { v.fromBufferAttribute(N0, k).applyMatrix3(NM).normalize(); nor.set([v.x, v.y, v.z], (i * vc + k) * 3); } }
        for (let k = 0; k < ic; k++) idx[i * ic + k] = (I0 ? I0.getX(k) : k) + i * vc; });
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); if (nor) G.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); else G.computeVertexNormals(); G.setIndex(new THREE.BufferAttribute(idx, 1));
      const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(q[0], q[1], q[2]), roughness: (m0 && m0.roughness) || 0.8, metalness: 0, side: m0 ? m0.side : THREE.FrontSide });
      const k = new THREE.Mesh(G, m); k.position.copy(o.position); k.quaternion.copy(o.quaternion); k.scale.copy(o.scale); o.parent.add(k); });
    o.parent.remove(o); });
}
let S3 = null;
export async function arLoad(sku) { if (isCb(sku) && !S3) S3 = await import('./space3d.js?v=460'); if (isPl(sku) && !S3) S3 = await import('./space3d.js?v=460'); if (isPg(sku) && pgThemed(sku)) await pgTheme(); }
function plItem(sku, m) { m = m || {}; const n = v => +v || 0, l = n(m.l && m.l.min) || 2, w = m.round ? l : n(m.w && m.w.min) || 1.5, mt = (m.materials || [])[0] || {}, c0 = (mt.colours || [])[0];
  return { cat: 'planter', cfgId: sku, pick: sku, cfg: { l, w, material: mt.name, colour: c0 && (c0.name || c0) }, w: l, d: w, h: n(m.ht) || 2, x: 0, z: 0, rot: 0 }; }
export function arModel(sku, o, pm) {
  if (!arHas(sku)) return null;
  let m;
  if (isPg(sku)) m = pergolaModel(sku, Object.assign({}, PG_O, o || {})).g;
  else if (isCb(sku)) { const c = pm && pm.cabin; if (!c || !c.layout) return null; const lay = (o && o.layout) || c.layout; m = cabinModel(c, lay).g; ['labels', 'hits'].forEach(n => { const x = m.getObjectByName(n); if (x && x.parent) x.parent.remove(x); }); if (c.theme && S3 && S3.cabTheme) S3.cabTheme(m, c.theme, lay); thin(m, 70); bake(m); }
  else if (isFn(sku)) m = furnModel(furnSpec(sku, pm || {}, o || {})).g;
  else if (isPl(sku)) { if (!S3) return null; m = S3.itemsGroup([Object.assign(plItem(sku, pm), o || {})], { site: {}, kind: 'terrace' }).g; bake(m); }
  else if (grHas(sku)) m = grModel(sku, o || {}, 0, 0, 0, ((pm && pm.sizes) || []).map(z => z.label));
  else m = rtsModel(sku);
  if (!m) return null;
  return arRoot(m);
}
// 546: any customiser's element (space3d pvPiece) — cleaned, stood on the floor, in metres
export function arRoot(m) {
  if (!m) return null;
  bake(m); clean(m);
  const root = new THREE.Group(); root.add(m);
  // stand it on the floor, centred
  root.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(root);
  if (isFinite(b.min.y)) m.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
  root.scale.setScalar(FT);            // our models are in feet, AR works in metres
  root.updateMatrixWorld(true);
  return root;
}
export async function arUsdz(sku, o, pm) {
  await arLoad(sku);
  const root = arModel(sku, o, pm); if (!root) throw new Error('No 3D model for this product yet');
  const scene = new THREE.Scene(); scene.add(root); scene.updateMatrixWorld(true);
  const buf = await new USDZExporter().parseAsync(scene, { quickLookCompatible: true, maxTextureSize: 1024, ar: { anchoring: { type: 'plane' }, planeAnchoring: { alignment: 'horizontal' } } });
  return new Blob([buf], { type: 'model/vnd.usdz+zip' });
}
export function arStats(sku, o, pm) {
  const root = arModel(sku, o, pm); if (!root) return null; let n = 0, tri = 0;
  root.traverse(o => { if (o.isMesh) { n++; const g = o.geometry; tri += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
  const b = new THREE.Box3().setFromObject(root), s = b.getSize(new THREE.Vector3());
  return { meshes: n, tris: Math.round(tri), m: [s.x, s.y, s.z].map(v => +v.toFixed(3)) };
}

// 546: a customiser's own element, as the customer set it (space3d pvPiece) → USDZ
export async function arUsdzGroup(m) {
  if (m) { m = m.clone(true); thin(m, 120); } const root = arRoot(m); if (!root) throw new Error('No 3D model for this design yet');
  const scene = new THREE.Scene(); scene.add(root); scene.updateMatrixWorld(true);
  const buf = await new USDZExporter().parseAsync(scene, { quickLookCompatible: true, maxTextureSize: 1024, ar: { anchoring: { type: 'plane' }, planeAnchoring: { alignment: 'horizontal' } } });
  return new Blob([buf], { type: 'model/vnd.usdz+zip' });
}
