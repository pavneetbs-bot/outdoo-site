// 186 Sales mode — an inside sales / CSP team member orders on outrr.in for a CRM lead (opened from the admin CRM with
// ?assist=<token>, 12 hours). 283: the same pass is the TEAM MODE opened from the admin Design studio — a lead or the Team
// library (no lead), with the profile's rights (rights.disc / book / pay / note). Team tools on the store come only from it. Same pages, customiser and checkout; Made to Order prices open; contact details from the
// lead; "Place order" makes the order for the customer (sales_place_order) and gives the payment link to send them.
/* STAGING ONLY (never merged to main): /#teamplan=<plan id> → sign in with a team login → a team pass on that plan (design_start, the database checks the rights) */
(function () {
  if (!/^staging\.|^127\.0\.0\.1$/.test(location.hostname)) return;
  var m = /teamplan=([0-9a-f-]{36})/.exec(String(window.__aHash || location.hash || "")); if (!m) return; var id = m[1];
  try { sessionStorage.removeItem('outrr_as_off'); sessionStorage.removeItem('outrr_assist'); localStorage.removeItem('outrr_team_pass'); } catch (e) {}
  var n = 0, t = setInterval(function () { if (!window.acRequire || !(window.OUTRR_SUPA || {}).url) { if (++n > 100) clearInterval(t); return; } clearInterval(t);
    window.acRequire(async function () {
      var S = window.OUTRR_SUPA, r = await fetch(S.url + '/rest/v1/rpc/design_start', { method: 'POST', headers: { apikey: S.anon, Authorization: 'Bearer ' + await window.acToken(), 'Content-Type': 'application/json' }, body: JSON.stringify({ p_plan: id }) }), j = await r.json().catch(function () { return null; });
      if (!r.ok || !j || !j.token) { alert((j && j.message) || 'Could not open the plan'); return; }
      location.replace('/?assist=' + j.token + '#splan=' + id);
    }, 'Staging: sign in with your team email'); }, 300);
})();
(function () {
  var KEY = 'outrr_assist', q = null;
  try { q = new URLSearchParams(location.search).get('assist'); } catch (e) {}
  if (q && /^[0-9a-f]{48}$/.test(q)) { try { sessionStorage.setItem(KEY, q); sessionStorage.removeItem('outrr_as_off'); } catch (e) {} try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {} }
  var tok = null, LK = 'outrr_team_pass', carried = false; try { tok = sessionStorage.getItem(KEY); } catch (e) {}
  /* 469 (owner: "naye tab mei team mode nahi"): the last TEAM edit pass is kept on this browser till it ends — a new tab / copied
     link / bookmark opens in team mode too. Sales mode (orders for a customer) and view-only passes stay in their own tab. */
  /* 609 (22 Dec test): a tab where Exit was tapped never takes another tab's carried pass — it reopened this tab's plan under that other lead's pass */
  var asOff = false; try { asOff = !!sessionStorage.getItem('outrr_as_off'); } catch (e) {}
  if (!tok && !asOff) { try { var lp = JSON.parse(localStorage.getItem(LK) || 'null'); if (lp && lp.t && lp.exp > Date.now()) { tok = lp.t; carried = true; sessionStorage.setItem(KEY, tok); } else if (lp) localStorage.removeItem(LK); } catch (e) {} }
  /* 549 (owner: customer link opened in team mode): a customer link (?p=…) always opens exactly as the customer sees it — no team pass on that page */
  try { if (!q && new URLSearchParams(location.search).get('p')) return; } catch (e) {}
  if (!tok) return;
  window.ASSIST = { token: tok };

/* Team time (owner 15-Dec-2026): while a Flow team pass is open, every 30 s the planner / customiser / store gets 30 s of
   ACTIVE time (a touch in the last 2 min) or IDLE time, credited in Flow to the person whose pass it is. Background tab = nothing;
   30 min without a touch = away, nothing. */
(function () {
  var URL_ = 'https://sxwumzkdyclhjqnfnxfk.supabase.co/rest/v1/rpc/time_beat_pass', KEY = 'sb_publishable_cAe7rlrcGCe2p_SkK8epww_YFFTweLm';
  var last = Date.now(), buf = {}, n = 0;
  var mark = function () { last = Date.now(); };
  ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll'].forEach(function (t) { addEventListener(t, mark, { passive: true, capture: true }); });
  function where() {
    var pl = document.getElementById('plOv'); if (pl && pl.style.display !== 'none' && pl.offsetParent !== null) return ['planner', 'Planner', (document.querySelector('.pl-sunm') || {}).textContent || ''];
    var ov = document.getElementById('mtoOv'); if ((ov && ov.classList.contains('open')) || document.getElementById('mtoFull') || document.body.classList.contains('wd-on')) return ['customiser', 'Customiser', location.pathname];
    return ['outrr', 'Store', location.pathname];
  }
  function tick() { if (document.hidden || !window.ASSIST || !window.ASSIST.token) return; var q = Date.now() - last; if (q > 1800000) return;
    var w = where(), k = w.join('|'), b = buf[k] || (buf[k] = { w: w, a: 0, i: 0 }); if (q <= 120000) b.a += 30; else b.i += 30; }
  function flush() { var t = window.ASSIST && window.ASSIST.token, rows = buf; buf = {}; if (!t) return;
    Object.keys(rows).forEach(function (k) { var r = rows[k]; if (!r.a && !r.i) return;
      try { fetch(URL_, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + KEY },
        body: JSON.stringify({ p_token: t, p_app: r.w[0], p_screen: r.w[1], p_ref: String(r.w[2] || '').trim().slice(0, 120), p_active: r.a, p_idle: r.i }) }).catch(function () {}); } catch (e) {} }); }
  setInterval(function () { tick(); n++; if (n % 2 === 0) flush(); }, 30000);
  addEventListener('pagehide', flush); document.addEventListener('visibilitychange', function () { if (document.hidden) flush(); });
})();
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function exit(why) { try { sessionStorage.removeItem(KEY); var lp = JSON.parse(localStorage.getItem(LK) || 'null'); if (lp && lp.t === tok) localStorage.removeItem(LK); } catch (e) {} window.ASSIST = null; var b = document.getElementById('asBar'); if (b) b.remove(); document.body.classList.remove('assist');
    if (why) alert(why); }
  window.assistExit = function () { exit(); try { sessionStorage.setItem('outrr_as_off', '1'); sessionStorage.setItem('outrr_noreopen', '1'); } catch (e) {} location.href = location.pathname; };
  function when(t) { try { return new Date(t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; } }
  function bar(d) {
    var css = document.createElement('style'), team = d.mode === 'team', r = d.rights || {};
    /* 468 (owner: "phone pe banner bohot bada"): one slim line fixed on top (ⓘ shows the rights); every full-screen view starts below it (--asb) */
    css.textContent = '#asBar{position:fixed;top:0;left:0;right:0;z-index:99999;background:' + (team ? '#1F3A5F' : '#2E2E2E') + ';color:#fff;font:12.5px/1.35 Inter,system-ui,sans-serif;padding:5px 10px;padding-top:calc(5px + env(safe-area-inset-top));display:flex;gap:4px 10px;align-items:center;flex-wrap:wrap;box-sizing:border-box}' +
      '#asBar .ln{display:flex;gap:8px;align-items:center;min-width:0;flex:1;white-space:nowrap;overflow:hidden}#asBar .ln span{overflow:hidden;text-overflow:ellipsis}#asBar .more{display:none;width:100%;font-size:12px}#asBar.open .more{display:block}#asBar .inf{margin:0!important;background:none!important;border:1px solid rgba(255,255,255,.5)!important;color:#fff!important;width:24px;height:24px;border-radius:50%!important;padding:0!important;font:700 12px Inter,sans-serif!important;flex:none}' +
      'body.assist{padding-top:var(--asb,0px)}body.assist #plOv,body.assist .pg3-ov,body.assist .pp-ov,body.assist .sp-ov,body.assist .mto-ov{top:var(--asb,0px)!important}body.assist .pl-u{height:calc(100dvh - 57px - var(--asb,0px))}' +
      'body.assist.cb-studio{--cbsh:calc(60px + var(--asb,0px))}body.assist .cbs-hd{padding-top:var(--asb,0px)!important}@media(max-width:899px){body.assist.cb-studio{--cbsh:calc(96px + var(--asb,0px))}body.assist.cb-studio:has(#cbsSteps:empty){--cbsh:calc(56px + var(--asb,0px))}body.assist .cbs-hd{padding-top:calc(6px + var(--asb,0px))!important}}' +
      '#asBar b{color:' + (team ? '#fff' : '#F2B49C') + '}#asBar .tg{background:#fff;color:' + (team ? '#1F3A5F' : '#2E2E2E') + ';font-weight:700;font-size:11px;padding:2px 7px;border-radius:4px}#asBar .mu{color:#C8D6EA}#asBar button{margin-left:auto;background:' + (team ? '#fff' : '#BE5633') + ';color:' + (team ? '#1F3A5F' : '#fff') + ';border:0;border-radius:8px;padding:6px 12px;font:inherit;font-weight:600;cursor:pointer}' +
      '#asDone{position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:16px}' +
      '#asDone .bx{background:#fff;border-radius:16px;max-width:520px;width:100%;padding:22px;font:14px/1.5 Inter,system-ui,sans-serif}#asDone input{width:100%;padding:10px;border:1px solid #DDD5C8;border-radius:10px;font:inherit}' +
      '#asDone .ac{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}#asDone .ac a,#asDone .ac button{border:0;border-radius:10px;padding:10px 14px;font:inherit;cursor:pointer;text-decoration:none}' +
      '#asDone .p{background:#BE5633;color:#fff}#asDone .g{background:#F6F1E7;color:#2E2E2E}';
    document.head.appendChild(css);
    var b = document.createElement('div'); b.id = 'asBar';
    if (team) {
      var can = r.ro ? ['view only — use Open in the admin to edit'] : ['edit design'].concat(r.note ? ['team notes'] : [], +r.disc ? ['discount up to ' + (+r.disc) + '%'] : [], r.book ? ['booking amount'] : [], r.pay ? ['payment link'] : ['no payment link']);
      b.innerHTML = '<div class="ln"><span class="tg">TEAM</span><span><b>' + esc(d.staff) + '</b> · ' + (d.lib ? (r.ro ? 'View only' : 'Team library') : '<b>' + esc(d.name || d.phone) + '</b> (' + esc(d.lead_no) + ')') + '</span></div>' +
        '<button type="button" class="inf" title="What this pass can do" onclick="this.parentNode.classList.toggle(\'open\')">i</button><button type="button" onclick="assistExit()">Exit</button>' +
        '<div class="more"><span class="mu">Can: ' + esc(can.join(' · ')) + ' · Pass till ' + esc(when(d.expires_at)) + '</span></div>';
    } else b.innerHTML = '<div class="ln"><span class="tg">SALES</span><span>For <b>' + esc(d.name || d.phone) + '</b> · ' + esc(d.lead_no) + '</span></div>' +
      '<button type="button" class="inf" title="Details" onclick="this.parentNode.classList.toggle(\'open\')">i</button><button type="button" onclick="assistExit()">Exit</button>' +
      '<div class="more"><span class="mu">' + esc(d.phone) + (d.city ? ' · ' + esc(d.city) : '') + ' · by ' + esc(d.staff) + ' (' + (d.role === 'csp' ? 'CSP' : 'inside sales') + ')</span></div>';
    document.body.insertBefore(b, document.body.firstChild); document.body.classList.add('assist');
    /* 308 (owner): a pass opened on an existing plan / design only saves that one — a new one is started from the LifeWall CRM (super admin excepted; the server refuses it too) */
    if (team && !r.super && !r.ro && (d.plan_id || d.design_id)) { document.body.classList.add('as-nonew'); var c2 = document.createElement('style'); c2.textContent = (d.plan_id ? 'body.as-nonew [data-pl="newplan"]{display:none!important}' : '') + (d.design_id ? 'body.as-nonew [data-dsx="new"],body.as-nonew [data-dsp="new"]{display:none!important}' : ''); document.head.appendChild(c2); }
    var fitB = function () { document.documentElement.style.setProperty('--asb', b.offsetHeight + 'px'); };
    fitB(); try { new ResizeObserver(fitB).observe(b); } catch (e) { addEventListener('resize', fitB); }
  }
  // what the admin asked to open (#splan=new:terrace, #studio=pergola, #sdesign=<id>); #splan=<id> is index.html's
  function route() {
    var h = String(window.__aHash || location.hash || ''), m;
    var wait = function (ok, go, n) { n = n || 0; if (ok()) return go(); if (n < 160) setTimeout(function () { wait(ok, go, n + 1); }, 250); };
    if ((m = h.match(/splan=new:(terrace|lawn)/))) return wait(function () { return !!(window.outrrPlan && window.mtoSpaceAsk); }, function () { window.outrrPlan({ ask: m[1] }); });   // the space picker: A new space → lawn / terrace → roof
    if ((m = h.match(/studio=(pergola|cabin)/))) return wait(function () { return !!window.studioGo; }, function () { window.studioGo(m[1]); });
    if ((m = h.match(/sdesign=([0-9a-f-]{36})/))) return wait(function () { var P = typeof PRODS !== 'undefined' ? PRODS : window.PRODS; return !!(window.mtoOpenDesign && P && Object.keys(P).length); }, function () {
      window._supaRpc('sales_design_get', { p_token: tok, p_id: m[1] }).then(function (r) { if (r && window.ASSIST && window.ASSIST.rights && window.ASSIST.rights.ro && window.mtoOpenProposal) window.mtoOpenProposal(r.sku, r.cfg, r.pincode); else if (r) window.mtoOpenDesign(r); else alert('This design is not open for this team link.'); }); });
  }
  function prefill() {
    var d = window.ASSIST; if (!d || d.lib) return; var set = function (id, v) { var e = document.getElementById(id); if (e && !e.value && v) { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); } };
    set('coName', d.name); set('coPh', String(d.phone || '').replace(/\D/g, '').slice(-10)); set('coEm', d.email); set('coCity', d.city);
  }
  var start = function () {
    if (!window._supaRpc) return setTimeout(start, 200);
    window._supaRpc('sales_session', { p_token: tok }).then(function (d) {
      if (!d) return exit(carried ? null : 'This team link has expired. Open it again from the admin.');
      try { if (d.mode === 'team' && !(d.rights || {}).ro) localStorage.setItem(LK, JSON.stringify({ t: tok, exp: new Date(d.expires_at).getTime() })); } catch (e) {}
      // rights: a Sales mode pass (CRM → Order for this customer) keeps the old tools; a team pass has exactly the profile's
      var r = d.rights || {}; d.rights = d.mode === 'team' ? r : Object.assign({ disc: r.super ? 15 : 8, book: true, pay: true, note: true }, r, { pay: true });
      if (d.lib) d.name = 'Team library';   // ASSIST.name = "the pass is live" for the older checks
      window.ASSIST = Object.assign({ token: tok }, d); bar(d); route();
      var rc = window.renderCheckout; window.renderCheckout = function () { var r = rc.apply(this, arguments); try { prefill(); } catch (e) {} return r; };
    }, function () { exit('Sales mode could not start (no connection to outrr). Try again from the CRM.'); });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  // after "Place order": the payment link for the customer (the order waits 72 hours)
  window.assistDone = function (res, c) {
    var d = window.ASSIST || {}, url = location.origin + '/#payfirst=' + res.id, amt = res.pay_now != null ? '₹' + Math.round(+res.pay_now).toLocaleString('en-IN') : '';
    var msg = 'Hi ' + (c.name || d.name || '') + ', your outrr order ' + (res.order_no || '') + ' is ready. Please pay ' + (amt ? amt + ' ' : '') + 'here to confirm it: ' + url + ' — Team outrr';
    var ph = String(c.phone || d.phone || '').replace(/\D/g, '').slice(-10);
    var w = document.createElement('div'); w.id = 'asDone';
    w.innerHTML = '<div class="bx"><h3 style="margin:0 0 6px">Order ' + esc(res.order_no || '') + ' placed for ' + esc(c.name || d.name) + '</h3>' +
      '<p style="margin:0 0 10px">Send this payment link to the customer' + (amt ? ' — they pay <b>' + amt + '</b> now' : '') + '. It works for 72 hours; the order is confirmed when they pay. It is logged on the CRM lead.</p>' +
      '<input readonly value="' + esc(url) + '" onclick="this.select()">' +
      '<div class="ac"><a class="p" target="_blank" rel="noopener" href="https://wa.me/91' + ph + '?text=' + encodeURIComponent(msg) + '">Send on WhatsApp</a>' +
      '<button type="button" class="g" id="asCopy">Copy link</button><button type="button" class="g" id="asNew">New order for this customer</button></div></div>';
    document.body.appendChild(w);
    document.getElementById('asCopy').onclick = function () { try { navigator.clipboard.writeText(url); this.textContent = 'Copied'; } catch (e) {} };
    document.getElementById('asNew').onclick = function () { w.remove(); try { showHome(); } catch (e) { location.href = location.pathname; } };
  };
})();
