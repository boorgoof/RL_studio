// Materialize the examples once. All subsequent edits live in the episode.
function separateRunNotes(e) {
  if(e.fields.transition.id!=="lake4" || e.exampleSeparated) return;
  e.exampleSeparated=true;
  if(e.display.summary==="Deterministic reference run") e.display.summary="";
  if(!e.run)return;
  e.run.frames ??= e.run.moves.map(()=>({}));
  for(let j=0;j<getLegacyLake().path.length-1;j++){
    const parts=[];
    for(const [k,i] of [["policy",j],["action",j+1],["done",j+1]]){
      const id=i+":"+k, rows=lakeNotes(k,i);
      if(JSON.stringify(e.notes[id])!==JSON.stringify(rows))continue;
      if(e.run.moves[j]?.[1]!==String(getLegacyLake().path[j+1]) || e.run.moves[j][0]!==getLegacyLake().directions[getLegacyLake().best(getLegacyLake().path[j])])continue;
      parts.push(...rows.map(row=>row.join("  /  ")));
      delete e.notes[id];
    }
    if(parts.length){
      const frame=e.run.frames[j]??={};
      frame.note=[frame.note,...parts].filter(Boolean).join("\n");
    }
  }
}
function seedLakeValues(e) {
  if(e.fields.transition.id!=="lake4") return;
  if(!e.quantityExampleInitialized){
    e.quantityExampleInitialized=true;
    const direction=JSON.stringify(["action","direction",0]);
    for(const demo of [e.run,...(e.otherRuns||[])]){
      if(!demo || demo.start!=="0" || demo.moves.length!==getLegacyLake().path.length-1 ||
        !demo.moves.every(([a,s],j)=>s===String(getLegacyLake().path[j+1])&&a===getLegacyLake().directions[getLegacyLake().best(getLegacyLake().path[j])]))continue;
      demo.algorithm??="Q-learning";
      demo.frames??=[];
      demo.moves.forEach(([action],j)=>{
        const state=getLegacyLake().path[j], frame=demo.frames[j]??={};
        const formula="argmaxₐ Q("+state+", a)";
        const previous=["a"+"₀₁₂₃₄₅₆₇₈₉"[j],formula,action];
        const oldIndex=frame.calculations?.findIndex(row=>row.every((v,k)=>v===previous[k]))??-1;
        if((!e.calculationsInitialized||oldIndex>=0)&&!frame.formulas?.[direction]){
          (frame.formulas??={})[direction]=formula;
          if(oldIndex>=0)frame.calculations.splice(oldIndex,1);
        }
      });
    }
  }
  if(e.sampleValuesInitialized)return;
  e.sampleValuesInitialized=true;
  const r=e.run;
  if(!r || r.start!=="0" || r.moves.length!==getLegacyLake().path.length-1 ||
    !r.moves.every(([a,s],j)=>s===String(getLegacyLake().path[j+1]) && a===getLegacyLake().directions[getLegacyLake().best(getLegacyLake().path[j])]))return;
  if(!e.otherRuns && r.map===getLegacyLake().tiles.match(/.{4}/g).join("\n")){
    const sample=(cell,direction,note)=>({
      note,values:{
        [JSON.stringify(["obs","cell",0])]:String(cell),
        ...(direction==null?{}:{[JSON.stringify(["action","direction",0])]:String(direction)})
      }
    });
    e.otherRuns=[{
      title:"Caduta nella buca al secondo passo",algorithm:"Q-learning",end:"Hole",map:r.map,legend:r.legend,
      description:"Q(s, a) stima il ritorno scontato per la direzione scelta nella casella di partenza. Dalla casella 4 la scelta di andare a destra porta alla buca 5. La partita termina con ricompensa zero, anche se il limite è di sei passi.",
      start:"0",columns:["Q(s, a)"],reset:sample(0,null,"Partenza in alto a sinistra."),
      moves:[["Down","4","0",getLegacyLake().q[0][1].toFixed(3)],["Right","5","0",getLegacyLake().q[4][2].toFixed(3)]],
      frames:[sample(4,1,"Dalla casella 4 si può proseguire verso il basso."),sample(5,2,"L’azione esplorativa porta nella buca. Terminated = true, truncated = false.")]
    }];
  }
  r.reset??={};
  r.frames??=[];
  for(let t=0;t<=r.moves.length;t++){
    const f=t?(r.frames[t-1]??={}):r.reset;
    f.values??={};
    f.values[JSON.stringify(["obs","cell",0])]??=String(getLegacyLake().path[t]);
    if(t) f.values[JSON.stringify(["action","direction",0])]??=String(getLegacyLake().best(getLegacyLake().path[t-1]));
  }
}
// Retire only the three built-in notes, preserving custom sources and overrides.
function cleanLakeState(e){
  if(e.stateSourceVersion || e.fields.transition.id!=="frozenPython")return;
  const defaults=new Map([
    ["FrozenLake.reset()", "Inizializza entrambi gli attributi in solve.py."],
    ["FrozenLake.step(action)", "Aggiorna la posizione e incrementa il contatore."],
    ["FrozenLake.observe()", "Legge self.cell per produrre l’osservazione."]
  ]);
  const states=[e.fields.state,...Object.entries(e.overrides).filter(([id])=>id.endsWith(":state")).map(([,n])=>n)];
  for(const n of states){
    if(n.sources)n.sources=n.sources.filter(([kind,name,desc])=>kind!=="Metodo"||defaults.get(name)!==desc);
  }
  e.stateSourceVersion=1;
}
function prepareEpisode(e) {
  cleanLakeState(e);
  if(e.fields.transition.id==="frozenPython"&&!e.traceDetailsAdded){
    e.traceDetailsAdded=true;
    const template=frozenPythonProject.environments[0].episode;
    for(const run of [e.run,...(e.otherRuns||[])]){
      if(!run||run.signalNames)continue;
      const ref=[template.run,...template.otherRuns].find(item=>item.start===run.start &&
        JSON.stringify(item.moves)===JSON.stringify(run.moves));
      if(!ref)continue;
      run.signalNames={...ref.signalNames};
      [run.reset,...(run.frames||[])].forEach((frame,index)=>{
        const example=index?ref.frames[index-1]:ref.reset;
        if(!frame||!example)return;
        frame.values??={};
        for(const [key,value] of Object.entries(example.values)){
          const [group,name]=JSON.parse(key);
          if(["reset","state","simulator","params","dataset","transition"].includes(group)||name==="elapsed")
            frame.values[key]??=value;
        }
      });
    }
  }

  const feedback = new Map([
    ["s", "Dopo ogni azione, la nuova osservazione mostra al robot come è cambiata la posa e guida la prossima mossa. Durante l’addestramento PPO usa le reward e i segnali di fine episodio per stimare quali azioni hanno dato risultati migliori del previsto. Dopo aver raccolto più passi, aggiorna la policy per rendere quelle azioni più probabili in situazioni simili."],
    ["lake4", "Dopo una mossa, l’agente osserva la nuova casella e la ricompensa. In addestramento aggiorna Q per la casella di partenza e la direzione scelta. Il traguardo vale 1 e una buca vale 0. Sul ghiaccio sicuro conta anche il valore della migliore mossa successiva. Così il valore del traguardo si propaga alle caselle precedenti."],
  ]).get(e.fields.transition.id);
  if (feedback) {
    e.fields.policy.feedback ??= feedback;
    for (const n of Object.values(e.overrides))
      if (n.type === "policy") n.feedback ??= e.fields.policy.feedback;
  }
  if (e.schemaVersion) {
    separateRunNotes(e);
    seedLakeValues(e);
    seedLakeGrids(e);
    // Preserve all saved notes and explicit visibility choices.
    if (e.fields.transition.id === "s") {
      for (const n of [e.fields.policy, ...Object.values(e.overrides)]) {
        if (n.type === "policy" && n.tableTitle === "How PPO trains the two networks"
            && n.columns?.[0]?.join("/") === "Actor/Critic")
          n.showDetails ??= false;
      }
    }
    return;
  }
  const f = e.fields;
  const go = f.transition.id === "s",
    ice = f.transition.id === "lake4";
  for (const n of [...Object.values(f), ...Object.values(e.overrides)]) {
    if (!n.sources) n.sources = sourceRows(n);
  }
  e.schemaVersion = 1;
  e.display = {};
  e.notes = {};
  const items = [];
  e.layouts = { reset: { items, styles: {} }, step: { items: [], styles: {} } };
  const names = ice
    ? ["Reset configuration", "Parameters", "Map"]
    : ["Reset configuration", "Parameters", "Dataset"];
  const flows = ice
    ? ["Start\nCell 0", "Rules\nNo slipping", "Map\n4 × 4 tiles"]
    : go
      ? [
          "EventManager call\nenv, env_ids [K]",
          "Path, probability, range\ndataset, drop_share, drop_height",
          "NPZ → float32 cache\nquat [N, 4], height [N]\njoint_pos [N, 12]",
        ]
      : [];
  ["reset", "params", "dataset"].forEach((id, j) => {
    if (
      go ||
      ice ||
      f[id].desc ||
      f[id].formula ||
      f[id].rows.length ||
      f[id].sources?.length ||
      f[id].name !== slots[id][1]
    )
      items.push({
        id,
        title: names[j],
        inside: ice || (go && j < 2),
        arrow: flows[j] || "",
      });
  });
  if (go) {
    e.display = {
      guide: `Goal
Stand steadily for 50 consecutive steps within six seconds. Reset is excluded from the 300-step limit. An invalid state ends the attempt early.

 Reset
Training starts from a settled pose or a drop from 35–60 cm. Drops expose the robot to rolling and side poses.

 Action and simulation
The policy turns 42 observations into 12 commands. A command of 0.4 shifts a joint target by 0.2 rad. Go2GetupCfg defines the task. ManagerBasedRLEnv.step processes the action and advances physics by 20 ms before checking termination and computing reward.

 Success
Height ≥ 24 cm, tilt ≤ 15°, force ≥ 1 N on each foot, linear speed ≤ 0.3 m/s and angular speed ≤ 0.5 rad/s. The standing bonus applies to one step. Success requires a full uninterrupted second.

 PPO variants
Priv gives the critic extra information. Sym uses the same observations for the actor and critic. DR varies friction, mass, motor strength and delay. DR Gentle increases joint speed and impact penalties tenfold.
https://github.com/boorgoof/go2_fall_recovery/blob/9fae27a/BENCHMARK.md`,
      policy: "Actor",
      control: "Joint targets  q*  [B, 12]  (rad)",
      resetState:
        "Base pose [K, 7], velocity [K, 6]\nJoint angles [K, 12], speeds [K, 12]",
      stepState:
        "Base pose [B, 7], velocity [B, 6]\nJoint angles [B, 12], speeds [B, 12]",
      batch:
        "B = parallel robots     K = robots being reset     N = dataset poses",
      summary: "Training can end early. The benchmark runs 300 iterations.",
    };
    if (f.simulator.formula === "reset_mixed()")
      f.simulator.formula = "reset_mixed(env, env_ids, **params)";
    f.simulator.tableTitle = "Runtime call inside the environment";
    f.simulator.table = [
      [
        "Caller",
        "EventManager",
        "Calls reset_mixed(env, env_ids, **params). No policy action is required.",
      ],
      [
        "Selection",
        "env_ids [K]",
        "K is the number of robots being reset. A slice is converted to indices.",
      ],
      [
        "1. Sample",
        "reset_from_fallen_poses",
        "Loads the file into env._getup_poses on first use or path change. Samples one pose per selected robot.",
      ],
      [
        "2. Drop",
        "reset_mixed",
        "Overwrites the sampled pose for robots selected with probability drop_share.",
      ],
      [
        "Effect",
        "Simulator writes",
        "Updates the selected robots in place. The environment computes observations after the reset.",
      ],
    ];
    const roles = [
      ["Actor", "Critic"],
      [
        "Chooses how the robot moves",
        "Estimates future reward during training",
      ],
      [
        "The actor reads the robot’s angular velocity, gravity direction, joint positions relative to the default pose, joint velocities and previous action.",
        "The critic predicts the discounted sum of future rewards. It returns one value per robot. It never sends commands to the joints.",
      ],
      ["Output for each robot", "Two alternative training configurations"],
      [
        "The 42 inputs produce 12 commands, one per joint. The wrapper clips each command to the range [−6, 6]. The environment then converts it to a target angle, as shown in Action.",
        "GetupPrivPPORunnerCfg uses clean observations plus base velocity, height and contact forces.\nGetupSymPPORunnerCfg uses the same observations as the actor.",
      ],
    ];

    f.policy.showDetails = false;
    f.policy.columns = roles;
    f.policy.tableTitle = "How PPO trains the two networks";
    f.policy.table = [
      [
        "Architecture",
        "getup/agent_cfg.py",
        "Each network has three hidden layers with 256, 128 and 128 units. The actor and critic learn separate weights.",
      ],
      [
        "Learning feedback",
        "Rewards and value estimates",
        "PPO estimates whether the chosen actions performed better or worse than expected. It uses this signal to update the actor and trains the critic to predict returns more accurately.",
      ],
    ];
  }
  if (ice) {
    e.display = {
      kind: "integer",
      control: "Direction code",
      policy: "Q-table lookup",
      stepState: "Cell index  (integer)",
      resetState: "Cell index  (integer)",
      summary: "Deterministic reference run",
      batch: "",
    };
    const { path, q, best, tiles, directions } = lake;
    e.run = {
      title: "Traguardo in sei mosse",
      map: tiles.match(/.{4}/g).join("\n"),
      legend: "S = start   H = hole   G = goal   Blue = visited ice",
      start: "0",
      columns: ["Q(s, a)"],
      end: "Goal",
      description:
        "Dopo 5.000 episodi di addestramento la policy sceglie la direzione con il valore Q più alto. Q(s, a) stima il ritorno scontato a partire dalla casella s scegliendo la direzione a. Reward indica la ricompensa immediata della mossa.\n\nAggiornamento durante il training\nQ(s,a) ← Q(s,a) + α [target − Q(s,a)]\nGoal or hole: target = R\nOtherwise: target = R + γ max Q(s′,a′)",
      moves: path
        .slice(1)
        .map((v, j) => [
          directions[best(path[j])],
          String(v),
          String(Number(v === 15)),
          q[path[j]][best(path[j])].toFixed(3),
        ]),
    };
    for (let i = 0; i < path.length; i++)
      for (const key of Object.keys(f)) {
        if (!i && !["policy", "state", "obs"].includes(key)) continue;
        const rows = lakeNotes(key, i);
        if (rows.length) e.notes[i + ":" + key] = rows;
      }
    separateRunNotes(e);
    seedLakeValues(e);
    seedLakeGrids(e);
  }
}

function initializeExampleFields(p, items, fields) {
  if (p.name === "Go2 Fall Recovery" && items.some((n) => n.id === "ground")) {
    const symbols = {
      base_ang_vel: "ω",
      projected_gravity: "g",
      joint_pos: "q − q₀",
      joint_vel: "q̇",
      last_action: "aₜ₋₁",
    };
    for (const row of fields.obs.rows)
      if (row.length === 3 && Object.hasOwn(symbols, row[0]))
        row.push(symbols[row[0]], "", "", "");
    if (fields.action.rows[0]?.length === 3)
      fields.action.rows[0].push("aₜ", "", "", "");
    fields.action.explanation =
      "L’azione scalata di 0.5 viene sommata alla posizione di riferimento dei giunti.";
    fields.reward.explanation =
      "Somma dei termini moltiplicati per i rispettivi pesi, scalata per la durata del passo di controllo.";
    fields.state.desc =
      "Posizione, orientamento e velocità della base e dei giunti";
    fields.state.formula = "s = (p, q, v, ω, qⱼ, vⱼ)";
    fields.transition.formula = "sₜ₊₁ = F(sₜ, q*)";
    fields.params.desc = "Yaw casuale\nCaduta da 0.35 a 0.60 m";
    fields.dataset.desc = "fallen_poses_train.npz";
    fields.simulator.formula = "reset_mixed()";
    fields.simulator.desc = "Campiona una posa a terra o una caduta";
  }
  return p.name === "Go2 Fall Recovery" && items.length ? 300 : 100;
}
// Update the original built-in sample without replacing user-edited blocks.
function upgradeGo2Project(p){
  if(p.go2Revision || p.name!==go2Project.name || !p.views[1].nodes.some(n=>n.id==="ground"))return;
  setup(p);
  const target=p.environments.find(env=>env.name==="Go2GetupCfg");
  if(!target || target.episode.fields.transition.id!=="s")return;
  const legacy=example();
  setup(legacy);
  const old=legacy.environments[0], updated=go2Project.environments[0];
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  for(const [key,block] of Object.entries(target.episode.fields)){
    const before=old.episode.fields[key], after=updated.episode.fields[key];
    // IDs and optional defaults may differ between browser saves.
    for(const prop of new Set([...Object.keys(before),...Object.keys(after)])){
      if(prop==="id" || !same(block[prop],before[prop]))continue;
      if(prop in after)block[prop]=structuredClone(after[prop]);
      else delete block[prop];
    }
  }
  for(const key of ["display","layouts"]){
    if(same(target.episode[key],old.episode[key]))target.episode[key]=structuredClone(updated.episode[key]);
  }
  if(same(target.uml,old.uml))target.uml=structuredClone(updated.uml);
  p.go2Revision=go2Project.go2Revision;
}
// Enrich earlier samples only where the variable names still match.
function upgradeVariableSources(e){
  if(e.bindingVersion)return;
  const id=e.fields.transition.id;
  const sample=id==="frozenPython"?frozenPythonProject:id==="s"&&e.fields.action.id==="a"?go2Project:null;
  if(!sample)return;
  const template=sample.environments[0].episode.fields;
  for(const [key,block] of Object.entries(e.fields)){
    const ref=template[key];
    if(!ref || block.bindings)continue;
    if(ref.bindings){
      const bindings=block.rows.map(row=>{
        const i=ref.rows.findIndex(r=>r[0]===row[0]);
        if(i<0)return null;
        if(key==="reward" && row[2]?.startsWith(ref.rows[i][2]+"\n") &&
            /^(base_)?mdp\.\w+\(\)$/.test(row[2].split("\n").slice(1).join("\n")))row[2]=ref.rows[i][2];
        return structuredClone(ref.bindings[i]);
      });
      if(bindings.some(Boolean))block.bindings=bindings;
    }
    if(["state","dataset","done"].includes(key)&&Array.isArray(block.sources)){
      for(const row of ref.sources){
        if(!block.sources.some(r=>r[1]===row[1]))block.sources.push([...row]);
      }
    }
  }
  e.bindingVersion=1;
}
function installSamples() {
  db.projects.forEach(upgradeGo2Project);
  for(const p of db.projects)for(const env of p.environments||[])upgradeVariableSources(env.episode);
  for(const p of db.projects){
    if(!p.go2Revision)continue;
    const episode=p.environments?.find(env=>env.name==="Go2GetupCfg")?.episode;
    if(!episode || episode.benchmarkAdded || episode.steps!==300)continue;
    const benchmark=structuredClone(go2Project.environments[0].episode.run);
    if(!episode.run)episode.run=benchmark;
    else (episode.otherRuns??=[]).push(benchmark);
    episode.benchmarkAdded=true;
  }
  if(db.frozenPythonAdded)return;
  if(!db.projects.some(p=>p.environments?.some(env=>env.episode?.fields.transition.id==="frozenPython")))
    db.projects.push(structuredClone(frozenPythonProject));
  db.frozenPythonAdded=true;
}

// Only the original demonstration paths used an implicit map. Never infer a
// visual for a newly recorded frame, even when it follows the same path.
function seedLakeGrids(e){
  if(e.fields.transition.id!=="lake4" || e.frameGridsInitialized)return;
  e.frameGridsInitialized=true;
  for(const run of [e.run,...(e.otherRuns||[])]){
    if(!run || run.map!==getLegacyLake().tiles.match(/.{4}/g).join("\n"))continue;
    const path=[run.start,...run.moves.map(m=>m[1])].join(",");
    if(path!==getLegacyLake().path.join(",") && path!=="0,4,5")continue;
    run.frames??=[];
    for(let i=0;i<=run.moves.length;i++){
      const frame=i?(run.frames[i-1]??={}):(run.reset??={});
      if(!frame.image)frame.grid??=run.map;
    }
  }
}
