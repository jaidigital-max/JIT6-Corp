/* ═══════════════════════════════════════════════════════════════
   JIT6 CORP — CONFIG.JS
   This is the ONLY file you edit to go live.
   Fill in your keys below, save, and everything works.
═══════════════════════════════════════════════════════════════ */

const CONFIG = {

  /* ── 1. FLUTTERWAVE ─────────────────────────────────────────
     Nigerian payment processor. Accepts cards, bank transfer,
     USSD, mobile money, and more.

     HOW TO GET YOUR KEY:
     1. Go to https://dashboard.flutterwave.com and sign up
     2. In the dashboard, go to Settings → API Keys
     3. Copy your Public Key (starts with FLWPUBK_TEST- for testing,
        FLWPUBK- when you're ready to go live)
     4. Paste it below
  ─────────────────────────────────────────────────────────── */
  flutterwave: {
    publicKey: 'FLWPUBK_TEST-e7168677efd02a741381184338ca9720-X',
  },


  /* ── 2. FORMSPREE ───────────────────────────────────────────
     Sends real emails from your forms — no SDK, no templates,
     no backend needed. Just a URL per form.
     Used for: contact form, ship requests, delivery requests,
               and order confirmation emails.

     HOW TO GET YOUR ENDPOINTS (takes 2 minutes):
     1. Go to https://formspree.io and click "Get Started Free"
     2. Sign up with your JIT6 email
     3. Click "+ New Form" — give it a name (e.g. "JIT6 Contact")
     4. Copy the endpoint URL it gives you
        (looks like: https://formspree.io/f/xpzgkwqr)
     5. Repeat for each form below (4 total)
     6. The free plan allows 50 submissions/month per form.
        Upgrade for more.

     IMPORTANT: After your first submission, Formspree will send
     a confirmation email to your address — click it to activate.
  ─────────────────────────────────────────────────────────── */
  formspree: {
    contact: 'https://formspree.io/f/xjgdvwpl',
    ship:    'https://formspree.io/f/xvznoadq',
    request: 'https://formspree.io/f/meewqgno',
    order:   'https://formspree.io/f/xojzqdrj',
  },


  /* ── 3. FIREBASE ────────────────────────────────────────────
     Google's backend. Used for real user accounts (login/signup)
     and storing orders in a real database (Firestore).
     Free tier: 50,000 reads/day, 20,000 writes/day.

     HOW TO GET YOUR CONFIG:
     1. Go to https://console.firebase.google.com
     2. Click "Add project" → name it "jit6-corp" → Continue
     3. Disable Google Analytics (optional) → Create project
     4. Click the </> icon (Web) to add a web app
     5. Name it "JIT6 Corp" → Register app
     6. Copy the firebaseConfig values into the fields below

     THEN ENABLE AUTH:
     7. In the left sidebar: Build → Authentication
     8. Click "Get started" → Email/Password → Enable → Save

     THEN CREATE DATABASE:
     9. In the left sidebar: Build → Firestore Database
     10. Click "Create database" → "Start in test mode" → Next
     11. Choose a location (eur3 or nam5) → Enable
  ─────────────────────────────────────────────────────────── */
  firebase: {
    apiKey:            'AIzaSyBQ4fN-QQOkaDv4M-c0XqDWQQKl5vDymbQ',
    authDomain:        'jit6-corp.firebaseapp.com',
    projectId:         'jit6-corp',
    storageBucket:     'jit6-corp.firebasestorage.app',
    messagingSenderId: '69812300901',
    appId:             '1:69812300901:web:7feaf5a7718f42329aea8c',
  },


  /* ── 4. BUSINESS INFO ───────────────────────────────────────
     Used in emails and the site footer.
     Update these to your real business details.
  ─────────────────────────────────────────────────────────── */
  business: {
    name:    'JIT6 Corp',
    email:   'jit6corp006@gmail.com',
    phone:   '+234 808 043 2392',
    address: 'Lagos, Nigeria',
  },

};