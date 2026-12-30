# RL Studio

RL Studio è un editor visuale per progettare e capire gli ambienti di reinforcement learning. Permette di seguire un episodio dal reset all’ultimo step e di vedere come le azioni dell’agente cambiano lo stato dell’ambiente.

- **Episode** mostra il flusso tra ambiente e policy.
- **Reset e Step** descrivono variabili, dimensioni, formule e riferimenti al codice.
- **Example** affianca allo schema i valori di un episodio e i calcoli dell’algoritmo.
- **UML** mostra le classi e le loro relazioni.

## Per iniziare

Usa la [versione online](https://boorgoof.github.io/RL_studio/), senza account. Oppure installa la tua copia:

```bash
git clone https://github.com/boorgoof/RL_studio.git
```

Apri `index.html` nel browser: non serve altro. Scegli **FrozenLake** per seguire un episodio di Q-learning, esplora **Go2 Fall Recovery** per un esempio di robotica oppure crea un progetto da zero.

I progetti restano nel tuo browser. Usa **Export** per salvarne una copia in JSON e **Import** per riaprirla su un altro dispositivo o condividerla.

## Cloud facoltativo

La versione online non offre account. Nella tua copia puoi attivare il login Google e la sincronizzazione tra dispositivi con un tuo progetto Supabase, seguendo la [guida al cloud](docs/cloud.md). Se apri quella copia ad altre persone, la gestione dei loro dati è a tuo carico.

[Guida all’editor](docs/guide.md)

## Prima di contribuire

Dopo un clone esegui `node scripts/install-hooks.cjs` per attivare il controllo delle credenziali prima del commit. Consulta le [indicazioni di sicurezza](SECURITY.md) prima di configurare il cloud.

## Licenza

Puoi usare, modificare e ridistribuire RL Studio secondo la [licenza MIT](LICENSE). I componenti di terze parti in `assets/` mantengono le proprie licenze.
