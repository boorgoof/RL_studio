// Assemble only the files needed by the static site. Run from a clean checkout.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const {check} = require("./check-secrets.cjs");
const {browserConfig,localSettings} = require("./cloud-settings.cjs");
const {exampleScripts} = require("./examples.cjs");
const config = browserConfig(process.argv.includes("--local") ? localSettings() : process.env);
const configFile = "src/core/cloud-config.js";
const root = path.resolve(__dirname, "..");
const output = path.join(root, "public");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const files = new Set([
  "index.html",
  "assets/inter.woff2",
  "assets/inter-license.txt",
  "assets/supabase-license.txt",
  "assets/lucide-license.txt",
  "templates/reset-step-template.csv",
  "templates/reset-step-template.json",
  "templates/uml-template.csv",
  "templates/uml-template.json",
]);

for (const [, file] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
  if (!/^(src|assets)\/[a-z0-9/-]+\.(js|css)$/.test(file)) {
    throw Error("Unexpected site dependency: " + file);
  }
  if (files.has(file)) throw Error("Duplicate dependency: " + file);
  files.add(file);
}

// The published copies must match the projects in examples/.
const examples = new Map(exampleScripts());
for (const [file, code] of examples) {
  const copy = path.join(root, file);
  if (!fs.existsSync(copy) || fs.readFileSync(copy, "utf8") !== code)
    throw Error(file + " is out of date. Run: node scripts/examples.cjs");
  files.add(file);
}

const scripts = [];
for (const file of files) {
  const source = path.join(root, file);
  if (fs.realpathSync(source) !== fs.realpathSync(root) + path.sep + path.normalize(file))
    throw Error("Unexpected link: " + file);
  check(file,fs.readFileSync(source,"utf8"));
  if (!fs.statSync(source).isFile()) throw Error("Missing file: " + file);
  if (file.endsWith(".js")) {
    const code = fs.readFileSync(source, "utf8");
    new vm.Script(code, { filename: file });
    if (!examples.has(file)) scripts.push(code);
  }
  if (file.endsWith(".json")) JSON.parse(fs.readFileSync(source, "utf8"));
}
// Classic scripts share a scope. Check for duplicate top-level declarations.
new vm.Script(scripts.join("\n;\n"));

// Never publish stale files or overwrite an existing folder.
fs.mkdirSync(output);
for (const file of files) {
  const target = path.join(output, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  if(file===configFile) fs.writeFileSync(target, config, {flag:"wx"});
  else fs.copyFileSync(path.join(root, file), target, fs.constants.COPYFILE_EXCL);
}
console.log("Prepared " + files.size + " public files.");
