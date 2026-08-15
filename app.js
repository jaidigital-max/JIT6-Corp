/* ═══════════════════════════════════════════════════════════════
   JIT6 CORP — APP.JS v3.1  |  Production
   Flutterwave · Firebase · Formspree
═══════════════════════════════════════════════════════════════ */
'use strict';

/* ── UTILS ────────────────────────────────────────────────── */
const $   = s => document.querySelector(s);
const $$  = s => Array.from(document.querySelectorAll(s));
const fmt = n => '₦' + Number(n).toLocaleString(); // ← was missing

/* ── PRODUCTS ─────────────────────────────────────────────── */
const PRODUCTS = [
  { id:'p1',  name:'Thumb Sleeves',                  price:1000,  img:'thumb sleeve.png',                desc:'High-quality thumb sleeves engineered for precision gaming performance. Anti-sweat, ultra-thin control coating.' },
  { id:'p2',  name:'Pink Heart Necklace',            price:2000,  img:'glass necklace.jpg',              desc:'Elegant pink heart necklace for a touch of charm.' },
  { id:'p3',  name:'Heart Pendant',                  price:1500,  img:'necklace.jpg',                    desc:'Timeless elegance, perfect for any occasion.' },
  { id:'p4',  name:'Pimple Patches',                 price:400,   img:'Pimple Patch.jpg',                desc:'Effective solution for targeting and treating pimples/fashion patches.' },
  { id:'p5',  name:'Wave Foam Clogs',                price:8500,  img:'Orange Crocs.png',                desc:'Vibrant Wave Foam Clogs — standout style with everyday comfort. Perfect for casual wear, indoor and outdoor adventures.' },
  { id:'p6',  name:'Luna Moonstone Pendant',         price:2000,  img:'Luna Moonstone Pendant.jpg',      desc:'Handcrafted vintage-inspired pendant with a luminous moonstone in antique silver. Mystical, sophisticated, everyday.' },
  { id:'p7',  name:'Celestial Layered Necklace Set', price:2500,  img:'Necklace Set.jpg',                desc:'Trendy layered necklace with colorful beads and celestial charms. Bohemian flair for casual and dressy occasions.' },
  { id:'p8',  name:'Blush Bloom Press-On Nails',     price:3500,  img:'Blush Bloom.jpg',                 desc:'Stunning press-on nails, perfect for any occasion.' },
  { id:'p9',  name:'Kawaii Headphone Keychain',      price:1500,  img:'Kawaii Headphone Keychain.jpg',   desc:'Cute and functional keychain. Price is per piece.' },
  { id:'p10', name:'Tropical Blossom Press-On Nails',price:3500,  img:'Tropical Blossom.jpg',            desc:'Salon-quality press-on nails. Beauty in minutes.' },
  { id:'p11', name:'Golden Solstice Gemstone Necklace', price:2500, img:'Golden Gemstone Necklace.jpg',  desc:'Radiant golden solstice gemstone necklace. Warmth and elegance for any outfit.' },
];

/* ══════════════════════════════════════════════════════════
   FIREBASE
══════════════════════════════════════════════════════════ */
let db = null, auth = null, currentUser = null;

function initFirebase() {
  if (typeof firebase === 'undefined') return;
  try { firebase.initializeApp(CONFIG.firebase); } catch(e) {}
  db   = firebase.firestore();
  auth = firebase.auth();
  auth.onAuthStateChanged(user => {
    currentUser = user;
    updateNavForUser(user);
    updateSettingsForUser(user);
    // ── Re-run checkout guard once auth state is known ──
    if ($('#checkoutForm')) initCheckout();
    if (window.location.pathname.includes('orders.html')) renderOrders();
  });
}

async function signUp(name, email, password) {
  if (!auth) { showToast('Firebase not configured yet','error'); return; }
  try {
    const cred = await auth.createUserWithEmailAndPassword(email, password);
    await cred.user.updateProfile({ displayName: name });
    await db.collection('users').doc(cred.user.uid).set({ name, email, createdAt: firebase.firestore.FieldValue.serverTimestamp() });
    showToast('Welcome, ' + name + '! Account created ✓');
    const next = new URLSearchParams(location.search).get('next');
    setTimeout(() => location.href = next || 'index.html', 1200);
  } catch(e) { showToast(friendlyAuthError(e.code), 'error'); }
}

async function login(email, password) {
  if (!auth) { showToast('Firebase not configured yet','error'); return; }
  try {
    await auth.signInWithEmailAndPassword(email, password);
    showToast('Welcome back!');
    const next = new URLSearchParams(location.search).get('next');
    setTimeout(() => location.href = next || 'index.html', 1000);
  } catch(e) { showToast(friendlyAuthError(e.code), 'error'); }
}

async function logout() {
  if (!auth) return;
  await auth.signOut();
  showToast('Logged out');
  setTimeout(() => location.href = 'index.html', 800);
}

async function saveOrderToDB(orderId, orderData) {
  if (!db) return;
  try {
    await db.collection('orders').add({
      ...orderData, orderId,
      userId:    currentUser?.uid   || 'guest',
      userEmail: currentUser?.email || orderData.email || 'guest',
      status:    'confirmed',
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    });
  } catch(e) { console.error('Firestore save failed:', e); }
}

async function getOrders() {
  if (!db || !currentUser) return [];
  try {
    const snap = await db.collection('orders')
      .where('userId','==',currentUser.uid)
      .orderBy('createdAt','desc').limit(50).get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch(e) { console.error('Firestore fetch failed:', e); return []; }
}

function friendlyAuthError(code) {
  const map = {
    'auth/user-not-found':            'No account found with that email. Try signing up.',
    'auth/wrong-password':            'Incorrect password. Try again.',
    'auth/invalid-credential':        'Incorrect email or password. Please try again.',
    'auth/invalid-login-credentials': 'Incorrect email or password. Please try again.',
    'auth/email-already-in-use':      'That email is already registered. Try logging in.',
    'auth/invalid-email':             'Please enter a valid email address.',
    'auth/weak-password':             'Password must be at least 6 characters.',
    'auth/too-many-requests':         'Too many attempts. Please wait a moment.',
    'auth/network-request-failed':    'Network error. Check your connection.',
    'auth/user-disabled':             'This account has been disabled.',
  };
  return map[code] || `Login failed (${code}). Please try again.`;
}

function updateNavForUser(user) {
  $$('.user-name-display').forEach(el => el.textContent = user ? user.displayName || user.email : 'Guest');
  $$('.user-avatar-text').forEach(el => el.textContent = user ? (user.displayName||user.email)[0].toUpperCase() : 'G');
  $$('[data-auth="logged-in"]').forEach(el  => el.style.display = user ? '' : 'none');
  $$('[data-auth="logged-out"]').forEach(el => el.style.display = user ? 'none' : '');
}

function updateSettingsForUser(user) {
  const nameEl    = $('#settings-user-name');
  const emailEl   = $('#settings-user-email');
  const avatarEl  = $('#settings-avatar');
  const loggedIn  = $('#auth-logged-in');
  const loggedOut = $('#auth-logged-out');
  const loginItem = $('#auth-login-item');
  if (nameEl)    nameEl.textContent   = user ? (user.displayName || 'User') : 'Guest';
  if (emailEl)   emailEl.textContent  = user ? user.email : 'Not logged in';
  if (avatarEl)  avatarEl.textContent = user ? (user.displayName||user.email)[0].toUpperCase() : 'G';
  if (loggedIn)  loggedIn.style.display  = user ? '' : 'none';
  if (loggedOut) loggedOut.style.display = user ? 'none' : '';
  if (loginItem) loginItem.style.display = user ? 'none' : '';
}

/* ══════════════════════════════════════════════════════════
   FORMSPREE
══════════════════════════════════════════════════════════ */
async function sendFormspree(endpoint, data) {
  try {
    const res  = await fetch(endpoint, { method:'POST', headers:{'Content-Type':'application/json','Accept':'application/json'}, body:JSON.stringify(data) });
    const json = await res.json();
    return res.ok && json.ok !== false;
  } catch(e) { console.error('Formspree error:', e); return false; }
}

async function sendOrderConfirmationEmail(order) {
  const itemList = (order.items||[]).map(i => { const p=PRODUCTS.find(x=>x.id===i.id); return (p?.name||i.id)+' x'+i.qty+' — '+fmt((p?.price||0)*i.qty); }).join(', ');
  await sendFormspree(CONFIG.formspree.order, {
    _subject:         '✅ JIT6 Order Confirmed — ' + order.orderId,
    customer_name:    order.name,
    customer_email:   order.email,
    order_id:         order.orderId,
    order_items:      itemList,
    order_total:      fmt(order.total),
    delivery_address: order.address,
    flw_ref:          order.flwRef || '',
  });
}

/* ══════════════════════════════════════════════════════════
   FLUTTERWAVE
══════════════════════════════════════════════════════════ */
function initiateFlutterwavePayment({ email, name, phone, address, amount, items, deliveryFee, fulfilment }) {
  if (typeof FlutterwaveCheckout === 'undefined') {
    showToast('Flutterwave not loaded — check your connection', 'error');
    const btn = $('#checkoutSubmitBtn');
    if (btn) { btn.disabled=false; btn.textContent='Proceed to Pay →'; }
    return;
  }
  const orderId = 'JIT6-' + Date.now();
  const btn = $('#checkoutSubmitBtn');
  if (btn) { btn.disabled=true; btn.textContent='Opening payment…'; }

  FlutterwaveCheckout({
    public_key:      CONFIG.flutterwave.publicKey,
    tx_ref:          orderId,
    amount:          amount,
    currency:        'NGN',
    payment_options: 'card, banktransfer, ussd, mobilemoney',
    customer:        { email, phone_number: phone, name },
    meta:            { address, fulfilment: fulfilment||'delivery', delivery_fee: deliveryFee||0 },
    customizations:  { title:'JIT6 Corp', description: fulfilment==='pickup' ? 'Order — Pick Up' : 'Order — Delivery', logo:'' },
    callback: async function(data) {
      if (data.status === 'successful' || data.status === 'completed') {
        const orderData = { orderId, name, email, phone, address, amount, items, deliveryFee, fulfilment, flwRef: data.flw_ref, transactionId: data.transaction_id };
        await saveOrderToDB(orderId, orderData);
        await sendOrderConfirmationEmail({ ...orderData, total: amount });
        clearCart();
        showOrderSuccess(orderId, data.flw_ref, orderData);
      } else {
        if (btn) { btn.disabled=false; btn.textContent='Proceed to Pay →'; }
        showToast('Payment was not completed. Please try again.', 'error');
      }
    },
    onclose: function() {
      if (btn) { btn.disabled=false; btn.textContent='Proceed to Pay →'; }
      showToast('Payment cancelled', 'error');
    }
  });
}

function showOrderSuccess(orderId, ref, orderData={}) {
  const form=$('#checkoutForm'), msg=$('#orderMessage');
  if (form) form.style.display='none';
  if (msg)  msg.innerHTML=`
    <div class="order-confirm">
      <div class="check-circle">✓</div>
      <span class="label" style="margin-bottom:12px">Payment Confirmed</span>
      <h2 style="margin-bottom:14px">Order Placed!</h2>
      <p style="color:var(--text-2);margin-bottom:6px">Order ID: <strong style="color:var(--accent)">${orderId}</strong></p>
      <p style="color:var(--text-2);margin-bottom:6px;font-size:.875rem">Ref: <code>${ref}</code></p>
      <p style="color:var(--text-2);margin-bottom:36px;font-size:.875rem">${orderData.fulfilment==='pickup'?'🏪 Pick Up — we\'ll contact you with collection details.':'🚚 Delivery to your address — we\'ll be in touch.'}</p>
      <div style="display:flex;gap:14px;justify-content:center;flex-wrap:wrap">
        <a class="btn btn-primary" href="orders.html">View Orders</a>
        <a class="btn btn-outline"  href="index.html">Return Home</a>
      </div>
    </div>`;
  updateCartCount();
}

/* ══════════════════════════════════════════════════════════
   CART
══════════════════════════════════════════════════════════ */
function loadCart()      { return JSON.parse(localStorage.getItem('jit6_cart')||'[]'); }
function saveCart(c)     { localStorage.setItem('jit6_cart',JSON.stringify(c)); updateCartCount(); }
function addToCart(id,qty=1) { const cart=loadCart(),item=cart.find(i=>i.id===id); if(item)item.qty+=qty; else cart.push({id,qty}); saveCart(cart); }
function removeFromCart(id) { saveCart(loadCart().filter(i=>i.id!==id)); }
function updateQty(id,qty)  { const cart=loadCart(),item=cart.find(i=>i.id===id); if(!item)return; item.qty=Math.max(1,qty); saveCart(cart); }
function clearCart()     { localStorage.removeItem('jit6_cart'); updateCartCount(); }
function updateCartCount() { const n=loadCart().reduce((s,i)=>s+i.qty,0); $$('#cart-count,.cart-badge').forEach(el=>el.textContent=n); }
function getCartTotal()  { return loadCart().reduce((s,i)=>{ const p=PRODUCTS.find(x=>x.id===i.id); return s+(p?p.price*i.qty:0); },0); }

/* ── Products Grid ─────────────────────────────────────── */
function renderProductsGrid() {
  const grid=$('#productGrid'); if(!grid) return;
  grid.innerHTML='';
  PRODUCTS.forEach((p,i)=>{
    const card=document.createElement('div');
    card.className=`product-card reveal reveal-d${(i%4)+1}`;
    card.innerHTML=`
      <div class="product-img-wrap">
        <img src="${p.img}" alt="${p.name}" loading="lazy" onerror="this.src='assets/placeholder.png'"/>
      </div>
      <div class="product-body">
        <h3>${p.name}</h3>
        <p class="meta">${fmt(p.price)}</p>
        <p style="color:var(--text-2);font-size:.855rem;line-height:1.6">${p.desc}</p>
        <div class="card-actions">
          <button class="btn btn-primary btn-sm add-btn" data-id="${p.id}">Add to Cart</button>
          <a class="btn btn-ghost btn-sm" href="product.html?id=${p.id}">View →</a>
        </div>
      </div>`;
    grid.appendChild(card);
  });
  $$('.add-btn').forEach(btn=>btn.addEventListener('click',e=>{addToCart(e.currentTarget.dataset.id);showToast('Added to cart! 🛒');animateCartBadge();}));
  initReveal();
}

/* ── Single Product ────────────────────────────────────── */
function renderProductPage() {
  const container=$('#productPage'); if(!container) return;
  const id=new URLSearchParams(location.search).get('id'), p=PRODUCTS.find(x=>x.id===id);
  if(!p){container.innerHTML='<div class="page-header"><div class="container"><p>Product not found.</p><a class="btn btn-outline" href="products.html" style="margin-top:16px">Back to Products</a></div></div>';return;}
  container.innerHTML=`
    <div style="padding-top:120px;padding-bottom:80px"><div class="container">
      <a class="back-btn" href="products.html">← Back to Products</a>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:52px;align-items:start;margin-top:16px">
        <div style="border-radius:var(--r);overflow:hidden;border:1px solid var(--border);background:var(--card)">
          <img src="${p.img}" alt="${p.name}" style="width:100%;height:420px;object-fit:cover" onerror="this.src='assets/placeholder.png'"/>
        </div>
        <div class="reveal-right visible">
          <span class="label" style="margin-bottom:16px">JIT6 Products</span>
          <h1 style="font-size:clamp(1.8rem,4vw,2.8rem);margin-bottom:14px">${p.name}</h1>
          <div class="meta" style="font-size:1.9rem;margin-bottom:24px">${fmt(p.price)}</div>
          <p style="color:var(--text-2);line-height:1.72;margin-bottom:36px;font-size:.975rem">${p.desc}</p>
          <div style="display:flex;gap:14px;flex-wrap:wrap">
            <button class="btn btn-primary btn-lg add-btn" data-id="${p.id}">Add to Cart</button>
            <a class="btn btn-outline btn-lg" href="cart.html">View Cart</a>
          </div>
        </div>
      </div>
    </div></div>`;
  $$('.add-btn').forEach(btn=>btn.addEventListener('click',e=>{addToCart(e.currentTarget.dataset.id);showToast('Added to cart! 🛒');animateCartBadge();}));
}

/* ── Cart Page ─────────────────────────────────────────── */
function renderCart() {
  const container=$('#cartContainer'); if(!container) return;
  const cart=loadCart();
  if(!cart.length){
    container.innerHTML=`<div style="text-align:center;padding:80px 0"><div style="font-size:3.5rem;margin-bottom:20px;opacity:.25">🛒</div><h3 style="margin-bottom:12px;font-size:1.4rem">Your cart is empty</h3><p style="color:var(--text-2);margin-bottom:28px">Add some products first</p><a class="btn btn-primary" href="products.html">Browse Products</a></div>`;
    const s=$('#cartSummary'); if(s) s.innerHTML=''; return;
  }
  container.innerHTML=''; let subtotal=0;
  cart.forEach(ci=>{
    const p=PRODUCTS.find(x=>x.id===ci.id); if(!p) return;
    const lineTotal=p.price*ci.qty; subtotal+=lineTotal;
    const node=document.createElement('div'); node.className='cart-item reveal';
    node.innerHTML=`<img src="${p.img}" alt="${p.name}" onerror="this.src='assets/placeholder.png'"/>
      <div style="flex:1">
        <h4 style="font-size:1rem;margin-bottom:4px">${p.name}</h4>
        <p style="color:var(--text-2);font-size:.82rem;margin-bottom:2px">${fmt(p.price)} each</p>
        <p class="meta" style="font-size:.95rem">${fmt(lineTotal)}</p>
        <div class="qty-controls">
          <button class="qty-btn dec" data-id="${p.id}">−</button>
          <span class="qty-num">${ci.qty}</span>
          <button class="qty-btn inc" data-id="${p.id}">+</button>
          <button class="btn btn-danger btn-sm remove-btn" data-id="${p.id}" style="margin-left:8px;border-radius:8px">Remove</button>
        </div>
      </div>`;
    container.appendChild(node);
  });
  const summary=$('#cartSummary');
  if(summary) summary.innerHTML=`
    <div class="cart-summary-box">
      <h3>Order Summary</h3>
      <div class="summary-row"><span>Subtotal</span><span>${fmt(subtotal)}</span></div>
      <div class="summary-row"><span>Delivery</span><span style="color:var(--accent)">Calculated at checkout</span></div>
      <div class="summary-row"><span style="font-weight:700">Total</span><span class="summary-total">${fmt(subtotal)}</span></div>
      <div class="summary-actions">
        <a class="btn btn-primary btn-full" href="checkout.html">Proceed to Checkout</a>
        <button class="btn btn-ghost btn-full" id="clearCart">Clear Cart</button>
      </div>
    </div>`;
  $$('.inc').forEach(b=>b.addEventListener('click',e=>{const id=e.currentTarget.dataset.id;updateQty(id,loadCart().find(x=>x.id===id).qty+1);renderCart();}));
  $$('.dec').forEach(b=>b.addEventListener('click',e=>{const id=e.currentTarget.dataset.id;updateQty(id,loadCart().find(x=>x.id===id).qty-1);renderCart();}));
  $$('.remove-btn').forEach(b=>b.addEventListener('click',e=>{removeFromCart(e.currentTarget.dataset.id);renderCart();showToast('Item removed','error');}));
  $('#clearCart')?.addEventListener('click',()=>{clearCart();renderCart();showToast('Cart cleared','error');});
  initReveal();
}

/* ── Checkout ──────────────────────────────────────────── */
let checkoutInitialized = false; // prevent double-init

function initCheckout() {
  const form=$('#checkoutForm'); if(!form) return;
  // Called twice — once on DOMContentLoaded (auth not ready yet),
  // once from onAuthStateChanged (auth resolved). Only run full init once auth is known.

  // Show loading state on first call (before auth resolves)
  if (currentUser === null && !checkoutInitialized) {
    form.innerHTML=`
      <div style="text-align:center;padding:60px 0">
        <div style="font-size:2rem;margin-bottom:16px;opacity:.4">🔒</div>
        <h3 style="margin-bottom:12px">Login Required</h3>
        <p style="color:var(--text-2);margin-bottom:28px;font-size:.9rem">
          You need to be logged in to complete a purchase.
        </p>
        <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
          <a class="btn btn-primary" href="login.html?next=checkout.html">Login / Sign up</a>
          <a class="btn btn-outline" href="products.html">Keep Browsing</a>
        </div>
      </div>`;
    return;
  }

  // Auth resolved and user IS logged in — build the real checkout
  if (currentUser && !checkoutInitialized) {
    checkoutInitialized = true;

    const cart=loadCart();
    if(!cart.length){
      form.innerHTML=`<div style="text-align:center;padding:40px 0"><p style="color:var(--text-2);margin-bottom:20px">Your cart is empty.</p><a class="btn btn-primary" href="products.html">Shop Products</a></div>`;
      return;
    }

    const DELIVERY_FEE = 2000;
    const subtotal = getCartTotal();

    // Restore form HTML (was replaced by lock screen on first call)
    form.innerHTML=`
      <div style="margin-bottom:4px">
        <h3 style="font-size:1.15rem;margin-bottom:4px">Delivery Details</h3>
        <p style="color:var(--text-2);font-size:.82rem">Where should we deliver your order?</p>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">Full Name</label><input class="form-input" id="co-name" placeholder="Your full name" required/></div>
        <div class="form-group"><label class="form-label">Email</label><input class="form-input" id="co-email" type="email" placeholder="you@email.com" required value="${currentUser.email||''}"/></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">Phone Number</label><input class="form-input" id="co-phone" type="tel" placeholder="+234 800 000 0000" required/></div>
        <div class="form-group"><label class="form-label">City / State</label><input class="form-input" id="co-city" placeholder="Lagos"/></div>
      </div>
      <div>
        <label class="form-label" style="margin-bottom:10px;display:block">Fulfilment Method</label>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          <button type="button" id="optDelivery" class="fulfilment-btn active" onclick="setFulfilment('delivery')">
            <span style="font-size:1.3rem">🚚</span><strong>Delivery</strong><span style="color:var(--accent);font-size:.82rem">+₦2,000</span>
          </button>
          <button type="button" id="optPickup" class="fulfilment-btn" onclick="setFulfilment('pickup')">
            <span style="font-size:1.3rem">🏪</span><strong>Pick Up</strong><span style="color:#22c55e;font-size:.82rem">Free</span>
          </button>
        </div>
        <p id="fulfilmentNote" style="font-size:.78rem;color:var(--text-2);margin-top:8px">📍 We'll deliver to your address. ₦2,000 delivery fee applies.</p>
      </div>
      <div class="form-group" id="addressGroup">
        <label class="form-label">Delivery Address</label>
        <input class="form-input" id="co-address" placeholder="House no., Street, Area"/>
      </div>
      <button class="btn btn-primary btn-lg btn-full" id="checkoutSubmitBtn" type="submit">Proceed to Pay →</button>
      <p style="color:var(--muted);font-size:.78rem;text-align:center">Secured by Flutterwave · 256-bit SSL encryption</p>`;

    // Populate summary
    const previewEl=$('#checkoutCartPreview');
    if(previewEl) previewEl.innerHTML=cart.map(ci=>{const p=PRODUCTS.find(x=>x.id===ci.id);return`<div class="summary-row" style="font-size:.875rem"><span>${p?.name} ×${ci.qty}</span><span>${fmt((p?.price||0)*ci.qty)}</span></div>`;}).join('');
    const subtotalEl=$('#checkoutSubtotal'); if(subtotalEl) subtotalEl.textContent=fmt(subtotal);
    const totalEl=$('#checkoutTotal');       if(totalEl)    totalEl.textContent=fmt(subtotal+DELIVERY_FEE);
    if(typeof updateCheckoutTotal==='function') updateCheckoutTotal();

    // Pre-fill name
    const nameInput=$('#co-name');
    if(nameInput && currentUser.displayName) nameInput.value=currentUser.displayName;

    form.addEventListener('submit',e=>{
      e.preventDefault();
      const name=$('#co-name')?.value.trim(), email=$('#co-email')?.value.trim(),
            phone=$('#co-phone')?.value.trim(), city=$('#co-city')?.value.trim(),
            address=$('#co-address')?.value.trim();
      if(!name||!email||!phone){showToast('Please fill in all fields','error');return;}
      const mode=typeof fulfilmentMode!=='undefined'?fulfilmentMode:'delivery';
      const isDelivery=mode==='delivery';
      if(isDelivery&&!address){showToast('Please enter your delivery address','error');return;}
      const fee=isDelivery?DELIVERY_FEE:0, total=subtotal+fee;
      try {
        initiateFlutterwavePayment({email,name,phone,address:isDelivery?`${address}, ${city}`:`PICKUP — ${city||'Lagos'}`,amount:total,items:cart,deliveryFee:fee,fulfilment:mode});
      } catch(err) {
        console.error('Flutterwave error:',err);
        showToast('Payment failed to launch. Check your Flutterwave key.','error');
        const btn=$('#checkoutSubmitBtn');
        if(btn){btn.disabled=false;btn.textContent='Proceed to Pay →';}
      }
    });
  }
}

/* ── Orders History ────────────────────────────────────── */
async function renderOrders() {
  const container=$('#ordersContainer'); if(!container) return;
  if(!currentUser){
    container.innerHTML=`<div style="text-align:center;padding:60px 0"><div style="font-size:3rem;opacity:.25;margin-bottom:20px">📦</div><h3 style="margin-bottom:12px">Login to view your orders</h3><p style="color:var(--text-2);margin-bottom:28px">Your order history lives in your account.</p><a class="btn btn-primary" href="login.html">Login / Sign up</a></div>`;
    return;
  }
  container.innerHTML=`<div style="text-align:center;padding:40px 0;color:var(--text-2)">Loading orders…</div>`;
  const orders=await getOrders();
  if(!orders.length){
    container.innerHTML=`<div style="text-align:center;padding:60px 0"><div style="font-size:3rem;opacity:.25;margin-bottom:20px">📦</div><h3 style="margin-bottom:12px">No orders yet</h3><p style="color:var(--text-2);margin-bottom:28px">Your confirmed orders will appear here.</p><a class="btn btn-primary" href="products.html">Start Shopping</a></div>`;
    return;
  }
  container.innerHTML='';
  orders.forEach(order=>{
    const date=order.createdAt?.toDate?order.createdAt.toDate().toLocaleDateString('en-NG',{day:'numeric',month:'short',year:'numeric'}):'Recent';
    const itemCount=(order.items||[]).reduce((s,i)=>s+i.qty,0);
    const node=document.createElement('div'); node.className='cart-item reveal'; node.style.cssText='flex-direction:column;gap:14px';
    node.innerHTML=`
      <div style="display:flex;justify-content:space-between;align-items:center;width:100%;flex-wrap:wrap;gap:10px">
        <div>
          <h4 style="font-size:1rem;margin-bottom:4px">${order.orderId}</h4>
          <p style="color:var(--text-2);font-size:.82rem">${date} · ${itemCount} item${itemCount!==1?'s':''}</p>
        </div>
        <div style="display:flex;align-items:center;gap:12px">
          <span class="meta">${fmt(order.amount||0)}</span>
          <span style="font-size:.75rem;padding:4px 12px;background:rgba(34,197,94,.1);color:#22c55e;border:1px solid rgba(34,197,94,.2);border-radius:999px;font-weight:700">${order.status||'confirmed'}</span>
        </div>
      </div>
      <div style="width:100%;border-top:1px solid var(--border);padding-top:14px;display:flex;flex-wrap:wrap;gap:8px">
        ${(order.items||[]).map(ci=>{const p=PRODUCTS.find(x=>x.id===ci.id);return`<span style="font-size:.82rem;color:var(--text-2);background:var(--glass);border:1px solid var(--glass-b);padding:4px 10px;border-radius:6px">${p?.name||ci.id} ×${ci.qty}</span>`;}).join('')}
      </div>
      ${order.flwRef?`<p style="font-size:.75rem;color:var(--muted)">Ref: ${order.flwRef}</p>`:''}`;
    container.appendChild(node);
  });
  initReveal();
}

/* ── Auth ──────────────────────────────────────────────── */
function initAuth() {
  const loginForm=$('#loginForm'), signupForm=$('#signupForm'), switchBtn=$('#switchBtn'), subtitle=$('#subtitle'), switchText=$('#switchText');
  if(!switchBtn) return;
  let isLogin=true;
  switchBtn.addEventListener('click',e=>{
    e.preventDefault(); isLogin=!isLogin;
    loginForm.style.display=isLogin?'flex':'none';
    signupForm.style.display=isLogin?'none':'flex';
    subtitle.textContent=isLogin?'Login to your account':'Create a new account';
    switchText.textContent=isLogin?"Don't have an account?":'Already have an account?';
    switchBtn.textContent=isLogin?'Sign up':'Login';
  });
  loginForm?.addEventListener('submit',async e=>{
    e.preventDefault();
    const btn=loginForm.querySelector('button[type=submit]');
    if(btn.disabled) return;
    btn.disabled=true; btn.textContent='Logging in…';
    const email=$('#login-email')?.value||loginForm.querySelector('input[type=email]')?.value;
    const pw   =$('#login-pw')?.value   ||loginForm.querySelector('input[type=password]')?.value;
    await login(email,pw);
    btn.disabled=false; btn.textContent='Login →';
  });
  signupForm?.addEventListener('submit',async e=>{
    e.preventDefault();
    const btn=signupForm.querySelector('button[type=submit]');
    if(btn.disabled) return;
    btn.disabled=true; btn.textContent='Creating account…';
    const name =$('#signup-name')?.value ||signupForm.querySelectorAll('input')[0]?.value;
    const email=$('#signup-email')?.value||signupForm.querySelectorAll('input')[1]?.value;
    const pw   =$('#signup-pw')?.value   ||signupForm.querySelectorAll('input')[2]?.value;
    await signUp(name,email,pw);
    btn.disabled=false; btn.textContent='Create Account →';
  });
  $$('#logoutBtn,.logout-btn').forEach(b=>b.addEventListener('click',logout));
}

/* ── Forms (Formspree) ────────────────────────────────────── */
function initContactForm() {
  const form=$('#contactForm'); if(!form) return;
  form.addEventListener('submit',async e=>{
    e.preventDefault(); const btn=form.querySelector('button[type=submit]'); btn.disabled=true; btn.textContent='Sending…';
    try { const inputs=form.querySelectorAll('input,textarea'); const ok=await sendFormspree(CONFIG.formspree.contact,{_subject:'New Contact — '+inputs[2]?.value,name:inputs[0]?.value,email:inputs[1]?.value,subject:inputs[2]?.value,message:inputs[3]?.value}); if(ok){showToast("Message sent! We'll reply soon ✓");form.reset();}else showToast('Failed — check your Formspree endpoint','error'); } catch(err){showToast('Something went wrong. Try again.','error');}
    finally{btn.disabled=false;btn.textContent='Send Message →';}
  });
}
function initShipForm() {
  const form=$('#shipForm'); if(!form) return;
  form.addEventListener('submit',async e=>{
    e.preventDefault(); const btn=form.querySelector('button[type=submit]'); btn.disabled=true; btn.textContent='Submitting…';
    try { const f=form.querySelectorAll('input,select'); const ok=await sendFormspree(CONFIG.formspree.ship,{_subject:'New Shipment Request — '+f[0]?.value,sender_name:f[0]?.value,receiver_name:f[1]?.value,pickup:f[2]?.value,delivery:f[3]?.value,weight:f[4]?.value,type:f[5]?.value}); if(ok){showToast('Shipment submitted! 📦');form.reset();}else showToast('Failed — check your Formspree endpoint','error'); } catch(err){showToast('Something went wrong. Try again.','error');}
    finally{btn.disabled=false;btn.textContent='Submit Shipment →';}
  });
}
function initRequestForm() {
  const form=$('#requestForm'); if(!form) return;
  form.addEventListener('submit',async e=>{
    e.preventDefault(); const btn=form.querySelector('button[type=submit]'); btn.disabled=true; btn.textContent='Submitting…';
    try {
      const name=form.querySelector('input[placeholder*="name"],input[placeholder*="Name"]')?.value||'';
      const phone=form.querySelector('input[type=tel]')?.value||'';
      const inputs=form.querySelectorAll('input');
      const pickup=inputs[2]?.value||''; const delivery=inputs[3]?.value||'';
      const item=form.querySelector('input[placeholder*="item"],input[placeholder*="deliver"]')?.value||'';
      const date=form.querySelector('input[type=date]')?.value||'';
      const notes=form.querySelector('textarea')?.value||'None';
      const ok=await sendFormspree(CONFIG.formspree.request,{_subject:'Delivery Request — '+name,requester_name:name,phone,pickup,delivery,item,date,notes});
      if(ok){showToast('Delivery request received! 🚚');form.reset();}else showToast('Failed — check your Formspree endpoint','error');
    } catch(err){showToast('Something went wrong. Try again.','error');}
    finally{btn.disabled=false;btn.textContent='Request Delivery →';}
  });
}

/* ── Country / Region ──────────────────────────────────── */
function initCountryRegion() {
  const countryEl=$('#countrySelect'), regionEl=$('#regionSelect'); if(!countryEl||!regionEl) return;
  const REGIONS={Nigeria:['Lagos','Abuja (FCT)','Oyo','Rivers','Ogun','Kaduna','Kano','Delta','Anambra','Enugu'],'United States':['California','Texas','New York','Florida','Illinois'],'United Kingdom':['England','Scotland','Wales','Northern Ireland'],Canada:['Ontario','Quebec','Alberta','British Columbia'],Germany:['Berlin','Bavaria','Hamburg'],France:['Île-de-France','Lyon','Marseille'],Ghana:['Greater Accra','Ashanti','Northern','Western']};
  const loadRegions=c=>{regionEl.innerHTML='';(REGIONS[c]||[]).forEach(r=>{const o=document.createElement('option');o.value=r;o.textContent=r;regionEl.appendChild(o);});};
  countryEl.addEventListener('change',()=>loadRegions(countryEl.value));
  const saved=JSON.parse(localStorage.getItem('jit6_country')||'null');
  if(saved?.country){countryEl.value=saved.country;loadRegions(saved.country);regionEl.value=saved.region;const lang=$('#languageSelect');if(lang&&saved.language)lang.value=saved.language;}else loadRegions(countryEl.value);
  $('#saveRegionBtn')?.addEventListener('click',()=>{localStorage.setItem('jit6_country',JSON.stringify({country:countryEl.value,region:regionEl.value,language:$('#languageSelect')?.value}));showToast('Region settings saved!');});
}

/* ── UI Utilities ──────────────────────────────────────── */
function showToast(msg,type='success'){let c=$('.toast-container');if(!c){c=document.createElement('div');c.className='toast-container';document.body.appendChild(c);}const t=document.createElement('div');t.className=`toast toast-${type}`;t.innerHTML=`<span class="toast-icon">${{success:'✓',error:'✕',info:'ℹ'}[type]||'✓'}</span><span>${msg}</span>`;c.appendChild(t);requestAnimationFrame(()=>t.classList.add('show'));setTimeout(()=>{t.classList.remove('show');setTimeout(()=>t.remove(),450);},3500);}
function animateCartBadge(){$$('.cart-badge,#cart-count').forEach(el=>{el.style.transform='scale(1.6)';el.style.transition='transform .3s cubic-bezier(.34,1.56,.64,1)';setTimeout(()=>el.style.transform='scale(1)',320);});}
function initReveal(){const obs=new IntersectionObserver(entries=>{entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');obs.unobserve(e.target);}});},{threshold:.08,rootMargin:'0px 0px -40px 0px'});$$('.reveal,.reveal-left,.reveal-right').forEach(el=>{if(!el.classList.contains('visible'))obs.observe(el);});}
function initCounters(){const obs=new IntersectionObserver(entries=>{entries.forEach(e=>{if(!e.isIntersecting)return;const el=e.target,target=+el.dataset.count,dur=2000;let start=null;const step=ts=>{if(!start)start=ts;const p=Math.min((ts-start)/dur,1);const ease=1-Math.pow(1-p,4);el.textContent=Math.floor(ease*target).toLocaleString();if(p<1)requestAnimationFrame(step);else el.textContent=target.toLocaleString();};requestAnimationFrame(step);obs.unobserve(el);});},{threshold:.5});$$('[data-count]').forEach(c=>obs.observe(c));}
function initCursorGlow(){if(window.matchMedia('(pointer:coarse)').matches)return;const g=document.createElement('div');g.className='cursor-glow';document.body.appendChild(g);let mx=0,my=0,cx=0,cy=0;document.addEventListener('mousemove',e=>{mx=e.clientX;my=e.clientY;});const tick=()=>{cx+=(mx-cx)*.1;cy+=(my-cy)*.1;g.style.left=cx+'px';g.style.top=cy+'px';requestAnimationFrame(tick);};tick();}
function initHeroCanvas(){const canvas=document.getElementById('heroCanvas');if(!canvas||typeof THREE==='undefined')return;const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(75,innerWidth/innerHeight,.1,1000),renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,2));camera.position.z=5;const count=1800,pos=new Float32Array(count*3),col=new Float32Array(count*3),vel=new Float32Array(count*3),palettes=[[212/255,175/255,55/255],[212/255,175/255,55/255],[0,123/255,1],[.9,.85,.8]];for(let i=0;i<count;i++){pos[i*3]=(Math.random()-.5)*22;pos[i*3+1]=(Math.random()-.5)*18;pos[i*3+2]=(Math.random()-.5)*12;vel[i*3]=(Math.random()-.5)*.004;vel[i*3+1]=(Math.random()-.5)*.003;const p=palettes[Math.floor(Math.random()*palettes.length)];col[i*3]=p[0];col[i*3+1]=p[1];col[i*3+2]=p[2];}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('color',new THREE.BufferAttribute(col,3));const mat=new THREE.PointsMaterial({size:.038,vertexColors:true,transparent:true,opacity:.65,sizeAttenuation:true});const pts=new THREE.Points(geo,mat);scene.add(pts);let mx=0,my=0;document.addEventListener('mousemove',e=>{mx=(e.clientX/innerWidth-.5)*2;my=-(e.clientY/innerHeight-.5)*2;});const clock=new THREE.Clock();function animate(){requestAnimationFrame(animate);const t=clock.getElapsedTime();const pa=geo.attributes.position.array;for(let i=0;i<count;i++){pa[i*3]+=vel[i*3];pa[i*3+1]+=vel[i*3+1];if(Math.abs(pa[i*3])>11)vel[i*3]*=-1;if(Math.abs(pa[i*3+1])>9)vel[i*3+1]*=-1;}geo.attributes.position.needsUpdate=true;pts.rotation.y=t*.025+mx*.06;pts.rotation.x=t*.012+my*.04;renderer.render(scene,camera);}animate();window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});}
function initHeroAnimation(){const words=$$('.hero-title .word'),subtitle=$('.hero-subtitle'),actions=$('.hero-actions'),badges=$('.hero-badges');if(!words.length)return;if(typeof gsap!=='undefined'){const tl=gsap.timeline({delay:.4});tl.to(words,{y:0,opacity:1,duration:.8,stagger:.09,ease:'power3.out'}).to(subtitle,{y:0,opacity:1,duration:.75,ease:'power3.out'},'<.25').to(actions,{y:0,opacity:1,duration:.7,ease:'power3.out'},'<.2').to(badges,{y:0,opacity:1,duration:.6,ease:'power3.out'},'<.15');}else{const anim=(el,d)=>{if(!el)return;setTimeout(()=>{el.style.transition='.75s cubic-bezier(.4,0,.2,1)';el.style.transform='none';el.style.opacity='1';},d);};words.forEach((w,i)=>anim(w,400+i*90));anim(subtitle,500);anim(actions,680);anim(badges,820);}}
function initLenis(){if(typeof Lenis==='undefined')return;const lenis=new Lenis({lerp:.1,smoothWheel:true});const raf=t=>{lenis.raf(t);requestAnimationFrame(raf);};requestAnimationFrame(raf);}

// ── Loader — inline fallback is also in index.html for safety ──
function initLoader(){
  const loader=$('.page-loader'); if(!loader) return;
  // Force dismiss after 2.5s no matter what
  const dismiss = () => loader.classList.add('done');
  setTimeout(dismiss, 2500);
  window.addEventListener('load', () => setTimeout(dismiss, 600));
}

function initNavScroll(){const nav=$('.nav');if(!nav)return;window.addEventListener('scroll',()=>nav.classList.toggle('scrolled',scrollY>40),{passive:true});}
function initMobileMenu(){const toggle=$('#menuToggle'),menu=$('.menu');if(!toggle||!menu)return;let overlay=$('.menu-overlay');if(!overlay){overlay=document.createElement('div');overlay.className='menu-overlay';document.body.appendChild(overlay);}const open=()=>{toggle.classList.add('open');menu.classList.add('open');overlay.classList.add('open');document.body.style.overflow='hidden';};const close=()=>{toggle.classList.remove('open');menu.classList.remove('open');overlay.classList.remove('open');document.body.style.overflow='';};toggle.addEventListener('click',()=>toggle.classList.contains('open')?close():open());overlay.addEventListener('click',close);$$('.nav-link').forEach(l=>l.addEventListener('click',close));}
function setActiveNav(){const page=location.pathname.split('/').pop()||'index.html';$$('.nav-link').forEach(l=>l.classList.toggle('active',l.getAttribute('href')===page||(l.getAttribute('href')==='index.html'&&page==='')));}
function initTheme(){if(localStorage.getItem('jit6_theme')==='light')document.body.classList.add('light');const toggle=$('#toggleDark');if(toggle)toggle.addEventListener('click',()=>{document.body.classList.toggle('light');localStorage.setItem('jit6_theme',document.body.classList.contains('light')?'light':'dark');});}
function initToggles(){$$('.toggle-switch').forEach(el=>el.addEventListener('click',()=>el.classList.toggle('on')));}
function initSettings(){const btn=$('#settingsBtn');if(btn)btn.addEventListener('click',()=>location.href='settings.html');$$('#logoutBtn,.logout-btn').forEach(b=>b.addEventListener('click',logout));}
function initPrefillContact(){const el=$('#cmessage');if(!el)return;const subject=new URLSearchParams(location.search).get('subject');if(subject)el.value=`Product inquiry: ${subject}`;}
function setYear(){$$('[id^="year"]').forEach(el=>el.textContent=new Date().getFullYear());}

/* ── INIT ──────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded',()=>{
  setYear(); initTheme(); initLoader(); initLenis(); initNavScroll();
  initMobileMenu(); setActiveNav(); updateCartCount();
  initFirebase(); // onAuthStateChanged will call initCheckout when ready
  initCursorGlow(); initReveal(); initCounters();
  initHeroAnimation(); initHeroCanvas();
  initSettings(); initPrefillContact(); initToggles();
  initCountryRegion();
  renderProductsGrid(); renderProductPage(); renderCart();
  initCheckout(); // first call (auth not ready — shows lock screen if on checkout.html)
  initAuth(); initContactForm(); initShipForm(); initRequestForm(); renderOrders();
});