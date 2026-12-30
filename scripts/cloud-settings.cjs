// Only browser-safe values are allowed here. Never copy process.env into the site.
const fs = require("node:fs");
const path = require("node:path");
const {parseEnv} = require("node:util");

function browserConfig(env){
  const url = env.SUPABASE_URL || "";
  const publishableKey = env.SUPABASE_PUBLISHABLE_KEY || "";
  if(url || publishableKey){
    if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) ||
       !/^sb_publishable_[a-zA-Z0-9_-]{16,}$/.test(publishableKey)){
      throw Error("Invalid public configuration. Provide both a Supabase URL and an sb_publishable_ key.");
    }
  }
  return "const rlCloudConfig = "+JSON.stringify({url,publishableKey})+";\n";
}

function localSettings(){
  const env = parseEnv(fs.readFileSync(path.join(__dirname,"../.env.local"),"utf8"));
  if(Object.keys(env).some(k=>!["SUPABASE_URL","SUPABASE_PUBLISHABLE_KEY"].includes(k)))
    throw Error("Only SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY belong in .env.local.");
  return env;
}
module.exports={browserConfig,localSettings};
