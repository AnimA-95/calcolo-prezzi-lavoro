// ============================================================
// TARIFFE - modifica questi quattro valori in euro e ripubblica.
// La tariffa per 2 persone e' complessiva, NON per persona.
// ============================================================
export const TARIFFE = Object.freeze({
  euroPerKm: 1,
  quotaFissa: 10,
  unaPersona: 20,
  duePersone: 35,
});

// Le credenziali NON vanno inserite in questo file.
// Impostare APP_USERNAME, APP_PASSWORD e SESSION_SECRET come
// Secrets di Cloudflare Workers. Vedi README.md.
const SESSION_SECONDS = 12 * 60 * 60;
const COOKIE = '__Host-cpl_session';
const enc = new TextEncoder();

// Usata sia nel browser sia nei test. Importi arrotondati al centesimo.
export function calculatePrice(km, people, hours, minutes, rates) {
  if (!Number.isFinite(km) || km < 0 || ![1, 2].includes(people) ||
      !Number.isSafeInteger(hours) || hours < 0 ||
      !Number.isSafeInteger(minutes) || minutes < 0 || minutes > 59) {
    throw new Error('Dati non validi.');
  }
  const hourlyRate = people === 1 ? rates.unaPersona : rates.duePersone;
  const time = hours + minutes / 60;
  const total = Math.round((km * rates.euroPerKm + rates.quotaFissa + time * hourlyRate) * 100 + 1e-8) / 100;
  if (!Number.isFinite(total) || total > Number.MAX_SAFE_INTEGER / 100) throw new Error('Importo troppo elevato.');
  return { total, hourlyRate };
}

const css = `
:root { color-scheme: light; --bg: #f3f6fa; --ink: #16283a; --muted: #526579; --border: #d7e0e9; --accent: #1263d5; --accent-dark: #0c4eaf; --soft: #edf5ff; }
* { box-sizing: border-box; }
[hidden] { display: none !important; }
body { margin: 0; min-height: 100vh; min-height: 100dvh; background: var(--bg); color: var(--ink); font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size: 16px; }
.shell { max-width: 520px; padding: 28px 20px 36px; margin: auto; }
.top { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 0 0 30px; }
.brand { display: flex; align-items: center; gap: 11px; font-size: 14px; font-weight: 750; letter-spacing: -.02em; }
.brand-icon { width: 38px; height: 38px; display: grid; place-items: center; color: white; background: var(--accent); border-radius: 12px; font-size: 23px; font-weight: 650; }
.logout { background: white; color: var(--muted); border: 1px solid var(--border); border-radius: 10px; padding: 10px 15px; font: inherit; font-size: 14px; font-weight: 650; cursor: pointer; min-height: 44px; }
.intro { margin: 0 0 23px; }
h1 { font-size: clamp(29px, 6vw, 36px); letter-spacing: -.045em; line-height: 1.13; margin: 0 0 9px; font-weight: 780; }
p { margin: 0; line-height: 1.55; }
.subtitle { color: var(--muted); font-size: 15px; }
.panel { background: #fff; padding: 24px; border: 1px solid #e1e7ef; border-radius: 22px; box-shadow: 0 8px 26px #16283a0a; }
.field { margin-bottom: 21px; }
label, legend { display: block; font-size: 14px; font-weight: 700; margin-bottom: 8px; padding: 0; }
.control { position: relative; }
input, select { width: 100%; min-width: 0; height: 54px; border: 1px solid var(--border); background: #fafbfd; border-radius: 11px; padding: 0 14px; color: var(--ink); font: inherit; font-size: 17px; outline: none; }
input::placeholder { color: #748497; opacity: 1; }
input:focus, select:focus { border-color: var(--accent); box-shadow: 0 0 0 3px #1263d51c; background: white; }
input.with-unit { padding-right: 59px; }
.unit { position: absolute; top: 50%; right: 14px; transform: translateY(-50%); pointer-events: none; color: var(--muted); font-size: 14px; }
select { appearance: none; padding-right: 40px; }
.select-arrow { position: absolute; right: 16px; top: 22px; width: 8px; height: 8px; border: solid var(--muted); border-width: 0 2px 2px 0; transform: rotate(45deg); pointer-events: none; }
fieldset { padding: 0; border: 0; margin: 0 0 24px; min-width: 0; }
.duration { display: grid; grid-template-columns: minmax(0,1fr) minmax(0,1fr); gap: 12px; }
.duration label { font-weight: 500; color: var(--muted); font-size: 13px; }
input[type=number] { appearance: textfield; -moz-appearance: textfield; }
input::-webkit-inner-spin-button, input::-webkit-outer-spin-button { appearance: none; margin: 0; }
.primary { width: 100%; min-height: 54px; padding: 12px 16px; border-radius: 12px; border: 0; background: var(--accent); color: white; font: inherit; font-size: 16px; font-weight: 750; cursor: pointer; box-shadow: 0 4px 10px #1263d51a; }
.primary:hover { background: var(--accent-dark); }
.primary:active { transform: translateY(1px); }
button:focus-visible { outline: 3px solid #80b4ff; outline-offset: 3px; }
.result { margin-top: 18px; padding: 24px; border-radius: 20px; background: var(--soft); border: 1px solid #cde1ff; text-align: center; }
.result-label { font-weight: 650; color: #315a91; font-size: 14px; }
.amount { color: #104da5; display: block; font-size: clamp(34px, 8vw, 45px); font-weight: 800; letter-spacing: -.05em; margin: 7px 0 11px; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.rate { font-size: 11px; color: #4a6281; line-height: 1.5; }
.error { font-size: 13px; color: #a4262c; padding: 10px 12px; border-radius: 9px; background: #fff0ef; margin: 0 0 15px; }
.login-shell { max-width: 440px; min-height: 100vh; min-height: 100dvh; display: flex; flex-direction: column; justify-content: center; }
.login-shell .top { margin-bottom: 27px; }
.login-shell .panel { padding: 26px; }
.login-shell .primary { margin-top: 4px; }
.foot { text-align: center; margin: 23px 0 0; color: var(--muted); font-size: 12px; }
@media (min-width: 640px) { .shell { padding-top: 52px; } .login-shell { padding-top: 28px; } }
@media (max-width: 350px) { .shell { padding-inline: 12px; } .panel { padding: 19px; } .duration { gap: 8px; } }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { scroll-behavior: auto !important; } .primary:active { transform: none; } }
`;

function commonHeaders(extra = {}) {
  return {
    'Cache-Control': 'no-store, private, max-age=0',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-Robots-Tag': 'noindex, nofollow',
    'Referrer-Policy': 'no-referrer',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Strict-Transport-Security': 'max-age=31536000',
    ...extra,
  };
}
function nonce() { return base64url(crypto.getRandomValues(new Uint8Array(18))); }
function base64url(bytes) { return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function fromBase64url(value) {
  const b64 = value.replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(b64), c => c.charCodeAt(0));
}
function page(title, body, script = '', status = 200) {
  const n = nonce();
  return new Response(`<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#f3f6fa"><meta name="robots" content="noindex,nofollow"><title>${title} | Calcolo prezzi</title><link rel="icon" href="data:,"><style nonce="${n}">${css}</style></head><body>${body}${script ? `<script nonce="${n}">${script}</script>` : ''}</body></html>`, {
    status,
    headers: commonHeaders({ 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': `default-src 'none'; script-src 'nonce-${n}'; style-src 'nonce-${n}'; img-src data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'` }),
  });
}
function plain(message, status) { return new Response(message, { status, headers: commonHeaders({ 'Content-Type': 'text/plain; charset=utf-8' }) }); }
function redirect(path, cookie) { return new Response(null, { status: 303, headers: commonHeaders({ Location: path, ...(cookie ? { 'Set-Cookie': cookie } : {}) }) }); }
function configured(env) {
  return typeof env.APP_USERNAME === 'string' && env.APP_USERNAME.length > 0 &&
    typeof env.APP_PASSWORD === 'string' && env.APP_PASSWORD.length >= 12 &&
    typeof env.SESSION_SECRET === 'string' && env.SESSION_SECRET.length >= 32;
}
async function equalSecret(a, b) {
  const [x, y] = await Promise.all([crypto.subtle.digest('SHA-256', enc.encode(a)), crypto.subtle.digest('SHA-256', enc.encode(b))]);
  const u = new Uint8Array(x), v = new Uint8Array(y);
  let diff = 0;
  for (let i = 0; i < u.length; i++) diff |= u[i] ^ v[i];
  return diff === 0;
}
async function sessionKey(env) {
  // Cambiare le credenziali o il segreto invalida anche le sessioni precedenti.
  return crypto.subtle.importKey('raw', enc.encode(JSON.stringify([env.SESSION_SECRET, env.APP_USERNAME, env.APP_PASSWORD])), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
async function newSession(env) {
  const payload = `${Math.floor(Date.now() / 1000) + SESSION_SECONDS}.${nonce()}`;
  const sig = await crypto.subtle.sign('HMAC', await sessionKey(env), enc.encode(payload));
  return `${payload}.${base64url(new Uint8Array(sig))}`;
}
async function validSession(request, env) {
  const cookie = (request.headers.get('Cookie') || '').split(';').map(x => x.trim()).find(x => x.startsWith(`${COOKIE}=`));
  if (!cookie) return false;
  const token = cookie.slice(COOKIE.length + 1);
  if (!/^\d{1,12}\.[A-Za-z0-9_-]{24}\.[A-Za-z0-9_-]{43}$/.test(token)) return false;
  const [exp, random, signature] = token.split('.');
  const now = Math.floor(Date.now() / 1000);
  if (Number(exp) <= now || Number(exp) > now + SESSION_SECONDS) return false;
  try { return await crypto.subtle.verify('HMAC', await sessionKey(env), fromBase64url(signature), enc.encode(`${exp}.${random}`)); }
  catch { return false; }
}
function sessionCookie(value, maxAge) { return `${COOKIE}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Strict`; }
function sameOrigin(request) {
  const origin = request.headers.get('Origin');
  return !origin || origin === new URL(request.url).origin;
}
function brand(logout = false) {
  return `<header class="top"><div class="brand"><span class="brand-icon" aria-hidden="true">€</span><span>Calcolo prezzi lavoro</span></div>${logout ? '<form method="post" action="/logout"><button type="submit" class="logout">Esci</button></form>' : ''}</header>`;
}
function loginPage(error = false) {
  return page('Accedi', `<main class="shell login-shell">${brand()}<section class="intro"><h1>Area riservata</h1><p class="subtitle">Accedi per utilizzare il calcolatore.</p></section><section class="panel"><form method="post" action="/login">${error ? '<p class="error" role="alert">Username o password non corretti.</p>' : ''}<div class="field"><label for="username">Username</label><input id="username" name="username" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" required maxlength="200" placeholder="Inserisci username"></div><div class="field"><label for="password">Password</label><input id="password" name="password" type="password" autocomplete="current-password" required maxlength="512" placeholder="Inserisci password"></div><button class="primary" type="submit">Accedi</button></form></section><p class="foot">Accesso riservato agli utenti autorizzati</p></main>`, '', error ? 401 : 200);
}
function calculatorPage() {
  // Le tariffe possono essere visibili solo agli utenti autenticati.
  const script = `const rates = ${JSON.stringify(TARIFFE)};
const calculatePrice = ${calculatePrice.toString()};
const currency = new Intl.NumberFormat('it-IT', {style:'currency',currency:'EUR'});
const form = document.getElementById('price-form');
const kmInput = document.getElementById('km');
const peopleInput = document.getElementById('people');
const hoursInput = document.getElementById('hours');
const minutesInput = document.getElementById('minutes');
const result = document.getElementById('result');
const error = document.getElementById('form-error');
function clearResult() { result.hidden = true; error.hidden = true; }
form.addEventListener('input', clearResult);
form.addEventListener('change', clearResult);
form.addEventListener('submit', event => {
  event.preventDefault();
  clearResult();
  const rawKm = kmInput.value.trim();
  const km = Number(rawKm.replace(',', '.'));
  const hours = hoursInput.value === '' ? 0 : Number(hoursInput.value);
  const minutes = minutesInput.value === '' ? 0 : Number(minutesInput.value);
  const people = Number(peopleInput.value);
  try {
    if (!/^\\d+(?:[.,]\\d{1,2})?$/.test(rawKm)) throw new Error('Inserisci una distanza valida in km (es. 25 o 25,5).');
    if (hoursInput.value === '' && minutesInput.value === '') throw new Error('Inserisci le ore e/o i minuti lavorati.');
    const price = calculatePrice(km, people, hours, minutes, rates);
    document.getElementById('amount').textContent = currency.format(price.total);
    document.getElementById('rate').textContent = 'Tariffa considerata: ' + currency.format(price.hourlyRate) + '/ora per ' + (people === 1 ? '1 persona.' : '2 persone (complessivi).');
    result.hidden = false;
  } catch (e) {
    error.textContent = e.message === 'Dati non validi.' ? 'Controlla i valori inseriti: ore intere e minuti da 0 a 59.' : e.message;
    error.hidden = false;
  }
});`;
  return page('Calcolatore', `<main class="shell">${brand(true)}<section class="intro"><h1>Calcola il prezzo</h1><p class="subtitle">Inserisci distanza, persone e tempo lavorato.</p></section><section class="panel"><form id="price-form"><div class="field"><label for="km">Distanza del lavoro</label><div class="control"><input class="with-unit" type="text" inputmode="decimal" id="km" name="km" placeholder="Es. 25" required maxlength="15" autocomplete="off"><span class="unit">km</span></div></div><div class="field"><label for="people">Persone che hanno lavorato</label><div class="control"><select id="people" name="people"><option value="1">1 persona</option><option value="2">2 persone</option></select><span class="select-arrow" aria-hidden="true"></span></div></div><fieldset><legend>Tempo lavorato</legend><div class="duration"><div><label for="hours">Ore</label><div class="control"><input id="hours" name="hours" class="with-unit" type="number" min="0" max="1000000" step="1" inputmode="numeric" placeholder="0" autocomplete="off"><span class="unit">h</span></div></div><div><label for="minutes">Minuti</label><div class="control"><input id="minutes" name="minutes" class="with-unit" type="number" min="0" max="59" step="1" inputmode="numeric" placeholder="0" autocomplete="off"><span class="unit">min</span></div></div></div></fieldset><p class="error" id="form-error" role="alert" hidden></p><button class="primary" type="submit">Calcola</button></form></section><section class="result" id="result" aria-live="polite" aria-atomic="true" hidden><p class="result-label">Prezzo totale</p><output id="amount" class="amount"></output><p class="rate" id="rate"></p></section></main>`, script);
}

export default {
  async fetch(request, env) {
    // Fail closed: nessuna credenziale di default, nessun accesso se mancano i secret.
    if (!configured(env)) return plain('Servizio non configurato. Contattare l\'amministratore.', 503);
    const url = new URL(request.url);
    if (request.method === 'POST' && !sameOrigin(request)) return plain('Richiesta non consentita.', 403);
    if (url.pathname === '/login' && request.method === 'POST') {
      if (!(request.headers.get('Content-Type') || '').startsWith('application/x-www-form-urlencoded')) return plain('Richiesta non valida.', 415);
      let form;
      try { form = await request.formData(); } catch { return plain('Richiesta non valida.', 400); }
      const username = form.get('username'), password = form.get('password');
      if (typeof username !== 'string' || typeof password !== 'string' || username.length > 200 || password.length > 512) return loginPage(true);
      const [userOK, passOK] = await Promise.all([equalSecret(username, env.APP_USERNAME), equalSecret(password, env.APP_PASSWORD)]);
      if (!userOK || !passOK) return loginPage(true);
      return redirect('/', sessionCookie(await newSession(env), SESSION_SECONDS));
    }
    if (url.pathname === '/logout' && request.method === 'POST') return redirect('/login', sessionCookie('', 0));
    if (request.method !== 'GET') return plain('Metodo non consentito.', 405);
    if (url.pathname === '/login') return await validSession(request, env) ? redirect('/') : loginPage();
    if (url.pathname === '/') return await validSession(request, env) ? calculatorPage() : redirect('/login');
    return plain('Pagina non trovata.', 404);
  },
};
