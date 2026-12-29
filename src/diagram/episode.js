const legendItems = [
  ["s", "State", stateGreen],
  ["o", "Observation", green],
  ["π", "Policy", black],
  ["a", "Action", yellow],
  ["R", "Reward", red],
  ["T", "Terminated", red],
  ["tr", "Truncated", red],
  ["i", "Info", red],
];
const legendPaths=[[blue,"Environment outputs"],[green,"Observation to policy"],[red,"Reward, flags and info"],[black,"Policy at the next step"]];
function episodeLegend(){
  const symbols=legendItems.map(([symbol,label,color])=>
    `<span><i style="--symbol:${color}">${symbol}</i>${label}</span>`).join("");
  const paths=legendPaths.map(([color,label])=>
    `<span><svg aria-hidden="true" viewBox="0 0 42 14">${link([[1,7],[41,7]],color,true,color===black)}</svg>${label}</span>`).join("");
  return `<div class="legendTop"><b>Legend</b><div class="legendSymbols">${symbols}</div>
    ${btn("Info","Notes","episodeNotes()",true,"outline")}</div>
    <div class="legendPaths">${paths}</div>`;
}
function timeline(count, preview = false, recording = null, exportKey = false) {
  const ids = recording?.ids ?? (
    count > 6
      ? [0, 1, 2, null, count - 2, count - 1, count]
      : Array.from({ length: count + 1 }, (_, i) => i));
  const pitch = 214,
    w = pitch * ids.length + 40,
    cols = w >= 1340 ? 8 : w >= 680 ? 4 : 2,
    keyWidth=w-32, pathsPerRow=cols===8?4:cols===4?2:1,
    keyHeight=56+51*(8/cols)+40*(4/pathsPerRow),
    observationSpace=30,
    h=observationSpace+(exportKey?482+keyHeight:462);
  let html = rect(9, 186, w - 18, 86, purple, "#f8f6ff", 24, 2.5);
  const connector=(i,id,points,col)=>preview?link(points,col):flowArrow(i,id,points,col,true,false);
  // One decision appears below its observation and above the following action.
  // Both dashed shafts are 41 units long, with the head only at the receiving end.
  function continuation(x,step,incoming){
    const points=incoming?[[x,11],[x,60]]:[[x,403],[x,444]];
    const line=link(points,black,incoming,true);
    if(preview)return line;
    return arrowHit(step,"incoming",line+
      `<polyline class="arrowTouch" points="${points.join(" ")}" stroke="transparent" stroke-width="16" pointer-events="stroke" fill="none"/>`);
  }
  function stateMarker(x,i){
    return hit("state:"+i,"State s"+sub(i),
      `<circle class="target" cx="${x+106}" cy="229" r="24" fill="${stateFill}" stroke="${stateBorder}" stroke-width="2"/>`+
      textAt(x+106,235,"s"+sub(i),stateGreen,19,550,true));
  }
  for (const [j, i] of ids.entries()) {
    const x = 20+(j+0.5)*pitch-30.5+(i===null?-1:0);
    if (i === null) {
      // The collapsed interval still has an incoming and an outgoing policy.
      const first=ids[j-1]+1, last=ids[j+1]-1;
      const span=(lo,hi)=>lo===hi?sub(lo):sub(lo)+"–"+sub(hi);
      const inputs=span(first-1,last-1), outputs=span(first,last);
      html+=continuation(x,first,true)+pi(x,80,first-1)+
        connector(first,"action",[[x,102],[x,126]],black)+
        connector(first,"control",[[x,158],[x,207]],yellow)+
        pi(x,383,last)+continuation(x,last+1,false);
      for(const sign of [-1,1]){
        const u=x+sign*50;
        html+=connector(last,sign<0?"observation":"outputs",[[x,251],[x,289],[u,289],[u,316]],blue)+
          (sign>0&&ep().display.feedbackMode==="inference"?"":connector(last,sign<0?"policyInput":"feedback",[[u,357],[u,383],[x+sign*20,383]],sign<0?green:red));
      }
      html += hit(
        "jump:"+first,
        "Choose a step",
        `<path d="M${x-79} 229h14 M${x+79} 229h-14" stroke="${blue}" stroke-width="3.5" stroke-dasharray="5 4"/>` +
          rect(x - 62, 208, 124, 42, blue, "white", 21) +
          textAt(x,235,first===last?"Step "+first:first+" – "+last,blue,16,650)+
          textAt(x,-3,"o"+inputs,green,22,650,true)+
          textAt(x,148,"a"+inputs,yellow,23,550,true)+
          textAt(x-50,342,"o"+outputs,green,21,550,true)+
          textAt(x+50,342,"(R, T, tr, i)"+outputs,red,16,500,true),
      )+stateMarker(x,last);
      continue;
    }
    const a = sub(i), b = sub(i-1);
    if(recording)html+=`<g class="recordedStep" data-record="${i}">`;
    html += hit(
      "scene:" + i,
      i ? "Open step " + i : "Open reset",
      `<path class="target" d="M${x - 68} 220h114v-10l26 19-26 19v-10h-114Z" fill="${blue}" stroke="${blue}" stroke-width="3" stroke-linejoin="round"/>` +
        textAt(x - 11, 234, i ? "Step " + i : "Reset", "white", 15, 650),
    );
    html+=stateMarker(x,i);
    if (i) {
      html +=
        hit(
          "obs:" + (i - 1),
          "Observation " + (i - 1),
          textAt(x,-3,"o"+b,green,22,650,true),
        ) +
        continuation(x,i,true) +
        pi(x, 80, i - 1) +
        connector(i,"action",[[x,102],[x,126]],black) +
        hit(
          "action:" + i,
          "Action " + (i - 1),
          textAt(x,148,"a"+b,yellow,23,550,true),
        ) +
        connector(i,"control",[[x,158],[x,218]],yellow);
    }
    for (const sign of [-1, 1]) {
      const u = x + sign * 50;
      html += connector(i,sign<0?"observation":"outputs",
        [
          [x, 240],
          [x, 289],
          [u, 289],
          [u, 316],
        ],
        blue,
      );
      if(sign>0&&ep().display.feedbackMode==="inference")continue;
      html += connector(i,sign<0?"policyInput":"feedback",
        [
          [u, 357],
          [u, 383],
          [x + sign * 20, 383],
        ],
        sign < 0 ? green : red,
      );
    }
    html +=
      hit(
        "obs:" + i,
        "Edit observation",
        textAt(x-50,342,"o"+a,green,21,550,true),
      ) +
      hit(
        i ? "reward:" + i : "resetInfo:0",
        i ? "Edit reward" : "Reset info",
          textAt(x + 50, 342, i ? "(R, T, tr, i)" + a : "i₀", red, 17, 500, true),
      ) +
      pi(x,383,i) + (i===count && (!recording||count>0)
        ? hit("scene:"+i,"Open last step",textAt(x,433,recording?"Episode end":"Episode limit",black,16,600))
        : continuation(x,i+1,false));
    if(recording)html+="</g>";
  }
  html=`<g transform="translate(0 ${observationSpace})">${html}</g>`;
  if (exportKey) {
    const diagram=html;
    const inset=36,slot=(w-2*inset)/cols;
    const divider=46+51*(8/cols);
    html='<g class="episodeKey">'+rect(16,8,keyWidth,keyHeight,"#dbe4f3","white",18,1.5)+
      textAt(inset,39,"Legend","#162942",20,700,false,"start")+
      textAt(w-inset,38,"0 = Reset     /     t = step index","#526783",15,500,false,"end");
    legendItems.forEach(([symbol,label,color],index)=>{
      const x=inset+(index%cols)*slot, y=70+51*Math.floor(index/cols);
      const solid=symbol==="π"||symbol==="o";
      const ink=color===yellow?"#915000":color;
      html+=`<rect x="${x}" y="${y-17}" width="36" height="34" rx="10" fill="${symbol==="s"?stateFill:color}" fill-opacity="${solid||symbol==="s"?1:0.1}"/>`+
        textAt(x+18,y+6,symbol,solid?"white":ink,20,650,true)+
        textAt(x+46,y+5,label,"#253b59",16,600,false,"start");
    });
    html+=`<path d="M${inset} ${divider}H${w-inset}" stroke="#dbe4f3"/>`;
    legendPaths.forEach(([stroke,label],index)=>{
        const x=inset+(index%pathsPerRow)*(w-2*inset)/pathsPerRow;
        const y=divider+27+40*Math.floor(index/pathsPerRow);
        html+=link([[x,y],[x+40,y]],stroke,true,stroke===black)+
          textAt(x+52,y+5,label,"#34496a",16,500,false,"start");
      });
    html += `</g><g transform="translate(0 ${keyHeight+20})">${diagram}</g>`;
  }
  return { w, h, html };
}
