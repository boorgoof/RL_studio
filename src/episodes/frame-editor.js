function editFrame(t,refresh) {
  const r=ep().run, f=runFrame(r,t), number=recordedStep(r,t), fields=frameFields(number);
  let image=f.image||"";
  const {columns,moves}=stepTable(r);

  const planning=["vi","policy"].includes(methodId(r.algorithm));
  const adding=t>moves.length;
  const values=adding?Array(columns.length+3).fill(""):t?moves[t-1]:[r.start];
  openEditor(adding?"Add step "+number:t?"Step "+number:"Reset",
    '<div class="exampleEditor frameEditor"><div class="frameUpload">'+
    `<fieldset class="visualModes"><legend>Environment view</legend>
    ${[["none","None"],["grid","Grid"],["photo","Image"]].map(([value,label])=>`<label><input type="radio" name="visualMode" value="${value}" ${value===(image?"photo":f.grid?"grid":"none")?"checked":""}>${label}</label>`).join("")}</fieldset>
    <div id="gridOptions"><label>Grid layout<textarea id="layoutText" spellcheck="false" rows="5" maxlength="2000" placeholder="A B C\nD E F">${esc(f.grid||"")}</textarea>
    <small>Separate cells with spaces and rows with new lines. Up to 12 × 12 cells, 12 characters each. State highlights the cell by index, starting at 0. Compact FrozenLake rows use S (start), F (ice), H (hole) and G (goal).</small></label><div id="gridPreview"></div></div>`+
    '<div id="photoOptions"><img class="runPhoto" id="photoPreview" alt="Environment preview">'+
    '<label>Environment image <small>Optional PNG, JPEG or WebP up to 1 MB</small><input type="file" id="frameFile" accept="image/png,image/jpeg,image/webp"></label>'+
    '<button type="button" class="danger" id="dropPhoto">Remove image</button></div></div>'+
    quantityEditor(f,fields,t,values,columns)+learningGuide(r,t)+
    '<details class="frameExtras" '+(f.note?"open":"")+'><summary>Notes</summary>'+
    setting("note","Notes",f.note,true,4000)+'</details><p id="runError" role="alert"></p></div>'+
    actions(t&&!adding?'<button type="button" class="danger" id="deleteFrame">'+icon("Trash2")+'Delete step</button>':""),()=>{
      const data=values.map((_,j)=>$("#stepValue"+j).value.trim());
      if(t&&!planning&&!data[0]&&!(r.firstStep>1&&!adding))return $("#runError").textContent="Enter an action.";
      const grid=mode()==="grid"?readGrid():"";
      if(mode()==="grid"&&!validFrameGrid(grid))return $("#runError").textContent="Enter a rectangular grid.";
      if(mode()==="photo"&&!image)return $("#runError").textContent="Choose an image or select None.";
      const frame={...f,grid,calculations:readQuantities(),obs:$("#setobs")?.value.trim()||"",note:$("#setnote").value.trim(),image:mode()==="photo"?image:"",values:{...f.values},formulas:{...f.formulas}};
      frame.learning=readLearning();
      frame.signalFormulas=Object.fromEntries($$("#quantities [data-signal]").map(el=>[el.dataset.signal,el.value.trim()]).filter(([,v])=>v));
      fields.forEach((v,j)=>{
        if(!$("#actual"+j))return;
        frame.values[v.id]=$("#actual"+j).value.trim();
        const formula=$("#actualFormula"+j).value.trim();
        if(formula)frame.formulas[v.id]=formula;
        else delete frame.formulas[v.id];
      });
      const next={...r,columns,moves:moves.slice()};
      if(t){
        next.moves[t-1]=data;
        next.frames=r.moves.map((_,j)=>r.frames?.[j]||{});
        next.frames[t-1]=frame;
      }else {next.reset=frame;next.start=data[0]}
      if(!commitRun(next))return;

      closeEditor();refresh();
    });
  if(t&&(planning||r.firstStep>1&&!adding))$("#stepValue0").required=false;
  if($("#deleteFrame"))$("#deleteFrame").onclick=()=>{
    if(!confirm("Delete Step "+number+" and its values, photo and notes from this example?"))return;
    const next={...r,columns,moves:moves.filter((_,i)=>i!==t-1),frames:(r.frames||[]).filter((_,i)=>i!==t-1)};
    if(!next.moves.length)delete next.firstStep;
    if(commitRun(next)){closeEditor();renderRun(Math.min(t,next.moves.length))}
  };
  bindCalculations();
  bindLearning(r,t,fields);
  const mode=()=>$(".visualModes input:checked").value, layout=$("#layoutText"), state=$("#stepValue"+(t?1:0));
  const readGrid=()=>layout.value.trim();
  const preview=()=>{
    $("#photoOptions").hidden=mode()!=="photo";
    $("#gridOptions").hidden=mode()!=="grid";
    const grid=readGrid();
    $("#gridPreview").innerHTML=validFrameGrid(grid)?frameGrid(grid,state.value.trim()):"";
    layout.setCustomValidity(mode()==="grid"&&!validFrameGrid(grid)?"Use equal row lengths, up to 12 × 12 cells and 12 characters per cell.":"");
    $("#frameFile").required=mode()==="photo"&&!image;
    $("#frameFile").disabled=mode()!=="photo";
    layout.disabled=mode()!=="grid";
    $("#photoPreview").hidden=$("#dropPhoto").hidden=!image;
    if(image)$("#photoPreview").src=image;
  };
  $(".visualModes").onchange=layout.oninput=state.oninput=preview;
  preview();
  $("#dropPhoto").onclick=()=>{$('[name=visualMode][value=none]').checked=true;image="";$("#frameFile").value="";preview()};
  $("#frameFile").onchange=async e=>{
    const file=e.target.files[0];
    if(!file)return;
    const message=$("#runError"), submit=$("#saveEditor");
    if(file.size>1000000||!/^image\/(png|jpeg|webp)$/.test(file.type)){
      message.textContent="Choose a PNG, JPEG or WebP file under 1 MB.";return;
    }
    message.textContent="";
    submit.disabled=e.target.disabled=$(".visualModes").disabled=true;
    try{
      const data=await new Promise((ok,fail)=>{
        const reader=new FileReader();
        reader.onload=()=>ok(reader.result);reader.onerror=fail;reader.readAsDataURL(file);
      });
      const test=new Image();test.src=data;await test.decode();
      if(message.isConnected){image=data;preview()}
    }catch{message.textContent="Could not read the image."}
    finally{submit.disabled=e.target.disabled=false;if(message.isConnected)$(".visualModes").disabled=false}
  };
}

