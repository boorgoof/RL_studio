const frozenPythonProject =
{
  "name": "FrozenLake 4×4 — Python Q-learning",
  "active": "lakepython",
  "environments": [
    {
      "id": "lakepython",
      "name": "FrozenLake 4×4",
      "links": {},
      "episode": {
        "stateSourceVersion": 1,
        "bindingVersion": 1,
        "steps": 20,
        "limitSet": true,
        "fields": {
          "reset": {
            "id": "flreset",
            "type": "reset",
            "x": 0,
            "y": 0,
            "name": "Reset configuration",
            "desc": "La partenza è sempre S.",
            "rows": [
              [
                "cell",
                "0",
                "Indice iniziale in alto a sinistra.",
                "s₀",
                "1",
                "",
                ""
              ],
              [
                "elapsed",
                "0",
                "Azioni eseguite al reset.",
                "t₀",
                "1",
                "",
                ""
              ]
            ],
            "formula": "",
            "explanation": "",
            "sources": [],
            "bindings": [
              [
                "attribute",
                "FrozenLake",
                "self.cell"
              ],
              [
                "attribute",
                "FrozenLake",
                "self.elapsed"
              ]
            ]
          },
          "params": {
            "id": "flparams",
            "type": "custom",
            "x": 0,
            "y": 0,
            "name": "Parameters",
            "desc": "Una mossa corrisponde a un passo.",
            "rows": [
              [
                "LIMIT",
                "20",
                "Numero massimo di azioni per episodio.",
                "T",
                "1",
                "",
                ""
              ]
            ],
            "formula": "",
            "explanation": "",
            "sources": [
              [
                "Parametro",
                "solve.py / LIMIT",
                "Controllato da FrozenLake.ending()."
              ]
            ],
            "bindings": [
              [
                "constant",
                "solve.py",
                "LIMIT"
              ]
            ]
          },
          "dataset": {
            "id": "fldataset",
            "type": "custom",
            "x": 0,
            "y": 0,
            "name": "Map",
            "desc": "S partenza, F ghiaccio, H buca, G traguardo.",
            "rows": [
              [
                "GRID",
                "SFFF\nFHFH\nFFFH\nHFFG",
                "Quattro righe. Le celle sono numerate per riga da 0 a 15.",
                "M",
                "16",
                "",
                ""
              ]
            ],
            "formula": "",
            "explanation": "",
            "sources": [
              [
                "Dato",
                "solve.py / GRID",
                "Mappa costante 4 × 4."
              ]
            ],
            "bindings": [
              [
                "constant",
                "solve.py",
                "GRID"
              ]
            ]
          },
          "simulator": {
            "id": "flsimulator",
            "type": "step",
            "x": 0,
            "y": 0,
            "name": "Reset",
            "desc": "Riporta il giocatore alla partenza e azzera il contatore. La tabella Q dell’agente sopravvive al reset.",
            "rows": [
              [
                "finished",
                "False",
                "Consente una nuova azione.",
                "d₀",
                "1",
                "",
                ""
              ]
            ],
            "formula": "",
            "explanation": "",
            "sources": [],
            "implementation": {
              "call": "FrozenLake.reset()",
              "file": "solve.py",
              "result": "obs, info"
            },
            "bindings": [
              [
                "attribute",
                "FrozenLake",
                "self.finished"
              ]
            ]
          },
          "state": {
            "id": "flstate",
            "type": "custom",
            "x": 0,
            "y": 0,
            "name": "Stato",
            "desc": "La posizione determina la dinamica. Il contatore serve solo per il limite di tempo.",
            "rows": [
              [
                "cell",
                "0 … 15",
                "Indice intero della casella corrente.",
                "sₜ",
                "1",
                "",
                ""
              ],
              [
                "elapsed",
                "0 … 20",
                "Azioni già eseguite, incluse quelle contro un bordo.",
                "t",
                "1",
                "",
                ""
              ]
            ],
            "formula": "",
            "explanation": "",
            "sources": [],
            "bindings": [
              [
                "attribute",
                "FrozenLake",
                "self.cell"
              ],
              [
                "attribute",
                "FrozenLake",
                "self.elapsed"
              ]
            ]
          },
          "obs": {
            "id": "flobs",
            "type": "obs",
            "x": 0,
            "y": 0,
            "name": "Observation",
            "desc": "L’agente riceve solo l’indice della casella.",
            "rows": [
              [
                "obs",
                "1",
                "Un intero tra 0 e 15 usato come indice della riga di Q.",
                "oₜ",
                "",
                "",
                "",
                "0 … 15"
              ]
            ],
            "formula": "",
            "explanation": "",
            "sources": [],
            "implementation": {
              "call": "FrozenLake.observe()",
              "file": "solve.py",
              "result": "cell"
            },
            "bindings": [
              [
                "method",
                "FrozenLake",
                "self.observe()"
              ]
            ]
          },
          "policy": {
            "id": "flpolicy",
            "type": "policy",
            "x": 0,
            "y": 0,
            "name": "Policy",
            "desc": "Durante il training esplora con probabilità ε. Altrimenti sceglie un massimo di Q, risolvendo le parità a caso. In valutazione sceglie il primo massimo.",
            "rows": [
              [
                "q",
                "16 × 4",
                "Un valore per ogni coppia casella e direzione. Inizialmente tutti zero.",
                "Q",
                "64",
                "",
                ""
              ],
              [
                "EPSILON",
                "0.3",
                "Probabilità di azione uniforme in addestramento.",
                "ε",
                "1",
                "",
                ""
              ],
              [
                "ALPHA",
                "0.5",
                "Frazione dell’errore applicata all’aggiornamento.",
                "α",
                "1",
                "",
                ""
              ],
              [
                "GAMMA",
                "0.9",
                "Sconto sui ritorni futuri.",
                "γ",
                "1",
                "",
                ""
              ]
            ],
            "formula": "Q(s,a) ← Q(s,a) + α [y − Q(s,a)]",
            "explanation": "y = r se si raggiunge H o G. Altrimenti y = r + γ maxₐ Q(s′,a), anche al limite di tempo.",
            "sources": [
              [
                "Metodo",
                "solve.py / Agent.update()",
                "Aggiorna solo la coppia appena visitata."
              ]
            ],
            "implementation": {
              "call": "Agent.choose(obs, training)",
              "file": "solve.py",
              "result": "action"
            },
            "feedback": "La reward e la nuova osservazione determinano il target y. Il primo arrivo aumenta il valore dell’ultima azione. Nelle visite successive il valore si propaga verso la partenza. In valutazione Q resta fissa.",
            "bindings": [
              [
                "attribute",
                "Agent",
                "self.q"
              ],
              [
                "constant",
                "solve.py",
                "EPSILON"
              ],
              [
                "constant",
                "solve.py",
                "ALPHA"
              ],
              [
                "constant",
                "solve.py",
                "GAMMA"
              ]
            ]
          },
          "action": {
            "id": "flaction",
            "type": "action",
            "x": 0,
            "y": 0,
            "name": "Azione",
            "desc": "Una sola direzione per passo. Nessuno slittamento.",
            "rows": [
              [
                "action",
                "1",
                "0 sinistra, 1 giù, 2 destra, 3 su.",
                "aₜ",
                "",
                "",
                "",
                "{0, 1, 2, 3}"
              ]
            ],
            "formula": "",
            "explanation": "",
            "sources": [
              [
                "Dato",
                "solve.py / ACTIONS",
                "Ordine delle colonne di Q."
              ]
            ],
            "bindings": [
              [
                "argument",
                "FrozenLake.step",
                "action"
              ]
            ]
          },
          "transition": {
            "id": "frozenPython",
            "type": "step",
            "x": 0,
            "y": 0,
            "name": "Step",
            "desc": "Decodifica cell con divmod(cell, 4), applica la direzione e incrementa elapsed. Se la destinazione è fuori mappa la posizione resta invariata.",
            "rows": [
              [
                "row, col",
                "0 … 3",
                "Riga e colonna prima della mossa.",
                "(i, j)",
                "2",
                "",
                ""
              ],
              [
                "dr, dc",
                "DELTAS[action]",
                "Spostamento selezionato dal codice dell’azione.",
                "Δ",
                "2",
                "",
                ""
              ]
            ],
            "formula": "s′ = 4(i + Δi) + j + Δj",
            "explanation": "La formula vale dentro i bordi. Fuori dai bordi s′ = s.",
            "sources": [
              [
                "Dato",
                "solve.py / DELTAS",
                "((0, -1), (1, 0), (0, 1), (-1, 0))"
              ]
            ],
            "implementation": {
              "call": "FrozenLake.step(action)",
              "file": "solve.py",
              "result": "obs, reward, terminated, truncated, info"
            },
            "bindings": [
              [
                "local",
                "FrozenLake.step",
                "row, col"
              ],
              [
                "local",
                "FrozenLake.step",
                "dr, dc"
              ]
            ]
          },
          "reward": {
            "id": "flreward",
            "type": "reward",
            "x": 0,
            "y": 0,
            "name": "Reward",
            "desc": "Conta soltanto la casella di arrivo.",
            "rows": [],
            "formula": "⎧ 1   se tile = G\n⎩ 0   altrimenti",
            "explanation": "La buca conclude la partita con zero. Il ritorno dell’episodio è la somma delle reward.",
            "sources": [],
            "implementation": {
              "call": "FrozenLake.reward(tile)",
              "file": "solve.py",
              "result": "reward"
            }
          },
          "done": {
            "id": "fldone",
            "type": "done",
            "x": 0,
            "y": 0,
            "name": "Terminated / truncated",
            "desc": "Dopo uno dei due segnali occorre un reset.",
            "rows": [
              [
                "terminated",
                "tile ∈ {G, H}",
                "Traguardo o buca. Non si stima un ritorno futuro.",
                "d",
                "1",
                "",
                ""
              ],
              [
                "truncated",
                "elapsed ≥ LIMIT ∧ ¬d",
                "Tempo esaurito su una casella non terminale.",
                "τ",
                "1",
                "",
                ""
              ]
            ],
            "formula": "",
            "explanation": "",
            "sources": [],
            "implementation": {
              "call": "FrozenLake.ending(tile)",
              "file": "solve.py",
              "result": "terminated, truncated"
            },
            "bindings": [
              [
                "local",
                "FrozenLake.ending",
                "terminated"
              ],
              [
                "local",
                "FrozenLake.ending",
                "truncated"
              ]
            ]
          },
          "info": {
            "id": "flinfo",
            "type": "info",
            "x": 0,
            "y": 0,
            "name": "Info",
            "desc": "Informazioni diagnostiche esterne all’osservazione.",
            "rows": [
              [
                "tile",
                "S, F, H, G",
                "Simbolo della casella occupata.",
                "M[i,j]",
                "1",
                "",
                ""
              ],
              [
                "elapsed",
                "1 … 20",
                "Numero di mosse eseguite.",
                "t",
                "1",
                "",
                ""
              ]
            ],
            "formula": "",
            "explanation": "",
            "sources": [],
            "implementation": {
              "call": "FrozenLake.info()",
              "file": "solve.py",
              "result": "dict(tile, elapsed)"
            }
          },
          "resetInfo": {
            "id": "flresetInfo",
            "type": "info",
            "x": 0,
            "y": 0,
            "name": "Info reset",
            "desc": "Informazioni diagnostiche esterne all’osservazione.",
            "rows": [
              [
                "tile",
                "S",
                "Simbolo della casella occupata.",
                "M[i,j]",
                "1",
                "",
                ""
              ],
              [
                "elapsed",
                "0",
                "Numero di mosse eseguite.",
                "t",
                "1",
                "",
                ""
              ]
            ],
            "formula": "",
            "explanation": "",
            "sources": [],
            "implementation": {
              "call": "FrozenLake.info()",
              "file": "solve.py",
              "result": "dict(tile, elapsed)"
            }
          }
        },
        "overrides": {},
        "schemaVersion": 1,
        "display": {
          "kind": "integer",
          "control": "action ∈ {0, 1, 2, 3}",
          "policy": "Q-learning",
          "stepState": "Cell index",
          "resetState": "Cell index",
          "batch": "",
          "summary": "Una partita finisce al traguardo, in una buca o al limite di mosse.",
          "guide": "solve.py usa 5000 episodi con seed 42. La valutazione usa Q fissa. In Example confronta la valutazione con gli episodi reali di training."
        },
        "notes": {},
        "layouts": {
          "reset": {
            "items": [
              {
                "id": "reset",
                "title": "Initial position",
                "inside": true,
                "arrow": "cell = 0"
              },
              {
                "id": "params",
                "title": "Time limit",
                "inside": true,
                "arrow": "LIMIT = 20"
              },
              {
                "id": "dataset",
                "title": "Map",
                "inside": true,
                "arrow": "GRID [4, 4]"
              }
            ],
            "styles": {}
          },
          "step": {
            "items": [],
            "styles": {}
          }
        },
        "run": {
          "title": "Valutazione con Q fissa",
          "signalNames": {
            "state": "cell",
            "obs": "obs",
            "action": "action"
          },
          "algorithm": "Q-learning",
          "start": "0",
          "end": "Traguardo",
          "map": "",
          "legend": "",
          "description": "",
          "reset": {
            "grid": "SFFF\nFHFH\nFFFH\nHFFG",
            "obs": "0",
            "values": {
              "[\"resetInfo\",\"tile\",0]": "S",
              "[\"resetInfo\",\"elapsed\",0]": "0",
              "[\"state\",\"elapsed\",0]": "0",
              "[\"reset\",\"cell\",0]": "0",
              "[\"reset\",\"elapsed\",0]": "0",
              "[\"simulator\",\"finished\",0]": "False",
              "[\"params\",\"LIMIT\",0]": "20",
              "[\"dataset\",\"GRID\",0]": "SFFF\nFHFH\nFFFH\nHFFG"
            }
          },
          "frames": [
            {
              "grid": "SFFF\nFHFH\nFFFH\nHFFG",
              "obs": "4",
              "values": {
                "[\"done\",\"terminated\",0]": "False",
                "[\"done\",\"truncated\",0]": "False",
                "[\"info\",\"tile\",0]": "F",
                "[\"state\",\"elapsed\",0]": "1",
                "[\"info\",\"elapsed\",0]": "1",
                "[\"transition\",\"row, col\",0]": "(0, 0)",
                "[\"transition\",\"dr, dc\",0]": "(1, 0)"
              },
              "signalFormulas": {
                "measure0": "Q(0, 1)"
              }
            },
            {
              "grid": "SFFF\nFHFH\nFFFH\nHFFG",
              "obs": "8",
              "values": {
                "[\"done\",\"terminated\",0]": "False",
                "[\"done\",\"truncated\",0]": "False",
                "[\"info\",\"tile\",0]": "F",
                "[\"state\",\"elapsed\",0]": "2",
                "[\"info\",\"elapsed\",0]": "2",
                "[\"transition\",\"row, col\",0]": "(1, 0)",
                "[\"transition\",\"dr, dc\",0]": "(1, 0)"
              },
              "signalFormulas": {
                "measure0": "Q(4, 1)"
              }
            },
            {
              "grid": "SFFF\nFHFH\nFFFH\nHFFG",
              "obs": "9",
              "values": {
                "[\"done\",\"terminated\",0]": "False",
                "[\"done\",\"truncated\",0]": "False",
                "[\"info\",\"tile\",0]": "F",
                "[\"state\",\"elapsed\",0]": "3",
                "[\"info\",\"elapsed\",0]": "3",
                "[\"transition\",\"row, col\",0]": "(2, 0)",
                "[\"transition\",\"dr, dc\",0]": "(0, 1)"
              },
              "signalFormulas": {
                "measure0": "Q(8, 2)"
              }
            },
            {
              "grid": "SFFF\nFHFH\nFFFH\nHFFG",
              "obs": "13",
              "values": {
                "[\"done\",\"terminated\",0]": "False",
                "[\"done\",\"truncated\",0]": "False",
                "[\"info\",\"tile\",0]": "F",
                "[\"state\",\"elapsed\",0]": "4",
                "[\"info\",\"elapsed\",0]": "4",
                "[\"transition\",\"row, col\",0]": "(2, 1)",
                "[\"transition\",\"dr, dc\",0]": "(1, 0)"
              },
              "signalFormulas": {
                "measure0": "Q(9, 1)"
              }
            },
            {
              "grid": "SFFF\nFHFH\nFFFH\nHFFG",
              "obs": "14",
              "values": {
                "[\"done\",\"terminated\",0]": "False",
                "[\"done\",\"truncated\",0]": "False",
                "[\"info\",\"tile\",0]": "F",
                "[\"state\",\"elapsed\",0]": "5",
                "[\"info\",\"elapsed\",0]": "5",
                "[\"transition\",\"row, col\",0]": "(3, 1)",
                "[\"transition\",\"dr, dc\",0]": "(0, 1)"
              },
              "signalFormulas": {
                "measure0": "Q(13, 2)"
              }
            },
            {
              "grid": "SFFF\nFHFH\nFFFH\nHFFG",
              "obs": "15",
              "values": {
                "[\"done\",\"terminated\",0]": "True",
                "[\"done\",\"truncated\",0]": "False",
                "[\"info\",\"tile\",0]": "G",
                "[\"state\",\"elapsed\",0]": "6",
                "[\"info\",\"elapsed\",0]": "6",
                "[\"transition\",\"row, col\",0]": "(3, 2)",
                "[\"transition\",\"dr, dc\",0]": "(0, 1)"
              },
              "signalFormulas": {
                "measure0": "Q(14, 2)"
              }
            }
          ],
          "moves": [
            [
              "1 Down",
              "4",
              "0",
              "0.59049"
            ],
            [
              "1 Down",
              "8",
              "0",
              "0.6561"
            ],
            [
              "2 Right",
              "9",
              "0",
              "0.729"
            ],
            [
              "1 Down",
              "13",
              "0",
              "0.81"
            ],
            [
              "2 Right",
              "14",
              "0",
              "0.9"
            ],
            [
              "2 Right",
              "15",
              "1",
              "1"
            ]
          ],
          "columns": [
            "Q(s, a)"
          ]
        },
        "otherRuns": [
          {
            "title": "Primo traguardo (training 105)",
            "signalNames": {
              "state": "cell",
              "obs": "obs",
              "action": "action"
            },
            "algorithm": "Q-learning",
            "start": "0",
            "end": "Traguardo",
            "map": "",
            "legend": "",
            "description": "",
            "reset": {
              "grid": "SFFF\nFHFH\nFFFH\nHFFG",
              "obs": "0",
              "values": {
                "[\"resetInfo\",\"tile\",0]": "S",
                "[\"resetInfo\",\"elapsed\",0]": "0",
                "[\"state\",\"elapsed\",0]": "0",
                "[\"reset\",\"cell\",0]": "0",
                "[\"reset\",\"elapsed\",0]": "0",
                "[\"simulator\",\"finished\",0]": "False",
                "[\"params\",\"LIMIT\",0]": "20",
                "[\"dataset\",\"GRID\",0]": "SFFF\nFHFH\nFFFH\nHFFG"
              }
            },
            "frames": [
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "4",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "F",
                  "[\"state\",\"elapsed\",0]": "1",
                  "[\"info\",\"elapsed\",0]": "1",
                  "[\"transition\",\"row, col\",0]": "(0, 0)",
                  "[\"transition\",\"dr, dc\",0]": "(1, 0)"
                },
                "signalFormulas": {
                  "measure0": "Q(0, 1)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "4",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "F",
                  "[\"state\",\"elapsed\",0]": "2",
                  "[\"info\",\"elapsed\",0]": "2",
                  "[\"transition\",\"row, col\",0]": "(1, 0)",
                  "[\"transition\",\"dr, dc\",0]": "(0, -1)"
                },
                "signalFormulas": {
                  "measure0": "Q(4, 0)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "0",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "S",
                  "[\"state\",\"elapsed\",0]": "3",
                  "[\"info\",\"elapsed\",0]": "3",
                  "[\"transition\",\"row, col\",0]": "(1, 0)",
                  "[\"transition\",\"dr, dc\",0]": "(-1, 0)"
                },
                "signalFormulas": {
                  "measure0": "Q(4, 3)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "0",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "S",
                  "[\"state\",\"elapsed\",0]": "4",
                  "[\"info\",\"elapsed\",0]": "4",
                  "[\"transition\",\"row, col\",0]": "(0, 0)",
                  "[\"transition\",\"dr, dc\",0]": "(-1, 0)"
                },
                "signalFormulas": {
                  "measure0": "Q(0, 3)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "0",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "S",
                  "[\"state\",\"elapsed\",0]": "5",
                  "[\"info\",\"elapsed\",0]": "5",
                  "[\"transition\",\"row, col\",0]": "(0, 0)",
                  "[\"transition\",\"dr, dc\",0]": "(-1, 0)"
                },
                "signalFormulas": {
                  "measure0": "Q(0, 3)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "0",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "S",
                  "[\"state\",\"elapsed\",0]": "6",
                  "[\"info\",\"elapsed\",0]": "6",
                  "[\"transition\",\"row, col\",0]": "(0, 0)",
                  "[\"transition\",\"dr, dc\",0]": "(0, -1)"
                },
                "signalFormulas": {
                  "measure0": "Q(0, 0)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "1",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "F",
                  "[\"state\",\"elapsed\",0]": "7",
                  "[\"info\",\"elapsed\",0]": "7",
                  "[\"transition\",\"row, col\",0]": "(0, 0)",
                  "[\"transition\",\"dr, dc\",0]": "(0, 1)"
                },
                "signalFormulas": {
                  "measure0": "Q(0, 2)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "1",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "F",
                  "[\"state\",\"elapsed\",0]": "8",
                  "[\"info\",\"elapsed\",0]": "8",
                  "[\"transition\",\"row, col\",0]": "(0, 1)",
                  "[\"transition\",\"dr, dc\",0]": "(-1, 0)"
                },
                "signalFormulas": {
                  "measure0": "Q(1, 3)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "2",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "F",
                  "[\"state\",\"elapsed\",0]": "9",
                  "[\"info\",\"elapsed\",0]": "9",
                  "[\"transition\",\"row, col\",0]": "(0, 1)",
                  "[\"transition\",\"dr, dc\",0]": "(0, 1)"
                },
                "signalFormulas": {
                  "measure0": "Q(1, 2)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "6",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "F",
                  "[\"state\",\"elapsed\",0]": "10",
                  "[\"info\",\"elapsed\",0]": "10",
                  "[\"transition\",\"row, col\",0]": "(0, 2)",
                  "[\"transition\",\"dr, dc\",0]": "(1, 0)"
                },
                "signalFormulas": {
                  "measure0": "Q(2, 1)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "10",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "F",
                  "[\"state\",\"elapsed\",0]": "11",
                  "[\"info\",\"elapsed\",0]": "11",
                  "[\"transition\",\"row, col\",0]": "(1, 2)",
                  "[\"transition\",\"dr, dc\",0]": "(1, 0)"
                },
                "signalFormulas": {
                  "measure0": "Q(6, 1)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "9",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "F",
                  "[\"state\",\"elapsed\",0]": "12",
                  "[\"info\",\"elapsed\",0]": "12",
                  "[\"transition\",\"row, col\",0]": "(2, 2)",
                  "[\"transition\",\"dr, dc\",0]": "(0, -1)"
                },
                "signalFormulas": {
                  "measure0": "Q(10, 0)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "13",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "F",
                  "[\"state\",\"elapsed\",0]": "13",
                  "[\"info\",\"elapsed\",0]": "13",
                  "[\"transition\",\"row, col\",0]": "(2, 1)",
                  "[\"transition\",\"dr, dc\",0]": "(1, 0)"
                },
                "signalFormulas": {
                  "measure0": "Q(9, 1)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "13",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "F",
                  "[\"state\",\"elapsed\",0]": "14",
                  "[\"info\",\"elapsed\",0]": "14",
                  "[\"transition\",\"row, col\",0]": "(3, 1)",
                  "[\"transition\",\"dr, dc\",0]": "(1, 0)"
                },
                "signalFormulas": {
                  "measure0": "Q(13, 1)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "13",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "F",
                  "[\"state\",\"elapsed\",0]": "15",
                  "[\"info\",\"elapsed\",0]": "15",
                  "[\"transition\",\"row, col\",0]": "(3, 1)",
                  "[\"transition\",\"dr, dc\",0]": "(1, 0)"
                },
                "signalFormulas": {
                  "measure0": "Q(13, 1)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "14",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "F",
                  "[\"state\",\"elapsed\",0]": "16",
                  "[\"info\",\"elapsed\",0]": "16",
                  "[\"transition\",\"row, col\",0]": "(3, 1)",
                  "[\"transition\",\"dr, dc\",0]": "(0, 1)"
                },
                "signalFormulas": {
                  "measure0": "Q(13, 2)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "15",
                "values": {
                  "[\"done\",\"terminated\",0]": "True",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "G",
                  "[\"state\",\"elapsed\",0]": "17",
                  "[\"info\",\"elapsed\",0]": "17",
                  "[\"transition\",\"row, col\",0]": "(3, 2)",
                  "[\"transition\",\"dr, dc\",0]": "(0, 1)"
                },
                "signalFormulas": {
                  "measure0": "Q(14, 2)",
                  "measure1": "r",
                  "measure2": "Q + α(y − Q)"
                }
              }
            ],
            "moves": [
              [
                "1 Down",
                "4",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "0 Left",
                "4",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "3 Up",
                "0",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "3 Up",
                "0",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "3 Up",
                "0",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "0 Left",
                "0",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "2 Right",
                "1",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "3 Up",
                "1",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "2 Right",
                "2",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "1 Down",
                "6",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "1 Down",
                "10",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "0 Left",
                "9",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "1 Down",
                "13",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "1 Down",
                "13",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "1 Down",
                "13",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "2 Right",
                "14",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "2 Right",
                "15",
                "1",
                "0",
                "1",
                "0.5"
              ]
            ],
            "columns": [
              "Q before",
              "Target y",
              "Q after"
            ]
          },
          {
            "title": "Prima caduta (training 1)",
            "signalNames": {
              "state": "cell",
              "obs": "obs",
              "action": "action"
            },
            "algorithm": "Q-learning",
            "start": "0",
            "end": "Buca",
            "map": "",
            "legend": "",
            "description": "",
            "reset": {
              "grid": "SFFF\nFHFH\nFFFH\nHFFG",
              "obs": "0",
              "values": {
                "[\"resetInfo\",\"tile\",0]": "S",
                "[\"resetInfo\",\"elapsed\",0]": "0",
                "[\"state\",\"elapsed\",0]": "0",
                "[\"reset\",\"cell\",0]": "0",
                "[\"reset\",\"elapsed\",0]": "0",
                "[\"simulator\",\"finished\",0]": "False",
                "[\"params\",\"LIMIT\",0]": "20",
                "[\"dataset\",\"GRID\",0]": "SFFF\nFHFH\nFFFH\nHFFG"
              }
            },
            "frames": [
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "0",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "S",
                  "[\"state\",\"elapsed\",0]": "1",
                  "[\"info\",\"elapsed\",0]": "1",
                  "[\"transition\",\"row, col\",0]": "(0, 0)",
                  "[\"transition\",\"dr, dc\",0]": "(0, -1)"
                },
                "signalFormulas": {
                  "measure0": "Q(0, 0)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "4",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "F",
                  "[\"state\",\"elapsed\",0]": "2",
                  "[\"info\",\"elapsed\",0]": "2",
                  "[\"transition\",\"row, col\",0]": "(0, 0)",
                  "[\"transition\",\"dr, dc\",0]": "(1, 0)"
                },
                "signalFormulas": {
                  "measure0": "Q(0, 1)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "4",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "F",
                  "[\"state\",\"elapsed\",0]": "3",
                  "[\"info\",\"elapsed\",0]": "3",
                  "[\"transition\",\"row, col\",0]": "(1, 0)",
                  "[\"transition\",\"dr, dc\",0]": "(0, -1)"
                },
                "signalFormulas": {
                  "measure0": "Q(4, 0)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "4",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "F",
                  "[\"state\",\"elapsed\",0]": "4",
                  "[\"info\",\"elapsed\",0]": "4",
                  "[\"transition\",\"row, col\",0]": "(1, 0)",
                  "[\"transition\",\"dr, dc\",0]": "(0, -1)"
                },
                "signalFormulas": {
                  "measure0": "Q(4, 0)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "4",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "F",
                  "[\"state\",\"elapsed\",0]": "5",
                  "[\"info\",\"elapsed\",0]": "5",
                  "[\"transition\",\"row, col\",0]": "(1, 0)",
                  "[\"transition\",\"dr, dc\",0]": "(0, -1)"
                },
                "signalFormulas": {
                  "measure0": "Q(4, 0)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "8",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "F",
                  "[\"state\",\"elapsed\",0]": "6",
                  "[\"info\",\"elapsed\",0]": "6",
                  "[\"transition\",\"row, col\",0]": "(1, 0)",
                  "[\"transition\",\"dr, dc\",0]": "(1, 0)"
                },
                "signalFormulas": {
                  "measure0": "Q(4, 1)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "8",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "F",
                  "[\"state\",\"elapsed\",0]": "7",
                  "[\"info\",\"elapsed\",0]": "7",
                  "[\"transition\",\"row, col\",0]": "(2, 0)",
                  "[\"transition\",\"dr, dc\",0]": "(0, -1)"
                },
                "signalFormulas": {
                  "measure0": "Q(8, 0)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "4",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "F",
                  "[\"state\",\"elapsed\",0]": "8",
                  "[\"info\",\"elapsed\",0]": "8",
                  "[\"transition\",\"row, col\",0]": "(2, 0)",
                  "[\"transition\",\"dr, dc\",0]": "(-1, 0)"
                },
                "signalFormulas": {
                  "measure0": "Q(8, 3)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "5",
                "values": {
                  "[\"done\",\"terminated\",0]": "True",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "H",
                  "[\"state\",\"elapsed\",0]": "9",
                  "[\"info\",\"elapsed\",0]": "9",
                  "[\"transition\",\"row, col\",0]": "(1, 0)",
                  "[\"transition\",\"dr, dc\",0]": "(0, 1)"
                },
                "signalFormulas": {
                  "measure0": "Q(4, 2)",
                  "measure1": "r",
                  "measure2": "Q + α(y − Q)"
                }
              }
            ],
            "moves": [
              [
                "0 Left",
                "0",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "1 Down",
                "4",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "0 Left",
                "4",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "0 Left",
                "4",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "0 Left",
                "4",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "1 Down",
                "8",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "0 Left",
                "8",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "3 Up",
                "4",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "2 Right",
                "5",
                "0",
                "0",
                "0",
                "0"
              ]
            ],
            "columns": [
              "Q before",
              "Target y",
              "Q after"
            ]
          },
          {
            "title": "Primo limite di tempo (training 48)",
            "signalNames": {
              "state": "cell",
              "obs": "obs",
              "action": "action"
            },
            "algorithm": "Q-learning",
            "start": "0",
            "end": "Limite di tempo",
            "map": "",
            "legend": "",
            "description": "",
            "reset": {
              "grid": "SFFF\nFHFH\nFFFH\nHFFG",
              "obs": "0",
              "values": {
                "[\"resetInfo\",\"tile\",0]": "S",
                "[\"resetInfo\",\"elapsed\",0]": "0",
                "[\"state\",\"elapsed\",0]": "0",
                "[\"reset\",\"cell\",0]": "0",
                "[\"reset\",\"elapsed\",0]": "0",
                "[\"simulator\",\"finished\",0]": "False",
                "[\"params\",\"LIMIT\",0]": "20",
                "[\"dataset\",\"GRID\",0]": "SFFF\nFHFH\nFFFH\nHFFG"
              }
            },
            "frames": [
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "0",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "S",
                  "[\"state\",\"elapsed\",0]": "1",
                  "[\"info\",\"elapsed\",0]": "1",
                  "[\"transition\",\"row, col\",0]": "(0, 0)",
                  "[\"transition\",\"dr, dc\",0]": "(-1, 0)"
                },
                "signalFormulas": {
                  "measure0": "Q(0, 3)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "4",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "F",
                  "[\"state\",\"elapsed\",0]": "2",
                  "[\"info\",\"elapsed\",0]": "2",
                  "[\"transition\",\"row, col\",0]": "(0, 0)",
                  "[\"transition\",\"dr, dc\",0]": "(1, 0)"
                },
                "signalFormulas": {
                  "measure0": "Q(0, 1)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "0",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "S",
                  "[\"state\",\"elapsed\",0]": "3",
                  "[\"info\",\"elapsed\",0]": "3",
                  "[\"transition\",\"row, col\",0]": "(1, 0)",
                  "[\"transition\",\"dr, dc\",0]": "(-1, 0)"
                },
                "signalFormulas": {
                  "measure0": "Q(4, 3)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "0",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "S",
                  "[\"state\",\"elapsed\",0]": "4",
                  "[\"info\",\"elapsed\",0]": "4",
                  "[\"transition\",\"row, col\",0]": "(0, 0)",
                  "[\"transition\",\"dr, dc\",0]": "(-1, 0)"
                },
                "signalFormulas": {
                  "measure0": "Q(0, 3)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "0",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "S",
                  "[\"state\",\"elapsed\",0]": "5",
                  "[\"info\",\"elapsed\",0]": "5",
                  "[\"transition\",\"row, col\",0]": "(0, 0)",
                  "[\"transition\",\"dr, dc\",0]": "(-1, 0)"
                },
                "signalFormulas": {
                  "measure0": "Q(0, 3)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "1",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "F",
                  "[\"state\",\"elapsed\",0]": "6",
                  "[\"info\",\"elapsed\",0]": "6",
                  "[\"transition\",\"row, col\",0]": "(0, 0)",
                  "[\"transition\",\"dr, dc\",0]": "(0, 1)"
                },
                "signalFormulas": {
                  "measure0": "Q(0, 2)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "0",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "S",
                  "[\"state\",\"elapsed\",0]": "7",
                  "[\"info\",\"elapsed\",0]": "7",
                  "[\"transition\",\"row, col\",0]": "(0, 1)",
                  "[\"transition\",\"dr, dc\",0]": "(0, -1)"
                },
                "signalFormulas": {
                  "measure0": "Q(1, 0)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "1",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "F",
                  "[\"state\",\"elapsed\",0]": "8",
                  "[\"info\",\"elapsed\",0]": "8",
                  "[\"transition\",\"row, col\",0]": "(0, 0)",
                  "[\"transition\",\"dr, dc\",0]": "(0, 1)"
                },
                "signalFormulas": {
                  "measure0": "Q(0, 2)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "1",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "F",
                  "[\"state\",\"elapsed\",0]": "9",
                  "[\"info\",\"elapsed\",0]": "9",
                  "[\"transition\",\"row, col\",0]": "(0, 1)",
                  "[\"transition\",\"dr, dc\",0]": "(-1, 0)"
                },
                "signalFormulas": {
                  "measure0": "Q(1, 3)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "1",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "F",
                  "[\"state\",\"elapsed\",0]": "10",
                  "[\"info\",\"elapsed\",0]": "10",
                  "[\"transition\",\"row, col\",0]": "(0, 1)",
                  "[\"transition\",\"dr, dc\",0]": "(-1, 0)"
                },
                "signalFormulas": {
                  "measure0": "Q(1, 3)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "0",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "S",
                  "[\"state\",\"elapsed\",0]": "11",
                  "[\"info\",\"elapsed\",0]": "11",
                  "[\"transition\",\"row, col\",0]": "(0, 1)",
                  "[\"transition\",\"dr, dc\",0]": "(0, -1)"
                },
                "signalFormulas": {
                  "measure0": "Q(1, 0)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "1",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "F",
                  "[\"state\",\"elapsed\",0]": "12",
                  "[\"info\",\"elapsed\",0]": "12",
                  "[\"transition\",\"row, col\",0]": "(0, 0)",
                  "[\"transition\",\"dr, dc\",0]": "(0, 1)"
                },
                "signalFormulas": {
                  "measure0": "Q(0, 2)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "0",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "S",
                  "[\"state\",\"elapsed\",0]": "13",
                  "[\"info\",\"elapsed\",0]": "13",
                  "[\"transition\",\"row, col\",0]": "(0, 1)",
                  "[\"transition\",\"dr, dc\",0]": "(0, -1)"
                },
                "signalFormulas": {
                  "measure0": "Q(1, 0)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "0",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "S",
                  "[\"state\",\"elapsed\",0]": "14",
                  "[\"info\",\"elapsed\",0]": "14",
                  "[\"transition\",\"row, col\",0]": "(0, 0)",
                  "[\"transition\",\"dr, dc\",0]": "(-1, 0)"
                },
                "signalFormulas": {
                  "measure0": "Q(0, 3)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "0",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "S",
                  "[\"state\",\"elapsed\",0]": "15",
                  "[\"info\",\"elapsed\",0]": "15",
                  "[\"transition\",\"row, col\",0]": "(0, 0)",
                  "[\"transition\",\"dr, dc\",0]": "(0, -1)"
                },
                "signalFormulas": {
                  "measure0": "Q(0, 0)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "0",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "S",
                  "[\"state\",\"elapsed\",0]": "16",
                  "[\"info\",\"elapsed\",0]": "16",
                  "[\"transition\",\"row, col\",0]": "(0, 0)",
                  "[\"transition\",\"dr, dc\",0]": "(-1, 0)"
                },
                "signalFormulas": {
                  "measure0": "Q(0, 3)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "4",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "F",
                  "[\"state\",\"elapsed\",0]": "17",
                  "[\"info\",\"elapsed\",0]": "17",
                  "[\"transition\",\"row, col\",0]": "(0, 0)",
                  "[\"transition\",\"dr, dc\",0]": "(1, 0)"
                },
                "signalFormulas": {
                  "measure0": "Q(0, 1)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "0",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "S",
                  "[\"state\",\"elapsed\",0]": "18",
                  "[\"info\",\"elapsed\",0]": "18",
                  "[\"transition\",\"row, col\",0]": "(1, 0)",
                  "[\"transition\",\"dr, dc\",0]": "(-1, 0)"
                },
                "signalFormulas": {
                  "measure0": "Q(4, 3)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "0",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "False",
                  "[\"info\",\"tile\",0]": "S",
                  "[\"state\",\"elapsed\",0]": "19",
                  "[\"info\",\"elapsed\",0]": "19",
                  "[\"transition\",\"row, col\",0]": "(0, 0)",
                  "[\"transition\",\"dr, dc\",0]": "(0, -1)"
                },
                "signalFormulas": {
                  "measure0": "Q(0, 0)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              },
              {
                "grid": "SFFF\nFHFH\nFFFH\nHFFG",
                "obs": "4",
                "values": {
                  "[\"done\",\"terminated\",0]": "False",
                  "[\"done\",\"truncated\",0]": "True",
                  "[\"info\",\"tile\",0]": "F",
                  "[\"state\",\"elapsed\",0]": "20",
                  "[\"info\",\"elapsed\",0]": "20",
                  "[\"transition\",\"row, col\",0]": "(0, 0)",
                  "[\"transition\",\"dr, dc\",0]": "(1, 0)"
                },
                "signalFormulas": {
                  "measure0": "Q(0, 1)",
                  "measure1": "r + γ max Q(s′, ·)",
                  "measure2": "Q + α(y − Q)"
                }
              }
            ],
            "moves": [
              [
                "3 Up",
                "0",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "1 Down",
                "4",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "3 Up",
                "0",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "3 Up",
                "0",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "3 Up",
                "0",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "2 Right",
                "1",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "0 Left",
                "0",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "2 Right",
                "1",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "3 Up",
                "1",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "3 Up",
                "1",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "0 Left",
                "0",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "2 Right",
                "1",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "0 Left",
                "0",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "3 Up",
                "0",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "0 Left",
                "0",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "3 Up",
                "0",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "1 Down",
                "4",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "3 Up",
                "0",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "0 Left",
                "0",
                "0",
                "0",
                "0",
                "0"
              ],
              [
                "1 Down",
                "4",
                "0",
                "0",
                "0",
                "0"
              ]
            ],
            "columns": [
              "Q before",
              "Target y",
              "Q after"
            ]
          }
        ]
      },
      "uml": [
        [
          "rollout",
          "function",
          "env, agent, training",
          "rollout(env, agent, training)",
          "",
          "",
          "solve.py"
        ],
        [
          "FrozenLake",
          "class",
          "cell\nelapsed\nfinished",
          "reset()\nobserve()\nstep(action)\ninfo()\nreward(tile)\nending(tile)",
          "0",
          "env",
          "solve.py"
        ],
        [
          "Agent",
          "class",
          "q[16][4]\nrng",
          "choose(obs, training)\nupdate(obs, action, reward, next_obs, terminated)",
          "0",
          "agent",
          "solve.py"
        ]
      ]
    }
  ],
  "views": [
    {
      "nodes": [],
      "edges": []
    },
    {
      "nodes": [],
      "edges": []
    },
    {
      "nodes": [],
      "edges": []
    }
  ],
  "notationVersion": 1,
  "modelVersion": 1
};
