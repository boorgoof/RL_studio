function diagramLayout() {
  const part = scene ? "step" : "reset";
  if (ep().layouts?.[part]) return ep().layouts[part];
  return { items: [], styles: {} };
}
function validLayouts(layouts, check) {
  if (layouts === undefined) return true;
  return (
    layouts &&
    typeof layouts === "object" &&
    Object.entries(layouts).every(
      ([part, l]) =>
        ["step", "reset"].includes(part) &&
        Array.isArray(l.items) &&
        l.styles &&
        new Set(l.items.map((v) => v.id)).size === l.items.length &&
        l.items.every(
          (v) =>
            typeof v.id === "string" &&
            typeof v.title === "string" &&
            typeof v.arrow === "string" &&
            typeof v.inside === "boolean" &&
            (v.hidden === undefined || typeof v.hidden === "boolean") &&
            (v.node
              ? /^extra[a-z0-9]+$/.test(v.id) && check(v.node, "params")
              : ["reset", "params", "dataset"].includes(v.id)),
        ) &&
        Object.values(l.styles).every(
          (s) =>
            [70, 85, 100, 115, 130].includes(s.width) &&
            [0, 10, 26].includes(s.radius) &&
            [0, 60, 140, 280].includes(s.space) &&
            ["left", "center", "right"].includes(s.align),
        ),
    )
  );
}
function storeLayout(layout,afterSnapshot) {
  snapshot();
  afterSnapshot?.();
  ep().layouts ??= {};
  ep().layouts[scene ? "step" : "reset"] = layout;
  closeEditor();
  showScene(scene, true);
}
function extraBlock(index) {
  const layout = structuredClone(diagramLayout()),
    item = layout.items[index];
  edit(item.node, false, {
    title: item.title,context:scene?"Step "+scene:"Reset",
    code:"extra:"+index,
    key: "params",input:true,
    scope: fixedScope(scene ? "All steps" : "Reset only"),
    note: panelExtras(item.node, item.id),
    submit(data) {
      readPanelExtras(data, item.id);
      Object.assign(item.node, data);
      item.title = data.name;
      storeLayout(layout);
    },
  });
  enableInputDeletion(item);
}
function enableInputDeletion(item){
  const button=document.createElement("button");
  button.type="button";
  button.className="danger";
  button.id="deleteInput";
  button.innerHTML=icon("Trash2")+"Delete input";
  $("#editorPage .sheet + .actions").prepend(button);
  button.onclick=()=>{

      const area=scene ? "all steps in this environment" : "Reset in this environment";
      if(!confirm("Delete "+item.title+" and its arrow from "+area+"? You can undo this change."))return;
      const layout=structuredClone(diagramLayout());
      layout.items=layout.items.filter(t=>t.id!==item.id);
      delete layout.styles[item.id];
      inspected="";
      storeLayout(layout,()=>{
        if(!item.node){
          const [type,name]=slots[item.id];
          ep().fields[item.id]=node(uid(),type,0,0,"",[],"",name);
          delete ep().notes["0:"+item.id];
        }
      });
      toast("Input deleted. Use Undo to restore it.");
  };
}
function deleteDiagramStep(index,last=index) {
  const episode=ep();
  const amount=last-index+1;
  if(!Number.isInteger(index)||!Number.isInteger(last)||index<1||last>episode.steps||amount<1||amount>=episode.steps)return;
  const label=amount===1?"Step "+index:"Steps "+index+"–"+last;
  if(!confirm("Delete "+label+" including local edits and notes? "+(episode.steps-amount)+" steps will remain. Later steps move up. Saved examples stay unchanged."))return;
  snapshot();
  // Reset has index 0. Keep later edits attached to their step, including hidden steps.
  for(const key of ["overrides","notes"]){
    const shifted={};
    for(const [id,value] of Object.entries(episode[key])){
      const match=/^(\d+):/.exec(id);
      const number=match?Number(match[1]):0;
      if(number>=index&&number<=last)continue;
      shifted[number>last?id.replace(/^\d+/,String(number-amount)):id]=value;
    }
    episode[key]=shifted;
  }
  episode.steps-=amount;
  dlg.close();
  showScene(scene>last?scene-amount:scene>=index?Math.min(index,episode.steps):scene);
  toast(label+" deleted. Use Undo to restore.");
}
function newProjectWithSteps(name, count) {
  const id = $("#template").value;
  const p = id === "" ? project(name) : structuredClone(db.projects[+id]);
  p.name = name;
  setup(p).steps = count;
  return p;
}

// A single inspector for both saved projects and newly created environments.
let inspectorOpen = window.innerWidth >= 1000;
let inspected = "";
function toggleInspector(open = !inspectorOpen) {
  inspectorOpen = open;
  renderInspector(true);
}
function blockList(){
  const i=scene;
  const core=i ? [
    ["policy","Policy","policy:"+(i-1),black],
    ["action","Action","action:"+i,yellow],
    ["before","Current state","state:"+(i-1),stateGreen],
    ["transition","Step","transition:"+i,blue],
    ["state","Next state","state:"+i,stateGreen],
    ["obs","Observation","obs:"+i,green],
    ["reward","Reward","reward:"+i,red],
    ["done","Episode end","done:"+i,red],
    ["info","Info","info:"+i,red]
  ] : [["simulator","Reset","simulator:0",blue],["state","Initial state","state:0",stateGreen],
       ["obs","Observation","obs:0",green],["resetInfo","Reset info","resetInfo:0",red],["policy","Policy","policy:0",black]];
  return [...diagramLayout().items.map((v,j)=>({id:v.id,title:v.title,code:v.node?"extra:"+j:v.id+":0",color:"#718199",item:v})),
          ...core.map(([id,title,code,color])=>({id,title,code,color}))];
}
function markBlock(code,scroll=false){
  paper.querySelectorAll(".inspected").forEach(el=>el.classList.remove("inspected"));
  const el=paper.querySelector('[data-go="'+code+'"]');
  if(!el)return;
  el.classList.add("inspected");
  if(scroll) el.scrollIntoView({block:"center",inline:"center",behavior:"instant"});
}
function applyArrangement(change,id=inspected){
  const next=structuredClone(diagramLayout());
  change(next);
  next.items.sort((a,b)=>Number(b.inside)-Number(a.inside));
  inspected=id;
  storeLayout(next);
  const target=blockList().find(b=>b.id===id);
  if(target)markBlock(target.code,true);
}
function addInput(){
  const dest=scene?"Step":"Reset";
  openEditor("Add input to "+dest,
    `<div class="exampleEditor">
    <p>An input supplies data to ${dest}. The editor connects it automatically.${scene?" This input appears in every step.":""}</p>
    <label>Input name<input id="inputName" maxlength="60" required pattern=".*\\S.*" placeholder="${scene?"e.g. External force":"e.g. Initial pose"}"></label>
    <label>What does it provide?<textarea id="inputDesc" rows="2" placeholder="Describe the data or how it is used"></textarea></label>
    <label>Arrow label<input id="inputArrow" maxlength="160" placeholder="${scene?"e.g. force [3]":"e.g. position [3]"}"></label>
    <fieldset class="boundaryChoice"><legend>Where does the data come from?</legend>
    <label><input type="radio" name="side" value="in" checked><span>Inside the environment<small>Internal parameters, stored state or a sampling rule</small></span></label>
    <label><input type="radio" name="side" value="out"><span>Outside the environment<small>A dataset, another environment or an external signal</small></span></label>
    </fieldset></div>`+actions("", "Add input"),()=>{
      const title=$("#inputName").value.trim(), id="extra"+uid();
      if(!title)return;
      const item={id,title,node:node(id,"custom",0,0,$("#inputDesc").value.trim(),[],"",title),
        inside:$('#editorPage input[name=side]:checked').value==="in",arrow:$("#inputArrow").value.trim()};
      inspectorOpen=window.innerWidth>=1000;
      applyArrangement(l=>l.items.push(item),id);
      toast("Input added. Click the block to add variables or formulas.");
    });
  $("#inputName").focus();
}
function renderInspector(keep){
  const nav=$("#inspector");
  if(!keep) inspected="";
  nav.hidden=scene<0 || !inspectorOpen;
  $("#studio").classList.toggle("withInspector",!nav.hidden);
  paper.querySelectorAll(".inspected").forEach(el=>el.classList.remove("inspected"));
  if(nav.hidden){nav.innerHTML="";return}
  const blocks=blockList(), inputs=blocks.filter(b=>b.item), current=blocks.find(b=>b.id===inspected);
  const name=scene?"Step":"Reset";
  const header=`<div class="inspectHead"><strong>${current?"Edit block":name+" editor"}</strong>${btn("X","Close editor","toggleInspector(false)")}</div>`;
  if(!current){
    inspected="";
    const status=b=>{
      if(b.item)return "";
      const [key,index]=b.code.split(":");
      const custom=ep().overrides[index+":"+key];
      if(!custom && sharedBlocks[key])return "";
      return '<small class="blockStatus'+(custom?' custom':'')+'">'+(custom?"This step":"Reset only")+'</small>';
    };
    const row=(b)=>`<div class="blockLine"><button class="blockRow" data-index="${blocks.indexOf(b)}" ${b.item?'draggable="true"':""}>
      ${b.item?icon("GripVertical"):'<i style="background:'+b.color+'"></i>'}<span>${esc(b.title)}</span>${status(b)}${icon("ChevronRight")}</button></div>`;
    nav.innerHTML=header+`<div class="inspectBody">
      <h4>Inputs to ${name}</h4>
      <p>${scene?"Applies to all steps. ":""}${inputs.length?"Drag inputs to reorder them or move them across the boundary.":"Add a parameter, dataset or signal that supplies data to "+name+"."}</p>
      ${btn("Plus","Add input","addInput()",true,"primary wide")}
      ${inputs.length?["Inside environment","Outside environment","Hidden"].map((key,j)=>`<section class="inputGroup" data-side="${j}"><b>${key}</b>${inputs.filter(b=>b.item.hidden?j===2:Number(!b.item.inside)===j).map(row).join("")||'<small>Drop an input here</small>'}</section>`).join(""):""}
      <h4>Diagram blocks</h4>${blocks.filter(b=>!b.item).map(row).join("")}
      <hr>
      <button class="wide" onclick="displayEditor()">Observation and action format</button>
      <button id="resetStyles" class="wide">Reset block sizes and spacing</button></div>`;
    nav.querySelector("#resetStyles").onclick=()=>applyArrangement(l=>l.styles={});
    let dragging=null;
    nav.querySelectorAll(".blockRow").forEach(button=>{
      const b=blocks[+button.dataset.index];
      button.onclick=()=>{inspected=b.id;renderInspector(true);markBlock(b.code,true)};
      button.onmouseenter=()=>markBlock(b.code);
      button.onmouseleave=()=>markBlock("");
      if(b.item) button.ondragstart=e=>{dragging=b.id;e.dataTransfer.setData("text/plain",b.id)};
      button.ondragend=()=>{dragging=null;nav.querySelectorAll(".over").forEach(x=>x.classList.remove("over"))};
    });
    nav.querySelectorAll(".inputGroup").forEach(group=>{
      group.ondragover=e=>{if(dragging){e.preventDefault();group.classList.add("over")}};
      group.ondragleave=e=>{if(!group.contains(e.relatedTarget))group.classList.remove("over")};
      group.ondrop=e=>{
        if(!dragging)return;
        e.preventDefault();
        const dest=e.target.closest(".blockRow"), side=+group.dataset.side;
        const target=dest?blocks[+dest.dataset.index].id:null;
        if(target===dragging)return;
        applyArrangement(l=>{
          const old=l.items.findIndex(v=>v.id===dragging);
          const [item]=l.items.splice(old,1);
          item.hidden=side===2;
          if(!item.hidden)item.inside=side===0;
          const pos=target?l.items.findIndex(v=>v.id===target):l.items.length;
          l.items.splice(pos+(dest && e.clientY>dest.getBoundingClientRect().top+dest.offsetHeight/2?1:0),0,item);
        },"");
      };
    });
  }else{
    const v=current.item;
    const defaults={width:100,align:"center",space:0,radius:10};
    const style=diagramLayout().styles[current.id]||defaults;
    const select=(key,label,values,selected)=>`<label>${label}<select data-option="${key}">${values.map(([k,t])=>`<option value="${k}" ${k===selected?"selected":""}>${t}</option>`).join("")}</select></label>`;
    const siblings=inputs.filter(b=>!b.item.hidden&&b.item.inside===v?.inside);
    const rank=siblings.indexOf(current);
    nav.innerHTML=header+`<div class="inspectBody"><button id="allBlocks">← All blocks</button>
       <h3>${esc(current.title)}</h3>
       <button class="primary wide" id="editContent">${icon("Pencil")}Edit content</button>
       <p>Variables, descriptions and formulas</p>
       ${v?select("side","Position", [["in","Inside environment"],["out","Outside environment"],["hide","Hidden"]],v.hidden?"hide":v.inside?"in":"out")+
          `<button id="editInputArrow" class="outline">Edit arrow label</button>`+
          `<div class="orderButtons"><button id="upBlock" ${rank<=0?"disabled":""}>↑ Move up</button><button id="downBlock" ${rank<0||rank===siblings.length-1?"disabled":""}>↓ Move down</button></div>`:""}
       <h4>Appearance</h4>
       ${select("width","Width",[70,85,100,115,130].map(k=>[k,k+"%"]),style.width)}
       ${select("align","Alignment",[["left","Left"],["center","Center"],["right","Right"]],style.align)}
       ${select("space","Space above",[[0,"Auto"],[60,"Small"],[140,"Medium"],[280,"Large"]],style.space)}
       ${select("radius","Corners",[[0,"Square"],[10,"Soft"],[26,"Rounded"]],style.radius)}
       <p>Changes save automatically.${scene?" Layout applies to all steps.":""}</p>
       </div>`;
    $("#allBlocks").onclick=()=>{inspected="";renderInspector(true)};
    $("#editContent").onclick=()=>follow(current.code);
    const changeItem=fn=>applyArrangement(l=>fn(l.items.find(t=>t.id===current.id)));
    nav.querySelectorAll("select").forEach(el=>el.onchange=()=>{
      const k=el.dataset.option;
      if(k==="side")return changeItem(t=>{t.hidden=el.value==="hide";if(!t.hidden)t.inside=el.value==="in"});
      applyArrangement(l=>{l.styles[current.id]={...style,[k]:k==="align"?el.value:+el.value}});
    });
    if(v){
      $("#editInputArrow").onclick=()=>editArrow(scene,"input"+diagramLayout().items.indexOf(v));
      const move=delta=>applyArrangement(l=>{
        const i=l.items.findIndex(t=>t.id===v.id),j=l.items.findIndex(t=>t.id===siblings[rank+delta].id);
        [l.items[i],l.items[j]]=[l.items[j],l.items[i]];
      });
      $("#upBlock").onclick=()=>move(-1);
      $("#downBlock").onclick=()=>move(1);
    }
    markBlock(current.code);
  }
  nav.scrollTop=0;
}
