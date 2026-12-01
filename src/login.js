const loginView = document.getElementById('login-view');
const loginForm = document.getElementById('login-form');
const loginButton = document.getElementById('login-button');
const loginError = document.getElementById('login-error');
const root = document.getElementById('calculator-root');
const accounts = JSON.parse(document.getElementById('accounts').textContent);
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const currency = new Intl.NumberFormat('it-IT', {style:'currency',currency:'EUR'});

function bytes(base64) {
  return Uint8Array.from(atob(base64), c => c.charCodeAt(0));
}
async function unlock(username, password) {
  const material = await crypto.subtle.importKey('raw', encoder.encode(JSON.stringify([username, password])), 'PBKDF2', false, ['deriveKey']);
  for (const account of accounts) {
    const key = await crypto.subtle.deriveKey({name:'PBKDF2', salt:bytes(account.salt), iterations:account.iterations, hash:'SHA-256'}, material, {name:'AES-GCM',length:256}, false, ['decrypt']);
    try {
      const clear = await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(account.iv)}, key, bytes(account.ciphertext));
      return JSON.parse(decoder.decode(clear));
    } catch { /* Try the other account. */ }
  }
  return null;
}
function showLogin() {
  root.hidden = true;
  root.replaceChildren();
  loginForm.reset();
  loginError.hidden = true;
  loginView.hidden = false;
  document.getElementById('username').focus();
}
function showCalculator(data) {
  root.innerHTML = data.html;
  const rates = data.rates;
  const form = root.querySelector('#price-form');
  const kmInput = root.querySelector('#km');
  const materialInput = root.querySelector('#material');
  const peopleInput = root.querySelector('#people');
  const hoursInput = root.querySelector('#hours');
  const minutesInput = root.querySelector('#minutes');
  const result = root.querySelector('#result');
  const error = root.querySelector('#form-error');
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
      if (!/^\d+(?:[.,]\d{1,2})?$/.test(rawKm)) throw new Error('Inserisci una distanza valida in km (es. 25 o 25,5).');
      if (hoursInput.value === '' && minutesInput.value === '') throw new Error('Inserisci le ore e/o i minuti lavorati.');
      const price = calculatePrice(km, people, hours, minutes, rates, materialInput.value);
      root.querySelector('#amount').textContent = currency.format(price.total);
      root.querySelector('#rate').textContent = 'Tariffa considerata: ' + currency.format(price.hourlyRate) + '/ora per ' + (people === 1 ? '1 persona.' : '2 persone (complessivi).');
      result.hidden = false;
    } catch (e) {
      error.textContent = e.message === 'Dati non validi.' ? 'Controlla i valori inseriti: ore intere e minuti da 0 a 59.' : e.message;
      error.hidden = false;
    }
  });
  root.querySelector('#logout').addEventListener('click', showLogin);
  loginForm.reset();
  loginView.hidden = true;
  root.hidden = false;
  window.scrollTo(0, 0);
}
loginForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (loginButton.disabled) return;
  loginError.hidden = true;
  loginButton.disabled = true;
  loginButton.textContent = 'Accesso...';
  try {
    if (!window.isSecureContext || !globalThis.crypto?.subtle) throw new Error('Apri il sito tramite HTTPS.');
    const data = await unlock(document.getElementById('username').value, document.getElementById('password').value);
    if (!data) {
      loginError.textContent = 'Username o password non corretti.';
      loginError.hidden = false;
    } else {
      showCalculator(data);
    }
  } catch {
    loginError.textContent = 'Accesso non disponibile. Ricarica la pagina e verifica di usare HTTPS.';
    loginError.hidden = false;
  } finally {
    loginButton.disabled = false;
    loginButton.textContent = 'Accedi';
  }
});
