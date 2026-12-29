// Keep generated labels dynamic until a user explicitly replaces one.
function arrowInfo(i,id){
  const settings=ep().display, discrete=settings.kind==="integer";
  const a=sub(i), b=sub(i-1), from=i?"Step":"Reset";
  const shape=(key,index)=>{
    if(discrete)return "  (integer)";
    const d=dimension(field(key,index));
    return d?"  [B, "+d+"]":"";
  };
  const last=i===ep().steps;
  const routes={
    incoming:["Observation → Policy","Observation  o"+b+shape("obs",i-1)],
    action:["Policy → Action",(discrete?"Direction  a":"Action vector  a")+b+shape("action",i)],
    control:["Action → Step",settings.control||"Control input"],
    before:["Current state → Step",settings.stepState||"State before simulation"],
    after:[from+" → State",settings[i?"stepState":"resetState"]||"State after "+from.toLowerCase()],
    observation:[from+" → Observation","Policy observation  o"+a+shape("obs",i)],
    outputs:[from+(i?" → Reward, termination and info":" → Info"),i?(discrete?"Reward, two Boolean flags and info":"Reward [B], terminated [B], truncated [B], info (dict)"):"Reset info (dict)"],
    policyInput:["Observation → "+(last?"Episode end":"Policy"),(last?"Final observation  o":"Policy input  o")+a+shape("obs",i)],
    feedback:[(i?"Reward":"Info")+" → "+(last?"Episode end":"Policy"),i?(discrete?"Reward  R"+a+"  (scalar)":"Learning feedback  R"+a+" [B]"):"Reset info (dict)"]
  };
  const input=id.startsWith("input")?diagramLayout().items[Number(id.slice(5))]:null;
  const [name,base]=input?[input.title+" → "+from,input.arrow]:routes[id];
  const key=(i?"stepArrow_":"resetArrow_")+id;
  return {name,base,key,input,value:input?input.arrow:settings[key]??base};
}
function editArrow(i,id){
  const {name,key,input,value}=arrowInfo(i,id);
  const multi=!!input||id==="before"||id==="after";
  modal(name,`<div class="arrowEditor"><p>${i?"Applies to all steps.":"Applies to Reset only."} ${scene<0?"Shown in the detailed diagram and on hover.":""}</p>
    ${setting("Arrow","Arrow label",value,multi,multi?160:60)}
    <small>Leave blank to hide the label.</small></div>`+
    actions(input?"":'<button type="button" class="outline" id="autoArrow">Use automatic label</button>',"Save label"),()=>{
      const next=$("#setArrow").value.trim();
      if(next!==value){
        snapshot();
        if(input)input.arrow=next;
        else ep().display[key]=next;
      }
      dlg.close();showScene(scene,true);
    });
  if(!input)$("#autoArrow").onclick=()=>{
    if(Object.hasOwn(ep().display,key)){snapshot();delete ep().display[key]}
    dlg.close();showScene(scene,true);
  };
  $("#setArrow").focus();$("#setArrow").select();
}
function arrowHit(i,id,svg){
  const {name,value}=arrowInfo(i,id);
  return hit("arrow:"+i+":"+id,"Edit arrow label: "+name+(value?" — "+value:""),svg);
}
function flowArrow(i,id,points,color,head=true,large=true){
  return arrowHit(i,id,link(points,color,head,false,large)+
    `<polyline class="arrowTouch" points="${points.join(" ")}" stroke="transparent" stroke-width="${large?32:12}" pointer-events="stroke" fill="none"/>`);
}
function detail(i) {
  const arrow=(id,points,color,head=true)=>flowArrow(i,id,points,color,head);
  function caption(id,x,y,col,align="middle"){
    const value=arrowInfo(i,id).value;
    ink.font="600 20px Inter,Arial";
    const max=["policyInput","feedback"].includes(id)?395:["outputs","observation"].includes(id)?650:1000;
    const label=textAt(x,y,value,col,20,600,false,align);
    return arrowHit(i,id,ink.measureText(value).width>max?
      label.replace("<text ",`<text textLength="${max}" lengthAdjust="spacingAndGlyphs" `):label);
  }
  const a=sub(i), b=sub(i-1);
  const settings=ep().display;
  const discrete=settings.kind==="integer";
  const layout=diagramLayout();
  function extent(width, keys) {
    return Math.max(
      width,
      ...keys.map((k) => {
        const st = layout.styles[k];
        return st
          ? (width * st.width) / 100 + (st.align === "center" ? 0 : 176)
          : width;
      }),
    );
  }
  const column = extent(720, [
      "state",
      "before",
      "simulator",
      "transition",
      ...layout.items.filter((v) => !v.hidden).map((v) => v.id),
    ]),
    gap = 390,
    outputGap = 105,
    margin = 56;
  const w = 2 * margin + 3 * column + 2 * gap,
    c = w / 2;
  const midX = c - column / 2,
    rightX = w - margin - column;
  let html = "",
    top = 28;
  if (i) {
    const policy = policyPanel(i - 1);
    const action = panel("action", i, "Action  a" + b, 1240, "yellow");
    const py = 88,
      ay = py + policy.h + 72;
    top = ay + action.h + 72;
    html +=
      caption("incoming",c,py-56,green)+
      arrow("incoming",[[c,py-42],[c,py+policy.space]],green)+
      policy.draw(c-policy.w/2,py)+
      arrow("action",[[c,py+policy.h],[c,ay+action.space]],black)+
      caption("action",c+24,ay-30,black,"start")+
      action.draw(c-action.w/2,ay)+
      caption("control",c+24,top-28,"#985000","start")+
      arrow("control",[[c,ay+action.h],[c,top]],yellow,false);
  }
  const left = layout.items
    .map((item, index) => ({ ...item, index }))
    .filter((v) => !v.hidden)
    .map((v) => panel(v.node ? "params" : v.id, 0, v.title, 720, "grey", v));
  if (i) left.unshift(panel("state", i - 1, "State  s" + b, 720, "state"));
  const mid = i
    ? panel("transition", i, "Step", 720, "blue")
    : panel("simulator", 0, "Reset", 720, "blue");
  const right = panel("state", i, "State  s" + a, 720, "state");
  const stackHeight = (items, spacing) =>
    items.reduce(
      (height, p) => height + p.h + spacing,
      items.length ? -spacing : 0,
    );
  const outside = left.findIndex((p) => p.input && !p.input.inside);
  const split = outside > 0;

  const mx = c - mid.w / 2,
    tx = rightX + (column - right.w) / 2;
  for (const p of left) {
    if (!p.input) continue;
    p.caption = lines(p.input.arrow, 276, 18).filter(Boolean);
    p.inset = Math.max(0, p.caption.length * 25 + 12 - (p.h - p.space) / 2);
    p.h += 2 * p.inset;
  }
  const inputHeight = stackHeight(left, 32) + (split ? 80 : 0);
  function stateCaption(id,x,y,title,color) {
    const parts=lines(arrowInfo(i,id).value,320,18).filter(Boolean);
    return arrowHit(i,id,textAt(x,y-16-30*parts.length,title,color,21,700)+
      parts.map((v,j)=>textAt(x,y-16-30*(parts.length-1-j),v,black,18,500)).join(""));
  }
  const height = Math.max(mid.h, inputHeight, right.h, 172) + 176,
    cy = top + height / 2,
    bottom = top + height;
  let ly = cy - inputHeight / 2;
  const boundary = outside === 0 || !left.length ? midX - 36 : 8;
  if (split) {
    const cut = ly + stackHeight(left.slice(0, outside), 32) + 32;
    const edge = margin + column + 28;
    html += `<path d="M28 ${top} H${w - 28} q20 0 20 20 V${bottom - 20} q0 20 -20 20 H${edge + 20} q-20 0 -20 -20 V${cut + 20} q0 -20 -20 -20 H28 q-20 0 -20 -20 V${top + 20} q0 -20 20 -20 Z" fill="#f6f1fc" stroke="${purple}" stroke-width="2"/>`;
    html += textAt(
      margin,
      cut + 50,
      "External inputs",
      "#52637b",
      20,
      700,
      false,
      "start",
    );
  } else {
    html += rect(
      boundary,
      top,
      w - boundary - 8,
      height,
      purple,
      "#f6f1fc",
      20,
    );
    if (outside === 0)
      html += textAt(
        margin,
        top + 34,
        "External inputs  /  Setup & files",
        "#52637b",
        18,
        700,
        false,
        "start",
      );
  }
  html += textAt(
    boundary + 36,
    top + 36,
    "Environment  /  " + environment().name,
    purple,
    20,
    700,
    false,
    "start",
  );
  html += textAt(
    w - 46,
    top + 36,
    settings.batch ?? (discrete ? "" : "B = parallel environments"),
    purple,
    19,
    600,
    false,
    "end",
  );
  const join = midX - 68,
    middleY = cy + mid.space / 2,
    stateY = cy + right.space / 2;
  for (const [index, p] of left.entries()) {
    if (split && index === outside) ly += 80;
    const center = ly + (p.h + p.space) / 2;
    const x = margin + (column - p.w) / 2;
    html += p.draw(x, ly + (p.inset || 0));
    if (p.input) {
      const labelX=(margin + column + 28 + join) / 2;
      const labelHeight=Math.max(p.caption.length,1)*25+28;
      html+=arrowHit(i,"input"+p.input.index,
        rect(labelX-144,center-labelHeight+12,288,labelHeight,"transparent","transparent",6,0)+
        p.caption.map((v,j)=>textAt(labelX,
            center - 15 - (p.caption.length - 1 - j) * 25,
            v,"#46566c",18,j ? 500 : 700)).join(""));
    } else
      html += stateCaption("before",
        midX - gap / 2,
        center,
        "Current state  s" + b,
        stateGreen,
      );
    const stroke = p.input ? "#718199" : stateGreen;
    html += arrow(p.input?"input"+p.input.index:"before",
      [[x+p.dx+p.w,center],[join,center],[join,middleY]],stroke,false);
    ly+=p.h+32;
  }
  if(left.length){
    const points=[[join,middleY],[mx+mid.dx,middleY]];
    html+=i?arrow("before",points,stateGreen):hit("junction:0","Choose input arrow",
      link(points,"#718199",true,false,true)+`<polyline points="${points.join(" ")}" stroke="transparent" stroke-width="32" fill="none"/>`);
  }
  html +=
    mid.draw(mx, cy - mid.h / 2) +
    arrow("after",
      [
        [mx + mid.dx + mid.w, middleY],
        [rightX - gap / 2, middleY],
        [rightX - gap / 2, stateY],
        [tx + right.dx, stateY],
      ],
      blue,
    ) +
    stateCaption("after",
      rightX - gap / 2,
      Math.min(middleY, stateY),
      (i ? "Updated state  s" : "Initial state  s") + a,
      blue,
    ) +
    right.draw(tx, cy - right.h / 2);
  if (i)
    html += arrow("control",
      [
        [c, top],
        [c, cy - mid.h / 2 + mid.space],
      ],
      yellow,
    );
  const outputW = extent(1440, ["obs", "reward", "done", "info", "resetInfo"]),
    ox = c - outputGap / 2 - outputW / 2,
    rx = c + outputGap / 2 + outputW / 2,
    oy = bottom + 94;
  const obs = panel("obs", i, "Observation  o" + a, 1440, "green");
  const outputs = i
    ? [
        panel("reward", i, "Reward  R" + a, 1440, "red"),
        panel("done", i, "Terminated / Truncated", 1440, "red"),
        panel("info", i, "Info  i" + a, 1440, "red"),
      ]
    : [panel("resetInfo", 0, "Info  i₀", 1440, "red")];
  html +=
    arrow("observation",
      [
        [c, cy + mid.h / 2],
        [c, bottom + 47],
        [ox, bottom + 47],
        [ox, oy + obs.space],
      ],
      blue,
    ) +
    arrow("outputs",
      [
        [c, bottom + 47],
        [rx, bottom + 47],
        [rx, oy - (i ? 12 : -outputs[0].space)],
      ],
      blue,
    );
  html += `<circle cx="${c}" cy="${bottom + 47}" r="7" fill="${blue}"/>`;
  html+=caption("observation",(ox+c)/2,bottom+32,blue)+
    caption("outputs",(rx+c)/2,bottom+32,blue);
  const outputH = stackHeight(outputs, 38),
    ey = oy + Math.max(outputH, obs.h) + 68;
  html += obs.draw(ox - obs.w / 2, oy);
  if (i)
    html += rect(
      rx - outputW / 2 - 14,
      oy - 12,
      outputW + 28,
      outputH + 24,
      "#dfa2af",
      "#fff9fa",
      18,
    );
  let ry = oy;
  for (const p of outputs) {
    html += p.draw(rx - p.w / 2, ry);
    ry += p.h + 38;
  }
  const next = i < ep().steps ? policyPanel(i) : null;
  const py = ey + 64,
    port = 310,
    entry = py + (next?.space || 0);
  html +=
    arrow("policyInput",
      [
        [ox, oy + obs.h],
        [ox, ey],
        [c - port, ey],
        [c - port, entry],
      ],
      green,
    ) +
    caption("policyInput",(ox+c-port)/2,ey-14,green);
  if(settings.feedbackMode!=="inference")html+=
    arrow("feedback",
      [
        [rx, oy + outputH + (i ? 12 : 0)],
        [rx, ey],
        [c + port, ey],
        [c + port, entry],
      ],
      red,
    ) +
    caption("feedback",(rx+c+port)/2,ey-14,red);
  if (next) {
    html +=
      next.draw(c - next.w / 2, py) +
      hit(
        "scene:" + (i + 1),
        "Open step " + (i + 1),
        rect(c - 175, py + next.h + 24, 350, 56, black, black, 12) +
          textAt(
            c,
            py + next.h + 59,
            "Continue to Step " + (i + 1) + "  →",
            "white",
            21,
            650,
          ),
      );
  } else {
    html += hit(
      "scene:0",
      "Open reset",
      rect(c - 420, py, 840, 68, black, black) +
        textAt(
          c,
          py + 42,
          "Episode limit reached   /   Open Reset  →",
          "white",
          22,
          650,
        ),
    );
  }
  const pad = Math.max(12, outputW + outputGap / 2 + 32 - c);
  return {
    w: w + 2 * pad,
    h: py + (next ? next.h + 108 : 96),
    html: `<g transform="translate(${pad} 0)">${html}</g>`,
  };
}
