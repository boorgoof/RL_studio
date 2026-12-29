function setting(key, title, value = "", multi = false, max = 120) {
  return (
    "<label>" +
    title +
    (multi ? '<textarea rows="3"' : "<input") +
    ' maxlength="' +
    max +
    '" id="set' +
    key +
    '"' +
    (multi
      ? ">" + esc(value) + "</textarea>"
      : ' value="' + esc(value) + '">') +
    "</label>"
  );
}
function displayEditor(notes=false) {
  const d = ep().display;
  openEditor(notes ? "Episode notes" : "Observation and action format",
    '<div class="exampleEditor">' + (notes ?
    `${setting("summary","Summary",d.summary)}
    ${setting("guide","Episode notes",d.guide,true,8000)}`
    : `<p>Applies to this environment.</p>
    <label>Observations and actions<select id="setkind"><option value="vector">Batched vectors</option><option value="integer" ${d.kind==="integer"?"selected":""}>Discrete integers</option></select></label>
    ${setting("batch","Dimension key (e.g. B = parallel environments)",d.batch ?? (d.kind==="integer"?"":"B = parallel environments"), false,90)}
    ${setting("policy","Decision method (e.g. Q-table)",d.policy,false,45)}
    <label>Policy feedback<select id="setfeedbackMode">
      <option value="training">Training — show reward feedback</option>
      <option value="inference" ${d.feedbackMode==="inference"?"selected":""}>Inference — observations only</option>
    </select></label>
`) + "</div>" + actions(),
    () => {
      snapshot();
      for (const el of $$("#editorPage .exampleEditor [id]"))
        d[el.id.slice(3)] = el.value.trim();
      closeEditor();
      showScene(scene, true);
    },
  );
}
function dataRow(values) {
  return (
    '<div class="dataRow">' +
    values
      .map(
        (v) => '<textarea aria-label="Cell" rows="2">' + esc(v) + "</textarea>",
      )
      .join("") +
    '<button type="button" title="Remove row" onclick="this.parentNode.remove()">×</button></div>'
  );
}
function dataTable(id, headers, rows = []) {
  return `<div class="dataGrid" id="${id}" style="--cells:${headers.length}"><div class="dataRow">${headers.map((h) => "<b>" + h + "</b>").join("")}</div><section>${rows.map(dataRow).join("")}</section>
  <button type="button" class="outline" onclick="this.previousElementSibling.insertAdjacentHTML('beforeend',dataRow(Array(${headers.length}).fill('')))">+ Add row</button></div>`;
}
const readGrid = (id) =>
  $$("#" + id + " section .dataRow")
    .map((r) =>
      Array.from(r.querySelectorAll("textarea"), (t) => t.value.trim()),
    )
    .filter((row) => row.some(Boolean));
// Keep existing annotations editable without adding empty tables to new blocks.
function panelExtras(n,id){
  const notes=ep().notes[id];
  return [
    notes?.length ? `<h4>${esc(locationLabel(id.split(":")[1],Number(id.split(":")[0])))}</h4>
      <div id="noteGrid"><section>${notes.map(localNote).join("")}</section></div>` : "",
    n.columns?.length ? dataTable("pairGrid",["Left","Right"],n.columns) : "",
    n.table?.length ? setting("tableTitle","Table title",n.tableTitle)+dataTable("detailGrid",["Label","Value","Description"],n.table) : "",
  ].join("");
}
function readPanelExtras(data,id){
  if($("#pairGrid"))data.columns=readGrid("pairGrid");
  if($("#detailGrid")){
    data.table=readGrid("detailGrid");
    data.tableTitle=$("#settableTitle").value.trim();
  }
  if($("#noteGrid"))ep().notes[id]=readGrid("noteGrid");
}

function localNote([label="",value="",text=""]=[]){
  return `<div class="dataRow noteCard">
    <label>Label<textarea rows="1">${esc(label)}</textarea></label>
    <label>Value<textarea rows="1">${esc(value)}</textarea></label>
    <label>Notes<textarea rows="5">${esc(text)}</textarea></label>
    <button type="button" class="danger" aria-label="Remove note" onclick="this.parentNode.remove()">${icon("Trash2")}</button>
  </div>`;
}
