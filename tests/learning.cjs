const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const context=vm.createContext({stepTable:r=>r,runFrame:(r,t)=>r.frames[t-1],recordedStep:(r,t)=>t});
vm.runInContext(fs.readFileSync(path.join(__dirname,"../src/episodes/learning.js"),"utf8"),context);
const {learningMethods,learningInputs,learningUpdate,methodId,learningResult}=vm.runInContext("({learningMethods,learningInputs,learningUpdate,methodId,learningResult})",context);
const expected={q:"0.334",sarsa:"0.316",expected:"0.325",td:"0.316",trace:"0.35776",first:"0.6166667",every:"0.6166667",es:"[0]",gmc:"[0.265, 0.43]",sgtd:"[0.265, 0.43]",sgs:"[0.265, 0.43]",reinforce:"[0.5941836, 0.4058164]",vi:"[1]",policy:"[1]"};
function calc(id,override={}){
  const [name,,keys]=learningMethods[id];
  assert.equal(methodId(name),id);
  const data=Object.fromEntries(keys.split(" ").map(k=>[k,learningInputs[k][1]]));
  return learningUpdate(id,{...data,...override},"1",1);
}
for(const [id,value] of Object.entries(expected)){
  const result=calc(id);
  assert.equal(result.message,undefined,id);
  assert.equal(result.rows.at(-1)[2],value,id);
}
assert.equal(calc("q",{terminal:true,nextQ:""}).rows.at(-1)[2],"0.28");
assert.equal(calc("q",{before:"[0.2,0.2,0]",index:"0",epsilon:"0.3"}).rows[2][2],"0.45");
assert.ok(calc("expected",{pi:"[0.8,0.7]"}).message);
assert.ok(calc("sgtd",{xp:"[1]"}).message);
assert.equal(calc("first",{repeat:true}).rows.length,1);
const run={algorithm:"First-visit Monte Carlo",moves:[["1","1","0"],["1","2","1"]],frames:[{},{learning:{terminal:true}}]};
const data={id:"first",gamma:"0.8",value:"0",visits:"0"};
assert.equal(learningResult(run,1,data).rows.at(-1)[2],"0.8");
run.frames[1].learning.terminal=false;
assert.ok(learningResult(run,1,data).message);
console.log("14 methods and boundary cases passed");
