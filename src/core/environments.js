const groups = {
  reset: "Reset",
  step: "Step",
  reward: "Reward",
  policy: "Policy",
};
function category(key, i) {
  if (["policy", "reward"].includes(key)) return key;
  if (["obs", "state"].includes(key)) return i === 0 ? "reset" : "step";
  return ["reset", "params", "dataset", "simulator", "resetInfo"].includes(key)
    ? "reset"
    : "step";
}
function environment(p = current()) {
  return p.environments.find((e) => e.id === p.active);
}
function setup(p) {
  if (!p.environments) {
    const id = uid();
    p.environments = [
      {
        id,
        name: p.name === "Go2 Fall Recovery" ? "Go2GetupCfg" : p.name,
        episode: initialEpisode(p),
        links: {},
      },
    ];
    p.active = id;
    delete p.episode;
  }
  upgradeSample(p);
  for (const { episode } of p.environments)
    [episode.run, ...(episode.otherRuns || [])].forEach(upgradeRunTitle);
  documentGo2(p);
  if (
    p.views[0].nodes.some((n) => n.id === "w") &&
    p.views[1].nodes.some((n) => n.id === "ground")
  ) {
    const base = p.environments.find((e) => e.name === "Go2GetupCfg");
    if (base && !base.code)
      base.code = {
        config: "getup.env_cfg.Go2GetupCfg",
        runtime: "isaaclab.envs.ManagerBasedRLEnv",
        method: "ManagerBasedRLEnv.step(action)",
        physics: "self.sim.step(render=False) — Newton / MuJoCo-Warp",
        reset: "getup.mdp.reset_mixed",
      };
  }
  for (const env of p.environments) {
    prepareEpisode(env.episode);
    if (!env.episode.limitSet) {
      if (
        env.episode.steps === 5 &&
        env.episode.fields.transition.id === "s" &&
        p.views[1].nodes.some((n) => n.id === "ground")
      )
        env.episode.steps = 300;
      env.episode.limitSet = true;
    }
    if (Object.keys(env.links).length) {
      env.beforeUnlink = structuredClone({
        episode: env.episode,
        links: env.links,
      });
      for (const g of Object.keys(env.links))
        copyComponent(origin(env, g, p), env, g);
      env.links = {};
    }
  }
  return environment(p).episode;
}
// Resolve each component independently. Cycles are rejected before saving or importing.
function origin(env, group, p = current(), exclude = null) {
  const visited = new Set();
  while (env?.links[group]) {
    if (env === exclude || visited.has(env.id)) return null;
    visited.add(env.id);
    env = p.environments.find((e) => e.id === env.links[group]);
  }
  return env === exclude ? null : env;
}
function validStudio(p) {
  if (!Object.hasOwn(p, "environments")) return validEpisode(p);
  const list = p.environments;
  return (
    Array.isArray(list) &&
    list.length > 0 &&
    new Set(list.map((e) => e.id)).size === list.length &&
    environment(p) &&
    list.every(
      (e) =>
        typeof e.id === "string" &&
        /^[a-z0-9]+$/.test(e.id) &&
        typeof e.name === "string" &&
        e.name.trim() &&
        (!e.code ||
          Object.values(e.code).every((v) => typeof v === "string")) &&
        (e.uml === undefined || validUml(e.uml)) && validUmlImage(e.umlImage) && validDiagramLibrary(e) &&
        e.episode &&
        validEpisode(e) &&
        e.links &&
        typeof e.links === "object" &&
        !Array.isArray(e.links) &&
        Object.entries(e.links).every(
          ([g, id]) =>
            Object.hasOwn(groups, g) &&
            typeof id === "string" &&
            id &&
            origin(e, g, p),
        ),
    )
  );
}
function renderEnvironments() {
  const active = environment(), list = current().environments;
  $("#env").innerHTML = "<span>" + esc(active.name) + "</span>" + icon("Pencil");
  $("#env").title = "Rename " + active.name;
  $("#switchEnv").innerHTML = icon("ChevronDown");
  const menu = $("#envList");
  menu.innerHTML = '<h4>Switch environment</h4>' + list.map(e =>
    `<button class="list${e===active?" active":""}" onclick="useEnvironment('${e.id}')">${icon(e===active?"Check":"Box")}
      <span>${esc(e.name)}${e.episode.display?.summary?`<small>${esc(e.episode.display.summary)}</small>`:""}</span></button>`
  ).join("") + "<hr>" +
    btn("Plus","New environment","environmentForm('new')",true,"list") +
    btn("Copy","Duplicate environment","environmentForm('copy')",true,"list") +
    (list.length>1 ? btn("Trash2","Delete environment","deleteEnvironment()",true,"list danger") : "");
  menu.onclick=()=>menu.hidePopover();
  menu.onbeforetoggle=()=>{
    const r=$("#envControl").getBoundingClientRect();
    menu.style.left=Math.max(8,Math.min(r.left,innerWidth-308))+"px";
    menu.style.top=r.bottom+6+"px";
  };
}
function renameEnvironment(){
  const env=environment(), button=$("#env");
  if($("#renameInline")) return;
  const input=document.createElement("input");
  input.id="renameInline";
  input.maxLength=90;
  input.setAttribute("aria-label","Environment name");
  input.value=env.name;
  button.hidden=true;
  button.before(input);
  let cancelled=false;
  input.onkeydown=e=>{
    e.stopPropagation();
    if(e.key==="Escape")cancelled=true;
    if(cancelled||e.key==="Enter"){e.preventDefault();input.blur()}
  };
  input.onblur=()=>{
    const name=input.value.trim();
    input.remove();
    button.hidden=false;
    if(cancelled||name===env.name)return;
    if(!name||current().environments.some(other=>other!==env&&other.name.toLowerCase()===name.toLowerCase()))
      return toast("Name unchanged. Enter a unique, non-empty name.");
    env.name=name;
    renderEnvironments();
    if(scene>=0){
      size=detail(scene);
      paintDiagram();
      place();
    }
    save();
  };
  input.focus();input.select();
}
function useEnvironment(id, target = -1) {
  current().active = id;
  dlg.close();
  undoStack = [];
  redoStack = [];
  showScene(Math.min(target, ep().steps));
}
function environmentForm(kind) {
  const active = environment();
  modal(
    {
      new: "New environment",
      copy: "Duplicate environment",
    }[kind],
    '<label>Environment name<input id="environmentName" required maxlength="90" value="' +
      esc(
        kind === "new" ? "" : active.name + (kind === "copy" ? " (copy)" : ""),
      ) +
      '"></label>' +
      (kind === "new"
        ? '<label>Maximum steps per episode<input type="number" id="environmentSteps" min="1" max="500" required value="10"></label>'
        : "") +
      actions(),
    () => {
      const input = $("#environmentName"),
        name = input.value.trim();
      if (
        !name ||
        current().environments.some(
          (e) =>
            e.name.toLowerCase() === name.toLowerCase(),
        )
      ) {
        input.setCustomValidity("Enter a unique, non-empty name.");
        input.reportValidity();
        input.oninput = () => input.setCustomValidity("");
        return;
      }
      const e =
        kind === "copy"
          ? structuredClone(active)
          : { episode: initialEpisode(project(name)), links: {} };
      if (kind === "new")
        e.episode.steps = Number($("#environmentSteps").value);
      e.name = name;
      e.id = uid();
      current().environments.push(e);
      useEnvironment(e.id);
    },
  );
  $("#environmentName").focus();
}
function deleteEnvironment() {
  const env = environment(),
    list = current().environments,
    users = list.filter((e) => Object.values(e.links).includes(env.id));
  if (users.length)
    return modal(
      "Environment in use",
      "<p>First unlink the components used by " +
        esc(users.map((e) => e.name).join(", ")) +
        ". You can keep a local copy.</p>",
    );
  modal(
    "Delete environment",
    "<p>Permanently delete " +
      esc(env.name) +
      " and all its panels?</p>" +
      actions("", "Delete"),
    () => {
      list.splice(list.indexOf(env), 1);
      useEnvironment(list[0].id);
    },
  );
}
function copyComponent(source, target, group) {
  const src = source.episode,
    dst = target.episode,
    copy = structuredClone;
  // State and observation at index zero belong to Reset, even when their template is shared.
  for (const k of ["state", "obs"]) {
    const id = "0:" + k;
    if (group === "step" && !dst.overrides[id])
      dst.overrides[id] = copy(dst.fields[k]);
  }
  for (const id of Object.keys(dst.overrides)) {
    const [i, k] = id.split(":");
    if (category(k, +i) === group) delete dst.overrides[id];
  }
  for (const [k, n] of Object.entries(src.fields)) {
    if (category(k, 1) === group) dst.fields[k] = copy(n);
    if (group === "reset" && ["state", "obs"].includes(k))
      dst.overrides["0:" + k] = copy(n);
  }
  for (const [id, n] of Object.entries(src.overrides)) {
    const [i, k] = id.split(":");
    if (category(k, +i) === group) dst.overrides[id] = copy(n);
  }
}
