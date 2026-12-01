# Calcolo prezzi lavoro

Sito web responsive in italiano, con autenticazione lato server, destinato a Cloudflare Workers. Nessuna registrazione, database o libreria frontend. Un'unica coppia fissa username/password. Il calcolo viene effettuato nel browser solo dopo il login.

## Pubblicazione tramite GitHub e Cloudflare (consigliata)

1. Crea un repository **privato** su GitHub chiamato `calcolo-prezzi-lavoro` e carica il contenuto di questa cartella (inclusi `src/index.js` e `wrangler.jsonc`; non caricare segreti).
2. In [Cloudflare Dashboard](https://dash.cloudflare.com/), apri **Workers & Pages > Create application**, scegli GitHub e autorizza l'accesso al nuovo repository. Selezionalo.
3. Nome Worker: `calcolo-prezzi-lavoro` (deve coincidere con `wrangler.jsonc`). Root: `/`, branch: `main`, comando di build: lascia vuoto, comando di deploy: `npx wrangler deploy`. Se disponibile, disabilita i preview automatici per altri branch. Salva e pubblica.
4. Apri il Worker, vai in **Settings > Variables and Secrets** (variabili di runtime, non quelle di build) e aggiungi tre variabili di tipo **Secret**:

| Nome | Valore |
| --- | --- |
| `APP_USERNAME` | Username fisso scelto da te |
| `APP_PASSWORD` | Password fissa, lunga almeno 12 caratteri, preferibilmente casuale e unica |
| `SESSION_SECRET` | Stringa casuale di almeno 32 caratteri (diversa dalla password). Non serve ricordarla. |

Puoi generare `SESSION_SECRET` con un password manager, oppure con `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.

5. Salva e pubblica le modifiche. Apri il link HTTPS `workers.dev` mostrato da Cloudflare. Prima della configurazione dei segreti il sito restituisce un errore 503 e non espone il calcolatore.

Riferimenti ufficiali: https://developers.cloudflare.com/workers/ci-cd/builds/ e https://developers.cloudflare.com/workers/configuration/secrets/.

### Alternativa senza GitHub

Crea un Worker vuoto/Hello World nella dashboard, sostituisci tutto il suo codice con `src/index.js`, pubblica e aggiungi gli stessi tre Secret. Tutto il sito (HTML, CSS, JS e autenticazione) e' contenuto in quel singolo file. Anche in questo caso, conserva il sorgente in un repository privato per la manutenzione.

### Cambiare username o password

Modifica il relativo Secret nella dashboard, salva e pubblica. Il nuovo valore sostituisce quello precedente; anche le vecchie sessioni diventano invalide. Non inserire mai le credenziali in HTML, JavaScript lato client, GitHub o in file di configurazione versionati. Il segreto di sessione non viene inviato al browser.

## Cambiare le tariffe

All'inizio di `src/index.js`, modifica esclusivamente questo blocco (valori in euro, con punto come separatore decimale):

```js
export const TARIFFE = Object.freeze({
  euroPerKm: 1,
  quotaFissa: 10,
  unaPersona: 20,
  duePersone: 35,
});
```

Salva il file e pubblica nuovamente il Worker. Con GitHub collegato, un commit sul branch principale attiva il deploy automatico. La tariffa per due persone e' complessiva, non va moltiplicata per due. I km vengono utilizzati esattamente come inseriti, senza raddoppiare automaticamente la distanza. Eventuali nuovi valori saranno indicati automaticamente anche nella nota del risultato.

## Funzionamento

`totale = km * euroPerKm + quotaFissa + (ore + minuti/60) * tariffaOraria`

- La distanza puo' essere intera o decimale (fino a due cifre dopo virgola o punto).
- Selezione da 1 o 2 persone, predefinita a 1.
- Ore intere non negative e minuti interi da 0 a 59; e' possibile lasciare uno dei due campi vuoto, equivalente a zero.
- Il prezzo totale compare solo dopo Calcola, in euro con due decimali. Modificando qualsiasi campo, il risultato scompare immediatamente.
- Esempio: 25 km, 2 ore e 30 minuti: 85,00 EUR (1 persona), 122,50 EUR (2 persone).

## Sicurezza e limiti

Le credenziali sono controllate dal Worker, non dal browser. Cookie di sessione firmato HMAC-SHA-256 (12 ore), Secure, HttpOnly, SameSite=Strict. Login e logout con POST; nessuna cache, nessun caricamento di risorse esterne, Content Security Policy e protezioni anti-framing. Non serve un database. Il logout elimina il cookie locale; un eventuale cookie rubato resta valido fino a scadenza o modifica di una credenziale/segreto. Non viene implementato un contatore persistente dei tentativi di login: usa una password forte e valuta una regola di rate limiting Cloudflare per POST /login, se disponibile per il tuo dominio/piano. Condividere una singola credenziale non consente di distinguere gli utenti o revocare il singolo accesso. Il progetto non memorizza i preventivi.

## Test e sviluppo locale

Con Node.js 22 o superiore:

```sh
npm test
```

Per avviare in locale, copia `.dev.vars.example` in `.dev.vars`, imposta le tre credenziali locali, quindi esegui `npm run dev`. Wrangler richiede internet al primo avvio. Il cookie Secure e' pensato per HTTPS; per il collaudo del login usa localhost, oppure il Worker pubblicato via HTTPS. Per un deploy manuale da terminale, `npx wrangler login`, poi `npm run deploy` e configura i Secret dalla dashboard (oppure `npx wrangler secret put NOME_SECRET`).
