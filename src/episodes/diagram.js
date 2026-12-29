let runResize;
let showRecordedValues=true;
// Keep the stored variable ID stable when the observation is a named return value.
function observationName(name,t){
  if(name&&!/^(obs|observation)$/i.test(name))return name;
  const block=recordedBlock("obs",t);
  const result=block.implementation?.result?.trim();
  if(block.rows.length<=1&&result&&/^[\w.]+$/.test(result))return result.replace(/^self\./,"");
  return name;
}
// Lay out the visible transitions before drawing any arrows.
function recordedDiagram(run,moves,states,active,width){
  const count=moves.length,number=i=>recordedStep(run,i);
  const font=15,line=22;
  ink.font="600 "+font+"px Inter,Arial,sans-serif";
  const measure=s=>ink.measureText(s).width;
  function lane(i){
    const step=number(i),frame=runFrame(run,i),fields=frameFields(step);
    const bound=signalBindings(run,frame,fields);
    const [action,,reward]=moves[i-1]||[];
    const primary={action,reward,state:states[i],obs:frame.obs};
    function rows(group,fallback){
      const out=[];
      const vars=fields.filter(v=>v.group===group);
      const labels=new Set();
      function add(name,value,description){
        const label=group==="obs"?observationName(name,step):group==="done"?({terminated:"T",truncated:"tr"})[name]||name:name;
        const val=group==="done"?({true:"1",false:"0"})[String(value).toLowerCase()]??value:value;
        const assigned=typeof val==="string"&&/^[^=]{1,24}\s=\s/.test(val);
        out.push({group,text:assigned?val:label+" = "+(val||"—"),description});
      }
      if(!bound[group]&&primary[group])add(fallback,primary[group]);
      for(const v of vars){
        const value=frame.values?.[v.id]||(bound[group]===v?primary[group]:"");
        if(!value&&group!=="obs"&&group!=="action"&&group!=="state")continue;
        const short=v.name.length>14&&v.symbol&&v.symbol.length<v.name.length?v.symbol:v.name;
        let name=short||fallback,n=2;
        while(labels.has(name))name=(v.name||fallback)+" "+n++;
        labels.add(name);
        add(name,value,[v.name,v.desc].filter(Boolean).join(" — "));
      }
      if(!out.length&&fallback)add(fallback,"");
      return out;
    }
    const info=rows(i?"info":"resetInfo","");
    return {i,step,obs:rows("obs","obs"),action:i?rows("action","action"):[],state:rows("state","state"),
      feedback:i?[...rows("reward","R"),...rows("done",""),...info]:info.length?info:rows("resetInfo","info")};
  }
  const cache=new Map();
  function get(i){if(!cache.has(i))cache.set(i,lane(i));return cache.get(i)}
  let length=Math.min(count+1,5,Math.max(1,Math.floor((width-70)/275)));
  let lanes,pitch;
  while(true){
    const start=Math.min(Math.max(0,active-Math.floor(length/2)),count-length+1);
    lanes=Array.from({length},(_,j)=>get(start+j));
    let needed=275;
    for(const l of lanes){
      l.input=l.i?(number(l.i-1)===l.step-1?get(l.i-1).obs:[{text:"obs = —",group:"obs"}]):[];
      for(const item of [...l.obs,...l.feedback,...l.state])needed=Math.max(needed,(measure(item.text)+26)/.42);
    }
    pitch=Math.min(450,(width-24)/(length+.22));
    if(length===1||pitch>=Math.min(400,needed))break;
    length--;
  }
  pitch=Math.max(240,pitch);
  const w=Math.ceil(pitch*(length+.22)+24);
  function stack(items,limit){
    const lines=[];
    for(const item of items){
      let part="";
      for(const token of item.text.split(/(\s+|,)/)){
        if(!part&&!token.trim())continue;
        if(part&&measure(part+token)>limit){
          lines.push({...item,str:part.trim()});part="";
        }
        for(const c of token){
          if(measure(part+c)>limit){lines.push({...item,str:part.trim()});part=""}
          part+=c;
        }
      }
      if(part.trim())lines.push({...item,str:part.trim()});
    }
    return lines;
  }
  const dims={input:.85,action:.85,state:.42,obs:.42,feedback:.42};
  const heights={};
  for(const [key,fraction] of Object.entries(dims)){
    for(const l of lanes)l[key+"Lines"]=stack(l[key],pitch*fraction-12);
    heights[key]=line*Math.max(...lanes.map(l=>l[key+"Lines"].length));
  }
  const policyY=heights.input+61,actY=policyY+58+heights.action/2;
  const bandH=Math.max(80,heights.state+40),mid=actY+heights.action/2+33+bandH/2;
  const bandEnd=mid+bandH/2,split=bandEnd+19;
  const outputH=Math.max(heights.obs,heights.feedback),outputY=split+38+outputH/2;
  const bottom=outputY+outputH/2+41,h=bottom+72;
  let html=rect(6,mid-bandH/2,w-12,bandH,purple,"#f8f6ff",22,2.4);
  function draw(rows,x,y,color,id){
    return rows.map(({str,description,group},j)=>hit(group+":"+id,description||str,
      textAt(x,y+(j-(rows.length-1)/2)*line+5,str,color,font,600))).join("");
  }
  for(const [j,l] of lanes.entries()){
    const x=12+pitch*(j+.47),stateX=x+.49*pitch,dx=pitch*.235;
    html+=`<g class="recordedStep" data-record="${l.step}">`;
    if(l.i){
      html+=draw(l.inputLines,x,heights.input/2+5,green,l.step-1)+
        link([[x,heights.input+12],[x,policyY-19]],black,true,true)+pi(x,policyY,l.step-1)+
        link([[x,policyY+19],[x,actY-heights.action/2-5]],black)+
        draw(l.actionLines,x,actY,"#995600",l.step)+
        link([[x,actY+heights.action/2+5],[x,mid-10]],yellow);
    }
    const a=Math.min(74,.225*pitch);
    html+=hit("scene:"+l.step,"Select "+(l.i?"step "+l.step:"reset"),
      `<path d="M${x-a} ${mid-10}h${2*a-23}v-10l23 20-23 20v-10h${23-2*a}Z" fill="${blue}" stroke="${blue}" stroke-width="2" stroke-linejoin="round"/>`+
      textAt(x-8,mid+5,l.i?"Step "+l.step:"Reset","white",15,650));
    const sw=Math.min(.44*pitch,Math.max(86,...l.stateLines.map(r=>measure(r.str)+24)));
    const sh=l.stateLines.length*line+16;
    html+=hit("state:"+l.step,"Edit state",rect(stateX-sw/2,mid-sh/2,sw,sh,stateBorder,stateFill,18,1.7))+
      draw(l.stateLines,stateX,mid,stateGreen,l.step);
    for(const sign of [-1,1]){
      const u=x+sign*dx,rows=sign<0?l.obsLines:l.feedbackLines,col=sign<0?green:red;
      const half=rows.length*line/2;
      html+=link([[x,mid+10],[x,split],[u,split],[u,outputY-half-6]],blue)+
        draw(rows,u,outputY,col,l.step)+
        (sign>0&&ep().display.feedbackMode==="inference"?"":link([[u,outputY+half+6],[u,bottom],[x+sign*20,bottom]],col));
    }
    html+=pi(x,bottom,l.step)+(l.i===count&&count
      ?hit("scene:"+l.step,"Last step",textAt(x,bottom+46,"Episode end",black,15,600))
      :link([[x,bottom+19],[x,bottom+60]],black,false,true));
    html+="</g>";
  }
  return {w,h,html};
}
function mountRecordedEpisode(run,moves,states,select){
  const host=$("#numericDiagram");
  host.tabIndex=-1;
  const count=moves.length;
  const number=index=>recordedStep(run,index);
  host.innerHTML=`<div class="traceControls"><div class="runHeading"><h2>Episode diagram</h2>
    <div class="traceNav"><button aria-label="First frame" data-to="first">⇤</button><button aria-label="Previous frame" data-to="prev">←</button>
    <span class="frameLabel"></span><input aria-label="Recorded step, zero for reset" title="Enter a recorded step, or 0 for Reset" type="number" inputmode="numeric" min="0" max="${number(count)}" required>
    <button aria-label="Next frame" data-to="next">→</button><button aria-label="Last frame" data-to="last">⇥</button></div>
    <label class="showRecorded"><input type="checkbox" id="showRecorded" ${showRecordedValues?"checked":""}>Show values</label></div>
    </div><div class="traceGraph"></div><small class="traceHint"></small>`;
  const graph=host.querySelector(".traceGraph"),picker=host.querySelector(".traceNav input");
  let active=0,lastWidth=0;
  const slots=()=>Math.max(1,Math.min(5,Math.floor(host.clientWidth/248)));
  picker.onfocus=()=>picker.select();
  picker.onkeydown=e=>{
    if(e.key==="Escape"){picker.value=number(active);picker.blur()}
    if(e.key!=="Enter")return;
    e.preventDefault();
    const n=picker.valueAsNumber;
    picker.setCustomValidity(n>0&&n<number(1)?"First recorded step: "+number(1):"");
    if(picker.reportValidity())select(n?n-number(1)+1:0);
  };
  picker.oninput=()=>picker.setCustomValidity("");
  picker.onblur=()=>{picker.value=number(active);picker.setCustomValidity("")};
  host.onkeydown=e=>{
    if(e.target.matches("input,select")||e.altKey||e.ctrlKey||e.metaKey)return;
    const dest={ArrowLeft:active-1,ArrowRight:active+1,Home:0,End:count}[e.key];
    if(dest===undefined)return;
    e.preventDefault();
    if(dest>=0&&dest<=count){
      select(dest);
      host.focus({preventScroll:true});
    }
  };
  function paint(keepWindow=false){
    lastWidth=graph.clientWidth;
    picker.value=number(active);
    host.querySelector(".frameLabel").textContent=active?"Step":"Reset";
    for(const button of host.querySelectorAll("[data-to]")){
      const dest={first:0,prev:active-1,next:active+1,last:count}[button.dataset.to];
      button.disabled=dest<0||dest>count||dest===active;
      button.onclick=()=>select(dest);
    }
    if(keepWindow)return;
    let drawing;
    if(showRecordedValues)drawing=recordedDiagram(run,moves,states,active,lastWidth);
    else{
      const length=Math.min(slots(),count+1);
      const start=Math.min(Math.max(0,active-Math.floor(length/2)),count-length+1);
      const ids=Array.from({length},(_,j)=>number(start+j));
      drawing=timeline(number(count),true,{ids});
    }
    graph.innerHTML=`<svg viewBox="0 0 ${drawing.w} ${drawing.h}" style="max-width:${drawing.w}px" aria-label="Recorded episode">${drawing.html}</svg>`;
    for(const target of graph.querySelectorAll("[data-go]")){
      const label="Select "+(Number(target.closest("[data-record]").dataset.record)?"step "+target.closest("[data-record]").dataset.record:"reset");
      target.setAttribute("aria-label",label+" "+(target.querySelector("text")?.textContent||""));
      const tip=target.querySelector("title");
      if(tip&&/^(Edit|Open) /.test(tip.textContent))tip.textContent=label;
    }
    host.querySelector(".traceHint").textContent=(number(1)>1?"Steps 1–"+(number(1)-1)+" were not recorded. ":"")+"Select a step or value to highlight its timeline row. Use the pencil in Episode timeline to edit.";
  }
  graph.onkeydown=e=>{
    if(["Enter"," "].includes(e.key)&&e.target.closest("[data-go]")){
      e.preventDefault();e.target.closest("[data-go]").dispatchEvent(new MouseEvent("click",{bubbles:true}));
    }
    if(e.key==="Escape")select(active,null);
  };
  graph.onclick=e=>{
    const column=e.target.closest("[data-record]");
    if(!column)return;
    const step=Number(column.dataset.record),idx=step?step-number(1)+1:0;
    const top=graph.getBoundingClientRect().top;
    select(idx,true);
    $("#examplePage").scrollTop+=graph.getBoundingClientRect().top-top;
  };
  $("#showRecorded").onchange=e=>{showRecordedValues=e.target.checked;paint()};
  const observer=new ResizeObserver(()=>{
    if(!host.isConnected){observer.disconnect();return}
    if(lastWidth!==graph.clientWidth)paint();
  });
  observer.observe(host);
  return (index,keepWindow)=>{active=index;paint(keepWindow)};
}
