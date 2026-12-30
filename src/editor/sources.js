const sourceTypes = [
  "Classe",
  "Proprietà",
  "Attributo",
  "Metodo",
  "Funzione",
  "Parametro",
  "File",
  "Dataset",
  "Espressione",
  "Dato",
  "Nota",
  "Parametro esterno",
  "Argomento",
  "Costante",
];
function sourceRows(n) {
  if (Array.isArray(n.sources)) return n.sources;
  const { producer: p, format: f, location: l } = n;
  if (
    p === "Articulation.data" &&
    f === "Stato fisico sintetizzato per robot" &&
    l === "getup/mdp.py → _robot(env).data"
  )
    return [
      [
        "Classe",
        "Articulation",
        "Rappresenta il robot nella scena di Isaac Lab.",
      ],
      [
        "Espressione",
        'env.scene["robot"]',
        "Recupera l’istanza del Go2 per leggere il suo stato.",
      ],
      [
        "Proprietà",
        "robot.data",
        "Restituisce l’oggetto che contiene le misure aggiornate dalla simulazione.",
      ],
      [
        "Proprietà",
        "robot.data.joint_pos.torch",
        "Legge q in radianti. Il tensore ha una riga per ambiente e 12 colonne, una per giunto.",
      ],
      [
        "File",
        "getup/mdp.py",
        "_robot(env) recupera il robot. posture_when_upright() confronta q con default_joint_pos.",
      ],
      [
        "File",
        "Isaac Lab → assets/articulation/base_articulation_data.py",
        "Definisce la proprietà joint_pos.",
      ],
    ];
  const known = {
    "JointPositionAction usa default_joint_pos come offset": [
      [
        "Classe",
        "JointPositionAction",
        "Usa default_joint_pos come riferimento per i target articolari.",
      ],
    ],
    "Go2GetupCfg configura il passo di controllo": [
      ["Classe", "Go2GetupCfg", "Configura il passo di controllo."],
    ],
    "Go2GetupCfg.__post_init__ registra events.reset_pose": [
      ["Metodo", "Go2GetupCfg.__post_init__()", "Registra events.reset_pose."],
    ],
    "Funzione di modulo chiamata dall’EventManager": [
      ["Funzione", "reset_mixed()", "Chiamata dall’EventManager al reset."],
    ],
    "Go2GetupCfg e argomenti di reset_mixed": [
      ["Classe", "Go2GetupCfg", "Configura il reset."],
      ["Funzione", "reset_mixed()", "Riceve i parametri di campionamento."],
    ],
    "Go2SettleCfg configura Getup-Go2-Settle. cmd_synthetic() fa cadere il robot e attende che si fermi.":
      [
        ["Classe", "Go2SettleCfg", "Configura Getup-Go2-Settle."],
        [
          "Funzione",
          "cmd_synthetic()",
          "Genera cadute e attende che il robot si fermi.",
        ],
      ],
    "GetupRewardsCfg e RewardManager.compute": [
      ["Classe", "GetupRewardsCfg", "Elenca termini e pesi."],
      [
        "Metodo",
        "RewardManager.compute(dt)",
        "Calcola la somma pesata per ciascun ambiente.",
      ],
    ],
    "GetupPrivPPORunnerCfg o GetupSymPPORunnerCfg": [
      [
        "Classe",
        "GetupPrivPPORunnerCfg",
        "Critico con informazioni aggiuntive.",
      ],
      [
        "Classe",
        "GetupSymPPORunnerCfg",
        "Critico e attore leggono le stesse osservazioni.",
      ],
    ],
  };
  const rows = p
    ? Object.hasOwn(known, p)
      ? known[p]
      : [
          [
            [
              "GetupObservationsCfg.PolicyCfg",
              "GetupTerminationsCfg",
              "ManagerBasedRLEnv",
            ].includes(p)
              ? "Classe"
              : "Nota",
            p,
            "",
          ],
        ]
    : [];
  if (f) rows.push(["Dato", "Contenuto", f]);
  if (l)
    for (const path of l.split("\n")) {
      const [file, ...rest] = path.split(" → ");
      rows.push(["File", file, rest.join(" → ")]);
    }
  return rows;
}
function sourceLabel(k) {
  return (
    [
      "Class",
      "Property",
      "Attribute",
      "Method",
      "Function",
      "Parameter",
      "File",
      "Dataset",
      "Expression",
      "Data",
      "Note",
      "External parameter",
      "Argument",
      "Constant",
    ][sourceTypes.indexOf(k)] || k
  );
}
function initSources(n) {
  function append([kind = "Funzione", name = "", description = ""]) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td><select aria-label="Category">${sourceTypes.map((k) => `<option value="${k}" ${k === kind ? "selected" : ""}>${sourceLabel(k)}</option>`).join("")}</select></td><td><textarea aria-label="Name or path" rows="1" required>${esc(name)}</textarea></td><td><textarea aria-label="Purpose" rows="1">${esc(description)}</textarea></td><td><button type="button" class="danger" title="Remove reference">${icon("Trash2")}</button></td>`;
    const category=tr.querySelector("select");
    category.onchange=codeField(tr.querySelector("textarea"),()=>category.value);
    tr.querySelector("button").onclick = () => tr.remove();
    $("#sourcesTable tbody").append(tr);
    return tr;
  }
  sourceRows(n).forEach(append);
  $("#addSource").onclick = () => append($(".stateSheet")?["Classe"]:[]).querySelector("select").focus();
}
function rewardRows(time) {
  return [
    ["rᵢ", "Term in row i", "Evaluate this row’s formula before weighting it."],
    [
      "wᵢ",
      "Weight for row i",
      "Multiply rᵢ by its weight. A negative weight penalizes a positive term.",
    ],
    [
      "Σᵢ",
      "Weighted sum",
      "Add the products across all rows: w₁ × r₁ + w₂ × r₂ + …",
    ],
    [
      "Δt",
      "Step duration",
      time
        ? time.detail +
          " = " +
          time.seconds +
          " s. Multiply the sum by this duration."
        : "Seconds between actions. Multiply the sum by this duration.",
    ],
    [
      "Rₜ",
      "Step reward",
      "Total for one robot at step t. Each row contributes Δt × wᵢ × rᵢ.",
    ],
  ];
}

window.addEventListener("hashchange", () => {
  if (
    location.hash === "#uml" &&
    current() &&
    !document.body.classList.contains("umlPage")
  ) {
    if (!document.body.classList.contains("editing")) openStudio();
    uml();
  } else if (
    location.hash !== "#uml" &&
    document.body.classList.contains("umlPage")
  )
    showScene(-1);
});

// Each binding moves with its variable, including duplicate variable names.
const bindingKinds={
  attribute:["Instance attribute","Class","self.cell","Stored on an instance."],
  property:["Property","Class","robot.data.joint_pos","Read through a property on an object."],
  method:["Method result","Class","self.observe()","Returned by a method on an object."],
  function:["Function result","Module or file","compute_reward(env)","Computed by a function."],
  argument:["Argument","Receiving function","env_ids","Passed by the caller."],
  external:["External parameter","Configuration file","datasets.train","Read from an external configuration."],
  config:["Config attribute","Configuration class","self.sim.dt","Set on a configuration object."],
  constant:["Constant","Module or file","LIMIT","Defined in code."],
  dataset:["Dataset field","Dataset","data['height']","Loaded from a dataset."],
  local:["Local variable","Function or method","row, col","Exists inside the function."]
};
// The access comes first, followed by the place that defines it.
function bindingParts([,owner,access]){
  return access?[access,owner&&"in "+owner]:[owner,""];
}
function attachBinding(row,binding){
  const [type="",owner="",access=""]=binding||[];
  const box=document.createElement("details");
  box.className="binding";
  box.innerHTML=`<summary>Variable source</summary><div>
    <label>Kind<select name="bindingKind"><option value="">Unspecified</option>${Object.entries(bindingKinds).map(([key,[name]])=>`<option value="${key}" ${key===type?"selected":""}>${name}</option>`).join("")}</select></label>
    <label><b></b><textarea name="owner" rows="1">${esc(owner)}</textarea></label>
    <label>Access or call<textarea name="access" rows="1">${esc(access)}</textarea></label>
    </div><small></small>`;
  row.append(box);
  const select=box.querySelector("select"), fields=box.querySelectorAll("textarea");
  const paints=[...fields].map(input=>codeField(input,"code"));
  function updateSummary(){
    const spec=bindingKinds[select.value],summary=box.querySelector("summary");
    summary.textContent=spec?"":"Add variable source";
    if(!spec)return;
    const [main,place]=bindingParts([select.value,...[...fields].map(input=>input.value.trim())]);
    const kind=document.createElement("span");
    kind.className="sourceKind";
    kind.textContent=spec[0];
    summary.append(kind);
    const code=document.createElement("code");
    eachCodeToken(main,"code",(token,color)=>{
      const part=document.createElement("span");
      part.textContent=token;
      if(color)part.style.color=syntaxColors[color];
      code.append(part);
    });
    summary.append(code);
    if(!place)return;
    const where=document.createElement("span");
    where.className="sourceOwner";
    where.textContent=place;
    summary.append(where);
  }
  for(const field of fields)field.addEventListener("input",updateSummary);
  select.onchange=()=>{
    const spec=bindingKinds[select.value];
    fields.forEach((input,i)=>{
      input.closest("label").hidden=!spec;
      input.disabled=!spec;
      paints[i]();
    });
    box.querySelector("b").textContent=spec?.[1]||"";
    fields[1].placeholder=spec?.[2]||"";
    box.querySelector("small").textContent=spec?.[3]||"Choose a source only if you know where the value comes from.";
    updateSummary();
  };
  select.onchange();
}
