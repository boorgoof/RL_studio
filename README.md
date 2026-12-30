# RL Studio

RL Studio è un editor visuale per progettare e capire gli ambienti di reinforcement learning. Permette di seguire un episodio dal reset all’ultimo step e di vedere come le azioni dell’agente cambiano lo stato dell’ambiente.

- **Episode** mostra il flusso tra ambiente e policy.
- **Reset e Step** descrivono variabili, dimensioni, formule e riferimenti al codice.
- **Example** affianca allo schema i valori di un episodio e i calcoli dell’algoritmo.
- **UML** mostra le classi e le loro relazioni.

## Per iniziare

Apri `index.html` nel browser, senza installare nulla. Scegli **FrozenLake** per seguire un episodio di Q-learning, esplora **Go2 Fall Recovery** per un esempio di robotica oppure crea un progetto da zero.

Come ospite, i progetti restano nel browser. Su un sito configurato per il cloud, **Sign in with Google** apre una libreria personale separata. Usa **Export** per salvarne una copia in JSON e **Import** per riaprirla o condividerla.

[Guida all’editor](docs/guide.md) · [Configurare Google e Supabase](docs/cloud.md)


## Prima di contribuire

Dopo un clone esegui `node scripts/install-hooks.cjs` per attivare il controllo delle credenziali prima del commit. Consulta le [indicazioni di sicurezza](SECURITY.md) prima di configurare il cloud.
