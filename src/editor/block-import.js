// Import Reset and Step definitions from a simple CSV or JSON file, or from an exported project.
const importNames={
  reset:{configuration:"reset",parameters:"params",dataset:"dataset",reset:"simulator",
    state:"state",observation:"obs",info:"resetInfo"},
  step:{policy:"policy",action:"action",step:"transition",state:"state",observation:"obs",
    reward:"reward",end:"done",info:"info"}
};
const blockKeys=["description","formula","explanation","feedback","value","function","file","returns","variables","sources"];
const variableKeys=["name","symbol","description","dim","value","weight","formula","explanation","source"];
const csvBlockColumns=["section","block",...variableKeys.slice(0,-1)];

function importText(value,where){
  if(value==null)return "";
  if(!["string","number","boolean"].includes(typeof value))throw Error(where+": use text or a number.");
  return String(value).trim();
}
function knownKeys(item,allowed,where){
  if(!item||typeof item!=="object"||Array.isArray(item))throw Error(where+": expected an object.");
  const extra=Object.keys(item).find(k=>!allowed.includes(k));
  if(extra)throw Error(where+": unknown field “"+extra+"”.");
}
function variableRow(v,type,where){
  knownKeys(v,variableKeys,where);
  const t=k=>importText(v[k],where+", "+k);
  if(!t("name"))throw Error(where+": enter a name.");
  if(type==="reward")
    return [t("name"),t("weight"),t("description"),t("symbol"),t("dim"),t("formula"),t("explanation"),t("value")];
  if(t("weight"))throw Error(where+": weight is only for reward terms.");
  if(!vector(type))return [t("name"),t("value"),t("description"),t("symbol"),t("dim"),t("formula"),t("explanation")];
  const dim=t("dim")||"1";
  if(!/^[1-9]\d*$/.test(dim))throw Error(where+": dim must be a whole number from 1.");
  return [t("name"),dim,t("description"),t("symbol"),"",t("formula"),t("explanation"),t("value")];
}
// Fields missing from the file keep their current content.
function importedNode(existing,block,where){
  knownKeys(block,blockKeys,where);
  const n=structuredClone(existing);
  for(const [from,to] of [["description","desc"],["formula","formula"],["explanation","explanation"],["feedback","feedback"],["value","blockValue"]])
    if(block[from]!==undefined)n[to]=importText(block[from],where+", "+from);
  if(["function","file","returns"].some(k=>block[k]!==undefined)){
    n.implementation={call:"",file:"",result:"",...n.implementation};
    for(const [from,to] of [["function","call"],["file","file"],["returns","result"]])
      if(block[from]!==undefined)n.implementation[to]=importText(block[from],where+", "+from);
  }
  if(block.variables!==undefined){
    if(!Array.isArray(block.variables))throw Error(where+": variables must be a list.");
    // CSV files have no source column, so keep the source of variables with the same name.
    const old=new Map(n.rows.map((r,i)=>[r[0],n.bindings?.[i]||null]));
    n.rows=block.variables.map((v,i)=>variableRow(v,n.type,where+", variable "+(i+1)));
    const bindings=block.variables.map((v,i)=>{
      if(v.source===undefined)return old.get(n.rows[i][0])||null;
      const at=where+", source of "+n.rows[i][0];
      knownKeys(v.source,["kind","owner","access"],at);
      if(!Object.hasOwn(bindingKinds,v.source.kind))throw Error(at+": use one of "+Object.keys(bindingKinds).join(", ")+".");
      return [v.source.kind,importText(v.source.owner,at),importText(v.source.access,at)];
    });
    if(bindings.some(Boolean))n.bindings=bindings;else delete n.bindings;
  }
  if(block.sources!==undefined){
    if(!Array.isArray(block.sources))throw Error(where+": sources must be a list.");
    n.sources=block.sources.map(s=>{
      knownKeys(s,["kind","name","purpose"],where+", sources");
      const kind=sourceTypes.find(k=>sourceLabel(k).toLowerCase()===String(s.kind).toLowerCase());
      if(!kind)throw Error(where+": unknown source kind “"+s.kind+"”.");
      return [kind,importText(s.name,where),importText(s.purpose,where)];
    });
  }
  return n;
}
function exportedBlock(n){
  const out={}, set=(o,k,v)=>{if(v)o[k]=v};
  set(out,"description",n.desc);set(out,"formula",n.formula);set(out,"explanation",n.explanation);
  set(out,"feedback",n.feedback);set(out,"value",n.blockValue);
  set(out,"function",n.implementation?.call);set(out,"file",n.implementation?.file);set(out,"returns",n.implementation?.result);
  out.variables=n.rows.map((row,i)=>{
    const [name,second,description,symbol,dim,formula,explanation,actual]=rowParts(row,n.type==="reward");
    const v={name}, vec=vector(n.type), reward=n.type==="reward";
    set(v,"symbol",symbol);set(v,"description",description);set(v,"dim",vec?second:dim);
    if(reward)set(v,"weight",second);
    set(v,"value",vec||reward?actual:second);set(v,"formula",formula);set(v,"explanation",explanation);
    const b=n.bindings?.[i];
    if(b)v.source={kind:b[0],owner:b[1],access:b[2]};
    return v;
  });
  const sources=sourceRows(n);
  if(sources.length)out.sources=sources.map(([kind,name,purpose])=>({kind:sourceLabel(kind),name,purpose}));
  return out;
}
function currentBlocks(){
  const out={};
  for(const [section,names] of Object.entries(importNames)){
    out[section]={};
    for(const [name,key] of Object.entries(names))out[section][name]=exportedBlock(field(key,section==="reset"?0:1));
  }
  return out;
}
function blockTemplate(csv){
  const data=currentBlocks();
  let text;
  if(csv){
    const rows=[csvBlockColumns];
    for(const [section,blocks] of Object.entries(data))for(const [name,b] of Object.entries(blocks)){
      rows.push([section,name,"","",b.description,"","","",b.formula,b.explanation]);
      for(const v of b.variables)rows.push([section,name,...csvBlockColumns.slice(2).map(k=>v[k])]);
    }
    text=rows.map(r=>r.map(v=>'"'+String(v??"").replaceAll('"','""')+'"').join(",")).join("\n")+"\n";
  }else text=JSON.stringify(data,null,2);
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([text],{type:csv?"text/csv":"application/json"}));
  a.download="reset-step."+(csv?"csv":"json");a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function blocksFromCsv(text){
  const rows=csvRecords(text), out={};
  for(const [i,row] of rows.entries()){
    const where="Row "+(i+2);
    knownKeys(row,csvBlockColumns,where);
    if(!Object.hasOwn(importNames,row.section||""))throw Error(where+": section must be reset or step.");
    if(!Object.hasOwn(importNames[row.section],row.block||""))
      throw Error(where+": use one of these blocks for "+row.section+": "+Object.keys(importNames[row.section]).join(", ")+".");
    const block=(out[row.section]??={})[row.block]??={};
    if(row.name){
      const v={};
      for(const k of csvBlockColumns.slice(2))if(row[k])v[k]=row[k];
      (block.variables??=[]).push(v);
    }else for(const k of ["description","formula","explanation"])if(row[k])block[k]=row[k];
  }
  return out;
}
// Return either named blocks or a validated project. Nothing changes until the import is confirmed.
function parseBlocks(text,json){
  text=text.replace(/^\uFEFF/,"");
  const data=json?JSON.parse(text):blocksFromCsv(text);
  if(Array.isArray(data?.environments)){
    if(!valid(data)||!validStudio(data))throw Error("This RL Studio project is not valid.");
    setup(data);
    return {project:data};
  }
  knownKeys(data,Object.keys(importNames),"File");
  for(const [section,blocks] of Object.entries(data)){
    knownKeys(blocks,Object.keys(importNames[section]),section);
    for(const [name,block] of Object.entries(blocks))
      importedNode(field(importNames[section][name],section==="reset"?0:1),block,section+"."+name);
  }
  if(!Object.values(data).some(b=>Object.keys(b).length))throw Error("The file has no Reset or Step blocks.");
  return {blocks:data};
}
const inSection=(key,i,section)=>(category(key,i)==="reset")===(section==="reset");
function draftWithBlocks(incoming,sections,envId){
  const draft=structuredClone(ep());
  if(incoming.project){
    const source=incoming.project.environments.find(e=>e.id===envId), from=source.episode;
    for(const section of sections){
      for(const group of section==="reset"?["reset"]:["step","reward","policy"])
        copyComponent(source,{episode:draft},group);
      const here=id=>{const [i,key]=id.split(":");return Object.hasOwn(slots,key)&&inSection(key,+i,section)};
      for(const id of Object.keys(draft.notes))if(here(id))delete draft.notes[id];
      for(const [id,rows] of Object.entries(from.notes))if(here(id))draft.notes[id]=structuredClone(rows);
      if(from.layouts?.[section])(draft.layouts??={})[section]=structuredClone(from.layouts[section]);
      for(const k of section==="reset"?["resetState"]:["kind","batch","control","policy","stepState","feedbackMode"]){
        if(from.display[k]===undefined)delete draft.display[k];
        else draft.display[k]=from.display[k];
      }
    }
    return draft;
  }
  // Read every current block first: Reset can share its state and observation with Step.
  const updates=[];
  for(const section of sections)for(const [name,block] of Object.entries(incoming.blocks[section]||{})){
    const key=importNames[section][name];
    updates.push([section,key,importedNode(field(key,section==="reset"?0:1),block,section+"."+name)]);
  }
  for(const [section,key,n] of updates){
    const boundary=["state","obs"].includes(key);
    if(section==="reset"){
      if(boundary)draft.overrides["0:"+key]=n;
      else draft.fields[key]=n;
      if(["reset","params","dataset"].includes(key)){
        const items=((draft.layouts??={}).reset??={items:[],styles:{}}).items;
        if(!items.some(v=>v.id===key))items.push({id:key,inside:key!=="dataset",arrow:"",
          title:{reset:"Reset configuration",params:"Parameters",dataset:"Dataset"}[key]});
      }
    }else{
      if(boundary)draft.overrides["0:"+key]??=structuredClone(draft.fields[key]);
      for(const id of Object.keys(draft.overrides))
        if(id.split(":")[1]===key&&!(boundary&&id==="0:"+key))delete draft.overrides[id];
      draft.fields[key]=n;
    }
  }
  return draft;
}
function importBlocksDialog(){
  let incoming;
  modal("Import Reset and Step",`<div class="umlImport">
    <p><b>RL Studio project (JSON)</b><br>Copy Reset, Step or both from an exported project.</p>
    <p><b>Block file (CSV or JSON)</b><br>Start from a template with a complete CartPole example, or from the blocks of this environment. Blocks missing from the file stay unchanged.</p>
    <p class="fileLinks"><a href="templates/reset-step-template.csv" download target="_blank">CSV template</a><a href="templates/reset-step-template.json" download target="_blank">JSON template</a></p>
    <p class="fileLinks"><button type="button" id="blocksCsv">Current blocks (CSV)</button><button type="button" id="blocksJson">Current blocks (JSON)</button></p>
    <label>File<input required type="file" id="blocksFile" accept=".json,.csv"></label>
    <label id="blocksEnv" hidden>Environment<select></select></label>
    <div id="blocksParts" class="blockParts" hidden>
      <label><input type="checkbox" value="reset">Reset</label>
      <label><input type="checkbox" value="step">Step</label></div>
    <div id="blocksPreview" role="status"></div></div>`+actions("","Import"),()=>{
    const sections=chosen();
    if(!incoming||!sections.length)return;
    const original=ep();
    let draft;
    try{
      draft=draftWithBlocks(incoming,sections,envs.value);
      if(!validEpisode({episode:draft}))throw Error("The imported blocks are not valid.");
    }catch(error){preview.textContent=error.message;return}
    environment().episode=draft;
    try{persistRange()}
    catch{preview.textContent="Not enough browser storage. Nothing was changed.";return}
    finally{environment().episode=original}
    snapshot();
    environment().episode=draft;
    dlg.close();
    showScene(scene);
    toast("Imported "+sections.map(s=>s==="reset"?"Reset":"Step").join(" and ")+". Use Undo to go back.");
  });
  const button=$("#dialog .primary"), preview=$("#blocksPreview"), input=$("#blocksFile"),
    parts=$("#blocksParts"), envs=$("#blocksEnv select");
  const chosen=()=>[...parts.querySelectorAll("input:checked")].map(el=>el.value);
  function describe(){
    const sections=chosen();
    button.disabled=!incoming||!sections.length;
    if(!incoming)return;
    const edits=Object.keys(ep().overrides).filter(id=>{
      const [i,key]=id.split(":");
      if(!sections.includes("step")||inSection(key,+i,"reset"))return false;
      return incoming.project||Object.entries(importNames.step).some(([name,k])=>k===key&&incoming.blocks.step?.[name]);
    }).length;
    const list=incoming.project?[]:sections.map(s=>(s==="reset"?"Reset: ":"Step: ")+Object.keys(incoming.blocks[s]||{}).join(", "));
    if(edits)list.push("Replaces "+edits+(edits===1?" edit":" edits")+" made to individual steps.");
    list.push("Saved examples stay unchanged.");
    preview.replaceChildren(...list.map(text=>Object.assign(document.createElement("p"),{textContent:text})));
  }
  button.disabled=true;
  $("#blocksJson").onclick=()=>blockTemplate(false);
  $("#blocksCsv").onclick=()=>blockTemplate(true);
  parts.onchange=describe;
  input.onchange=async()=>{
    const file=input.files[0];
    incoming=null;button.disabled=true;preview.replaceChildren();parts.hidden=true;$("#blocksEnv").hidden=true;
    if(!file)return;
    try{
      if(file.size>5000000)throw Error("Choose a file smaller than 5 MB.");
      incoming=parseBlocks(await file.text(),/\.json$/i.test(file.name));
      for(const el of parts.querySelectorAll("input")){
        const found=!!incoming.project||Object.keys(incoming.blocks[el.value]||{}).length>0;
        el.disabled=!found;el.checked=found;
      }
      parts.hidden=false;
      if(incoming.project){
        envs.replaceChildren(...incoming.project.environments.map(e=>new Option(e.name,e.id)));
        envs.value=incoming.project.active;
        $("#blocksEnv").hidden=incoming.project.environments.length<2;
      }
      describe();
    }catch(error){incoming=null;preview.textContent=error instanceof SyntaxError?"This file is not valid JSON.":error.message}
  };
}
