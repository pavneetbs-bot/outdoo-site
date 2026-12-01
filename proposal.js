// 277 (owner): the plan's proposal — an estimate worked out from the planner's own layout (sizes × a Premium / Luxury rate card,
// company_settings.prop_rates, editable in admin → Settings → Proposal rates; these are the defaults), one figure per tier (+ GST as
// applicable), furniture and plants as add-ons, a 3D bird's-eye with numbered labels, Summary + Detailed tabs and a PDF.
// Brand: the Premium total at or above lw_min → a LifeWall proposal (full scope); below → an outrr proposal without civil, tiles,
// electrical, plumbing, paint, waterproofing, dismantling or stone work.
// g: s structures · f floor · li lighting · c civil & services · fu furniture (add-on) · pl plants (add-on); u: sqft / rft / nos / area (per sq ft of terrace)
// lw: LifeWall scope only (left out of an outrr proposal). p / l = Premium / Luxury rate; ps / ls = what each tier is.
// 264 (owner, 30 Nov – 1 Dec): rates from LifeWall's Flow estimates + the owner's answers (doc "planner-rates-decisions"). a: 1 = as per actual (no rate; the BOQ after design + drawings), u 'pct' = % of the project's structures + floor + lights + civil.
export const RATES = { v: 2, design_pct: 10, design_pct_hi: 8, design_hi_from: 2000000, lw_min: 1000000, valid_days: 7, early_hours: 48, early_pct: 5, early_max: 25000, items: {
  cabin: { n: 'Cabin', g: 's', u: 'sqft', p: 2000, l: 2000, ps: 'Priced part by part from the cabin design: MS base, 18 mm cement fibre board, Aerocon walls, glass, doors, PUF roof, projection — installed', ls: 'Same parts — upgrades as chosen in the cabin studio' },
  pergola: { n: 'Pergola', g: 's', u: 'sqft', p: 900, l: 1400, ps: 'MS frame (3″ posts + frame, 2″ rafters), powder coated, polycarbonate roof — installed', ls: 'MS frame, powder coated, 10.38 laminated glass roof' },
  pg_louvre: { n: 'Louvre ceiling under the pergola', g: 's', u: 'sqft', p: 550, l: 550, ps: 'Aluminium louvres under the roof', ls: 'Aluminium louvres under the roof' },
  deck: { n: 'WPC deck', g: 's', u: 'sqft', p: 700, l: 700, ps: 'WPC boards on a fabricated MS frame', ls: 'WPC boards on a fabricated MS frame' },
  bar: { n: 'Bar counter', g: 's', u: 'rft', p: 12425, l: 12425, ps: 'With storage — ₹3,550 / sq ft of front (3′ 6″ high)', ls: 'With storage — ₹3,550 / sq ft of front (3′ 6″ high)' },
  counter: { n: 'Food counter', g: 's', u: 'rft', p: 9450, l: 9450, ps: 'With storage — ₹3,150 / sq ft of front (3 ft high)', ls: 'With storage — ₹3,150 / sq ft of front (3 ft high)' },
  fbench: { n: 'Fixed seating', g: 's', u: 'rft', p: 5250, l: 5250, ps: 'Built-in seat with backrest — ₹10,500 per seat (2 ft)', ls: 'Built-in seat with backrest — ₹10,500 per seat (2 ft)' },
  w_wall: { n: 'Water wall (wall fall)', g: 's', u: 'rft', p: 10500, l: 10500, ps: 'Wall fall mechanism', ls: 'Wall fall mechanism' },
  w_cascade: { n: 'Cascade', g: 's', u: 'nos', p: 23000, l: 23000, ps: 'Cascade mechanism', ls: 'Cascade mechanism' },
  w_geyser: { n: 'Pop-up / geyser jets', g: 's', u: 'nos', p: 18500, l: 18500, ps: 'Per nozzle', ls: 'Per nozzle' },
  w_rain: { n: 'Rain curtain', g: 's', u: 'rft', p: 24000, l: 24000, ps: 'Rain curtain mechanism', ls: 'Rain curtain mechanism' },
  w_frame: { n: 'Rain curtain top frame (U shape)', g: 's', u: 'rft', p: 1500, l: 3500, ps: 'MS, powder coated', ls: 'Stainless steel' },
  w_tank: { n: 'Water tank (basin)', g: 's', u: 'sqft', p: 1634, l: 1634, ps: 'Civil tank, waterproofed, tiles / stone', ls: 'Civil tank, waterproofed, tiles / stone' },
  w_back: { n: 'Wall behind the water feature', g: 's', u: 'sqft', p: 950, l: 950, ps: 'Civil wall with tile / stone', ls: 'Civil wall with tile / stone' },
  w_pump: { n: 'Fountain pump', g: 's', u: 'nos', p: 18500, l: 18500, ps: 'One per water feature', ls: 'One per water feature' },
  w_light: { n: 'Underwater lights', g: 's', u: 'nos', p: 5500, l: 5500, ps: 'One per 3 ft', ls: 'One per 3 ft' },
  feature: { n: 'Feature wall', g: 's', u: 'sqft', p: 950, l: 950, ps: 'Civil with tile / stone (₹1,250 fabricated, by theme)', ls: 'Civil with tile / stone (₹1,250 fabricated, by theme)' },
  graffiti: { n: 'Graffiti wall', g: 's', u: 'sqft', p: 550, l: 550, ps: 'Hand-painted mural', ls: 'Hand-painted mural' },
  vgarden: { n: 'Vertical garden', g: 's', u: 'sqft', p: 900, l: 900, ps: 'Frame, planters, drip line and plants', ls: 'Frame, planters, drip line and plants' },
  jacuzzi: { n: 'Jacuzzi', g: 's', u: 'nos', p: 0, l: 0, a: 1, ps: 'Outdoor spa — by brand', ls: 'Outdoor spa — by brand' },
  privacy: { n: 'Privacy screens', g: 's', u: 'sqft', p: 550, l: 550, ps: 'By the design: WPC ₹550 · CNC WPC ₹590 · HPL ₹750 · CNC MS ₹850', ls: 'By the design: WPC ₹550 · CNC WPC ₹590 · HPL ₹750 · CNC MS ₹850' },
  shaftcover: { n: 'Shaft cover', g: 's', u: 'sqft', p: 550, l: 550, ps: 'With MS frame: polycarbonate ₹550 · walk-on glass ₹1,500 · MS grating ₹800 · louvres ₹950', ls: 'Same' },
  pipecover: { n: 'Pipe cover', g: 's', u: 'sqft', p: 550, l: 550, ps: 'Opening cover: cement board ₹550 · MS jali ₹850 · aluminium louvres ₹1,100 · WPC ₹650', ls: 'Same' },
  mstair: { n: 'Stairs to the stairs-room roof', g: 's', u: 'nos', p: 80000, l: 80000, ps: 'Ladder ₹18,000 · MS stair ₹80,000 · spiral ₹1,10,000', ls: 'Same' },
  stair_ref: { n: 'Old stairs refurbished', g: 'c', u: 'nos', p: 8000, l: 8000, ps: 'Rust removed, repaired, painted', ls: 'Same' },
  rack: { n: 'Bottle rack', g: 's', u: 'sqft', p: 1250, l: 1250, ps: 'Bottle rack with lights', ls: 'Bottle rack with lights' },
  accover: { n: 'AC unit cover', g: 's', u: 'nos', p: 18000, l: 18000, ps: 'outrr AC cover', ls: 'outrr AC cover' },
  wroom: { n: 'Washroom (porta cabin)', g: 's', u: 'sqft', p: 2000, l: 2000, ps: 'Priced part by part from the cabin design', ls: 'Same' },
  staffr: { n: 'Staff room (porta cabin)', g: 's', u: 'sqft', p: 2000, l: 2000, ps: 'Priced part by part from the cabin design', ls: 'Same' },
  sroom: { n: 'Storage room (porta cabin)', g: 's', u: 'sqft', p: 2000, l: 2000, ps: 'Priced part by part from the cabin design', ls: 'Same' },
  proom: { n: 'Pantry room (porta cabin)', g: 's', u: 'sqft', p: 2000, l: 2000, ps: 'Priced part by part from the cabin design', ls: 'Same' },
  cab_fill: { n: 'Cabin site filler', g: 's', u: 'sqft', p: 0, l: 0, a: 1, ps: 'Closing the gap to a slanted / stepped wall', ls: 'Same' },
  cab_ext: { n: 'Cabin extended into the gap (site-built)', g: 's', u: 'sqft', p: 0, l: 0, a: 1, ps: 'Gap joined into the cabin', ls: 'Same' },
  chajja_cut: { n: 'Chajja cutting (for the cabin)', g: 'c', u: 'rft', p: 0, l: 0, a: 1, ps: 'RCC chajja cut back, edge plastered + waterproofed', ls: 'Same' },
  turf: { n: 'Grass', g: 'f', u: 'sqft', p: 55, l: 165, ps: 'Artificial grass', ls: 'Natural grass' },
  floor_base: { n: 'Main floor', g: 'f', u: 'sqft', p: 95, l: 120, lw: 1, ps: 'Tiles laid ₹95 / stone laid ₹120 by the floor picked (tiles / stone by you)', ls: 'Same as Premium — by the floor picked' },
  floor_feat: { n: 'Pattern floor (paths, borders, rugs)', g: 'f', u: 'sqft', p: 124, l: 156, lw: 1, ps: 'Main floor + 30% for the pattern', ls: 'Main floor + 30% for the pattern' },
  pcc: { n: 'PCC / screed under the new floor', g: 'f', u: 'sqft', p: 68, l: 68, lw: 1, ps: 'Levelled PCC base', ls: 'Levelled PCC base' },
  gravel: { n: 'Pebble bed', g: 'f', u: 'sqft', p: 100, l: 100, lw: 1, ps: 'Pebbles on a membrane', ls: 'Pebbles on a membrane' },
  peb_border: { n: 'Pebble border', g: 'f', u: 'sqft', p: 929, l: 929, lw: 1, ps: 'Civil border filled with pebbles', ls: 'Same' },
  stone: { n: 'Stepping stones', g: 'f', u: 'nos', p: 1800, l: 3000, lw: 1, ps: 'Sandstone / slate', ls: 'Natural stone, cut and set' },
  bed: { n: 'Built planter beds', g: 'f', u: 'rft', p: 4086, l: 4086, lw: 1, ps: 'Civil planter — ₹2,043 / sq ft of face (2 ft)', ls: 'Same' },
  lt_spike: { n: 'Spike lights', g: 'li', u: 'nos', p: 1450, l: 1450, lw: 1, ps: 'Warm white spike lights', ls: 'Same' },
  lt_strip: { n: 'Strip / profile lights', g: 'li', u: 'rft', p: 168, l: 168, lw: 1, ps: '₹550 per running metre', ls: 'Same' },
  lt_oneway: { n: 'One-way lights', g: 'li', u: 'nos', p: 650, l: 650, lw: 1, ps: 'Screen / up-lights', ls: 'Same' },
  lt_twoway: { n: 'Up-down wall lights', g: 'li', u: 'nos', p: 750, l: 750, lw: 1, ps: 'Two-way wall lights', ls: 'Same' },
  lt_inflr: { n: 'In-floor path lights', g: 'li', u: 'nos', p: 1450, l: 1450, lw: 1, ps: 'Flush in-ground lights along the path', ls: 'Same' },
  waterproof: { n: 'Waterproofing', g: 'c', u: 'area', p: 90, l: 120, lw: 1, ps: 'Chemical waterproofing', ls: 'APP membrane waterproofing' },
  elec: { n: 'Electrical works', g: 'c', u: 'pct', p: 6, l: 6, lw: 1, ps: 'Wiring, points, DB — % of the project, changes with the design', ls: 'Same' },
  plumb: { n: 'Plumbing works', g: 'c', u: 'pct', p: 3, l: 3, lw: 1, ps: 'Water + drain points — % of the project, changes with the design', ls: 'Same' },
  paint: { n: 'Painting (parapet & walls)', g: 'c', u: 'sqft', p: 45, l: 80, lw: 1, ps: 'Exterior emulsion', ls: 'Texture / premium exterior' },
  walltiles: { n: 'Old wall tiles off + plaster', g: 'c', u: 'sqft', p: 60, l: 60, lw: 1, ps: 'Tiles removed, wall plastered', ls: 'Same' },
  coping: { n: 'Parapet coping (aluminium)', g: 'c', u: 'rft', p: 720, l: 920, lw: 1, ps: 'Factory-made aluminium coping 9″, powder coated, installed', ls: 'Same with a fitted profile light' },
  dismantle: { n: 'Old floor taken out + debris', g: 'c', u: 'area', p: 0, l: 0, lw: 1, a: 1, ps: 'Old floor out, debris removed', ls: 'Same' },
  takedown: { n: 'Taking down old things', g: 'c', u: 'nos', p: 0, l: 0, lw: 1, a: 1, ps: 'Old structures taken down, debris removed', ls: 'Same' },
  refurbx: { n: 'Refurbishing existing things', g: 'c', u: 'nos', p: 0, l: 0, a: 1, ps: 'Existing things repaired, cleaned, polished / painted', ls: 'Same' },   // 405
  seep_grout: { n: 'Seepage: grouting the floor joints', g: 'c', u: 'area', p: 35, l: 35, lw: 1, ps: 'Open joints cleaned, epoxy / polymer grout', ls: 'Same' },
  seep_redo: { n: 'Seepage: floor out, waterproofing, floor relaid', g: 'c', u: 'area', p: 180, l: 280, lw: 1, ps: 'Old floor removed, cementitious waterproofing, screed', ls: 'PU / membrane system, screed, warranty' },
  seep_slab: { n: 'Seepage: dug to the slab, waterproofed from there', g: 'c', u: 'area', p: 260, l: 380, lw: 1, ps: 'Down to the slab, treatment, new screed', ls: 'Membrane on the slab, protection screed, warranty' },
  heat: { n: 'Heatproofing', g: 'c', u: 'area', p: 0, l: 0, lw: 1, a: 1, ps: 'Heat-reflective coating / insulation', ls: 'Same' },
  refurb: { n: 'Floor refurbishing', g: 'c', u: 'area', p: 0, l: 0, lw: 1, a: 1, ps: 'Repair, polish', ls: 'Same' },
  works: { n: 'Site works', g: 'c', u: 'nos', p: 0, l: 0, lw: 1, a: 1, ps: 'As listed', ls: 'As listed' },
  sofa: { n: 'Sofa set', g: 'fu', u: 'nos', p: 120000, l: 250000, ps: 'Rope / MS frame, outdoor fabric', ls: 'Aluminium / teak, quick-dry premium fabric' },
  dining: { n: 'Dining set', g: 'fu', u: 'nos', p: 90000, l: 180000, ps: '6 seater, MS / rope', ls: '6 seater, teak / aluminium' },
  chair: { n: 'Chairs', g: 'fu', u: 'nos', p: 12000, l: 25000, ps: 'Outdoor chair', ls: 'Designer outdoor chair' },
  table: { n: 'Tables', g: 'fu', u: 'nos', p: 15000, l: 35000, ps: 'Side / coffee table', ls: 'Stone / teak table' },
  stool: { n: 'Bar chairs', g: 'fu', u: 'nos', p: 8000, l: 18000, ps: 'MS bar chair', ls: 'Designer bar chair' },
  swing: { n: 'Swing', g: 'fu', u: 'nos', p: 45000, l: 95000, ps: 'Swing / egg chair on a stand', ls: 'Designer cocoon / swing bed' },
  umbrella: { n: 'Umbrella', g: 'fu', u: 'nos', p: 35000, l: 90000, ps: 'Centre-pole umbrella', ls: 'Cantilever umbrella, LED' },
  firepit: { n: 'Fire pit', g: 'fu', u: 'nos', p: 40000, l: 95000, ps: 'Wood / bio-ethanol fire pit', ls: 'Gas fire pit / table' },
  sculpture: { n: 'Sculpture', g: 'fu', u: 'nos', p: 40000, l: 120000, ps: 'FRP / metal sculpture', ls: 'Stone / bronze-finish sculpture' },
  bench: { n: 'Bench', g: 'fu', u: 'rft', p: 8000, l: 16000, ps: 'Outdoor bench', ls: 'Teak / stone bench' },
  rug: { n: 'Outdoor rugs', g: 'fu', u: 'nos', p: 15000, l: 35000, ps: 'Outdoor rug', ls: 'Handwoven outdoor rug' },
  decor: { n: 'Lanterns, poufs & decor', g: 'fu', u: 'nos', p: 15000, l: 35000, ps: 'Lanterns, string lights, cushions', ls: 'Designer lanterns, poufs, throws' },
  plant: { n: 'Plants', g: 'pl', u: 'nos', p: 2500, l: 5000, ps: 'outrr store price of the picked plant', ls: 'outrr store price of the picked plant' },
  planter_frp: { n: 'FRP planter troughs', g: 'pl', u: 'nos', p: 12000, l: 22000, ps: 'FRP trough with plants', ls: 'Premium FRP / corten trough with plants' },
  planter: { n: 'Planters', g: 'pl', u: 'nos', p: 4000, l: 9000, ps: 'Planter with plant', ls: 'Designer planter with plant' } } };

const G = [['s', 'Structures & features'], ['f', 'Flooring & landscape'], ['li', 'Lighting'], ['c', 'Civil & services'], ['fu', 'Furniture & decor'], ['pl', 'Plants & planters']];
const OUT_SCOPE = 'civil work, tiles, electrical, plumbing, painting, waterproofing, dismantling and stone work';
const r0 = v => Math.round(v), inr = n => '₹' + Math.round(n).toLocaleString('en-IN'), e = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fi = v => { const t = Math.round(v * 12), f = Math.floor(t / 12), i = t % 12; return i ? `${f}′ ${i}″` : `${f}′`; };
const foot = it => { const r = (+it.rot || 0) % 180; return r ? [+it.d, +it.w] : [+it.w, +it.d]; };
const shoe = p => Math.abs(p.reduce((a, q, i) => { const n = p[(i + 1) % p.length]; return a + q[0] * n[1] - n[0] * q[1]; }, 0) / 2);
export function mergeRates(db) { const R = JSON.parse(JSON.stringify(RATES)); if (db && typeof db === 'object' && (+db.v || 1) >= RATES.v) {   /* 264: a rate card saved before v2 (old estimates) is ignored */ Object.keys(db).forEach(k => { if (k !== 'items') R[k] = db[k]; }); Object.entries(db.items || {}).forEach(([k, v]) => { R.items[k] = Object.assign({}, R.items[k] || {}, v); }); } return R; }

// the things on the plan, numbered (what the 3D labels and the list show)
export function things(plan) { const out = []; let n = 0;
  (plan.items || []).forEach((it, idx) => { if (!it || it.old) return; const k = key(it); if (!k) return; const rt = RATES.items[k] || {}; const q = qty(it, k);
    const [w, d] = foot(it), big = ['s', 'fu'].includes(rt.g) && !['chair', 'stool', 'table', 'decor'].includes(k);
    out.push({ idx, k, it, q, n: big ? ++n : 0, label: it.label && !/^(Existing|undefined)/.test(it.label) ? it.label.replace(/ —.*$/, '') : rt.n, size: rt.u === 'nos' ? '' : w && d ? `${fi(w)} × ${fi(d)}` : '' }); });
  return out; }
function key(it) { const c = it.cat;
  if (c === 'privacy') return it.pipe ? 'pipecover' : 'privacy';
  if (c === 'planter') return it.frp ? 'planter_frp' : 'planter';
  if (c === 'water') return 'w_' + ({ rain: 'rain', geyser: 'geyser', cascade: 'cascade' }[it.mech] || 'wall');   // 264: the water mechanism is the numbered line; tank / wall / pump / lights follow it
  if (c === 'lights') return null; if (c === 'turf') return 'turf'; if (c === 'pathway') return null;
  if (c === 'works') return 'works';
  return RATES.items[c] ? c : null; }
function qty(it, k) { const [w, d] = foot(it), L = Math.max(w, d), h = +it.h || 0;
  switch (k) {
    case 'cabin': case 'pergola': case 'deck': case 'shaftcover': case 'turf': case 'wroom': case 'staffr': case 'sroom': case 'proom': return w * d;
    case 'bar': return it.shape === 'L' ? w + d : it.shape === 'curve' ? L * 1.3 : L;
    case 'fbench': return it.shape === 'curve' ? L * 1.57 : L;
    case 'counter': case 'bench': case 'w_wall': case 'w_rain': return L;
    case 'w_cascade': return 1;
    case 'w_geyser': return Math.max(1, Math.round(L / 2));
    case 'rack': return L * (h || 6);
    case 'feature': case 'graffiti': case 'vgarden': return L * (h || 8);
    case 'pipecover': return L * (h || 9);
    case 'privacy': return (it.zone ? Math.abs(it.zone[1] - it.zone[0]) : L) * (h || (it.mode === 'tank' ? 6 : 3));
    case 'sofa': return Math.min(1.8, Math.max(0.6, (w * d) / 60));
    case 'dining': return Math.min(1.8, Math.max(0.6, L / 8));
    default: return 1; } }
// 264 (owner): rates that depend on what the thing is made of
const SCR_RATE = { tropical: 550, boho: 550, fusion: 550, santorini: 590, modern: 750, turkish: 850 };   // WPC / CNC WPC / HPL / CNC MS by the theme's screen
const FAB_FEAT = { modern: 1, fusion: 1 };   // fabricated feature walls (else civil + tile / stone)
const PIPE_RATE = { cement: 550, jali: 850, louvre: 1100, wpc: 650 }, SHAFT_RATE = { poly: 550, glass: 1500, grill: 800, louvre: 950 }, MST_RATE = { ladder: 18000, ms: 80000, spiral: 110000 };
const PR = () => (typeof window !== 'undefined' && window.PRODS) || (typeof PRODS !== 'undefined' ? PRODS : {}) || {};
function storePrice(it) { const id = it.sku || it.cfgId || it.pick; const p = id && PR()[id]; if (!p || p.cz) return null; const v = typeof window !== 'undefined' && window.baseP ? window.baseP(id) : p.p; return +v > 0 ? +v : null; }
// 380 (owner): Luxury = the same cabin with upgraded parts — walls 75 mm, double glass (DGU), wooden planks instead of vinyl, PVC wooden instead of PVC grid ceiling, WPC 32 mm solid doors (never a downgrade)
function cabLux(c, l0) { const l = JSON.parse(JSON.stringify(l0 || {})), A = a => Array.isArray(a) ? a : [], nm = (a, re) => (A(a).find(x => re.test(x.name)) || {}).name, up = [];
  const p75 = nm(c.panels, /75/); if (p75 && !/75/.test(l.panel || '')) { l.panel = p75; up.push('walls 75 mm'); }
  const g = l.glass || (A(c.glasses)[0] || {}).name || ''; if (!/dgu|double|frost/i.test(g)) { const d = /secur|lamin/i.test(g) ? nm(c.glasses, /dgu.*secur|dgu.*lamin/i) : nm(c.glasses, /dgu|double/i); if (d) { l.glass = d; up.push('double glass'); } }
  const fl = l.floor || (A(c.floors)[0] || {}).name || ''; if (/vinyl/i.test(fl)) { const w = nm(c.floors, /plank|laminate|wood/i); if (w) { l.floor = w; up.push('wooden planks floor'); } }
  if (/pvc grid/i.test(l.ceiling_type || '') || (!l.ceiling_type && ((l.items || {}).ceiling > 0))) { const w = nm(c.ceilings, /pvc wood/i); if (w) { l.ceiling_type = w; up.push('PVC wooden ceiling'); } }
  const sd = nm(c.sdoors, /32/); if (sd && l.sdoor !== sd) { l.sdoor = sd; up.push('WPC 32 mm doors'); }
  return { l, up }; }
function cabGlassArea(c, l) { const A = a => Array.isArray(a) ? a : [], B = k => A(c.bays).find(b => b.key === k), H = +l.hclear > 6 ? +l.hclear : /^10/.test(l.height || '') ? 10 : 8.5, o = { all: 0, glass: 0 };   /* 271: door / window / glass area of a cabin layout */
  ['front', 'right', 'back', 'left', 'cut'].forEach(sd => { const ks = A((l.walls || {})[sd]); if (!ks.length) return; const len = sd === 'front' || sd === 'back' ? +l.L : sd === 'cut' ? 0 : +l.W, bw = len ? len / ks.length : +c.bay || 4;
    ks.forEach((k, i) => { const b = B(k); if (!b) return; if (k === 'window') { const z = (l.winsz || {})[sd + ':' + i] || [2.5, 3.5], a = Math.min(+z[0] || 2.5, bw - 0.3) * Math.min(+z[1] || 3.5, 7); o.all += a; o.glass += a; }
      else if (b.glass || b.door) { const a = bw * (+b.sp || 1) * Math.min(H, 7.5); o.all += a; if (b.glass) o.glass += a; } }); });
  return o; }
function cabPrice(it, T) { try { const p = it.sku && PR()[it.sku], c = p && p.cz && p.cz.cabin; if (!c || !it.layout || typeof window === 'undefined' || !window.mtoCabin) return null; const x = T === 'l' ? cabLux(c, it.layout) : { l: it.layout, up: [] }, q = window.mtoCabin(c, x.l); if (!q || !q.ok) return null;
    const parts = (q.lines || []).filter(l => +l.amount && !/^Spec/.test(l.name)); let amt = q.total;
    if (T === 'l') { const g = cabGlassArea(c, x.l), ex = [];   /* 271 (owner): Luxury = Vitco premium aluminium doors / windows +₹250 / sq ft, 8 mm toughened +₹60 / sq ft where the glass stays single */
      if (g.all > 0) ex.push({ name: 'Vitco premium aluminium doors & windows · ' + Math.ceil(g.all) + ' sq ft at ₹250', amount: Math.round(g.all * 250) });
      if (g.glass > 0 && !/dgu|double/i.test(x.l.glass || (c.glasses || [])[0]?.name || '')) ex.push({ name: '8 mm toughened glass · ' + Math.ceil(g.glass) + ' sq ft at ₹60', amount: Math.round(g.glass * 60) });
      ex.forEach(e => { parts.push(e); amt += e.amount; }); if (g.all > 0) x.up.push('Vitco doors & windows'); if (ex.length > 1) x.up.push('8 mm glass'); }
    return { amt, spec: x.up.length ? 'Upgraded: ' + x.up.join(', ') : 'As designed', parts }; } catch (e) { return null; } }
// lights counted from the plan (Flow rates per fitting)
function lightCount(plan) { const t = plan.site || {}, lv = t.light || 'soft', full = lv === 'full', o = { lt_spike: 0, lt_strip: 0, lt_oneway: 0, lt_twoway: 0, lt_inflr: 0 }; if (lv === 'none') return o;
  (plan.items || []).forEach(it => { if (!it || it.old) return; const [w, d] = foot(it), L = Math.max(w, d), c = it.cat;
    if (c === 'pergola' || c === 'deck') o.lt_strip += 2 * (w + d);
    else if (c === 'bar' || c === 'counter' || c === 'fbench') o.lt_strip += it.shape === 'L' ? w + d : L;
    else if (c === 'feature' || c === 'vgarden' || c === 'graffiti') { o.lt_strip += L; o.lt_oneway += Math.ceil(L / 3); }
    else if (c === 'privacy' && !it.pipe) { const zl = it.zone ? Math.abs(it.zone[1] - it.zone[0]) : L; if (t.scrLite === 'profile') o.lt_strip += zl; else if (t.scrLite !== 'none') o.lt_oneway += Math.ceil(zl / 4); }
    else if (full && (c === 'plant' || c === 'planter')) o.lt_spike += it.frp ? 2 : 1;
    else if (c === 'cabin' || c === 'wroom' || c === 'staffr' || c === 'sroom' || c === 'proom') o.lt_twoway += 2; });
  (t.blocks || []).filter(b => b.type === 'mumty' || b.type === 'room' || b.type === 'lift').filter(b => !(t.gone || []).includes(b.id)).forEach(b => { o.lt_twoway += full ? Math.max(2, Math.round(2 * (b.w + b.d) / 8)) : 2; });
  const f = t.floor || {}; if (f.plights !== false) { const pl = (f.zones || []).filter(z => z.run && !z.eonly).reduce((a, z) => a + Math.max(+z.w || 0, +z.d || 0), 0); o.lt_inflr += Math.floor(pl / 5); }
  return o; }

// the estimate for one tier
export function calc(plan, R, tier, brandLW, dpFix) { const t = plan.site || {}, f = t.floor || {}, T = tier === 'l' ? 'l' : 'p', lines = [], th = ((plan.su || {}).thm || '').replace('contemporary', 'fusion');
  // add(key, qty, note, number, own rate, own spec): one line per key (numbered things keep their own line); a: 1 = as per actual
  const add = (k, q, note, num, rate0, spec0) => { const rt = R.items[k]; if (!rt || !(q > 0)) return; if (rt.lw && !brandLW) return; const act = !!rt.a, rate = act ? 0 : rate0 != null ? rate0 : +rt[T] || 0;
    const ex = lines.find(x => x.k === k && !num && !x.num && x.rate === rate); if (ex) { ex.q += q; ex.amt += q * rate; return; }
    lines.push({ k, g: rt.g, n: rt.n, u: rt.u, q, rate, amt: q * rate, spec: spec0 || rt[T + 's'], note, num, act }); };
  const lump = (k, amt, note, num, n, sp, parts) => { const rt = R.items[k]; if (!rt || !(amt > 0)) return; if (rt.lw && !brandLW) return; lines.push({ k, g: rt.g, n: n || rt.n, u: 'lump', q: 1, rate: amt, amt, spec: sp || rt[T + 's'], note, num, parts }); };
  // terrace area (the outline less the roof's blocks)
  const pw = +t.pw || 0, pd = +t.pd || 0, out = Array.isArray(t.outline) && t.outline.length > 2 ? t.outline : [[0, 0], [pw, 0], [pw, pd], [0, pd]];
  const blocks = (t.blocks || []).filter(b => !(t.gone || []).includes(b.id)), A = Math.max(0, shoe(out) - blocks.reduce((a, b) => a + b.w * b.d, 0));
  const per = out.reduce((a, q, i) => { const n = out[(i + 1) % out.length]; return a + Math.hypot(n[0] - q[0], n[1] - q[1]); }, 0);
  things(plan).forEach(x => { const it = x.it, k = x.k, [w, d] = foot(it), L = Math.max(w, d);
    if (k === 'cabin' || k === 'wroom' || k === 'staffr' || k === 'sroom' || k === 'proom') { const cp = cabPrice(it, T); if (cp) return lump(k, cp.amt, x.size, x.n, x.label, cp.spec, cp.parts); return add(k, x.q, x.size, x.n); }
    if (k === 'pergola') {   /* 380 (owner): Premium = the roof the customer picked (none picked = polycarbonate); Luxury = one step up on top of it — poly → glass, + 4″ frame, an open roof gets the louvre ceiling */
      const cg = (it.cfg || {}).groups || {}, rf = String(cg['Roof covering'] || ''), r0 = /open/i.test(rf) ? 'open' : /glass/i.test(rf) ? 'glass' : 'poly', r = T === 'l' && r0 === 'poly' ? 'glass' : r0, f4 = T === 'l' || /4/.test(String(cg.Frame || '')), lv = /louvre/i.test(String(cg.Ceiling || '')), up = 1 + 0.05 * Math.max(0, Math.ceil((+it.h || 9) - 9));
      const rate = (750 + (f4 ? 100 : 0) + ({ open: 0, poly: 150, glass: 650 })[r]) * up, sp = (f4 ? 'MS frame 4″ posts + frame' : 'MS frame 3″ posts + frame, 2″ rafters') + ', powder coated, ' + ({ open: 'open roof', poly: 'polycarbonate roof', glass: '10.38 laminated glass roof' })[r] + ' — installed';
      add(k, x.q, x.size, x.n, rate, sp); if (lv || FAB_FEAT[th] || (T === 'l' && r === 'open')) add('pg_louvre', x.q, x.size); return; }   /* 400: picked louvre ceiling / 4″ frame count in both tiers */
    if (k === 'feature') return add(k, x.q, x.size, x.n, FAB_FEAT[th] ? 1250 : 950, FAB_FEAT[th] ? 'Fabricated feature wall' : 'Civil with tile / stone');
    if (k === 'privacy') { const S4 = [550, 590, 750, 850], r0 = SCR_RATE[th] || 550, r = T === 'l' ? S4[Math.min(3, S4.indexOf(r0) + 1)] : r0;   /* 380 (owner): Luxury = one material up */ return add(k, x.q, x.size, x.n, r, ({ 550: 'WPC slats on an MS frame', 590: 'CNC-cut WPC on an MS frame', 750: 'HPL on an MS frame', 850: 'CNC-cut MS sheet' })[r] + ' — ₹' + r + ' / sq ft'); }
    if (k === 'pipecover') return add(k, x.q, x.size, x.n, PIPE_RATE[it.pmat] || 550);
    if (k === 'shaftcover') return add(k, x.q, x.size, x.n, (SHAFT_RATE[it.smat] || 550) - ((plan.su || {}).shaftMS === false ? 250 : 0));
    if (k === 'mstair') { const m = t.mstair || {}; return m.state === 'refurb' ? add('stair_ref', 1, x.label, x.n) : add(k, 1, x.label, x.n, MST_RATE[m.type] || 80000); }
    if (/^w_/.test(k)) { add(k, x.q, x.size, x.n); const H = +it.h || 7;   // the water feature's other parts
      if (k !== 'w_geyser') add('w_back', L * H, 'behind ' + x.label); add('w_tank', L * Math.max(2, Math.min(d || 2.5, 4)), x.label); add('w_pump', 1, x.label); add('w_light', Math.max(1, Math.ceil(L / 3)), x.label); if (k === 'w_rain') add('w_frame', L + 2 * H, x.label); return; }
    if (['fu', 'pl'].includes((R.items[k] || {}).g)) { const sp = storePrice(it); if (sp != null) return add(k, 1, x.size, x.n, sp, 'outrr store price'); }
    add(k, x.q, x.size, x.n); });
  // floor from the floor layout (laying only — tiles / stone by you), PCC under every new floor
  let feat = 0, deck = 0, turf = 0, grav = 0, stones = 0, bed = 0, rugs = 0;
  (f.zones || []).forEach(z => { if (z.eonly || z.s === '#edge') return; const a = z.k === 'prug' ? z.w * z.d : z.k === 'circ' ? Math.PI * z.r * z.r : z.k === 'poly' ? shoe(z.pts) : z.k === 'inlay' ? Math.PI * (z.w / 2) * (z.w / 2) : 0;
    if (z.k === 'stone') stones++; else if (z.k === 'bed') bed += Math.max(z.w, z.d); else if (z.k === 'rug') rugs++; else if (z.k === 'poly' && z.s === 'turf') turf += a; else if (z.k === 'poly' && z.s === 'peb') grav += a; else if (z.wpc) deck += a; else if (z.k !== 'inlay') feat += a; });
  if (f.border && f.border.w) feat += per * f.border.w;
  const base = Math.max(0, A - feat - deck - turf - grav - (things(plan).filter(x => x.k === 'deck').reduce((a, x) => a + x.q, 0)));
  /* 380 (owner): floor laying is the same in both tiers — ₹95 tiles / ₹120 stone, by the floor the customer picked */
  const stn = /sand|flag|kota|trav|stone|granite|marble|crazy|cobble|lime|boho_field/i.test(String(f.lay || '')), fb = stn ? 120 : 95, fsp = stn ? 'Stone laid with fixing material + grout (stone by you)' : 'Tiles laid with fixing material + grout (tiles by you)';
  if (f.lay) { add('floor_base', base, null, null, fb, fsp); add('floor_feat', feat, null, null, Math.round(fb * 1.3), 'Main floor + 30% for the pattern'); add('pcc', base + feat); }
  add('deck', deck); add('turf', turf); add('gravel', grav); add('stone', stones); add('bed', bed);
  if (rugs) add('rug', rugs); if (f.theme) add('decor', 1);
  // lighting: every fitting counted
  Object.entries(lightCount(plan)).forEach(([k, q]) => add(k, q));
  // civil & services
  const su0 = plan.su || {}, sp = su0.seep || {}, sA = sp.has ? A * ({ little: 0.15, some: 0.4, whole: 1 }[sp.amt || 'some'] || 0.4) : 0;   // 278 (owner): seepage + heatproofing
  if (sA) add('seep_' + (['grout', 'redo', 'slab'].includes(sp.fix) ? sp.fix : 'redo'), sA);
  if (su0.heat === 'want') add('heat', A);
  add('waterproof', sp.has && sp.fix !== 'grout' ? Math.max(0, A - sA) : A);
  const wallA = per * (+t.par || 3) + blocks.filter(b => b.type !== 'shaft').reduce((a, b) => a + 2 * (b.w + b.d) * (+b.h || 9), 0); add('paint', wallA);
  if ((su0.rm || {}).walltiles) add('walltiles', wallA);
  { const fq = (plan.items || []).reduce((q, o) => q + (o && o.cat === 'cabin' && !o.old && o.fillOff ? +o.fillSq || 0 : 0), 0); if (fq) add('cab_fill', fq); const fx = (plan.items || []).reduce((q, o) => q + (o && o.cat === 'cabin' && !o.old && !o.fillOff ? Math.ceil(+o.fillArea || 0) : 0), 0); if (fx) add('cab_ext', fx); const cc = (t.cjCut || []).reduce((q, c) => q + (+c.len || 0), 0); if (cc) add('chajja_cut', cc); }   /* 351 */
  if (t.coping && t.coping.state && t.coping.state !== 'old') add('coping', per);
  const fa = su0.flAct; if (fa === 'change' || (su0.rm || {}).floor0) add('dismantle', A); else if (fa === 'refurb') add('refurb', A);
  if ((t.goneIt || []).length || (t.gone || []).length) add('takedown', (t.goneIt || []).length + (t.gone || []).length);
  { const rf = su0.rf || {}, ks = Object.keys(rf).filter(k => rf[k]); if (ks.length) add('refurbx', ks.length, null, null, null, 'Refurbish: ' + ks.map(k => typeof rf[k] === 'string' ? rf[k] : k).join(', ')); }   /* 405 (owner): existing things to refurbish */
  // electrical + plumbing = % of the work (Flow's average)
  const sum = g => lines.filter(x => x.g === g).reduce((a, x) => a + x.amt, 0), core = ['s', 'f', 'li', 'c'].reduce((a, g) => a + sum(g), 0);
  ['elec', 'plumb'].forEach(k => { const rt = R.items[k]; if (!rt || (rt.lw && !brandLW)) return; const pc = +rt[T] || 0; if (pc > 0 && core > 0) lines.push({ k, g: rt.g, n: rt.n, u: 'pct', q: pc, rate: pc, amt: Math.round(core * pc / 100), spec: rt[T + 's'] }); });
  const main = ['s', 'f', 'li', 'c'].reduce((a, g) => a + sum(g), 0), dp = dpFix != null ? dpFix : main >= (+R.design_hi_from || 2000000) ? +(R.design_pct_hi ?? R.design_pct) || 0 : +R.design_pct || 0, design = main * dp / 100;
  return { lines, sums: Object.fromEntries(G.map(([g]) => [g, sum(g)])), main, design, dpct: dp, total: main + design, A, per, actual: lines.filter(x => x.act).map(x => x.n) }; }

export function estimate(plan, R) { const p0 = calc(plan, R, 'p', true), lw = p0.total >= (+R.lw_min || 1000000); const p = lw ? p0 : calc(plan, R, 'p', false); return { lw, p, l: calc(plan, R, 'l', lw, p.dpct) }; }   /* 380: one design-fee % for both tiers, set by the Premium total */

// the 3D labels: number · name · size, above each priced piece
export function tags(plan) { return things(plan).filter(x => x.n).map(x => { const [w, d] = foot(x.it); return { x: +x.it.x + w / 2, z: +x.it.z + d / 2, y: x.k === 'pergola' || x.k === 'cabin' ? 11 : Math.max(+x.it.h || 3, 3) + 1.6, text: `${x.n} · ${x.label}${x.size ? ' · ' + x.size : ''}` }; }); }

// the page: Summary + Detailed (opt.tab), or both for the PDF (opt.print)
export function page(plan, R, E, opt) { opt = opt || {}; const brand = E.lw ? 'LifeWall' : 'outrr', add = opt.add || {}, TH = plan.themeName || '', LY = plan.layoutName || '', who = plan.who || '';
  const today = new Date(), till = new Date(today.getTime() + (+R.valid_days || 7) * 864e5), dt = d => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const tot = T => E[T].total + (add.fu ? E[T].sums.fu : 0) + (add.pl ? E[T].sums.pl : 0), list = things(plan).filter(x => x.n);
  const head = `<div class="pp-h"><div class="pp-logo ${E.lw ? 'lw' : 'or'}">${E.lw ? 'LifeWall<small>Design &amp; build · 300+ outdoor projects</small>' : 'outrr<small>Every outdoor possibility</small>'}</div><div class="pp-meta"><b>Proposal${who ? ' for ' + e(who) : ''}</b><span>${e(plan.name || ((plan.site || {}).kind === 'ground' ? 'Lawn plan' : 'Terrace plan'))} · ${dt(today)}</span><span>${e(TH)} theme · ${e(LY)} floor layout</span><span>Valid till ${dt(till)}</span></div></div>`;
  const tierBox = (T, nm, sub) => `<div class="pp-tier ${T}"><small>${nm}</small><b>${inr(tot(T))}</b><span>+ GST as applicable</span><em>${sub}</em></div>`;
  const offer = `<div class="pp-offer">Book within ${+R.early_hours || 48} hours: extra ${+R.early_pct || 5}% off, up to ${inr(+R.early_max || 25000)}.</div>`;
  const brk = `<table class="pp-t"><thead><tr><th></th><th>Premium</th><th>Luxury</th></tr></thead><tbody>${G.filter(([g]) => g !== 'fu' && g !== 'pl').map(([g, nm]) => E.p.sums[g] || E.l.sums[g] ? `<tr><td>${nm}</td><td>${inr(E.p.sums[g])}</td><td>${inr(E.l.sums[g])}</td></tr>` : '').join('')}<tr><td>Design &amp; drawings (${E.p.dpct}%)</td><td>${inr(E.p.design)}</td><td>${inr(E.l.design)}</td></tr>${['fu', 'pl'].map(g => `<tr class="pp-add${add[g] ? ' on' : ''}"><td><label><input type="checkbox" data-pp="add:${g}"${add[g] ? ' checked' : ''}${opt.print ? ' disabled' : ''}> ${g === 'fu' ? 'Furniture &amp; decor' : 'Plants &amp; planters'} <i>add-on</i></label></td><td>${inr(E.p.sums[g])}</td><td>${inr(E.l.sums[g])}</td></tr>`).join('')}<tr class="pp-tot"><td>Total</td><td>${inr(tot('p'))}</td><td>${inr(tot('l'))}</td></tr></tbody></table>`;
  const scope = E.lw ? `<p>Full design &amp; build by LifeWall: structures, flooring, lighting, civil work, waterproofing, electrical and plumbing points, painting, delivery and installation.</p>` : `<p>Made, delivered and installed by outrr. <b>Not included:</b> ${OUT_SCOPE}. Projects of ${inr(+R.lw_min || 1000000)} and more are done end-to-end by LifeWall.</p>`;
  const notes = `<ul class="pp-n"><li>Prices include delivery and installation. GST extra as applicable.</li><li>This is an estimate from your plan. Final price after the site visit and exact measurements — it changes if the sizes or your requirements change.</li><li>Furniture, decor and plants are optional add-ons, at outrr store prices.</li><li>Tiles / stone for the floors are by you — the price covers laying, fixing material and grout.</li><li>Electrical and plumbing works are a % of the project and change with the final design.</li>${E.p.actual.length ? `<li><b>As per actual</b> — given in the BOQ after design and drawings: ${e(E.p.actual.join(', '))}.</li>` : ''}<li>Valid for ${+R.valid_days || 7} days.</li></ul>`;
  const terms = `<ol class="pp-pay"><li><b>10%</b> to book (adjusted in the final price)</li><li><b>40%</b> after the site visit, measurements and drawings are approved</li><li><b>40%</b> before material goes to site</li><li><b>10%</b> on handover</li></ol>`;
  const summary = `<section class="pp-sec" data-t="sum"><div class="pp-tiers">${tierBox('p', 'Premium', 'Great materials, smart finishes')}${tierBox('l', 'Luxury', 'Top-end materials, finishes and fittings')}</div>${offer}
    ${opt.img ? `<img class="pp-img" src="${opt.img}" alt="Your terrace, bird's-eye view">` : '<div id="ppv" class="pp-v"></div>'}
    ${opt.before ? `<h3>Before → after</h3><div class="pp-ba"><figure>${opt.before}<figcaption>Your roof today</figcaption></figure>${opt.base ? `<figure>${opt.base}<figcaption>After the take-down — the base</figcaption></figure>` : ''}${opt.after ? `<figure>${opt.after}<figcaption>Your new design</figcaption></figure>` : ''}</div>` : ''}
    <h3>What's in your design</h3><ol class="pp-list">${list.map(x => `<li><b>${e(x.label)}</b>${x.size ? ` <span>${x.size}</span>` : ''}</li>`).join('')}</ol>
    <h3>Estimate</h3>${brk}<h3>Scope</h3>${scope}<h3>Payment</h3>${terms}<h3>Notes</h3>${notes}</section>`;
  const row = (x, y) => `<tr><td>${x.num ? x.num + '. ' : ''}${e(x.n)}${x.note ? `<small>${e(x.note)}</small>` : ''}</td><td class="pp-q">${x.u === 'lump' ? '1' : x.u === 'pct' ? x.q + '% of the work' : x.u === 'nos' ? (['sofa', 'dining', 'decor'].includes(x.k) || !Number.isInteger(x.q) ? '1 set' : x.q + ' nos') : r0(x.q).toLocaleString('en-IN') + ' ' + (x.u === 'area' ? 'sq ft' : x.u === 'rft' ? 'running ft' : 'sq ft')}</td><td><small>${e(x.spec || '')}</small>${x.act ? 'As per actual' : inr(x.amt)}</td><td><small>${e((y || {}).spec || '')}</small>${y ? (y.act ? 'As per actual' : inr(y.amt)) : '—'}</td></tr>`;
  const grp = g => { const P = E.p.lines.filter(x => x.g === g), L = E.l.lines.filter(x => x.g === g); if (!P.length && !L.length) return ''; const keys = [...new Set(P.concat(L).map(x => x.k + ':' + (x.num || 0)))];
    return `<h3>${G.find(z => z[0] === g)[1]}${g === 'fu' || g === 'pl' ? ' <i>(add-on)</i>' : ''}</h3><table class="pp-t pp-d"><thead><tr><th>Item</th><th>Qty</th><th>Premium</th><th>Luxury</th></tr></thead><tbody>${keys.map(k => { const [kk, nn] = k.split(':'), a = P.find(x => x.k === kk && (x.num || 0) == nn), b = L.find(x => x.k === kk && (x.num || 0) == nn); return a ? row(a, b) : b ? row(Object.assign({}, b, { amt: 0, spec: '' }), b) : ''; }).join('')}</tbody></table>`; };
  const fl = plan.floorDesc || [];
  const detailed = `<section class="pp-sec" data-t="det"><div class="pp-tiers">${tierBox('p', 'Premium', '')}${tierBox('l', 'Luxury', '')}</div>
    ${fl.length ? `<h3>Floor schedule</h3><table class="pp-t"><tbody>${fl.map(([a, b]) => `<tr><td>${e(a)}</td><td>${e(b)}</td></tr>`).join('')}</tbody></table>` : ''}
    ${G.map(([g]) => grp(g)).join('')}<h3>Design &amp; drawings</h3><p>${E.p.dpct}% of the work: ${inr(E.p.design)} (Premium) / ${inr(E.l.design)} (Luxury) — 2D plan, 3D views, working drawings, site supervision.</p>
    <h3>Scope</h3>${scope}<h3>Payment</h3>${terms}<h3>Notes</h3>${notes}</section>`;
  if (opt.print) return `${head}${summary}<div class="pp-br"></div>${detailed}`;
  return `${head}<div class="pp-tabs"><button type="button" data-pp="tab:sum" class="${opt.tab !== 'det' ? 'on' : ''}">Summary</button><button type="button" data-pp="tab:det" class="${opt.tab === 'det' ? 'on' : ''}">Detailed with specs</button><button type="button" data-pp="pdf" class="pp-pdf">Download PDF</button><button type="button" data-pp="pack" class="pp-pdf pp-pack">Free design package</button></div>${opt.tab === 'det' ? detailed : summary}`; }

// 378 (owner): free design package — the design without prices: 3D views, 2D plan with sizes, element list, floor schedule
export function pack(plan, opt) { opt = opt || {}; const t = plan.site || {}, dt = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }), lawn = t.kind === 'ground';
  const area = t.outline && t.outline.length > 2 ? shoe(t.outline) : (+t.pw || 0) * (+t.pd || 0), m = new Map();
  things(plan).forEach(x => { const k = x.label + '|' + x.size, o = m.get(k) || { label: x.label, size: x.size, c: 0, n: [] }; o.c++; if (x.n) o.n.push(x.n); m.set(k, o); });
  const rows = [...m.values()], fl = plan.floorDesc || [];
  return `<div class="pp-h"><div class="pp-logo or">outrr<small>Every outdoor possibility</small></div><div class="pp-meta"><b>Design package${plan.who ? ' for ' + e(plan.who) : ''}</b><span>${e(plan.name || (lawn ? 'Lawn plan' : 'Terrace plan'))} · ${dt}</span><span>${e(plan.themeName || '')} theme · ${e(plan.layoutName || '')}</span><span>${lawn ? 'Lawn' : 'Terrace'} ${fi(+t.pw || 0)} × ${fi(+t.pd || 0)} · about ${Math.round(area).toLocaleString('en-IN')} sq ft</span></div></div>
  <section class="pp-sec">${(opt.imgs || []).map((src, i) => `<figure class="pp-fig"><img class="pp-img" src="${src}" alt="3D view ${i + 1}"><figcaption>${i ? 'Top view' : '3D view'}</figcaption></figure>`).join('')}
  ${opt.plan ? `<div class="pp-br"></div><h3>2D plan with sizes</h3><div class="pp-plan">${opt.plan}</div>` : ''}
  ${opt.before ? `<h3>Your ${lawn ? 'lawn' : 'roof'} today</h3><div class="pp-plan sm">${opt.before}</div>` : ''}
  <div class="pp-br"></div><h3>What's in the design</h3><table class="pp-t"><thead><tr><th>No.</th><th>Element</th><th>Size</th><th>Qty</th></tr></thead><tbody>${rows.map(r => `<tr><td>${r.n.join(', ')}</td><td>${e(r.label)}</td><td>${r.size || '—'}</td><td>${r.c}</td></tr>`).join('')}</tbody></table>
  ${fl.length ? `<h3>Floor schedule</h3><table class="pp-t"><tbody>${fl.map(([a, b]) => `<tr><td>${e(a)}</td><td>${e(b)}</td></tr>`).join('')}</tbody></table>` : ''}
  <h3>Notes</h3><ul class="pp-n"><li>Design concept made on outrr.in. Sizes are from your plan — check them on site before building.</li><li>Not a construction drawing. Working drawings, BOQ and site supervision come with the design &amp; build service.</li><li>Want us to build it? Open your plan on outrr.in and see the proposal.</li></ul></section>`; }

// 411 (owner, 1 Dec): mix & match — Premium / Luxury per item, client scope, removed from the estimate (kept in su.prop), item preview with materials, PDF booklet
const PIMG = () => (typeof window !== 'undefined' && window.OUTRR_PART_IMG) || {};
const SW = { aerocon: ['Aerocon cement panels', '#CFC9BE'], membrane: ['Waterproofing membrane', '#5F7D8C'], pcc: ['PCC base', '#B8B2A7'], paint: ['Exterior paint', '#EDE6DA'], turf: ['Artificial grass', '#6E9A4E'], graffiti: ['Hand-painted mural', '#C26445'], wires: ['Wires + conduits', '#B04A2E'], plumb: ['Water + drain pipes', '#8FA3AE'], plants: ['Plants + soil', '#5C7A3F'], adhesive: ['Tile adhesive + grout', '#D9D3C7'] };
const MAT = { cabin: ['powder', 'base-gi', 'sw:aerocon', 'glass', 'door', 'window', 'ledpanel', 'switch'], pergola: ['frame-ms', 'powder', 'polycarb', 'glassroof', 'rafter', 'ledstrip'], pg_louvre: ['louver', 'ledstrip'],
  bar: ['granite', 'pustone', 'powder', 'ledstrip'], counter: ['granite', 'powder', 'hpl'], fbench: ['wpcslat', 'fabric', 'teak', 'ledstrip'], feature: ['stone', 'wpcslat', 'pustone', 'ledstrip'], graffiti: ['sw:graffiti', 'sw:paint'], vgarden: ['hedge', 'sw:plants', 'pump'],
  privacy: ['wpcslat', 'jali', 'hpl', 'frame-ms', 'powder'], pipecover: ['jali', 'wpcslat', 'frame-ms'], shaftcover: ['polycarb', 'frame-ms'], mstair: ['frame-ms', 'powder', 'anchor'], deck: ['wpcdeck', 'frame-ms'], rack: ['teak', 'powder'],
  w_wall: ['stone', 'ss', 'pump', 'ledstrip'], w_cascade: ['stone', 'pump', 'ledstrip'], w_geyser: ['ss', 'pump', 'ledstrip'], w_rain: ['ss', 'pump', 'ledstrip'], w_back: ['stone', 'pustone'], w_tank: ['frp', 'sw:membrane'], w_pump: ['pump'], w_light: ['ledstrip'], w_frame: ['ss', 'powder'],
  planter: ['frp', 'sw:plants'], planter_frp: ['frp', 'sw:plants'], plant: ['sw:plants'], turf: ['sw:turf'], jacuzzi: ['sw:plumb', 'ledpanel'], swing: ['rattan', 'fabric', 'frame-ms'], sofa: ['rattan', 'fabric'], dining: ['teak', 'fabric'],
  floor_base: ['@floor', 'sw:adhesive'], floor_feat: ['@floor', 'sw:adhesive'], pcc: ['sw:pcc'], waterproof: ['sw:membrane'], heat: ['sw:membrane'], paint: ['sw:paint'], walltiles: ['sw:adhesive'], coping: ['ss', 'powder'],
  lt_strip: ['ledstrip', 'sw:wires'], lt_oneway: ['ledpanel', 'sw:wires'], lt_twoway: ['ledpanel', 'sw:wires'], lt_spike: ['ledpanel', 'sw:wires'], lt_inflr: ['ledpanel', 'sw:wires'], elec: ['switch', 'sw:wires'], plumb: ['sw:plumb', 'pump'] };
const MATN = { 'frame-ms': 'MS frame', 'frame-alu': 'Aluminium frame', 'base-gi': 'GI base', puf: 'PUF panel', glass: 'Toughened glass', dgu: 'Double glazing (DGU)', glassroof: 'Laminated glass roof', frosted: 'Frosted glass', slidedoor: 'Sliding door', door: 'Doors', window: 'Windows', ledpanel: 'LED lights', ledstrip: 'LED strip', switch: 'Switches + wiring', metalroof: 'Metal roof', gutter: 'Gutter', louver: 'Aluminium louvres', wpcdeck: 'WPC deck boards', wpcslat: 'WPC slats', hpl: 'HPL panels', jali: 'CNC jali', powder: 'Powder coating', teak: 'Teak wood', acacia: 'Acacia wood', rattan: 'Rattan weave', fabric: 'Outdoor fabric', ss: 'Stainless steel', anchor: 'Anchor fasteners', granite: 'Granite', onyx: 'Onyx', pustone: 'PU stone panels', mosaic: 'Mosaic tiles', hedge: 'Green wall plants', polycarb: 'Polycarbonate sheet', corten: 'Corten steel', stone: 'Natural stone', frp: 'FRP', pump: 'Pump', rafter: 'Rafters', bamboo: 'Bamboo' };
function mats(k, opt) { const P = PIMG(), cab = /^(cabin|wroom|staffr|sroom|proom)$/.test(k); return (MAT[cab ? 'cabin' : k] || []).map(m => {
  if (m === '@floor') return opt && opt.floorImg ? { n: 'Your floor', img: opt.floorImg } : null;
  if (m.startsWith('sw:')) { const s = SW[m.slice(3)]; return s ? { n: s[0], sw: s[1] } : null; } return P[m] ? { n: MATN[m] || m, img: P[m] } : null; }).filter(Boolean); }
export function rows(plan, E) { const lab = {}; things(plan).forEach(x => { if (x.n) lab[x.n] = { label: x.label, size: x.size, idx: x.idx, k: x.k }; });
  const ids = a => { const c = {}; return a.filter(x => x.u !== 'pct').map(x => { const b = x.k + ':' + (x.num || 0); c[b] = (c[b] || 0) + 1; return [b + ':' + c[b], x]; }); }, m = new Map();
  ids(E.p.lines).forEach(([id, x]) => m.set(id, { id, p: x, l: null })); ids(E.l.lines).forEach(([id, x]) => { const o = m.get(id); if (o) o.l = x; else m.set(id, { id, p: null, l: x }); });
  return [...m.values()].map(o => { const a = o.p || o.l, t = a.num ? lab[a.num] : null; return { id: o.id, k: a.k, g: a.g, num: a.num || 0, name: t ? t.label : a.n, sub: t ? [t.size, a.n !== t.label ? a.n : ''].filter(Boolean).join(' · ') : a.note || '', idx: t ? t.idx : null, p: o.p, l: o.l, act: !!a.act, u: a.u, q: a.q,
    same: !!(o.p && o.l && o.p.amt === o.l.amt && (o.p.spec || '') === (o.l.spec || '' ) || !o.p || !o.l || /^Same/i.test((o.l || {}).spec || '')) }; }); }
export function mix(plan, E, sel, add) { sel = sel || {}; add = add || {}; const T = sel.t || {}, Sc = sel.s || {}, rs = rows(plan, E);
  const tierOf = r => r.same ? 'p' : T[r.id] || sel.all || 'p', scOf = r => Sc[r.id] || 'in', on = r => scOf(r) === 'in' && ((r.g !== 'fu' && r.g !== 'pl') || add[r.g]);
  const amt = (r, t) => { const x = r[t] || r.p || r.l; return x.act ? 0 : x.amt; };
  const run = tf => { const sums = {}; let client = 0; rs.forEach(r => { const a = amt(r, tf(r)); if (scOf(r) === 'client') client += a; else if (on(r)) sums[r.g] = (sums[r.g] || 0) + a; });
    const core = ['s', 'f', 'li', 'c'].reduce((a, g) => a + (sums[g] || 0), 0), eps = E.p.lines.filter(x => x.u === 'pct').map(x => ({ k: x.k, n: x.n, pct: x.q, amt: Math.round(core * x.q / 100) })), ep = eps.reduce((a, x) => a + x.amt, 0);
    const main = core + ep, design = main * E.p.dpct / 100, extra = (sums.fu || 0) + (sums.pl || 0); return { sums, core, eps, ep, main, design, extra, total: main + design + extra, client }; };
  const cur = run(tierOf), nl = rs.filter(r => on(r) && !r.same && tierOf(r) === 'l').length, np = rs.filter(r => on(r) && !r.same && tierOf(r) === 'p').length;
  return { rows: rs, tierOf, scOf, on, amt, cur, allP: run(() => 'p'), allL: run(() => 'l'), nl, np, removed: rs.filter(r => scOf(r) === 'out'), client: rs.filter(r => scOf(r) === 'client') }; }
const mixTxt = M => M.nl && !M.np ? 'all Luxury' : !M.nl ? 'all Premium' : `${M.nl} Luxury · ${M.np} Premium`;
function thumbOf(r, opt) { const t = opt.thumbs || {}; if (r.num && t[r.num]) return `<img src="${t[r.num]}" alt="">`; const m = mats(r.k, opt)[0]; return m ? (m.img ? `<img src="${e(m.img)}" alt="" loading="lazy">` : `<i style="background:${m.sw}"></i>`) : '<i style="background:#E9E2D6"></i>'; }
function rowHtml(r, M, opt) { const t = M.tierOf(r), sc = M.scOf(r), x = r[t] || r.p || r.l, cl = sc === 'client', a = M.amt(r, t);
  const seg = r.act ? '<div class="px-one">As per actual</div>' : r.same ? '<div class="px-one">Same in Premium &amp; Luxury</div>' : `<div class="px-seg"><button type="button" data-pp="t:${r.id}:p" class="${t === 'p' ? 'onp' : ''}"><b>Premium</b><span>${inr(M.amt(r, 'p'))}</span></button><button type="button" data-pp="t:${r.id}:l" class="${t === 'l' ? 'onl' : ''}"><b>Luxury</b><span>${inr(M.amt(r, 'l'))}</span></button></div>`;
  return `<div class="px-r${cl ? ' cl' : ''}${opt.hi && r.num === opt.hi ? ' hi' : ''}" data-row="${r.id}"><button type="button" class="px-th" data-pp="pv:${r.id}" aria-label="See ${e(r.name)}">${thumbOf(r, opt)}${r.num ? `<span>${r.num}</span>` : ''}</button>
  <div class="px-b"><b>${e(r.name)}</b>${cl ? '<em class="px-tag">Client scope</em>' : ''}<small>${e([r.sub, x.spec].filter(Boolean).join(' · '))}</small>${opt.ro ? '' : `<div class="px-a"><button type="button" data-pp="cl:${r.id}">${cl ? 'Back in our scope' : 'Move to client scope'}</button><button type="button" data-pp="rm:${r.id}" class="rm">Remove from estimate</button></div>`}</div>
  ${seg}<div class="px-amt">${r.act ? '—' : inr(a)}</div></div>`; }
function tailHtml(R, E) { const scope = E.lw ? `<p>Full design &amp; build by LifeWall: structures, flooring, lighting, civil work, waterproofing, electrical and plumbing points, painting, delivery and installation.</p>` : `<p>Made, delivered and installed by outrr. <b>Not included:</b> ${OUT_SCOPE}. Projects of ${inr(+R.lw_min || 1000000)} and more are done end-to-end by LifeWall.</p>`;
  return `<h3>Scope</h3>${scope}<h3>Payment</h3><ol class="pp-pay"><li><b>10%</b> to book (adjusted in the final price)</li><li><b>40%</b> after the site visit, measurements and drawings are approved</li><li><b>40%</b> before material goes to site</li><li><b>10%</b> on handover</li></ol><h3>Notes</h3><ul class="pp-n"><li>Prices include delivery and installation. GST extra as applicable.</li><li>This is an estimate from your plan. Final price after the site visit and exact measurements.</li><li>Tiles / stone for the floors are by you — the price covers laying, fixing material and grout.</li>${E.p.actual.length ? `<li><b>As per actual</b> — given in the BOQ after design and drawings: ${e(E.p.actual.join(', '))}.</li>` : ''}<li>Valid for ${+R.valid_days || 7} days.</li></ul>`; }
export function live(plan, R, E, sel, opt) { opt = opt || {}; const add = opt.add || {}, M = mix(plan, E, sel, add), c = M.cur, brand = E.lw ? 'LifeWall' : 'outrr', who = plan.who || '';
  const today = new Date(), till = new Date(today.getTime() + (+R.valid_days || 7) * 864e5), dt = d => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const head = `<div class="pp-h"><div class="pp-logo ${E.lw ? 'lw' : 'or'}">${E.lw ? 'LifeWall<small>Design &amp; build · 300+ outdoor projects</small>' : 'outrr<small>Every outdoor possibility</small>'}</div><div class="pp-meta"><b>Proposal${who ? ' for ' + e(who) : ''}</b><span>${e(plan.name || ((plan.site || {}).kind === 'ground' ? 'Lawn plan' : 'Terrace plan'))} · ${dt(today)}</span><span>${e(plan.themeName || '')} theme · ${e(plan.layoutName || '')}</span><span>Valid till ${dt(till)}</span></div></div>`;
  const tabs = `<div class="pp-tabs"><button type="button" data-pp="tab:sum" class="on">Estimate</button><button type="button" data-pp="tab:det">Detailed with specs</button><button type="button" data-pp="pdf" class="pp-pdf">Download PDF</button><button type="button" data-pp="pack" class="pp-pdf pp-pack">Free design package</button></div>`;
  const V = opt.view || '3d', vbtn = (k, n) => `<button type="button" data-pp="v:${k}" class="${V === k ? 'on' : ''}">${n}</button>`, nums = M.rows.filter(r => r.num);
  const viewer = `<div class="px-vw"><div class="px-vt">${vbtn('3d', '3D')}${vbtn('2d', '2D plan')}${opt.before ? vbtn('bef', 'Before') : ''}${opt.base ? vbtn('base', 'Base') : ''}<small>Tap a number to see that item</small></div>
    ${V === '3d' ? '<div id="ppv" class="pp-v"></div>' : `<div class="px-2d">${V === 'bef' ? opt.before : V === 'base' ? opt.base : opt.after || ''}</div>`}
    <div class="px-chips">${nums.map(r => { const s = M.scOf(r); return `<button type="button" data-pp="hi:${r.num}" class="${s}${opt.hi === r.num ? ' hi' : ''}"><b>${r.num}</b>${e(r.name)}</button>`; }).join('')}</div>
    <div class="px-lg"><span><i class="in"></i>In the estimate</span><span><i class="client"></i>Client scope</span><span><i class="out"></i>Removed — still on your plan</span></div></div>`;
  const offer = `<div class="pp-offer">Book within ${+R.early_hours || 48} hours: extra ${+R.early_pct || 5}% off, up to ${inr(+R.early_max || 25000)}.</div>`;
  const grp = ([g, nm]) => { const rs = M.rows.filter(r => r.g === g && M.scOf(r) !== 'out'); if (!rs.length) return ''; const ao = g === 'fu' || g === 'pl';
    return `<div class="px-g"><div class="px-gh"><b>${nm}</b>${ao ? `<label class="px-ao"><input type="checkbox" data-pp="add:${g}"${add[g] ? ' checked' : ''}> Add to my estimate</label>` : ''}</div><div class="px-gb${ao && !add[g] ? ' off' : ''}">${rs.map(r => rowHtml(r, M, opt)).join('')}</div></div>`; };
  const rem = M.removed.length ? `<div class="px-rem"><b>Removed from the estimate</b><small>Still on your plan — add any back whenever you like.</small>${M.removed.map(r => `<div><span>${r.num ? r.num + ' · ' : ''}${e(r.name)}</span><button type="button" data-pp="back:${r.id}">Add back to estimate</button></div>`).join('')}</div>` : '';
  const side = `<aside class="px-side"><div class="px-tot"><small>YOUR SELECTION</small><b>${inr(c.total)}</b><span>+ GST as applicable · ${mixTxt(M)}</span>
    <div class="px-set">Set every item to <button type="button" data-pp="all:p" class="${sel && sel.all === 'p' ? 'on' : ''}">Premium</button><button type="button" data-pp="all:l" class="${sel && sel.all === 'l' ? 'on' : ''}">Luxury</button></div><hr>
    ${G.filter(([g]) => c.sums[g]).map(([g, nm]) => `<div class="px-k"><span>${nm}</span><span>${inr(c.sums[g])}</span></div>`).join('')}
    ${c.eps.map(x => `<div class="px-k"><span>${e(x.n)} (${x.pct}%)</span><span>${inr(x.amt)}</span></div>`).join('')}<div class="px-k"><span>Design &amp; drawings (${E.p.dpct}%)</span><span>${inr(c.design)}</span></div>
    ${M.client.length ? `<div class="px-k g"><span>Client scope (${M.client.length}, not counted)</span><span>${inr(c.client)}</span></div>` : ''}<hr>
    <div class="px-k r"><span>All Premium</span><span>${inr(M.allP.total)}</span></div><div class="px-k r"><span>All Luxury</span><span>${inr(M.allL.total)}</span></div>
    <button type="button" class="px-dl" data-pp="pdf">Download proposal (PDF)</button></div>${opt.ro ? '' : '<p class="px-how">Pick Premium or Luxury for each item. Tap a picture to see it bigger, its specs and what it is made of. Client scope = you arrange it, so it leaves the total. Removed items stay on your plan.</p>'}</aside>`;
  const tail = tailHtml(R, E);
  return `${head}${tabs}<div class="px"><div class="px-main">${viewer}${offer}${G.map(grp).join('')}${rem}</div>${side}</div>${tail}`; }
// the item preview (tap a picture)
export function preview(plan, R, E, sel, id, opt) { opt = opt || {}; const M = mix(plan, E, sel, opt.add), r = M.rows.find(x => x.id === id); if (!r) return ''; const t = M.tierOf(r), big = (opt.big || {})[r.num] || (opt.thumbs || {})[r.num];
  const part = M.rows.filter(x => x === r || (r.num && !x.num && x.p && x.p.note && x.p.note.indexOf(r.name) >= 0)), ms = mats(r.k, opt);
  const card = (T, nm) => { const x = r[T] || r.p; return `<div class="px-pc${t === T && !r.same ? ' on' : ''}"><b>${nm} · ${r.act ? 'As per actual' : inr(M.amt(r, T))}</b><span>${e(x.spec || '—')}</span>${r.same || opt.ro ? '' : `<button type="button" data-pp="t:${r.id}:${T}">${t === T ? '✓ Picked' : 'Pick ' + nm}</button>`}</div>`; };
  return `<div class="px-pv"><div class="px-hero">${big ? `<img src="${big}" alt="">` : thumbOf(r, opt)}<button type="button" class="px-x" data-pp="close" aria-label="Close">×</button>${r.num ? `<button type="button" class="px-see" data-pp="see:${r.num}">See it on the plan</button>` : ''}</div>
  <div class="px-pb"><div><small class="px-eyb">${r.num ? 'ITEM ' + r.num : 'IN YOUR ESTIMATE'}</small><h2>${e(r.name)}</h2><p>${e(r.sub || '')}</p></div>
  <div class="px-two">${card('p', 'Premium')}${r.same ? '' : card('l', 'Luxury')}</div>
  <div><b>Price breakup — ${t === 'l' ? 'Luxury' : 'Premium'}</b>${((r[t] || r.p || {}).parts || []).length ? (r[t] || r.p).parts.map(l => `<div class="px-ln"><span>${e(l.name)}</span><span>${inr(l.amount)}</span></div>`).join('') + `<div class="px-ln"><b>Total</b><b>${inr(M.amt(r, t))}</b></div>` : ''}${((r[t] || r.p || {}).parts || []).length ? '' : part.map(x => { const y = x[M.tierOf(x)] || x.p || x.l; return `<div class="px-ln"><span>${e(x === r ? (y.n || r.name) : y.n)}<small>${y.u === 'lump' ? '' : r0(y.q).toLocaleString('en-IN') + ' ' + (y.u === 'nos' ? 'nos' : y.u === 'rft' ? 'running ft' : 'sq ft')}</small></span><span>${y.act ? 'As per actual' : inr(y.amt)}</span></div>`; }).join('')}</div>
  ${ms.length ? `<div><b>What it is made of</b><div class="px-mats">${ms.map(m => `<figure>${m.img ? `<img src="${e(m.img)}" alt="${e(m.n)}" loading="lazy">` : `<i style="background:${m.sw}"></i>`}<figcaption>${e(m.n)}</figcaption></figure>`).join('')}</div></div>` : ''}</div></div>`; }
// the PDF booklet: cover → summary → one page per item → scope, payment, notes
export function booklet(plan, R, E, sel, opt) { opt = opt || {}; const add = opt.add || {}, M = mix(plan, E, sel, add), c = M.cur, who = plan.who || '', dt = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  const logo = `<div class="pp-logo ${E.lw ? 'lw' : 'or'}">${E.lw ? 'LifeWall<small>Design &amp; build · 300+ outdoor projects</small>' : 'outrr<small>Every outdoor possibility</small>'}</div>`, nm = e(plan.name || 'Terrace plan');
  const cover = `<section class="bk-cover">${logo}<h1>${nm}</h1><p>${who ? 'Proposal for ' + e(who) + ' · ' : ''}${dt}</p>${opt.img ? `<img src="${opt.img}" alt="">` : ''}<div class="bk-tot"><small>Your selection</small><b>${inr(c.total)}</b><span>+ GST · ${mixTxt(M)} · ${e(plan.themeName || '')} theme</span></div></section>`;
  const live1 = M.rows.filter(r => M.scOf(r) !== 'out' && ((r.g !== 'fu' && r.g !== 'pl') || add[r.g] || M.scOf(r) === 'client'));
  const tbl = `<table class="pp-t bk-t"><thead><tr><th></th><th>Item</th><th>Tier</th><th>Amount</th></tr></thead><tbody>${live1.map(r => { const t = M.tierOf(r), cl = M.scOf(r) === 'client'; return `<tr class="${cl ? 'cl' : ''}"><td class="bk-th">${thumbOf(r, opt)}</td><td><b>${r.num ? r.num + ' · ' : ''}${e(r.name)}</b>${cl ? ' <em class="px-tag">Client scope</em>' : ''}<small>${e([r.sub, (r[t] || r.p || r.l).spec].filter(Boolean).join(' · '))}</small></td><td>${r.act ? '—' : r.same ? 'Same' : t === 'l' ? 'Luxury' : 'Premium'}</td><td>${r.act ? 'As per actual' : cl ? `<s>${inr(M.amt(r, t))}</s>` : inr(M.amt(r, t))}</td></tr>`; }).join('')}
    ${c.eps.map(x => `<tr><td></td><td>${e(x.n)} (${x.pct}% of the work)</td><td></td><td>${inr(x.amt)}</td></tr>`).join('')}<tr><td></td><td>Design &amp; drawings (${E.p.dpct}%)</td><td></td><td>${inr(c.design)}</td></tr><tr class="pp-tot"><td></td><td>Your selection</td><td></td><td>${inr(c.total)}</td></tr></tbody></table>
    <p class="bk-ref">For reference — everything Premium: ${inr(M.allP.total)} · everything Luxury: ${inr(M.allL.total)} (+ GST)</p>
    ${M.client.length || M.removed.length || E.p.actual.length ? `<h3>Not in this estimate</h3><ul class="pp-n">${M.client.length ? `<li><b>Client scope</b> (arranged by you): ${e(M.client.map(r => r.name).join(', '))}</li>` : ''}${M.removed.length ? `<li><b>Removed by you</b> (still on your plan): ${e(M.removed.map(r => r.name).join(', '))}</li>` : ''}${E.p.actual.length ? `<li><b>As per actual</b> — in the BOQ after design and drawings: ${e(E.p.actual.join(', '))}</li>` : ''}</ul>` : ''}`;
  const sum = `<section><div class="pp-h">${logo}<div class="pp-meta"><b>Summary</b><span>${nm}</span></div></div>${opt.plan ? `<div class="bk-plan">${opt.plan}</div>` : ''}${tbl}</section>`;
  const items = M.rows.filter(r => r.num && M.scOf(r) !== 'out').map(r => `<div class="pp-br"></div><section class="bk-item">${preview(plan, R, E, sel, r.id, Object.assign({}, opt, { ro: 1 })).replace(/<button[^>]*data-pp="(close|see)[^>]*>[^<]*<\/button>/g, '')}</section>`).join('');
  return `${cover}<div class="pp-br"></div>${sum}${items}<div class="pp-br"></div><section>${tailHtml(R, E)}</section>`; }
export const CSSX = `.px{display:flex;flex-wrap:wrap;gap:18px;align-items:flex-start}.px-main{flex:999 1 520px;min-width:0;display:flex;flex-direction:column;gap:14px}.px-side{flex:1 1 260px;min-width:0;position:sticky;top:10px;display:flex;flex-direction:column;gap:10px}
.px-vw{border:1px solid #E6DDCF;border-radius:14px;overflow:hidden;background:#fff}.px-vt{display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding:8px;border-bottom:1px solid #EFE7DA}.px-vt button{border:1px solid #E2DACD;background:#fff;border-radius:999px;padding:7px 14px;font:600 13px Inter,sans-serif;cursor:pointer;min-height:36px}.px-vt button.on{background:#2E2E2E;color:#fff;border-color:#2E2E2E}.px-vt small{margin-left:auto;font-size:12px;color:#7A7268}
.px-vw .pp-v{border-radius:0;height:min(52vh,460px)}.px-2d{padding:8px;background:#FBF8F3}.px-2d svg{width:100%;height:auto;max-height:52vh;display:block}
.px-chips{display:flex;gap:6px;overflow-x:auto;padding:8px}.px-chips button{flex:none;display:flex;gap:6px;align-items:center;border:1px solid #E2DACD;background:#fff;border-radius:999px;padding:5px 10px 5px 5px;font:500 12.5px Inter,sans-serif;cursor:pointer;min-height:36px}.px-chips b{width:24px;height:24px;border-radius:50%;background:#C26445;color:#fff;display:flex;align-items:center;justify-content:center;font-size:12px}.px-chips .client b{background:#55634A}.px-chips .out{opacity:.55}.px-chips .out b{background:#9A938A}.px-chips .hi{border-color:#C26445;background:#FBF1EC}
.px-lg{display:flex;gap:12px;flex-wrap:wrap;padding:0 10px 10px;font-size:11.5px;color:#6B645B}.px-lg i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:4px}.px-lg .in{background:#C26445}.px-lg .client{background:#55634A}.px-lg .out{background:#9A938A}
.px-g{border:1px solid #E6DDCF;border-radius:14px;overflow:hidden;background:#fff}.px-gh{display:flex;justify-content:space-between;align-items:center;padding:10px 12px;background:#FBF6EE;font-size:13.5px}.px-ao{font-size:13px;cursor:pointer;display:flex;gap:6px;align-items:center}.px-gb.off{opacity:.5}
.px-r{display:grid;grid-template-columns:64px minmax(0,1fr) 210px 96px;gap:12px;padding:12px;border-top:1px solid #EFE7DA;align-items:center}.px-r:first-child{border-top:0}.px-r.cl{background:#F7F9F4}.px-r.hi{box-shadow:inset 4px 0 0 #C26445}
.px-th{width:64px;height:50px;border-radius:10px;border:1px solid #E2DACD;padding:0;overflow:hidden;position:relative;background:#F4EEE4;cursor:pointer}.px-th img,.px-th i{width:100%;height:100%;object-fit:cover;display:block}.px-th span{position:absolute;right:3px;bottom:3px;background:rgba(46,46,46,.8);color:#fff;font-size:10px;border-radius:6px;padding:1px 5px}
.px-b b{font-size:14px}.px-b small{display:block;font-size:12px;color:#6B645B;margin-top:2px;line-height:1.35}.px-tag{font-style:normal;background:#E8EEE3;color:#3F4B36;font-size:11px;font-weight:600;border-radius:999px;padding:2px 8px;margin-left:6px}
.px-a{display:flex;gap:14px;margin-top:4px;flex-wrap:wrap}.px-a button{border:0;background:none;padding:4px 0;font:600 12px Inter,sans-serif;color:#55634A;cursor:pointer}.px-a .rm{color:#9C4127}
.px-seg{display:flex;background:#F4EFE7;border-radius:10px;padding:3px}.px-seg button{flex:1;border:0;border-radius:8px;padding:5px 6px;background:transparent;min-height:42px;text-align:left;cursor:pointer;font-family:Inter,sans-serif;color:#2E2E2E}.px-seg b{display:block;font-size:11px}.px-seg span{font-size:12px}.px-seg .onp{background:#2E2E2E;color:#fff}.px-seg .onl{background:#C26445;color:#fff}.px-r.cl .px-seg{opacity:.4;pointer-events:none}
.px-one{font-size:12px;color:#6B645B;background:#F4EFE7;border-radius:10px;padding:10px;text-align:center}.px-amt{text-align:right;font-weight:700;font-size:14px}.px-r.cl .px-amt{text-decoration:line-through;color:#8A847A}
.px-rem{border:1px dashed #CFC4B4;border-radius:14px;padding:12px;background:#fff;font-size:13.5px}.px-rem small{display:block;color:#6B645B;margin:2px 0 6px}.px-rem div{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:5px 0}.px-rem button{border:1px solid #C26445;background:#FBF1EC;color:#9C4127;border-radius:999px;padding:7px 12px;font:600 12px Inter,sans-serif;cursor:pointer;min-height:36px;flex:none}
.px-tot{background:#2E2E2E;color:#FBF6EE;border-radius:16px;padding:16px}.px-tot small{font-size:11.5px;letter-spacing:.06em;color:#CFC8BD;font-weight:600}.px-tot>b{display:block;font-size:30px;margin:4px 0 2px}.px-tot>span{font-size:12px;color:#CFC8BD}.px-tot hr{border:0;border-top:1px solid #4A4946;margin:10px 0}
.px-set{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:10px;font-size:12px;color:#CFC8BD}.px-set button{border:1px solid #5A5853;background:transparent;color:#fff;border-radius:999px;padding:6px 12px;font:600 12px Inter,sans-serif;cursor:pointer;min-height:34px}.px-set button.on{background:#C26445;border-color:#C26445}
.px-k{display:flex;justify-content:space-between;gap:8px;font-size:12.5px;padding:2px 0}.px-k span:first-child{color:#CFC8BD}.px-k.g span{color:#A9D49A!important}.px-k.r{font-size:12px}.px-dl{width:100%;margin-top:12px;background:#C26445;color:#fff;border:0;border-radius:12px;padding:12px;font:600 14px Inter,sans-serif;cursor:pointer}.px-how{font-size:12.5px;color:#6B645B;line-height:1.5;margin:0}
.px-ov{position:fixed;inset:0;z-index:2147482000;font-family:Inter,system-ui,sans-serif;color:#2E2E2E;background:rgba(30,28,25,.55);display:none;align-items:center;justify-content:center;padding:16px}.px-ov.on{display:flex}.px-ov .px-pv{background:#fff;border-radius:18px;width:100%;max-width:820px;max-height:92vh;overflow:auto}
.px-hero{position:relative;background:#EDE7DC;height:300px}.px-hero img,.px-hero i{width:100%;height:100%;object-fit:cover;display:block}.px-x{position:absolute;top:10px;right:10px;width:44px;height:44px;border-radius:50%;border:0;background:#fff;font-size:22px;cursor:pointer}.px-see{position:absolute;left:12px;bottom:12px;border:0;background:#fff;border-radius:999px;padding:9px 14px;font:600 13px Inter,sans-serif;cursor:pointer}
.px-pb{padding:18px;display:flex;flex-direction:column;gap:14px;font-size:13.5px}.px-pb h2{margin:2px 0;font-size:20px}.px-pb p{margin:0;color:#6B645B}.px-eyb{font-weight:700;color:#C26445;letter-spacing:.06em;font-size:11.5px}
.px-two{display:grid;grid-template-columns:1fr 1fr;gap:10px}.px-pc{border:1px solid #E2DACD;border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:6px}.px-pc.on{border-color:#C26445;background:#FFF8F2}.px-pc span{color:#5E584F;line-height:1.45}.px-pc button{align-self:flex-start;border:1px solid #2E2E2E;background:#fff;border-radius:999px;padding:7px 12px;font:600 12px Inter,sans-serif;cursor:pointer}.px-pc.on button{background:#C26445;border-color:#C26445;color:#fff}
.px-ln{display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-bottom:1px solid #F0E8DC}.px-ln small{display:block;color:#7A7268;font-size:11.5px}
.px-mats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:8px}.px-mats figure{margin:0}.px-mats img,.px-mats i{width:100%;height:84px;object-fit:cover;border-radius:10px;display:block}.px-mats figcaption{font-size:12px;margin-top:4px}
@media(max-width:700px){.px-r{grid-template-columns:56px minmax(0,1fr);gap:8px 10px}.px-th{width:56px;height:46px}.px-seg,.px-one{grid-column:1/-1}.px-amt{grid-column:1/-1;text-align:left}.px-side{position:static;order:-1}.px-two,.px-mats{grid-template-columns:1fr 1fr}.px-ov{padding:0;align-items:flex-end}.px-ov .px-pv{border-radius:18px 18px 0 0}.px-hero{height:230px}}
.bk-cover{min-height:240mm;display:flex;flex-direction:column;gap:14px}.bk-cover h1{font-size:30px;margin:30px 0 0}.bk-cover p{color:#6B645B;margin:0}.bk-cover img{width:100%;border-radius:12px}.bk-tot{background:#2E2E2E;color:#fff;border-radius:14px;padding:16px;-webkit-print-color-adjust:exact;print-color-adjust:exact}.bk-tot small{font-size:12px;color:#CFC8BD}.bk-tot b{display:block;font-size:30px}.bk-tot span{font-size:12px;color:#CFC8BD}
.bk-t td{text-align:left!important}.bk-t td:last-child,.bk-t th:last-child{text-align:right!important}.bk-th{width:56px}.bk-th img,.bk-th i{width:52px;height:40px;object-fit:cover;border-radius:6px;display:block}.bk-t tr.cl td{color:#6B645B}.bk-ref{font-size:12px;color:#6B645B;margin:6px 0}.bk-plan svg{width:100%;max-height:120mm;height:auto}
.bk-item .px-pv{max-height:none}.bk-item .px-hero{height:110mm;border-radius:12px;overflow:hidden;-webkit-print-color-adjust:exact;print-color-adjust:exact}.bk-item .px-mats i,.bk-item .px-pc.on{-webkit-print-color-adjust:exact;print-color-adjust:exact}`;

export const CSS = `.pp-fig{margin:0 0 10px}.pp-fig figcaption{font-size:12px;color:#6b645c;margin-top:4px}.pp-plan svg{width:100%;height:auto;max-height:240mm}.pp-plan.sm svg{max-height:110mm}.pp-ba{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:6px 0 14px}.pp-ba figure{margin:0;border:1px solid #EAE3D8;border-radius:10px;padding:6px;background:#FBF8F3}.pp-ba svg{width:100%;height:auto;max-height:240px;display:block}.pp-ba figcaption{font-size:11.5px;color:#6B645B;text-align:center;margin-top:4px}.pp{font-family:Inter,system-ui,sans-serif;color:#2E2E2E;width:210mm;max-width:100%;box-sizing:border-box;min-height:297mm;margin:18px auto 24px;background:#fff;padding:18mm 17mm 20mm;border:1px solid #E6DDCF;box-shadow:0 6px 28px rgba(60,45,30,.12);border-radius:3px;font-size:13.5px;line-height:1.5}@media(max-width:820px){.pp{width:auto;min-height:0;padding:22px 16px;margin:10px 0}}.pp h3{font-size:15px;letter-spacing:.02em;margin:22px 0 8px;padding-bottom:5px;border-bottom:1px solid #E6DDCF}.pp-h{display:flex;justify-content:space-between;gap:16px;align-items:flex-start;border-bottom:2px solid #2E2E2E;padding:6px 0 12px;margin-bottom:12px}.pp-logo{font:800 28px 'Plus Jakarta Sans',Inter,sans-serif;letter-spacing:-.5px}.pp-logo.lw{color:#1F3B2D}.pp-logo.or{color:#C26445}.pp-logo small{display:block;font:500 11px Inter,sans-serif;color:#7A7268;letter-spacing:0}.pp-meta{text-align:right;font-size:12.5px;color:#5B544B;display:flex;flex-direction:column;gap:2px}.pp-meta b{font-size:15px;color:#2E2E2E}.pp-tabs{display:flex;gap:8px;margin:0 0 12px;flex-wrap:wrap}.pp-tabs button{border:1.5px solid #E2DACD;background:#fff;border-radius:999px;padding:8px 16px;font:600 13.5px Inter,sans-serif;cursor:pointer}.pp-tabs button.on{background:#2E2E2E;color:#fff;border-color:#2E2E2E}.pp-tabs .pp-pdf{margin-left:auto;border-color:#C26445;color:#C26445}.pp-tiers{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:4px 0 10px}.pp-tier{border-radius:16px;padding:16px;display:flex;flex-direction:column;gap:2px}.pp-tier.p{background:#F4EEE4}.pp-tier.l{background:#2E2E2E;color:#fff}.pp-tier small{font-size:12px;letter-spacing:.08em;text-transform:uppercase;opacity:.8}.pp-tier b{font-size:30px;font-weight:800;letter-spacing:-.5px}.pp-tier span{font-size:12px;opacity:.75}.pp-tier em{font-style:normal;font-size:12.5px;margin-top:6px;opacity:.85}.pp-offer{background:#FBEFE9;color:#9A3B22;border-radius:12px;padding:10px 14px;font-weight:600;font-size:13.5px;margin:0 0 12px}.pp-v{height:min(62vh,600px);border-radius:14px;overflow:hidden;background:#EDE7DC;position:relative}.pp-v canvas{width:100%!important;height:100%!important}.pp-img{width:100%;border-radius:12px;display:block}.pp h3{font-size:16px;margin:18px 0 8px}.pp h3 i{font-weight:500;color:#7A7268;font-style:normal;font-size:13px}.pp-list{columns:2;gap:24px;margin:0;padding-left:20px;font-size:14px}.pp-list li{margin:0 0 6px;break-inside:avoid}.pp-list span{color:#7A7268;font-size:12.5px}.pp-t{width:100%;border-collapse:collapse;font-size:13.5px}.pp-t th{text-align:left;font-size:12px;color:#7A7268;font-weight:600;border-bottom:1px solid #E2DACD;padding:6px}.pp-t td{border-bottom:1px solid #EFE7DA;padding:8px 6px;vertical-align:top}.pp-t td:not(:first-child),.pp-t th:not(:first-child){text-align:right}.pp-t small{display:block;color:#7A7268;font-size:11.5px;line-height:1.35;margin-bottom:2px}.pp-q{white-space:nowrap}.pp-d td:nth-child(3),.pp-d td:nth-child(4){width:30%}.pp-tot td{font-weight:800;font-size:15px;border-top:2px solid #2E2E2E}.pp-add td{color:#7A7268}.pp-add.on td{color:#2E2E2E}.pp-add i{font-style:normal;font-size:11px;background:#EFE7DA;border-radius:99px;padding:1px 7px;margin-left:4px}.pp-add label{cursor:pointer}.pp-n,.pp-pay{font-size:13.5px;line-height:1.55;padding-left:20px;margin:0}.pp p{font-size:13.5px;line-height:1.55;margin:0}@media(max-width:640px){.pp-tiers{grid-template-columns:1fr}.pp-list{columns:1}.pp-h{flex-direction:column}.pp-meta{text-align:left}.pp-tier b{font-size:26px}}.pp-br{break-before:page;height:1px}@media print{.pp-tabs{display:none}.pp-tier.l{-webkit-print-color-adjust:exact;print-color-adjust:exact}.pp-tier.p,.pp-offer{-webkit-print-color-adjust:exact;print-color-adjust:exact}}`;
