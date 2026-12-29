const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const esc = (v) =>
  String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const icon = (k) =>
  '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">' +
  icons[k] +
  "</svg>";
const btn = (k, title, call, show = false, cls = "") =>
  `<button class="${cls}" title="${esc(title)}" aria-label="${esc(title)}" onclick="${call}">${icon(k)}${show ? esc(title) : ""}</button>`;
const colors = (t) => "--c:" + types[t][2] + ";--bg:" + types[t][3];
const canvas = $("#canvas"),
  world = $("#world"),
  dlg = $("#dialog"),
  editor = $("#editorPage"),
  map = $("#map");
const key = "rlstudio-1";
let db;
try {
  db = JSON.parse(localStorage.getItem(key));
} catch {}
db ??= { projects: [structuredClone(go2Project)], current: 0 };
const current = () => db.projects[db.current],
  view = () => current().views[page];
let page = 0,
  mode = "select",
  z = 1,
  tx = 0,
  ty = 0,
  mini,
  drag,
  selected,
  pending,
  back = [],
  forward = [],
  timer;
function toast(msg) {
  clearTimeout(timer);
  $("#toast").textContent = msg;
  $("#toast").hidden = false;
  timer = setTimeout(() => ($("#toast").hidden = true), 2700);
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(db));
    $("#status").innerHTML = icon("Check") + "Saved locally";
    $("#status").title = "Saved in this browser. Export JSON to keep a separate copy.";
  } catch {
    $("#status").title = "Export your project to keep your changes.";
    $("#status").textContent = "Not saved";
    toast("Local storage unavailable. Export your project.");
  }
}
const vec={L:[-1,0],R:[1,0],T:[0,-1],B:[0,1]},names=["Episode","Reset","Step"];
const el=id=>document.getElementById("node-"+id);
function change(){
  back.push(JSON.stringify(view()));
  if(back.length>60)back.shift();
  forward=[];
}
function historyMove(from,to){
  if(!from.length)return;
  to.push(JSON.stringify(view()));
  current().views[page]=JSON.parse(from.pop());
  selected=pending=null;
  render();
}
function sidebar(){
  $("#projects").innerHTML=icon("Folder")+"<span>"+esc(current().name)+"</span>"+icon("ChevronDown");
  $("#side").innerHTML='<h4>Diagrams</h4>'+names.map((name,i)=>btn(["Workflow","RotateCcw","FastForward"][i],name,"changePage("+i+")",true,i===page?"active":"")).join("")+
    "<hr><h4>Blocks</h4>"+Object.entries(types).map(([type,[title,glyph]])=>
      `<button class="palette" draggable="true" data-type="${type}" style="${colors(type)}"><span class="tile">${icon(glyph)}</span>${title}${icon("GripVertical")}</button>`).join("")+
    "<footer><hr>"+btn("Workflow","Episode editor","toggleFree()",true)+btn("CircleHelp","Quick guide","guide()",true)+"</footer>";
  for(const button of $$(".palette")){
    button.onclick=()=>addNode(button.dataset.type);
    button.ondragstart=e=>e.dataTransfer.setData("text/plain",button.dataset.type);
  }
  $("#tools").innerHTML=[["select","MousePointer2","Select (V)"],["hand","Hand","Pan (H)"],["link","Link2","Connect (C)"]].map(([key,glyph,title])=>btn(glyph,title,"toolMode('"+key+"')",false,key===mode?"active":"")).join("")+"<i></i>"+
    btn("Undo2","Undo","historyMove(back,forward)")+btn("Redo2","Redo","historyMove(forward,back)");
  $("#tools [title=Undo]").disabled=!back.length;
  $("#tools [title=Redo]").disabled=!forward.length;
}
function changePage(i){
  page=i;back=[];forward=[];mode="select";pending=selected=null;
  document.body.classList.remove("open");
  render();fit();
}
function toolMode(tool){
  mode=tool;pending=null;
  canvas.classList.toggle("connecting",mode==="link");
  canvas.style.cursor=mode==="hand"?"grab":"default";
  sidebar();renderNodes();
}
function chooseBlock(){
  modal("Add block",Object.keys(types).map(t=>btn(types[t][1],types[t][0],"addNode('"+t+"')",true,"list")).join(""));
}
function addNode(type,x=canvas.clientWidth/2,y=canvas.clientHeight/2){
  if(!Object.hasOwn(types,type))return;
  edit(node(uid(),type,Math.round((x-tx)/z-135),Math.round((y-ty)/z-65)),true);
}
function removeNode(id){
  if(!view().nodes.some(n=>n.id===id))return;
  change();
  view().nodes=view().nodes.filter(n=>n.id!==id);
  view().edges=view().edges.filter(e=>e[0]!==id&&e[2]!==id);
  selected=pending=null;dlg.close();render();
}
function nodeOptions(n){
  modal(n.name,btn("Pencil","Edit block","editSelected()",true,"list")+btn("Copy","Duplicate","copySelected()",true,"list")+btn("Trash2","Delete block","removeNode(selected)",true,"list danger"));
}
function editSelected(){edit(view().nodes.find(n=>n.id===selected))}
function copySelected(){
  const n=structuredClone(view().nodes.find(n=>n.id===selected));
  change();n.x+=40;n.y+=40;n.id=uid();view().nodes.push(n);selected=n.id;dlg.close();render();
}
function bounds(){
  if(!view().nodes.length)return [0,0,500,300];
  const ns=view().nodes,x=Math.min(...ns.map(n=>n.x)),y=Math.min(...ns.map(n=>n.y));
  return [x,y,Math.max(...ns.map(n=>n.x+270))-x,Math.max(...ns.map(n=>n.y+(el(n.id)?.offsetHeight||100)))-y];
}
function transform(){
  world.style.transform=`translate(${tx}px,${ty}px) scale(${z})`;
  $("#percent").textContent=Math.round(z*100)+"%";
  const [x,y,w,h]=bounds(),scale=Math.min(142/w,84/h);
  mini={x,y,scale};
  map.innerHTML=view().nodes.map(n=>`<rect x="${8+(n.x-x)*scale}" y="${8+(n.y-y)*scale}" width="${270*scale}" height="${el(n.id).offsetHeight*scale}" rx="2" fill="${types[n.type][2]}" opacity=".6"/>`).join("")+
    `<rect x="${8+(-tx/z-x)*scale}" y="${8+(-ty/z-y)*scale}" width="${canvas.clientWidth/z*scale}" height="${canvas.clientHeight/z*scale}" stroke="#295fde" fill="#295fde" fill-opacity=".06"/>`;
}
function fit(){
  if(!canvas.clientWidth)return;
  const [x,y,w,h]=bounds();
  z=Math.max(.06,Math.min(1.2,(canvas.clientWidth-70)/w,(canvas.clientHeight-150)/h));
  tx=(canvas.clientWidth-w*z)/2-x*z;ty=(canvas.clientHeight-h*z)/2-y*z;transform();
}
function zoom(f,x=canvas.clientWidth/2,y=canvas.clientHeight/2){
  const k=Math.max(.06,Math.min(4,z*f));
  tx=x-(x-tx)*k/z;ty=y-(y-ty)*k/z;z=k;transform();
}
function edgeDialog(i){
  const e=view().edges[i];
  modal("Connection",'<label>Label<input id="edgeLabel" value="'+esc(e[4])+'"></label>'+actions('<button type="button" class="danger" id="removeEdge">Delete connection</button>'),()=>{
    change();e[4]=$("#edgeLabel").value.trim();dlg.close();render();
  });
  $("#removeEdge").onclick=()=>{change();view().edges.splice(i,1);dlg.close();render()};
}
function renderEdges(){
  const point=(id,port)=>{
    const n=view().nodes.find(n=>n.id===id),[dx,dy]=vec[port];
    return [n.x+135*(1+dx),n.y+el(id).offsetHeight/2*(1+dy)];
  };
  $("#edges").innerHTML='<defs><marker id="tip" markerWidth="7" markerHeight="7" refX="8" refY="5" orient="auto" viewBox="0 0 10 10"><path d="M0 0L10 5 0 10Z" fill="#526986"/></marker></defs>'+
    view().edges.map(([a,p,b,q,label],i)=>{
      const [x,y]=point(a,p),[u,v]=point(b,q),d=Math.max(50,Math.hypot(u-x,v-y)/2);
      const path=`M${x} ${y} C${x+d*vec[p][0]} ${y+d*vec[p][1]} ${u+d*vec[q][0]} ${v+d*vec[q][1]} ${u} ${v}`;
      return `<g class="edge" onclick="edgeDialog(${i})"><path d="${path}" fill="none" stroke="#526986" stroke-width="2" marker-end="url(#tip)"/><path d="${path}" fill="none" stroke="transparent" stroke-width="13" style="stroke:transparent"/><text x="${(x+u)/2}" y="${(y+v)/2-8}" text-anchor="middle" fill="#345580" font-size="14">${esc(label)}</text></g>`;
    }).join("");
}
function portClick(id,port){
  if(!pending)pending=[id,port];
  else{
    if(pending[0]!==id){
      const edge=[...pending,id,port,""];
      if(!view().edges.some(e=>e.slice(0,4).every((v,i)=>v===edge[i]))){change();view().edges.push(edge)}
    }
    pending=null;
  }
  render();
}
function renderNodes(){
  const list=$("#nodes");
  list.replaceChildren();
  for(const n of view().nodes){
    const card=document.createElement("div");
    card.id="node-"+n.id;
    card.className="card "+n.type+(selected===n.id?" selected":"");
    card.style.cssText=colors(n.type)+";left:"+n.x+"px;top:"+n.y+"px";
    card.innerHTML=`<div class="title">${icon(types[n.type][1])}<b>${esc(n.name)}</b>${vector(n.type)?'<span class="tag">'+dimension(n)+'D</span>':""}<button title="Options">${icon("Ellipsis")}</button></div>
      <div class="body">${n.desc?'<div class="desc">'+esc(n.desc)+'</div>':""}
      ${n.rows.map(r=>`<div class="row"><span>${esc(r[0])}</span><strong>${esc(r[1])}</strong></div>`).join("")}
      ${n.formula?'<div class="formula">'+esc(n.formula)+'</div>':""}</div>`;
    card.querySelector("button").onclick=()=>{selected=n.id;nodeOptions(n)};
    card.ondblclick=e=>{if(!e.target.closest("button,.port"))edit(n)};
    for(const port of Object.keys(vec)){
      const handle=document.createElement("div");
      const used=view().edges.some(e=>(e[0]===n.id&&e[1]===port)||(e[2]===n.id&&e[3]===port));
      handle.className="port "+port+(used?" used":"")+(pending?.[0]===n.id&&pending[1]===port?" pending":"");
      handle.onclick=()=>portClick(n.id,port);card.append(handle);
    }
    list.append(card);
  }
  renderEdges();transform();
}
function render(){sidebar();renderNodes();save()}
canvas.onwheel=e=>{
  e.preventDefault();const box=canvas.getBoundingClientRect();
  zoom(Math.exp(-e.deltaY*.0015),e.clientX-box.left,e.clientY-box.top);
};
canvas.ondragover=e=>e.preventDefault();
canvas.ondrop=e=>{e.preventDefault();const box=canvas.getBoundingClientRect();addNode(e.dataTransfer.getData("text/plain"),e.clientX-box.left,e.clientY-box.top)};
canvas.onpointerdown=e=>{
  if(e.target.closest("button,.edge,.port,.bar,#map"))return;
  const card=e.target.closest(".card"),n=card&&mode!=="hand"?view().nodes.find(n=>el(n.id)===card):null;
  if(mode==="link"&&n){portClick(n.id,pending?"L":"R");return}
  selected=n?.id;
  $$(".card").forEach(c=>c.classList.toggle("selected",!!n&&c===card));
  drag={n,x:e.clientX,y:e.clientY,a:n?n.x:tx,b:n?n.y:ty,moved:false};
  (card||canvas).setPointerCapture(e.pointerId);
};
canvas.onpointermove=e=>{
  if(!drag)return;
  const {n,x,y,a,b}=drag,dx=e.clientX-x,dy=e.clientY-y;
  if(!drag.moved&&Math.hypot(dx,dy)<3)return;
  if(n){
    if(!drag.moved)change();
    n.x=Math.round(a+dx/z);n.y=Math.round(b+dy/z);
    el(n.id).style.left=n.x+"px";el(n.id).style.top=n.y+"px";renderEdges();
  }else{tx=a+dx;ty=b+dy}
  drag.moved=true;transform();
};
canvas.onpointerup=canvas.onpointercancel=()=>{
  if(drag?.moved&&drag.n){sidebar();save()}
  drag=null;
};
map.onclick=e=>{
  const b=map.getBoundingClientRect();
  tx=canvas.clientWidth/2-(mini.x+((e.clientX-b.left)*158/b.width-8)/mini.scale)*z;
  ty=canvas.clientHeight/2-(mini.y+((e.clientY-b.top)*100/b.height-8)/mini.scale)*z;
  transform();
};
function guide(){
  modal("Quick guide","<p>Drag blocks from the library and double-click to edit. Click two ports to connect them. Click a line to edit its label.</p><p>V selects, H pans and C connects. Use Ctrl+Z to undo and Ctrl+Y to redo.</p><p>Data is stored in this browser. Export a JSON file for backup.</p>");
}
const vector=t=>t==="obs"||t==="action";
const dimension=n=>n.rows.reduce((sum,row)=>sum+(Number(row[1])||0),0);
function rowParts(r,reward){
  const [name="",value="",desc="",symbol="",dim="",formula="",explanation="",actual=""]=r;
  return reward&&r.length===3?[name,value,"",symbol,dim,desc,explanation,actual]:[name,value,desc,symbol,dim,formula,explanation,actual];
}
function blockProfile(key){
  return ({
    obs:["Observation","Observation variables","Transformation"],
    action:["Action","Action variables","Transformation"],
    policy:["Policy","Policy parameters","Decision rule"],
    reward:["Reward","Reward terms","Formula for rᵢ"],
    state:["State","State variables","Formula"],
    transition:["Step","Step parameters","Formula"],
    simulator:["Reset","Reset parameters","Reset rule"],
    done:["Episode end","Conditions","Condition"],
    params:["Parameters","Parameters","Formula"],
    dataset:["Dataset","Dataset fields","Formula"],
    info:["Info","Step information","Formula"],
    resetInfo:["Reset info","Reset information","Formula"]
  })[key]||["Input definition","Variables","Formula"];
}
function blockLabels(key){
  const [,variables,defaultRule]=blockProfile(key);
  const [purpose,rule,meaning]=({
    transition:["What changes","Transition rule","State update"],
    simulator:["Initial conditions","Reset rule","State initialization"],
    state:["State contents","State definition","Explanation"],
    obs:["What the policy observes","Observation rule","Explanation"],
    action:["Action meaning","Action transformation","Explanation"],
    policy:["Decision method","Decision rule","Explanation"],
    reward:["Reward purpose","Reward calculation","How to interpret the reward"],
    done:["Episode end","End condition","Explanation"]
  })[key]||["Purpose",defaultRule,"Explanation"];
  return {purpose,rule,meaning,call:"Function or method",file:"Source file",result:"Returns",variables};
}
function modal(title,body,submit){
  dlg.innerHTML='<div class="flex"><h2>'+esc(title)+'</h2>'+btn("X","Close","dlg.close()")+'</div>'+(submit?"<form>"+body+"</form>":body);
  if(submit)dlg.querySelector("form").onsubmit=e=>{e.preventDefault();submit()};
  if(!dlg.open)dlg.showModal();
  dlg.scrollTop=0;
}
function actions(extra="",label="Save"){
  return '<div class="actions flex">'+extra+'<button class="primary" style="margin-left:auto">'+esc(label)+'</button></div>';
}
let editorDirty=false,editorOrigin,returningFromEditor=false;
function openEditor(title,body,submit){
  dlg.close();
  if(editor.hidden){
    editorOrigin=document.activeElement;
    if(!history.state?.editor)history.pushState({editor:true},"");
  }else editor.dispatchEvent(new Event("viewend"));
  const host=document.body.classList.contains("editing")?$("#studio"):document.body;
  if(editor.parentElement!==host)host.append(editor);
  editorDirty=false;
  editor.hidden=false;
  editor.innerHTML=`<div class="pageWorkspace"><div class="pageTop">
    <button type="button" id="backToView">Close</button><h1 id="editorTitle" tabindex="-1">${esc(title)}</h1>
    <span class="draftStatus"></span></div><div class="pageBody">${submit?'<form id="editorForm">'+body+"</form>":body}</div></div>`;
  if(submit){
    const form=$("#editorForm"),saveButton=form.querySelector(".actions>.primary");
    if(saveButton){
      saveButton.id="saveEditor";
      saveButton.setAttribute("form","editorForm");
      $(".pageTop").append(saveButton);
    }
    form.onsubmit=e=>{e.preventDefault();submit()};
    form.addEventListener("input",()=>{editorDirty=true;$(".draftStatus").textContent="Unsaved changes"});
  }
  $("#backToView").onclick=()=>leaveEditor();
  if(!editor.open)editor.showModal();
  $("#editorTitle").focus({preventScroll:true});
}
function closeEditor(fromHistory=false){
  if(editor.hidden)return;
  editor.close();
  editor.hidden=true;
  editor.dispatchEvent(new Event("viewend"));
  editor.replaceChildren();
  editorOrigin?.focus({preventScroll:true});
  if(!fromHistory&&history.state?.editor&&!returningFromEditor){
    returningFromEditor=true;
    history.back();
  }
}
function leaveEditor(fromHistory=false){
  if(editorDirty&&!confirm("Discard unsaved changes?")){
    if(fromHistory)history.pushState({editor:true},"");
    return;
  }
  closeEditor(fromHistory);
}
window.addEventListener("popstate",()=>{
  if(returningFromEditor){
    returningFromEditor=false;
    if(!editor.hidden&&!history.state?.editor)history.pushState({editor:true},"");
    return;
  }
  if(!editor.hidden&&!history.state?.editor)leaveEditor(true);
});
editor.addEventListener("cancel",e=>{e.preventDefault();leaveEditor()});
function switchProject(i){
  db.current=i;back=[];forward=[];dlg.close();openStudio();
}
function projects(){
  modal("Projects",btn("Folder","My projects","home()",true,"list")+db.projects.map((p,i)=>btn("Workflow",p.name,"switchProject("+i+")",true,"list")).join("")+btn("Plus","New project","nameProject('new')",true,"list"));
}
function insertProject(p){db.projects.push(p);switchProject(db.projects.length-1)}
function nameProject(kind){
  const create=kind==="new",name=create?"":current().name+(kind==="copy"?" copy":"");
  modal(create?"New project":kind==="copy"?"Duplicate project":"Rename project",'<label>Project name<input id="name" required maxlength="100" value="'+esc(name)+'"></label>'+
    (create?`<label>Template<select id="template"><option value="">Blank project</option>${db.projects.map((p,i)=>`<option value="${i}">${esc(p.name)}</option>`).join("")}</select></label><label>Maximum steps<input id="steps" type="number" min="1" max="500" required value="20"></label>`:"")+actions("",create?"Create":"Save"),()=>{
      const text=$("#name").value.trim();
      if(!text)return;
      if(create)return insertProject(newProjectWithSteps(text,+$("#steps").value));
      if(kind==="copy")return insertProject({...structuredClone(current()),name:text});
      current().name=text;dlg.close();save();refreshName();
    });
  if(create)$("#template").onchange=()=>{$("#steps").value=$("#template").value===""?20:setup(db.projects[+$("#template").value]).steps};
}
function deleteProject(){
  modal("Delete project","<p>Permanently delete “"+esc(current().name)+"” and all its diagrams?</p>"+actions("","Delete"),()=>{
    db.projects.splice(db.current,1);db.current=0;home();
  });
}
function valid(p){
  return typeof p?.name==="string"&&Array.isArray(p.views)&&p.views.length===3&&p.views.every(g=>{
    if(!Array.isArray(g.nodes)||!Array.isArray(g.edges))return false;
    const ids=new Set(g.nodes.map(n=>n.id));
    return ids.size===g.nodes.length&&g.nodes.every(n=>typeof n.id==="string"&&/^[\w-]+$/.test(n.id)&&Object.hasOwn(types,n.type)&&Number.isFinite(n.x)&&Number.isFinite(n.y)&&[n.name,n.desc,n.formula].every(v=>typeof v==="string")&&Array.isArray(n.rows)&&n.rows.every(row=>[2,3,7,8].includes(row.length)&&row.every(s=>typeof s==="string")))&&g.edges.every(e=>Array.isArray(e)&&e.length===5&&e.every(v=>typeof v==="string")&&ids.has(e[0])&&ids.has(e[2])&&Object.hasOwn(vec,e[1])&&Object.hasOwn(vec,e[3]));
  });
}
$("#file").onchange=async e=>{
  const file=e.target.files[0];if(!file)return;e.target.value="";
  try{
    const p=JSON.parse(await file.text());
    if(!valid(p)||!validStudio(p))throw Error();
    insertProject(p);
  }catch{toast("Invalid file. Choose an RL Studio JSON project.")}
};
$("#menu").innerHTML=icon("PanelLeft");
function blockNavigation(code){
  const blocks=blockList().filter(b=>b.code!==code);
  const picker=document.createElement("select");
  picker.className="blockPicker";
  picker.setAttribute("aria-label","Switch block");
  picker.add(new Option("Switch block…",""));
  for(const block of blocks)picker.add(new Option(block.title,block.code));
  picker.onchange=()=>{
    if(!picker.value)return;
    if(editorDirty&&!confirm("Discard unsaved changes?")){picker.value="";return}
    follow(picker.value);
  };
  $("#editorTitle").after(picker);
}
function edit(n,isNew=false,slot=null){
  const key=slot?.key||n.type,rew=n.type==="reward",isVec=vector(n.type);
  const labels=blockLabels(key),time=slot?.time;
  const full=rew||n.rows.some(r=>r[5]||r[6]);
  const input=(id,label,value="",extra="")=>`<label>${esc(label)}<textarea id="${id}" rows="1" ${extra}>${esc(value||"")}</textarea></label>`;
  const button=(id,label)=>`<button id="${id}" type="button" class="outline">${esc(label)}</button>`;
  const columns=[["symbol","Symbol"],["variable",rew?"Term":"Variable name"],["description","Description"],
    [isVec?"value":"dim","Dim."],...(!isVec?[["value",rew?"Weight wᵢ":"Value"]]:[]),
    ...(isVec||rew?[["actual","Value"]]:[]),...(full?[["formula",rew?"Formula for rᵢ":"Formula"],["explanation","Explanation"]]:[])];
  const entry=n.implementation||{};
  const rule=input("formula",labels.rule,n.formula)+input("explanation",labels.meaning,n.explanation);
  const hasRule=rew||key==="transition"||key==="simulator"||key==="policy"||!slot;
  const purpose=labels.purpose;
  const sources=`<div class="flex rowtools"><h2>Code and data sources</h2>${button("addSource","+ Add source")}</div>
    <table class="reference" id="sourcesTable"><thead><tr><th>Kind</th><th>Name or path</th><th>Purpose</th><th></th></tr></thead><tbody></tbody></table>`;
  const implementation=`<details class="implementation" ${entry.call?"open":""}><summary>${blockProfile(key)[0]} function</summary><div class="functionFields">
    ${["call","file","result"].map((k,i)=>input("entry"+i,labels[k],entry[k],'name="entry'+["Call","File","Result"][i]+'"')).join("")}</div></details>`;
  openEditor(slot?.title||n.name,`<div class="sheet ${rew?"rewardSheet":key==="state"?"stateSheet":""}">
    ${slot?.scope||""}
    ${slot&&!slot.input?"":'<label>Block name<input required id="name" maxlength="120" value="'+esc(n.name)+'"></label>'}
    <div class="blockPurpose">${n.desc?"":button("addPurpose","+ Add purpose")}<div id="purpose" ${n.desc?"":"hidden"}>${input("desc",purpose,n.desc)}</div></div>
    ${key==="policy"?input("feedback","Feedback",n.feedback):""}
    ${hasRule?`<div class="equation">${rule}</div>`:n.formula||n.explanation?`<details class="savedRule"><summary>Formula</summary><div class="equation">${rule}</div></details>`:""}
    ${key!=="state"||entry.call?implementation:""}
    ${rew?button("weightedPreset","Use weighted sum with Δt")+rewardGuide(time):""}
    ${n.blockValue?input("blockValue","Value",n.blockValue):""}
    <div class="flex rowtools"><div class="sectionLabel"><h2>${labels.variables}</h2><span id="count"></span></div>${button("more",rew?"+ Add term":"+ Add variable")}</div>
    <div class="variableTable ${isVec?"vectors":""} ${!full?"compactFields":""}"><div class="columnHeads">
    ${columns.map(([,title])=>"<span>"+esc(title)+"</span>").join("")}<span></span></div><div id="rows"></div></div>
    ${sources}${slot?.note||""}</div>`+actions(slot?.controls||"",slot?.saveLabel||"Save"),()=>{
      const rows=[],bindings=[];
      for(const row of $$("#rows .field")){
        const val=k=>row.querySelector('[name="'+k+'"]')?.value.trim()||"";
        const r=["variable","value","description","symbol","dim","formula","explanation","actual"].map(val);
        if(!isVec&&!rew&&!r[7])r.pop();
        rows.push(r);
        bindings.push(val("bindingKind")?[val("bindingKind"),val("owner"),val("access")]:null);
      }
      const data={name:$("#editorForm #name")?.value.trim()||n.name,desc:$("#desc").value.trim(),rows,
        formula:$("#formula")?.value.trim()||"",explanation:$("#explanation")?.value.trim()||"",
        sources:$$("#sourcesTable tbody tr").map(tr=>Array.from(tr.querySelectorAll("select,textarea"),el=>el.value.trim()))};
      if(n.bindings||bindings.some(Boolean))data.bindings=bindings;
      if($("#blockValue"))data.blockValue=$("#blockValue").value.trim();
      if($("#feedback"))data.feedback=$("#feedback").value.trim();
      if($("#entry0")){
        const [call,file,result]=[0,1,2].map(i=>$("#entry"+i).value.trim());
        if(call||file||result||n.implementation)data.implementation={call,file,result};
      }
      if(slot)return slot.submit(data);
      change();
      Object.assign(n,data);
      if(isNew)view().nodes.push(n);
      closeEditor();render();
    });
  if($("#addPurpose"))$("#addPurpose").onclick=()=>{
    $("#purpose").hidden=false;
    $("#addPurpose").hidden=true;
    $("#desc").focus();
  };
  if(slot){
    const palette={policy:"policy",action:"yellow",obs:"green",state:"state",transition:"blue",simulator:"blue",reward:"red",done:"red",info:"red",resetInfo:"red"};
    const tone=palette[key]||"grey",[accent,tint]=paints[tone],area=editor.querySelector(".pageWorkspace");
    area.classList.add("blockWorkspace");
    area.style.setProperty("--block",accent);
    area.style.setProperty("--blockTint",tint);
    area.style.setProperty("--blockInk",tone==="yellow"?"#865400":tone==="grey"?"#46566d":accent);
    const context=document.createElement("small");
    context.textContent=slot.context;
    $("#editorTitle").prepend(context);
    blockNavigation(slot.code);
  }
  function update(){
    const rows=$$("#rows .field");
    const dimensions=(isVec||key==="state")?rows.reduce((s,row)=>s+(Number(row.querySelector(isVec?".value":".dim").value)||0),0):0;
    $("#count").textContent=rows.length+(dimensions?"  /  "+dimensions+(dimensions===1?" dimension":" dimensions"):"");
    rows.forEach((row,i)=>{
      row.querySelector(".up").disabled=!i;
      row.querySelector(".down").disabled=i===rows.length-1;
      if(rew)row.querySelector(".termSymbol").textContent="r"+sub(i+1);
    });
    if(rew)updateGuide(rows,time);
  }
  function append(values=[],binding=null){
    const [variable,value,description,symbol,dim,formula,explanation,actual]=rowParts(values,rew);
    const data={variable,value,description,symbol,dim,formula,explanation,actual};
    const row=document.createElement("div");
    row.className="field";
    row.innerHTML=columns.map(([k,label])=>`<label class="col-${k}"><span>${esc(label)}</span>
      ${k==="symbol"&&rew?'<b class="termSymbol"></b>':""}
      ${isVec&&k==="value"?`<input type="number" min="1" step="1" class="value" name="value" required value="${esc(value||"1")}">`:
      `<textarea rows="1" name="${k}" class="${k}" placeholder="—" ${k==="variable"?"required":""}>${esc(data[k]||"")}</textarea>`}</label>`).join("")+
      '<div class="rowactions"><button type="button" class="up" title="Move up">↑</button><button type="button" class="down" title="Move down">↓</button><button type="button" class="danger" title="Delete variable">'+icon("Trash2")+'</button></div>';
    $("#rows").append(row);
    codeField(row.querySelector(".variable"),"code");
    attachBinding(row,binding);
    row.querySelector(".up").onclick=()=>{row.previousElementSibling?.before(row);editorDirty=true;update()};
    row.querySelector(".down").onclick=()=>{row.nextElementSibling?.after(row);editorDirty=true;update()};
    row.querySelector(".danger").onclick=()=>{row.remove();editorDirty=true;update()};
    return row;
  }
  n.rows.forEach((r,i)=>append(r,n.bindings?.[i]));
  $("#more").onclick=()=>{const r=append();update();r.querySelector(".variable").focus()};
  $("#rows").oninput=update;
  if(rew){
    $("#weightedPreset").onclick=()=>{$("#formula").value=rewardFormula;editorDirty=true;update()};
    $("#formula").oninput=update;
  }
  if($("#entry0"))for(const i of [0,1,2])codeField($("#entry"+i),i===1?"File":"code");
  bindMathTools($(".sheet"),"textarea.formula,textarea.value,textarea.actual,#formula,#blockValue");
  initSources(n);
  update();
}
$("#menu").onclick = () => document.body.classList.toggle("open");
$("#projects").onclick = projects;
$("#export").innerHTML = icon("Download") + "Export";
$("#export").title = "Export";
function exportJson() {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(current(), null, 2)], {
      type: "application/json",
    }),
  );
  dlg.close();
  a.download = current().name + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
$("#add").innerHTML = icon("Plus") + "Block";
$("#add").title = "Add block";
$("#add").onclick = chooseBlock;
$("#zoom").innerHTML =
  btn("Minus", "Zoom out", "zoom(.833333)") +
  '<button id="percent" title="Zoom 100%" onclick="zoom(1/z)"></button>' +
  btn("Plus", "Zoom in", "zoom(1.2)") +
  "<i></i>" +
  btn("Maximize", "Fit to view", "fit()");
document.onkeydown = (e) => {
  if (dlg.open || !editor.hidden || drag) return;
  const k = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey) {
    if (["z", "y"].includes(k)) {
      e.preventDefault();
      k === "y" || e.shiftKey
        ? historyMove(forward, back)
        : historyMove(back, forward);
    }
    return;
  }
  if (k === "escape") {
    selected = null;
    toolMode("select");
  }
  if (["v", "h", "c"].includes(k))
    toolMode({ v: "select", h: "hand", c: "link" }[k]);
  if (k === "delete" && selected) removeNode(selected);
};
new ResizeObserver(() => {
  if (document.body.classList.contains("free")) fit();
}).observe(canvas);
$("#export").onclick = () => {
  modal(
    "Export",
    '<button id="json" class="list" onclick="exportJson()">' +
      icon("FileJson") +
      'Full project (JSON)</button><button id="png" class="list" onclick="exportPng()" ' +
      (view().nodes.length ? "" : "disabled") +
      ">" +
      icon("Download") +
      "Diagram " +
      names[page] +
      " (PNG)</button>",
  );
};
async function exportPng() {
  dlg.close();
  await document.fonts.ready;
  const [x, y, w, h] = bounds(),
    width = w + 80,
    height = h + 80;
  const out = document.createElement("canvas"),
    scale = Math.min(3, 8000 / Math.max(width, height));
  out.width = Math.ceil(width * scale);
  out.height = Math.ceil(height * scale);
  const c = out.getContext("2d");
  c.scale(scale, scale);
  c.fillStyle = "white";
  c.fillRect(0, 0, width, height);
  c.translate(40 - x, 40 - y);
  const origin = world.getBoundingClientRect();
  const rect = (e) => {
    const b = e.getBoundingClientRect();
    return [
      (b.left - origin.left) / z,
      (b.top - origin.top) / z,
      b.width / z,
      b.height / z,
    ];
  };
  function box(e, r, color, stroke) {
    const [a, b, u, v] = rect(e);
    c.beginPath();
    c.roundRect(a, b, u, v, r);
    c.fillStyle = color;
    c.fill();
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = 1.2;
      c.stroke();
    }
  }
  const jobs = [];
  function svgImage(svg, a, b, u, v) {
    const img = new Image();
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    jobs.push(img.decode().then(() => c.drawImage(img, a, b, u, v)));
  }
  try {
    const edgeSvg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      out.width +
      '" height="' +
      out.height +
      '" viewBox="' +
      [x - 40, y - 40, width, height].join(" ") +
      '">' +
      $("#edges").innerHTML +
      "</svg>";
    svgImage(edgeSvg, x - 40, y - 40, width, height);
    await Promise.all(jobs);
    for (const n of view().nodes) {
      const card = el(n.id),
        color = types[n.type][2],
        bg = types[n.type][3];
      box(card, 14, "white", color + "88");
      box(card.querySelector(".title"), [13, 13, 0, 0], bg);
      for (const e of card.querySelectorAll(
        ".tag,.obs strong,.action strong,.action .formula",
      ))
        box(e, 5, getComputedStyle(e).backgroundColor);
      for (const e of card.querySelectorAll(".port.used"))
        box(e, 6, color, "white");
      for (const e of card.querySelectorAll(".title>.icon,.network")) {
        const svg = e.cloneNode(true);
        svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
        svg.style.color = color;
        svg.style.strokeWidth = 2;
        const [a, b, u, v] = rect(e);
        svg.setAttribute("width", u * scale);
        svg.setAttribute("height", v * scale);
        svgImage(svg.outerHTML, a, b, u, v);
      }
      for (const e of card.querySelectorAll(
        "b,.tag,.desc,.row span,.row strong,.formula,.body button",
      )) {
        const style = getComputedStyle(e);
        c.font = [
          style.fontStyle,
          style.fontWeight,
          style.fontSize,
          style.fontFamily,
        ].join(" ");
        c.letterSpacing =
          style.letterSpacing === "normal" ? "0px" : style.letterSpacing;
        c.fillStyle = style.color;
        c.textBaseline = "middle";
        const [a, b, u, v] = rect(e);
        c.save();
        c.beginPath();
        c.rect(a - 1, b, u + 3, v);
        c.clip();
        const range = document.createRange(),
          text = e.firstChild;
        if (text?.nodeType === 3) {
          let line = "",
            left,
            top;
          for (let i = 0; i < text.length; i++) {
            range.setStart(text, i);
            range.setEnd(text, i + 1);
            const [lx, ly, , lh] = rect(range),
              mid = ly + lh / 2;
            if (line && Math.abs(mid - top) > 3) {
              c.fillText(line, left, top);
              line = "";
            }
            if (!line) {
              left = lx;
              top = mid;
            }
            line += text.data[i];
          }
          if (line) c.fillText(line, left, top);
        }
        c.restore();
      }
    }
    await Promise.all(jobs);
    const link = document.createElement("a");
    link.download = current().name + " - " + names[page] + ".png";
    link.href = out.toDataURL();
    link.click();
  } catch {
    toast("Could not create PNG. Try exporting JSON.");
  }
}
