const go2Project = {
  "name": "Go2 Fall Recovery",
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
  "environments": [
    {
      "id": "gglsd377kr",
      "name": "Go2GetupCfg",
      "episode": {
        "steps": 300,
        "fields": {
          "policy": {
            "id": "p",
            "type": "policy",
            "x": 700,
            "y": -1,
            "desc": "Getup-Go2-Priv usa PPO. In inferenza la policy trasforma le osservazioni in 12 comandi. I dati aggiuntivi del simulatore servono al critic durante il training.",
            "rows": [
              [
                "hidden_dims",
                "[256, 128, 128]",
                "Dimensioni dei tre strati nascosti.",
                "",
                "3",
                "",
                ""
              ],
              [
                "max_iterations",
                "2500",
                "Iterazioni di training, distinte dagli step di un episodio.",
                "",
                "1",
                "",
                ""
              ]
            ],
            "formula": "",
            "name": "Policy",
            "sources": [
              [
                "Classe",
                "GetupPrivPPORunnerCfg",
                "getup/agent_cfg.py / configura le due reti e i gruppi osservati."
              ],
              [
                "Metodo",
                "runner.get_inference_policy()",
                "Restituisce la funzione di inferenza usata nello script di esportazione."
              ]
            ],
            "feedback": "Durante il training PPO usa reward, fine episodio e stime di valore per stimare il vantaggio delle azioni e aggiornare la policy sui passi raccolti. In inferenza i pesi restano fissi.",
            "implementation": {
              "call": "policy(obs)",
              "file": "scripts/export_policy.py",
              "result": "action [B, 12]"
            },
            "bindings": [
              [
                "config",
                "GetupPrivPPORunnerCfg",
                "self.actor.hidden_dims"
              ],
              [
                "config",
                "GetupPrivPPORunnerCfg",
                "self.max_iterations"
              ]
            ]
          },
          "action": {
            "id": "a",
            "type": "action",
            "x": 700,
            "y": 342,
            "desc": "Il wrapper limita i comandi a ±6. Il gestore li converte in angoli obiettivo.",
            "rows": [
              [
                "joint_pos",
                "12",
                "Un comando adimensionale per giunto. La scala è 0.5 rad per unità.",
                "aₜ",
                "",
                "",
                ""
              ]
            ],
            "formula": "q* = q₀ + 0.5 × clip(aₜ, −6, 6)",
            "name": "Action",
            "sources": [
              [
                "Parametro",
                "clip_actions = 6.0",
                "getup/agent_cfg.py / GetupPrivPPORunnerCfg"
              ],
              [
                "Parametro",
                "actions.joint_pos.scale = 0.5",
                "getup/env_cfg.py / Go2GetupCfg"
              ],
              [
                "Attributo",
                "robot.data.default_joint_pos",
                "q₀ proviene dalla configurazione del robot. La posa campionata al reset determina q, non q₀."
              ]
            ],
            "implementation": {
              "call": "JointPositionAction.process_actions(actions)",
              "file": "isaaclab/envs/mdp/actions/joint_actions.py",
              "result": "None"
            },
            "explanation": "q* è il target inviato ai motori. Per q₀ = 0.1 rad e a = 0.4 il target è 0.3 rad. La posizione misurata q dipende dalla dinamica.",
            "bindings": [
              [
                "argument",
                "ManagerBasedRLEnv.step",
                "action"
              ]
            ]
          },
          "transition": {
            "id": "s",
            "type": "step",
            "x": 350,
            "y": 338,
            "desc": "Processa l’azione, applica i target e avanza la fisica. Calcola prima i segnali di fine e poi la reward. Con reset automatico, per i robot conclusi la nuova osservazione può già riferirsi al reset.",
            "rows": [
              [
                "sim.dt",
                "0.005 s",
                "Durata di un passo fisico a 200 Hz.",
                "δt",
                "1",
                "",
                ""
              ],
              [
                "decimation",
                "4",
                "Passi fisici per comando.",
                "D",
                "1",
                "",
                ""
              ],
              [
                "step_dt",
                "0.020 s",
                "Durata di un passo di controllo a 50 Hz.",
                "Δt",
                "1",
                "",
                ""
              ]
            ],
            "formula": "Δt = sim.dt × decimation",
            "name": "Step",
            "sources": [
              [
                "Metodo",
                "Go2GetupCfg.__post_init__()",
                "getup/env_cfg.py / configura tempi e gestori."
              ],
              [
                "Metodo",
                "self.sim.step(render=False)",
                "Avanza il simulatore fisico."
              ]
            ],
            "implementation": {
              "call": "ManagerBasedRLEnv.step(action)",
              "file": "isaaclab/envs/manager_based_rl_env.py",
              "result": "obs, reward, terminated, truncated, extras"
            },
            "explanation": "6 s / 0.020 s = 300 azioni al massimo per tentativo. Il reset iniziale è escluso.",
            "bindings": [
              [
                "config",
                "Go2GetupCfg",
                "self.sim.dt"
              ],
              [
                "config",
                "Go2GetupCfg",
                "self.decimation"
              ],
              [
                "property",
                "ManagerBasedEnv",
                "env.step_dt"
              ]
            ]
          },
          "obs": {
            "id": "o",
            "type": "obs",
            "x": 350,
            "y": 0,
            "desc": "La policy riceve 42 valori concatenati per robot. Il gruppo critic riceve anche velocità lineare, altezza e forze di contatto, senza rumore.",
            "rows": [
              [
                "base_ang_vel",
                "3",
                "Velocità angolare nel riferimento della base [rad/s]. Rumore ±0.2.",
                "ωᵦ",
                "",
                "",
                ""
              ],
              [
                "projected_gravity",
                "3",
                "Gravità nel riferimento della base. Rumore ±0.05.",
                "gᵦ",
                "",
                "",
                ""
              ],
              [
                "joint_pos",
                "12",
                "Angoli rispetto a default_joint_pos [rad]. Rumore ±0.01.",
                "q − q₀",
                "",
                "",
                ""
              ],
              [
                "joint_vel",
                "12",
                "Velocità rispetto a default_joint_vel [rad/s]. Rumore ±1.5.",
                "q̇ − q̇₀",
                "",
                "",
                ""
              ],
              [
                "actions",
                "12",
                "Ultima azione ricevuta dal gestore. Nessun rumore aggiunto.",
                "aₜ₋₁",
                "",
                "",
                ""
              ]
            ],
            "formula": "",
            "name": "Observation",
            "sources": [
              [
                "Classe",
                "GetupObservationsCfg.PolicyCfg",
                "getup/env_cfg.py / ordine e rumore uniforme dei segnali."
              ],
              [
                "Classe",
                "GetupObservationsCfg.CriticCfg",
                "C è il numero di corpi monitorati. contact_force_obs calcola log(1 + ‖F‖) per corpo."
              ]
            ],
            "implementation": {
              "call": "ObservationManager.compute(update_history=True)",
              "file": "isaaclab/managers/observation_manager.py",
              "result": "policy [B, 42], critic [B, 46 + C]"
            },
            "bindings": [
              [
                "function",
                "isaaclab.envs.mdp",
                "base_ang_vel(env)"
              ],
              [
                "function",
                "isaaclab.envs.mdp",
                "projected_gravity(env)"
              ],
              [
                "function",
                "isaaclab.envs.mdp",
                "joint_pos_rel(env)"
              ],
              [
                "function",
                "isaaclab.envs.mdp",
                "joint_vel_rel(env)"
              ],
              [
                "function",
                "isaaclab.envs.mdp",
                "last_action(env)"
              ]
            ]
          },
          "reward": {
            "id": "w",
            "type": "reward",
            "x": 0,
            "y": 272,
            "desc": "I primi quattro termini premiano il recupero. Gli altri sei penalizzano sforzo, variazioni brusche, violazioni e impatti.",
            "rows": [
              [
                "upright",
                "1",
                "Orientamento verticale",
                "",
                "1",
                "(1 − g_z) / 2",
                "g_z è la componente verticale della gravità nel riferimento della base. Vale −1 se il robot è diritto."
              ],
              [
                "height",
                "1",
                "Altezza raggiunta",
                "",
                "1",
                "clip((h − 0.057) / 0.213, 0, 1) × max(0, −g_z)",
                "h è l’altezza in metri. Il progresso tra 0.057 e 0.270 m conta soltanto quando il robot si orienta verso l’alto."
              ],
              [
                "posture",
                "0.5",
                "Vicinanza alla posa di riferimento",
                "",
                "1",
                "exp(−‖q − q₀‖²) × max(0, −g_z)",
                "q contiene le posizioni dei 12 giunti. q₀ è la posa di riferimento."
              ],
              [
                "standing",
                "2",
                "Robot in piedi e stabile",
                "",
                "1",
                "𝟙[standing]",
                "Vale 1 se altezza ≥ 0.24 m, inclinazione ≤ 15°, forza su ciascun piede ≥ 1 N, velocità lineare ≤ 0.3 m/s e angolare ≤ 0.5 rad/s. Altrimenti vale 0."
              ],
              [
                "torques",
                "-2e-5",
                "Coppie dei motori",
                "",
                "1",
                "‖τ‖²",
                "Somma dei quadrati delle coppie applicate ai giunti."
              ],
              [
                "joint_acc",
                "-2.5e-7",
                "Accelerazione dei giunti",
                "",
                "1",
                "‖q̈‖²",
                "Somma dei quadrati delle accelerazioni articolari."
              ],
              [
                "action_rate",
                "-0.01",
                "Variazione del comando",
                "",
                "1",
                "‖aₜ − aₜ₋₁‖²",
                "Differenza quadratica tra l’azione corrente e la precedente."
              ],
              [
                "joint_limits",
                "-1",
                "Superamento dei limiti di posizione",
                "",
                "1",
                "Σⱼ [max(0, qₘᵢₙ,ⱼ − qⱼ) + max(0, qⱼ − qₘₐₓ,ⱼ)]",
                "Per ciascun giunto j si misura l’eccesso oltre i limiti di posizione."
              ],
              [
                "joint_overspeed",
                "-0.1",
                "Eccesso di velocità articolare",
                "",
                "1",
                "Σⱼ max(0, |q̇ⱼ| − v_lim,ⱼ)",
                "v_lim,ⱼ indica il limite di velocità del motore j."
              ],
              [
                "trunk_impact",
                "-0.5",
                "Impatto sul tronco",
                "",
                "1",
                "Σⱼ max(0, Fⱼ − 150) / 150",
                "Fⱼ è il modulo della forza di contatto in newton. Conta solo la parte oltre 150 N."
              ]
            ],
            "formula": "Rₜ = Δt × Σᵢ (wᵢ × rᵢ)",
            "name": "Reward",
            "sources": [
              [
                "Classe",
                "GetupRewardsCfg",
                "getup/env_cfg.py / associa funzioni e pesi."
              ],
              [
                "Funzione",
                "standing_mask()",
                "getup/success.py / soglie in configs/task.yaml."
              ],
              [
                "File",
                "getup/mdp.py",
                "mdp definisce i termini specifici del recupero."
              ],
              [
                "Espressione",
                "isaaclab.envs.mdp",
                "base_mdp fornisce i quattro termini standard di Isaac Lab."
              ]
            ],
            "implementation": {
              "call": "RewardManager.compute(dt=self.step_dt)",
              "file": "isaaclab/managers/reward_manager.py",
              "result": "reward [B]"
            },
            "explanation": "rᵢ è il valore grezzo, wᵢ il peso con segno. Δt = 0.020 s moltiplica la somma. Il solo bonus standing attivo contribuisce 0.04 per passo.",
            "bindings": [
              [
                "function",
                "getup.mdp",
                "upright(env)"
              ],
              [
                "function",
                "getup.mdp",
                "height_progress(env, h_low, h_high)"
              ],
              [
                "function",
                "getup.mdp",
                "posture_when_upright(env, std)"
              ],
              [
                "function",
                "getup.mdp",
                "standing_bonus(env, feet_cfg)"
              ],
              [
                "function",
                "isaaclab.envs.mdp",
                "joint_torques_l2(env)"
              ],
              [
                "function",
                "isaaclab.envs.mdp",
                "joint_acc_l2(env)"
              ],
              [
                "function",
                "isaaclab.envs.mdp",
                "action_rate_l2(env)"
              ],
              [
                "function",
                "isaaclab.envs.mdp",
                "joint_pos_limits(env)"
              ],
              [
                "function",
                "getup.mdp",
                "joint_speed_over_limit(env)"
              ],
              [
                "function",
                "getup.mdp",
                "impact(env, sensor_cfg, threshold)"
              ]
            ]
          },
          "done": {
            "id": "d",
            "type": "done",
            "x": 0,
            "y": 452,
            "desc": "Restare in piedi dà un bonus. La fine anticipata del training dipende dallo stato invalido.",
            "rows": [
              [
                "time_out",
                "≥ 300 passi",
                "truncated quando si raggiungono 6 secondi.",
                "T",
                "1",
                "",
                ""
              ],
              [
                "invalid",
                "h > 1 m oppure NaN",
                "terminated se la base supera la quota limite o la posizione contiene NaN.",
                "d",
                "1",
                "",
                ""
              ]
            ],
            "formula": "",
            "name": "Termination",
            "sources": [
              [
                "Classe",
                "GetupTerminationsCfg",
                "getup/env_cfg.py / base_mdp.time_out e mdp.thrown."
              ],
              [
                "Funzione",
                "first_success_step()",
                "getup/success.py / solo benchmark. Cerca 50 passi consecutivi in piedi."
              ],
              [
                "Parametro esterno",
                "configs/task.yaml → invalid_base_height_m",
                "Altezza massima passata a thrown."
              ]
            ],
            "implementation": {
              "call": "TerminationManager.compute()",
              "file": "isaaclab/managers/termination_manager.py",
              "result": "terminated OR truncated [B]"
            },
            "bindings": [
              [
                "function",
                "isaaclab.envs.mdp",
                "time_out(env)"
              ],
              [
                "function",
                "getup.mdp",
                "thrown(env, max_height)"
              ]
            ]
          },
          "info": {
            "id": "gg7k22w6y9",
            "type": "info",
            "x": 0,
            "y": 0,
            "desc": "Statistiche dei gestori raccolte al reset. Sono informazioni diagnostiche separate dai sensori della policy.",
            "rows": [
              [
                "extras[\"log\"]",
                "dict",
                "Metriche degli episodi conclusi e dei gestori.",
                "",
                "",
                "",
                ""
              ]
            ],
            "formula": "",
            "name": "Info",
            "sources": [
              [
                "Metodo",
                "ManagerBasedRLEnv._reset_idx()",
                "isaaclab/envs/manager_based_rl_env.py"
              ]
            ]
          },
          "state": {
            "id": "b0588az005",
            "type": "custom",
            "x": 0,
            "y": 0,
            "desc": "37 componenti cinematiche per robot. Contatti, memoria delle azioni e contatori sono gestiti separatamente.",
            "rows": [
              [
                "root_pos_w",
                "",
                "Posizione della base nel mondo [m].",
                "p",
                "3",
                "",
                ""
              ],
              [
                "root_quat_w",
                "",
                "Orientamento della base nel mondo.",
                "Q",
                "4",
                "",
                ""
              ],
              [
                "root_lin_vel_w",
                "",
                "Velocità lineare nel mondo [m/s].",
                "v",
                "3",
                "",
                ""
              ],
              [
                "root_ang_vel_w",
                "",
                "Velocità angolare nel mondo [rad/s].",
                "ω",
                "3",
                "",
                ""
              ],
              [
                "joint_pos",
                "",
                "Angoli misurati [rad].",
                "q",
                "12",
                "",
                ""
              ],
              [
                "joint_vel",
                "",
                "Velocità articolari [rad/s].",
                "q̇",
                "12",
                "",
                ""
              ]
            ],
            "formula": "",
            "name": "Stato",
            "sources": [
              [
                "Espressione",
                "robot = env.scene[\"robot\"]",
                "Istanza di Articulation che rappresenta il Go2."
              ],
              [
                "Proprietà",
                "robot.data",
                "Fornisce i dati del robot. Le proprietà restituiscono ProxyArray, accessibili come tensori tramite .torch."
              ],
              [
                "File",
                "isaaclab/assets/articulation/base_articulation_data.py",
                "Interfaccia BaseArticulationData di Isaac Lab."
              ]
            ],
            "bindings": [
              [
                "property",
                "BaseArticulationData",
                "robot.data.root_pos_w.torch"
              ],
              [
                "property",
                "BaseArticulationData",
                "robot.data.root_quat_w.torch"
              ],
              [
                "property",
                "BaseArticulationData",
                "robot.data.root_lin_vel_w.torch"
              ],
              [
                "property",
                "BaseArticulationData",
                "robot.data.root_ang_vel_w.torch"
              ],
              [
                "property",
                "BaseArticulationData",
                "robot.data.joint_pos.torch"
              ],
              [
                "property",
                "BaseArticulationData",
                "robot.data.joint_vel.torch"
              ]
            ]
          },
          "reset": {
            "id": "r",
            "type": "reset",
            "x": 0,
            "y": 30,
            "desc": "Go2GetupCfg registra reset_pose in modalità reset. Il gestore passa il simulatore e gli indici dei robot da reinizializzare.",
            "rows": [
              [
                "env",
                "ManagerBasedRLEnv",
                "Ambiente condiviso con scena, robot e sensori.",
                "",
                "",
                "",
                ""
              ],
              [
                "env_ids",
                "[K]",
                "Indici dei K robot selezionati. Un reset parziale lascia invariati gli altri.",
                "I",
                "",
                "",
                ""
              ]
            ],
            "formula": "",
            "name": "Reset",
            "sources": [
              [
                "Metodo",
                "Go2GetupCfg.__post_init__()",
                "getup/env_cfg.py / events.reset_pose"
              ],
              [
                "Metodo",
                "ManagerBasedRLEnv._reset_idx()",
                "isaaclab/envs/manager_based_rl_env.py"
              ]
            ],
            "bindings": [
              [
                "argument",
                "reset_mixed",
                "env"
              ],
              [
                "argument",
                "reset_mixed",
                "env_ids"
              ]
            ]
          },
          "params": {
            "id": "sj1n8t0nsv",
            "type": "custom",
            "x": 0,
            "y": 0,
            "desc": "Ogni robot ha probabilità indipendente di iniziare in aria.",
            "rows": [
              [
                "drop_share",
                "0.5",
                "Probabilità di sostituire la posa campionata con una caduta.",
                "p",
                "1",
                "",
                ""
              ],
              [
                "drop_height",
                "0.35 … 0.60 m",
                "Intervallo uniforme della quota di caduta.",
                "h",
                "2",
                "",
                ""
              ],
              [
                "joint_offset",
                "±0.8 rad",
                "Scostamento da q₀ limitato ai limiti morbidi, solo in caduta.",
                "Δq",
                "1",
                "",
                ""
              ],
              [
                "spin",
                "±2 rad/s",
                "Intervallo di ogni componente della velocità angolare in caduta.",
                "ω",
                "1",
                "",
                ""
              ],
              [
                "xy_range",
                "±0.2 m",
                "Traslazione nel piano solo per le pose a terra.",
                "",
                "1",
                "",
                ""
              ]
            ],
            "formula": "",
            "name": "Parametri iniziali",
            "sources": [
              [
                "File",
                "getup/env_cfg.py",
                "drop_share e drop_height"
              ],
              [
                "File",
                "getup/mdp.py",
                "Valori predefiniti delle funzioni di reset."
              ]
            ],
            "bindings": [
              [
                "config",
                "Go2GetupCfg",
                "events.reset_pose.params[\"drop_share\"]"
              ],
              [
                "config",
                "Go2GetupCfg",
                "events.reset_pose.params[\"drop_height\"]"
              ],
              [
                "argument",
                "reset_mixed",
                "joint_offset"
              ],
              [
                "argument",
                "reset_mixed",
                "spin"
              ],
              [
                "argument",
                "reset_from_fallen_poses",
                "xy_range"
              ]
            ]
          },
          "dataset": {
            "id": "cosaqeenzi",
            "type": "custom",
            "x": 0,
            "y": 0,
            "desc": "11.704 pose sintetiche stabilizzate. Il reset legge tre array e li conserva in env._getup_poses su env.device come float32.",
            "rows": [
              [
                "height",
                "[N]",
                "Quota della base rispetto al suolo, in metri.",
                "h",
                "1",
                "",
                ""
              ],
              [
                "quat",
                "[N, 4]",
                "Orientamento della base prima della rotazione casuale.",
                "Q",
                "4",
                "",
                ""
              ],
              [
                "joint_pos",
                "[N, 12]",
                "Angoli dei giunti in radianti.",
                "q",
                "12",
                "",
                ""
              ]
            ],
            "formula": "",
            "name": "Dataset",
            "sources": [
              [
                "Parametro esterno",
                "configs/task.yaml → datasets.train",
                "Percorso passato a reset_mixed come dataset."
              ],
              [
                "Dataset",
                "configs/fallen_poses_train.npz",
                "Selezionato da datasets.train in configs/task.yaml."
              ],
              [
                "Funzione",
                "cmd_synthetic()",
                "scripts/make_fallen_poses.py"
              ],
              [
                "Classe",
                "Go2SettleCfg",
                "getup/env_cfg.py / simulazione di assestamento."
              ]
            ],
            "bindings": [
              [
                "dataset",
                "fallen_poses_train.npz",
                "d[\"height\"]"
              ],
              [
                "dataset",
                "fallen_poses_train.npz",
                "d[\"quat\"]"
              ],
              [
                "dataset",
                "fallen_poses_train.npz",
                "d[\"joint_pos\"]"
              ]
            ]
          },
          "simulator": {
            "id": "erklery5tk",
            "type": "step",
            "x": 0,
            "y": 0,
            "desc": "Prima campiona una posa per ogni robot. Aggiunge yaw casuale e 5 mm alla quota, azzera le velocità. Poi sostituisce le pose selezionate per la caduta con orientamento casuale e spin.",
            "rows": [],
            "formula": "",
            "name": "Reset",
            "sources": [
              [
                "Funzione",
                "reset_from_fallen_poses()",
                "getup/mdp.py / carica, campiona e scrive le pose a terra."
              ],
              [
                "Metodo",
                "ManagerBasedEnv.reset()",
                "Il reset pubblico restituisce osservazioni ed extras dopo le scritture nel simulatore."
              ]
            ],
            "implementation": {
              "call": "reset_mixed(env, env_ids, dataset, drop_share, drop_height)",
              "file": "getup/mdp.py",
              "result": "None"
            }
          },
          "resetInfo": {
            "id": "kbb4yii9qt",
            "type": "info",
            "x": 0,
            "y": 0,
            "desc": "Statistiche dei gestori raccolte al reset. Sono informazioni diagnostiche separate dai sensori della policy.",
            "rows": [
              [
                "extras[\"log\"]",
                "dict",
                "Metriche degli episodi conclusi e dei gestori.",
                "",
                "",
                "",
                ""
              ]
            ],
            "formula": "",
            "name": "Info reset",
            "sources": [
              [
                "Metodo",
                "ManagerBasedRLEnv._reset_idx()",
                "isaaclab/envs/manager_based_rl_env.py"
              ]
            ]
          }
        },
        "overrides": {},
        "schemaVersion": 1,
        "display": {
          "guide": "getup/__init__.py registra Getup-Go2-Priv. Go2GetupCfg configura ManagerBasedRLEnv. GetupPrivPPORunnerCfg configura PPO.\n\nReset\nK dei B robot paralleli vengono reinizializzati. Il dataset esterno contiene N = 11.704 pose. Ogni robot ha probabilità 0.5 di partire in caduta.\n\nControllo\nLa policy usa 42 osservazioni e produce 12 comandi ogni 20 ms. Lo stato cinematico ha 37 componenti. La reward usa anche sensori di contatto e misure del simulatore.\n\nValutazione\nGo2GetupEvalCfg disabilita reset_mixed. Il valutatore imposta le pose di test e osserva 300 passi. Il successo richiede 50 passi consecutivi in piedi. Il bonus di training è invece assegnato a ogni singolo passo valido.\n\nVarianti\nSym condivide gli ingressi fra le due reti. DR randomizza anche attrito, massa, coppia e ritardo. DRGentle aumenta le penalità di velocità articolare e impatto.\n\nhttps://github.com/boorgoof/go2_fall_recovery/tree/9fae27a",
          "policy": "PPO",
          "control": "Joint targets  q*  [B, 12]  rad",
          "resetState": "Base pose [K, 7], velocity [K, 6]\nJoint angles [K, 12], speeds [K, 12]",
          "stepState": "Base pose [B, 7], velocity [B, 6]\nJoint angles [B, 12], speeds [B, 12]",
          "batch": "B = parallel robots     K = robots being reset     N = dataset poses",
          "summary": "Getup-Go2-Priv   /   50 Hz   /   6 s per tentativo"
        },
        "notes": {},
        "layouts": {
          "reset": {
            "items": [
              {
                "id": "reset",
                "title": "Reset configuration",
                "inside": true,
                "arrow": "env, env_ids [K]"
              },
              {
                "id": "params",
                "title": "Parameters",
                "inside": true,
                "arrow": "drop_share, drop_height\njoint_offset, spin, xy_range"
              },
              {
                "id": "dataset",
                "title": "Dataset",
                "inside": false,
                "arrow": "quat [N, 4], height [N]\njoint_pos [N, 12]"
              }
            ],
            "styles": {}
          },
          "step": {
            "items": [],
            "styles": {}
          }
        },
        "limitSet": true,
        "bindingVersion": 1,
        "benchmarkAdded": true,
        "run": {
          "title": "Go2 in valutazione, posa 0 sul dorso",
          "algorithm": "PPO / Priv / seed 0",
          "firstStep": 300,
          "description": "Getup-Go2-Eval, test nominale. Quota iniziale da configs/fallen_poses_test.npz più 5 mm. Quota finale ed energia da results/eval.csv. I passi 1–299 e i valori indicati con — non sono registrati.",
          "start": "h₀ = 0.06198997 m",
          "reset": {},
          "columns": [
            "Elapsed (s)",
            "Energy (J)",
            "Success"
          ],
          "moves": [
            [
              "",
              "h₃₀₀ = 0.29548576 m",
              "",
              "6.00",
              "250.86353",
              "1"
            ]
          ],
          "frames": [
            {
              "note": "results/eval.csv / policy priv, seed 0, nominal, test, pose_id 0, repeat 0. Energia cumulativa. La quota è relativa al suolo."
            }
          ],
          "end": "Limite di 6 s",
          "map": "",
          "legend": ""
        }
      },
      "links": {},
      "uml": [
        [
          "ManagerBasedRLEnv",
          "class",
          "scene, sim, managers",
          "step(action)\n_reset_idx(env_ids)",
          "",
          "",
          "isaaclab/envs/manager_based_rl_env.py"
        ],
        [
          "Go2GetupCfg",
          "config",
          "sim.dt, decimation\nevents.reset_pose",
          "__post_init__()",
          "0",
          "configures",
          "getup/env_cfg.py"
        ],
        [
          "GetupObservationsCfg",
          "config",
          "policy, critic",
          "",
          "1",
          "observations",
          "getup/env_cfg.py"
        ],
        [
          "GetupRewardsCfg",
          "config",
          "4 bonus, 6 penalties",
          "",
          "1",
          "rewards",
          "getup/env_cfg.py"
        ],
        [
          "GetupTerminationsCfg",
          "config",
          "time_out, invalid",
          "",
          "1",
          "terminations",
          "getup/env_cfg.py"
        ],
        [
          "reset_mixed",
          "function",
          "dataset, drop_share",
          "reset_from_fallen_poses()",
          "1",
          "reset event",
          "getup/mdp.py"
        ],
        [
          "GetupPrivPPORunnerCfg",
          "config",
          "clip_actions, obs_groups",
          "__post_init__()",
          "0",
          "PPO runner config",
          "getup/agent_cfg.py"
        ]
      ],
      "code": {
        "config": "getup.env_cfg.Go2GetupCfg",
        "runtime": "isaaclab.envs.ManagerBasedRLEnv",
        "method": "ManagerBasedRLEnv.step(action)",
        "physics": "self.sim.step(render=False) — Newton / MuJoCo-Warp",
        "reset": "getup.mdp.reset_mixed"
      }
    }
  ],
  "active": "gglsd377kr",
  "notationVersion": 1,
  "modelVersion": 1,
  "go2Revision": "9fae27a"
};
