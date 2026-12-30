// Install for this checkout only. Never replace an existing hook.
const fs = require("node:fs");
const path = require("node:path");
const {execFileSync} = require("node:child_process");
const root = path.resolve(__dirname, "..");
const hooks=execFileSync("git",["rev-parse","--git-path","hooks"],{cwd:root,encoding:"utf8"}).trim();
const dir=path.resolve(root,hooks);
const gitDir=execFileSync("git",["rev-parse","--absolute-git-dir"],{cwd:root,encoding:"utf8"}).trim();
if(dir!==path.join(gitDir,"hooks"))throw Error("Custom Git hooks detected. Add node scripts/check-secrets.cjs to your existing pre-commit hook.");
const file=path.join(dir,"pre-commit");
const script='#!/bin/sh\nexec node scripts/check-secrets.cjs\n';
fs.mkdirSync(dir,{recursive:true});
if(fs.existsSync(file)){
  if(fs.readFileSync(file,"utf8")!==script)throw Error("Existing pre-commit hook left untouched.");
}else fs.writeFileSync(file,script,{flag:"wx",mode:0o755});
console.log("RL Studio pre-commit check installed.");
