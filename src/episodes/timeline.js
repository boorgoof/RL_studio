function renderRun(selected) {
  const page=$("#examplePage");
  let r=ep().run;
  const runs=[...(ep().otherRuns||[])], count=r.moves.length;
  const lastStep=recordedStep(r,count);
  selected??=r.firstStep>1?1:0;
  const position=Math.min(runs.length,Math.max(0,ep().runPosition||0));
  runs.splice(position,0,r);
  const {columns,moves}=stepTable(r);
  const states=[r.start,...r.moves.map(m=>m[1])];
  page.innerHTML=`<article class="runPage">
    <div class="runHeading">
      <h1>Examples</h1>
      <div class="runHistory">
        ${btn("Plus","New example","runEditor(true)",true,"outline")}
        ${btn("Undo2","Undo","rewind(undoStack,redoStack)")}${btn("Redo2","Redo","rewind(redoStack,undoStack)")}
      </div>
    </div>
    <div class="exampleChoices" role="group" aria-label="Choose example">${runs.map((run,i)=>{
      const label="Example "+(i+1)+(run.title?" — "+run.title:"");
      return `<button data-run="${i}" aria-label="${esc(label)}" title="${esc(label)}" aria-pressed="${run===r}">${String(i+1).padStart(2,"0")}</button>`;
    }).join("")}</div>
    <div class="activeExample"><h2>${esc(r.title||"Example "+(position+1))}</h2>
      ${r.algorithm?`<span>${esc(r.algorithm)}</span>`:""}
      <span>${lastStep} ${lastStep===1?"step":"steps"}</span>
      ${r.end?`<span>${esc(r.end)}</span>`:""}</div>
    ${r.firstStep>1?`<p class="timelineHelp">${esc(r.description)}</p>`:""}
    <div class="runLayout">
      <section class="runCard" id="frameCard"></section>
      <section class="runCard historyPanel"><div class="runHeading"><h2>Episode timeline</h2><div class="flex timelineTools"><button class="outline" id="newFrame" ${lastStep>=500?"disabled":""}>+ Add step</button></div></div>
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
