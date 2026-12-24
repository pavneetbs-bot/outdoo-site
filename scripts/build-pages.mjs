// Pages: /about/ /shipping/ /returns/ /privacy/ /terms/ /contact/
// Needed for Google Merchant Center, Meta Commerce and the Consumer Protection (E-Commerce) Rules.
// Network: reads the category list from the database (falls back to the built-in list). Run: node scripts/build-pages.mjs   (npm run update runs it too)
// Edit the text in PAGES below, run the script, commit.
import { PIXEL_HEAD } from './pixel.mjs'
import { writeFileSync, mkdirSync, readFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SITE = 'https://outrr.in'
const html0 = readFileSync(join(ROOT, 'index.html'), 'utf8')
const SUPA = { url: html0.match(/OUTRR_SUPA = \{ url: "([^"]+)"/)[1], anon: html0.match(/OUTRR_SUPA = \{[^}]*anon: "([^"]+)"/)[1] }

// ---------------------------------------------------------------- business facts (one place)
const CO = {
  legal: 'Sunshine Upgrades Private Limited',
  brand: 'outrr',
  group: 'A LifeWall Group Company',
  email: 'support@outrr.in',
  city: 'New Delhi',
  returnDays: 7,
  damageHours: 48,
  updated: '7 October 2026',
}
let CATS = [['furniture', 'Furniture'], ['shade', 'Shade'], ['lighting', 'Lighting'], ['planters', 'Planters'], ['art', 'Art'], ['furnishings', 'Furnishings']]
// categories made in the admin show up here too (new ones once they have products on the site); offline → the list above
try {
  const H = { apikey: SUPA.anon, Authorization: 'Bearer ' + SUPA.anon }
  const cols = await (await fetch(`${SUPA.url}/rest/v1/collections?active=eq.true&select=slug,title&order=sort`, { headers: H })).json()
  const used = new Set((await (await fetch(`${SUPA.url}/rest/v1/products?status=eq.published&select=collection_slug&limit=5000`, { headers: H })).json()).map(p => p.collection_slug))
  const short = Object.fromEntries(CATS)
  const live = cols.filter(c => short[c.slug] || used.has(c.slug)).map(c => [c.slug, short[c.slug] || c.title])
  if (live.length) CATS = live
} catch (e) { console.warn('categories: using the built-in list', e.message) }

const PAGES = {
  about: {
    title: 'About outrr', desc: 'outrr is an online marketplace for outdoor living — furniture, shade, lighting, planters and decor, direct from Indian manufacturers.',
    body: `
<p>${CO.brand} is an online marketplace for outdoor living. Balconies, terraces, gardens, farmhouses and cafés: everything to furnish them, in one place. Our tagline says it: <b>Every Outdoor Possibility</b>.</p>
<h2>Direct from the makers</h2>
<p>We work directly with manufacturers, so you buy from the people who build the product, without a chain of middlemen in between. Every seller on ${CO.brand} is GST-registered and verified by us before their products go live.</p>
<h2>Curated by people who build outdoor spaces</h2>
<p>${CO.brand} is ${CO.group.charAt(0).toLowerCase() + CO.group.slice(1)}. LifeWall designs and builds luxury outdoor spaces across Delhi NCR and has completed 300+ projects: pergolas, terraces, water features and more. The same team picks what goes on ${CO.brand}, choosing pieces that hold up to Indian sun, rain and dust.</p>
<h2>What you can expect</h2>
<ul>
<li>Delivery across India. Pay securely online at checkout (UPI, cards, netbanking). Delivery charges are shown on the product page for your pincode before you order.</li>
<li>${CO.returnDays}-day returns. See <a href="/returns/">Returns, Refunds &amp; Cancellations</a>.</li>
<li>Damage-free promise: report transit damage within ${CO.damageHours} hours and we sort it out.</li>
</ul>
<h2>Sell on ${CO.brand}</h2>
<p>Make outdoor furniture or decor? Apply at <a href="https://seller.outrr.in">seller.outrr.in</a>.</p>
<h2>Company</h2>
<p>${CO.brand} is operated by ${CO.legal}, Delhi NCR, India. Questions? Write to <a href="mailto:${CO.email}">${CO.email}</a>.</p>`,
  },
  shipping: {
    title: 'Shipping & Delivery', desc: 'Where we deliver, delivery charges, dispatch timelines, online payment and what to check when your outrr order arrives.',
    body: `
<h2>Where we deliver</h2>
<p>We deliver across India. Each product page shows where it can be delivered: some pieces ship anywhere by courier, some only within the maker's city and nearby. Enter your pincode on the product page to check. If your pincode can't be served, we call you before dispatch and cancel the order at no cost to you.</p>
<h2>Delivery charges</h2>
<p>Each product has a delivery charge, worked out from its packed size and weight, which depends on how far you are from where it ships: the seller's own city and nearby, the same state, or the rest of India. Many products deliver free. The product page shows the total delivered to your city, for example <b>“₹1,500 delivered to Mumbai”</b> (₹1,000 product + ₹500 packaging &amp; delivery), and the cart and checkout add it by your pincode. Charges include GST and appear on the seller's tax invoice. Coupons apply to the product price.</p>
<h2>When it ships</h2>
<p>Every product page shows its dispatch time (for example “Ships in 7–10 days”). Many pieces are finished to order by the maker, so this is the time to get it ready and hand it to the courier. After dispatch, delivery usually takes 3–7 days depending on your city. We share tracking details once it's on the way.</p>
<p>If an order has products from more than one seller, they may arrive in separate deliveries.</p>
<h2>Paying</h2>
<p>Pay <b>securely online at checkout</b>: UPI, debit or credit card, net banking or wallets, through Razorpay. Prices include GST; the GST invoice comes from the seller.</p>
<h2>When it arrives</h2>
<ul><li>Check the outer packaging before signing. If it's badly damaged, note it on the delivery slip or refuse the delivery.</li>
<li>Please record a short <b>unboxing video</b> — it makes any damage claim quick (see <a href="/returns/#damage">Damage-free promise</a>).</li>
<li>Assembly is by you. Fittings and a step-by-step guide ship with every piece that needs it.</li></ul>
<h2>Questions</h2>
<p>Write to <a href="mailto:${CO.email}">${CO.email}</a> with your order number (starts with OD).</p>`,
  },
  returns: {
    title: 'Returns, Refunds & Cancellations', desc: `Cancel ready-made products free before dispatch, report damage within ${CO.damageHours} hours, return within ${CO.returnDays} days. How outrr refunds work.`,
    body: `
<h2>Cancel an order</h2>
<p>You can cancel <b>ready-made products free of charge</b> any time before the order is dispatched. Write to <a href="mailto:${CO.email}">${CO.email}</a> or reply on WhatsApp with your order number.</p>
<p><b>Pergolas and cabins:</b> you can cancel until you approve the drawing. We refund what you paid, less the payment gateway charges and a 10% processing charge on the amount paid. Once the drawing is approved, the order can't be changed, cancelled or refunded. Projects of ₹10 lakh and above follow their own signed contract.</p>
<p><b>All other Made to Order designs</b> are made only for you, and your payment approves the drawing. Once you have paid the advance or the full amount, the order can't be cancelled, refunded or changed. If it arrives damaged or with a making fault, we repair or replace it. If we can't make or deliver it, you get back what you paid.</p>
<h2 id="damage">Damage-free promise</h2>
<p>If something arrives <b>damaged, defective or different</b> from what you ordered, tell us within <b>${CO.damageHours} hours of delivery</b> with photos (and the unboxing video if you have it). We'll arrange a free replacement or a full refund — your choice, subject to stock.</p>
<h2>Change of mind</h2>
<p>You can return a product within <b>${CO.returnDays} days of delivery</b> if it's unused, unassembled and in its original packaging. For change-of-mind returns the return shipping cost is paid by you; we tell you the amount before pickup.</p>
<p>Not returnable: items made or cut to your size, plants and live items, and anything that has been assembled, installed or used.</p>
<h2 id="plants">Landscape plants — 7-day replacement</h2>
<p>Landscape plants are delivered by local nurseries in Delhi NCR. If a plant dies within <b>7 days of delivery</b>, send us a photo on WhatsApp or by email and we replace it free with the same plant and size (or refund it if that plant is not available). Not covered: plants cut, broken or damaged after delivery. Plants can't be returned for change of mind.</p>
<h2>Refunds</h2>
<p>Once the returned item reaches the seller and passes a quick check, we refund within <b>7 working days</b>. The refund goes back to the account or card you paid with; banks usually show it in 5–7 working days.</p>
<h2>How to start</h2>
<p>Email <a href="mailto:${CO.email}">${CO.email}</a> with your order number, the product, the reason and photos.</p>`,
  },
  warranty: {
    title: 'Warranty Policy', desc: 'How product warranties work on outrr: who gives them, what they cover and how to make a claim.',
    body: `
<h2>Who gives the warranty</h2>
<p>Products on ${CO.brand} are made and sold by verified sellers, and the warranty comes from the seller or manufacturer. Where a product has a warranty, its period and what it covers are shown on the product page under Specifications. If no warranty is shown, the product doesn't carry one beyond the <a href="/returns/#damage">damage-free promise</a>.</p>
<h2>What warranties usually cover</h2>
<ul>
<li>Manufacturing defects: broken welds or joints, frame failure, faulty wiring in lights.</li>
<li>Defects that show up under normal outdoor use as described on the product page.</li>
</ul>
<h2>What they don't cover</h2>
<ul>
<li>Normal weathering: gradual fading in direct sun, natural patina on metal, wood or stone.</li>
<li>Damage from misuse, wrong assembly, overloading, accidents or changes you make to the product.</li>
<li>Cushions and fabrics left out in heavy rain or stored wet, unless the product page says they're made for it.</li>
<li>Damage in transit. That's covered separately: report it within ${CO.damageHours} hours under our <a href="/returns/#damage">damage-free promise</a>.</li>
</ul>
<h2>How to make a claim</h2>
<p>Email <a href="mailto:${CO.email}">${CO.email}</a> with your order number (starts with OD), photos or a short video of the problem, and a line on what happened. We take it up with the seller for you and keep you updated. If the claim is accepted, the seller repairs or replaces the part or product as their warranty terms set out.</p>
<h2>Care</h2>
<p>Outdoor pieces last longer with a little care: cover or store cushions when it rains, wipe off dust and bird droppings, and follow the care guide that ships with your product.</p>`,
  },
  payments: {
    title: 'Payments', desc: 'How to pay for your outrr order: secure online payment at checkout by UPI, card, net banking or wallet through Razorpay.',
    body: `
<h2>Pay online at checkout</h2>
<p>Every ${CO.brand} order is paid online when you place it: UPI, debit or credit card, net banking or wallets. Payments are processed securely by Razorpay; ${CO.brand} never sees or stores your card details. Cash on delivery is not available.</p>
<h2>Made to Order designs</h2>
<p>Designs made to your size (pergolas, cabins, planters and more): if the Made to Order part of your order — all its designs with their delivery and installation — is <b>under ₹75,000, you pay it in full when you order</b>. From ₹75,000 you pay 50% when you order and the rest when it is ready, before dispatch; we email you the link. Ready-to-ship items in the same order are always paid in full.</p>
<h2>If a payment doesn't go through</h2>
<p>Your order is kept for 24 hours. Pay again from the order page (My account → Orders). If money left your account but the order still shows unpaid, don't pay again: it updates by itself within a few minutes, or the bank returns it.</p>
<h2>Prices and GST</h2>
<p>All prices on ${CO.brand} include GST. Your GST invoice comes from the seller. Business buyers can add their GSTIN at checkout to get a B2B invoice; it can be changed until the invoice is generated.</p>
<h2>Refunds</h2>
<p>Refunds go back to the account or card you paid with, started within 2 working days of a cancellation or of the return passing the seller's check; banks usually show them in 5–7 working days. See <a href="/returns/">Returns, Refunds &amp; Cancellations</a>.</p>
<h2>Stay safe</h2>
<p>${CO.brand} will never ask for your card details, UPI PIN or OTP over phone, email or WhatsApp. Report anything suspicious to <a href="mailto:${CO.email}">${CO.email}</a>.</p>`,
  },
  privacy: {
    title: 'Privacy Policy', desc: 'What information outrr collects, why, who it is shared with, and your rights under the Digital Personal Data Protection Act, 2023.',
    body: `
<p>${CO.brand} (${CO.group}) is run by ${CO.legal} (“we”). This policy explains how we handle your personal data on outrr.in, in line with the Digital Personal Data Protection Act, 2023 and the Information Technology Act, 2000.</p>
<h2>What we collect</h2>
<ul><li><b>When you order:</b> name, mobile number, email (optional), delivery address, city, state and pincode, and what you bought.</li>
<li><b>When you contact us:</b> what you write to us and your contact details.</li>
<li><b>When you set your city:</b> the city or pincode you choose (or, only if you allow it, your device location, used once to find the nearest city), and your mobile number if you choose to give it. We use these to show products that deliver to your area and, for the number, to send delivery updates and offers. Giving a number is optional.</li>
<li><b>When you browse:</b> pages and products viewed, items added to cart, device type, and where you came from (for example an Instagram post or a Google ad). We use a random visitor ID for this, not your name.</li></ul>
<h2>Why we use it</h2>
<ul><li>To deliver your order, call you to confirm it, and give support, returns and refunds.</li>
<li>To issue GST invoices and meet legal and tax duties.</li>
<li>To improve the site and measure which ads and posts work.</li>
<li>To send offers on email or WhatsApp <b>only if you agree</b>. You can stop them any time.</li></ul>
<h2>Who we share it with</h2>
<ul><li>The <b>seller</b> of your product and the <b>courier</b>, only what they need to pack and deliver.</li>
<li>Service providers that run the site for us (hosting, database, messaging), under contract.</li>
<li>Advertising and analytics partners — <b>Meta</b> (Facebook / Instagram) and <b>Google</b> — through cookies and tags on this site, so we can measure ads and show relevant ads. You can block these in your browser or ad settings.</li>
<li>Authorities, when the law requires it.</li></ul>
<p>We don't sell your personal data.</p>
<h2>Cookies and similar tech</h2>
<p>We use your browser's storage to remember your cart and saved address, and tags from Meta Pixel, Google Analytics and Google Ads. Clearing your browser data removes them.</p>
<h2>How long we keep it</h2>
<p>Order and invoice records are kept as long as tax law requires (usually 8 years). Browsing data is kept for up to 24 months.</p>
<h2>Your rights</h2>
<p>You can ask to see, correct or delete your personal data, withdraw consent for marketing, or raise a complaint. Write to our Grievance Officer at <a href="mailto:${CO.email}">${CO.email}</a>; we reply within 30 days. If you're not satisfied, you may approach the Data Protection Board of India.</p>
<h2>Changes</h2>
<p>We'll post any changes on this page with a new date.</p>`,
  },
  terms: {
    title: 'Terms of Service', desc: 'The terms for buying on outrr, an online marketplace for outdoor furniture, lighting and decor.',
    body: `
<p>outrr.in is operated by ${CO.legal} (“${CO.brand}”, “we”), ${CO.group}. By using the site or placing an order you agree to these terms.</p>
<h2>Marketplace</h2>
<p>${CO.brand} is an online marketplace. Products are made and sold by independent sellers (manufacturers and brands) listed on ${CO.brand}. The seller is responsible for the product, its quality and its GST invoice; ${CO.brand} runs the platform, takes orders and payments, and handles customer support.</p>
<h2>Products and prices</h2>
<ul><li>Prices are in Indian rupees and include GST. Delivery to serviceable cities is free unless shown otherwise.</li>
<li>Photos may be styled or AI-assisted to show the product in a setting. Colours, wood grain and finishes can vary slightly; sizes are approximate (about ±2 cm).</li>
<li>If a price or detail is listed wrongly, we may cancel the order and refund anything paid.</li></ul>
<h2>Orders and payment</h2>
<p>An order is confirmed once its payment is received. Payment is made online at checkout. Made to Order designs: paid in full when ordered if the Made to Order part of the order (with its delivery and installation) is under ₹75,000; otherwise 50% with the order and the rest before dispatch. We may cancel orders we can't deliver, suspected fake orders, or bulk orders meant for resale.</p>
<h2 id="made-to-order">Made to Order designs</h2>
<ul><li><b>What you approve:</b> your proposal shows the size, the drawing, the items and their finishes, and the price. Your payment approves them. For pergolas and cabins we also send a working drawing, and making starts only after you approve it.</li>
<li><b>Payment:</b> under ₹75,000 (with delivery and installation) the full amount is paid when you order. From ₹75,000 it is 50% when you order and 50% when it is ready, before dispatch. Pergolas and cabins are paid in the stages shown on your booking page. Projects of ₹10 lakh and above follow their own signed contract.</li>
<li><b>Pergolas and cabins:</b> you can cancel until you approve the drawing. We refund what you paid, less the payment gateway charges and a 10% processing charge on the amount paid. Once the drawing is approved, the order can't be changed, cancelled or refunded.</li>
<li><b>Every other Made to Order design:</b> your payment approves the drawing. After you pay, the order can't be changed, cancelled or refunded, because it is made only for you. Anything extra is a new order with its own price. If we can't make or deliver it, you get back what you paid.</li>
<li><b>Materials:</b> stone, wood and onyx are natural or patterned, so the veins and shade of your piece will differ from the picture. An equal brand is used if one is out of stock.</li>
<li><b>At your site:</b> for pergolas and cabins our team checks the site before making. For every other design there is no site check: please check every size at your site before you pay, because we make it exactly to the drawing in your proposal. You leave the power, water and drain points where your proposal's drawing shows them. Wiring and plumbing up to those points is by you.</li>
<li><b>Floor and lift:</b> the price of taking it up is worked out from the floor and lift details you give us on the proposal.</li>
<li><b>Coupons:</b> a code given to you by our team is entered on the booking page.</li>
<li><b>Returns:</b> items made to your size can't be returned. Damage or a making fault is covered: see <a href="/returns/">Returns, Refunds & Cancellations</a>.</li></ul>
<h2>Delivery, returns and refunds</h2>
<p>See <a href="/shipping/">Shipping & Delivery</a> and <a href="/returns/">Returns, Refunds & Cancellations</a>.</p>
<h2>Use of the site</h2>
<p>Don't misuse the site, copy its content or images, or try to break its security. The ${CO.brand} name, logo and site content belong to us or our licensors.</p>
<p>The site's software — including the 3D designers (cabins, pergolas), the Plan your space planner, their models, layouts, pricing logic and code — is ours and is protected by copyright. You may use it only to plan and buy from ${CO.brand}. Copying, scraping, recording for reuse, reverse-engineering, or building a similar tool from it is not allowed.</p>
<h2>Liability</h2>
<p>If installation is part of your order, our team installs it. If installation is optional and you have not taken it, assembling and fixing the product as shown in its guide is your responsibility. Every product should be used as shown in its guide. To the extent the law allows, our liability for an order is limited to the amount paid for it.</p>
<h2>Governing law</h2>
<p>These terms are governed by Indian law. Courts in ${CO.city} have jurisdiction. For complaints, contact our Grievance Officer — see <a href="/contact/">Contact</a>.</p>`,
  },
  contact: {
    title: 'Contact Us', desc: 'Reach outrr for orders, delivery, returns, bulk enquiries or selling on outrr.',
    body: `
<h2>Orders and support</h2>
<p>Email <a href="mailto:${CO.email}">${CO.email}</a> — please add your order number (starts with OD). We usually reply within one working day.</p>
<h2>Sell on ${CO.brand}</h2>
<p>Manufacturers and brands can apply at <a href="https://seller.outrr.in">seller.outrr.in</a>.</p>
<h2>Grievance Officer</h2>
<p>As required by the Consumer Protection (E-Commerce) Rules, 2020 and the IT Rules:<br>
Grievance Officer, ${CO.legal}<br>
Email: <a href="mailto:${CO.email}">${CO.email}</a><br>
We acknowledge complaints within 48 hours and resolve them within one month.</p>
<h2>Company</h2>
<p>${CO.legal}<br>${CO.brand} — ${CO.group}<br>Delhi NCR, India</p>`,
  },
}

const CSS = `:root{--terra:#BE5633;--olive:#2E2E2E;--sand-soft:#F6F1E7;--char:#2E2E2E;--muted:#7a756c;--line:#e6e0d4}
*{box-sizing:border-box;margin:0;padding:0}body{font-family:Poppins,system-ui,sans-serif;color:var(--char);background:#fff;line-height:1.65;font-size:15px}
a{color:var(--terra)}.wrap{max-width:1120px;margin:0 auto;padding:0 18px}
header{border-bottom:1px solid var(--line);position:sticky;top:0;background:#fff;z-index:5}
.hd{display:flex;align-items:center;gap:18px;height:62px}.logo{display:flex;align-items:center}.logo img{height:26px;width:auto;display:block}
.nav{display:flex;gap:16px;overflow-x:auto;flex:1;font-size:13.5px;font-weight:500;scrollbar-width:none}.nav a{white-space:nowrap;color:#555;text-decoration:none}.nav a:hover{color:var(--terra)}
.cart{font-weight:600;font-size:13.5px;border:1px solid var(--line);border-radius:99px;padding:7px 14px;white-space:nowrap;color:var(--char);text-decoration:none}
.crumbs{font-size:12.5px;color:var(--muted);margin:18px 0 10px}.crumbs a{color:inherit;text-decoration:none}
article{max-width:760px;margin:0 0 60px}h1{font-size:30px;line-height:1.2;margin:4px 0 6px}.upd{color:var(--muted);font-size:13px;margin-bottom:22px}
h2{font-size:18px;margin:26px 0 8px}p{margin:0 0 12px}ul{margin:0 0 12px 20px}li{margin:4px 0}
.side{display:flex;gap:10px;flex-wrap:wrap;margin:30px 0 0;padding-top:18px;border-top:1px solid var(--line);font-size:13.5px}.side a{color:#555;text-decoration:none;border:1px solid var(--line);border-radius:99px;padding:6px 12px}.side a.on{border-color:var(--terra);color:var(--terra)}
footer{background:var(--sand-soft);padding:30px 0;font-size:13px;color:#555}footer .cols{display:flex;gap:30px;flex-wrap:wrap;justify-content:space-between}footer a{display:block;margin:3px 0;color:#555;text-decoration:none}
@media(max-width:760px){h1{font-size:24px}.hd{gap:12px}.logo img{height:23px}}`

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const page = (key, p) => `<!doctype html>
<html lang="en-IN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.title)} | outrr</title>
<meta name="description" content="${esc(p.desc)}">
<link rel="canonical" href="${SITE}/${key}/">
<meta property="og:type" content="website"><meta property="og:site_name" content="outrr"><meta property="og:title" content="${esc(p.title)} | outrr"><meta property="og:url" content="${SITE}/${key}/">
${PIXEL_HEAD}
<link rel="icon" href="/favicon.png?v=3">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@800&family=Poppins:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>${CSS}</style>
</head><body>
<header><div class="wrap hd"><a class="logo" href="/"><img src="/img/outrr-logo.png?v=3" alt="outrr" height="26"></a>
<nav class="nav">${CATS.map(([s, t]) => `<a href="/c/${s}/">${t}</a>`).join('')}</nav>
<a class="cart" href="/?cart=1">Cart</a></div></header>
<main class="wrap"><div class="crumbs"><a href="/">Home</a> › ${esc(p.title)}</div>
<article><h1>${esc(p.title)}</h1><div class="upd">Last updated ${CO.updated}</div>
${p.body.trim()}
<nav class="side" aria-label="Policies">${Object.entries(PAGES).map(([k, x]) => `<a href="/${k}/"${k === key ? ' class="on"' : ''}>${esc(x.title)}</a>`).join('')}</nav>
</article></main>
<footer><div class="wrap cols">
<div><b>outrr</b><br>Every Outdoor Possibility<br>${CO.group}<br>Delivered across India · Secure online payment</div>
<div><b>Shop</b>${CATS.map(([s, t]) => `<a href="/c/${s}/">${t}</a>`).join('')}</div>
<div><b>Help</b>${Object.entries(PAGES).map(([k, x], i) => `<a href="/${k}/">${esc(x.title)}</a>` + (i ? '' : '<a href="https://seller.outrr.in/?utm_source=outrr.in&utm_medium=site&utm_campaign=footer" target="_blank" rel="noopener">Sell on outrr</a>')).join('')}<a href="https://seller.outrr.in">Sell on outrr</a></div>
</div></footer>
<script>window.OUTRR_SUPA = { url: "${SUPA.url}", anon: "${SUPA.anon}" };</script>
<script src="/track.js"></script>
</body></html>
`

for (const [key, p] of Object.entries(PAGES)) {
  const f = join(ROOT, key, 'index.html'); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, page(key, p))
}

// ---------------------------------------------------------------- seller + pitch pages
// Both are brand stores inside the home page (store.js, same header, menu, cart and footer):
//   /?store=<slug>[&token=]  seller page (seller_page RPC)   ·   /?pitch=<slug>[&team=1]  sample page for a prospect (pitch_open RPC)
// The old addresses /seller/?s= and /preview/?s= keep working: they forward with the same details.
const forward = (title, map, noindex) => `<!doctype html>
<html lang="en-IN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} | outrr</title>${noindex ? '\n<meta name="robots" content="noindex, nofollow">' : ''}
<link rel="icon" href="/favicon.png?v=3">
<script>(function(){var q=new URLSearchParams(location.search),o=new URLSearchParams();${map}location.replace('/?'+o.toString()+location.hash)})();</script>
</head><body style="font-family:system-ui,sans-serif;color:#7a756c;text-align:center;padding:80px 20px">Opening…</body></html>
`
for (const [dir, html] of [
  ['seller', forward('Seller', "o.set('store',q.get('s')||'');if(q.get('preview'))o.set('token',q.get('preview'));['utm_source','utm_medium','utm_campaign'].forEach(function(k){if(q.get(k))o.set(k,q.get(k))});", false)],
  ['preview', forward('Preview', "o.set('pitch',q.get('s')||'');if(q.get('team'))o.set('team',q.get('team'));['utm_source','utm_medium','utm_campaign'].forEach(function(k){if(q.get(k))o.set(k,q.get(k))});", true)]
]) { const f = join(ROOT, dir, 'index.html'); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, html) }
console.log('Seller pages: /?store=<slug> (old /seller/?s= forwards) · pitch pages: /?pitch=<slug> (old /preview/?s= forwards)')

export const POLICY_PATHS = Object.keys(PAGES).map(k => `/${k}/`)
console.log(`Policy pages built: ${POLICY_PATHS.join(' ')}`)
