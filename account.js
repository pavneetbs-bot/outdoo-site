/* outrr — My account, order tracking, cancel / return, address book, GST details.
   Sign-in: 6-digit code sent to email (Supabase Auth OTP). Every rule is checked again in the
   database (025_customer_accounts.sql); this file only draws the screens. */
(function () {
  const S = () => window.OUTRR_SUPA || {}
  const KEY = 'outrr_session'
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
  const rs = n => '₹' + Math.round(+n || 0).toLocaleString('en-IN')
  const d8 = (t, time) => t ? new Date(t).toLocaleString('en-IN', time ? { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' } : { day: 'numeric', month: 'short', year: 'numeric' }) : ''
  const $ = id => document.getElementById(id)
  const say = m => (window.toast ? toast(m) : alert(m))
  const STATES = (typeof CO_STATES !== 'undefined' && CO_STATES) || ['Delhi', 'Haryana', 'Uttar Pradesh', 'Maharashtra', 'Karnataka', 'Tamil Nadu', 'Telangana', 'West Bengal', 'Gujarat', 'Rajasthan', 'Punjab']

  // ---------------------------------------------------------------- session (Supabase Auth REST)
  let sess = null; try { sess = JSON.parse(localStorage.getItem(KEY) || 'null') } catch (e) {}
  const saveSess = s => { sess = s; try { s ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY) } catch (e) {} ; paintIcon() }
  async function auth(path, body, token) {
    const r = await fetch(S().url + '/auth/v1/' + path, { method: 'POST', headers: { apikey: S().anon, 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body || {}) })
    const j = await r.json().catch(() => ({}))
    if (!r.ok) throw new Error(j.msg || j.error_description || j.message || 'Something went wrong')
    return j
  }
  const keep = j => saveSess({ access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() + (j.expires_in || 3600) * 1000, email: j.user?.email || sess?.email })
  async function token() {
    if (!sess) return null
    if (Date.now() > sess.expires_at - 60000) {
      try { keep(await auth('token?grant_type=refresh_token', { refresh_token: sess.refresh_token })) } catch (e) { saveSess(null); return null }
    }
    return sess.access_token
  }
  window.acToken = token
  async function rpc(fn, args, needLogin = true) {
    const t = await token()
    if (needLogin && !t) { acOpen(); throw new Error('Please sign in') }
    const r = await fetch(S().url + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: S().anon, Authorization: 'Bearer ' + (t || S().anon), 'Content-Type': 'application/json' }, body: JSON.stringify(args || {}) })
    const j = await r.json().catch(() => null)
    if (!r.ok) { if (r.status === 401) saveSess(null); throw new Error(j?.message || 'Something went wrong') }
    return j
  }

  // ---------------------------------------------------------------- page shell
  let me = null, orders = null, tab = 'orders'
  function view(html) {
    let el = $('account')
    if (!el) { el = document.createElement('div'); el.id = 'account'; el.style.display = 'none'; ($('checkout') || document.body).insertAdjacentElement('afterend', el) }
    el.innerHTML = `<div class="wrap ac">${html}</div>`
    if (typeof showView === 'function') showView('account'); else el.style.display = 'block'
  }
  function paintIcon() {
    document.querySelectorAll('.acicon').forEach(b => b.classList.toggle('in', !!sess))
  }

  window.acOpen = async function (t) {
    if (t) tab = t
    if (!S().url) return say('Accounts are unavailable right now')
    if (!(await token())) return signIn()
    view('<div class="ac-load">Loading your account…</div>')
    try { me = await rpc('customer_me'); orders = await rpc('customer_orders') } catch (e) { return view(`<div class="ac-card"><b>Couldn't load your account.</b><p>${esc(e.message)}</p><button class="btn" onclick="acOpen()">Try again</button></div>`) }
    draw()
  }

  // ---------------------------------------------------------------- sign in with an email code
  let pendingNext = null, pendingWhy = ''
  window.acRequire = async function (next, why) {
    if (!S().url) return say('Accounts are unavailable right now')
    if (await token()) return next()
    pendingNext = next; pendingWhy = why || ''; signIn()
  }
  function signIn(email = '', sent = false, err = '') {
    view(`<div class="ac-sign">
      <div class="ac-card">
        <h2>${sent ? 'Enter the code' : (pendingWhy || 'Sign in or create your account')}</h2>
        <p class="mut">${sent ? `We sent a 6-digit code to <b>${esc(email)}</b>. It works for 10 minutes.` : pendingWhy ? 'No password needed: we email you a 6-digit code. New here? The same code creates your account.' : 'Track orders, cancel, return, save addresses and get GST invoices. No password needed: we email you a code.'}</p>
        ${sent ? `<div class="fld"><label>6-DIGIT CODE</label><input id="acCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••" class="ac-code"></div>
          <button class="btn ac-wide" id="acGo" onclick="acVerify('${esc(email)}')">Sign in</button>
          <div class="ac-row"><a onclick="acSend('${esc(email)}')">Send a new code</a><a onclick="acSignIn()">Use another email</a></div>`
        : `<div class="fld"><label>EMAIL</label><input id="acEmail" type="email" autocomplete="email" placeholder="you@email.com" value="${esc(email)}"></div>
          <button class="btn ac-wide" id="acGo" onclick="acSend()">Send code</button>`}
        ${err ? `<div class="ac-err">${esc(err)}</div>` : ''}
        <p class="mut sm">Orders you placed earlier with this email show up in your account.</p>
      </div>
      ${pendingWhy ? '' : `<div class="ac-card ac-side"><h3>Track without signing in</h3><p class="mut">Use the order number and mobile number from your order.</p><button class="btn ghost ac-wide" onclick="acTrack()">Track an order</button></div>`}
    </div>`)
    setTimeout(() => { const i = $(sent ? 'acCode' : 'acEmail'); if (i) { i.focus(); i.onkeydown = e => { if (e.key === 'Enter') $('acGo').click() } } }, 50)
  }
  window.acSignIn = () => { pendingNext = null; pendingWhy = ''; signIn() }
  window.acSend = async function (email) {
    email = (email || $('acEmail')?.value || '').trim().toLowerCase()
    if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(email)) return signIn(email, false, 'Enter a valid email')
    const b = $('acGo'); if (b) { b.disabled = true; b.textContent = 'Sending…' }
    try { await auth('otp', { email, create_user: true }); signIn(email, true) }
    catch (e) { signIn(email, false, /rate|seconds/i.test(e.message) ? 'Please wait a minute before asking for another code.' : e.message) }
  }
  window.acVerify = async function (email) {
    const code = ($('acCode')?.value || '').replace(/\D/g, '')
    if (code.length !== 6) return signIn(email, true, 'Enter the 6-digit code from the email')
    const b = $('acGo'); if (b) { b.disabled = true; b.textContent = 'Signing in…' }
    try {
      keep({ ...(await auth('verify', { type: 'email', email, token: code })), user: { email } })
      if (pendingNext) { const n = pendingNext; pendingNext = null; pendingWhy = ''; return n() }
      if (window.outrrResume && window.outrrResume()) return   // 218: a plan was waiting for this sign-in (page reloaded meanwhile)
      acOpen('orders')
    }
    catch (e) { signIn(email, true, /expired|invalid/i.test(e.message) ? 'That code is wrong or has expired. Try again or send a new code.' : e.message) }
  }
  window.acSignOut = async function () {
    try { if (sess) await auth('logout', {}, sess.access_token) } catch (e) {}
    saveSess(null); me = null; orders = null; wl = null; wlPaint(); if (typeof showHome === 'function') showHome()
    say('Signed out')
  }


  // ---------------------------------------------------------------- wishlist (saved in the customer's account)
  let wl = null
  async function wlLoad() {
    if (wl) return wl
    const t = await token(); if (!t) return (wl = [])
    try { const r = await fetch(S().url + '/auth/v1/user', { headers: { apikey: S().anon, Authorization: 'Bearer ' + t } }); const j = await r.json(); wl = Array.isArray(j.user_metadata?.wishlist) ? j.user_metadata.wishlist : [] } catch (e) { wl = wl || [] }
    return wl
  }
  async function wlSave(list) {
    const t = await token(); if (!t) throw new Error('Please sign in again')
    const r = await fetch(S().url + '/auth/v1/user', { method: 'PUT', headers: { apikey: S().anon, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify({ data: { wishlist: list.slice(0, 200) } }) })
    if (!r.ok) throw new Error('Could not save your wishlist. Please try again.')
    wl = list; wlPaint()
  }
  function wlPaint() {
    const n = (wl || []).length
    document.querySelectorAll('.wlcount').forEach(el => { el.textContent = n || ''; el.hidden = !n })
    const id = typeof curPid !== 'undefined' ? curPid : null, b = $('pdWish')
    if (b) { const on = !!id && (wl || []).includes(id); b.classList.toggle('on', on); const l = b.querySelector('.wl-l'); if (l) l.textContent = on ? 'Saved' : 'Save' }
    // product cards + quick view hearts
    document.querySelectorAll('[data-wl]').forEach(h => { const on = (wl || []).includes(h.dataset.wl); h.classList.toggle('on', on); if (h.id === 'qvWl') h.textContent = on ? '♥' : '♡' })
  }
  window.acWlHas = id => (wl || []).includes(id)
  window.acWishToggle = function (id) {
    id = id || (typeof curPid !== 'undefined' ? curPid : null); if (!id) return
    if (!sess && typeof qvClose === 'function') qvClose()   // sign-in screen must not sit under the quick view
    acRequire(async () => {
      const list = [...await wlLoad()], i = list.indexOf(id)
      i >= 0 ? list.splice(i, 1) : list.unshift(id)
      try { await wlSave(list); say(i >= 0 ? 'Removed from wishlist' : 'Saved to wishlist') } catch (e) { say(e.message) }
      // signed in just now → the sign-in screen is showing: take them to the product they saved
      const onAc = $('account')?.style.display === 'block'
      if (onAc && $('wlGrid')) acWishlist()
      else if (onAc && typeof openProduct === 'function' && typeof PRODS !== 'undefined' && PRODS[id]) openProduct(id)
    }, 'Sign in to save your wishlist')
  }
  window.acWishlist = function () {
    acRequire(async () => {
      view('<div class="ac-load">Loading your wishlist…</div>')
      const list = (await wlLoad()).filter(id => typeof PRODS !== 'undefined' && PRODS[id])
      const inr0 = n => typeof inr === 'function' ? inr(n) : rs(n)
      view(`<div class="ac-card"><h2>My wishlist</h2>${list.length ? `<p class="mut">${list.length} saved item${list.length > 1 ? 's' : ''}</p>
        <div id="wlGrid" class="wl-grid">${list.map(id => { const x = PRODS[id]; return `<div class="wl-item">
          <div class="wl-img" onclick="openProduct('${esc(id)}')"><img src="${esc((typeof IMGS !== 'undefined' && IMGS[x.img]) || '')}" alt=""></div>
          <div class="wl-n" onclick="openProduct('${esc(id)}')">${esc(x.n)}</div><div class="wl-p">${x.oo === false ? 'Coming soon' : inr0(x.p)}</div>
          <div class="wl-a">${x.oo === false ? '' : `<button class="btn" onclick="addCart('${esc(id)}')">Add to cart</button>`}<button class="btn ghost" onclick="acWishToggle('${esc(id)}')">Remove</button></div></div>` }).join('')}</div>`
        : `<p class="mut" id="wlGrid">Nothing saved yet. Tap <b>♡</b> on any product to keep it here — it stays saved in your account on every device.</p><button class="btn" onclick="showHome()">Browse products</button>`}</div>`)
    }, 'Sign in to see your wishlist')
  }
  window.acWlPaint = wlPaint
  setTimeout(() => { if (sess) wlLoad().then(wlPaint) }, 500)

  // ---------------------------------------------------------------- account
  function draw() {
    const T = (k, l) => `<button class="${tab === k ? 'on' : ''}" onclick="acTab('${k}')">${l}</button>`
    view(`<div class="pagetop"><span class="bk" onclick="showHome()">←</span><h2>My account</h2></div>
      <div class="ac-hello"><div><b>Hi${me.name ? ', ' + esc(me.name.split(' ')[0]) : ''}</b><span>${esc(me.email)}</span></div><a onclick="acSignOut()">Sign out</a></div>
      <div class="ac-tabs">${T('orders', 'Orders')}${T('proposals', 'My designs')}${T('plans', 'Saved plans')}${T('shared', 'Shared with me')}${T('addresses', 'Addresses')}${T('profile', 'Profile & GST')}</div>
      <div id="acBody"></div>`)
    tab === 'orders' ? drawOrders() : tab === 'proposals' ? drawProposals() : tab === 'plans' ? drawPlans() : tab === 'shared' ? drawShared() : tab === 'addresses' ? drawAddresses() : drawProfile()
  }
  window.acTab = t => { tab = t; draw() }

  // ---------------------------------------------------------------- 197 / 246: My designs (every customiser saves here; stages set by outrr)
  const STG3 = { concept: ['Conceptualisation', '#F4F0EA', '#6B6660'], proposal: ['Proposal', '#FBEFE9', '#8a3a1f'], transformation: ['Transformation', '#E7F0DE', '#3B6D11'] }
  async function drawProposals() {
    const b = $('acBody'); if (!b) return; b.innerHTML = '<p class="mut">Loading your designs…</p>'
    let list = []; try { list = await rpc('my_proposals') || [] } catch (e) { b.innerHTML = `<p class="mut">${esc(e.message)}</p>`; return }
    b.innerHTML = '<p class="mut sm" style="margin:4px 0 12px">Every design you customise saves itself here. <b>Conceptualisation</b> while you design it → <b>Proposal</b> once you see your proposal → <b>Transformation</b> once it is ordered.</p>' +
      (list.length ? list.map(p => { const s = p.summary || {}, pr = p.price || {}, img = typeof PRODS !== 'undefined' && PRODS[p.sku] && typeof IMGS !== 'undefined' ? IMGS[PRODS[p.sku].img] : '', st = STG3[p.stage || 'proposal'] || STG3.proposal
        return `<div class="ac-order" style="padding:14px 16px"><div style="display:flex;gap:12px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap">
          <div style="display:flex;gap:12px;align-items:flex-start;min-width:0">${img ? `<img src="${esc(img)}" alt="" style="width:76px;height:60px;object-fit:cover;border-radius:8px;flex:none">` : ''}
          <div><b>${esc(p.name)}</b> <span style="display:inline-block;font-size:11px;font-weight:600;padding:3px 8px;border-radius:999px;background:${st[1]};color:${st[2]};margin-left:4px">${st[0]}</span>
            <div class="mut sm">${esc(p.no)} · ${[s.size, s.height ? s.height + ' clear' : '', s.colour, s.cover, s.layout].filter(Boolean).map(esc).join(' · ')}</div>
            ${(s.addons || []).length ? `<div class="mut sm">Add-ons: ${s.addons.map(esc).join(', ')}</div>` : ''}
            <div class="mut sm">${pr.total ? '<b>' + rs(pr.total) + '</b> incl. GST' + (pr.install ? ' and installation' : '') + ' · ' : ''}Saved ${d8(p.updated_at, true)}${p.carted_at && p.stage !== 'transformation' ? ' · <b>in the cart</b>' : ''}${p.around ? ' · ' + p.around + ' more thing' + (p.around > 1 ? 's' : '') + ' around it' : ''}</div></div></div>
          <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn" style="padding:8px 14px" onclick="acPropOpen('${p.id}')">Open</button>${p.stage !== 'concept' ? `<button class="btn ghost" style="padding:8px 12px" onclick="acPropSee('${p.id}')">Proposal</button>` : ''}<button class="btn ghost" style="padding:8px 12px" onclick="acPropRen('${p.id}')">Rename</button><button class="btn ghost" style="padding:8px 12px" onclick="acPropDup('${p.id}')">Duplicate</button><button class="btn ghost" style="padding:8px 12px" onclick="acShare('proposal','${p.id}')">Share</button><button class="btn ghost" style="padding:8px 12px" onclick="acPropDel('${p.id}')">Delete</button></div>
        </div></div>` }).join('') : '<div class="ac-empty"><p>No designs yet.</p><p class="mut sm">Customise a pergola, cabin, planter, bar or feature wall — it saves itself here as you go.</p></div>')
    drawProposals.list = list
    { const bb = $('acBody'); if (bb) addTrash(bb, 'proposal', drawProposals) }
    if (window._acPropWant) { const w = window._acPropWant; window._acPropWant = null; if (list.some(x => x.id === w)) acPropSee(w) }
  }
  const propRow = id => (drawProposals.list || []).find(x => x.id === id)
  window.acPropOpen = id => { const p = propRow(id); if (!p) return; if (window.mtoOpenDesign) mtoOpenDesign(p); else if (window.mtoOpenProposal) mtoOpenProposal(p.sku, p.cfg, p.pincode) }
  window.acPropSee = id => { const p = propRow(id); if (p && window.mtoOpenProposal) mtoOpenProposal(p.sku, p.cfg, p.pincode, p) }
  window.acPropRen = async id => { const p = propRow(id), n = prompt('Name this design', p ? p.name : ''); if (n == null || !n.trim()) return; try { await rpc('design_rename', { p_id: id, p_name: n.trim() }); drawProposals() } catch (e) { say(e.message) } }
  window.acPropDup = async id => { try { await rpc('design_duplicate', { p_id: id }); drawProposals() } catch (e) { if (!(window.outrrLimit && window.outrrLimit(e.message))) say(e.message) } }
  window.acPropDel = async id => { if (!confirm('Delete this design? You can bring it back from Deleted below for 180 days.')) return; try { await rpc('proposal_delete', { p_id: id }); drawProposals() } catch (e) { say(e.message) } }
  // 287: nothing is lost — deleted plans / designs stay 180 days under "Deleted" with Bring back
  async function addTrash(b, kind, redraw) {
    let t = []; try { t = (await rpc('my_trash') || []).filter(x => x.kind === kind) } catch (e) { return }
    if (!t.length || !b.isConnected) return
    const el = document.createElement('div'); el.style.marginTop = '18px'
    el.innerHTML = `<details><summary class="mut sm" style="cursor:pointer;font-weight:600">Deleted (${t.length}) — kept 180 days</summary>` + t.map(x => `<div class="ac-order" style="padding:12px 16px;opacity:.85"><div style="display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap">
      <div><b>${esc(x.name)}</b><div class="mut sm">Deleted ${d8(x.deleted_at, true)} by ${esc(x.by)}</div></div>
      <button class="btn ghost" style="padding:8px 12px" data-tr="${x.id}">Bring back</button></div></div>`).join('') + '</details>'
    el.addEventListener('click', async e => { const bt = e.target.closest('[data-tr]'); if (!bt) return; bt.disabled = true
      try { await rpc('trash_restore', { p_id: +bt.getAttribute('data-tr') }); say('Brought back'); redraw() } catch (er) { bt.disabled = false; if (!(window.outrrLimit && window.outrrLimit(er.message))) say(er.message) } })
    b.appendChild(el)
  }

  // ---------------------------------------------------------------- 195: saved plans ("Plan your space")
  const CATN = { cabin: 'Cabin', pergola: 'Pergola', sofa: 'Sofa set', swing: 'Swing', dining: 'Dining set', chair: 'Chairs', bench: 'Bench', table: 'Table', bar: 'Bar counter', planter: 'Planter', water: 'Water feature', sculpture: 'Sculpture', deck: 'Decking', railing: 'Railing', privacy: 'Privacy screen', feature: 'Feature wall', vgarden: 'Vertical garden', graffiti: 'Graffiti art', accover: 'AC cover', gate: 'Gate' }
  async function drawPlans() {
    const b = $('acBody'); if (!b) return; b.innerHTML = '<p class="mut">Loading your plans…</p>'
    let list = []; try { list = await rpc('my_plans') || [] } catch (e) { b.innerHTML = `<p class="mut">${esc(e.message)}</p>`; return }
    b.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin:4px 0 12px"><p class="mut sm" style="margin:0">Your terrace and lawn plans — they save themselves while you plan.</p>
        <button class="btn" style="padding:9px 16px" onclick="window.outrrPlan&&outrrPlan()">＋ Plan your space</button></div>` +
      (list.length ? list.map(p => `<div class="ac-order" style="padding:14px 16px">
        <div style="display:flex;gap:10px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap">
          <div><b>${esc(p.name)}</b><div class="mut sm">${p.kind === 'lawn' ? 'Lawn / garden' : 'Terrace'}${p.size ? ' · ' + esc(p.size) : ''} · ${p.item_count} thing${p.item_count === 1 ? '' : 's'}${p.est_total ? ' · about ' + rs(p.est_total) : ''}${p.city ? ' · ' + esc(p.city) : ''}${p.pincode ? ' ' + esc(p.pincode) : ''}</div>
            <div class="mut sm">${(p.kinds || []).map(k => CATN[k] || k).join(', ')}</div>
            <div class="mut sm">Saved ${d8(p.updated_at, true)}${p.carted_at ? ' · <b>in your cart ' + d8(p.carted_at, true) + '</b>' : ''}</div></div>
          <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn" style="padding:8px 14px" onclick="acPlanOpen('${p.id}')">Open</button>
            <button class="btn ghost" style="padding:8px 12px" onclick="acPlanRename('${p.id}')">Rename</button><button class="btn ghost" style="padding:8px 12px" onclick="acShare('plan','${p.id}')">Share</button><button class="btn ghost" style="padding:8px 12px" onclick="acPlanDup('${p.id}')">Duplicate</button><button class="btn ghost" style="padding:8px 12px" onclick="acPlanDel('${p.id}')">Delete</button></div>
        </div></div>`).join('') : '<div class="ac-empty"><p>No plans yet.</p><p class="mut sm">Set up your terrace or lawn, place a cabin, a pergola, seating, planters… and see it in 3D with prices.</p></div>')
    addTrash(b, 'plan', drawPlans)
  }
  window.acPlanOpen = id => { if (window.outrrPlan) outrrPlan({ load: id }) }
  window.acPlanRename = async id => { const nm = prompt('Name this plan'); if (!nm || !nm.trim()) return; try { await rpc('plan_rename', { p_id: id, p_name: nm.trim() }); drawPlans() } catch (e) { say(e.message) } }
  window.acPlanDup = async id => { try { await rpc('plan_duplicate', { p_id: id }); drawPlans(); say('Copy made — change it without touching the first one') } catch (e) { if (!(window.outrrLimit && window.outrrLimit(e.message))) say(e.message) } }   // 216
  window.acPlanDel = async id => { if (!confirm('Delete this plan? You can bring it back from Deleted below for 180 days.')) return; try { await rpc('plan_delete', { p_id: id }); drawPlans() } catch (e) { say(e.message) } }

  // ---------------------------------------------------------------- 224: sharing a plan / proposal with another outrr account
  async function drawShared() {
    const b = $('acBody'); if (!b) return; b.innerHTML = '<p class="mut">Loading…</p>'
    let list = []; try { list = await rpc('shared_with_me') || [] } catch (e) { b.innerHTML = `<p class="mut">${esc(e.message)}</p>`; return }
    b.innerHTML = '<p class="mut sm" style="margin:4px 0 12px">Plans and proposals other people shared with you. <b>View only</b> = you can look around it (3D, 2D, day / night, themes, measure); <b>Can edit</b> = your changes save into their plan (one person edits at a time).</p>' +
      (list.length ? list.map(p => `<div class="ac-order" style="padding:14px 16px"><div style="display:flex;gap:10px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap">
        <div><b>${esc(p.name)}</b> <span class="mut sm">· ${p.kind === 'plan' ? 'Plan' : 'Proposal ' + esc(p.no || '')}</span>
          <div class="mut sm">Shared by <b>${esc(p.owner)}</b> · ${p.role === 'edit' ? 'Can edit' : 'View only'}${p.size ? ' · ' + esc(p.size) : ''}${p.item_count ? ' · ' + p.item_count + ' things' : ''}${p.price && p.price.total ? ' · ' + rs(p.price.total) : ''}</div>
          <div class="mut sm">Updated ${d8(p.updated_at, true)}${p.expires_at ? ' · open till ' + d8(p.expires_at, true) : ''}${p.editing ? ` · <b style="color:#9B2C22">${esc(p.editing)} is editing now</b>` : ''}</div></div>
        <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn" style="padding:8px 14px" onclick="acShOpen('${p.kind}','${p.id}','${p.clink || ''}')">Open</button></div></div></div>`).join('')
      : '<div class="ac-empty"><p>Nothing shared with you yet.</p><p class="mut sm">When someone shares a plan or proposal with your email or mobile, it shows here.</p></div>')
  }
  window.acShOpen = async (k, id, cl) => { if (cl) { location.assign('/?p=' + cl); return }   /* 312: a share from the LifeWall team opens through its link */ if (k === 'plan') { if (window.outrrPlan) outrrPlan({ shared: id }); return }
    try { const p = await rpc('shared_proposal_get', { p_id: id }); if (p && window.mtoOpenProposal) mtoOpenProposal(p.sku, p.cfg, p.pincode) } catch (e) { say(e.message) } }
  const shBox = h => { let d = $('acShBox'); if (!d) { d = document.createElement('div'); d.id = 'acShBox'; d.style.cssText = 'position:fixed;inset:0;z-index:10050;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:14px'; d.onclick = e => { if (e.target === d) d.remove() }; document.body.appendChild(d) }
    d.innerHTML = `<div style="background:#fff;border-radius:14px;max-width:520px;width:100%;max-height:86vh;overflow:auto;padding:18px 18px 14px;position:relative"><button onclick="document.getElementById('acShBox').remove()" style="position:absolute;right:10px;top:8px;border:0;background:none;font-size:20px;cursor:pointer" aria-label="Close">✕</button>${h}</div>` }
  const SHD = [[1, '1 day'], [3, '3 days'], [7, '7 days'], [15, '15 days'], [30, '30 days'], [0, 'No limit']]   // 265: how long a share lasts
  const shMin = s => s < 60 ? s + ' sec' : Math.round(s / 60) + ' min', SEEN = { night: 'night view', day: 'day view', '2d': '2D layout', eye: 'eye level', measure: 'measurements', inside: 'inside the cabin', tour: 'the tour' }, shSeen = v => /^theme:/.test(v) ? v.slice(6) + ' theme' : SEEN[v] || v
  const ACTN = { share: 'shared it', role: 'changed access', unshare: 'stopped sharing', accept: 'got the invite', open: 'opened it', edit: 'made changes', copy: 'made their own copy', lock: 'started editing', unlock: 'stopped editing', delete: 'deleted it' }
  window.acShare = async (k, id, tabLog) => {
    let list = [], log = []; try { [list, log] = await Promise.all([rpc('share_list', { p_kind: k, p_id: id }), tabLog ? rpc('share_log', { p_kind: k, p_id: id }) : Promise.resolve([])]) } catch (e) { return say(e.message) }
    const opt = r => k === 'plan' ? `<select onchange="acShRole('${k}','${id}','${r.id}',this.value)" style="padding:4px"><option value="view"${r.role === 'view' ? ' selected' : ''}>View</option><option value="edit"${r.role === 'edit' ? ' selected' : ''}>Edit</option></select>` : '<span class="mut sm">View</span>'
    shBox(`<h3 style="margin:0 0 4px">Share this ${k}</h3><p class="mut sm" style="margin:0 0 12px">With someone's outrr account — their email or 10-digit mobile. Only you can share it further or delete it.</p>
      <div style="display:flex;gap:6px;flex-wrap:wrap"><input id="acShTo" placeholder="Email or mobile" style="flex:1;min-width:180px;padding:9px;border:1px solid #ccc;border-radius:8px">
        ${k === 'plan' ? '<select id="acShRl" style="padding:8px;border-radius:8px"><option value="view">Can view</option><option value="edit">Can edit</option></select>' : ''}
        <button class="btn" style="padding:9px 16px" onclick="acShAdd('${k}','${id}')">Share</button></div>
      <div style="margin:10px 0 2px"><b class="sm">How long can they open it?</b><div id="acShDays" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">${SHD.map(d => `<button type="button" class="btn ghost" data-d="${d[0]}" onclick="acShPick(this)" style="padding:6px 12px;border-radius:99px${d[0] === 7 ? ';background:#FBEFE9;border-color:#C26445;color:#9C4127' : ''}">${d[1]}</button>`).join('')}<input id="acShDn" type="number" min="1" max="3650" placeholder="Days" oninput="acShPick(null)" style="width:74px;padding:6px;border:1px solid #ccc;border-radius:99px;text-align:center"></div></div>
      <p class="mut sm" style="margin:6px 0 14px">${k === 'plan' ? 'Can edit: their changes save into this plan. One person edits at a time — the others see who is editing.' : 'Proposals are shared view only.'} View only: no prices, no downloads, no copies. No outrr account yet? They get it as soon as they sign up with that email / mobile.</p>
      <b class="sm">Shared with</b>${list.length ? list.map(r => `<div style="display:flex;gap:8px;align-items:center;justify-content:space-between;padding:7px 0;border-bottom:1px solid #eee"><div class="sm">${esc(r.name || r.email || r.phone)}<div class="mut sm">${esc([r.name ? r.email : '', r.name || r.email ? r.phone : ''].filter(Boolean).join(' · '))}${r.linked ? '' : ' · waiting for sign-up'}</div>${r.email ? `<div class="mut sm">${r.mail_at ? 'Emailed ' + d8(r.mail_at, true) + ' · ' : ''}${r.expires_at && new Date(r.expires_at) < Date.now() ? '' : `<a style="cursor:pointer;text-decoration:underline" onclick="acShResend('${k}','${id}','${r.id}')">Resend email</a>`}</div>` : ''}<div class="sm" style="color:${r.expires_at && new Date(r.expires_at) < Date.now() ? '#9B2C22' : '#6A6258'}">${r.expires_at ? (new Date(r.expires_at) < Date.now() ? 'Ended ' : 'Open till ') + d8(r.expires_at, true) : 'No time limit'} · <a style="cursor:pointer;text-decoration:underline" onclick="acShDays('${k}','${id}','${r.id}',7,true)">+7 days</a> · <a style="cursor:pointer;text-decoration:underline" onclick="acShDays('${k}','${id}','${r.id}',30,true)">+30 days</a>${r.expires_at ? ` · <a style="cursor:pointer;text-decoration:underline" onclick="acShDays('${k}','${id}','${r.id}',0,false)">No limit</a>` : ''}</div></div>
        <div style="display:flex;gap:6px;align-items:center">${opt(r)}<button class="btn ghost" style="padding:4px 10px" onclick="acShDel('${k}','${id}','${r.id}')">Remove</button></div></div>`).join('') : '<p class="mut sm">Not shared yet.</p>'}
      <div style="margin-top:12px">${tabLog ? `<b class="sm">Activity</b>${log.length ? log.map(l => `<div class="sm" style="padding:5px 0;border-bottom:1px solid #f2f2f2"><b>${esc(l.who || '—')}</b> ${ACTN[l.action] || esc(l.action)}${l.target ? ' · ' + esc(l.target) : ''}${l.n > 1 ? ` <span class="mut">(×${l.n})</span>` : ''}<div class="mut sm">${d8(l.at, true)}${l.n > 1 || l.secs ? ' – ' + d8(l.last_at, true) : ''}${l.secs ? ' · ' + shMin(l.secs) : ''}${l.seen && l.seen.length ? ' · looked at ' + esc(l.seen.map(shSeen).join(', ')) : ''}</div></div>`).join('') : '<p class="mut sm">Nothing yet.</p>'}` : `<a style="cursor:pointer;text-decoration:underline" onclick="acShare('${k}','${id}',true)">See activity — who opened or changed it</a>`}</div>`) }
  window.acShAdd = async (k, id) => { const to = ($('acShTo') || {}).value || '', rl = ($('acShRl') || {}).value || 'view'; if (!to.trim()) return say('Enter an email or mobile number')
    const dn = +(($('acShDn') || {}).value || 0), dp = document.querySelector('#acShDays [data-on]'), days = dn > 0 ? dn : dp ? +dp.getAttribute('data-d') : 7;
    try { const r = await rpc('share_add', { p_kind: k, p_id: id, p_contact: to.trim(), p_role: rl, p_days: days || null }); say(r && r.linked ? 'Shared — it shows in their account now' : 'Shared — they get it when they sign up with that ' + (/@/.test(to) ? 'email' : 'mobile')); acShare(k, id) } catch (e) { say(e.message) } }
  window.acShRole = async (k, id, sid, rl) => { try { await rpc('share_set', { p_share: sid, p_role: rl }); say('Access changed') } catch (e) { say(e.message) } acShare(k, id) }
  window.acShPick = b => { document.querySelectorAll('#acShDays [data-d]').forEach(x => { x.removeAttribute('data-on'); x.style.background = ''; x.style.borderColor = ''; x.style.color = '' }); if (b) { b.setAttribute('data-on', 1); b.style.background = '#FBEFE9'; b.style.borderColor = '#C26445'; b.style.color = '#9C4127'; const n = $('acShDn'); if (n) n.value = '' } }
  window.acShDays = async (k, id, sid, d, add) => { try { await rpc('share_days', { p_share: sid, p_days: d, p_add: !!add }); say(d ? 'Time added' : 'No time limit now') } catch (e) { say(e.message) } acShare(k, id) }
  window.acShResend = async (k, id, sid) => { try { await rpc('share_resend', { p_share: sid }); say('Email sent again') } catch (e) { say(e.message) } acShare(k, id) }   // 279
  window.acShDel = async (k, id, sid) => { if (!confirm('Stop sharing with this person?')) return; try { await rpc('share_remove', { p_share: sid }); acShare(k, id) } catch (e) { say(e.message) } }

  // ---------------------------------------------------------------- orders
  const STEPS = [['placed', 'Placed'], ['confirmed', 'Confirmed'], ['packed', 'Packed'], ['shipped', 'Shipped'], ['delivered', 'Delivered']]
  const LABEL = { placed: 'Order placed', confirmed: 'Confirmed', packed: 'Packed', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled', rto: 'Returned to seller', returned: 'Returned' }
  const RET = { requested: 'Return requested', approved: 'Return approved · pickup soon', rejected: 'Return not approved', picked_up: 'Picked up', received: 'Received · refund on the way', refunded: 'Refunded', cancelled: 'Return withdrawn' }
  const DEAD = ['cancelled', 'rto', 'returned']
  const stageOf = o => {
    const live = o.items.filter(i => !DEAD.includes(i.status))
    if (!live.length) return o.items.some(i => i.status === 'returned') ? 'returned' : 'cancelled'
    const idx = Math.min(...live.map(i => STEPS.findIndex(s => s[0] === i.status)))
    return STEPS[Math.max(0, idx)][0]
  }
  // 081: "24–27 Oct"
  const etaR = (a, b) => { const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], A = new Date(a + 'T00:00:00'), B = new Date((b || a) + 'T00:00:00'), f = d => d.getDate() + ' ' + M[d.getMonth()]
    return +A === +B ? f(A) : A.getMonth() === B.getMonth() ? A.getDate() + '–' + f(B) : f(A) + ' – ' + f(B) }
  function orderCard(o, full) {
    const st = stageOf(o), k = STEPS.findIndex(s => s[0] === st), dead = DEAD.includes(st)
    const ship = o.items.find(i => i.awb)
    const invSellers = full ? [...new Set(o.items.filter(i => i.invoice_no && i.seller_id).map(i => i.seller_id))] : []
    const canCancel = full && o.items.some(i => i.can_cancel)
    return `<div class="ac-order" id="ord-${o.id}">
      <div class="ao-top"><div><b>${esc(o.order_no)}</b><span>${d8(o.created_at)} · ${rs(o.total)} · ${o.payment_method === 'cod' ? 'Cash on delivery' : o.payment_status === 'paid' && o.pay_plan === 'split' && o.balance_status === 'pending' ? `Paid ${rs(o.advance_amount)} · ${rs(o.balance_amount)} due before dispatch` : o.payment_status === 'paid' ? 'Paid online' : o.payment_status === 'expired' ? 'Payment not completed' : 'Payment pending'}</span></div>
        <span class="ao-st ${dead || o.payment_status === 'expired' ? 'x' : st === 'delivered' ? 'ok' : ''}">${o.payment_method === 'prepaid' && o.payment_status === 'pending' ? 'Awaiting payment' : o.payment_method === 'prepaid' && o.payment_status === 'expired' ? 'Not paid' : LABEL[st]}</span></div>
      ${o.payment_method === 'prepaid' && ['pending', 'expired'].includes(o.payment_status) ? `<div class="ao-otp" style="background:#FBF0DC"><span>${o.payment_status === 'expired' ? 'This order was not paid within 24 hours, so it was not sent to the seller. You can still pay to place it.' : 'Your payment is not complete yet. The order goes to the seller as soon as it is paid.'}</span>
        ${window.outrrPay ? `<button class="btn" style="margin-top:8px;padding:10px 18px" onclick="this.disabled=true;this.textContent='Opening secure payment…';outrrPay('${o.id}',()=>location.reload(),w=>{alert(w);location.reload()})">Pay ${rs(o.pay_plan === 'split' ? o.advance_amount : o.total)} now</button>` : ''}</div>` : ''}
      ${full && o.pay_plan === 'split' && o.payment_status === 'paid' && o.balance_status === 'pending' && !dead ? `<div class="ao-otp" style="background:#FBF0DC"><span>You paid ${rs(o.advance_amount)}. The balance of <b>${rs(o.balance_amount)}</b> is due before dispatch; we email you when your order is ready.</span>
        ${window.outrrPay ? `<button class="btn" style="margin-top:8px;padding:10px 18px" onclick="this.disabled=true;this.textContent='Opening secure payment…';outrrPay('${o.id}',()=>location.reload(),w=>{alert(w);location.reload()},'balance')">Pay balance ${rs(o.balance_amount)}</button>` : ''}</div>` : ''}
      ${dead ? '' : `<div class="ao-bar">${STEPS.map((s, i) => `<div class="${i <= k ? 'on' : ''}"><i></i><span>${s[1]}</span></div>`).join('')}</div>`}
      ${ship && ship.ship_zone !== 'hyperlocal' ? `<div class="ao-ship">🚚 ${esc(ship.courier || 'Courier')} · AWB <b>${esc(ship.awb)}</b>${ship.tracking_url ? ` · <a href="${esc(ship.tracking_url)}" target="_blank" rel="noopener">Track shipment</a>` : ''}</div>` : ''}
      ${[...new Set(o.items.filter(i => i.delivery_otp).map(i => i.delivery_otp))].map(c => `<div class="ao-otp"><span>Local delivery is on its way. Your delivery code</span><b>${esc(c)}</b><small>Give it to the delivery person only after you receive your items.</small></div>`).join('')}
      <div class="ao-items">${o.items.map(i => `<div class="ao-it">
          <div class="im">${i.image_url ? `<img src="${esc(i.image_url)}" alt="" loading="lazy">` : ''}</div>
          <div class="tx"><div class="nm">${esc(i.name)}</div><div class="mut sm">Qty ${i.qty} · ${rs(i.gross)} · <b class="${DEAD.includes(i.status) ? 'red' : ''}">${LABEL[i.status]}</b>${i.status === 'delivered' && i.delivered_at ? ' ' + d8(i.delivered_at) : ''}${i.eta_to && !DEAD.includes(i.status) && i.status !== 'delivered' ? ` · Delivery by <b>${etaR(i.eta_from, i.eta_to)}</b>` : ''}</div>
            ${i.return ? `<div class="ao-ret ${i.return.status}">${RET[i.return.status]}${i.return.status === 'refunded' ? ` · ${rs(i.return.refund_amount)}` : ''}${i.return.seller_note && i.return.status === 'rejected' ? ` · ${esc(i.return.seller_note)}` : ''}${i.return.team_note && ['rejected', 'approved'].includes(i.return.status) ? ` · ${esc(i.return.team_note)}` : ''}
              ${full && ['requested', 'approved'].includes(i.return.status) ? ` <a onclick="acCancelReturn('${i.return.id}')">Withdraw</a>` : ''}</div>` : ''}
            ${full && i.can_return ? `<div class="sm"><a class="ao-act" onclick="acReturn('${o.id}','${i.id}')">Return this item</a> <span class="mut">until ${d8(i.return_until)}</span></div>` : ''}
            ${i.status === 'delivered' && !i.can_return && !i.return && i.return_until ? `<div class="mut sm">Return window closed ${d8(i.return_until)}</div>` : ''}
            ${full && i.status === 'delivered' ? `<div class="sm"><a class="ao-act" onclick="acRate('${o.id}')">★ Rate &amp; review</a></div>` : ''}
          </div></div>`).join('')}</div>
      ${full ? `<div class="ao-addr mut sm"><b>Deliver to</b> ${esc(o.customer_name)}, ${esc(o.address)}, ${esc(o.city)}, ${esc(o.state)} ${esc(o.pincode)} · ${esc(o.phone)}
        ${o.gstin ? `<br><b>GST invoice</b> ${esc(o.company_name)} · ${esc(o.gstin)}` : ''}</div>` : `<div class="ao-addr mut sm">Delivering to ${esc(o.city)}, ${esc(o.state)} ${esc(o.pincode)}</div>`}
      <div class="ao-acts">
        ${canCancel ? `<button class="btn ghost sm" onclick="acCancel('${o.id}')">Cancel</button>` : ''}
        ${full && o.can_edit ? `<button class="btn ghost sm" onclick="acEdit('${o.id}','address')">Change address</button><button class="btn ghost sm" onclick="acEdit('${o.id}','gst')">${o.gstin ? 'Change' : 'Add'} GST details</button>` : ''}
        ${invSellers.map((sid, n) => `<button class="btn ghost sm" onclick="acInvoice('${o.id}','${sid}')">Invoice${invSellers.length > 1 ? ' ' + (n + 1) : ''}</button>`).join('')}
        <button class="btn ghost sm" onclick="acTimeline('${o.id}')">Order history</button>
        <a class="sm" onclick="typeof waToggle==='function'?waToggle():0">Need help?</a>
      </div>
      ${full && !o.can_edit && !dead && o.invoiced && o.items.some(i => ['confirmed', 'packed'].includes(i.status)) ? `<div class="mut sm ao-note">The seller has made the tax invoice, so the address and GST details can't be changed now.</div>` : ''}
      <div class="ao-tl" id="tl-${o.id}" hidden>${timeline(o)}</div>
    </div>`
  }
  const EVL = { placed: 'Order placed', confirmed: 'Confirmed by the seller', packed: 'Packed', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled', rto: 'Returned to the seller',
    returned: 'Item returned', changed: 'You changed the order', return_requested: 'Return requested', return_approved: 'Return approved', return_rejected: 'Return not approved',
    return_picked_up: 'Return picked up', return_received: 'Return received', return_refunded: 'Refund sent', return_cancelled: 'Return withdrawn' }
  function timeline(o) {
    const seen = new Set(), ev = (o.events || []).filter(e => { const k = e.action + '|' + String(e.at).slice(0, 16); if (seen.has(k)) return false; seen.add(k); return true })
    return `<ul>${ev.map(e => `<li><span>${d8(e.at, true)}</span><b>${EVL[e.action] || e.action}</b>${e.note ? `<em>${esc(e.note)}</em>` : ''}</li>`).join('')}</ul>`
  }
  window.acTimeline = id => { const el = $('tl-' + id); if (el) el.hidden = !el.hidden }
  function drawOrders() {
    const b = $('acBody')
    if (!orders.length) { b.innerHTML = `<div class="ac-card ac-empty"><b>No orders yet</b><p class="mut">Orders you place while signed in, or earlier with ${esc(me.email)}, show up here.</p><button class="btn" onclick="showHome()">Start shopping</button></div>`; return }
    b.innerHTML = orders.map(o => orderCard(o, true)).join('')
  }
  const swap = o => { const i = orders.findIndex(x => x.id === o.id); if (i >= 0) orders[i] = o; draw() }

  // ---------------------------------------------------------------- modal
  function modal(title, body, foot) {
    acClose()
    const m = document.createElement('div'); m.className = 'acm'; m.id = 'acm'
    m.innerHTML = `<div class="acm-bg" onclick="acClose()"></div><div class="acm-box"><div class="acm-h"><b>${title}</b><span onclick="acClose()">✕</span></div><div class="acm-b">${body}</div><div class="acm-f">${foot}</div></div>`
    document.body.appendChild(m); document.body.classList.add('flt-open')
  }
  window.acClose = () => { $('acm')?.remove(); document.body.classList.remove('flt-open') }
  const busy = (id, on, txt) => { const b = $(id); if (b) { b.disabled = on; if (txt) b.textContent = txt } }
  const errIn = (msg) => { const e = document.querySelector('#acm .ac-err'); if (e) { e.textContent = msg; e.hidden = false } else say(msg) }

  // cancel
  const CANCEL_WHY = ['Ordered by mistake', 'Found a better price', 'Delivery is taking too long', 'Want to change the product', 'Other']
  window.acCancel = function (oid) {
    const o = orders.find(x => x.id === oid), can = o.items.filter(i => i.can_cancel)
    modal('Cancel items', `<p class="mut sm">Items that haven't shipped yet can be cancelled. ${o.payment_method === 'cod' ? 'Cash on delivery: nothing to refund.' : 'Paid online: the amount is refunded to your original payment method.'}</p>
      ${can.map(i => `<label class="ac-chk"><input type="checkbox" value="${i.id}" checked> ${esc(i.name)} <span class="mut">× ${i.qty}</span></label>`).join('')}
      <div class="fld"><label>REASON</label><select id="acWhy">${CANCEL_WHY.map(w => `<option>${w}</option>`).join('')}</select></div>
      <div class="ac-err" hidden></div>`,
      `<button class="btn ghost" onclick="acClose()">Keep order</button><button class="btn" id="acDo" onclick="acDoCancel('${oid}')">Cancel selected</button>`)
  }
  window.acDoCancel = async function (oid) {
    const ids = [...document.querySelectorAll('#acm .ac-chk input:checked')].map(x => x.value)
    if (!ids.length) return errIn('Select at least one item')
    busy('acDo', true, 'Cancelling…')
    try { swap(await rpc('customer_cancel', { p_order_id: oid, p_item_ids: ids, p_reason: $('acWhy').value })); acClose(); say('Cancelled') }
    catch (e) { busy('acDo', false, 'Cancel selected'); errIn(e.message) }
  }

  // change address / GST (only before the tax invoice — checked again in the database)
  const addrForm = (a = {}, pre = 'aa') => `
    ${(me?.addresses || []).length ? `<div class="fld"><label>SAVED ADDRESSES</label><select onchange="acFill(this.value,'${pre}')"><option value="">Choose…</option>${me.addresses.map(x => `<option value="${x.id}">${esc(x.label || x.name)} · ${esc(x.address.slice(0, 40))}, ${esc(x.city)}</option>`).join('')}</select></div>` : ''}
    <div class="f2"><div class="fld"><label>NAME</label><input id="${pre}N" value="${esc(a.name || a.customer_name || '')}"></div><div class="fld"><label>MOBILE</label><input id="${pre}P" maxlength="10" inputmode="numeric" value="${esc(a.phone || '')}"></div></div>
    <div class="fld"><label>ADDRESS</label><textarea id="${pre}A" rows="2">${esc(a.address || '')}</textarea></div>
    <div class="f2"><div class="fld"><label>CITY</label><input id="${pre}C" value="${esc(a.city || '')}"></div><div class="fld"><label>PINCODE</label><input id="${pre}Z" maxlength="6" inputmode="numeric" value="${esc(a.pincode || '')}"></div></div>
    <div class="fld"><label>STATE</label><select id="${pre}S"><option value="">Select state</option>${STATES.map(x => `<option${x === a.state ? ' selected' : ''}>${x}</option>`).join('')}</select></div>`
  const readAddr = pre => ({ name: $(pre + 'N').value.trim(), phone: $(pre + 'P').value.trim(), address: $(pre + 'A').value.trim(), city: $(pre + 'C').value.trim(), pincode: $(pre + 'Z').value.trim(), state: $(pre + 'S').value })
  window.acFill = function (id, pre) {
    const a = (me?.addresses || []).find(x => x.id === id); if (!a) return
    $(pre + 'N').value = a.name; $(pre + 'P').value = a.phone; $(pre + 'A').value = a.address; $(pre + 'C').value = a.city; $(pre + 'Z').value = a.pincode; $(pre + 'S').value = a.state
  }
  const gstForm = (co = '', g = '') => `<div class="fld"><label>BUSINESS NAME (as on GST)</label><input id="acCo" value="${esc(co)}"></div>
    <div class="fld"><label>GSTIN</label><input id="acGst" maxlength="15" style="text-transform:uppercase" value="${esc(g)}" placeholder="07ABCDE1234F1Z5"></div>`
  window.acEdit = function (oid, what) {
    const o = orders.find(x => x.id === oid)
    if (what === 'address') modal('Change delivery address', `<p class="mut sm">You can change this until the order is dispatched and the tax invoice is made.</p>${addrForm(o)}<div class="ac-err" hidden></div>`,
      `<button class="btn ghost" onclick="acClose()">Close</button><button class="btn" id="acDo" onclick="acDoEdit('${oid}','address')">Save address</button>`)
    else modal('GST invoice details', `<p class="mut sm">Get a GST invoice in your business name to claim input tax credit. Leave both empty to remove.</p>${gstForm(o.company_name || me.company_name || '', o.gstin || me.gstin || '')}<div class="ac-err" hidden></div>`,
      `<button class="btn ghost" onclick="acClose()">Close</button><button class="btn" id="acDo" onclick="acDoEdit('${oid}','gst')">Save</button>`)
  }
  window.acDoEdit = async function (oid, what) {
    const p = what === 'address' ? { address: readAddr('aa') } : { business: { company: $('acCo').value.trim(), gstin: $('acGst').value.trim().toUpperCase() } }
    busy('acDo', true, 'Saving…')
    try { swap(await rpc('customer_update_order', { p_order_id: oid, p })); acClose(); say('Order updated') }
    catch (e) { busy('acDo', false, 'Save'); errIn(e.message) }
  }

  // returns
  const RET_WHY = ['Damaged or broken', 'Wrong item or colour', 'Not as described / poor quality', 'Missing parts', 'Doesn\'t fit my space', 'Changed my mind']
  let retFiles = []
  window.acReturn = function (oid, iid) {
    const o = orders.find(x => x.id === oid), i = o.items.find(x => x.id === iid); retFiles = []
    modal('Return item', `<div class="ac-ri"><div class="im">${i.image_url ? `<img src="${esc(i.image_url)}" alt="">` : ''}</div><div><b>${esc(i.name)}</b><div class="mut sm">Return by ${d8(i.return_until)}</div></div></div>
      <div class="fld"><label>REASON</label><select id="acRw">${RET_WHY.filter(w => !i.made_to_order || !['Doesn\'t fit my space', 'Changed my mind'].includes(w)).map(w => `<option>${w}</option>`).join('')}</select>${i.made_to_order ? '<div class="mut sm">Made to order for you: returns only if it arrived damaged, defective or not as ordered.</div>' : ''}</div>
      <div class="fld"><label>DETAILS (optional)</label><textarea id="acRd" rows="2" placeholder="What's wrong? This helps us approve faster."></textarea></div>
      <div class="fld"><label>PHOTOS (up to 4, helps for damage)</label><input type="file" accept="image/*" multiple onchange="acPick(this)"><div id="acPh" class="ac-ph"></div></div>
      ${o.payment_method === 'cod' ? `<div class="fld"><label>YOUR UPI ID FOR THE REFUND</label><input id="acUpi" placeholder="name@okicici"></div>` : ''}
      <p class="mut sm">Refund: about ${rs(i.gross - (o.subtotal > 0 ? o.discount * i.gross / o.subtotal : 0))} once the item is picked up and checked. The seller replies within 48 hours.</p>
      <div class="ac-err" hidden></div>`,
      `<button class="btn ghost" onclick="acClose()">Close</button><button class="btn" id="acDo" onclick="acDoReturn('${oid}','${iid}')">Request return</button>`)
  }
  window.acPick = function (inp) {
    retFiles = [...inp.files].filter(f => /^image\//.test(f.type)).slice(0, 4)
    $('acPh').innerHTML = retFiles.map(f => `<img src="${URL.createObjectURL(f)}" alt="">`).join('')
  }
  async function shrink(file) {
    try {
      const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(file) })
      const k = Math.min(1, 1400 / Math.max(img.width, img.height)), c = document.createElement('canvas')
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      return await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.8))
    } catch (e) { return file }
  }
  window.acDoReturn = async function (oid, iid) {
    if ($('acUpi') && !/^[A-Za-z0-9._-]{2,}@[A-Za-z]{2,}$/.test($('acUpi').value.trim())) return errIn('Enter your UPI ID for the refund (e.g. name@okicici)')
    busy('acDo', true, 'Uploading…')
    try {
      const t = await token(), uid = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub, photos = []
      for (const f of retFiles) {
        const path = `${uid}/${iid}-${Date.now()}-${photos.length}.jpg`
        const r = await fetch(`${S().url}/storage/v1/object/returns/${path}`, { method: 'POST', headers: { apikey: S().anon, Authorization: 'Bearer ' + t, 'Content-Type': 'image/jpeg' }, body: await shrink(f) })
        if (!r.ok) throw new Error('Photo upload failed. Try smaller photos or skip them.')
        photos.push(path)
      }
      busy('acDo', true, 'Sending…')
      swap(await rpc('customer_request_return', { p_item_id: iid, p: { reason: $('acRw').value, details: $('acRd').value, photos, refund_upi: $('acUpi')?.value || null } }))
      acClose(); say('Return requested. We\'ll update you here.')
    } catch (e) { busy('acDo', false, 'Request return'); errIn(e.message) }
  }
  window.acCancelReturn = async function (rid) {
    if (!confirm('Withdraw this return request?')) return
    try { swap(await rpc('customer_cancel_return', { p_return_id: rid })) } catch (e) { say(e.message) }
  }

  // tax invoice (opens a printable page; "Save as PDF" from the print dialog)
  window.acInvoice = async function (oid, sid) {
    const w = window.open('', '_blank'); if (w) w.document.write('<p style="font-family:sans-serif;padding:20px">Loading invoice…</p>')
    try {
      const d = await rpc('customer_invoice', { p_order_id: oid, p_seller_id: sid }), o = d.order, s = d.seller, co = d.company || {}
      const live = d.lines.filter(l => !DEAD.includes(l.status)), lines = live.length ? live : d.lines
      const SC = { 'Jammu and Kashmir': '01', 'Himachal Pradesh': '02', 'Punjab': '03', 'Chandigarh': '04', 'Uttarakhand': '05', 'Haryana': '06', 'Delhi': '07', 'Rajasthan': '08', 'Uttar Pradesh': '09', 'Bihar': '10', 'Sikkim': '11', 'Arunachal Pradesh': '12', 'Nagaland': '13', 'Manipur': '14', 'Mizoram': '15', 'Tripura': '16', 'Meghalaya': '17', 'Assam': '18', 'West Bengal': '19', 'Jharkhand': '20', 'Odisha': '21', 'Chhattisgarh': '22', 'Madhya Pradesh': '23', 'Gujarat': '24', 'Dadra and Nagar Haveli and Daman and Diu': '26', 'Maharashtra': '27', 'Karnataka': '29', 'Goa': '30', 'Lakshadweep': '31', 'Kerala': '32', 'Tamil Nadu': '33', 'Puducherry': '34', 'Andaman and Nicobar Islands': '35', 'Telangana': '36', 'Andhra Pradesh': '37', 'Ladakh': '38' }
      const intra = (s.gstin || '').slice(0, 2) && (s.gstin || '').slice(0, 2) === SC[o.state]
      const m = n => (+n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      let tx = 0, gs = 0, tt = 0
      const rows = lines.map((l, i) => { const g = +l.gross - +l.taxable; tx += +l.taxable; gs += g; tt += +l.gross
        return `<tr><td>${i + 1}</td><td>${esc(l.name)}<br><small>${esc(l.sku)}</small></td><td>${esc(l.hsn || '—')}</td><td class=n>${l.qty}</td><td class=n>${m(l.taxable)}</td><td class=n>${+l.gst_pct}%</td>${intra ? `<td class=n>${m(g / 2)}</td><td class=n>${m(g / 2)}</td>` : `<td class=n>${m(g)}</td>`}<td class=n>${m(l.gross)}</td></tr>` + [['Packaging charges', +l.pack_fee || 0], ['Shipping charges', +l.ship_fee || 0]].filter(x => x[1]).map(([lb, f]) => { const ft = Math.round(f / (1 + +l.gst_pct / 100) * 100) / 100, fg = Math.round((f - ft) * 100) / 100; tx += ft; gs += fg; tt += f
          return `<tr><td></td><td>${lb}</td><td>${esc(l.hsn || '—')}</td><td class=n>1</td><td class=n>${m(ft)}</td><td class=n>${+l.gst_pct}%</td>${intra ? `<td class=n>${m(fg / 2)}</td><td class=n>${m(fg / 2)}</td>` : `<td class=n>${m(fg)}</td>`}<td class=n>${m(f)}</td></tr>` }).join('') }).join('')
      const html = `<!doctype html><html><head><meta charset="utf-8"><title>Invoice ${esc(lines[0].invoice_no)}</title><style>
        body{font:13px/1.45 Arial,sans-serif;color:#222;max-width:820px;margin:24px auto;padding:0 16px}h1{font-size:20px;margin:0}small,.mut{color:#777}
        .top{display:flex;justify-content:space-between;gap:20px;margin-bottom:16px}.g{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:14px}.box{border:1px solid #ddd;border-radius:8px;padding:10px}
        table{width:100%;border-collapse:collapse;margin:8px 0}th,td{border-bottom:1px solid #e5e5e5;padding:6px;text-align:left;vertical-align:top}th{background:#F6F1E7}.n{text-align:right}.tot td{font-weight:700}
        .p{margin:16px 0}@media print{.p{display:none}}</style></head><body>
        <div class="p"><button onclick="print()">Print / Save as PDF</button></div>
        <div class="top"><div><img src="${location.origin}/img/outrr-logo.png?v=3" alt="outrr" style="height:28px;width:auto;display:block;margin-bottom:10px"><h1>Tax invoice</h1><span class="mut">Original for recipient</span></div><div style="text-align:right">Invoice <b>${esc(lines[0].invoice_no)}</b><br>Date ${d8(lines[0].invoice_date || lines[0].confirmed_at || o.created_at)}<br>Order ${esc(o.order_no)}</div></div>
        <div class="g"><div class="box"><b>Sold by</b><br><b>${esc(s.legal_name || s.name)}</b><br>${esc(s.pickup_address || '')} ${esc(s.pickup_pincode || '')}<br>${s.gstin ? 'GSTIN ' + esc(s.gstin) : ''}${s.pan ? '<br>PAN ' + esc(s.pan) : ''}</div>
          <div class="box"><b>Bill to / ship to</b><br>${o.company_name ? `<b>${esc(o.company_name)}</b><br>` : ''}${esc(o.customer_name)}<br>${esc(o.address)}<br>${esc(o.city)}, ${esc(o.state)} ${esc(o.pincode)}${o.gstin ? `<br>GSTIN <b>${esc(o.gstin)}</b>` : ''}<br>Place of supply: ${esc(o.state)}${SC[o.state] ? ' (' + SC[o.state] + ')' : ''}</div></div>
        <table><thead><tr><th>#</th><th>Item</th><th>HSN</th><th class=n>Qty</th><th class=n>Taxable</th><th class=n>GST</th>${intra ? '<th class=n>CGST</th><th class=n>SGST</th>' : '<th class=n>IGST</th>'}<th class=n>Total</th></tr></thead>
        <tbody>${rows}<tr class="tot"><td colspan="4">Total</td><td class=n>${m(tx)}</td><td></td>${intra ? `<td class=n>${m(gs / 2)}</td><td class=n>${m(gs / 2)}</td>` : `<td class=n>${m(gs)}</td>`}<td class=n>${m(tt)}</td></tr></tbody></table>
        <p class="mut">Amounts include GST. Payment: ${o.payment_method === 'cod' ? 'Cash on delivery' : 'Paid online'}.${+o.discount ? ' Coupon discounts are given by the marketplace and do not reduce this invoice.' : ''}</p>
        <p style="margin-top:30px">For ${esc(s.legal_name || s.name)}<br><small>Authorised signatory</small></p>
        <p class="mut" style="border-top:1px solid #eee;padding-top:8px">Sold through ${esc(co.brand_name || 'outrr')} (${esc(co.legal_name || '')}${co.gstin && !co.gstin_is_dummy ? ', GSTIN ' + esc(co.gstin) : ''}), an e-commerce operator. Computer-generated invoice.</p></body></html>`
      if (w) { w.document.open(); w.document.write(html); w.document.close() }
    } catch (e) { if (w) w.close(); say(e.message) }
  }

  // ---------------------------------------------------------------- addresses
  function drawAddresses() {
    const list = me.addresses || []
    $('acBody').innerHTML = `<div class="ac-grid">${list.map(a => `<div class="ac-card ac-addr">${a.is_default ? '<span class="ac-def">Default</span>' : ''}<b>${esc(a.label || a.name)}</b>
        <p>${esc(a.name)} · ${esc(a.phone)}<br>${esc(a.address)}<br>${esc(a.city)}, ${esc(a.state)} ${esc(a.pincode)}</p>
        <div class="ac-row"><a onclick="acAddr('${a.id}')">Edit</a>${a.is_default ? '' : `<a onclick="acAddrDefault('${a.id}')">Make default</a>`}<a class="red" onclick="acAddrDel('${a.id}')">Remove</a></div></div>`).join('')}
      <button class="ac-card ac-new" onclick="acAddr()">＋ Add an address</button></div>`
  }
  window.acAddr = function (id) {
    const a = (me.addresses || []).find(x => x.id === id) || { name: me.name || '', phone: me.phone || '' }
    modal(id ? 'Edit address' : 'New address', `<div class="fld"><label>LABEL (optional)</label><input id="adL" placeholder="Home, Office, Farmhouse…" value="${esc(a.label || '')}"></div>
      ${addrForm(a, 'ad').replace(/<div class="fld"><label>SAVED ADDRESSES[\s\S]*?<\/select><\/div>/, '')}
      <label class="ac-chk"><input type="checkbox" id="adD"${a.is_default ? ' checked' : ''}> Use as my default address</label><div class="ac-err" hidden></div>`,
      `<button class="btn ghost" onclick="acClose()">Close</button><button class="btn" id="acDo" onclick="acSaveAddr('${id || ''}')">Save</button>`)
  }
  window.acSaveAddr = async function (id) {
    busy('acDo', true, 'Saving…')
    try { me = await rpc('customer_save_address', { p: { id: id || null, label: $('adL').value, is_default: $('adD').checked, ...readAddr('ad') } }); acClose(); draw() }
    catch (e) { busy('acDo', false, 'Save'); errIn(e.message) }
  }
  window.acAddrDefault = async id => { const a = me.addresses.find(x => x.id === id); try { me = await rpc('customer_save_address', { p: { ...a, is_default: true } }); draw() } catch (e) { say(e.message) } }
  window.acAddrDel = async id => { if (!confirm('Remove this address?')) return; try { me = await rpc('customer_delete_address', { p_id: id }); draw() } catch (e) { say(e.message) } }

  // ---------------------------------------------------------------- profile + business details
  function drawProfile() {
    $('acBody').innerHTML = `<div class="ac-card ac-prof">
      <div class="f2"><div class="fld"><label>NAME</label><input id="prN" value="${esc(me.name || '')}"></div><div class="fld"><label>MOBILE</label><input id="prP" maxlength="10" inputmode="numeric" value="${esc(me.phone || '')}"></div></div>
      <div class="fld"><label>EMAIL (sign-in)</label><input value="${esc(me.email)}" disabled></div>
      <h3>Business / GST details</h3><p class="mut sm">Buying for a business, hotel, café or project? Add your GSTIN and we'll fill it in at checkout so your tax invoice carries it (input tax credit). You can change it on an order until the seller makes the invoice.</p>
      <div class="f2"><div class="fld"><label>BUSINESS NAME</label><input id="prC" value="${esc(me.company_name || '')}"></div><div class="fld"><label>GSTIN</label><input id="prG" maxlength="15" style="text-transform:uppercase" value="${esc(me.gstin || '')}"></div></div>
      <label class="ac-chk"><input type="checkbox" id="prW"${me.whatsapp_updates ? ' checked' : ''}> Order updates on WhatsApp</label>
      <div class="ac-err" hidden></div>
      <button class="btn" id="acDo" onclick="acSaveProfile()">Save</button></div>`
  }
  window.acSaveProfile = async function () {
    busy('acDo', true, 'Saving…')
    try { me = await rpc('customer_save_profile', { p: { name: $('prN').value, phone: $('prP').value, company_name: $('prC').value, gstin: $('prG').value.trim().toUpperCase(), whatsapp_updates: $('prW').checked } }); draw(); say('Saved') }
    catch (e) { busy('acDo', false, 'Save'); const x = document.querySelector('.ac-prof .ac-err'); x.textContent = e.message; x.hidden = false }
  }

  // ---------------------------------------------------------------- track without signing in
  window.acTrack = function (no = '', ph = '', err = '', res = null) {
    view(`<div class="pagetop"><span class="bk" onclick="showHome()">←</span><h2>Track your order</h2></div>
      <div class="ac-card ac-trk"><div class="f2"><div class="fld"><label>ORDER NUMBER</label><input id="tkO" placeholder="OR10002" value="${esc(no)}"></div>
        <div class="fld"><label>MOBILE USED FOR THE ORDER</label><input id="tkP" maxlength="10" inputmode="numeric" value="${esc(ph)}"></div></div>
        <button class="btn" id="tkGo" onclick="acDoTrack()">Track</button> ${sess ? '' : '<a class="sm" onclick="acOpen()">Sign in to cancel or return</a>'}
        ${err ? `<div class="ac-err">${esc(err)}</div>` : ''}</div>
      ${res ? orderCard(res, false) : ''}`)
  }
  window.acDoTrack = async function () {
    const no = $('tkO').value.trim(), ph = $('tkP').value.replace(/\D/g, '')
    if (!no || ph.length !== 10) return acTrack(no, ph, 'Enter the order number and the 10-digit mobile number')
    try { acTrack(no, ph, '', await rpc('track_order', { p_order_no: no, p_phone: ph }, false)) } catch (e) { acTrack(no, ph, e.message) }
  }

  // ---------------------------------------------------------------- checkout: saved address + GST invoice
  window.acCheckoutExtras = async function () {
    const box = $('coAcct'); if (!box) return
    if (!(await token())) { box.innerHTML = `<div class="secline"><a onclick="acOpen()">Sign in</a> to use saved addresses and track this order in My account.</div>`; return }
    try { me = me || await rpc('customer_me') } catch (e) { return }
    const list = me.addresses || []
    box.innerHTML = `${list.length ? `<div class="fld"><label>SAVED ADDRESSES</label><select onchange="acCoFill(this.value)"><option value="">Choose a saved address…</option>${list.map(a => `<option value="${a.id}">${esc(a.label || a.name)} · ${esc(a.address.slice(0, 40))}, ${esc(a.city)}</option>`).join('')}</select></div>` : ''}
      <div class="secline">Signed in as ${esc(me.email)} · this order will be in <a onclick="acOpen()">My account</a></div>`
    const em = $('coEm'); if (em && !em.value) em.value = me.email || ''
    const def = list.find(a => a.is_default); if (def && !$('coAd').value.trim()) acCoFill(def.id)
    if (me.gstin && $('coGstOn') && !$('coGstOn').checked) { $('coGstOn').checked = true; $('coCo').value = me.company_name || ''; $('coGst').value = me.gstin; acGstToggle() }
  }
  window.acCoFill = function (id) {
    const a = (me?.addresses || []).find(x => x.id === id); if (!a) return
    $('coName').value = a.name; $('coPh').value = a.phone; $('coAd').value = a.address; $('coCity').value = a.city; $('coPin').value = a.pincode; $('coState').value = a.state
  }
  window.acGstToggle = () => { const on = $('coGstOn').checked; $('coGstF').hidden = !on }

  // ---------------------------------------------------------------- entry points
  function paintHeader() {
    const svg = '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 20 c1.5 -4 5 -5.5 8 -5.5 s6.5 1.5 8 5.5"/></svg>'
    document.querySelectorAll('.hd-right, .deskicons').forEach(h => {
      if (h.querySelector('.acicon')) return
      const b = document.createElement('div'); b.className = 'icobtn acicon'; b.title = 'My account'; b.innerHTML = svg; b.onclick = () => acOpen()
      h.insertBefore(b, h.firstChild)
    })
    paintIcon()
  }
  document.addEventListener('DOMContentLoaded', paintHeader); if (document.readyState !== 'loading') paintHeader()
  const qs = new URLSearchParams(location.search)
  const IH = window.__initHash || location.hash   // index.html clears the address hash on load (keeps it in __initHash) — the email links were lost
  if (qs.has('account') || IH === '#account') setTimeout(() => acOpen(qs.get('account') === 'proposals' ? 'proposals' : undefined), 300)
  if (IH === '#proposals') setTimeout(() => acOpen('proposals'), 300)
  { const m = /^#proposal=([0-9a-f-]{36})$/.exec(IH); if (m) { window._acPropWant = m[1]; setTimeout(() => acOpen('proposals'), 300) } }   // the proposal email: open that proposal
  if (IH === '#shared') setTimeout(() => acOpen('shared'), 300)   // 224: the share email's link
  { const m = /^#share=([0-9a-f]{40,64})$/.exec(IH); if (m) setTimeout(() => acShareLink(m[1]), 300) }   // 279: the share email's button signs them in — no code
  window.acShareLink = async function (tk) {
    if (!S().url) return
    const busy = window.outrrBusy ? outrrBusy(['Opening what was shared with you…', 'Signing you in…']) : () => {}
    let j = null
    try { const r = await fetch(S().url + '/functions/v1/share-login', { method: 'POST', headers: { apikey: S().anon, Authorization: 'Bearer ' + S().anon, 'Content-Type': 'application/json' }, body: JSON.stringify({ token: tk }) }); j = await r.json() } catch (e) { j = { ok: false, why: 'error' } }
    busy()
    j = j || { ok: false, why: 'error' }
    const open = () => j.kind === 'plan' ? (window.outrrPlan ? outrrPlan({ shared: j.id }) : acOpen('shared')) : j.kind === 'proposal' ? acShOpen('proposal', j.id) : acOpen('shared')
    const viaCode = async () => { if (await token()) return open(); pendingNext = open; pendingWhy = 'Sign in to open what was shared with you'; signIn(j.email || '') }
    if (!j.ok) {
      if (j.why === 'ended') { say('This share has ended — ask ' + (j.by || 'the owner') + ' to share it again'); return acOpen('shared') }
      if (j.why === 'gone' || j.why === 'bad') { say('This link no longer works — the owner may have stopped sharing'); return acOpen('shared') }
      return viaCode()   // team / seller login, an email older than 30 days, or a hiccup: the normal code
    }
    if (sess && sess.email && sess.email.toLowerCase() !== j.email) {
      if (!confirm('This link is for ' + j.email + '. You are signed in as ' + sess.email + '. Switch to ' + j.email + '?')) return acOpen('shared')
      try { await auth('logout', {}, sess.access_token) } catch (e) {}
      saveSess(null); me = null; orders = null
    }
    if (!sess) { try { keep({ ...(await auth('verify', { type: 'magiclink', token_hash: j.token_hash })), user: { email: j.email } }) } catch (e) { return viaCode() } }
    open()
  }
  if (qs.has('wishlist')) setTimeout(() => acWishlist(), 400)
  if (qs.has('track') || IH === '#track') setTimeout(() => acTrack(qs.get('track') || ''), 300)

  // ---------------------------------------------------------------- reviews (035): one per delivered product, from the email link or My account
  window.acEmail = () => sess?.email || ''
  const STAR_TXT = ['', 'Poor', 'Not great', 'Okay', 'Good', 'Loved it']
  let rv = null      // { token, data, cur: { [itemId]: { rating, comment, files: [], photos: [] } } }
  const starsHtml = (id, n) => `<div class="rv-st" role="radiogroup" aria-label="Rating">${[1, 2, 3, 4, 5].map(k =>
    `<button type="button" role="radio" aria-checked="${k === n}" aria-label="${k} star${k > 1 ? 's' : ''}" class="${k <= n ? 'on' : ''}" onclick="rvStar('${id}',${k})">★</button>`).join('')}<span>${STAR_TXT[n] || 'Tap to rate'}</span></div>`
  function rvDraw() {
    const items = rv.data.items.filter(i => i.can_review)
    const body = !items.length ? `<p>Reviews open once your items are delivered. We'll email you then.</p>` : `
      <p class="mut sm">Order ${esc(rv.data.order_no)} · rate each product. Photos of it in your space help other buyers the most.</p>
      ${items.map(i => { const c = rv.cur[i.id]; return `<div class="rv-item" id="rv-${i.id}">
        <div class="ac-ri"><div class="im">${i.image_url ? `<img src="${esc(i.image_url)}" alt="">` : ''}</div><div><b>${esc(i.name)}</b>
          ${i.review ? `<div class="mut sm">${i.review.status === 'published' ? 'Your review is live on outrr.in' : 'Thanks! Your review is being checked'} · you can edit it</div>` : ''}</div></div>
        ${starsHtml(i.id, c.rating)}
        <div class="fld"><label>YOUR REVIEW (optional)</label><textarea rows="3" maxlength="2000" placeholder="What did you like? How is the quality, size, colour?" oninput="rvTxt('${i.id}',this.value)">${esc(c.comment)}</textarea></div>
        <div class="fld"><label>PHOTOS (up to 5)</label><input type="file" accept="image/*" multiple onchange="rvPick('${i.id}',this)">
          <div class="ac-ph" id="rvph-${i.id}">${c.photos.map(p => `<img src="${S().url}/storage/v1/object/public/review-photos/${esc(p)}" alt="">`).join('')}${c.files.map(f => `<img src="${URL.createObjectURL(f)}" alt="">`).join('')}</div></div>
        <button class="btn" id="rvb-${i.id}" onclick="rvSend('${i.id}')">${i.review ? 'Update review' : 'Submit review'}</button>
        <div class="ac-err" id="rve-${i.id}" hidden></div></div>` }).join('')}`
    modal(`Rate your ${items.length > 1 ? 'products' : 'product'}`, body, `<button class="btn ghost" onclick="acClose()">Done</button>`)
  }
  window.rvOpen = async function (tokenStr) {
    if (!S().url) return say('Reviews are unavailable right now')
    try {
      const d = await rpc('review_order', { p_token: tokenStr }, false)
      rv = { token: tokenStr, data: d, cur: {} }
      for (const i of d.items) rv.cur[i.id] = { rating: i.review?.rating || 0, comment: i.review?.comment || '', photos: i.review?.photos || [], files: [] }
      rvDraw()
    } catch (e) { say(e.message) }
  }
  window.acRate = async function (oid) {
    try { const t = await rpc('my_review_token', { p_order: oid }); if (t) rvOpen(t); else say('Could not open the review form') } catch (e) { say(e.message) }
  }
  window.rvStar = (id, n) => { rv.cur[id].rating = n; const el = document.querySelector(`#rv-${id} .rv-st`); if (el) el.outerHTML = starsHtml(id, n) }
  window.rvTxt = (id, v) => { rv.cur[id].comment = v }
  window.rvPick = (id, inp) => {
    const c = rv.cur[id]; c.files = [...c.files, ...[...inp.files].filter(f => /^image\//.test(f.type))].slice(0, Math.max(0, 5 - c.photos.length))
    $('rvph-' + id).innerHTML = c.photos.map(p => `<img src="${S().url}/storage/v1/object/public/review-photos/${esc(p)}" alt="">`).join('') + c.files.map(f => `<img src="${URL.createObjectURL(f)}" alt="">`).join('')
  }
  window.rvSend = async function (id) {
    const c = rv.cur[id], err = m => { const e = $('rve-' + id); e.textContent = m; e.hidden = false }
    if (!c.rating) return err('Tap the stars to rate it first')
    busy('rvb-' + id, true, c.files.length ? 'Uploading photos…' : 'Sending…')
    try {
      const t = (await token()) || S().anon
      for (const f of c.files) {
        const path = `${rv.token}/${id}-${Date.now()}-${c.photos.length}.jpg`
        const r = await fetch(`${S().url}/storage/v1/object/review-photos/${path}`, { method: 'POST', headers: { apikey: S().anon, Authorization: 'Bearer ' + t, 'Content-Type': 'image/jpeg' }, body: await shrink(f) })
        if (!r.ok) throw new Error('Photo upload failed. Try smaller photos or skip them.')
        c.photos.push(path)
      }
      c.files = []
      await rpc('submit_review', { p_token: rv.token, p_item: id, p_rating: c.rating, p_comment: c.comment, p_photos: c.photos }, false)
      const it = rv.data.items.find(x => x.id === id); it.review = { rating: c.rating, comment: c.comment, photos: c.photos, status: 'pending' }
      const box = $('rv-' + id); if (box) box.innerHTML = `<div class="rv-done">✓ Thanks for rating <b>${esc(it.name)}</b> ${'★'.repeat(c.rating)}. We check every review before it goes live.</div>`
    } catch (e) { busy('rvb-' + id, false, 'Submit review'); err(e.message) }
  }

  // product page: published reviews from verified buyers
  window.rvPdp = async function (sku) {
    const box = $('pdRevList'); if (!box || !S().url) return
    box.dataset.sku = sku
    try {
      const d = await rpc('product_reviews_public', { p_sku: sku }, false)
      if (box.dataset.sku !== sku) return
      if (!d || !d.count) { box.innerHTML = '<p class="rv-none">No reviews yet. Reviews from verified buyers appear here after delivery.</p>'; return }
      const bar = k => { const n = d.stars[k] || 0; return `<div class="rv-bar"><span>${k}★</span><i><b style="width:${Math.round(n / d.count * 100)}%"></b></i><span>${n}</span></div>` }
      box.innerHTML = `<div class="rv-sum"><div class="rv-avg"><b>${d.avg}</b><span>★</span><small>${d.count} review${d.count > 1 ? 's' : ''}</small></div><div class="rv-bars">${[5, 4, 3, 2, 1].map(bar).join('')}</div></div>
        ${d.reviews.map(r => `<div class="review"><div class="rh"><span class="st">${r.rating} ★</span><span class="nm2">${esc(r.name)}</span><span class="dt">${esc(r.city || '')}${r.city ? ' · ' : ''}${d8(r.date)} · Verified buyer</span></div>
          ${r.comment ? `<p>${esc(r.comment)}</p>` : ''}
          ${(r.photos || []).length ? `<div class="rv-pp">${r.photos.map(p => `<a href="${S().url}/storage/v1/object/public/review-photos/${esc(p)}" target="_blank" rel="noopener"><img src="${S().url}/storage/v1/object/public/review-photos/${esc(p)}" alt="Customer photo" loading="lazy"></a>`).join('')}</div>` : ''}</div>`).join('')}`
      const R = $('pdR'), C = $('pdC'); if (R) R.textContent = d.avg + ' ★'; if (C) C.textContent = d.count + ' rating' + (d.count > 1 ? 's' : '')
    } catch (e) { /* keep the placeholder */ }
  }
  const rvHash = () => {
    const h = window.__initHash || location.hash; window.__initHash = ''
    const m = h.match(/^#review=([0-9a-f-]{36})/i); if (m) setTimeout(() => rvOpen(m[1]), 400)
    const t = h.match(/^#track=([A-Z0-9-]+)/i); if (t) setTimeout(() => acTrack(decodeURIComponent(t[1])), 400)
    const f = h.match(/^#payfirst=([0-9a-f-]{36})/i)   // 186: payment link for an order placed by our sales team
    if (f && window.outrrPay) setTimeout(() => outrrPay(f[1], () => { history.replaceState(null, '', location.pathname); alert('Thank you! Your payment is received and your order is confirmed.') }, w => alert(w)), 400)
    const k = h.match(/^#paybook=([0-9a-f-]{36})/i)   // 275: booking amount link from our sales team
    if (k && window.outrrPayBook) setTimeout(() => outrrPayBook(k[1], () => { history.replaceState(null, '', location.pathname); alert('Thank you! Your booking is confirmed — our team will call you to fix the site visit.') }, w => alert(w)), 400)
    const b = h.match(/^#paybal=([0-9a-f-]{36})/i)   // 122: balance link from the email
    if (b && window.outrrPay) setTimeout(() => outrrPay(b[1], () => { history.replaceState(null, '', location.pathname); alert('Thank you! The balance is paid and your order will be dispatched.') }, w => alert(w), 'balance'), 400)
  }
  rvHash(); addEventListener('hashchange', rvHash)
})()
