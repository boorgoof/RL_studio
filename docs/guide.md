# Guida a RL Studio

[Pagina principale](../README.md)

## Creare un progetto senza scrivere codice

1. In **My projects → New project** scegli **Blank project** oppure una copia indipendente di qualsiasi progetto salvato. Imposta il limite di step per l’ambiente attivo. Il reset è escluso.
2. Apri **Reset** o **Step** e scegli **Edit diagram → Add input**. Inserisci il nome, la descrizione e i dati da mostrare sulla freccia. Scegli **Inside the environment** per un parametro interno o **Outside the environment** per un ingresso esterno. Il collegamento è automatico.
3. Il pannello laterale si apre con **Edit diagram**. Trascina un ingresso nella lista per riordinarlo o spostarlo tra interno ed esterno. Selezionalo per mostrarlo, nasconderlo, modificarne l’aspetto o scegliere **Edit content**. Clicca sulla linea, sulla punta o sul testo di una freccia per cambiarne l’etichetta. In Step la modifica vale per tutti i passi dello stesso ambiente. Reset ha etichette separate. Puoi svuotare il campo e riaprirlo dalla linea. **Use automatic label** ripristina le etichette calcolate. In Episode le frecce sottili modificano i collegamenti corrispondenti nel dettaglio, quelle blu grandi aprono Reset o Step. Reset e Step hanno disposizioni separate. Gli step condividono la stessa disposizione. Lo schema usa colonne e collegamenti automatici.
4. In **Reset** e **Step** usa **Edit diagram → Observation and action format** per configurare il formato di azioni e osservazioni. Apri **Edit content** per trovare **Delete input**. In **Episode** usa **Notes** accanto alla legenda per scrivere, leggere e modificare le note.
5. Nei blocchi standard inserisci i dati nella tabella delle variabili. I campi seguono l’ordine del diagramma. Ogni blocco presenta prima lo scopo, poi le regole e i riferimenti al codice. **+ Add purpose** permette di aggiungere uno scopo quando manca. Per i dati di una singola esecuzione usa **Example**.
6. Da **Episode → New example** registra un episodio. La scheda **Example** è sempre disponibile, anche negli ambienti vuoti. Usa **New example** per registrare un episodio o **Import** per caricarlo da CSV o JSON. Titolo e algoritmo sono facoltativi. Dopo la creazione si apre Reset. Usa **Add step** per compilare le variabili dello schema con lo stesso editor della matita. Puoi salvare un esempio con il solo Reset. Ogni esempio ha una durata indipendente dal limite dello schema. Seleziona Reset per i valori iniziali o una riga per i dati successivi all’azione. La matita di ogni riga apre foto, osservazioni, valori e note. La matita accanto al titolo apre **Edit example** per cambiare titolo, algoritmo e motivo della fine. Qui trovi anche **Delete example**. I pulsanti numerati in alto cambiano la registrazione attiva. Le nuove registrazioni vengono aggiunte in fondo. Titolo, algoritmo e durata compaiono sotto il selettore.
7. In modalità ospite i progetti vengono salvati in questo browser. Se il sito offre **Sign in with Google**, puoi usare una libreria separata e ritrovarla su un altro dispositivo. Attendi **Saved to cloud** prima di chiudere la scheda. Usa **Export → JSON** per conservare o trasferire un progetto e **Import** per riaprirlo. Un JSON contiene dati e disposizione. L’editor non esegue codice importato.

## Più ambienti nello stesso progetto

Il logo apre la raccolta dei progetti. Clicca sul nome dell’ambiente per rinominarlo. Invio conferma, Esc annulla. La freccia accanto al nome apre il menu per cambiare, creare o duplicare un ambiente. I vecchi collegamenti vengono convertiti in copie locali e i dati precedenti sono conservati nel JSON sotto `beforeUnlink`.

## Schede

Clicca un riquadro per modificare le quantità e i valori. Step offre una regola di transizione facoltativa. Reward accetta un calcolo unico o termini pesati. Seleziona **2 cases** o **3 cases** nel calcolo per inserire una graffa e usa Tab per passare tra i segnaposto. Le espressioni sono testo. Negli altri blocchi le regole già presenti si aprono dal loro titolo, per esempio **Action mapping**. Le frecce cambiano l’ordine delle componenti. Salva per confermare.

Reset e Step si aprono alla larghezza della finestra. Scorri verticalmente per leggere tutti i dati. Usa **Adatta alla vista** per vedere lo schema intero e **↔** per tornare alla larghezza della finestra.

## Come leggere la reward

Nella scheda Reward puoi inserire una formula personalizzata oppure, quando il campo è vuoto, scegliere **Usa somma pesata con Δt**. In quest’ultimo caso il sito mostra una legenda e permette di provare il contributo di una riga con un valore ipotetico.

- **Rₜ** è la reward complessiva dello step.
- **rᵢ** è il termine della riga i, prima della ponderazione.
- **wᵢ** è il peso della stessa riga.
- **Δt** è la durata del passo di controllo. Viene letta da Physics dt e Decimation nella transizione, oppure dalla frequenza Controllo in Hz. In assenza di questi dati resta simbolica.

Per Go2, Δt vale 0,02 s. Se standing vale 1 e il suo peso è 2, il contributo alla reward è 0,04. Il simulatore non viene eseguito.

## Dall’episodio allo step

1. In **I miei progetti** scegli **Nuovo progetto**, apri un ambiente esistente o importa un JSON. Il menu con i tre puntini consente di rinominare, duplicare, esportare o eliminare un progetto.
2. **Episodio** mostra il limite configurato. Per Go2 sono 300 step al massimo (6 secondi a 50 Hz), escluso il reset. Scrivi il numero nella barra Step e premi Invio oppure clicca Step. L’intervallo centrale seleziona il campo numerico. Usa le frecce per il passo precedente o successivo. In **Manage steps** usa **Add step** e poi **Save limit** per aggiungere un passo. Per cancellare uno step inserisci il numero e premi **Delete step**. Usa **Select a range** per eliminarne più di uno. Gli step successivi scalano con le loro note. **Undo** ripristina lo step eliminato. Ridurre il limite nasconde i passi successivi senza cancellarli. In **Example** apri la matita della riga e scegli **Delete step** per modificare solo la registrazione.
3. Clicca la freccia **reset** per definire condizioni iniziali, parametri, dataset, simulatore, stato iniziale, observation e info.
4. Clicca una freccia **step**. L’azione gialla entra nell’ambiente viola. Il riquadro blu descrive come cambia lo stato tra i due riquadri verdi. In basso trovi observation, reward, condizioni di fine episodio e info.
5. Clicca sui riquadri per compilare variabili, descrizioni e formule. Le dimensioni di observation e action sono la somma delle dimensioni delle componenti. Il simbolo π apre la policy. I cerchi verdi dell’episodio aprono gli stati.
6. Apri un simbolo in **Episode** o un blocco in **Step**. Per i dati ripetuti scegli **All steps** per aggiornare i passaggi che usano i valori comuni oppure **Only Step N** per modificare un singolo passaggio. Con **Step range** scegli il primo e l’ultimo step inclusi. Il blocco viene copiato nell’intervallo come modifica locale. Per State, **Use the same state before and after the step** applica la stessa definizione ai due lati. Disattivandolo modifichi solo il lato selezionato. Il pulsante di salvataggio indica gli stati coinvolti. Lo stato finale di uno step è sempre quello iniziale del successivo. Su un intervallo da 2 a 4, entrambi i lati comprendono s₁ fino a s₄, solo gli ingressi s₁ fino a s₃, solo le uscite s₂ fino a s₄. I valori registrati in Example rimangono indipendenti. Puoi annullare l’intera operazione con **Undo**. Per eliminare un input apri **Edit content → Delete input** e conferma. **Undo** ripristina il blocco e la freccia.
7. Trascina lo sfondo per spostarti. Per lo zoom usa la rotella in Episodio, Ctrl + rotella in Reset e Step, oppure due dita o i controlli in basso. Esc torna all’episodio e poi ai progetti.

**Esporta** salva il progetto in JSON o lo schema corrente in PNG. Il salvataggio automatico da ospite usa localStorage nel browser corrente. Se sposti i file, cambi browser o cancelli i dati del sito potresti perdere l’accesso ai progetti locali. Conserva una copia JSON.

Il menu del progetto permette di aprire anche gli **schemi liberi separati** della prima versione. Al primo accesso la vista episodio recupera i blocchi principali preesistenti. Le modifiche successive ai due editor sono indipendenti.

## Esempio

Nel progetto **Go2 Fall Recovery**, apri il menu accanto al nome dell’ambiente. Ogni configurazione è una copia modificabile e indipendente. In **Episode → Notes** trovi lo scopo del task e i riferimenti al codice.

| Ambiente | Reset | Durante lo step |
| --- | --- | --- |
| Go2GetupCfg | Posa a terra o caduta casuale | Training PPO. Priv e Sym differiscono per gli input del critico. |
| Go2GetupDRCfg | Aggiunge attrito, massa, coppia e ritardo casuali | I giunti ricevono un comando ritardato di 0–3 passi. |
| Go2GetupDRGentleCfg | Come DR | Pesi delle penalità di velocità e impatto moltiplicati per 10. |
| Go2GetupEvalCfg | Il valutatore scrive le pose dopo il reset | 300 passi a pesi fissi. La reward viene calcolata e scartata. |

La [registrazione dei task](https://github.com/boorgoof/go2_fall_recovery/blob/9fae27a/getup/__init__.py) associa una configurazione a ogni task prima di creare l’ambiente. Stand e Settle servono alla preparazione dei dati. Play è una modalità di esecuzione. In **Edit diagram → Observation and action format → Policy feedback** puoi scegliere se il diagramma mostra il feedback di training. Questa opzione modifica la rappresentazione, senza avviare Isaac Lab.

Lo schema di Go2 riassume la configurazione di training `Getup-Go2-Priv` con `Go2GetupCfg` della [revisione 9fae27a](https://github.com/boorgoof/go2_fall_recovery/tree/9fae27a). Si basa su `getup/env_cfg.py`, `getup/mdp.py`, `getup/agent_cfg.py` e `configs/task.yaml`. La tabella Stato descrive 37 componenti fisiche, con un quaternione Q per la base e q per le posizioni dei giunti. Le 42 componenti di Observation sono quelle osservate dall’attore. Il critic privilegiato riceve altri segnali. Le formule sono annotazioni modificabili e non eseguono calcoli o simulazioni.

## Dal diagramma al codice

Usa i riferimenti nelle singole schede per documentare il codice. Nel progetto di esempio apri **Episode → Notes** per seguire il ciclo di controllo.

Nel repository Go2, getup/__init__.py registra i task Gymnasium. getup/env_cfg.py definisce i manager e getup/mdp.py contiene i termini specifici del compito. Il ciclo di simulazione appartiene a Isaac Lab, in manager_based_rl_env.py. Per capire come si valuta un episodio confronta configs/task.yaml, getup/success.py ed evaluation/evaluate.py.

## Come collegare una variabile al codice

Apri **Add variable source** sotto la variabile. Se il collegamento è presente clicca sul tipo per modificarlo. **Unspecified** lo rimuove al salvataggio.

- **Instance attribute** per un valore conservato su un oggetto, come `FrozenLake` e `self.cell`. **Property** per una proprietà esposta da una classe, come `BaseArticulationData.joint_pos`.
- **Function result** o **Method result** per un valore calcolato. Indica il modulo o la classe e la chiamata. **Local variable** per un nome interno a una funzione.
- **Argument** per un valore passato dal chiamante. **Config attribute** per un campo di configurazione. **External parameter** per un valore letto da un file esterno, indicando file e chiave.
- **Constant** per un valore definito nel codice. **Dataset field** per un campo letto da un dataset.

Se più funzioni collaborano, inserisci quella principale in **Function or method**. In **Code and data sources** aggiungi una riga per ciascuna funzione coinvolta, nell’ordine di chiamata. Specifica il suo compito in **Purpose**. Per una funzione che calcola un singolo termine di reward usa direttamente l’origine della riga.

## Provenienza e UML

Ogni scheda permette di annotare chi produce il dato, come è rappresentato e dove si trova nel codice. In Go2 la posa articolare di riferimento q₀ si legge in results/env/standing_reference.json insieme all’ordine dei giunti. Il valore joint_pos di una posa nel dataset è invece una misura della configurazione caduta.

Apri la pagina UML per gestire più diagrammi per ambiente. Seleziona un elemento per modificarlo. Il riferimento indica il nodo superiore e la relazione si legge dal basso verso l’alto. Il diagramma è una documentazione manuale inclusa nel JSON, con un riferimento per elemento.

## Policy nello Step

La scheda Policy precede Action e mostra la decisione relativa all’osservazione precedente. Clicca sulla scheda o su π in Episode per modificarla. La freccia rossa indica il feedback per l’apprendimento. L’attore Go2 riceve solo l’osservazione.

## FrozenLake 4×4

Apri **FrozenLake 4×4 — 14 algorithms** in My projects. Nei blocchi operativi la sezione **Function** indica metodo, file sorgente e risultati. In **Example** seleziona una riga della timeline. Con la matita scegli **Environment view** per quel solo passaggio. **None** rimuove la vista, **Image** carica una foto e **Grid** mostra una griglia modificabile. Per le griglie generiche separa le celle con spazi e le righe con un invio. Puoi usare numeri o etichette. **Edit grid** apre direttamente la modifica. La casella evidenziata dipende da State. Il ghiaccio è scivoloso: ogni mossa segue la direzione scelta o una delle due perpendicolari, con probabilità ⅓ ciascuna, e l’episodio dura al massimo 100 mosse. Ogni pulsante numerato in Example è un algoritmo, da Value iteration a REINFORCE. Apri **Calculation** in una riga per vedere le sostituzioni numeriche. I dati sono modificabili. La vista Episode mantiene lo schema generale anche quando è presente un esempio.

In **Episode timeline** ogni voce di **Other info** ha una colonna dedicata. Scorri orizzontalmente per consultarle mantenendo visibile lo step. Nel diagramma sottostante puoi confrontare fino a cinque passaggi affiancati. Le frecce e il selettore cambiano il passaggio attivo. **Show values** alterna valori registrati e simboli. Le frecce si adattano alle variabili. Il ramo verde mostra le osservazioni, quello rosso reward, T, tr e informazioni aggiuntive. Seleziona un valore per evidenziare la riga dello step senza spostare la pagina. La matita modifica solo i dati dell’esempio. T e tr indicano terminazione e troncatura (1 vero, 0 falso). Il trattino indica un dato assente.

## Valori e importazione di episodi

La tabella legge nomi, simboli, descrizioni e dimensioni dal blocco corrispondente dello schema, inclusi i blocchi personalizzati. I valori registrati sono collegati per categoria, nome della variabile e ordine degli eventuali omonimi. Se rinomini una variabile dopo la registrazione, ripristina il nome precedente per rivedere il valore. La somma delle ricompense non è scontata. Un trattino indica che manca almeno una ricompensa numerica.

Scegli **Import** accanto a **New example**. Con **Download CSV template** scarichi il modello del tuo ambiente. Seleziona un file CSV o JSON e conferma con **Import**. La prima riga dati è il Reset, con lo stato iniziale e senza azione o reward. Nelle righe successive specifica action. Sono facoltativi state (lo stato dopo l’azione), reward, observation, note e le colonne delle variabili come obs.cell e action.direction. Per aggiungere misure per azione usa **Extra quantities → Add quantity** oppure importa colonne come **measure.Velocità (m/s)** e **measure.Errore (rad)**, vuote al Reset. Nel CSV racchiudi i vettori che contengono virgole tra virgolette. Il JSON accetta una lista di oggetti con gli stessi nomi di colonna e può includere vettori. Sono supportati fino a 500 step più il Reset.

Prova [FrozenLake-fall.csv](../examples/FrozenLake-fall.csv) in FrozenLake. Gli esempi integrati mostrano 14 algoritmi sulla stessa mappa. Usa **Export** per conservare tutto il progetto, comprese le foto. Lo spazio locale dipende dal browser.

### Quantità nella timeline

La timeline mostra le colonne con almeno un valore, compreso zero. Le formule senza valore restano disponibili nell’editor. Osservazione e stato descrivono il risultato dell’azione della stessa riga.

Apri **Add step** o la matita di una riga. Dopo il calcolo dell’algoritmo trovi **Extra quantities → Add quantity**. Inserisci il nome, la formula facoltativa e il valore. Dopo il salvataggio, riusa lo stesso nome negli altri step per compilare la stessa colonna. La matita nelle intestazioni delle misure importate permette di rinominarle o eliminarle.

Per ogni quantità puoi inserire una formula facoltativa sopra il valore. Gli strumenti matematici si aprono quando selezioni un campo. Inserisci il risultato a mano. Per eliminare la formula svuota il campo e salva.

### Valori, vettori e formule

Apri un blocco di Reset o Step. **Block value** contiene un valore per il blocco intero. Ogni variabile ha un proprio **Value** separato dalla dimensione o dal peso della reward. I valori dello schema e quelli di un esempio sono indipendenti.

In **Example** apri la matita della riga. Clicca un valore per inserire un vettore, una matrice, un tensore o una forma. Scrivi la formula in **Formula (optional)**. Nelle formule trovi anche argmax, sommatoria, aggiornamento Q e gradiente. I modelli inseriscono testo modificabile nel punto in cui si trova il cursore. Non eseguono calcoli né verificano le dimensioni.

Per inserire pedici o apici seleziona il testo e premi **x₂** o **x²**. **Indices** offre singoli caratteri. Le radici, le frazioni e le funzioni avvolgono il testo selezionato. Con **Tab** puoi passare al segnaposto □ successivo. **RL** raccoglie formule come argmax e aggiornamento Q.

### Importare Reset e Step

Apri **Reset** o **Step** e premi **Import** in alto, accanto a **Export**. Puoi importare due tipi di file.

- **Un progetto RL Studio in JSON**. Copia Reset, Step o entrambi dall’ambiente che scegli, con gli input aggiuntivi e le etichette.
- **Un file di blocchi in JSON o CSV**. Parti dal template [CSV](../templates/reset-step-template.csv) o [JSON](../templates/reset-step-template.json), compilato con l’esempio CartPole, oppure scarica i blocchi dell’ambiente con **Current blocks**. Modifica il file e importalo. I blocchi e i campi assenti restano invariati. Se elenchi le variabili di un blocco, la lista sostituisce quella attuale.

Nel CSV ogni riga è una variabile. La colonna section vale reset o step. La colonna block indica il blocco, per esempio state, observation, action, reward o end. Una riga senza name descrive il blocco intero. Per le reward il peso va in weight. Il JSON conserva anche funzioni, file e riferimenti al codice.

Prima di confermare, la finestra indica se verranno sostituite modifiche a singoli step. Gli esempi registrati non cambiano. **Undo** annulla l’importazione.

### Diagrammi UML

Trascina un box per spostarlo: le frecce lo seguono e la posizione viene salvata. **Arrange automatically** ripristina la disposizione automatica. Trascina lo sfondo per spostare il diagramma e usa la rotella, o due dita, per ingrandirlo, come in Episode. **Fit to view** lo mostra intero.

In **New diagram → Start from** trovi schemi pronti per Gymnasium (ambiente e wrapper), MuJoCo (ambiente Gymnasium e API Python) e Isaac Lab (manager-based, configurazione e direct). Il colore rosa e le etichette **your class**, **your config** e **your function** indicano ciò che scrivi tu. Gli altri elementi appartengono al framework. **How to read** apre un pannello che spiega chi chiama i metodi e in quale ordine. Ogni schema è modificabile. I nomi dei metodi possono cambiare tra versioni, quindi confrontali con quella che usi.

In **UML**, scegli **New diagram** per iniziare un disegno vuoto o **Import diagram** per aggiungere un file locale fino a 3 MB. Ogni importazione crea un diagramma separato. L’elenco mostra tutti i diagrammi dell’ambiente. La selezione resta salvata alla riapertura. Con la matita accanto al titolo puoi rinominare il diagramma.

- PNG, JPEG e WebP vengono visualizzati come immagini ingrandibili.
- [CSV](../templates/uml-template.csv) e [JSON](../templates/uml-template.json) creano un diagramma modificabile. Usa nomi univoci nel file. Il campo facoltativo parent indica il nome del genitore nello stesso file. Puoi importare fino a 500 elementi alla volta.

Le immagini e le classi di tutti i diagrammi sono incluse nel JSON del progetto. Il numero di immagini dipende dallo spazio disponibile nel browser e, per gli account, dal limite della [libreria cloud](cloud.md).

### Calcoli guidati negli esempi

In **New example** o **Edit example** scegli l’algoritmo. L’editor di ogni step propone la formula e i parametri. I suggerimenti grigi sono esempi di formato. I valori vengono calcolati solo dai dati inseriti. In **Episode timeline → Calculation** apri il risultato per vedere le sostituzioni numeriche. La freccia blu dello step seleziona la riga della timeline e mostra la vista dell’ambiente.

- Q-learning, SARSA ed Expected SARSA supportano la selezione ε-greedy. Gli indici partono da 0. Con reward 1, α 0.1, γ 0.9, Q iniziale 0.2 e valori successivi [0.2, 0.6], Q-learning produce target 1.54, errore 1.34 e Q aggiornato 0.334.
- Per TD(0), TD(λ) e i metodi semi-gradient usa i valori, le tracce o i pesi precedenti. I vettori sono liste JSON. TD(λ) usa tracce accumulative.
- Per Monte Carlo e REINFORCE segna la transizione terminale. Le reward registrate fino a quel punto determinano il ritorno. Puoi anche inserire G del passo successivo. Per First-visit ed Exploring Starts indica le visite ripetute. REINFORCE usa softmax lineare con una riga di pesi per azione.
- Per Value iteration e Policy iteration un passo calcola un aggiornamento di Bellman di un singolo stato. Inserisci per ogni azione una lista di triple [probabilità, reward, V successivo]. Per un esito terminale usa V successivo pari a 0.
- Ogni aggiornamento è locale. Inserisci le stime precedenti, le feature e i parametri del modello. α, γ e λ sono suggeriti dal passo precedente. **Other algorithm** conserva le quantità e formule manuali.

Verifica dei calcoli con `node tests/learning.cjs`.
