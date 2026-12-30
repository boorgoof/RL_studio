// Local, dependency-free guard for common accidental credential commits.
// Never print matching lines or values. This complements provider-side scanning.
const {execFileSync} = require("node:child_process");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const git = (...args) => execFileSync("git", args, {
  cwd: root, encoding:"utf8", maxBuffer:32 * 1024 * 1024
});

const blocked = [
  /(^|\/)\.env(?:$|\.)/i,
  /(^|\/)(?:\.aws|\.ssh|\.supabase|\.gnupg|private|secrets?|backups|exports|public|node_modules)\//i,
  /(^|\/)(?:\.netrc|\.npmrc|AI\.md|id_(?:rsa|ed25519|ecdsa)|(?:credentials|client_secret[^/]*|service[-_]?account[^/]*|[^/]*-firebase-adminsdk[^/]*)\.json)$/i,
  /\.(?:local\.[\w-]+|pem|p12|pfx|key|jks|keystore|kdbx|dump|sqlite3?|bak|zip|tgz|tar\.gz)$/i,
  /^supabase\/(?:\.temp|\.branches)\//
];
const patterns = [
  ["Supabase API key", /sb_(?:secret|publishable)_[\w-]{12,}/],
  ["Google credential", /(?:GOCSPX-[\w-]{12,}|AIza[\w-]{30,}|ya29\.[\w.-]{15,})/],
  ["Private key", /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----/],
  ["JWT", /eyJ[\w-]{8,}\.eyJ[\w-]{8,}\.[\w-]{10,}/],
  ["GitHub token", /(?:gh[pousr]_[a-zA-Z0-9]{20,}|github_pat_[a-zA-Z0-9_]{24,})/],
  ["Database credentials", /(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?):\/\/[^\s/:]+:[^\s/]+@/i],
  ["Secret assignment", /\b(?:[a-z0-9]+[_-])*(?:client[_-]?secret|service[_-]?role[_-]?key|password|api[_-]?secret|private[_-]?key|access[_-]?token|refresh[_-]?token)\b["']?\s*[:=]\s*["']?[a-zA-Z0-9_~./+-]{12,}/i]
];

function check(file, contents) {
  if(file!==".env.example" && blocked.some(rule=>rule.test(file)))
    throw Error("Private or generated file: "+file);
  // The SDK handles tokens internally. Accept only the verified npm 2.121.0 bundle.
  if(file==="assets/supabase.js"){
    const hash=require("node:crypto").createHash("sha256").update(contents).digest("hex");
    if(hash!=="4ec3b7e87b1e41c3b11e62ff3a5a066bb8f35cc18a9f06ea97e03ed58952b782")
      throw Error("Unexpected Supabase SDK. Check the original npm bundle before updating.");
    return;
  }
  for(const [name, pattern] of patterns){
    if(pattern.test(contents)) throw Error(name+" detected in "+file);
  }
  if(file==="src/core/cloud-config.js" &&
    !/^const rlCloudConfig\s*=\s*\{\s*url:\s*"",\s*publishableKey:\s*""\s*\};$/.test(contents.replace(/^\/\/[^\n]*\n/gm,"").trim()))
    throw Error("Keep cloud-config.js empty. Configure public settings at build time.");
}

function scan(history=false){
  const commits=history?git("rev-list","--all").trim().split("\n").filter(Boolean):[null];
  const checked=new Set();
  for(const commit of commits){
    const files=commit?git("ls-tree","-r","-z",commit):git("ls-files","--stage","-z");
    for(const entry of files.split("\0").filter(Boolean)){
      const separator=entry.indexOf("\t");
      const file=entry.slice(separator+1);
      const [mode, type, object]=entry.slice(0,separator).split(" ");
      const id=commit?object:type;
      if(checked.has(id+file))continue;
      if(!mode.startsWith("100"))throw Error("Review non-regular file: "+file);
      check(file,git("cat-file","blob",id));
      checked.add(id+file);
    }
  }
  console.log("Credential checks passed for "+checked.size+" file versions.");
}

module.exports={check};
if(require.main===module){
  try{scan(process.argv.includes("--history"))}
  catch(error){console.error(error.message);process.exitCode=1}
}
