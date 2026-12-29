// Navigation belongs to this session, independently of saved project data.
const lastStepByEnvironment = new WeakMap();

function stepNavigation(step){
  const env = environment();
  const n = env.episode.steps;
  const currentStep = Math.min(n, step > 0 ? step : lastStepByEnvironment.get(env) ?? 1);
  lastStepByEnvironment.set(env, currentStep);
  return `<div class="stepNav">
    ${step>0?`<button title="Previous step" aria-label="Previous step" ${step===1?"disabled":""} onclick="showScene(${step-1})">‹</button>`:""}
    <form class="stepJump ${step>0?"active":""}" onsubmit="event.preventDefault();showScene(this.elements.jump.valueAsNumber)">
      <button title="Open step">Step</button>
      <input name="jump" aria-label="Step number" title="Enter a step number and press Enter" type="number" inputmode="numeric" min="1" max="${n}" required value="${currentStep}" onfocus="this.select()" onkeydown="if(event.key==='Escape'){event.stopPropagation();this.value=this.defaultValue;this.blur()}">
      <button title="Open entered step">/ ${n}</button>
    </form>
    ${step>0?`<button title="Next step" aria-label="Next step" ${step===n?"disabled":""} onclick="showScene(${step+1})">›</button>`:""}
  </div>`;
}
function lengthDialog(target) {
  const count=ep().steps, selected=Number.isInteger(target)?target:scene>0?scene:count;
  modal("Manage steps",`
    <div class="manageSteps">
      <label for="length">Maximum steps per episode</label>
      <div class="flex"><input id="length" type="number" min="1" max="500" required value="${count}">
        <button type="button" class="outline" id="plusStep">+ Add step</button>
        <button class="primary" id="saveLength" disabled>Save limit</button></div>
      <small>Reset is excluded. Lowering the limit hides later steps and keeps their edits.</small>
      <hr>
      <div class="flex deleteHeading"><strong>Delete steps</strong>
        <label><input id="deleteRange" type="checkbox">Select a range</label></div>
      <div class="flex deleteFields">
        <label><span id="deleteStartLabel">Step</span><input id="stepToDelete" type="number" inputmode="numeric" min="1" max="${count}" value="${selected}" required></label>
        <label hidden id="deleteEndLabel">To<input id="deleteEnd" type="number" inputmode="numeric" max="${count}" value="${count}" required></label>
        <button type="button" class="danger" id="deleteStep"></button>
      </div>
      <small id="deleteHint"></small>
    </div>`,()=>{
      const next=$("#length").valueAsNumber;
      if(next===count)return;
      snapshot();
      ep().steps=next;
      dlg.close();
      showScene(next===count+1?next:Math.min(scene,next));
    });
  const input=$("#length");
  const first=$("#stepToDelete"),last=$("#deleteEnd"),range=$("#deleteRange");
  function update(){
    const changed=input.valueAsNumber!==count;
    $("#saveLength").disabled=!changed||!input.validity.valid;
    $("#plusStep").disabled=!input.validity.valid||input.valueAsNumber>=500;
    first.disabled=range.disabled=count===1||changed;
    last.disabled=first.disabled||!range.checked;
    $("#deleteEndLabel").hidden=!range.checked;
    $("#deleteStartLabel").textContent=range.checked?"From":"Step";
    last.min=first.value||"1";
    const amount=range.checked?last.valueAsNumber-first.valueAsNumber+1:1;
    const invalid=!first.validity.valid||!last.validity.valid;
    $("#deleteStep").disabled=first.disabled||invalid||amount>=count;
    $("#deleteStep").innerHTML=icon("Trash2")+(amount>1&&!invalid?"Delete "+amount+" steps":"Delete step");
    $("#deleteHint").textContent=changed?"Save the new limit or restore "+count+" before deleting a step.":
      count===1?"An episode needs at least one step.":
      invalid?"Choose valid steps from 1 to "+count+" in ascending order.":
      amount>=count?"Keep at least one step.":
      "Later steps move up. Recorded examples stay unchanged. You can undo this deletion.";
  }
  input.oninput=update;
  $("#plusStep").onclick=()=>{input.stepUp();update()};
  first.oninput=last.oninput=range.onchange=update;
  $("#deleteStep").onclick=()=>deleteDiagramStep(first.valueAsNumber,range.checked?last.valueAsNumber:first.valueAsNumber);
  update();
}
