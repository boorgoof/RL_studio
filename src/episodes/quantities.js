// Validate legacy explanations without changing existing exports.
function validAlgorithms(items) {
  return items === undefined || (Array.isArray(items) && items.every(item =>
    item && typeof item.name === "string" && item.name.trim() &&
    textRows(item.stages, 3) && item.stages.length && item.stages.every(row=>row[0].trim())));
}

// Shared editable templates for block definitions and recorded steps.
const formulaSnippets=[
  ["argmax","argmaxₐ Q(s, a)"],["argmin","argminₐ L(s, a)"],
  ["max","maxₐ Q(s′, a)"],["Σ","Σₐ π(a | s) Q(s, a)"],
  ["Expectation","𝔼[ Gₜ | Sₜ = s ]"],["TD error","r + γ V(s′) − V(s)"],
  ["Q update","Q(s, a) ← Q(s, a) + α [r + γ maxₐ′ Q(s′, a′) − Q(s, a)]"],
  ["Gradient","∇θ log πθ(a | s)"],...["←","→","α","γ","λ","δ","θ","π","Δ","×","≈","ₜ","ₜ₊₁"].map(s=>[s,s])
];
const mainSignals=["obs","action","reward","state"];
function recordedStep(run,t){return t?t+(run.firstStep||1)-1:0}
function timelineTable(run,states,moves,columns){
  const hasValue=value=>String(value??"").trim()!=="";
  function quantity(name,formula,value){
    const label=name?`<b>${esc(name)}</b>`:"";
    const expression=formula?`<em>${esc(formula)}</em>`:"";
    return `<div class="quantityLine">${label}${expression}${name||formula?'<span class="equals">=</span>':""}<span>${esc(value||"—")}</span></div>`;
  }
  const extraColumns=new Map();
  const rows=states.map((state,t)=>{
    const frame=runFrame(run,t);
    const [action,,reward,...measurements]=moves[t-1]||[];
    const cells={obs:[],action:[],reward:[],state:[],other:new Map()};
    function add(group,name,value,formula="",key){
      if(!hasValue(value))return;
      if(group==="other"){
        if(!extraColumns.has(key))extraColumns.set(key,name||"Quantity");
        cells.other.set(key,quantity("",formula,value));
        return;
      }
      cells[group].push(quantity(name,formula,value));
    }
    const bound=signalBindings(run,frame,frameFields(recordedStep(run,t)));
    add("obs",observationName(bound.obs?.name,recordedStep(run,t)),frame.obs,frame.signalFormulas?.obs);
    add("action",bound.action?.name||"action",action,frame.signalFormulas?.action);
    add("reward",bound.reward?.name||"reward",reward,frame.signalFormulas?.reward);
    add("state",bound.state?.name,state,frame.signalFormulas?.state);
    for(const key of new Set([...Object.keys(frame.values||{}),...Object.keys(frame.formulas||{})])){
      let group,name;
      try{[group,name]=JSON.parse(key)}catch{}
      if(group==="obs")name=observationName(name,recordedStep(run,t));
      const id=key.replace(/^\["resetInfo",/,'["info",');
      add(mainSignals.includes(group)?group:"other",name||key,frame.values?.[key],frame.formulas?.[key],id);
    }
    const seen=new Map();
    for(const [name,formula,value] of frame.calculations||[]){
      const occurrence=seen.get(name)||0;
      seen.set(name,occurrence+1);
      add("other",name,value,formula,JSON.stringify(["custom",name,occurrence]));
    }
    return {cells,measurements,math:frame.signalFormulas,work:learningRows(run,t)};
  });
  const hasWork=rows.some(row=>row.work.length);
  const signals=mainSignals.filter(k=>rows.some(row=>row.cells[k].length));
  // Keep the original indices for stored values, formulas and column edits.
  const visible=columns.map((_,i)=>i).filter(i=>rows.some(row=>hasValue(row.measurements[i])));
  const used=new Set(visible.map(i=>columns[i]));
  const headers=Array.from(extraColumns.values(),name=>{
    let label=name,n=2;
    while(used.has(label))label=name+" ("+(n++)+")";
    used.add(label);
    return `<th scope="col">${esc(label)}</th>`;
  }).join("");
  const edit=t=>`<button class="editCalculation" title="Edit ${t?"step "+recordedStep(run,t):"reset"}">${icon("Pencil")}</button>`;
  return `<div class="historyScroll" tabindex="0" role="region" aria-label="Episode timeline"><table><thead><tr><th>Step</th>${signals.map(k=>`<th class="${k}">${runGroups[k]}</th>`).join("")}
    ${visible.map(i=>`<th>${esc(columns[i])} <button class="editColumn" data-column="${i}" title="Edit column" aria-label="Edit column ${esc(columns[i])}">${icon("Pencil")}</button></th>`).join("")}${hasWork?"<th>Calculation</th>":""}${headers}</tr></thead>
    <tbody>${rows.map(({cells,measurements,math,work},t)=>`<tr data-frame="${t}">
      <td><div class="stepButtons"><button aria-label="Inspect ${t?"step "+recordedStep(run,t):"reset"}">${recordedStep(run,t)||"Reset"}</button>${edit(t)}</div></td>
      ${signals.map(k=>`<td class="${k}">${cells[k].join("")||"—"}</td>`).join("")}
      ${visible.map(j=>`<td>${hasValue(measurements[j])?quantity("",math?.["measure"+j],measurements[j]):"—"}</td>`).join("")}
      ${hasWork?`<td>${work.length?`<details class="learnSummary"><summary>${esc(work.at(-1)[0])} = ${esc(work.at(-1)[2])}</summary>${work.map(([name,expr,value])=>`<div><b>${esc(name)}</b> ${esc(expr)} = ${esc(value)}</div>`).join("")}</details>`:"—"}</td>`:""}
      ${Array.from(extraColumns.keys(),key=>`<td>${cells.other.get(key)||"—"}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
function quantityInputs(formula,value,formulaAttrs="",valueAttrs=""){
  return `<div class="quantityInputs">
    <label>Formula (optional)<textarea rows="1" class="calcFormula" ${formulaAttrs}>${esc(formula)}</textarea></label>
    <label>Value<textarea rows="1" class="quantityValue" ${valueAttrs}>${esc(value)}</textarea></label>
  </div>`;
}
function quantityRow([name,formula,value],field,index){
  const variable=field?`<div class="quantityName"><strong>${esc(name)}</strong>
    ${field.symbol?`<i>${esc(field.symbol)}</i>`:""}${field.dim?`<small>Dim. ${esc(field.dim)}</small>`:""}
    ${field.desc?`<p>${esc(field.desc)}</p>`:""}</div>`:
    `<textarea rows="1" class="quantityKey" aria-label="Variable or state" placeholder="Variable or state">${esc(name)}</textarea>`;
  return `<div class="quantityRow">${variable}
    ${quantityInputs(formula,value,field?'id="actualFormula'+index+'"':"",field?'id="actual'+index+'"':"")}
    ${field?"":'<button type="button" class="removeQuantity danger" title="Remove quantity">'+icon("Trash2")+'</button>'}
  </div>`;
}
// A primary value occupies its own variable row, never a second generic input.
function signalBindings(run,frame,fields){
  const bound={};
  for(const key of mainSignals){
    const vars=fields.filter(v=>v.group===key);
    const named=vars.find(v=>v.name===run.signalNames?.[key]);
    const field=named||(key==="reward"&&vars.length>1?null:vars[0]);
    if(field&&!frame.values?.[field.id]&&!frame.formulas?.[field.id])bound[key]=field;
  }
  return bound;
}
function quantityEditor(frame,fields,t,values,columns){
  const bindings=signalBindings(ep().run,frame,fields);
  function input(key,label,index){
    const variable=bindings[key];
    const formula=frame.signalFormulas?.[key]||"";
    const value=key==="obs"?frame.obs||"":values[index];
    return `<div class="quantityRow mainValue">
      <label for="${key==="obs"?"setobs":"stepValue"+index}">${variable?`<span class="quantityName"><strong>${esc(variable.name)}</strong>
        ${variable.symbol?`<i>${esc(variable.symbol)}</i>`:""}${variable.dim?`<small>Dim. ${esc(variable.dim)}</small>`:""}
        ${variable.desc?`<p>${esc(variable.desc)}</p>`:""}</span>`:esc(label)}</label>
      ${quantityInputs(formula,value,`data-signal="${key}"`,
        `id="${key==="obs"?"setobs":"stepValue"+index}" ${key==="action"?"required":""}`)}
    </div>`;
  }
  const inputs={
    obs:!bindings.obs&&observationSlot(frame,t)?"":input("obs","Observation"),
    action:t?input("action","Action",0):"",
    reward:t?input("reward","Total reward (optional)",2):"",
    state:input("state",t?"State after action":"Initial state",t?1:0)
  };
  function variables(group){
    return fields.map((field,j)=>field.group===group &&
      bindings[group]!==field?
      quantityRow([field.name,frame.formulas?.[field.id]||"",frame.values?.[field.id]||""],field,j):"").join("");
  }
  const main=mainSignals.map(group=>{
    const inactive=!t&&["action","reward"].includes(group);
    if(inactive)return "";
    const rows=variables(group);
    const block=recordedBlock(group,recordedStep(ep().run,t));
    const guide=group==="reward"?block.formula:(!rows&&!bindings[group]?block.desc:"");
    return `<section class="signalGroup ${group}"><h3>${runGroups[group]}</h3>
      ${guide?`<div class="signalGuide">${esc(guide)}</div>`:""}
      ${group==="reward"&&rows&&!bindings.reward?rows+inputs[group]:inputs[group]+rows}</section>`;
  }).join("");
  const extra=frameGroups(recordedStep(ep().run,t)).filter(group=>!mainSignals.includes(group)).map(group=>{
    const rows=variables(group);
    return rows?`<h4>${runGroups[group]}</h4>${rows}`:"";
  }).join("");
  const savedExtra=fields.some(v=>!mainSignals.includes(v.group)&&(frame.values?.[v.id]||frame.formulas?.[v.id]));
  const run=ep().run;
  const previous=new Set([run.reset,...(run.frames||[])].flatMap(f=>(f?.calculations||[]).map(row=>row[0])).filter(Boolean));
  for(const [name] of frame.calculations||[])previous.delete(name);
  return `<section id="quantities">
    <div class="signalGrid">${main}</div>
    ${extra?`<details class="otherSignals" ${savedExtra?"open":""}>
      <summary>Other info (optional)</summary>${extra}</details>`:""}
    ${learningGuide(run,t)}
    <section class="extraMeasures">
      <div class="runHeading"><h4>Extra quantities</h4>
        <button class="outline" type="button" id="addCalculation">+ Add quantity</button>
      </div>
      <p>Each quantity with a value appears in the timeline. Use the same name across steps to share a column.</p>
      ${t?columns.map((name,j)=>input("measure"+j,name,j+3)).join(""):""}
      <div id="extraQuantities">${(frame.calculations||[]).map(row=>quantityRow(row)).join("")}</div>
      ${previous.size?`<div class="reuseQuantities">Reuse from another step
        ${Array.from(previous,name=>`<button type="button" class="outline" data-reuse="${esc(name)}">+ ${esc(name)}</button>`).join("")}</div>`:""}
    </section></section>`;
}
function readQuantities(){
  return $$("#extraQuantities .quantityRow").map(row=>[".quantityKey",".calcFormula",".quantityValue"].map(selector=>row.querySelector(selector).value.trim())).filter(row=>row.some(Boolean));
}
const scripts={
  sub:["0123456789+-=()aehijklmnoprstuvx","₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎ₐₑₕᵢⱼₖₗₘₙₒₚᵣₛₜᵤᵥₓ"],
  sup:["0123456789+-=()abcdefghijklmnoprstuvwxyz","⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏˡᵐⁿᵒᵖʳˢᵗᵘᵛʷˣʸᶻ"]
};
function mathScript(value,mode){
  const [plain,converted]=scripts[mode];
  if([...value].some(ch=>!plain.includes(ch)))return (mode==="sub"?"_":"^")+"("+value+")";
  return [...value].map(ch=>converted[plain.indexOf(ch)]).join("");
}
function insertMath(input,text){
  const {selectionStart:start,selectionEnd:end}=input;
  const selected=input.value.slice(start,end);
  let replacement=text, cursor=-1;
  if(text==="sub"||text==="sup"){
    replacement=mathScript(selected||"2",text);
  }else if(text.includes("□")){
    const first=text.indexOf("□");
    replacement=text.replace("□",()=>selected||"□");
    cursor=selected?replacement.indexOf("□",first+selected.length):first;
  }
  input.setRangeText(replacement,start,end,"end");
  input.focus({preventScroll:true});
  if(cursor>=0)input.setSelectionRange(start+cursor,start+cursor+1);
  input.dispatchEvent(new Event("input",{bubbles:true}));
}
function bindMathTools(target,selector){
  const tools=document.createElement("div");
  tools.id="mathTools";
  const symbols=str=>str.split(" ").map(s=>[s,s]);
  const groups={
    Math:[["{","{"],["}","}"],["{x}","{□}"],["x₂","sub"],["x²","sup"],["xⁿ","□^(□)"],["√","√(□)"],["∛","∛(□)"],["ⁿ√","root(□, □)"],["a/b","(□)/(□)"],["|x|","|□|"],["‖x‖","‖□‖"],["Σ","Σᵢ (□)"],["∏","∏ᵢ (□)"],["∫","∫ (□) dx"],...symbols("± × ÷ · ≠ ≤ ≥ ≈ ∞ ← →")],
    Indices:[["x₂","sub"],["x²","sup"],...symbols("₀ ₁ ₂ ₃ ₄ ₅ ₆ ₇ ₈ ₉ ₜ ₜ₊₁ ᵢ ⱼ ₖ ₙ ₊ ₋ ⁰ ¹ ² ³ ⁴ ⁵ ⁶ ⁷ ⁸ ⁹ ⁻¹ ᵀ ⁿ ′ ″")],
    RL:formulaSnippets.filter(([a,b])=>a!==b),
    Arrays:[["Vector","[x, y, z]"],["Matrix","[[a, b], [c, d]]"],["Tensor","[[[a, b], [c, d]], [[e, f], [g, h]]]"],["Shape","[B, N, D]"],["Transpose","(□)ᵀ"],["Inverse","(□)⁻¹"],["Norm","‖□‖₂"],...symbols("⊙ ⊗ ∈ ℝ")],
    Greek:symbols("α β γ δ ε ζ η θ ι κ λ μ ν ξ ο π ρ σ τ υ φ χ ψ ω Γ Δ Θ Λ Ξ Π Σ Φ Ψ Ω"),
    Functions:["sin","cos","tan","exp","log","ln","min","max","mean","std","softmax","clip","tanh","sign"].map(f=>[f,f+"(□)"]).concat([["∂","∂(□)/∂□"],["∇","∇θ (□)"],...symbols("∀ ∃ ∅ ∩ ∪ ∧ ∨ ⇒ ⇔")])
  };
  if(target.classList.contains("rewardSheet")) {
    groups.Reward=[
      ["2 cases","⎧ □   if □\n⎩ □   otherwise"],
      ["3 cases","⎧ □   if □\n⎨ □   if □\n⎩ □   otherwise"],
      ["{x}","{□}"],["Indicator","𝟙{□}"],["Sum","Σᵢ (wᵢ × rᵢ)"],
      ["Discount","γ × □"],["clip","clip(□, □, □)"],...symbols("∈ ∉ ≤ ≥ ≠ ∧ ∨")
    ];
  }
  let active,group;
  function paint(){
    tools.innerHTML='<div class="mathTabs">'+Object.keys(groups).map(k=>
      `<button type="button" data-group="${k}" aria-pressed="${group===k}">${k}</button>`).join("")+'</div><div class="mathKeys">'+
      groups[group].map(([label,value],j)=>`<button type="button" data-snippet="${j}" title="${esc(value==="sub"?"Subscript selected text":value==="sup"?"Superscript selected text":value)}">${label}</button>`).join("")+'</div>';
    if(group==="Indices"||group==="Math"||group==="Reward")
      tools.insertAdjacentHTML("beforeend","<small>Select text to apply a subscript or superscript. Tab moves to the next □.</small>");
  }
  function show(input){
    if(input===active&&tools.isConnected)return;
    active=input;
    group=input.matches(".calcFormula,textarea.formula,#formula")?(groups.Reward?"Reward":"Math"):"Arrays";
    paint();
    const host=input.closest(".field,.equation,.blockValue,.quantityRow")||target;
    host.append(tools);
    requestAnimationFrame(()=>{
      if(!input.isConnected || document.activeElement!==input)return;
      const view=target.closest(".pageWorkspace");
      if(!view)return;
      const top=view.getBoundingClientRect().top+view.querySelector(".pageTop").offsetHeight+
        (input.closest(".field")?view.querySelector(".columnHeads").offsetHeight:0)+10;
      const bottom=view.getBoundingClientRect().bottom-12;
      const y=input.getBoundingClientRect().top;
      const end=tools.getBoundingClientRect().bottom;
      if(y<top)view.scrollTop+=y-top;
      else if(end>bottom)view.scrollTop+=Math.min(y-top,end-bottom);
    });
  }
  target.addEventListener("focusin",event=>{
    if(event.target.matches(selector))show(event.target);
    else if(!tools.contains(event.target)&&!event.target.closest("button"))tools.remove();
  });
  target.addEventListener("keydown",event=>{
    if(event.key!=="Tab"||event.shiftKey||event.target!==active)return;
    const pos=active.value.indexOf("□",active.selectionEnd);
    if(pos<0)return;
    event.preventDefault();
    active.setSelectionRange(pos,pos+1);
  });
  tools.onmousedown=e=>e.preventDefault();
  tools.onclick=event=>{
    const button=event.target.closest("button");
    if(!button||!active?.isConnected)return;
    if(button.dataset.group){
      group=button.dataset.group;
      paint();
      active.focus({preventScroll:true});
    }else insertMath(active,groups[group][+button.dataset.snippet][1]);
  };
}
function bindCalculations(){
  const target=$("#quantities");
  bindMathTools(target,".calcFormula,.quantityValue,.quantityKey");
  target.onclick=e=>{
    const button=e.target.closest("button");
    if(!button)return;
    const row=button.closest(".quantityRow");
    if(button.hasAttribute("data-reuse")){
      const name=button.dataset.reuse;
      const existing=$$("#extraQuantities .quantityKey").find(el=>el.value.trim()===name);
      if(!existing)$("#extraQuantities").insertAdjacentHTML("beforeend",quantityRow([name,"",""]));
      const target=existing?.closest(".quantityRow")||$("#extraQuantities .quantityRow:last-child");
      target.querySelector(".quantityValue").focus();
    }else if(button.id==="addCalculation"){
      $("#extraQuantities").insertAdjacentHTML("beforeend",quantityRow(["","",""]));
      $("#extraQuantities .quantityRow:last-child .quantityKey").focus();
    }else if(button.matches(".removeQuantity"))row.remove();
  };
}
