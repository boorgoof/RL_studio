// A rollout is one reset row followed by one row per transition.
function csvRecords(source) {
  const records=[];
  let row=[],value="",quoted=false;
  for(let i=0;i<source.length;i++){
    const c=source[i];
    if(c==='"'){
      if(quoted && source[i+1]==='"'){value+='"';i++}
      else quoted=!quoted;
    }else if(!quoted && (c===","||c==="\n"||c==="\r")){
      row.push(value.trim());value="";
      if(c!==","){
        if(row.some(Boolean))records.push(row);
        row=[];
        if(c==="\r" && source[i+1]==="\n")i++;
      }
    }else value+=c;
  }
  if(quoted)throw Error("A quoted CSV field is incomplete.");
  row.push(value.trim());if(row.some(Boolean))records.push(row);
  const headers=records.shift()||[];
  if(new Set(headers).size!==headers.length)throw Error("CSV headers must be unique.");
  return records.map((values,i)=>{
    if(values.length!==headers.length)throw Error("Check the column count on row "+(i+2)+".");
    return Object.fromEntries(headers.map((h,j)=>[h,values[j]]));
  });
}
function columnFor(v) {
  const occurrence=JSON.parse(v.id)[2];
  return v.group+"."+v.name+(occurrence?"#"+(occurrence+1):"");
}
function rolloutTemplate() {
  const fields=new Set(["state","action","reward","observation","note"]);
  for(let i=0;i<=ep().steps;i++)for(const v of frameFields(i))fields.add(columnFor(v));
  const header=Array.from(fields,k=>'"'+k.replaceAll('"','""')+'"').join(",");
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([header+"\n"],{type:"text/csv"}));
  a.download="episode-template.csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function worksheetKeys(id){
  const keys=learningMethods[id][2].split(" ");
  if(["q","sarsa","expected"].includes(id))keys.push("before","index","epsilon");
  if(!["vi","policy"].includes(id))keys.push("terminal");
  if(["first","es"].includes(id))keys.push("repeat");
  return keys;
}
function importFrameOptions(row,t,fields,keys,frame,scalar,algorithm){
  const fail=reason=>{throw Error("Step "+t+": "+reason)};
  const entries=(key)=>{
    const value=row[key];
    if(value===undefined)return [];
    if(!value||typeof value!=="object"||Array.isArray(value))fail("Expected an object for "+key);
    return Object.entries(value);
  };
  if(row.grid&&row.image)fail("Choose either grid or image.");
  if(row.grid!==undefined)frame.grid=row.grid;
  if(row.image!==undefined){
    if(typeof row.image!=="string"||row.image.length>1398130)fail("Use an embedded image up to 1 MB.");
    frame.image=row.image;
  }
  if(row.calculations!==undefined){
    if(!Array.isArray(row.calculations))fail("Expected a list of calculations.");
    frame.calculations=row.calculations.map(item=>{
      if(!Array.isArray(item)||item.length!==3)fail("Use [name, formula, value] for each calculation.");
      return item.map(scalar);
    });
  }
  const signals=new Map([["state","state"],["observation","obs"]]);
  if(t){
    signals.set("action","action");signals.set("reward","reward");
    keys.forEach((key,i)=>signals.set(key,"measure"+i));
  }
  for(const [key,formula] of entries("formulas")){
    if(typeof formula!=="string")fail("Use text for formula "+key);
    const field=fields.find(v=>columnFor(v)===key);
    if(signals.has(key))(frame.signalFormulas??={})[signals.get(key)]=formula;
    else if(field)(frame.formulas??={})[field.id]=formula;
    else fail("Unknown formula key "+key);
  }
  if(row.learning!==undefined){
    const id=methodId(algorithm);
    if(!t||!id)fail("Learning needs a transition and a supported algorithm on the reset row.");
    const allowed=worksheetKeys(id);
    frame.learning={id};
    for(const [key,value] of entries("learning")){
      if(!allowed.includes(key))fail("Unknown learning input "+key);
      if(["terminal","repeat"].includes(key)){
        if(typeof value!=="boolean")fail(key+" must be true or false.");
        frame.learning[key]=value;
      }else frame.learning[key]=scalar(value);
    }
    frame.learning.terminal??=learningTerminal(frame);
  }
  if(!validFrames([frame]))fail("Check the grid, embedded image and optional fields.");
}
function parseRollout(text,json) {
  const data=json?JSON.parse(text):csvRecords(text.replace(/^\uFEFF/,""));
  if(!Array.isArray(data)||data.length<2||data.length>501)
    throw Error("Provide one reset row and between 1 and 500 steps.");
  const scalar=v=>v==null?"":typeof v==="object"?JSON.stringify(v):String(v).trim();
  const keys=[...new Set(data.flatMap(row=>Object.keys(row||{})))].filter(k=>k.startsWith("measure.") || k==="metric");
  const columns=keys.map(k=>k==="metric"?"Measurement":k.slice(8).trim());
  if(columns.some(name=>!name))throw Error("Give each measure. column a name.");
  const metadata={};
  if(json)for(const [name,max] of Object.entries({title:120,algorithm:100,parameters:200,end:90})){
    const value=data[0]?.[name];
    if(value===undefined)continue;
    if(typeof value!=="string"||value.length>max)throw Error("Invalid "+name+" on reset.");
    metadata[name]=value.trim();
  }
  const frames=[],moves=[];
  for(const [t,row] of data.entries()){
    if(!row || Array.isArray(row)||typeof row!=="object"|| (t&&!scalar(row.action)))
      throw Error("Check the action at step "+t+".");
    if(t===0&&(scalar(row.action)||scalar(row.reward)))throw Error("Leave action and reward empty on the reset row.");
    if(!t && keys.some(k=>scalar(row[k])))throw Error("Step measurements start at step 1. Leave them empty at reset.");
    const values={}, used=new Set(["state","action","reward","observation","note",...keys]);
    const fields=frameFields(t);
    if(json){
      for(const key of ["grid","image","calculations","formulas","learning"])used.add(key);
      if(!t)for(const key of Object.keys(metadata))used.add(key);
    }
    for(const v of fields){
      const col=columnFor(v);
      used.add(col);
      if(Object.hasOwn(row,col))values[v.id]=scalar(row[col]);
    }
    const unknown=Object.keys(row).filter(k=>!used.has(k)&&scalar(row[k]));
    if(unknown.length)throw Error("Unknown field at step "+t+": "+unknown[0]+". Check the template.");
    const frame={obs:scalar(row.observation),note:scalar(row.note),values};
    if(json)importFrameOptions(row,t,fields,keys,frame,scalar,metadata.algorithm);
    frames.push(frame);
    if(t)moves.push([scalar(row.action),scalar(row.state),scalar(row.reward),...keys.map(k=>scalar(row[k]))]);
  }
  return {...metadata,start:scalar(data[0].state),columns,moves,reset:frames.shift(),frames};
}
function bindRolloutImport() {
  const uploader=$("#rolloutFile");
  let imported;
  $("#saveEditor").disabled=true;
  $("#getTemplate").onclick=rolloutTemplate;
  uploader.onchange=async()=>{
    const file=uploader.files[0];
    if(!file)return;
    const msg=$("#runError"), submit=$("#saveEditor");
    submit.disabled=true;
    uploader.disabled=true;
    try{
      const result=parseRollout(await file.text(),/\.json$/i.test(file.name));
      if(!uploader.isConnected)return;
      if(result.title)$("#settitle").value=result.title;
      if(result.algorithm){
        $("#methodChoice").value=methodId(result.algorithm)||"custom";
        $("#methodChoice").onchange();
        $("#setalgorithm").value=result.algorithm;
      }
      if(result.parameters)$("#setparameters").value=result.parameters;
      delete result.title;
      delete result.parameters;
      delete result.algorithm;
      imported=result;
      if(!$("#settitle").value)$("#settitle").value=file.name.replace(/\.[^.]*$/,"");
      msg.textContent="";
      $("#importResult").textContent="Reset and "+result.moves.length+" steps ready to import.";
    }catch(err){if(!uploader.isConnected)return;imported=null;$("#importResult").textContent="";msg.textContent=err.message;msg.scrollIntoView({block:"center"})}
    finally{submit.disabled=!imported;uploader.disabled=false;uploader.value=""}
  };
  return ()=>imported;
}


