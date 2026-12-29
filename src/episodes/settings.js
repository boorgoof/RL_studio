function exampleSettings(){
  const r=ep().run, {moves,columns}=stepTable(r);
  const column=(name="",index="")=>`<div class="flex"><input aria-label="Column name" data-origin="${index}" required placeholder="Column name" value="${esc(name)}">
    <button type="button" class="danger" title="Remove column">${icon("Trash2")}</button></div>`;
  openEditor("Example settings",`<div class="exampleEditor">
    ${setting("title","Title",r.title,false,120)}
    <div class="runMeta">${algorithmField(r.algorithm)}${setting("end","End reason",r.end,false,90)}</div>
    <h4>Extra columns</h4>
    <div id="movesGrid" class="columnSettings">${columns.map(column).join("")}</div>
    <button id="newInfo" class="outline" type="button">+ Add column</button>
    <p id="runError" role="alert"></p></div>`+actions('<button type="button" class="danger" id="clearRun">Remove example</button>'),()=>{
      const names=measurementNames(), sources=$$("#movesGrid input").map(el=>el.dataset.origin);
      if(names.some(v=>!v)||new Set(names.map(v=>v.toLowerCase())).size!==names.length)
        return $("#runError").textContent="Give each column a unique name.";
      const next={...r,title:$("#settitle").value.trim(),algorithm:$("#setalgorithm").value.trim(),end:$("#setend").value.trim(),
        columns:names,moves:moves.map(row=>[...row.slice(0,3),...sources.map(k=>k===""?"":row[3+Number(k)])]),
        frames:r.frames?.map(remapMeasurements)};
      const step=Number($(".historyScroll .current")?.dataset.frame||0);
      if(commitRun(next)){closeEditor();renderRun(step)}
    });
  bindAlgorithm();
  $("#newInfo").onclick=()=>{
    $("#movesGrid").insertAdjacentHTML("beforeend",column());
    $("#movesGrid .flex:last-child input").focus();
  };
  $("#movesGrid").onclick=e=>{
    const row=e.target.closest("button")?.parentElement;
    if(!row)return;
    if(row.querySelector("input").dataset.origin!==""&&!confirm("Remove this column and all its values when you save?"))return;
    row.remove();
  };
  $("#clearRun").onclick=()=>{
    if(!confirm("Remove this example and all its photos?"))return;
    snapshot();
    const others=ep().otherRuns||[];
    ep().runPosition=Math.max(0,Math.min(ep().runPosition||0,others.length-1));
    ep().run=others.splice(ep().runPosition,1)[0];
    closeEditor();showScene(ep().run?-2:-1);
  };
}
function runEditor(create=false) {
  if(create!==true&&ep().run)return exampleSettings();
  openEditor(
    "New example",
    `<div class="exampleEditor">
    <div class="runMeta">
    ${setting("title","Title (optional)","",false,120)}
    ${algorithmField()}
    </div>
    <p>Start with Reset, then use Add step. Each step uses the variables defined in your environment.</p>
    <details class="runImport"><summary>Generate with AI or import CSV / JSON</summary>
      <p>Download instructions for this environment. Give them to your AI with a recording or a task description, then choose the returned JSON below. Review variable descriptions before sharing.</p>
      <button type="button" class="outline" id="getBrief">Download AI instructions</button>
      <p>Use a CSV with headers or a JSON array of rows. Start with a reset row containing only the initial state and its measurements. Then supply an action and any recorded observation, reward or state per step. Add columns such as measure.Speed (m/s) for extra measurements. Leave them empty at reset.</p>
      <button type="button" class="outline" id="getTemplate">Download CSV template</button>
      <label>Choose a file<input id="rolloutFile" type="file" accept=".csv,.json"></label><strong id="importResult"></strong></details>
    <p id="runError" role="alert"></p></div>`+actions("", "Create example"),()=>{
      const imported=draft();
      const next={start:"",moves:[],columns:[],frames:[],reset:{},map:"",end:"",legend:"",description:"",
        title:$("#settitle").value.trim(),algorithm:$("#setalgorithm").value.trim(),...imported};
      if(!commitRun(next,true))return;
      closeEditor();
      showScene(-2);
      if(!imported)editFrame(0,()=>renderRun(0));
    });
  bindAlgorithm();
  const draft=bindRolloutImport();
}


function remapMeasurements(frame){
  if(!frame.signalFormulas)return frame;
  const formulas=Object.fromEntries(Object.entries(frame.signalFormulas).filter(([k])=>!k.startsWith("measure")));
  $$("#movesGrid input").forEach((input,i)=>{
    const source=input.dataset.origin;
    if(source!=="" && frame.signalFormulas["measure"+source])formulas["measure"+i]=frame.signalFormulas["measure"+source];
  });
  return {...frame,signalFormulas:formulas};
}
