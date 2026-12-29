function field(key, i) {
  const data = origin(environment(), category(key, i)).episode;
  return data.overrides[i + ":" + key] || data.fields[key];
}
const sharedBlocks = {
  state: "State", obs: "Observation", policy: "Policy", action: "Action",
  transition: "Step", reward: "Reward", done: "Episode end", info: "Info"
};
function locationLabel(key,i) {
  const here=i ? "Step "+i : "Reset";
  if (["state","obs","policy"].includes(key) && i<ep().steps)
    return here+" → Step "+(i+1);
  return here;
}
function fixedScope(label){
  return '<div class="scopeBar"><strong>'+esc(label)+'</strong><span>'+esc(environment().name)+' only.</span></div>';
}
function persistRange(){localStorage.setItem(key,JSON.stringify(db))}
function editField(key, i) {
  const id=i+":"+key, local=!!ep().overrides[id];
  const n=field(key,i);
  const title=(scene>=0&&blockList().find(block=>block.code===key+":"+i)?.title) ||
    diagramLayout().items.find(item=>item.id===key)?.title ||
    sharedBlocks[key] || {reset:"Reset configuration",params:"Initial parameters",simulator:"Reset",resetInfo:"Reset info"}[key] || slots[key][1];
  const share=Object.hasOwn(sharedBlocks,key);
  const location=locationLabel(key,i);
  const sharedText="Steps edited individually keep their values.";
  const localText=["state","obs","policy"].includes(key) && i<ep().steps
    ? "This block is shown at the end of "+(i?"Step "+i:"Reset")+" and the start of Step "+(i+1)+". Both views stay in sync."
    : "Only this occurrence changes. Other steps keep their values.";
  // Incoming state, observation and policy belong to the preceding boundary.
  const offset=scene>0 && i===scene-1 && ["state","obs","policy"].includes(key)?-1:0;
  const statePair=key==="state" && scene>0;
  const partner=(offset ? scene : scene-1)+":state";
  const other=statePair && ep().overrides[partner];
  const linked=statePair && (local ? !!n.stateGroup && n.stateGroup===other?.stateGroup : !other);
  const start=Math.max(1,scene>0?scene:i);
  const allowRange=share&&scene!==0&&ep().steps>1;
  const scope=!share ? fixedScope("Reset only") :
    `<div class="scopeBar"><strong>Apply changes to</strong>
      <div class="scopeChoices">
      ${local?"":'<label><input type="radio" name="applyScope" checked value="shared">All steps</label>'}
      <label><input type="radio" name="applyScope" id="local" value="local" ${local?"checked":""}>${statePair?"This step":"Only "+location}</label>
      ${allowRange?'<label><input type="radio" id="byRange" name="applyScope" value="range">Step range</label>':""}
      </div>
      ${allowRange?`<div class="stepRange" hidden>
      <label>From<input type="number" disabled id="rangeFrom" min="1" max="${ep().steps}" required value="${start}"></label>
      <label>To<input type="number" disabled id="rangeTo" min="1" max="${ep().steps}" required value="${start}"></label></div>`:""}
      ${statePair?`<label class="statePair"><input type="checkbox" id="sameState" ${linked?"checked":""}>Use the same state before and after the step</label>`:""}
      <span id="scopeExplain">${esc(local?localText:sharedText)}</span></div>`;
  edit(n,false,{
    title:statePair?title+"  s"+sub(i):title,context:statePair?"Step "+scene:share?location:"Reset",
    input:diagramLayout().items.some(item=>item.id===key),
    key,scope,code:key+":"+i,
    time:key==="reward"?timing(field("transition",i)):null,
    note:panelExtras(n,id),
    saveLabel: !share?"Save reset":local?"Save here only":"Save for all steps",
    controls:local?'<button type="button" id="restore">Revert to all-step values</button>':"",
    submit(data){
      const range=$("#byRange")?.checked;
      const custom=!!$("#local")?.checked;
      const paired=!!$("#sameState")?.checked;
      const ids=[];
      if(range || (statePair && custom)){
        const first=range?+$("#rangeFrom").value:scene;
        const last=range?+$("#rangeTo").value:scene;
        for(let j=first+(paired?-1:offset);j<=last+(paired?0:offset);j++)ids.push(j+":"+key);
        const existing=ids.filter(k=>k!==id&&ep().overrides[k]&&!(linked&&paired&&k===partner)).length;
        if(existing&&!confirm("Replace "+existing+" previous local edits?"))return;
      }
      if(ids.length){
        const original=ep();
        const draft=structuredClone(original);
        environment().episode=draft;
        readPanelExtras(data,id);
        const merged={...n,...data};
        if(statePair){
          if(paired)merged.stateGroup=uid();
          else delete merged.stateGroup;
        }
        for(const k of ids)draft.overrides[k]=structuredClone(merged);
        try{persistRange()}
        catch{
          $("#scopeExplain").textContent="Not enough storage for this range. Try fewer steps.";
          return;
        }finally{environment().episode=original}
        snapshot();
        environment().episode=draft;
      }else{
        snapshot();
        readPanelExtras(data,id);
      }
      const input=diagramLayout().items.find(item=>item.id===key);
      if(input){
        if(data.name===input.title)data.name=n.name;
        else input.title=data.name;
      }
      if(!ids.length){
        if(custom){
          ep().overrides[id]={...n,...data};
          if(key==="state")delete ep().overrides[id].stateGroup;
        }
        else Object.assign(ep().fields[key],data);
      }
      closeEditor();
      showScene(scene,true);
      if(share && $("#status").textContent !== "Not saved") toast(statePair&&ids.length?"Updated "+ids.length+(ids.length===1?" state.":" states."):range?"Updated "+ids.length+" steps.":custom?"Saved for "+location:"Updated all steps except individual edits.");
    }
  });
  const inputItem=diagramLayout().items.find(item=>item.id===key);
  if(inputItem){
    $("#name").value=inputItem.title;
    enableInputDeletion(inputItem);
  }
  function updateScope(){
    const range=$("#byRange")?.checked, single=$("#local").checked;
    if(allowRange){
      $(".stepRange").hidden=!range;
      const from=$("#rangeFrom"), to=$("#rangeTo");
      from.disabled=to.disabled=!range;
      to.setCustomValidity(range&&+to.value<+from.value?"End step must be at least the start step.":"");
    }
    if(statePair){
      const both=$("#sameState");
      if(!single&&!range)both.checked=!other;
      const first=range?Number($("#rangeFrom").value):scene;
      const last=range?Number($("#rangeTo").value):scene;
      const a=first+(both.checked?-1:offset), b=last+(both.checked?0:offset);
      const target="s"+sub(a)+(b>a?" – s"+sub(b):"");
      $("#scopeExplain").textContent=single||range
        ? "Updates "+target+". Each end state is also the next step’s start state."
        : sharedText+(other?" The opposite state has a local edit.":"");
      $("#saveEditor").textContent=single||range?"Save "+target:"Save for all steps";
      if(local)$("#restore").textContent=linked && both.checked
        ?"Revert both states to shared values":"Revert s"+sub(i)+" to shared values";
      return;
    }
    $("#scopeExplain").textContent=range?
      "Both endpoints included."+(offset?" Applies to the incoming block, also visible on the previous step.":""):
      single?localText:sharedText;
    $("#saveEditor").textContent=range?"Save range":single?"Save here only":"Save for all steps";
  }
  for(const radio of $$('#editorPage [name="applyScope"]')) radio.onchange=updateScope;
  if(allowRange)$(".stepRange").oninput=updateScope;
  if(statePair){
    $("#sameState").onchange=()=>{
      if(!$("#byRange")?.checked)$("#local").checked=true;
      updateScope();
    };
    updateScope();
  }
  if(local)$("#restore").onclick=()=>{
    snapshot();
    delete ep().overrides[id];
    if(statePair && linked && $("#sameState").checked)delete ep().overrides[partner];
    closeEditor();
    showScene(scene,true);
    toast("Restored the original values.");
  };
}
