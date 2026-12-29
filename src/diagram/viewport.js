function paintDiagram(){
  paper.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${size.w}" height="${size.h}" viewBox="0 0 ${size.w} ${size.h}">${size.html}</svg>`;
}
function showScene(i, preserve = false) {
  const scrollX = paper.scrollLeft,
    scrollY = paper.scrollTop;
  if (location.hash === "#uml")
    history.replaceState(null, "", location.href.split("#")[0]);
  if(i===-2 && !ep().run) i=-1;
  scene = i;
  document.body.classList.toggle("showExample",i===-2);
  paper.classList.toggle("reading", i >= 0);
  renderEnvironments();
  const previous = size;
  prepareEpisode(ep());
  size = i < 0 ? timeline(ep().steps) : detail(i);
  paintDiagram();
  renderInspector(preserve);
  document.body.classList.remove("umlPage");
  $("#export").onclick = exportDialog;
  $("#export").title="Export";
  $("#add").innerHTML =
    icon("Pencil") +
    "Manage steps (" +
    ep().steps +
    ")";
  $("#add").title = "Manage steps";
  $("#add").onclick = lengthDialog;
  $("#route").innerHTML =
    btn("Workflow", "Episode", "showScene(-1)", true, i === -1 ? "active" : "") +
    btn("RotateCcw", "Reset", "showScene(0)", true, i === 0 ? "active" : "") +
    stepNavigation(i) +
    (ep().run ? btn("Eye","Example","showScene(-2)",true,i===-2?"active":"") : "") +
    btn("Network", "UML", "uml()", true) +
    (i>=0 && ep().display.guide ? btn("CircleHelp", "Guide", "episodeNotes()") : "");
  const legend=$("#episodeLegend");
  legend.hidden=i!==-1;
  legend.innerHTML=i===-1?episodeLegend():"";
  $("#scale").innerHTML =
    btn("Undo2", "Undo", "rewind(undoStack,redoStack)") +
    btn("Redo2", "Redo", "rewind(redoStack,undoStack)") +
    (i >= 0
      ? btn("PanelLeft", "Edit diagram", "toggleInspector()", true) +
        btn("Plus", "Add input", "addInput()", true)
      : ep().run ? "" : btn("Plus", "Add example", "runEditor()", true)) +
    "<i></i>" +
    btn("Minus", "Zoom out", "magnify(.8)") +
    '<button id="ratio" onclick="magnify(1/position.k)"></button>' +
    btn("Plus", "Zoom in", "magnify(1.25)") +
    btn("Maximize", "Fit to view", "centerScene()") +
    (i >= 0
      ? '<button onclick="defaultView()" title="Fit width">↔</button>'
      : "");
  $("#scale button").disabled = !undoStack.length;
  $("#scale button:nth-child(2)").disabled = !redoStack.length;
  $("#hint").textContent =
    i < 0
      ? "Click a blue arrow to open Reset or Step\nClick a thin arrow to edit its label"
      : "Click a block, arrow or label to edit\nCtrl + scroll to zoom";
  if (i===-2) {
    $("#add").innerHTML=icon("Pencil")+"Example settings";
    $("#add").title="Example settings";
    $("#add").onclick=exampleSettings;
    $("#export").onclick=exportJson;
    $("#export").title="Export full project (JSON)";
    renderRun();
  } else if (preserve && previous && previous.w === size.w) {
    place();
    paper.scrollTo(scrollX, scrollY);
  } else defaultView();
  save();
}
function place() {
  const { x, y, k } = position,
    svg = paper.firstChild;
  if (scene < 0) svg.style.transform = `translate(${x}px,${y}px) scale(${k})`;
  else {
    svg.style.width = size.w * k + "px";
    svg.style.height = size.h * k + "px";
    svg.style.margin = "auto";
  }
  $("#ratio").textContent = Math.round(k * 100) + "%";
}
function defaultView() {
  if (!size || !paper.clientWidth) return;
  if (scene < 0) return centerScene();
  position = { x: 0, y: 0, k: (paper.clientWidth - 24) / size.w };
  place();
  paper.scrollTo(0, 0);
}
function centerScene() {
  if (!size || !paper.clientWidth) return;
  const w = paper.clientWidth,
    h = paper.clientHeight;
  const k = Math.max(
    0.005,
    Math.min(1.35, (w - 32) / size.w, (h - (scene < 0 ? 92 : 28)) / size.h),
  );
  position = { x: (w - k * size.w) / 2, y: (h - k * size.h - (scene < 0 ? 50 : 0)) / 2, k };
  place();
  paper.scrollTo(0, 0);
}
function magnify(f, x = paper.clientWidth / 2, y = paper.clientHeight / 2) {
  const k = Math.min(5, Math.max(0.005, position.k * f)),
    r = k / position.k;
  if (scene >= 0) {
    const viewport = paper.getBoundingClientRect(),
      box = paper.firstChild.getBoundingClientRect();
    const px = x + viewport.left - box.left,
      py = y + viewport.top - box.top;
    position.k = k;
    place();
    paper.scrollTo(px * r - x + 12, py * r - y + 12);
    return;
  }
  position = { k, x: x - (x - position.x) * r, y: y - (y - position.y) * r };
  place();
}
paper.onwheel = (e) => {
  if (scene >= 0 && !e.ctrlKey && !e.metaKey) return;
  e.preventDefault();
  magnify(
    Math.exp(-e.deltaY * 0.0018),
    e.clientX,
    e.clientY - paper.getBoundingClientRect().top,
  );
};
function follow(code) {
  if (!code) return;
  const [k, i] = code.split(":");
  if (k === "jump"){
    const input=$(".stepJump input");
    input.value=i;
    input.focus();
    input.select();
    return;
  }
  if(k==="arrow")return editArrow(+i,code.split(":")[2]);
  if(k==="junction"){
    const items=diagramLayout().items;
    return modal("Choose input arrow",items.map((v,j)=>v.hidden?"":btn("Pencil",v.title,"editArrow(0,'input"+j+"')",true,"list")).join(""));
  }
  if (k === "extra") return extraBlock(+i);
  if (k === "scene") showScene(+i);
  else editField(k, +i);
}
const pointers = new Map();
let tapped;
paper.onpointerdown = (e) => {
  if (e.button === 2) return;
  pointers.set(e.pointerId, e);
  paper.setPointerCapture(e.pointerId);
  tapped = pointers.size === 1 ? e : null;
};
paper.onpointermove = (e) => {
  const last = pointers.get(e.pointerId);
  if (!last) return;
  const dx = e.clientX - last.clientX,
    dy = e.clientY - last.clientY;
  if (
    tapped &&
    Math.hypot(e.clientX - tapped.clientX, e.clientY - tapped.clientY) < 4
  )
    return;
  tapped = null;
  if (pointers.size === 2) {
    const other = [...pointers.values()].find((p) => p !== last);
    const dist = (p) =>
      Math.max(
        1,
        Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY),
      );
    magnify(
      dist(e) / dist(last),
      other.clientX,
      other.clientY - paper.getBoundingClientRect().top,
    );
  } else if (scene >= 0) {
    paper.scrollBy(-dx, -dy);
  } else {
    position.x += dx;
    position.y += dy;
    place();
  }
  pointers.set(e.pointerId, e);
};
paper.onpointerup = (e) => {
  pointers.delete(e.pointerId);
  if (tapped) follow(tapped.target.closest("[data-go]")?.dataset.go);
  tapped = null;
};
paper.onpointercancel = (e) => {
  pointers.delete(e.pointerId);
  tapped = null;
};
document.onkeydown = (e) => {
  if (document.body.classList.contains("free")) return legacyKeys(e);
  if (dlg.open || !editor.hidden || !document.body.classList.contains("editing")) return;
  if (document.body.classList.contains("umlPage")) {
    if (e.key === "Escape") showScene(-1);
    return;
  }
  if (e.target.closest("#inspector")) { if(e.key==="Escape") toggleInspector(false); return; }
  if (e.key === "Escape") scene === -1 ? home() : showScene(-1);
  if (e.key === "Enter" || e.key===" "){
    const target=e.target.closest("[data-go]");
    if(target){e.preventDefault();follow(target.dataset.go)}
  }
  if ((e.ctrlKey || e.metaKey) && ["z", "y"].includes(e.key.toLowerCase())) {
    e.preventDefault();
    e.shiftKey || e.key === "y"
      ? rewind(redoStack, undoStack)
      : rewind(undoStack, redoStack);
  }
};
