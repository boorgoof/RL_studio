function editExample(){
  const r=ep().run;
  openEditor("Edit example",`<div class="exampleEditor">
    ${setting("title","Title",r.title,false,120)}
    <div class="runMeta">${algorithmField(r.algorithm)}${setting("end","End reason",r.end,false,90)}</div>
    <p id="runError" role="alert"></p></div>`+actions('<button type="button" class="danger" id="clearRun">Delete example</button>'),()=>{
      const next={...r,title:$("#settitle").value.trim(),algorithm:$("#setalgorithm").value.trim(),end:$("#setend").value.trim()};
      const step=Number($(".historyScroll .current")?.dataset.frame||0);
      if(commitRun(next)){closeEditor();renderRun(step)}
    });
  bindAlgorithm();
  $("#clearRun").onclick=()=>{
    if(!confirm("Delete this example, including all steps, notes and images?"))return;
    snapshot();
    const others=ep().otherRuns||[];
    ep().runPosition=Math.max(0,Math.min(ep().runPosition||0,others.length-1));
    ep().run=others.splice(ep().runPosition,1)[0];
    closeEditor();showScene(ep().run?-2:-1);
  };
}

function exampleActions(){
  return btn("Plus","New example","runEditor()",true,"outline") +
    btn("Upload","Import","runEditor('import')",true,"outline");
}

function runEditor(mode="new") {
  const importing=mode==="import";
  const source=importing ? `<section class="runImport">
    <button type="button" class="outline" id="getTemplate">Download CSV template</button>
    <label>Episode file (CSV or JSON)<input id="rolloutFile" type="file" accept=".csv,.json"></label>
    <strong id="importResult" role="status"></strong>
    <p>Start with Reset. Leave action and reward empty on that row. Include an action for each following step.</p>
  </section>` : "";
  openEditor(
    importing ? "Import example" : "New example",
    `<div class="exampleEditor">
    ${source}
    <div class="runMeta">
    ${setting("title","Title (optional)","",false,120)}
    ${algorithmField()}
    </div>
    ${importing ? "" : "<p>Start with Reset, then use Add step. Each step uses the variables defined in your environment.</p>"}
    <p id="runError" role="alert"></p></div>`+actions("", importing ? "Import" : "Create example"),()=>{
      const imported=draft?.();
      if(importing&&!imported)return;
      const next={start:"",moves:[],columns:[],frames:[],reset:{},map:"",end:"",legend:"",description:"",
        title:$("#settitle").value.trim(),algorithm:$("#setalgorithm").value.trim(),...imported};
      if(!commitRun(next,true))return;
      closeEditor();
      showScene(-2);
      if(!imported)editFrame(0,()=>renderRun(0));
    });
  bindAlgorithm();
  const draft=importing ? bindRolloutImport() : null;
}
