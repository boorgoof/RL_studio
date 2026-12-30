// A reference image and editable class rows can coexist in one environment.
function validUmlImage(value){
  return value===undefined || (value && typeof value.name==="string" &&
    typeof value.src==="string" && frameImage.test(value.src));
}
function externalClasses(text,json){
  const source=text.replace(/^\uFEFF/,"");
  const parsed=json?JSON.parse(source):csvRecords(source);
  const items=Array.isArray(parsed)?parsed:parsed?.uml;
  if(!Array.isArray(items)||!items.length||items.length>500)
    throw Error("Choose a diagram with 1–500 elements.");
  const rows=items.every(Array.isArray)?items:items.map(item=>{
    if(!item||typeof item.name!=="string")throw Error("Each element needs a name.");
    return ["name","type","attributes","methods","parent","relation","file"].map(k=>{
      const v=item[k]??"";
      if(Array.isArray(v)&&v.every(s=>typeof s==="string"))return v.join("\n");
      if(typeof v!=="string")throw Error("Use text for "+k+".");
      return v.trim();
    });
  });
  if(!items.every(Array.isArray)){
    const names=rows.map(row=>row[0]);
    if(new Set(names).size!==names.length)throw Error("Each class needs a unique name.");
    for(const row of rows){
      row[1]||="class";
      if(!row[4])continue;
      const parent=names.indexOf(row[4]);
      if(parent<0)throw Error("Unknown parent: "+row[4]);
      row[4]=String(parent);
    }
  }
  if(!validUml(rows)||rows.some(row=>!row[0].trim()))throw Error("Check element names, parents and circular links.");
  return rows;
}
function validDiagramLibrary(env){
  return env.diagrams===undefined || (Array.isArray(env.diagrams)&&env.diagrams.every(d=>
    d && typeof d.name==="string" && d.name.trim() && (d.note===undefined||typeof d.note==="string") &&
    (d.layout===undefined||(Array.isArray(d.layout)&&d.layout.length===d.rows?.length&&
      d.layout.every(p=>p===null||(Array.isArray(p)&&p.length===2&&p.every(Number.isFinite))))) &&
    (d.image!==undefined?validUmlImage(d.image):validUml(d.rows))));
}
function diagramLibrary(){
  const env=environment();
  if(!env.diagrams){
    env.diagrams=[{name:"Main diagram",rows:env.uml||[]}];
    if(env.umlImage)env.diagrams.push({name:env.umlImage.name,image:env.umlImage});
    delete env.uml;
    delete env.umlImage;
  }
  if(!env.diagrams[env.diagramIndex]||!Number.isInteger(env.diagramIndex))env.diagramIndex=0;
  return env.diagrams;
}
function currentDiagram(){
  return diagramLibrary()[environment().diagramIndex];
}
function uniqueDiagramName(base,skip=-1){
  const list=diagramLibrary();
  let label=base, n=2;
  while(list.some((d,i)=>i!==skip&&d.name.toLowerCase()===label.toLowerCase()))label=base+" ("+(n++)+")";
  return label;
}
function storeDiagrams(list,index){
  const env=environment(), previous=env.diagrams, selected=env.diagramIndex;
  env.diagrams=list;env.diagramIndex=index;
  try{cloud.store(db,true)}
  catch{
    env.diagrams=previous;env.diagramIndex=selected;
    toast("Not enough browser storage. Nothing was changed.");
    return false;
  }
  save();
  return true;
}
function diagramNameDialog(rename=false){
  const list=diagramLibrary(), index=environment().diagramIndex;
  modal(rename?"Rename diagram":"New diagram",'<label>Diagram name<input id="diagramName" maxlength="160" required value="'+
    esc(rename?list[index].name:uniqueDiagramName("New diagram"))+'"></label>'+
    (rename?"":'<label>Start from<select id="diagramPreset">'+presetOptions()+'</select></label><small id="presetHelp">Presets show which methods the framework provides and which ones you write.</small>')+actions("",rename?"Rename":"Create"),()=>{
    const input=$("#diagramName"), name=input.value.trim();
    if(!name||uniqueDiagramName(name,rename?index:-1)!==name){
      input.setCustomValidity("Enter a unique diagram name.");input.reportValidity();return;
    }
    const next=list.slice();
    if(rename)next[index]={...list[index],name};
    else{
      const preset=umlPresets.find(p=>p.id===$("#diagramPreset").value);
      next.push(preset?{name,rows:structuredClone(preset.rows),note:preset.note}:{name,rows:[]});
    }
    if(storeDiagrams(next,rename?index:next.length-1)){dlg.close();uml()}
  });
  let named=false;
  $("#diagramName").oninput=e=>{named=true;e.target.setCustomValidity("")};
  if(!rename)$("#diagramPreset").onchange=e=>{
    const preset=umlPresets.find(p=>p.id===e.target.value);
    if(!named){
      $("#diagramName").value=uniqueDiagramName(preset?.name||"New diagram");
      $("#diagramName").setCustomValidity("");
    }
  };
  $("#diagramName").select();
}
function editDiagramNote(){
  const list=diagramLibrary(), index=environment().diagramIndex;
  openEditor("Diagram notes",'<div class="exampleEditor">'+setting("note","Notes",list[index].note,true,4000)+"<small># heading &nbsp; 1. step &nbsp; - item &nbsp; `framework code` &nbsp; **your code**</small></div>"+actions(),()=>{
    const next=list.slice(), note=$("#setnote").value.trim();
    next[index]={...list[index],note};
    if(!note)delete next[index].note;
    if(storeDiagrams(next,index)){closeEditor();uml()}
  });
}
function deleteDiagram(){
  const list=diagramLibrary(), index=environment().diagramIndex;
  if(!confirm("Delete “"+list[index].name+"” from this environment? This cannot be undone."))return;
  const next=list.filter((_,i)=>i!==index);
  if(!next.length)next.push({name:"Main diagram",rows:[]});
  if(storeDiagrams(next,Math.min(index,next.length-1)))uml();
}
function importDiagram(){
  const list=diagramLibrary();
  let incoming;
  modal("Import diagram",`<div class="umlImport">
    <p><b>PNG, JPEG or WebP</b><br>Attach a zoomable reference image. Your editable classes stay separate.</p>
    <p><b>CSV or JSON</b><br>Create a separate editable diagram.</p>
    <a href="templates/uml-template.csv" download target="_blank">CSV template</a> &nbsp; <a href="templates/uml-template.json" download target="_blank">JSON template</a>
    <label>Diagram file<input required type="file" id="umlFile" accept=".png,.jpg,.jpeg,.webp,.csv,.json"></label>
    <label>Diagram name<input id="importName" maxlength="160" required></label>
    <div id="umlPreview" role="status"></div>
  </div>`+actions("","Import"),()=>{
    if(!incoming)return;
    const name=$("#importName").value.trim();
    if(!name||name!==uniqueDiagramName(name)){
      $("#umlPreview").textContent="Enter a unique diagram name.";return;
    }
    const item=Array.isArray(incoming)?{name,rows:incoming,imported:true}:{name,image:incoming};
    if(!storeDiagrams([...list,item],list.length)){
      $("#umlPreview").textContent="Not enough browser storage. Try a smaller file.";return;
    }
    dlg.close();uml();
  });
  const button=$("#dialog .primary"), preview=$("#umlPreview"), input=$("#umlFile");
  button.disabled=true;
  input.onchange=async()=>{
    const file=input.files[0];
    button.disabled=true;incoming=null;preview.replaceChildren();
    if(!file)return;
    $("#importName").value=uniqueDiagramName(file.name.replace(/\.[^.]+$/,"").slice(0,140)||"Diagram");
    input.disabled=true;
    try{
      if(file.size>3000000)throw Error("Choose a file smaller than 3 MB.");
      if(/\.(json|csv)$/i.test(file.name)){
        incoming=externalClasses(await file.text(),/\.json$/i.test(file.name));
        preview.textContent="Add "+incoming.length+" elements: "+incoming.slice(0,5).map(r=>r[0]).join(", ")+(incoming.length>5?"…":"");
      }else{
        const src=await new Promise((ok,fail)=>{
          const reader=new FileReader();
          reader.onload=()=>ok(reader.result);reader.onerror=fail;reader.readAsDataURL(file);
        });
        if(!frameImage.test(src))throw Error("Choose PNG, JPEG, WebP, CSV or JSON.");
        const image=new Image();image.src=src;await image.decode();
        preview.append(image);
        incoming={name:file.name,src};

      }
      button.disabled=false;
    }catch(error){preview.textContent=error.message||"Unable to read the diagram."}
    finally{input.disabled=false}
  };
}
