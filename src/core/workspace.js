// The episode stores a shared template, optional per-step overrides and state boundaries.
const paper = $("#paper"),
  legacyExport = $("#export").onclick,
  legacyKeys = document.onkeydown;
let scene = -1,
  position = { x: 0, y: 0, k: 1 },
  size,
  undoStack = [],
  redoStack = [];
const slots = {
  policy: ["policy", "Policy"],
  action: ["action", "Action"],
  transition: ["step", "Step"],
  obs: ["obs", "Observation"],
  reward: ["reward", "Reward"],
  done: ["done", "Terminated / truncated"],
  info: ["info", "Info"],
  state: ["custom", "State"],
  reset: ["reset", "Initialization"],
  params: ["custom", "Initial parameters"],
  dataset: ["custom", "Dataset"],
  simulator: ["step", "Reset"],
  resetInfo: ["info", "Reset info"],
};
// Projects saved before the English interface keep the Italian default names.
const earlierNames = {
  action: "Azione",
  state: "Stato",
  reset: "Inizializzazione",
  params: "Parametri iniziali",
  resetInfo: "Info reset",
};
const defaultName = (key, name) => name === slots[key][1] || name === earlierNames[key];
function initialEpisode(p) {
  if (p.episode) return p.episode;
  const items = p.views.flatMap((v) => v.nodes);
  const fields = {};
  for (const [key, [type, name]] of Object.entries(slots)) {
    const initial = [
      "state",
      "params",
      "dataset",
      "simulator",
      "resetInfo",
    ].includes(key)
      ? null
      : items.find((n) => n.type === type);
    fields[key] = initial
      ? structuredClone(initial)
      : node(uid(), type, 0, 0, "", [], "", name);
  }
  const steps = initializeExampleFields(p, items, fields);
  return (p.episode = {
    steps,
    fields,
    overrides: {},
  });
}
function validEpisode(p) {
  if (!Object.hasOwn(p, "episode")) return true;
  const { steps, fields, overrides } = p.episode;
  const check = (n, key) =>
    validTables(n) &&
    Object.hasOwn(slots, key) &&
    n.type === slots[key][0] &&
    (n.sources === undefined ||
      (Array.isArray(n.sources) &&
        n.sources.every(
          (r) =>
            Array.isArray(r) &&
            r.length === 3 &&
            sourceTypes.includes(r[0]) &&
            r.every((v) => typeof v === "string"),
        ))) &&
    Object.keys(refs).every(
      (k) => n[k] === undefined || typeof n[k] === "string",
    ) &&
    (n.bindings===undefined || (Array.isArray(n.bindings) && n.bindings.length===n.rows?.length &&
      n.bindings.every(b=>b===null || (textRows([b],3) && Object.hasOwn(bindingKinds,b[0]))))) &&
    (n.implementation===undefined || (n.implementation && ["call","file","result"].every(k=>typeof n.implementation[k]==="string"))) &&
    (n.blockValue===undefined||typeof n.blockValue==="string") &&
    [n.desc, n.name, n.formula].every((v) => typeof v === "string") &&
    (n.feedback === undefined || typeof n.feedback === "string") &&
    (n.explanation === undefined || typeof n.explanation === "string") &&
    Array.isArray(n.rows) &&
    n.rows.every(
      (r) =>
        Array.isArray(r) &&
        [2, 3, 7, 8].includes(r.length) &&
        r.every((v) => typeof v === "string") &&
        (!vector(n.type) || (Number.isInteger(+r[1]) && +r[1] > 0)),
    );
  return (
    validDiagram(p.episode) &&
    validLayouts(p.episode.layouts, check) &&
    Number.isInteger(steps) &&
    steps >= 1 &&
    steps <= 500 &&
    Object.keys(slots).every((k) => check(fields[k], k)) &&
    overrides &&
    typeof overrides === "object" &&
    !Array.isArray(overrides) &&
    Object.entries(overrides).every(
      ([k, n]) => /^\d+:[a-zA-Z]+$/.test(k) && check(n, k.split(":")[1]),
    )
  );
}
// Every page keeps Import and its main action in the same place.
function pageActions([title, open], [symbol, label, act]) {
  $("#import").innerHTML = icon("Upload") + "Import";
  $("#import").title = title;
  $("#import").onclick = open;
  $("#add").innerHTML = icon(symbol) + label;
  $("#add").title = label;
  $("#add").onclick = act;
}
function home() {
  dlg.close();
  document.body.className = "home";
  $("#status").innerHTML = "";
  pageActions(["Import project JSON", () => $("#file").click()],
    ["Plus", "New project", () => nameProject("new")]);
  $("#library").innerHTML =
    '<div class="wrap"><h1>My projects</h1><p>Open an environment to explore and edit its episode.</p><div id="accountBar"></div><div class="gallery">' +
    db.projects
      .map((p, i) => {
        const ep = setup(p),
          f = origin(environment(p), "step", p).episode.fields;
        const dimensions =
          ep.display.kind === "integer"
            ? ["Discrete observations and actions"]
            : ["obs", "action"]
                .map((k) =>
                  dimension(f[k])
                    ? dimension(f[k]) +
                      "D " +
                      (k === "obs" ? "observation" : "action")
                    : "",
                )
                .filter(Boolean);
        const preview = timeline(Math.min(3, ep.steps), true);
        return `<div class="project"><button onclick="switchProject(${i})"><span class="preview"><svg aria-hidden="true" inert viewBox="0 0 ${preview.w} ${preview.h}">${preview.html}</svg></span><b>${esc(p.name)}</b><small>${[p.environments.length + (p.environments.length === 1 ? " environment" : " environments"), "Max " + ep.steps + " steps", ...dimensions].join("\n")}</small></button>${btn("Ellipsis", "Project options", "options(" + i + ")")}</div>`;
      })
      .join("") +
    `<button class="create" onclick="nameProject('new')">${icon("Plus")}New project</button></div>${exampleGallery()}</div>`;
  cloud.accountBar();
  save();
}
function options(i) {
  db.current = i;
  modal(
    current().name,
    btn("Workflow", "Free diagrams", "toggleFree()", true, "list") +
      btn("Pencil", "Rename project", "nameProject('rename')", true, "list") +
      btn("Copy", "Duplicate project", "nameProject('copy')", true, "list") +
      btn("Download", "Export JSON", "exportJson()", true, "list") +
      btn("Trash2", "Delete project", "deleteProject()", true, "list danger"),
  );
}
function refreshName() {
  if (document.body.className === "home") return home();
  if (document.body.classList.contains("free")) return sidebar();
  $("#projects").innerHTML =
    icon("Folder") +
    "<span>" +
    esc(current().name) +
    "</span>" +
    icon("ChevronDown");
}
function toggleFree() {
  dlg.close();
  if (document.body.classList.contains("free")) return openStudio();
  document.body.className = "free";
  $("#export").onclick = legacyExport;
  $("#add").onclick = chooseBlock;
  $("#add").innerHTML = icon("Plus") + "Block";
  $("#add").title = "Add block";
  back = [];
  forward = [];
  changePage(0);
}
function episodeNotes(){
  const {summary,guide}=ep().display;
  if(!summary && !guide) return displayEditor(true);
  openEditor("Episode notes",'<article class="episodeReader"><small>'+esc(environment().name)+'</small>'+
    (summary?'<h3>'+esc(summary)+'</h3>':'')+
    (guide?'<p>'+esc(guide)+'</p>':'')+'</article>'+
    btn("Pencil","Edit notes","displayEditor(true)",true,"outline"));
}
function openStudio() {
  document.body.className = "editing";
  setup(current());
  refreshName();
  $("#export").onclick = exportDialog;
  $("#export").title = "Export";
  $("#export").innerHTML = icon("Download") + "Export";
  undoStack = [];
  redoStack = [];
  showScene(-1);
}
$(".brand").title = "My projects";
$(".brand").onclick = () => {
  if (location.hash)
    history.replaceState(null, "", location.href.split("#")[0]);
  home();
};
const ep = () => environment().episode;
function snapshot() {
  undoStack.push(JSON.stringify([ep(), scene]));
  if (undoStack.length > 40) undoStack.shift();
  redoStack = [];
}
function rewind(a, b) {
  if (!a.length) return;
  b.push(JSON.stringify([ep(), scene]));
  const [data, idx] = JSON.parse(a.pop());
  environment().episode = data;
  showScene(idx);
}
