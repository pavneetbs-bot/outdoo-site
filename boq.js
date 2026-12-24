// outrr.in planner — BOQ tab of a booked plan (619, owner 23 Dec): what an element is made of, item by item.
// The recipe (which items, how much per running ft) and the item list come from boq_kit() at selling rates — a cost never reaches the browser.
// Picks start from the proposal's design; every change shows the difference from the booked price. Kept in su.boq = {el: {<bqid>: {slot, ed, add, ok}}}.
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const inr = n => '₹' + Math.round(Math.abs(n)).toLocaleString('en-IN');
const U = { sqft: 'sq ft', rft: 'ft', kg: 'kg', m: 'm', nos: 'nos', set: 'set', lot: 'lot', hr: 'hr' }, un = u => U[u] || u || '';
const VT = [['base', 'Base preparation'], ['coating', 'Coating'], ['brand', 'Brand (rate stays the same)']];   // colour = the Finishes tab
const COL = { bar: 'bar-counters' };
const IMG = [[/^ms /i, 'msfab'], [/cement fibre/i, 'cboard'], [/fluted panel/i, 'fluted'], [/hpl/i, 'hpl'], [/wpc|teak|hdhmr|board/i, 'board'], [/stacked|pu stone/i, 'stone'], [/granite|quartz|marble|onyx|terrazzo|kota/i, 'granite'],
  [/fixing/i, 'adhesive'], [/tile/i, 'tiles'], [/led profile|led strip|backlight/i, 'profile'], [/driver|wiring/i, 'wires'], [/laminated glass/i, 'lamglass'], [/glass|mirror/i, 'tglass'], [/paint|emulsion|coat|microcement/i, 'paint'], [/aluminium/i, 'alfab'], [/spot light/i, 'ceil'], [/spike/i, 'spike'], [/polycarb/i, 'polyc'], [/puf/i, 'puf'], [/aerocon/i, 'aerocon'], [/fountain|nozzle/i, 'nozzle'], [/pump/i, 'pump']];
const pic = it => it && it.img ? it.img : (z => z ? 'img/mats/' + z[1] + '.jpg' : '')(IMG.find(z => z[0].test((it && it.n) || '')));
const F0 = n => Math.round(n * 100) / 100;

export function index(kit) { if (kit.ix) return kit; kit.ix = Object.fromEntries(kit.items.map(x => [x.id, x])); kit.vx = Object.fromEntries(kit.vars.map(x => [x.id, x])); return kit; }
export const has = it => !!(it && COL[it.cat]);
const len = it => { const w = Math.max(+it.w || 0, +it.d || 0), d = Math.min(+it.w || 0, +it.d || 0); return it.shape === 'L' ? w + d : it.shape === 'curve' ? w * 1.3 : w; };   // = proposal.js

// kg of one metre of a tube from its size "40×40×2" — a bigger tube = more kg for the same frame
const kgm = s => { const m = /^(\d+)×(\d+)×([\d.]+)$/.exec(s || ''); return m ? 2 * (+m[1] + +m[2] - 2 * m[3]) * m[3] * 7.85 / 1000 : 0; };
const size = (item, id) => item && (item.sizes || []).find(z => z.id === id);
function rate(kit, l) { const it = kit.ix[l.i], z = size(it, l.v), a = it ? (z && z.a != null ? z.a : it.a || 0) : 1; return (it ? (z ? z.r : it.r) : 0) + (l.vars || []).reduce((s, v) => s + ((kit.vx[v] || {}).r || 0), 0) * a; }

// what the proposal picked for a choice: a design's own material / option / add-on; nothing picked = known false
function picked(sl, it) { const sku = it.cfgId || it.pick, D = sku && typeof window !== 'undefined' && (window.PRODS || (typeof PRODS !== 'undefined' ? PRODS : {}))[sku], m = (D && D.cz) || null, C = it.cfg || {}; let nm = '';
  if (!sku) { if (sl.k === 'store' && !it.nost) return { k: 'hpl', known: false }; return { k: sl.def, known: !sl.need }; }
  if (sl.from === 'material') nm = C.material || (m && m.materials && m.materials[0] && m.materials[0].name) || '';
  else if (sl.from[0] === '+') { const re = new RegExp(sl.from.slice(1), 'i'), ad = C.addons || (m ? (m.addons || []).filter(a => a.on).map(a => a.name) : []); const on = ad.some(a => re.test(a)); const o = on && sl.opts.find(o => o.rx); return { k: o ? o.k : sl.def, known: true }; }
  else { const re = new RegExp(sl.from, 'i'), G = C.groups || {}, k = Object.keys(G).find(x => re.test(x)); nm = k ? G[k] : (g => g && g.options && g.options[0] ? g.options[0].name : '')(m && (m.groups || []).find(g => re.test(g.name))); }
  const o = nm && sl.opts.find(o => o.rx && new RegExp(o.rx, 'i').test(nm)); return { k: o ? o.k : sl.def, known: !!o || !sl.need }; }

export function resolve(kit, it, E, booked) { index(kit); const R = kit.recipes[COL[it.cat]]; if (!R) return null; E = E || {}; const L1 = len(it), FH = { bar: 3.5, counter: 3 }, L0 = booked && booked.u === 'rft' && +booked.q > 0 ? +booked.q : booked && booked.u === 'sqft' && FH[it.cat] && +booked.q > 0 ? +booked.q / FH[it.cat] : L1   /* 623: a bar / counter is booked in sq ft of front now */, ed = E.ed || {};
  const slots = R.slots.map(sl => { const p = picked(sl, it), on = (E.slot || {})[sl.k]; return { ...sl, p, on: on || p.k, miss: !on && !p.known }; });
  const mk = (l, id, L) => ({ id, i: l.rate_id || null, v: l.var_id || null, vars: (l.vars || []).slice(), u: l.unit, role: l.role, q: l.f * L + l.x });
  const lines = [], ofs = (so, k) => (so.opts.find(o => o.k === k) || { lines: [] }).lines.map(l => [l, so.k + '.' + k + '.' + l.id]);
  R.base.forEach(l => lines.push(mk(l, 'base.' + l.id, L1))); slots.forEach(s => ofs(s, s.on).forEach(([l, id], n) => lines.push({ ...mk(l, id, L1), slot: s.k, first: !n })));
  const base0 = [...R.base.map(l => mk(l, '', L0)), ...slots.flatMap(s => ofs(s, s.p.k).map(([l]) => mk(l, '', L0)))], r0 = base0.reduce((a, l) => a + rate(kit, l) * l.q, 0);
  const out = lines.map(l => { const e = ed[l.id]; if (e) { if (e.off) return null; if (e.v && e.v !== l.v) { const a = size(kit.ix[l.i], l.v), b = size(kit.ix[l.i], e.v); if (l.i && kit.ix[l.i].u === 'kg' && a && b && kgm(a.n) && kgm(b.n)) l.q *= kgm(b.n) / kgm(a.n); l.v = e.v; } if (e.vars) l.vars = e.vars.slice(); if (e.q != null) l.q = +e.q; } return l; }).filter(Boolean);
  (E.add || []).forEach(a => { if (kit.ix[a.i]) out.push({ id: a.id, i: a.i, v: a.v || null, vars: (a.vars || []).slice(), q: +a.q || 0, own: true }); });
  out.forEach(l => { l.it = kit.ix[l.i] || null; l.q = l.it && (l.it.u === 'nos' || l.it.u === 'set') ? Math.ceil(l.q - 1e-6) : l.it && l.it.u === 'kg' ? Math.round(l.q) || F0(l.q) : F0(l.q); l.u = l.it ? l.it.u : l.u; l.r = rate(kit, l); l.amt = l.r * l.q; const vn = l.vars.map(v => kit.vx[v]).filter(Boolean).sort((a, b) => ['base', 'coating', 'colour', 'brand'].indexOf(a.t) - ['base', 'coating', 'colour', 'brand'].indexOf(b.t));
    l.n = l.it ? l.it.n : vn.filter(v => v.t !== 'brand').map(v => v.n).join(' + ') || 'Coating'; l.sub = [(size(l.it, l.v) || {}).n, ...(l.it ? vn : vn.filter(v => v.t === 'brand')).filter(v => v.t !== 'brand' || !l.it).map(v => v.n)].filter(Boolean).join(' · ');
    const s = slots.find(z => z.k === l.slot); l.miss = !!(s && s.miss && l.first); });
  const r = out.reduce((a, l) => a + l.amt, 0), P = booked ? +booked.amt || 0 : r0, d = Math.round(r - r0);
  return { L: L1, lines: out, slots, r0, r, P, now: P + d, d, rest: P - r0, miss: slots.filter(s => s.miss).length }; }

export const css = `.bq-t{display:flex;gap:4px;background:#EFE9DF;border-radius:99px;padding:4px;margin:0 0 10px;flex:none}.bq-t button{flex:1;border:0;background:none;border-radius:99px;min-height:40px;padding:0 8px;font:600 13px Inter,sans-serif;color:#2E2E2E;cursor:pointer}.bq-t .on{background:#2E2E2E;color:#fff}.bq-t button:disabled{color:#8b8479;cursor:default}
.bq-els{display:flex;gap:8px;overflow-x:auto;margin:0 0 12px;padding-bottom:2px;flex:none}.bq-els button{flex:none;border:1px solid #E2D6C4;background:#fff;border-radius:12px;padding:6px 12px;min-height:44px;text-align:left;font:600 13px/1.3 Inter,sans-serif;color:#2E2E2E;cursor:pointer}.bq-els small{display:block;font-weight:400;font-size:12px;color:#7A7268}.bq-els .on{border:2px solid #C26445;background:#FBEFE9}.bq-els .off{opacity:.6}
.bq h2{margin:0!important}.bq-s{margin:2px 0 12px;font-size:13px;color:#6d675e}.bq-r{border:1px solid #E2D6C4;border-radius:14px;margin:0 0 8px;background:#fff;overflow:hidden}.bq-r.open{border:2px solid #C26445}.bq-r.bad{border:2px solid #B3261E;background:#FFF6F5}
.bq-h{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:10px;align-items:center;width:100%;border:0;background:none;text-align:left;padding:9px 11px;cursor:pointer;color:#2E2E2E;font:14px/1.35 Inter,sans-serif}.bq-h img,.bq-h>i{width:44px;height:44px;border-radius:9px;object-fit:cover;background:#EFE9DF;display:block}.bq-h b{display:block;font-weight:600}.bq-h small{display:block;font-size:12.5px;color:#6d675e}.bq-h .e{color:#B3261E;font-weight:600}.bq-a{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.bq-e{border-top:1px solid #E2D6C4;padding:12px;display:grid;gap:14px;background:#fffdfa}.bq-e h3{font:600 13px Inter,sans-serif;margin:0 0 6px;color:#2E2E2E}.bq-c{display:flex;flex-wrap:wrap;gap:7px}.bq-c button{border:1px solid #E2D6C4;background:#fff;border-radius:10px;min-height:42px;padding:5px 12px;font:13px/1.3 Inter,sans-serif;color:#2E2E2E;text-align:left;cursor:pointer}.bq-c small{display:block;font-size:12px;color:#6d675e;font-weight:400}.bq-c .on{border:2px solid #C26445;background:#FBEFE9;font-weight:600}
.bq-q{display:flex;align-items:center;gap:8px;font:14px Inter,sans-serif}.bq-q button{width:44px;height:44px;border:1px solid #E2D6C4;background:#fff;border-radius:10px;font-size:20px;cursor:pointer;color:#2E2E2E}.bq-q input,.bq-f input{height:44px;border:1px solid #E2D6C4;border-radius:10px;text-align:center;font:16px Inter,sans-serif;background:#fff;color:#2E2E2E;width:88px;box-sizing:border-box}
.bq-ok.bq-fl{margin:0}.bq-ok p{margin:4px 0 0}.bq-ok .bq-x{min-height:36px;color:#8f3d20}.bq-x{border:0;background:none;color:#B3261E;font:600 13px Inter,sans-serif;min-height:44px;padding:0;justify-self:start;cursor:pointer}.bq-o{display:grid;gap:12px;margin:12px 0;padding:12px;background:#F8F4EC;border-radius:14px}.bq-o h3{font:600 13px Inter,sans-serif;margin:0 0 6px}
.bq-w{display:flex;justify-content:space-between;gap:12px;background:#EFE9DF;border-radius:12px;padding:10px 13px;font-size:13px;margin:4px 0 10px}.bq-w small{display:block;color:#6d675e;font-size:12.5px}.bq-n{width:100%;border:2px dashed #cdbba3;background:none;border-radius:14px;min-height:48px;font:600 14px Inter,sans-serif;color:#8f3d20;cursor:pointer}
.bq-f{border:2px solid #C26445;border-radius:14px;padding:12px;display:grid;gap:10px}.bq-f input{width:100%;text-align:left;padding:0 12px}.bq-f>div{max-height:280px;overflow:auto;display:grid}.bq-f>div button{display:flex;justify-content:space-between;gap:12px;border:0;border-bottom:1px solid #efe7da;background:none;min-height:44px;text-align:left;align-items:center;font:13.5px Inter,sans-serif;color:#2E2E2E;cursor:pointer}
.bq-tt{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:0 0 8px;font-variant-numeric:tabular-nums}.bq-tt span{font-size:12px;color:#6d675e}.bq-tt b{display:block;font-size:16px;color:#2E2E2E}.bq-tt .p{color:#8f3d20}.bq-tt .m{color:#3B6D11}#plOv .bq-ft{display:block!important}#plOv .bq-ft .pl-go{width:100%;display:block}.bq-ok{background:#E7F0DE;color:#2f5a0c;border-radius:12px;padding:10px 13px;font-size:13px;margin:0 0 10px}.bq button:focus-visible{outline:3px solid #2b6cb0;outline-offset:1px}`;

const B = (code, on, t, s) => `<button type="button" data-su="bq:${code}" class="${on ? 'on' : ''}" aria-pressed="${!!on}">${esc(t)}${s ? `<small>${esc(s)}</small>` : ''}</button>`;
const grp = (t, a) => `<div><h3>${esc(t)}</h3><div class="bq-c">${a.join('')}</div></div>`;
const slotRow = s => grp(s.t, s.opts.map(o => B(`slot:${s.k}:${o.k}`, !s.miss && s.on === o.k, o.t)));

function editor(kit, l, X) { let h = ''; const s = l.first && X.slots.find(z => z.k === l.slot); if (s) h += slotRow(s);
  const it = l.it; if (it && (it.sizes || []).length > 1) { const tube = it.u === 'kg'; let Z = it.sizes; if (tube && Z.length > 14) { const c = (size(it, l.v) || {}).n, k0 = kgm(c); if (k0) Z = Z.filter(z => z.id === l.v || (kgm(z.n) && kgm(z.n) >= k0 * 0.5 && kgm(z.n) <= k0 * 2)); }
    h += grp(Z.some(z => /×|mm/.test(z.n)) ? 'Size' : 'Type', Z.map(z => B(`v:${l.id}:${z.id}`, z.id === l.v, z.n, tube ? '' : inr(rate(kit, { ...l, v: z.id })) + ' / ' + un(it.u)))); }
  const J = new Set([...(it ? it.join || [] : []), ...l.vars]);
  VT.forEach(([t, n]) => { const V = it ? kit.vars.filter(v => v.t === t && J.has(v.id)) : t === 'coating' ? kit.vars.filter(v => v.t === t) : []; if (!V.length || (t === 'brand' && !V.some(v => l.vars.includes(v.id)))) return; h += grp(n, V.map(v => B(`j:${l.id}:${v.id}`, l.vars.includes(v.id), v.n))); });
  h += `<div><h3>Quantity</h3><div class="bq-q"><button type="button" data-su="bq:q:${l.id}:-1" aria-label="Less">−</button><input inputmode="decimal" data-bqq="${esc(l.id)}" aria-label="Quantity" value="${l.q}"><button type="button" data-su="bq:q:${l.id}:1" aria-label="More">+</button><span>${un(l.u)}</span></div></div>`;
  return `<div class="bq-e">${h}<button type="button" class="bq-x" data-su="bq:del:${l.id}">Remove this item</button></div>`; }
const row = (kit, l, i, X, open) => { const o = open === l.id, im = pic(l.it || { n: l.n }), sl = X.slots.find(z => z.k === l.slot); return `<div class="bq-r${o ? ' open' : ''}${l.miss ? ' bad' : ''}" id="bq-${esc(l.id)}"><button type="button" class="bq-h" data-su="bq:open:${esc(l.id)}" aria-expanded="${o}">${im ? `<img src="${esc(im)}" alt="" loading="lazy">` : '<i></i>'}<span><b>${i + 1}. ${esc(l.n)}</b>${l.miss ? `<small class="e">${esc(sl.t)} not picked yet</small>` : `<small>${esc(l.sub || 'Standard')}</small>`}</span><span class="bq-a"><b>${inr(l.amt)}</b><small>${l.q} ${un(l.u)} × ${inr(l.r)}</small></span></button>${o ? editor(kit, l, X) : ''}</div>`; };

export function hits(kit, q) { q = String(q || '').trim().toLowerCase(); const L = kit.items.filter(x => !q || x.n.toLowerCase().includes(q)); return L.slice(0, 60).map(x => `<button type="button" data-su="bq:new:${x.id}"><span>${esc(x.n)}</span><span>${inr(x.r)} / ${un(x.u)}</span></button>`).join('') || '<p class="bq-s">No item with this name. Add it in the Item list on the admin first.</p>'; }

// els = [{i, nm, it, ok (has a recipe)}] · V = {el, open, add, find} (this screen only) · get(it) = {E, booked}
// what LifeWall Flow said about a final element (boq_sent) — s = {st, boq, so, ready, why}
export function flowLine(s) { const again = t => ` <button type="button" class="bq-x" data-su="bq:send">${t}</button>`; if (!s) return `<p>Not sent to LifeWall Flow yet.${again('Send now')}</p>`; if (s.st === 'sent') return '<p>Sending to LifeWall Flow…</p>'; if (s.st === 'none') return '';
  if (s.st === 'done') return `<p>In LifeWall Flow: <b>${esc(s.boq)}</b>. ${s.ready ? 'It is waiting for approval there. The Sales Order is made on approval.' : 'It goes for approval when the BOQ of the other elements is final.'}</p>`;
  if (s.why === 'so_approved') return `<p><b>${esc(s.so)}</b> is already approved by the customer, so Flow was not changed. This change needs a change order.</p>`;
  return `<p>${s.why === 'no_boq' ? 'Flow has no BOQ for this booking.' : s.why === 'no_line' ? `This element is not in <b>${esc(s.boq)}</b> in Flow.` : 'LifeWall Flow could not take it.'}${again('Send again')}</p>`; }
export const total = X => X.lines.reduce((a, l) => a + l.amt, 0);
export function panel(kit, els, V, get, sent) { const tabs = `<div class="bq-t" role="tablist"><button type="button" data-su="bq:off">Design</button><button type="button" class="on" aria-selected="true">BOQ</button><button type="button" disabled title="Opens in the next update">Finishes 🔒</button></div>`;
  if (!kit) return `<div class="pl-aq bq">${tabs}<p class="bq-s">Loading the items…</p></div>`; index(kit); const st = e => { if (!e.ok) return 'Items being added'; const g = get(e.it), X = resolve(kit, e.it, g.E, g.booked); return g.E && g.E.ok ? 'BOQ final ✓' : X.miss ? X.miss + ' left to pick' : X.lines.length + ' items'; };
  const cur = els.find(e => e.i === V.el) || els.find(e => e.ok), chips = `<div class="bq-els">${els.map(e => `<button type="button" data-su="bq:el:${e.i}" class="${cur && e.i === cur.i ? 'on' : ''}${e.ok ? '' : ' off'}">${esc(e.nm)}<small>${st(e)}</small></button>`).join('')}</div>`;
  if (!cur || !cur.ok) return `<div class="pl-aq bq">${tabs}${chips}<h2>${esc(cur ? cur.nm : 'BOQ')}</h2><p class="bq-s">${cur ? 'The items of this element are not added yet. The bar counter is ready to use.' : 'No bar counter on this plan. Its items are ready first, the other elements follow.'}</p></div>`;
  const g = get(cur.it), E = g.E || {}, X = resolve(kit, cur.it, E, g.booked), shown = new Set(X.lines.filter(l => l.first).map(l => l.slot)), rest = X.slots.filter(s => !shown.has(s.k));
  const h = `<div class="pl-aq bq">${tabs}${chips}<h2>${esc(cur.nm)}</h2><p class="bq-s">${F0(X.L)} ft of counter · booking ${esc(kit.booking || '')}. Tap an item to change it.</p>` + (E.ok ? `<div class="bq-ok"><b>BOQ final.</b> Changing anything opens it again.</div>` : '') +
    X.lines.map((l, i) => row(kit, l, i, X, V.open)).join('') + (rest.length ? `<div class="bq-o">${rest.map(slotRow).join('')}</div>` : '') +
    (Math.round(X.rest) ? `<div class="bq-w"><span><b>Goes with the design</b><small>Fixing material, packing, installation and whatever else is in the booked price</small></span><b>${X.rest < 0 ? '−' : ''}${inr(X.rest)}</b></div>` : '') +
    (V.add ? `<div class="bq-f"><input id="bqFind" placeholder="Search the item list" aria-label="Search the item list" value="${esc(V.find || '')}"><div id="bqHits">${hits(kit, V.find)}</div><button type="button" class="pl-bk" data-su="bq:noadd">Close</button></div>` : '<button type="button" class="bq-n" data-su="bq:add">+ Add an item</button>') + '</div>';
  return h + `<div class="pl-subar pl-edft bq-ft"><div class="bq-tt"><span>Proposal<b>${inr(X.P)}</b></span><span>BOQ now<b>${inr(X.now)}</b></span><span>Difference<b class="${X.d > 0 ? 'p' : X.d < 0 ? 'm' : ''}">${X.d ? (X.d > 0 ? '+' : '−') + inr(X.d) : '₹0'}</b></span></div>${E.ok ? `<div class="bq-ok bq-fl" role="status"><b>BOQ final ✓</b>${flowLine(sent && sent(cur.it))}</div>` : `<button type="button" class="pl-go" data-su="bq:done">${X.miss ? `Pick ${X.miss} left` : `Mark ${esc(cur.nm.toLowerCase())} BOQ final`}</button>`}</div>`; }

// one action → true = the plan changed (save it). A change opens a final BOQ again.
export function act(kit, a, it, V, get, mk) { const g = get(it), X = it && has(it) ? resolve(kit, it, g.E, g.booked) : null, k = a[1], ln = X && X.lines.find(l => l.id === a[2]);
  if (k === 'open') { V.open = V.open === a[2] ? null : a[2]; return false; } if (k === 'add') { V.add = true; V.find = ''; return false; } if (k === 'noadd') { V.add = false; return false; }
  if (k === 'done') { if (!X) return false; if (X.miss) { V.open = (X.lines.find(l => l.miss) || {}).id || null; return false; } mk(it).ok = new Date().toISOString(); return true; }
  if (!X) return false; const E = mk(it), own = (E.add || []).find(z => z.id === a[2]), e = () => own || ((E.ed = E.ed || {})[a[2]] = E.ed[a[2]] || {});
  if (k === 'slot') { const s = X.slots.find(z => z.k === a[2]); if (!s || !s.opts.some(o => o.k === a[3])) return false; (E.slot = E.slot || {})[a[2]] = a[3]; Object.keys(E.ed || {}).forEach(z => { if (z.startsWith(a[2] + '.')) delete E.ed[z]; }); const l = resolve(kit, it, E, g.booked).lines.find(z => z.slot === a[2]); V.open = l && ln !== l && V.open ? l.id : V.open; }
  else if (k === 'new') { if (!kit.ix[a[2]]) return false; const x = kit.ix[a[2]], id = 'n' + Date.now().toString(36); (E.add = E.add || []).push({ id, i: x.id, v: ((x.sizes || [])[0] || {}).id || null, vars: [], q: 1 }); V.add = false; V.open = id; }
  else if (!ln) return false;
  else if (k === 'v') e().v = a[3];
  else if (k === 'j') { const v = kit.vx[a[3]]; if (!v) return false; e().vars = ln.vars.filter(z => (kit.vx[z] || {}).t !== v.t).concat(v.t !== 'coating' && v.t !== 'brand' && ln.vars.includes(v.id) ? [] : [v.id]); }
  else if (k === 'q') e().q = Math.max(0.5, F0(ln.q + +a[3])); else if (k === 'qs') { const n = parseFloat(a[3]); if (!(n > 0) || n > 100000) return false; e().q = F0(n); }
  else if (k === 'del') { if (own) E.add = E.add.filter(z => z !== own); else e().off = 1; V.open = null; }
  else return false;
  delete E.ok; return true; }
