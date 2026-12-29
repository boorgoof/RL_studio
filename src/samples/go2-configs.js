// Configuration snapshots from boorgoof/go2_fall_recovery, revision 9fae27a.
// Build the sample once. The editor always works on independent environment data.
function buildGo2Environments(project) {
  const base=project.environments[0];
  const training=base.episode;
  const benchmark=training.run;
  delete training.run;
  const cfgFile="getup/env_cfg.py";
  const evaluator="evaluation/evaluate.py";
  const baseGuide="getup/__init__.py associa il task alla configurazione. Prima del reset, gym.make crea ManagerBasedRLEnv con i gestori definiti in getup/env_cfg.py. La configurazione non è un tensore passato alla policy.";
  const loop="A ogni step la policy legge 42 osservazioni e genera 12 comandi. L’ambiente avanza di 20 ms, calcola reward, fine episodio e nuove osservazioni. Durante il training il runner PPO raccoglie più step e poi aggiorna i pesi.";
  const sources="https://github.com/boorgoof/go2_fall_recovery/tree/9fae27a";
  const original=training.display.guide;
  training.display.summary="Getup-Go2-Priv / Sym   —   Training";
  training.display.guide=[baseGuide,loop,
    "Priv e Sym usano lo stesso ambiente e lo stesso reset. Cambia il runner in getup/agent_cfg.py. In Sym anche il critico usa le osservazioni della policy. Play esegue un checkpoint con il task scelto.",
    original].join("\n\n");
  const variant=(id,suffix,role)=>{
    const env=structuredClone(base);
    env.id=id;
    env.name="Go2Getup"+suffix+"Cfg";
    env.code.config="getup.env_cfg."+env.name;
    env.episode.display.summary="Getup-Go2-"+suffix+"   —   "+role;
    env.uml[1][0]=env.name;
    return env;
  };
  function randomized(gentle){
    const suffix=gentle?"DRGentle":"DR";
    const env=variant(gentle?"go2gentle":"go2dr",suffix,gentle?"Training con penalità maggiori":"Training con randomizzazione");
    const e=env.episode, f=e.fields, runner="Getup"+suffix+"PPORunnerCfg";
    const change=gentle?"GetupGentleRewardsCfg moltiplica per 10 i pesi di joint_overspeed e trunk_impact. Gli altri otto termini rimangono invariati.":"La reward conserva i pesi di GetupRewardsCfg.";
    e.display.guide=[baseGuide,
      env.name+" eredita il reset misto di Go2GetupCfg. All’avvio il terreno riceve attrito 0.15. A ogni reset si estraggono attrito del robot, massa aggiuntiva, limite di coppia e ritardo per ciascun robot.",
      loop,"Durante lo step, il ritardo seleziona un comando dalla memoria. L’osservazione contiene l’azione effettivamente applicata. "+change,
      "Il benchmark riparte dal checkpoint Priv dopo 2.500 iterazioni e prosegue per 1.500 iterazioni con "+runner+" (scripts/train_all.sh).",sources].join("\n\n");
    f.reset.desc=env.name+" eredita events.reset_pose da Go2GetupCfg. Gli eventi di randomizzazione sono separati da reset_mixed.";
    f.reset.sources.unshift(["Metodo","Go2GetupDRCfg.__post_init__()",cfgFile]);
    f.params.desc="drop_share e drop_height configurano reset_mixed. Gli intervalli DR configurano gli altri eventi e il gestore delle azioni.";
    for(const [key,value,desc] of [
      ["friction","0.15 … 1.0","Coefficiente di attrito delle superfici del robot."],
      ["mass_add_kg","−1 … 8 kg","Massa aggiunta alla base."],
      ["torque_scale","0.6 … 1.0","Fattore applicato alla coppia massima e di saturazione."],
      ["delay_steps","0 … 3","Ritardo intero del comando, da 0 a 60 ms."]
    ]){
      f.params.rows.push([key,value,desc,"","1","",""]);
      f.params.bindings.push(["constant",cfgFile,'DR["'+key+'"]']);
    }
    e.layouts.reset.items.find(x=>x.id==="params").arrow="Pose parameters and DR ranges";
    f.simulator.desc+=" Nello stesso reset, eventi distinti variano attrito, massa e coppia. Il gestore delle azioni svuota la memoria e campiona il ritardo.";
    f.simulator.sources.push(["Funzione","randomize_friction(), randomize_torque_scale()","getup/mdp.py"],
      ["Funzione","base_mdp.randomize_rigid_body_mass()",cfgFile+" / events.add_base_mass"],
      ["Metodo","DelayedJointPositionAction.reset()","getup/actions.py"]);
    f.action.desc="Il wrapper limita i comandi a ±6. Per ciascun robot il gestore applica il comando di d passi prima.";
    f.action.implementation={call:"DelayedJointPositionAction.process_actions(actions)",file:"getup/actions.py",result:"None"};
    f.action.formula="q*ₜ = q₀ + 0.5 × clip(aₜ₋d, −6, 6)";
    f.action.explanation="Per t < d il comando ritardato è zero e il target è q₀. Con d = 2 un comando emesso a t raggiunge i giunti dopo 40 ms.";
    f.action.sources[0][2]="getup/agent_cfg.py / "+runner;
    f.obs.rows.at(-1)[2]="Ultimo comando applicato ai giunti dopo il ritardo.";
    f.obs.bindings[f.obs.rows.length-1]=["function","getup.mdp","last_applied_action(env)"];
    f.policy.desc=runner+" prosegue l’addestramento PPO con dinamica variabile per episodio.";
    f.policy.sources[0][1]=runner;
    f.policy.bindings.forEach(b=>b[1]=runner);
    f.policy.rows[1][2]="Default ereditato. Il benchmark riprende il checkpoint Priv e usa ITERS=1500 per la seconda fase.";
    env.uml[6][0]=runner;
    env.uml.push(["DelayedJointPositionAction","class","delay, _hist","reset(env_ids)\nprocess_actions(actions)","1","action delay","getup/actions.py"]);
    if(gentle){
      f.reward.desc=change;
      f.reward.sources.unshift(["Classe","GetupGentleRewardsCfg",cfgFile]);
      for(const row of f.reward.rows)if(["joint_overspeed","trunk_impact"].includes(row[0]))row[1]=String(Number(row[1])*10);
      env.uml[3][0]="GetupGentleRewardsCfg";
    }
    return env;
  }

  const evaluation=variant("go2eval","Eval","Valutazione a pesi fissi");
  const e=evaluation.episode, f=e.fields;
  e.run=benchmark;
  e.display.policy="Inference";
  e.display.feedbackMode="inference";
  e.display.guide=[baseGuide,
    "Go2GetupEvalCfg disabilita events.reset_pose, add_base_mass e base_com. Resta il rumore delle osservazioni. Il valutatore imposta direttamente una posa per robot dopo env.reset().",
    "evaluation/evaluate.py / run_episodes() esegue 300 azioni in 6 s. Il timeout della configurazione è invece 1.000 s. Il limite disegnato qui rappresenta il ciclo esterno di misura.",
    "La policy usa i pesi caricati. Il valutatore scarta la reward e misura stabilità, energia e picchi. Servono 50 passi consecutivi in piedi e nessuno stato invalido. Example contiene le misure disponibili della posa 0.",sources].join("\n\n");
  evaluation.code.reset="evaluation.evaluate.run_episodes";
  f.reset.desc="Go2GetupEvalCfg eredita la dinamica di recupero ma disattiva tre eventi. Il valutatore scrive le pose dopo env.reset().";
  f.reset.rows=["reset_pose","add_base_mass","base_com"].map((key,i)=>["events."+key,"None",["Nessun reset misto.","Massa nominale.","Centro di massa nominale."][i]]);
  f.reset.bindings=f.reset.rows.map(([key])=>["config",evaluation.name,key]);
  f.reset.sources=[["Metodo","Go2GetupEvalCfg.__post_init__()",cfgFile]];
  f.params.desc="Il valutatore inizializza contemporaneamente tutti i robot.";
  f.params.rows=[["offset","0.005 m","Margine aggiunto alla quota della posa."],["root_velocity","zeros [B, 6]","Velocità lineare e angolare iniziali."],["joint_velocity","zeros [B, 12]","Velocità articolari iniziali."]];
  delete f.params.bindings;
  f.params.sources=[["Funzione","run_episodes()",evaluator]];
  f.dataset.desc="Test nominale con 400 pose riservate alla valutazione. Una posa per robot, nello stesso ordine per tutte le policy.";
  f.dataset.sources=[["Dataset","configs/fallen_poses_test.npz",evaluator+' / DATASETS["test"]']];
  f.dataset.rows[1][2]="Orientamento salvato, senza rotazione casuale.";
  f.dataset.bindings=f.dataset.rows.map(([key])=>["dataset","fallen_poses_test.npz",'poses["'+key+'"]']);
  f.simulator.desc="Dopo env.reset(), run_episodes scrive la posa, azzera le velocità, resetta il gestore delle azioni e ricalcola le osservazioni prima della prima azione.";
  f.simulator.implementation={call:"run_episodes(env, wrapped, policy, poses, task, delay=0)",file:evaluator,result:"Metriche per robot alla fine del ciclo"};
  f.simulator.sources=[["Metodo","rob.write_root_pose_to_sim_index()",evaluator],["Metodo","rob.write_joint_position_to_sim_index()",evaluator],["Metodo","env.observation_manager.compute()",evaluator]];
  f.resetInfo.desc="Il valutatore usa le osservazioni ricalcolate dopo la scrittura della posa. Le metriche vengono raccolte durante il test.";
  e.layouts.reset.items[0].arrow="Disabled reset events";
  Object.assign(e.layouts.reset.items[1],{inside:false,arrow:"Height offset and zero velocities"});
  f.policy.desc="Il checkpoint produce 12 comandi a partire da 42 osservazioni. Il valutatore può introdurre un ritardo prima di wrapped.step().";
  f.policy.feedback="La prossima osservazione guida l’azione successiva. Nessun aggiornamento PPO durante il test.";
  f.policy.implementation={call:"policy(obs)",file:evaluator,result:"action [B, 12]"};
  f.policy.rows=[];f.policy.bindings=[];
  f.policy.sources=[["Funzione","run_episodes()",evaluator+" / torch.inference_mode()"]];
  f.transition.desc="Il valutatore chiama wrapped.step(delayed(policy(obs))) e legge osservazioni e dones. Ogni azione avanza quattro passi fisici.";
  f.transition.explanation="6 s / 0.020 s = 300 chiamate a step nel ciclo del valutatore.";
  f.transition.sources.push(["Funzione","run_episodes()",evaluator]);
  f.reward.desc="Il gestore calcola la stessa reward del training. Il valutatore la scarta e misura il successo con first_success_step().";
  f.done.desc="Il valutatore continua per 300 step e conserva l’invalidità di ogni robot. Il limite di misura non è un segnale truncated.";
  f.done.rows[0][1]="1.000 s";
  f.done.rows[0][2]="Timeout interno oltre la durata della prova di 6 s.";
  f.done.sources.push(["Funzione","run_episodes()",evaluator]);
  evaluation.uml[1][2]="events.reset_pose = None\nepisode_length_s = 1000";
  evaluation.uml[5]=["run_episodes","function","poses, task, delay","env.reset()\nwrapped.step()","0","evaluates",evaluator];
  evaluation.uml[6]=["first_success_step","function","standing, hold","","5","success metric","getup/success.py"];
  project.environments.push(randomized(false),randomized(true),evaluation);
  project.go2Variants=1;
}
buildGo2Environments(go2Project);

// Add missing samples once. Leave user-created environments and edited recordings alone.
function installGo2Variants(project){
  if(project.go2Variants || project.go2Revision!==go2Project.go2Revision)return;
  const list=project.environments;
  const base=list?.find(env=>env.name==="Go2GetupCfg");
  if(!base)return;
  for(const template of go2Project.environments.slice(1)){
    if(list.some(env=>env.id===template.id||env.name.toLowerCase()===template.name.toLowerCase()))continue;
    const copy=structuredClone(template);
    list.push(copy);
    if(copy.episode.run && !base.episode.otherRuns?.length &&
        JSON.stringify(base.episode.run)===JSON.stringify(copy.episode.run)){
      delete base.episode.run;
    }
  }
  const display=base.episode.display;
  if(display.summary==="Getup-Go2-Priv   /   50 Hz   /   6 s per tentativo")
    display.summary=go2Project.environments[0].episode.display.summary;
  project.go2Variants=1;
}
