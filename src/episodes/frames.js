// The selected example stays in run for compatibility with existing projects.
const frameImage = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/;
function validFrames(frames) {
  return frames === undefined || (Array.isArray(frames) && frames.length <= 500 &&
    frames.every(f => f && typeof f === "object" &&
      ["obs","note","image"].every(k => f[k] === undefined || typeof f[k] === "string") &&
      (f.learning===undefined || (f.learning&&Object.hasOwn(learningMethods,f.learning.id)&&Object.values(f.learning).every(v=>typeof v==="string"||typeof v==="boolean"))) &&
      (f.calculations===undefined || textRows(f.calculations,3)) &&
      (f.signalFormulas===undefined || (f.signalFormulas && typeof f.signalFormulas==="object" && Object.values(f.signalFormulas).every(v=>typeof v==="string"))) &&
      (!f.formulas || (typeof f.formulas==="object" && Object.values(f.formulas).every(v=>typeof v==="string"))) &&
      (!f.image || frameImage.test(f.image)) &&
      (f.grid===undefined || f.grid==="" || validFrameGrid(f.grid)) &&
      (!f.values || (typeof f.values==="object" && Object.values(f.values).every(v=>typeof v==="string")))));
}
function commitRun(next,create=false) {
  const e=ep(), previous=e.run, others=e.otherRuns;
  const list=create?[...(others||[])]:others;
  if(create&&previous)list.splice(e.runPosition||0,0,previous);
  // Check storage before replacing the current episode or dismissing the editor.
  e.run=next;e.otherRuns=list;
  try {localStorage.setItem(key,JSON.stringify(db))}
  catch {
    $("#runError").textContent="Unable to save in this browser. Free storage or use a smaller image.";
    return false;
  } finally {e.run=previous;e.otherRuns=others}
  snapshot();
  e.run=next;e.otherRuns=list;
  if(create)e.runPosition=list.length;
  save();
  return true;
}
// Older saves put a single optional measurement before the reward.
function stepTable(run) {
  if(run.columns) return run;
  const moves=run.moves||[["","","",""]];
  const columns=moves.some(m=>m[2])?[run.metric||"Measurement"]:[];
  return {columns,moves:moves.map(([a,s,v,r])=>columns.length?[a,s,r,v]:[a,s,r])};
}
function measurementNames(){
  return $$("#movesGrid input").map(input=>input.value.trim());
}
// Keep the stored action/state/reward order compatible with older exports.
function observationSlot(frame,t){
  const obs=frameFields(t).filter(v=>v.group==="obs");
  return obs.length===1 && !frame.obs ? obs[0].id : null;
}
function observationText(frame,t){
  const key=observationSlot(frame,t);
  return key?frame.values?.[key]||"":frame.obs||"";
}
function rewardTotal(moves) {
  const rewards=moves.map(row=>row[2].trim().replace(",","."));
  if(rewards.some(v=>!v || !Number.isFinite(Number(v))))return "—";
  return String(+rewards.reduce((a,b)=>a+Number(b),0).toPrecision(10));
}
const runGroups={obs:"Observation",action:"Action",reward:"Reward",state:"State",done:"Episode end",info:"Info",resetInfo:"Reset info",policy:"Policy",transition:"Step",reset:"Reset settings",params:"Parameters",dataset:"Dataset",simulator:"Reset"};
function frameGroups(t){
  return t?["policy","action","transition","state","obs","reward","done","info"]:
    ["reset","params","dataset","simulator","state","obs","resetInfo"];
}
function recordedBlock(group,t){
  return field(group,group==="policy"?t-1:t);
}
function frameFields(t) {
  const out=[];
  for(const group of frameGroups(t)){
    const block=recordedBlock(group,t);
    const counts=new Map();
    for(const row of block.rows){
      const [name,value,desc,symbol,dim,formula,explanation,actual]=rowParts(row,group==="reward");
      const occurrence=counts.get(name)||0;
      counts.set(name,occurrence+1);
      const id=JSON.stringify([group,name,occurrence]);
      out.push({id,group,title:runGroups[group],name,desc,symbol,dim:vector(block.type)?value:dim,
        formula,explanation,weight:group==="reward"?value:"",
        specification:vector(block.type)||group==="reward"?actual:value});
    }
  }
  return out;
}

function runFrame(r,t){return (t?r.frames?.[t-1]:r.reset)||{}}
function gridCells(grid){
  if(typeof grid!=="string" || !grid || grid.length>2000)return null;
  const lines=grid.trim().split("\n");
  const lake=lines.every(line=>/^[SFHG]+$/i.test(line));
  const rows=lines.map(line=>lake?[...line.toUpperCase()]:line.trim().split(/\s+/));
  if(rows.length>12 || rows[0].length>12 || rows.some(row=>
    row.length!==rows[0].length || row.some(cell=>!cell || cell.length>12)))return null;
  return {lake,width:rows[0].length,tiles:rows.flat()};
}
function validFrameGrid(grid){return !!gridCells(grid)}
function frameGrid(grid,state){
  const parsed=gridCells(grid);
  if(!parsed)return "";
  const {lake,width,tiles}=parsed;
  const cells=tiles.map((tile,i)=>{
    const tone=lake&&tile==="H"?"hole":lake&&tile==="G"?"goal":"";
    const label=lake?i+(tile==="F"?"":" "+tile):tile;
    return `<span title="Cell ${i}" class="${tone} ${String(i)===state?"current":""}">${esc(label)}</span>`;
  });
  return `<div class="runMap" style="--width:${width}">${cells.join("")}</div>`;
}
