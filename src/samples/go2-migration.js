const refs = {
  producer: "Classe, funzione o produttore",
  format: "Tipo e formato",
  location: "File e punto di accesso",
};
function documentGo2(p) {
  if (p.modelVersion) return;
  p.modelVersion = 1;
  if (!p.views[1].nodes.some((n) => n.id === "ground")) return;
  for (const e of p.environments) {
    const f = e.episode.fields;
    if (f.action.id !== "a" || f.transition.id !== "s") continue;
    const add = (k, producer, format, location) =>
      Object.assign(f[k], { producer, format, location });
    add(
      "action",
      "JointPositionAction usa default_joint_pos come offset",
      "12 comandi della policy → 12 angoli target in rad",
      "Isaac Lab: robots/unitree.py → UNITREE_GO2_CFG.init_state.joint_pos\nenvs/mdp/actions/joint_actions.py → JointPositionAction\nresults/env/standing_reference.json → joint_names e default_joint_pos",
    );
    if (f.action.explanation?.startsWith("L’azione scalata di 0.5"))
      f.action.explanation =
        "q₀ è il vettore dei 12 angoli di riferimento del modello, non la posa estratta al reset. q è la posizione misurata e q* è il target.\nEsempio FL_hip_joint: q₀ = 0.1 rad, a = 0.4 ⇒ q* = 0.3 rad. Il giunto raggiunge il target attraverso la dinamica.";
    if (f.action.formula === "q* = q₀ + 0.5 × aₜ")
      f.action.formula = "q* = q₀ + 0.5 × clip(aₜ, −6, 6)";
    add(
      "transition",
      "Go2GetupCfg configura il passo di controllo",
      "Una decisione ogni 20 ms nella configurazione base",
      "getup/env_cfg.py → Go2GetupCfg.__post_init__\nIsaac Lab: envs/manager_based_rl_env.py → step()",
    );
    add(
      "reset",
      "Go2GetupCfg.__post_init__ registra events.reset_pose",
      "EventTerm in modalità reset",
      "getup/env_cfg.py → Go2GetupCfg\nconfigs/task.yaml → datasets.train",
    );
    add(
      "simulator",
      "Funzione di modulo chiamata dall’EventManager",
      "Scrive stato della base e dei giunti negli ambienti selezionati",
      "getup/mdp.py → reset_mixed() → reset_from_fallen_poses()",
    );
    if (f.simulator.desc === "Campiona una posa a terra o una caduta")
      f.simulator.desc =
        "Ramo a terra: estrae una riga, varia yaw e posizione XY, aggiunge 5 mm alla quota e azzera le velocità.\nRamo in aria: genera direttamente orientamento, spin e angoli casuali.";
    add(
      "params",
      "Go2GetupCfg e argomenti di reset_mixed",
      "Parametri di campionamento",
      "getup/env_cfg.py e getup/mdp.py",
    );
    add(
      "dataset",
      "Go2SettleCfg configura Getup-Go2-Settle. cmd_synthetic() fa cadere il robot e attende che si fermi.",
      "Archivio NumPy NPZ compresso con 11 704 pose di training. Ogni riga dei diversi array descrive la stessa posa.",
      "scripts/make_fallen_poses.py → cmd_synthetic() e settle()\nconfigs/fallen_poses_train.npz\ngetup/mdp.py → np.load() → torch.as_tensor()",
    );
    if (!f.dataset.rows.length && f.dataset.desc === "fallen_poses_train.npz") {
      f.dataset.desc =
        "Pose sintetiche stabilizzate. Il reset usa i primi tre array.";
      f.dataset.rows = [
        ["height", "N", "Quota della base in metri"],
        ["quat", "N × 4", "Orientamento della base"],
        ["joint_pos", "N × 12", "Angoli della posa caduta in rad"],
        ["g_b", "N × 3", "Gravità nel frame della base"],
      ].map(([name, shape, desc]) => [
        name,
        shape,
        desc,
        "",
        "",
        "",
        "float32",
      ]);
      f.dataset.explanation =
        "N = 11 704. Altri campi: category (testo per posa), source e seed (metadati scalari). Le 400 pose di test sono separate.";
    }
    add(
      "state",
      "Articulation.data",
      "Stato fisico sintetizzato per robot",
      "getup/mdp.py → _robot(env).data",
    );
    add(
      "obs",
      "GetupObservationsCfg.PolicyCfg",
      "42 componenti per robot nella policy base",
      "getup/env_cfg.py → GetupObservationsCfg",
    );
    add(
      "reward",
      "GetupRewardsCfg e RewardManager.compute",
      "Uno scalare per robot e per step",
      "getup/env_cfg.py → pesi\ngetup/mdp.py → termini del compito",
    );
    add(
      "done",
      "GetupTerminationsCfg",
      "Due flag booleani per ambiente",
      "getup/env_cfg.py → time_out e invalid\ngetup/mdp.py → thrown()",
    );
    add(
      "policy",
      "GetupPrivPPORunnerCfg o GetupSymPPORunnerCfg",
      "MLP da 42 ingressi a 12 azioni",
      "getup/agent_cfg.py",
    );
    for (const k of ["info", "resetInfo"])
      add(
        k,
        "ManagerBasedRLEnv",
        "Dizionario extras",
        "Isaac Lab: envs/manager_based_rl_env.py",
      );
    e.uml = [
      [
        "ManagerBasedRLEnv",
        "classe",
        "action_manager\nreward_manager",
        "step(action)\n_reset_idx(env_ids)",
        "",
        "",
        "Isaac Lab",
      ],
      [
        "Go2GetupCfg",
        "configurazione",
        "events.reset_pose\ndecimation = 4",
        "__post_init__()",
        "0",
        "configura",
        "getup/env_cfg.py",
      ],
      [
        "Go2GetupDRCfg",
        "configurazione",
        "friction, mass, delay",
        "__post_init__()",
        "1",
        "estende",
        "getup/env_cfg.py",
      ],
      [
        "Go2GetupDRGentleCfg",
        "configurazione",
        "GetupGentleRewardsCfg",
        "__post_init__()",
        "2",
        "estende",
        "getup/env_cfg.py",
      ],
      [
        "Go2GetupEvalCfg",
        "configurazione",
        "test pose",
        "__post_init__()",
        "1",
        "estende",
        "getup/env_cfg.py",
      ],
      [
        "reset_mixed",
        "funzione",
        "dataset, drop_share",
        "reset_from_fallen_poses()",
        "1",
        "registrata da",
        "getup/mdp.py",
      ],
      [
        "fallen_poses_train.npz",
        "dati",
        "height, quat, joint_pos",
        "np.load()",
        "5",
        "letto da",
        "configs/",
      ],
      [
        "Go2SettleCfg",
        "configurazione",
        "limp = True",
        "Getup-Go2-Settle",
        "6",
        "usata per generare",
        "scripts/make_fallen_poses.py",
      ],
      [
        "JointPositionAction",
        "classe",
        "offset = default_joint_pos",
        "process_actions()",
        "0",
        "usata da",
        "Isaac Lab",
      ],
      [
        "GetupRewardsCfg",
        "configurazione",
        "10 termini",
        "upright(), standing_bonus()",
        "1",
        "usata da",
        "getup/env_cfg.py",
      ],
    ];
  }
}
