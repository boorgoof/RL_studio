// Turn each complete project in examples/ into a script the site loads on demand.
// Scripts also work when index.html is opened from disk, where fetch is blocked.
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const source = path.join(root, "examples");
const slug = (name) => name.toLowerCase();

function exampleScripts() {
  return fs.readdirSync(source, { withFileTypes: true })
    .map((entry) => [entry.name, path.join(source, entry.name, "Complete project.json")])
    .filter(([, file]) => fs.existsSync(file))
    .map(([name, file]) => {
      const project = JSON.stringify(JSON.parse(fs.readFileSync(file, "utf8")));
      return ["assets/examples/" + slug(name) + ".js",
        "receiveExample(" + JSON.stringify(slug(name)) + "," + project + ");\n"];
    });
}

module.exports = { exampleScripts };
if (require.main === module) {
  fs.mkdirSync(path.join(root, "assets/examples"), { recursive: true });
  for (const [file, code] of exampleScripts()) {
    fs.writeFileSync(path.join(root, file), code);
    console.log(file);
  }
}
