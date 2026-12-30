// The guest library never becomes an account library implicitly.
const cloud = (() => {
  const {url, publishableKey} = rlCloudConfig;
  const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) &&
    /^sb_publishable_[\w-]+$/.test(publishableKey) &&
    (location.protocol === "https:" || ["localhost","127.0.0.1"].includes(location.hostname));
  const redirectTo = location.origin + location.pathname;
  const authKey = configured ? "rlstudio-auth-" + new URL(url).hostname.split(".")[0] : "";
  let client, user, revision=0, baseline, pending, timer, busy=false, conflict=false;
  const maxBytes=5*1024*1024;
  const tooLarge=payload=>new TextEncoder().encode(payload).length>maxBytes;
  let message="", failure=false;
  const draftKey=()=>authKey+"-draft-"+user.id;
  const fresh=()=>({projects:[structuredClone(go2Project)],current:0});

  function startClient(){
    if(!client)client=supabase.createClient(url,publishableKey,{auth:{
      storage:sessionStorage,storageKey:authKey,flowType:"pkce",detectSessionInUrl:false,
      persistSession:true,autoRefreshToken:true
    }});
    return client;
  }
  function status(text,failed=false){
    message=text;
    failure=failed;
    if(user){
      $("#status").textContent=text;
      $("#status").title=text;
      $("#status").classList.toggle("syncError",failed);
    }
    const label=$("#syncMessage");
    if(label){
      label.textContent=text;
      label.classList.toggle("syncError",failed);
      $("#syncRetry").hidden=!failed||conflict;
      $("#cloudReload").hidden=!conflict;
    }
  }
  function accountBar(){
    const bar=$("#accountBar");
    if(!bar)return;
    if(!configured){
      bar.className="storageNote";
      bar.textContent="Saved privately in this browser. Export a project to keep a copy.";
      return;
    }
    if(!user){
      bar.innerHTML='<div><strong>Guest workspace</strong><small>Saved in this browser. Export a project to keep a backup.</small></div>';
      bar.insertAdjacentHTML("beforeend",'<button class="outline" id="googleLogin">Sign in with Google</button>');
      $("#googleLogin").onclick=async()=>{
        try{
          $("#googleLogin").disabled=true;
          const {error}=await startClient().auth.signInWithOAuth({provider:"google",options:{redirectTo}});
          if(error)throw error;
        }catch{
          $("#googleLogin").disabled=false;
          toast("Could not start Google sign-in. Check the connection and provider settings.");
        }
      };
      return;
    }
    bar.innerHTML=`<div><strong>${esc(user.email||"Google account")}</strong>
      <small id="syncMessage" role="status"></small></div>
      <button class="outline" id="syncRetry" hidden>Retry</button>
      <button class="outline" id="cloudReload" hidden>Load cloud copy</button>
      <button class="outline" id="signOut">Sign out</button>`;
    $("#syncRetry").onclick=flush;
    $("#cloudReload").onclick=()=>{
      if(!confirm("Replace the changes in this tab with the cloud version? Export any projects you want to keep first."))return;
      sessionStorage.removeItem(draftKey());
      pending=null;
      location.reload();
    };
    $("#signOut").onclick=logout;
    status(message,failure);
  }
  async function logout(){
    if(busy)return toast("Wait for the current save to finish.");
    if(pending&&!confirm("Changes are not synced. Export them first or sign out and discard the unsynced changes."))return;
    clearTimeout(timer);
    try{
      const {error}=await client.auth.signOut({scope:"local"});
      if(error)throw error;
      if(user)sessionStorage.removeItem(draftKey());
      pending=null;
      location.replace(redirectTo);
    }catch{toast("Could not sign out. Reconnect and try again.")}
  }
  function reportConflict(){
    conflict=true;
    status("Another device saved changes. Export your edits before loading the cloud copy.",true);
  }
  // Serialize writes. An update is accepted only against the revision we loaded.
  async function flush(){
    if(!user||busy||conflict||pending==null)return;
    clearTimeout(timer);
    busy=true;
    const payload=pending;
    if(tooLarge(payload)){
      busy=false;
      return status("Library exceeds 5 MiB. Export projects and reduce image sizes before saving.",true);
    }
    status("Saving to cloud…");
    try{
      const table=client.from("rl_workspaces");
      const next={payload,revision:revision+1};
      const query=revision===0
        ? table.insert({...next,owner_id:user.id})
        : table.update(next).eq("owner_id",user.id).eq("revision",revision);
      const {data,error}=await query.select("revision").abortSignal(AbortSignal.timeout(20000)).maybeSingle();
      if(error?.code==="23505"||(!error&&!data))return reportConflict();
      if(error)throw error;
      revision=data.revision;
      baseline=payload;
      if(pending===payload){
        pending=null;
        sessionStorage.removeItem(draftKey());
        status("Saved to cloud");
      }else{
        sessionStorage.setItem(draftKey(),JSON.stringify({revision,payload:pending}));
        timer=setTimeout(flush,150);
      }
    }catch{
      status("Not synced. Keep this tab open and retry from My projects.",true);
    }finally{busy=false}
  }
  function store(data,probe=false){
    const payload=JSON.stringify(data);
    if(!user)return localStorage.setItem(key,payload);
    if(probe){
      if(tooLarge(payload))throw Error("Cloud library exceeds 5 MiB");
      // Check quota without committing the proposed edit or touching guest data.
      const prev=sessionStorage.getItem(draftKey());
      sessionStorage.setItem(draftKey(),JSON.stringify({revision,payload}));
      if(prev===null)sessionStorage.removeItem(draftKey());
      else sessionStorage.setItem(draftKey(),prev);
      return;
    }
    if(!pending&&payload===baseline)return status("Saved to cloud");
    if(payload===pending&&failure)return status(message,true);
    pending=payload;
    try{sessionStorage.setItem(draftKey(),JSON.stringify({revision,payload}))}
    catch{
      // The remote write can still succeed when this tab lacks draft space.
      sessionStorage.removeItem(draftKey());
    }finally{
      if(conflict)reportConflict();
      else{
        status("Saving to cloud…");
        clearTimeout(timer);
        timer=setTimeout(flush,400);
      }
    }
  }
  function readWorkspace(payload){
    const workspace=JSON.parse(payload);
    if(!Array.isArray(workspace?.projects)||!workspace.projects.every(p=>valid(p)&&validStudio(p))||
       !Number.isInteger(workspace.current)||workspace.current<0||workspace.current>=Math.max(1,workspace.projects.length))
      throw Error("Invalid workspace");
    return workspace;
  }
  async function load(){
    if(!configured)return;
    const params=new URLSearchParams(location.search);
    if(params.has("error")||location.hash.includes("error=")){
      history.replaceState(null,"",redirectTo);
      toast("Google sign-in cancelled or unavailable. Continuing as guest.");
      return;
    }
    const code=params.get("code");
    if(!code&&!sessionStorage.getItem(authKey))return;
    startClient();
    if(code){
      history.replaceState(null,"",redirectTo);
      const {error}=await client.auth.exchangeCodeForSession(code);
      if(error)throw error;
    }
    const auth=await client.auth.getUser();
    if(auth.error||!auth.data.user)throw Error("Session unavailable");
    user=auth.data.user;
    const {data,error}=await client.from("rl_workspaces").select("payload,revision")
      .eq("owner_id",user.id).abortSignal(AbortSignal.timeout(20000)).maybeSingle();
    if(error)throw error;
    revision=data?.revision??0;
    baseline=data?.payload;
    const draft=JSON.parse(sessionStorage.getItem(draftKey())||"null");
    if(draft&&draft.payload!==baseline){
      db=readWorkspace(draft.payload);
      if(draft.revision!==revision)conflict=true;
    }else{
      db=data?readWorkspace(baseline):fresh();
      sessionStorage.removeItem(draftKey());
    }
  }
  async function boot(start){
    document.body.inert=true;
    $("#library").innerHTML='<div class="wrap" role="status">Opening your projects…</div>';
    try{
      await load();
    }catch{
      // Never replace an inaccessible cloud library with guest or starter data.
      document.body.inert=false;
      $("header").hidden=true;
      $("#library").innerHTML='<div class="wrap"><h1>Cloud library unavailable</h1><p>Check your connection and Supabase setup. No projects were overwritten.</p><button id="retryLoad" class="primary">Retry</button> <button id="guestOnly" class="outline">Continue as guest</button></div>';
      $("#retryLoad").onclick=()=>location.reload();
      $("#guestOnly").onclick=()=>{
        // Keep a pending account draft for the next sign-in, even when offline.
        try{sessionStorage.removeItem(authKey)}catch{}
        location.replace(redirectTo);
      };
      return;
    }
    document.body.inert=false;
    start();
  }
  window.addEventListener("online",flush);
  window.addEventListener("beforeunload",event=>{
    if(pending){event.preventDefault();event.returnValue=true}
  });
  return {boot,store,accountBar,active:()=>!!user};
})();
