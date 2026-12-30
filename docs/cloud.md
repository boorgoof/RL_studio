# Attivare Google e Supabase in RL Studio

RL Studio funziona subito come ospite e la [versione online](https://boorgoof.github.io/RL_studio/) non offre account. Questa guida serve a chi vuole attivare il cloud nella **propria copia**, con un proprio progetto Supabase. Negli esempi sostituisci `boorgoof` con il tuo nome utente GitHub.

## 1. Crea il database

1. Crea un progetto nel [pannello Supabase](https://supabase.com/dashboard). Scegli la regione e conserva la password del database in un gestore di password.
2. In **SQL Editor → New query** incolla il contenuto di [supabase/schema.sql](../supabase/schema.sql) e premi **Run**.
3. Controlla in **Table Editor** che esista `public.rl_workspaces` con **RLS enabled**. La regola `workspace_owner` confronta l’ID dell’utente autenticato con il proprietario della riga. L’app usa la Data API di Supabase per questa tabella. Non disabilitare RLS.
4. In **Connect** o **Settings → API Keys** copia **Project URL** e **Publishable key** (inizia con `sb_publishable_`).

## 2. Autorizza gli indirizzi del sito

In Supabase apri **Authentication → URL Configuration**. Imposta come **Site URL** l’indirizzo pubblico effettivo. Per esempio, con GitHub Pages senza dominio personalizzato, l’indirizzo previsto è `https://boorgoof.github.io/RL_studio/`.

In **Redirect URLs** aggiungi gli indirizzi che userai, rispettando maiuscole e barra finale.

- `https://boorgoof.github.io/RL_studio/`
- `http://localhost:8000/` per le prove locali

Se apri il sito con `index.html` esplicito, aggiungi anche l’indirizzo completo che finisce in `/index.html`. Evita caratteri jolly in produzione. Rimuovi gli indirizzi di test quando non servono più.

## 3. Collega Google

1. In Supabase, in **Authentication → Providers** o **Sign In / Providers**, scegli **Google**. Copia il **Callback URL** mostrato dal pannello. Normalmente è `https://<project-ref>.supabase.co/auth/v1/callback`.
2. Nella [console Google Cloud](https://console.cloud.google.com/auth/overview) crea o seleziona un progetto. In **Google Auth Platform** configura nome dell’app, email di supporto e pubblico. Per utenti esterni scegli **External**. Se sei in modalità **Testing**, aggiungi gli account di prova a **Audience**.
3. In **Data Access** richiedi solo i dati base del login (`openid`, email e profilo). In **Clients → Create client** scegli **Web application**.
4. In **Authorized JavaScript origins** inserisci `https://boorgoof.github.io` e, per i test, `http://localhost:8000`. Qui Google chiede solo l’origine.
5. In **Authorized redirect URIs** incolla il **Callback URL di Supabase** del punto 1. È diverso dal link a RL Studio.
6. Copia il **Client ID** e il **Client secret** di Google nella configurazione **Google** di Supabase. Abilita il provider e salva. Lascia disattivati i metodi di accesso che non intendi offrire.

## 4. Configurazione pubblica del sito

Lascia vuoto [src/core/cloud-config.js](../src/core/cloud-config.js). La build genera la configurazione solo in `public/`. Gli unici dati ammessi sono il Project URL (senza barra finale) e la Publishable key. **Entrambi saranno leggibili nel browser.** La protezione dei dati degli utenti dipende dalle regole RLS del punto 1.

| Dato | Dove va |
| --- | --- |
| Project URL e chiave `sb_publishable_…` | Variabili pubbliche della build, oppure `.env.local` per i test |
| Client ID e Client secret di Google | Pannello Supabase, provider Google |
| Password del database | Gestore di password personale |
| Chiave `sb_secret_…` o `service_role` | Non serve a RL Studio. Non usarla nell’app o nella build. |

Il client ufficiale Supabase JS 2.121.0 è incluso in `assets/supabase.js` con la [licenza](../assets/supabase-license.txt). La build verifica che corrisponda al pacchetto npm.

### GitHub Pages

1. Nella repository scegli **Settings → Secrets and variables → Actions → Variables**. Con **New repository variable** crea `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY` usando i due dati pubblici. Non inserire altri valori. Lasciandoli entrambi vuoti si ottiene il solo accesso ospite.
2. In **Settings → Pages → Source** scegli **GitHub Actions**. La pubblicazione dalla radice del ramo non genera la configurazione e non applica la selezione dei file.
3. Dopo aver inviato le modifiche a GitHub e completato le prove locali, apri **Actions → Publish RL Studio → Run workflow** sul ramo `main`. Il [workflow](../.github/workflows/pages.yml) esegue i controlli e pubblica soltanto `public/`. Ripeti la pubblicazione dopo un cambio delle variabili.

## 5. Verifica prima di pubblicare

Usa Node.js 22 o successivo. Dalla radice del progetto crea una copia di [.env.example](../.env.example) con il comando seguente. Il file locale è ignorato da Git.

```bash
cp -n .env.example .env.local
```

Inserisci in `.env.local` solo i due dati pubblici del punto 4. Per preparare e servire esclusivamente il sito usa questi comandi.

```bash
node scripts/build.cjs --local
python3 -m http.server 8000 --bind 127.0.0.1 --directory public
```

La build richiede che `public/` non esista già. Se l’hai già generata, spostala fuori dalla cartella prima di ripetere il comando. Non servire la radice della repository, che contiene anche i file locali.

1. Apri [localhost:8000](http://localhost:8000/) e crea un progetto ospite. Il login è disponibile solo con configurazione valida e su HTTPS o localhost. Aprendo il file direttamente si usa la modalità ospite.
2. Premi **Sign in with Google** e completa il login nella stessa scheda. Sul primo accesso troverai Go2 e FrozenLake in una libreria separata.
3. Crea un progetto e attendi **Saved to cloud**. Ricarica la pagina e controlla che il progetto sia presente. Prova lo stesso account su un altro dispositivo.
4. Premi **Sign out**. Verifica che il progetto ospite sia ancora lì. Prova con un secondo account e verifica che non veda i progetti del primo.
5. Per trasferire un progetto ospite usa **Export** da ospite, accedi e usa **Import** nella home. L’accesso non carica automaticamente i progetti locali.
6. Pubblica i file sul ramo scelto per Pages. Ripeti il test all’indirizzo pubblico. Prima di aprire il servizio a tutti, configura in Google la pubblicazione dell’app, verifica i requisiti di consenso e fornisci un’informativa sul trattamento dei dati. Su GitHub Pages i siti dello stesso proprietario condividono l’origine del browser. Per una separazione maggiore usa un dominio dedicato.

## Salvataggi e recupero

- **Ospite**. I dati restano nel localStorage del browser per quell’origine. Un altro computer o dominio avrà una libreria diversa.
- **Account**. Una riga per utente contiene la libreria completa, incluse immagini e diagrammi. Il limite configurato è 5 MiB di JSON per libreria. La disponibilità di spazio nella scheda può imporre un limite inferiore. Ogni modifica sincronizzata riscrive l’intera libreria. Per progetti pesanti conviene separare le immagini in futuro.
- **Sessione**. Le credenziali di sessione e le modifiche in attesa sono in sessionStorage. Usa **Sign out** prima di lasciare un computer condiviso. Dopo la chiusura della scheda può essere necessario accedere di nuovo.
- **Più dispositivi**. La libreria viene caricata all’accesso o al ricaricamento. Manca la collaborazione in tempo reale. In caso di conflitto, esporta i progetti modificati, scegli **Load cloud copy** e reimporta le copie da conservare.
- **Errore di rete**. Tieni aperta la scheda, torna in **My projects** e premi **Retry**. Se il caricamento iniziale fallisce, RL Studio blocca i salvataggi cloud per proteggere la libreria remota. Conserva copie JSON dei progetti importanti.
- **Privacy**. La policy RLS separa gli account dell’app. Chi amministra il database può accedere ai dati. Eliminando l’utente da Supabase Auth si elimina anche la sua riga per effetto di `on delete cascade`.

## Documentazione ufficiale

[Accesso Google con Supabase](https://supabase.com/docs/guides/auth/social-login/auth-google) · [Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls) · [Chiavi API](https://supabase.com/docs/guides/api/api-keys) · [Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
