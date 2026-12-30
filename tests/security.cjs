const assert = require("node:assert/strict");
const {check} = require("../scripts/check-secrets.cjs");
const {browserConfig} = require("../scripts/cloud-settings.cjs");
const fake = "x".repeat(32);
const settings = {SUPABASE_URL:"https://example.supabase.co",SUPABASE_PUBLISHABLE_KEY:"sb_publishable_"+fake};
const secret = "sb_secret_"+fake;

for(const name of [".env.local","dir/.env.production","client_secret_1.json","private/notes.txt","id_ed25519","ssl.key","public/index.html"])
  assert.throws(()=>check(name,""),/Private/);
for(const value of [secret,settings.SUPABASE_PUBLISHABLE_KEY,"GOCSPX-"+fake,"ghp_"+fake,
    "DATABASE_PASSWORD="+fake,"postgres:"+"//user:"+fake+"@example.com/db","-----BEGIN "+"PRIVATE KEY-----"]){
  assert.throws(()=>check("examples/project.json",value),err=>!err.message.includes(fake)&&err.message.includes("detected"));
}
assert.throws(()=>check("assets/supabase.js","edited"));
assert.throws(()=>check("src/core/cloud-config.js","unexpected config"));
assert.throws(()=>browserConfig({...settings,SUPABASE_PUBLISHABLE_KEY:secret}));
assert.throws(()=>browserConfig({...settings,SUPABASE_URL:"https://example.supabase.co.attacker.invalid"}));
assert.throws(()=>browserConfig({SUPABASE_URL:settings.SUPABASE_URL}));
const config=browserConfig({...settings,OTHER_SECRET:secret});
assert.ok(config.includes(settings.SUPABASE_PUBLISHABLE_KEY));
assert.ok(!config.includes(secret));
assert.ok(browserConfig({}).includes('"publishableKey":""'));
console.log("Credential guard and public configuration tests passed.");
