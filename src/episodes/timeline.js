function renderRun(selected) {
  const page=$("#examplePage");
  const r=ep().run;
  const heading=`<div class="runHeading">
      <h1>Examples</h1>
      <div class="runHistory">
        ${btn("Undo2","Undo","rewind(undoStack,redoStack)")}${btn("Redo2","Redo","rewind(redoStack,undoStack)")}
      </div>
    </div>`;
  if(!r){
    runResize?.disconnect();
    page.innerHTML=`<article class="runPage">
      ${heading}
      <section class="runCard emptyExamples">
        <h2>No examples yet for ${esc(environment().name)}</h2>
        <p>Choose <strong>New example</strong> to start with Reset and add steps, or <strong>Import</strong> to load a CSV or JSON episode.</p>
      </section>
    </article>`;
    page.scrollTop=0;
    $(".runHistory [title=Undo]").disabled=!undoStack.length;
    $(".runHistory [title=Redo]").disabled=!redoStack.length;
    return;
  }
  const runs=[...(ep().otherRuns||[])], count=r.moves.length;
  const lastStep=recordedStep(r,count);
  selected??=r.firstStep>1?1:0;
  const position=Math.min(runs.length,Math.max(0,ep().runPosition||0));
  runs.splice(position,0,r);
  const {columns,moves}=stepTable(r);
  const states=[r.start,...r.moves.map(m=>m[1])];
  page.innerHTML=`<article class="runPage">
    ${heading}
    <div class="exampleChoices" role="group" aria-label="Choose example">${runs.map((run,i)=>{
      const label="Example "+(i+1)+(run.title?" — "+run.title:"");
      return `<button data-run="${i}" aria-label="${esc(label)}" title="${esc(label)}" aria-pressed="${run===r}">${String(i+1).padStart(2,"0")}</button>`;
    }).join("")}</div>
    <div class="activeExample"><div class="exampleTitle"><h2>${esc(r.title||"Example "+(position+1))}</h2>
      ${btn("Pencil","Edit example","editExample()",false,"editExample")}</div>
      ${r.algorithm&&!(r.title||"").startsWith(r.algorithm)?`<span>${esc(r.algorithm)}</span>`:""}
      <span>${lastStep} ${lastStep===1?"step":"steps"}</span>
      ${r.end?`<span>${esc(r.end)}</span>`:""}</div>
    ${parameterList(r.parameters)}
    ${r.firstStep>1?`<p class="timelineHelp">${esc(r.description)}</p>`:""}
    <div class="runLayout">
      <section class="runCard" id="frameCard"></section>
      <section class="runCard historyPanel"><div class="runHeading"><h2>Episode timeline</h2><div class="flex timelineTools">
        <button class="outline" id="newFrame" ${lastStep>=500?"disabled":""}>+ Add step</button></div></div>
      <div id="columnEditor"></div>
      <p class="timelineHelp">Observation and state show the outcome of each action. Select a row to update the diagram below. Use the pencil to edit.</p>
      ${timelineTable(r,states,moves,columns)}
      </section>
      <section class="runCard" id="numericDiagram" aria-label="Episode diagram"></section>

    </div>
  </article>`;
  page.scrollTop=0;
  const cards=$(".exampleChoices");
  const currentCard=cards.querySelector("[aria-pressed=true]");
  function showActiveCard(){
    cards.scrollLeft=Math.max(0,currentCard.offsetLeft-(cards.clientWidth-currentCard.offsetWidth)/2);
  }
  showActiveCard();
  runResize?.disconnect();
  runResize=new ResizeObserver(showActiveCard);
  runResize.observe(cards);
  cards.querySelectorAll("button").forEach(button=>button.onclick=()=>{
    const index=Number(button.dataset.run);
    if(index===position)return;
    const others=runs.slice();
    ep().run=others.splice(index,1)[0];ep().otherRuns=others;
    ep().runPosition=index;save();renderRun();
  });
  $$(".editColumn").forEach(button=>button.onclick=()=>editColumn(r,Number(button.dataset.column)));
  $("#newFrame").onclick=()=>editFrame(count+1,()=>renderRun(count+1));
  const rows=$$("#examplePage .historyScroll tbody tr");

  function inspect(t,keepWindow=false) {
    const frame=runFrame(r,t);
    highlight(t,keepWindow);
    const title=t?"Step "+recordedStep(r,t):"Reset";
    $(".runHistory [title=Undo]").disabled=!undoStack.length;
    $(".runHistory [title=Redo]").disabled=!redoStack.length;
    $("#frameCard").innerHTML=`
      <div class="frameNav"><button id="prevFrame" ${t?"":"disabled"}>← Previous</button>
      <b>${t?title+" of "+lastStep:"Reset"}</b><button id="nextFrame" ${t===count?"disabled":""}>Next →</button></div>
      ${frame.image?`<img class="runPhoto" alt="${title}" src="${esc(frame.image)}">`:
        frame.grid?frameGrid(frame.grid,states[t]):""}
      <button class="outline" id="editVisual">${icon(frame.image||frame.grid?"Pencil":"Plus")}${frame.image?"Edit image":frame.grid?"Edit grid":"Add grid or image"} — ${title}</button>
      <div class="frameCaption">
      ${t&&!(r.firstStep>1)&&moves.slice(0,t).every(m=>m[2])?`<span>${t===count?"Total reward":"Reward so far"} <b>${esc(rewardTotal(moves.slice(0,t)))}</b></span>`:""}</div>
      ${t===count&&r.end?`<p class="outcome"><b>Episode ended</b> — ${esc(r.end)}</p>`:""}`;
    rows.forEach((tr,i)=>tr.classList.toggle("current",i===t));
    const box=$(".historyScroll"), row=rows[t];
    if(row.offsetTop<box.scrollTop+40 || row.offsetTop+row.offsetHeight>box.scrollTop+box.clientHeight)
      box.scrollTop=row.offsetTop-45;
    $("#prevFrame").onclick=()=>inspect(t-1);
    $("#nextFrame").onclick=()=>inspect(t+1);
    $("#editVisual").onclick=()=>editFrame(t,()=>renderRun(t));
  }
  rows.forEach((row,i)=>row.onclick=event=>{
    inspect(i);
    if(event.target.closest(".editCalculation"))editFrame(i,()=>{
      const top=page.scrollTop, left=$(".historyScroll").scrollLeft;
      renderRun(i);
      page.scrollTop=top;
      $(".historyScroll").scrollLeft=left;
    });
  });
  const highlight=mountRecordedEpisode(r,moves,states,inspect);
  inspect(selected);
}

function editColumn(run,index){
  const {columns,moves}=stepTable(run);
  const host=$("#columnEditor");
  host.innerHTML=`<form>
    <label>Column name<input required maxlength="120" placeholder="e.g. Speed (m/s)" value="${esc(columns[index]||"")}"></label>
    <button class="primary">Save</button>
    <button type="button" class="outline" id="cancelColumn">Cancel</button>
    <button type="button" class="danger" id="deleteColumn">Delete column</button>
    <span role="alert"></span>
  </form>`;
  const form=host.querySelector("form"), input=form.querySelector("input");
  const error=form.querySelector("[role=alert]");
  function cancel(){host.replaceChildren()}
  $("#cancelColumn").onclick=cancel;
  input.onkeydown=e=>{
    if(e.key==="Escape"){e.stopPropagation();cancel()}
  };
  input.select();
  function save(next){
    const step=Number($(".historyScroll .current").dataset.frame);
    const top=$("#examplePage").scrollTop, left=$(".historyScroll").scrollLeft;
    if(!commitRun(next,false,error))return;
    renderRun(step);
    $("#examplePage").scrollTop=top;
    const box=$(".historyScroll");
    box.scrollLeft=left;
  }
  form.onsubmit=e=>{
    e.preventDefault();
    const name=input.value.trim();
    if(!name||columns.some((other,i)=>i!==index&&other.trim().toLowerCase()===name.toLowerCase())){
      error.textContent="Enter a unique column name.";
      return;
    }
    const names=columns.slice();
    names[index]=name;
    save({...run,columns:names,moves});
  };
  $("#deleteColumn").onclick=()=>{
    if(!confirm("Delete this column and all its values and formulas?"))return;
    // Measurement formulas use zero-based column indices in saved episodes.
    const frames=run.frames?.map(frame=>{
      if(!frame.signalFormulas)return frame;
      const formulas={...frame.signalFormulas};
      delete formulas["measure"+index];
      for(let i=index+1;i<columns.length;i++){
        const key="measure"+i;
        if(Object.hasOwn(formulas,key))formulas["measure"+(i-1)]=formulas[key];
        delete formulas[key];
      }
      return {...frame,signalFormulas:formulas};
    });
    save({...run,columns:columns.filter((_,i)=>i!==index),frames,
      moves:moves.map(row=>row.filter((_,i)=>i!==index+3))});
  };
}
