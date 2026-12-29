// SVG exports need explicit fills because the page stylesheet is not embedded.
const syntaxColors={keyword:"#93318d",type:"#00715f",member:"#a14113",function:"#7140b1",
  identifier:"#15559d",path:"#8d501c",number:"#af400f",comment:"#5f7086",string:"#237344"};
function eachCodeToken(source,type,emit){
    const tokens=/(#[^\n]*|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\b\d+(?:\.\d+)?(?:e[+-]?\d+)?\b|[A-Za-z_]\w*|\s+|.)/gu;
    for(const match of source.matchAll(tokens)){
      const token=match[0], after=source[match.index+token.length];
      let color="";
      if(token.startsWith("#"))color="comment";
      else if(/^["']/.test(token))color="string";
      else if(/^\d/.test(token))color="number";
      else if(/^[A-Za-z_]/.test(token)){
        if(/^(class|def|from|import|as|return|if|else|for|in|self|None|True|False|async|await|pass|is|not|and|or)$/.test(token))color="keyword";
        else if(type==="File" || type==="Dataset")color="path";
        else if(after==="("||(["Metodo","Funzione"].includes(type)&&!after))color="function";
        else if(/^[A-Z]/.test(token)||type==="Classe"&&!after)color="type";
        else if(source[match.index-1]==="."||type==="Attributo"||type==="Proprietà")color="member";
        else color="identifier";
      }
      emit(token,color);
    }
}
function codeSvg(source,kind){
  let out="";
  eachCodeToken(String(source),kind,(token,color)=>{
    out+=color?`<tspan fill="${syntaxColors[color]}">${esc(token)}</tspan>`:esc(token);
  });
  return out;
}
// Keep the editable textarea as the sole source of truth. The overlay contains text only.
function codeField(input,kind){
  const wrapper=document.createElement("span"), mirror=document.createElement("span");
  wrapper.className="codeField";
  mirror.className="codeMirror";
  mirror.setAttribute("aria-hidden","true");
  input.before(wrapper);
  wrapper.append(input,mirror);
  input.spellcheck=false;
  input.autocapitalize="off";
  function sync(){
    mirror.scrollTop=input.scrollTop;
    mirror.scrollLeft=input.scrollLeft;
  }
  function paint(){
    const type=typeof kind==="function"?kind():kind;
    const source=input.value;
    const enabled=!["Nota","Dato"].includes(type);
    wrapper.classList.toggle("highlight",enabled);
    mirror.replaceChildren();
    if(!enabled)return;
    eachCodeToken(source,type,(token,color)=>{
      if(color){
        const part=document.createElement("span");
        part.className="code-"+color;
        part.style.color=syntaxColors[color];
        part.textContent=token;
        mirror.append(part);
      }else mirror.append(token);
    });
    if(source.endsWith("\n"))mirror.append("\n");
    sync();
  }
  input.addEventListener("input",paint);
  input.addEventListener("scroll",sync);
  paint();
  return paint;
}
