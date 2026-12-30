function validUml(rows) {
  return (
    Array.isArray(rows) &&
    rows.every((r, i) => {
      if (
        !Array.isArray(r) ||
        r.length !== 7 ||
        !r.every((x) => typeof x === "string")
      )
        return false;
      const seen = new Set([i]);
      for (let j = r[4]; j !== ""; j = rows[j][4]) {
        if (!/^\d+$/.test(j) || !rows[j] || seen.has(+j)) return false;
        seen.add(+j);
      }
      return true;
    })
  );
}
let diagramResize;
function uml(){
  const list=diagramLibrary(), active=environment().diagramIndex;
  const {rows,image,name,note,layout}=list[active];
  closeEditor();
  if (location.hash !== "#uml") location.hash = "uml";
  document.body.classList.remove("showExample");
  document.body.classList.add("umlPage");
  $$("#route .active").forEach((el) => el.classList.remove("active"));
  $('#route [title="UML"]').classList.add("active");
  $("#route .stepNav")?.remove();
  if(!$('#route [title="Open step"]'))$('#route [title="Reset"]').insertAdjacentHTML("afterend",stepNavigation(-1));
  $("#add").innerHTML=icon("Plus")+"New diagram";
  $("#add").title="New diagram";
  $("#add").onclick=()=>diagramNameDialog();
  $("#export").onclick=exportJson;
  $("#export").title="Export project";
  $("#umlPage").innerHTML=`<div class="umlLibrary">
    <div class="umlList"><div class="umlListTitle">Diagrams <span>${list.length}</span></div>
      ${btn("Upload","Import diagram","importDiagram()",true,"outline")}
      <div class="diagramChoices">${list.map((d,i)=>`<button data-diagram="${i}" aria-pressed="${i===active}">
        ${d.image?`<img alt="" src="${esc(d.image.src)}">`:icon("Network")}
        <span>${esc(d.name)}<small>${d.image?"Image":(d.imported?"Imported, ":"")+d.rows.length+(d.rows.length===1?" element":" elements")}</small></span></button>`).join("")}</div>
    </div>
    <div class="diagramView"><div class="umlBar">
      <h2>${esc(name)}</h2>
      ${btn("Pencil","Rename diagram","diagramNameDialog(true)")}
      ${btn("Trash2","Delete diagram","deleteDiagram()",false,"danger")}
      <div class="chartTools">${note?`<button id="umlNoteButton" class="outline" aria-expanded="${umlNoteOpen}" aria-controls="umlNote" onclick="toggleUmlNote()">${icon("CircleHelp")}How to read</button>`:
        btn("CircleHelp","Add notes","editDiagramNote()")}${btn("Minus","Zoom out","zoomUml(.8)")}<button id="umlRatio" title="Zoom 100%" onclick="zoomUml(1/umlView.k)"></button>${btn("Plus","Zoom in","zoomUml(1.25)")}${btn("Maximize","Fit to view","fitUml()")}${layout?btn("LayoutTemplate","Arrange automatically","arrangeUml()"):""}
      ${image?"":btn("Plus","Add element","editClass()",true,"primary")}</div>
    </div>
    <div class="umlBody">
    <div class="uml">${image?'<img class="modelChart" draggable="false" alt="Imported UML diagram">':classDiagram(rows,layout)}</div>
    ${note?`<div role="complementary" id="umlNote" aria-label="How to read this diagram" ${umlNoteOpen?"":"hidden"}><div class="noteHead"><strong>How to read</strong>
      ${btn("Pencil","Edit notes","editDiagramNote()")}${btn("X","Hide notes","toggleUmlNote(false)")}</div>
      ${note.includes("**")?'<div class="noteLegend"><code class="own">pink</code> your code<code>blue</code> framework</div>':""}${noteHtml(note)}</div>`:""}
    </div></div></div>`;
  $$(".diagramChoices button").forEach(button=>button.onclick=()=>{
    environment().diagramIndex=Number(button.dataset.diagram);save();uml();
  });
  const selected=$(".diagramChoices [aria-pressed=true]");
  selected.scrollIntoView({block:"nearest",inline:"nearest"});
  if(diagramResize)diagramResize.disconnect();
  diagramResize=new ResizeObserver(()=>{
    if(document.body.classList.contains("umlPage"))
      selected.scrollIntoView({block:"nearest",inline:"nearest"});
  });
  diagramResize.observe($(".diagramChoices"));
  const tree=$("#umlPage .modelChart");
  if(tree&&image)tree.src=image.src;
  bindUmlViewport(environment().id+":"+active+":"+name);
}
function editClass(i) {
  const list = currentDiagram().rows,
    r = list[i] || ["", "class", "", "", "", "extends", ""];
  const fields = [
    "Name",
    "Type",
    "Attributes or data",
    "Methods or operations",
    "Parent element",
    "Relationship to parent",
    "File or module",
  ];
  openEditor(
    "UML element",
    fields
      .map(
        (label, j) =>
          "<label>" +
          label +
          (j === 4
            ? '<select id="u4"><option value="">None</option>' +
              list
                .map((n, k) =>
                  k === i
                    ? ""
                    : `<option value="${k}" ${String(k) === r[4] ? "selected" : ""}>${esc(n[0])}</option>`,
                )
                .join("") +
              "</select>"
            : `<textarea id="u${j}" rows="${j === 2 || j === 3 ? 2 : 1}" ${j === 0 ? "required" : ""}>${esc(r[j])}</textarea>`) +
          "</label>",
      )
      .join("") +
      '<small id="cycle"></small>' +
      actions(
        '<button type="button" onclick="uml()">Cancel</button>' +
          (list[i]
            ? '<button type="button" class="danger" id="deleteClass">Delete</button>'
            : ""),
      ),
    () => {
      const copy = structuredClone(list);
      copy[i ?? list.length] = fields.map((_, j) => $("#u" + j).value.trim());
      if (!validUml(copy))
        return ($("#cycle").textContent =
          "This relationship would create a cycle.");
      const diagram = currentDiagram();
      if (diagram.layout && i === undefined) diagram.layout.push(null);
      diagram.rows = copy;
      save();
      uml();
    },
  );
  for(const [id,kind] of [["u0","Classe"],["u2","Attributo"],["u3","Metodo"],["u6","File"]])
    codeField($("#"+id),kind);
  if (list[i])
    $("#deleteClass").onclick = () => {
      if(!confirm("Delete "+r[0]+" from this diagram?"))return;
      list.splice(i, 1);
      currentDiagram().layout?.splice(i, 1);
      for (const n of list)
        if (n[4] !== "") {
          if (+n[4] === i) n[4] = "";
          else if (+n[4] > i) n[4] = String(+n[4] - 1);
        }
      save();
      uml();
    };
}

