// Each worksheet describes one local update. No user expression is executed.
const learningMethods={
  q:["Q-learning","Q ← Q + α [r + γ maxₐ Q(s′, a) − Q]","alpha gamma old nextQ"],
  sarsa:["SARSA","Q ← Q + α [r + γ Q(s′, a′) − Q]","alpha gamma old nextAction"],
  expected:["Expected SARSA","Q ← Q + α [r + γ Σₐ π(a|s′) Q(s′, a) − Q]","alpha gamma old nextQ pi"],
  td:["TD(0) prediction","V ← V + α [r + γ V(s′) − V]","alpha gamma value next"],
  trace:["TD(λ) prediction","e ← γλe + 1ₛ\nV ← V + αδe","alpha gamma lambda values traces index next"],
  first:["First-visit Monte Carlo prediction","First visit only: V ← V + (G − V) / (N + 1)","gamma value visits tail"],
  every:["Every-visit Monte Carlo prediction","V ← V + (G − V) / (N + 1)","gamma value visits tail"],
  es:["Monte Carlo exploring starts","Q ← Q + (G − Q) / (N + 1)\nπ(s) ← argmaxₐ Q(s, a)","gamma row index visits tail"],
  gmc:["Gradient Monte Carlo prediction","V̂ = wᵀx\nw ← w + α (G − V̂) x","alpha gamma weights x tail"],
  sgtd:["Semi-gradient TD(0) prediction","V̂ = wᵀx\nw ← w + α [r + γ wᵀx′ − V̂] x","alpha gamma weights x xp"],
  sgs:["Semi-gradient SARSA","Q̂ = wᵀx(s,a)\nw ← w + α [r + γ wᵀx(s′,a′) − Q̂] x(s,a)","alpha gamma weights x xp"],
  reinforce:["REINFORCE","π = softmax(θx)\nθ ← θ + αγᵗ G (1ₐ − π) xᵀ","alpha gamma theta x index tail"],
  vi:["Value iteration","Qₖ = Σ P [r + γ Vₖ(s′)]\nVₖ₊₁ = maxₐ Qₖ","gamma model"],
  policy:["Policy iteration","Vπ ← Σₐ π(a|s) Qπ(s,a)\nπ′(s) ← argmaxₐ Qπ(s,a)","gamma model pi"]
};
const learningInputs={
  epsilon:["ε   Exploration rate","0.1"],before:["Q(s, ·) before","[0.2,0.4]"],
  alpha:["α   Learning rate","0.1"],gamma:["γ   Discount","0.9"],lambda:["λ   Trace decay","0.8"],
  old:["Q(s, a) before","0.2"],nextQ:["Q(s′, ·) by action","[0.2,0.6]"],pi:["π by action","[0.25,0.75]"],
  nextAction:["Q(s′, a′) for the next action","0.4"],value:["V(s) before","0.2"],next:["V(s′)","0.4"],
  values:["V before, by state","[0.2,0.4]"],traces:["e before, by state","[0.5,0]"],
  index:["Action index, from 0","0"],visits:["N before this visit","2"],tail:["G at next step, optional","0.5"],
  row:["Q(s, ·) before","[0.2,0.4]"],weights:["w before","[0.2,0.3]"],x:["Features x","[1,2]"],xp:["Next features x′","[1,1]"],
  theta:["θ before, one row per action","[[0,0],[0.2,0.1]]"],
  model:["Outcomes by action, each [probability, reward, next V]","[[[1,0,0.4]],[[0.8,1,0],[0.2,0,0.2]]]"]
};
function methodId(name){
  const norm=s=>String(s||"").toLowerCase().replace(/monte carlo/g,"mc").replace(/λ/g,"lambda").replace(/[^a-z0-9]/g,"").replace(/prediction$/,"");
  const key=norm(name);
  if(!key)return undefined;
  const aliases={mc:"first",td:"td",dpvalueiteration:"vi",dppolicyiteration:"policy"};
  return Object.keys(learningMethods).find(id=>norm(learningMethods[id][0])===key)||
    (Object.hasOwn(aliases,key)?aliases[key]:undefined);
}
const parameterNames={"γ":"Discount","α":"Learning rate","ε":"Exploration rate","λ":"Trace decay"};
// "γ=0.8, α=0.1" becomes one cell for each hyperparameter. Decimal commas are kept.
function parameterList(text){
  const items=String(text||"").split(/[;\n]|,(?!\d)/).map(v=>v.trim()).filter(Boolean);
  if(!items.length)return "";
  return `<dl class="hyperparameters" aria-label="Hyperparameters">${items.map(item=>{
    const at=item.indexOf("="),key=at<0?item:item.slice(0,at).trim(),value=at<0?"":item.slice(at+1).trim();
    const name=Object.hasOwn(parameterNames,key)?parameterNames[key]:"";
    return `<div><dt>${name?esc(name)+" <i>"+esc(key)+"</i>":esc(key)}</dt>${value?`<dd>${esc(value)}</dd>`:""}</div>`;
  }).join("")}</dl>`;
}
function parameterField(value=""){
  return `<label>Hyperparameters (optional)<input id="setparameters" maxlength="200" placeholder="γ=0.8, α=0.1, ε=0.1" value="${esc(value)}"></label>`;
}
// Earlier examples kept the hyperparameters at the end of the title.
function upgradeRunTitle(run){
  if(!run||run.parameters!==undefined||typeof run.title!=="string")return;
  const parts=run.title.split(" · ");
  if(parts.length<2||!/^[^\s=,]+=[\d.]+(, [^\s=,]+=[\d.]+)*$/.test(parts.at(-1)))return;
  run.parameters=parts.pop();
  run.title=parts.join(", ");
}
function algorithmField(name=""){
  const id=methodId(name);
  return `<label>Algorithm (optional)<select id="methodChoice"><option value="">None</option>
    ${Object.entries(learningMethods).map(([k,[label]])=>`<option value="${k}" ${k===id?"selected":""}>${label}</option>`).join("")}
    <option value="custom" ${name&&!id?"selected":""}>Other algorithm</option></select>
    <input id="setalgorithm" aria-label="Algorithm name" placeholder="Algorithm name" maxlength="100" ${name&&!id?"":"hidden"} value="${esc(name)}">
    <small id="methodFormula">${esc(learningMethods[id]?.[1]||"")}</small></label>`;
}
function bindAlgorithm(){
  const choice=$("#methodChoice"),input=$("#setalgorithm");
  choice.onchange=()=>{
    const method=learningMethods[choice.value];
    input.hidden=choice.value!=="custom";
    input.value=method?.[0]||"";
    $("#methodFormula").textContent=method?.[1]||"";
    if(!input.hidden)input.focus();
  };
}
function learningNumber(raw){
  const str=String(raw??"").trim().replace(",",".");
  return str&&Number.isFinite(Number(str))?Number(str):null;
}
function learningUpdate(id,data,reward,time){
  const rows=[];
  const fail=msg=>{throw new Error(msg)};
  const check=(ok,msg)=>{if(!ok)fail(msg)};
  const fmt=v=>Array.isArray(v)?"["+v.map(fmt).join(", ")+"]":String(+v.toPrecision(7));
  const add=(name,expr,value)=>{
    check((Array.isArray(value)?value.flat(Infinity):[value]).every(Number.isFinite),"Result outside the numeric range.");
    rows.push([name,expr,fmt(value)]);
    return value;
  };
  const n=k=>{
    const v=learningNumber(data[k]);
    check(v!==null,"Enter "+learningInputs[k][0]+".");
    if(["gamma","lambda"].includes(k))check(v>=0&&v<=1,k+" must be between 0 and 1.");
    if(k==="alpha")check(v>=0,"Use a nonnegative learning rate.");
    return v;
  };
  const json=k=>{try{return JSON.parse(data[k])}catch{fail("Enter "+learningInputs[k][0]+" using brackets.")}};
  const vector=v=>Array.isArray(v)&&v.length&&v.every(Number.isFinite);
  const vec=k=>{const v=json(k);check(vector(v),"Expected a numeric vector for "+k+".");return v};
  const size=(x,y)=>check(x.length===y.length,"Check the vector dimensions.");
  const dot=(x,y)=>{size(x,y);return x.reduce((s,v,i)=>s+v*y[i],0)};
  const probs=p=>check(p.every(v=>v>=0)&&Math.abs(p.reduce((a,b)=>a+b,0)-1)<1e-6,"Probabilities must be nonnegative and sum to 1.");
  const index=x=>{const i=n("index");check(Number.isInteger(i)&&i>=0&&i<x.length,"Index outside the vector.");return i};
  const greedy=q=>add("Greedy actions","argmax "+fmt(q),q.map((_,i)=>i).filter(i=>q[i]===Math.max(...q)));
  const soft=z=>{const m=Math.max(...z),e=z.map(v=>Math.exp(v-m)),sum=e.reduce((a,b)=>a+b,0);return e.map(v=>v/sum)};
  try{
    const g=n("gamma");
    if(id==="vi"||id==="policy"){
      const model=json("model");
      check(Array.isArray(model)&&model.length,"Provide one outcome list per action.");
      const q=model.map((outcomes,i)=>{
        check(Array.isArray(outcomes)&&outcomes.length&&outcomes.every(v=>vector(v)&&v.length===3),"Use [probability, reward, next V] for each outcome.");
        probs(outcomes.map(v=>v[0]));
        return add("Q, action "+i,outcomes.map(([p,r,v])=>p+" × ("+r+" + "+g+" × "+v+")").join(" + "),outcomes.reduce((s,[p,r,v])=>s+p*(r+g*v),0));
      });
      if(id==="vi")add("New V","max "+fmt(q),Math.max(...q));
      else {const p=vec("pi");probs(p);add("Policy evaluation",fmt(p)+" · "+fmt(q),dot(p,q))}
      greedy(q);
      return {rows};
    }
    let before,chosen;
    if(["q","sarsa","expected"].includes(id)&&data.before){
      before=vec("before");
      chosen=index(before);
      const epsilon=n("epsilon");
      check(epsilon>=0&&epsilon<=1,"ε must be between 0 and 1.");
      const best=greedy(before);
      const p=add("ε-greedy policy","ε / "+before.length+" + (1 − ε) / "+best.length+" for greedy actions",
        before.map((_,j)=>epsilon/before.length+(best.includes(j)?(1-epsilon)/best.length:0)));
      add("Action probability","π("+chosen+" | s)",p[chosen]);
      data={...data,old:String(before[chosen])};
    }
    const r=learningNumber(reward);
    check(r!==null,"Enter a numeric total reward above.");
    const mc=learningMethods[id][2].includes("tail");
    let target;
    if(mc){
      const tail=data.terminal||g===0?0:n("tail");
      target=add("Return G",r+" + "+g+" × "+tail,r+g*tail);
      if(["first","every","es"].includes(id)){
        if(id!=="every"&&data.repeat)return {rows,message:"Repeated visit. No update for this state"+(id==="es"?"–action pair.":".")};
        const visits=n("visits");
        check(Number.isInteger(visits)&&visits>=0,"Use a nonnegative visit count.");
        const q=id==="es"?vec("row"):null,i=q?index(q):0,old=q?q[i]:n("value");
        add("Visit count",visits+" + 1",visits+1);
        const updated=add(q?"New Q":"New V",old+" + ("+fmt(target)+" − "+old+") / "+(visits+1),old+(target-old)/(visits+1));
        if(q){q[i]=updated;greedy(q)}
        return {rows};
      }
    }
    const alpha=n("alpha");
    if(id==="reinforce"){
      const theta=json("theta"),x=vec("x");
      check(Array.isArray(theta)&&theta.length&&theta.every(vector),"Enter a numeric matrix θ.");
      const i=index(theta),logits=add("Preferences","θ × "+fmt(x),theta.map(w=>dot(w,x)));
      const p=add("π before","softmax "+fmt(logits),soft(logits));
      const grad=add("∇ log π","(1ₐ − π) × "+fmt(x),p.map((v,j)=>x.map(f=>((i===j?1:0)-v)*f)));
      const scale=add("Update scale",alpha+" × "+g+"^"+time+" × "+fmt(target),alpha*g**time*target);
      const after=add("θ after",fmt(theta)+" + "+fmt(scale)+" × ∇ log π",theta.map((w,j)=>w.map((v,k)=>v+scale*grad[j][k])));
      add("π after","softmax(θ′x)",soft(after.map(w=>dot(w,x))));
      return {rows};
    }
    const linear=["gmc","sgtd","sgs"].includes(id),w=linear?vec("weights"):null,x=linear?vec("x"):null;
    const values=id==="trace"?vec("values"):null,i=values?index(values):0;
    const old=linear?add("Prediction",fmt(w)+" · "+fmt(x),dot(w,x)):values?values[i]:n(id==="td"?"value":"old");
    if(!mc){
      let next=0;
      if(!data.terminal&&g!==0){
        if(id==="q"){const q=vec("nextQ");next=add("Best next Q","max "+fmt(q),Math.max(...q))}
        else if(id==="expected"){const q=vec("nextQ"),p=vec("pi");probs(p);next=add("Expected Q",fmt(p)+" · "+fmt(q),dot(p,q))}
        else if(linear){const xp=vec("xp");next=add("Next prediction",fmt(w)+" · "+fmt(xp),dot(w,xp))}
        else next=n(id==="sarsa"?"nextAction":"next");
      }
      target=add("Target",r+" + "+g+" × "+fmt(next),r+g*next);
    }
    const delta=add("Error δ",fmt(target)+" − "+fmt(old),target-old);
    if(values){
      const e=vec("traces"),lambda=n("lambda");size(values,e);
      const traces=add("Traces",g+" × "+lambda+" × "+fmt(e)+" + 1ₛ"+i,e.map((v,j)=>g*lambda*v+(i===j?1:0)));
      values.forEach((v,j)=>{if(traces[j])add("V("+j+")",v+" + "+alpha+" × "+fmt(delta)+" × "+fmt(traces[j]),v+alpha*delta*traces[j])});
    }else if(linear)add("New weights",fmt(w)+" + "+alpha+" × "+fmt(delta)+" × "+fmt(x),w.map((v,j)=>v+alpha*delta*x[j]));
    else {
      const updated=add(id==="td"?"New V":"New Q",old+" + "+alpha+" × "+fmt(delta),old+alpha*delta);
      if(before){before[chosen]=updated;add("Q after","Update action "+chosen,before)}
    }
    return {rows};
  }catch(err){return {rows,message:err.message}}
}
function learningTerminal(frame){
  return Object.entries(frame?.values||{}).some(([key,value])=>key.startsWith('["done","terminated",')&&/^(true|1)$/i.test(value.trim()));
}
function learningResult(run,t,sheet,reward){
  if(!sheet||!t||sheet.id!==methodId(run.algorithm)||!Object.hasOwn(learningMethods,sheet.id))return {rows:[]};
  const data={...sheet},g=learningNumber(data.gamma);
  const moves=stepTable(run).moves;
  if(learningMethods[data.id][2].includes("tail")&&!data.terminal&&!data.tail&&g!==null){
    let tail=0;
    for(let j=t;j<moves.length;j++){
      const r=learningNumber(moves[j][2]);
      if(r===null)break;
      tail+=g**(j-t)*r;
      const frame=runFrame(run,j+1);
      if(frame.learning?.terminal??learningTerminal(frame)){data.tail=String(tail);break}
    }
    if(!data.tail&&g!==0)return {rows:[],message:"Record rewards through a terminal step or enter the next return G."};
  }
  return learningUpdate(data.id,data,reward??moves[t-1]?.[2],recordedStep(run,t)-1);
}
function learningRows(run,t){
  return learningResult(run,t,runFrame(run,t).learning).rows;
}
function learningGuide(run,t){
  const id=methodId(run.algorithm);
  if(!id||!t)return "";
  const [name,formula,keys]=learningMethods[id],frame=runFrame(run,t);
  const existing=frame.learning?.id===id?frame.learning:{};
  const previous=runFrame(run,t-1).learning;
  const dp=["vi","policy"].includes(id);
  const fieldFor=k=>{
    const [label,hint]=learningInputs[k];
    const value=existing[k]??(["alpha","gamma","lambda"].includes(k)&&previous?.id===id?previous[k]:"");
    return `<label class="learn-${k}">${id==="trace"&&k==="index"?"State index, from 0":label}
    <input data-learn="${k}" autocomplete="off" placeholder="e.g. ${esc(hint)}" value="${esc(value||"")}"></label>`;
  };
  const inputs=keys.split(" ").map(fieldFor).join("");
  const choice=["q","sarsa","expected"].includes(id)?`<details class="learnPolicy" ${existing.before?"open":""}>
    <summary>ε-greedy action selection</summary>
    <p>Enter the action values in index order. The selected entry supplies Q(s, a). Ties share the greedy probability equally.</p>
    <div class="learningFields">${["before","index","epsilon"].map(fieldFor).join("")}</div></details>`:"";
  const terminal=existing.terminal??learningTerminal(frame);
  return `<details class="learningGuide" open><summary>${name} <small>Optional calculation</small></summary>
    <div class="learningBody"><div class="learningFormula">${formula}</div>
    ${keys.includes("tail")?"<p>Gₜ = rₜ₊₁ + γ Gₜ₊₁. Leave the next return blank to use recorded rewards up to termination.</p>":""}
    ${dp?"<p>One Bellman backup for a state. Enter all actions in order. Use zero next value for terminal outcomes.</p>":
    `<label class="learnCheck"><input data-learn="terminal" type="checkbox" ${terminal?"checked":""}>Terminal transition</label>`}
    ${["first","es"].includes(id)?`<label class="learnCheck"><input data-learn="repeat" type="checkbox" ${existing.repeat?"checked":""}>Already visited this ${id==="es"?"state–action pair":"state"} in this episode</label>`:""}
    ${choice}<div class="learningFields">${inputs}</div>
    <div class="learningWork" aria-live="polite"></div></div></details>`;
}
function readLearning(){
  if(!$(".learningGuide"))return;
  const data={id:methodId(ep().run.algorithm)};
  for(const field of $$("[data-learn]"))data[field.dataset.learn]=field.type==="checkbox"?field.checked:field.value.trim();
  return data;
}
function bindLearning(run,t,fields){
  const guide=$(".learningGuide");
  if(!guide)return;
  const done=fields.findIndex(v=>v.group==="done"&&v.name==="terminated");
  const terminal=guide.querySelector('[data-learn="terminal"]');
  const update=event=>{
    if(terminal&&event?.target.id==="actual"+done)terminal.checked=/^(true|1)$/i.test(event.target.value.trim());
    const data=readLearning();
    for(const key of ["next","nextQ","nextAction","xp","tail","pi"]){
      const label=guide.querySelector(".learn-"+key);
      if(label)label.hidden=!!data.terminal;
    }
    const old=guide.querySelector(".learn-old");
    if(old)old.hidden=!!data.before;
    const result=learningResult(run,t,data,$("#stepValue2").value);
    guide.querySelector(".learningWork").innerHTML=result.rows.map(([label,expr,value])=>
      `<div><b>${esc(label)}</b><code>${esc(expr)}</code><strong>= ${esc(value)}</strong></div>`).join("")+
      (result.message?`<small>${esc(result.message)}</small>`:"");
  };
  const indexField=guide.querySelector('[data-learn="index"]');
  if(indexField&&methodId(run.algorithm)!=="trace"){
    const action=$("#stepValue0");
    let manual=!!indexField.value;
    const sync=()=>{
      if(!manual)indexField.value=action.value.trim().match(/^(\d+)(?:\s|$)/)?.[1]||"";
    };
    indexField.addEventListener("input",()=>{manual=true});
    action.addEventListener("input",sync);
    sync();
  }
  $("#editorForm").addEventListener("input",update);
  update();
}
