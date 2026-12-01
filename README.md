# Calcolo prezzi lavoro

Versione 2 — sito statico responsive su GitHub Pages, senza Cloudflare, database o registrazione. Due account fissi.

## Prima pubblicazione

1. Apri **Settings > Secrets and variables > Actions > New repository secret** e crea quattro Secrets:

| Nome | Valore |
|---|---|
| APP_USERNAME_1 | Username del primo account |
| APP_PASSWORD_1 | Password del primo account |
| APP_USERNAME_2 | Username del secondo account (diverso dal primo) |
| APP_PASSWORD_2 | Password del secondo account |

Non inserire le credenziali direttamente nei sorgenti. Usa password dedicate, non riutilizzate da altri servizi.

2. Apri **Settings > Pages > Build and deployment > Source** e seleziona **GitHub Actions**. GitHub Pages richiede un piano compatibile con repository privati, ad esempio GitHub Pro. Se hai GitHub Free, un repository pubblico permette la pubblicazione, ma renderebbe pubblici anche i sorgenti del calcolatore: non cambiare visibilità senza accettare questa conseguenza.
3. Apri **Actions > Pubblica su GitHub Pages > Run workflow > Run workflow** (branch main).
4. Dopo la pubblicazione, trovi il link del sito in Settings > Pages, normalmente https://anima-95.github.io/calcolo-prezzi-lavoro/.

Ogni modifica al branch main pubblica automaticamente la nuova versione. Dopo aver modificato solo i Secrets, esegui manualmente il workflow per aggiornare il sito.

## Tariffe

Apri src/index.js e modifica il blocco TARIFFE all'inizio. Valori iniziali:

- euroPerKm: 1
- quotaFissa: 10
- unaPersona: 20
- duePersone: 35 (tariffa complessiva)

Formula: km * euroPerKm + quotaFissa + (ore + minuti / 60) * tariffa oraria. Nessun raddoppio automatico dei km. Modificando qualsiasi campo, il risultato scompare immediatamente. Esempio: 25 km, 2h30: 85,00 EUR con una persona, 122,50 EUR con due.

## Accesso

La Action genera una sola pagina HTML. Il calcolatore (markup e tariffe) viene cifrato per ciascuna coppia di credenziali. Il browser lo apre dopo il login. Le password non vengono pubblicate in chiaro; non si tratta di autenticazione server-side e il sito non protegge da tentativi offline di indovinare le credenziali. Utile per evitare accessi casuali, non per dati sensibili. Nessuna persistenza della sessione: ricaricando la pagina o premendo Esci occorre effettuare nuovamente il login. Un vecchio file statico già scaricato resta utilizzabile con le vecchie credenziali: cambiare le password aggiorna la versione online, non revoca eventuali copie precedenti. Il codice del calcolatore è visibile agli utenti con accesso al repository.

## Sviluppo

Node.js 22+; nessuna dipendenza npm. Esegui `npm test` per i test e `npm run build` con i quattro valori impostati come variabili d'ambiente (non usare credenziali reali per i test locali). Il risultato è in dist/index.html, ignorato da Git. In produzione viene pubblicata esclusivamente la cartella dist.
