// outrr design studio — aluminium parapet coping (400, owner: "new aluminium coping product"): the 3 outrr coping designs
// (MTO-CP-FLAT / SLOPE / ROUND) drawn live at the customer's running length, width (6″–12″), colour, profile light
// (none / terrace side / both sides), corners (each turns the run: 1 = L, 2 = U, more = closed) and end caps — on a 3 ft
// terrace parapet. Units: feet, y up; the terrace is +z, the outside of the building −z.
import * as THREE from './vendor/three/three.module.min.js';
import { studioFloor, person } from './studio3d.js?v=10';

const M = {}, IN = v => v / 12;
const mt = (k, o) => M[k] || (M[k] = new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.6 }, o)));
const COL = [[/off-white/i, 0xECE7DC], [/white/i, 0xF3F2EE], [/charcoal/i, 0x3A3B3D], [/black/i, 0x1E1E20], [/bronze/i, 0x5A4632], [/champagne/i, 0xC9B48E], [/grey|gray/i, 0x8A8D90]];
export function copingFinish(name) { const s = name || 'Black'; let c = 0x1E1E20; for (const [re, v] of COL) if (re.test(s)) { c = v; break; }
  return mt('cp' + c, { color: c, roughness: 0.38, metalness: 0.45 }); }
const PROF = { FLAT: 'flat', SLOPE: 'slope', ROUND: 'round' };
export function copingCode(sku) { const c = String(sku || '').replace(/^MTO-CP-/, ''); return PROF[c] ? c : null; }

// the spec from a design + the picks
export function copingSpec(sku, m, o) {
  const gp = (o && o.groups) || {}, gv = re => { const k = Object.keys(gp).find(x => re.test(x)); if (k) return gp[k]; const g = ((m && m.groups) || []).find(x => re.test(x.name)); return g && g.options && g.options[0] ? g.options[0].name : ''; };
  const wm = /(\d{1,2})\s*″/.exec(gv(/^width/i) || ''), lt = gv(/light/i) || '', cn = /(\d)\s*corner/.exec(gv(/corner/i) || ''), ec = /(\d)\s*end/.exec(gv(/end cap/i) || '');
  const mats = (m && m.materials) || [], mat = mats.find(x => x.name === (o || {}).material) || mats[0] || {}, col = (o && o.colour) || ((mat.colours || [])[0] || {}).name || 'Black';
  return { prof: PROF[copingCode(sku)] || 'flat', L: Math.max(4, +(o && o.l) || 20), w: wm ? +wm[1] : 6, fin: col, light: /both/i.test(lt) ? 2 : /one|terrace|side/i.test(lt) && !/^no/i.test(lt) ? 1 : 0, corners: cn ? +cn[1] : 0, caps: ec ? +ec[1] : 0 };
}

// the coping's cross-section (z across the wall, y up; 0 = the parapet top, the wall's faces at ±(w − 1″) / 2)
function section(prof, w) {
  const W = IN(w), dr = IN(1.6), h = W / 2, top = IN(0.25), sl = prof === 'slope' ? IN(0.7) : 0, P = [];
  if (prof === 'round') { const r = IN(1.5); P.push([-h, -dr]); for (let i = 0; i <= 10; i++) { const a = Math.PI - i * Math.PI / 2 / 10; P.push([-h + r + r * Math.cos(a), top - r + r * Math.sin(a)]); } }
  else P.push([-h - IN(0.35), -dr], [-h, -dr + IN(0.3)], [-h, top + sl]);
  P.push([h, top], [h, -dr + IN(0.3)], [h + IN(0.35), -dr]);   // the solid section: the wall fills the space under it anyway
  return P;
}
function extrude(sec, len, m) {   // along +x from 0 to len
  const sh = new THREE.Shape(); sec.forEach(([z, y], i) => i ? sh.lineTo(-z, y) : sh.moveTo(-z, y));
  const geo = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false, curveSegments: 4 }); geo.rotateY(Math.PI / 2);   // shape x (= −z) → world z, depth → world +x
  const ms = new THREE.Mesh(geo, m); ms.castShadow = true; ms.receiveShadow = true; return ms;
}
let GLOW = null;
function glowMat() { if (GLOW) return GLOW; const c = document.createElement('canvas'); c.width = 8; c.height = 64; const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 64);
  gr.addColorStop(0, 'rgba(255,200,140,0.8)'); gr.addColorStop(0.2, 'rgba(255,184,107,0.35)'); gr.addColorStop(0.6, 'rgba(255,184,107,0.08)'); gr.addColorStop(1, 'rgba(255,184,107,0)'); x.fillStyle = gr; x.fillRect(0, 0, 8, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (GLOW = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); }
const LED = () => mt('cpled', { color: 0xFFE2B8, emissive: 0xFFB86B, emissiveIntensity: 0.9, roughness: 0.4 });

// one straight run of parapet + coping along +x from 0 to len, the wall centred on z = 0, h high
function run(g, len, sp, fm, h, ext0, ext1, pre) {
  pre = pre || 0;
  const W = IN(sp.w), tw = Math.max(IN(4.5), W - IN(1)), wm = mt('wall', { color: 0xE6E1D8, roughness: 0.95 });
  const b = new THREE.Mesh(new THREE.BoxGeometry(len + pre, h, tw), wm); b.position.set((len - pre) / 2, h / 2, 0); b.castShadow = b.receiveShadow = true; g.add(b);
  const c = extrude(section(sp.prof, sp.w), len + ext0 + ext1, fm); c.position.set(-ext0, h, 0); g.add(c);
  const sides = sp.light === 2 ? [1, -1] : sp.light === 1 ? [1] : [];
  sides.forEach(s => { const z = s * (W / 2 - IN(0.2)); const led = new THREE.Mesh(new THREE.BoxGeometry(len - 0.2, IN(0.35), IN(0.5)), LED()); led.position.set(len / 2, h - IN(1.5), z); g.add(led);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(len - 0.2, 1.8), glowMat()); gl.position.set(len / 2, h - IN(1.6) - 0.9, s * (tw / 2 + 0.02)); if (s < 0) gl.rotation.y = Math.PI; gl.visible = false; gl.userData.nightOnly = 1; g.add(gl); });
}

// the terrace: a back parapet (+ returns for corners) with the coping on it, tiles, a person for scale
export function copingStudio(sp) {
  const S = new THREE.Group(), fm = copingFinish(sp.fin), h = 3, nc = Math.min(3, sp.corners || 0), W = IN(sp.w);
  const ret = nc ? Math.max(4, Math.min(10, sp.L * 0.25)) : 0, F = Math.max(6, sp.L - ret * Math.min(nc, 2)), D = nc ? ret + 2 : 9, ov = W / 2;
  const n0 = S.children.length; studioFloor(S, -F / 2 - 2, 0, F + 4, Math.max(D, 9) + 2);
  const back = new THREE.Group(); back.position.set(-F / 2, 0, 0); S.add(back); run(back, F, sp, fm, h, nc ? ov : 0, nc > 1 ? ov : 0);
  for (let i = 0; i < Math.min(nc, 2); i++) { const r = new THREE.Group(); S.add(r);   // a return down each side, towards the terrace (+z)
    if (i === 0) { r.rotation.y = Math.PI / 2; r.position.set(-F / 2, 0, ret); } else { r.rotation.y = -Math.PI / 2; r.position.set(F / 2, 0, ov); }   // the terrace side (local +z) faces inwards
    run(r, ret - ov, sp, fm, h, 0, 0, i === 0 ? 0 : ov); if (i === 0) r.children[0].geometry = new THREE.BoxGeometry(ret, h, Math.max(IN(4.5), W - IN(1))), r.children[0].position.x = ret / 2; }
  // end caps: a plate on each open end of the run
  const ends = []; if (!nc) ends.push([-F / 2, 0, 1], [F / 2, 0, 1]); else if (nc === 1) ends.push([F / 2, 0, 1], [-F / 2, ret, 0]); else ends.push([-F / 2, ret, 0], [F / 2, ret, 0]);
  ends.slice(0, sp.caps).forEach(([x, z, ax]) => { const p = new THREE.Mesh(new THREE.BoxGeometry(ax ? IN(0.3) : W + IN(0.6), IN(2), ax ? W + IN(0.6) : IN(0.3)), fm); p.position.set(x + (ax ? Math.sign(x) * IN(0.15) : 0), h - IN(0.6), z + (ax ? 0 : IN(0.15))); S.add(p); });
  if (!globalThis.__cpHero) person(S, Math.min(0, F / 2 - 9), 3.2, 0.3);   // __cpHero: product renders without the figure
  return { g: S, L: F, D: Math.max(D, 9), H: h, ret, span: Math.max(F, 10) };
}
