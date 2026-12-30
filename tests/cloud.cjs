// Run with node tests/cloud.cjs. No Supabase account or network is required.
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const vm = require("node:vm");
const code = readFileSync(join(__dirname,"../src/core/cloud.js"),"utf8");

function storage(){
  const data = new Map();
  return {
    getItem:key=>data.get(key)??null,
    setItem:(key,value)=>data.set(key,value),
    removeItem:key=>data.delete(key)
  };
}
async function browser(server,account){
  const localStorage=storage(), sessionStorage=storage();
  const elements=new Map();
  const $=selector=>{
    if(!elements.has(selector))elements.set(selector,{classList:{toggle(){}},insertAdjacentHTML(){}});
    return elements.get(selector);
  };
  if(account)sessionStorage.setItem("rlstudio-auth-test","mock");
  let flush;
  const client={
    auth:{getUser:async()=>({data:{user:{id:account,email:"test@example.com"}}})},
    from(){
      const filters={};
      let write;
      return {
        select(){return this},
        eq(key,value){filters[key]=value;return this},
        insert(row){write=row;return this},
        update(row){write=row;return this},
        abortSignal(){return this},
        async maybeSingle(){
          if(server.offline)return {error:{code:"offline"}};
          const row=server.get(account);
          if(!write)return {data:row};
          assert.equal(write.owner_id??filters.owner_id,account);
          if(write.owner_id&&row)return {error:{code:"23505"}};
          if(!write.owner_id&&filters.revision!==row.revision)return {data:null};
          server.set(account,{...row,...write});
          return {data:{revision:write.revision}};
        }
      };
    }
  };
  const ctx=vm.createContext({
    $,esc:String,document:{body:{}},sessionStorage,localStorage,key:"guest",
    window:{addEventListener(){}},location:{protocol:"https:",pathname:"/",hash:"",search:""},
    supabase:{createClient:()=>client},rlCloudConfig:{url:"https://test.supabase.co",publishableKey:"sb_publishable_fake"},
    clearTimeout(){},setTimeout(fn){flush=fn},URL,URLSearchParams,AbortSignal,TextEncoder,structuredClone,
    go2Project:{name:"Seed"},db:{projects:[],current:0},valid:()=>true,validStudio:()=>true
  });
  const api=vm.runInContext(code+"\ncloud",ctx);
  let ready=false;
  await api.boot(()=>{ready=true;api.accountBar()});
  return {ready,ctx,$,save:async name=>{
    api.store({projects:[{name}],current:0});
    if(flush)await flush();
  }};
}

(async()=>{
  const server=new Map();
  const guest=await browser(server);
  await guest.save("Guest");
  assert.ok(guest.ctx.localStorage.getItem("guest"));
  assert.equal(server.size,0);

  const first=await browser(server,"a");
  await first.save("A");
  assert.equal(first.ctx.localStorage.getItem("guest"),null);
  const second=await browser(server,"a");
  assert.equal(second.ctx.db.projects[0].name,"A");
  await first.save("New");
  await second.save("Stale");
  assert.equal(second.$("#cloudReload").hidden,false);
  assert.equal(JSON.parse(server.get("a").payload).projects[0].name,"New");
  const other=await browser(server,"b");
  assert.equal(other.ctx.db.projects[0].name,"Seed");
  server.offline=true;
  await other.save("B");
  assert.equal(other.$("#syncRetry").hidden,false);
  assert.equal((await browser(server,"a")).ready,false);
  server.offline=false;
  await other.$("#syncRetry").onclick();
  assert.equal(JSON.parse(server.get("b").payload).projects[0].name,"B");
  console.log("Cloud: guest isolation, account switching, stale writes and network recovery passed");
})().catch(error=>{console.error(error);process.exitCode=1});
