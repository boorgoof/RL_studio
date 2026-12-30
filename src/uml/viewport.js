// Drag a box to move it, or the background to move the whole diagram.
function saveUmlLayout(layout){
  const list=diagramLibrary(), index=environment().diagramIndex, next=list.slice();
  next[index]={...list[index],layout};
  if(!layout)delete next[index].layout;
  storeDiagrams(next,index);
}
function arrangeUml(){
  if(!confirm("Arrange all boxes automatically? Your positions will be lost."))return;
  saveUmlLayout();
  lastUmlView=null;
  uml();
}
function moveUmlNode(id,dx,dy){
  const n=umlNodes[id];
  n.x+=dx;n.y+=dy;
  $(`#umlPage [data-node="${id}"]`).setAttribute("transform",`translate(${n.x} ${n.y})`);
  $("#umlEdges").innerHTML=umlEdges(umlNodes);
}
// Save every position after the first move, so the other boxes stay where they are.
function dropUmlNode(id){
  const box=$("#umlPage .modelChart").viewBox.baseVal, x=box.x, y=box.y;
  const n=umlNodes[id];
  n.x=Math.round(n.x/10)*10;n.y=Math.round(n.y/10)*10;
  const next=umlBounds(umlNodes);
  umlView.x+=(next.x-x)*umlView.k;
  umlView.y+=(next.y-y)*umlView.k;
  saveUmlLayout(umlNodes.map(v=>[v.x,v.y]));
  uml();
}
// Drag, wheel and pinch for UML diagrams, with the same gestures as Episode.
let umlView={x:0,y:0,k:1}, lastUmlView;
function placeUml(){
  const tree=$("#umlPage .modelChart");
  if(!tree)return;
  tree.style.transform=`translate(${umlView.x}px,${umlView.y}px) scale(${umlView.k})`;
  $("#umlRatio").textContent=Math.round(umlView.k*100)+"%";
}
function umlSize(tree){
  return tree.tagName==="IMG"?[tree.naturalWidth,tree.naturalHeight]:[tree.viewBox.baseVal.width,tree.viewBox.baseVal.height];
}
// The first view favors readable text. The fit button always shows the whole diagram.
function fitUml(whole=true){
  const host=$("#umlPage .uml"), tree=$("#umlPage .modelChart");
  if(!tree)return;
  const [w,h]=umlSize(tree);
  if(!w||!h||!host.clientWidth)return;
  const byHeight=(host.clientHeight-32)/h;
  const k=Math.max(.02,Math.min(1,(host.clientWidth-32)/w,whole?byHeight:Math.max(.6,byHeight)));
  Object.assign(umlView,{k,x:(host.clientWidth-w*k)/2,y:Math.max(16,(host.clientHeight-h*k)/2)});
  placeUml();
}
function zoomUml(f,x,y){
  const host=$("#umlPage .uml");
  x??=host.clientWidth/2;y??=host.clientHeight/2;
  const k=Math.min(5,Math.max(.02,umlView.k*f)), r=k/umlView.k;
  Object.assign(umlView,{k,x:x-(x-umlView.x)*r,y:y-(y-umlView.y)*r});
  placeUml();
}
// Keep the position when the same diagram is redrawn, for example after editing an element.
function bindUmlViewport(id){
  const host=$("#umlPage .uml"), tree=$("#umlPage .modelChart");
  if(!tree)return;
  if(lastUmlView?.id===id){
    umlView=lastUmlView.view;
    placeUml();
  }else{
    umlView={x:0,y:0,k:1};
    lastUmlView={id,view:umlView};
    if(tree.tagName==="IMG"&&!tree.naturalWidth)tree.onload=()=>fitUml(false);
    else fitUml(false);
  }
  const active=new Map();
  let start,moved=false,node=null;
  const local=e=>{const box=host.getBoundingClientRect();return [e.clientX-box.left,e.clientY-box.top]};
  host.onwheel=e=>{e.preventDefault();zoomUml(Math.exp(-e.deltaY*.0018),...local(e))};
  host.onpointerdown=e=>{
    if(e.button)return;
    if(!active.size){start=e;moved=false;node=e.target.closest(".umlNode")?.dataset.node??null}
    active.set(e.pointerId,e);
  };
  host.onpointermove=e=>{
    const last=active.get(e.pointerId);
    if(!last)return;
    if(!moved&&active.size===1&&Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)<4)return;
    if(!moved){
      moved=true;
      // Capture only while dragging, so a plain click still opens the element.
      for(const id of active.keys())host.setPointerCapture(id);
      host.classList.add("dragging");
    }
    if(active.size===2){
      const other=[...active.values()].find(p=>p.pointerId!==e.pointerId);
      const distance=p=>Math.max(1,Math.hypot(p.clientX-other.clientX,p.clientY-other.clientY));
      zoomUml(distance(e)/distance(last),...local(other));
    }else if(node!==null){
      moveUmlNode(node,(e.clientX-last.clientX)/umlView.k,(e.clientY-last.clientY)/umlView.k);
    }else{
      umlView.x+=e.clientX-last.clientX;
      umlView.y+=e.clientY-last.clientY;
      placeUml();
    }
    active.set(e.pointerId,e);
  };
  host.onpointerup=host.onpointercancel=e=>{
    active.delete(e.pointerId);
    if(active.size)return;
    host.classList.remove("dragging");
    if(moved&&node!==null){
      const id=node;
      node=null;
      // Redraw after the click event that ends the drag.
      setTimeout(()=>{if(host.isConnected)dropUmlNode(id)});
    }
  };
  host.onpointerleave=e=>{if(!moved)active.delete(e.pointerId)};
  host.addEventListener("click",e=>{if(moved){e.stopPropagation();e.preventDefault();moved=false}},true);
  // Bring elements reached with the keyboard into view.
  host.addEventListener("focusin",e=>{
    host.scrollTo(0,0);
    if(!e.target.matches(".umlNode:focus-visible"))return;
    const a=host.getBoundingClientRect(), b=e.target.getBoundingClientRect();
    if(b.left<a.left||b.right>a.right)umlView.x+=a.left+a.width/2-b.left-b.width/2;
    if(b.top<a.top||b.bottom>a.bottom)umlView.y+=a.top+16-b.top;
    placeUml();
  });
}
