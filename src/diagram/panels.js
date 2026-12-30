const ink = document.createElement("canvas").getContext("2d");
function lines(value, width, font) {
  ink.font = "600 " + font + "px Inter,Arial";
  return value.split("\n").flatMap((line) => {
    let result = [],
      part = "";
    for (const word of line.split(/(\s+)/)) {
      if (part && ink.measureText(part + word).width > width) {
        result.push(part.trim());
        part = "";
      }
      if (!part && !word.trim()) continue;
      for (const ch of word) {
        if (ink.measureText(part + ch).width > width) {
          result.push(part);
          part = "";
        }
        part += ch;
      }
    }
    return [...result, part];
  });
}
const paints = {
  policy: [black, "#f5f6f7"],
  green: [green, "#edf8f3"],
  state: [stateGreen, stateFill],
  blue: [blue, "#f5faff"],
  red: [red, "#fff1f3"],
  yellow: [yellow, "#fffaef"],
  grey: ["#6d7786", "#f4f5f7"],
};
function panel(key, i, label, base, paint, input = null) {
  const role = input?.id || (key === "state" && i < scene ? "before" : key);
  const st = diagramLayout().styles[role];
  const w = (base * (st?.width || 100)) / 100,
    space = st?.space || 0;
  const dx = st?.align === "left" ? -88 : st?.align === "right" ? 88 : 0;
  const radius = st?.radius ?? 10;
  const n = input?.node || field(key, i),
    [color, bg] = paints[paint];
  let y = 18,
    html = "";
  function write(value, sz, weight, col, formula = false) {
    if (!value) return;
    sz += 4;
    for (const line of lines(value, w - 104, sz)) {
      y += sz + 7;
      html += textAt(w / 2, y, line, col, sz, weight, formula);
    }
    y += 4;
  }
  const dim =
    ep().display.kind !== "integer" && vector(n.type) && dimension(n)
      ? "  ∈ ℝ" + String(dimension(n)).replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d])
      : "";
  if (key === "policy") {
    html +=
      rect(0, 0, w, 62, black, black, radius) +
      textAt(w / 2, 39, label, "white", 23, 680);
    y = 72;
  } else write(label + dim, 18, 680, color);
  const labels=blockLabels(key);
  const accent=paint==="yellow"?"#895000":paint==="grey"?"#445470":color;
  // A definition list for single facts. Reserve tables for repeated records.
  function fact(name,value,kind="text"){
    if(!value)return;
    const narrow=w<540, labelWidth=174;
    const x=narrow?36:36+labelWidth, font=kind==="formula"?22:kind==="code"?17:19;
    const headings=lines(name,narrow?w-72:labelWidth-14,17);
    const body=lines(value,w-x-36,font);
    const left=y+22;
    headings.forEach((v,j)=>html+=textAt(36,left+j*23,v,accent,17,700,false,"start"));
    const offset=narrow?headings.length*23+4:0;
    const lineHeight=font+7;
    body.forEach((v,j)=>html+=textAt(x,left+offset+j*lineHeight,v,
      kind==="code"?"#203f69":"#22364e",font,kind==="text"?450:550,kind==="formula","start",kind==="code"?(name===labels.file?"File":"code"):""));
    y+=Math.max(headings.length*23,offset+body.length*lineHeight)+10;
  }
  y+=10;
  if (!input && ep().overrides[i+":"+key]) fact("Applies to",locationLabel(key,i));
  if (!input && !defaultName(key,n.name) && n.name !== types[n.type][0])fact("Subtitle",n.name);
  fact(labels.purpose,breakLines(n.desc));
  if(key==="policy")fact(ep().display.feedbackMode==="inference"?"Inference":"Learning feedback",breakLines(n.feedback||""));
  fact("Saved value",n.blockValue);
  fact(labels.rule,n.formula,"formula");
  fact(labels.meaning,breakLines(n.explanation||""));
  if(n.implementation?.call){
    const {call,file,result}=n.implementation;
    const top=y+3, before=html;
    html="";
    y=top+8;
    fact(labels.call,call,"code");
    fact(labels.file,file,"code");
    fact(labels.result,result,"code");
    html=before+`<rect x="24" y="${top}" width="${w-48}" height="${y-top+4}" rx="9" fill="white" opacity=".86"/>`+html;
    y+=13;
  }
  const source = origin(environment(), category(key, i));
  if(source!==environment())fact("Environment",source.name);
  function referenceTable(title, rows, headers) {
    if (!rows.length) return;
    y += 35;
    html += textAt(26, y, title, accent, 18, 680, false, "start");
    y += 12;
    const widths = (headers?[0.2,0.40,0.40]:[0.2,0.34,0.46]).map((v) => v * (w - 48));
    if(headers){
      let x=36;
      headers.forEach((v,j)=>{
        html+=textAt(x,y+21,v,accent,16,650,false,"start");
        x+=widths[j];
      });
      y+=32;
    }
    for (const row of rows) {
      const parts = row.map((v, j) => lines(breakLines(v), widths[j] - 22, 18));
      const h = Math.max(...parts.map((p) => p.length)) * 24 + 16;
      html += `<rect x="24" y="${y}" width="${w - 48}" height="${h}" fill="white" opacity=".8"/><path d="M24 ${y}H${w - 24}" stroke="${color}" opacity=".22"/>`;
      let x = 36;
      parts.forEach((p, j) => {
        p.forEach(
          (v, k) =>
            (html += textAt(
              x,
              y + 26 + k * 24,
              v,
              j ? "#334767" : accent,
              18,
              j === 2 ? 430 : 620,
              false,
              "start",
              headers && j===1 ? row[0]==="File"||row[0]==="Dataset"?"File":"code" : "",
            )),
        );
        x += widths[j];
      });
      y += h;
    }
  }
  const settings = ep().display;
  const notes = ep().notes[i + ":" + key];

  if (notes && !input?.node) referenceTable("Step details", notes);
  if (key === "policy") {
    const inputDim = dimension(field("obs", i)),
      outputDim = dimension(field("action", i + 1));
    fact("Data flow","Observation"+(inputDim?" ["+inputDim+"]":"")+" → "+
      (settings.policy || "Policy")+" → Action"+(outputDim?" ["+outputDim+"]":""));
  }
  if (n.showDetails !== false && n.columns?.length) {
    const col = (w - 64) / 2;
    const roles = n.columns;
    y += 14;
    const start = y;
    let content = "";
    roles.forEach((row, index) => {
      const heading = index % 2 === 1;
      const sz = index === 0 ? 23 : 18;
      const cells = row.map((v) => lines(v, col - 44, sz));
      y += index === 0 ? 37 : heading ? 34 : 26;
      cells.forEach((cell, j) =>
        cell.forEach((v, k) => {
          content += textAt(
            46 + j * (col + 16),
            y + k * 25,
            v,
            heading || !index ? black : "#37465c",
            sz,
            heading || !index ? 680 : 450,
            false,
            "start",
          );
        }),
      );
      y += (Math.max(...cells.map((cell) => cell.length)) - 1) * 25;
    });
    y += 24;
    for (const x of [24, 40 + col])
      html += rect(x, start, col, y - start, "#d5d9df", "white", 10, 1.5);
    html += content;
  }
  if (n.showDetails !== false && n.table?.length) referenceTable(n.tableTitle || "Details", n.table);
  if (key === "reward" && weighted(n.formula))
    referenceTable(
      "How the reward is calculated",
      rewardRows(timing(field("transition", i))),
    );
  if (n.rows.length) {
    const reward = n.type === "reward",
      vec = vector(n.type);
    const data = n.rows.map((r, index) => {
      const row = rowParts(r, reward);
      for (const idx of [2, 6]) row[idx] = breakLines(row[idx] || "");
      if (reward)
        row[3] = ["r" + sub(index + 1), row[3]].filter(Boolean).join("\n");
      return row;
    });
    const columns = [
      [3, reward ? "rᵢ" : "Symbol", reward ? 0.66 : 1.04],
      [0, reward ? "Term" : "Variable", 2.25],
      [2, "Description", 2.5],
      [vec ? 1 : 4, "Dim.", 0.66],
      ...(vec ? [] : [[1, reward ? "Weight wᵢ" : "Value", 1.16]]),
      ...(vec||reward ? [[7,"Value",2.3]] : []),
      [5, blockProfile(key)[2], 3.1],
      [6, "Explanation", 4.0],
    ].filter(([idx]) => idx === 3 || data.some((r) => r[idx]));
    const total = columns.reduce((s, c) => s + c[2], 0);
    // Reserve each header's width before distributing space to longer cells.
    ink.font = "600 17px Inter, Arial";
    const minimum = columns.map(
      ([, heading]) => ink.measureText(heading).width + 28,
    );
    const reserved = minimum.reduce((a, b) => a + b, 0);
    const remaining = w - 48 - reserved;
    const widths = columns.map((c, j) =>
      remaining < 0
        ? (minimum[j] * (w - 48)) / reserved
        : minimum[j] + (remaining * c[2]) / total,
    );
    function tableRow(row) {
      const cells = columns.map(([idx, heading], j) => {
        const math = !!row && (idx === 3 || idx === 5),
          sz = !row ? 17 : math ? 22 : 19;
        return {
          parts: lines(row ? row[idx] || "—" : heading, widths[j] - 24, sz),
          math,
          sz,
        };
      });
      const height =
        Math.max(...cells.map((c) => c.parts.length * (c.sz + 6))) + 22;
      html += `<path d="M24 ${y}H${w - 24}" stroke="${color}" opacity=".21"/>`;
      if (row)
        html += `<rect x="24" y="${y}" width="${w - 48}" height="${height}" fill="white" opacity=".63"/>`;
      if (!row)
        html += `<rect x="24" y="${y}" width="${w - 48}" height="${height}" fill="${color}" opacity=".07"/>`;
      let x = 24;
      cells.forEach(({ parts, math, sz }, j) => {
        const idx = columns[j][0];
        if (j)
          html += `<path d="M${x} ${y}v${height}" stroke="${color}" opacity=".13"/>`;
        parts.forEach((v, line) => {
          const cy =
            y +
            height / 2 +
            (line - (parts.length - 1) / 2) * (sz + 6) +
            sz * 0.35;
          const left = [0, 2, 6].includes(idx);
          html += textAt(
            x + (left ? 12 : widths[j] / 2),
            cy,
            v,
            row
              ? idx === 3
                ? color
                : reward && idx === 1
                  ? +row[1] < 0
                    ? "#b22247"
                    : "#007957"
                  : "#253346"
              : color,
            sz,
            !row || idx === 0 ? 620 : 450,
            math,
            left ? "start" : "middle",
            row && (idx===0 || idx===2 && /^[\w.]+\(.*\)$/.test(v)) ? "code" : "",
          );
        });
        x += widths[j];
      });
      y += height;
    }
    const dims=key==="state" && n.rows.every(r=>Number(r[4])>0)
      ? " ("+n.rows.reduce((sum,r)=>sum+Number(r[4]),0)+" dimensions)" : "";
    y+=28;
    html+=textAt(26,y,labels.variables+dims,accent,18,680,false,"start");
    y+=12;
    tableRow();
    for (const [index,row] of data.entries()) {
      tableRow(row);
      const binding=n.bindings?.[index];
      if(binding){
        const label=bindingKinds[binding[0]][0], [main,place]=bindingParts(binding);
        ink.font="650 14px Inter,Arial";
        const pill=ink.measureText(label).width+20;
        const left=24+widths[0]+12, x=left+pill+10, room=w-36-x;
        const parts=lines(main,room,17), owner=place?lines(place,room,15):[];
        ink.font="600 17px Inter,Arial";
        const end=ink.measureText(parts.at(-1)||"").width+12;
        ink.font="600 15px Inter,Arial";
        // Keep the owner on the last line when both fit.
        const beside=owner.length===1&&end+ink.measureText(owner[0]).width<=room;
        const height=(parts.length+(beside?0:owner.length))*23+9;
        html+=`<rect x="24" y="${y}" width="${w-48}" height="${height}" fill="white" opacity=".63"/>`;
        html+=`<rect x="${left}" y="${y-3}" width="${pill}" height="22" rx="11" fill="${accent}" opacity=".11"/>`;
        html+=textAt(left+pill/2,y+13,label,accent,14,650);
        for(const [j,line] of parts.entries())
          html+=textAt(x,y+14+j*23,line,black,17,550,false,"start","code");
        for(const [j,line] of owner.entries())
          html+=textAt(beside?x+end:x,y+14+(beside?parts.length-1:parts.length+j)*23,line,"#62708a",15,450,false,"start");
        y+=height;
      }
    }
    y += 6;
  } else if (!n.formula && !n.desc && !n.implementation?.call && !sourceRows(n).length) write("+ Add data", 15, 500, color);
  referenceTable(
    key==="state"?"State references":"Code and data sources",
    sourceRows(n).map(([k, ...rest]) => [sourceLabel(k), ...rest]),
    ["Category","Name or path","Purpose"],
  );
  const h = y + 26;
  return {
    w,
    h: h + space,
    space,
    dx,
    input,
    draw: (x, y) =>
      `<g transform="translate(${x + dx} ${y + space})">` +
      hit(
        input?.node ? "extra:" + input.index : key + ":" + i,
        label,
        rect(0, 0, w, h, color, bg, radius) +
          html +
          textAt(w - 28, 35, "✎", key === "policy" ? "white" : color, 22),
      ) +
      "</g>",
  };
}
function policyPanel(index) {
  return panel(
    "policy",
    index,
    "Policy  π     /     Step " + (index + 1),
    1240,
    "policy",
  );
}
