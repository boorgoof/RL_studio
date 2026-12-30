# Sicurezza di RL Studio

Il sito è statico. Qualunque valore consegnato al browser è pubblico. Il login usa esclusivamente il Project URL e la Publishable key di Supabase. Il segreto OAuth di Google va configurato direttamente nel provider Google su Supabase. Mantieni attiva la Row Level Security sulla tabella degli utenti. Vedi la [guida al cloud](docs/cloud.md).

## Prima di un commit

Dopo ogni clone esegui una volta `node scripts/install-hooks.cjs` con Node.js 22 o successivo. Il controllo locale usa le versioni dei file presenti nell’indice Git. Se trovi un file bloccato, togli il file dall’indice e correggilo. L’hook non sovrascrive hook già installati.

- `node scripts/check-secrets.cjs` controlla il contenuto del prossimo commit.
- `node scripts/check-secrets.cjs --history` controlla i file dei commit raggiungibili dai riferimenti Git locali.
- `node tests/security.cjs` verifica il controllo con dati fittizi.

Il controllo cerca nomi sensibili e formati comuni. Non riconosce ogni possibile segreto, dati personali, messaggi di commit o contenuti codificati. Rivedi sempre `git diff --cached`. Su GitHub verifica anche [Secret scanning e Push protection](https://docs.github.com/en/code-security/secret-scanning/introduction/about-push-protection). Il controllo nel workflow avviene dopo il push e può impedire il deploy, ma non il caricamento nella repository.

## Se una credenziale viene pubblicata

Revoca o ruota subito la credenziale presso il fornitore e controlla i log di utilizzo. Rimuovi il valore dai file e valuta la [pulizia della cronologia](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository). Un nuovo commit o una regola in .gitignore non eliminano le copie precedenti. Non includere mai credenziali in issue, screenshot o richieste di assistenza.
