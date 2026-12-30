// Base examples stay in their own files. Opening one adds an editable copy to My projects.
const exampleProjects = [
  ["frozenlake", "FrozenLake", "Cross a slippery 4×4 lake without falling into a hole.", "14 algorithms"],
  ["cartpole", "CartPole", "Balance a pole by pushing the cart left or right.", "14 algorithms"],
  ["go2-fall-recovery", "Go2 Fall Recovery", "A robot dog learns to stand up after a fall, in Isaac Lab.", "4 configurations"],
];
const exampleRequests = {};
function receiveExample(id, project) {
  exampleRequests[id]?.(project);
}
function loadExample(id) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    const finish = (settle, value) => {
      delete exampleRequests[id];
      script.remove();
      settle(value);
    };
    exampleRequests[id] = (project) => finish(resolve, project);
    script.onerror = () => finish(reject, Error("Could not load this example."));
    script.src = "assets/examples/" + id + ".js";
    document.head.append(script);
  });
}
async function openExample(id) {
  const saved = db.projects.findIndex((p) => p.example === id);
  if (saved >= 0) return switchProject(saved);
  if (exampleRequests[id]) return;
  const card = $(`[data-example="${id}"]`);
  card?.setAttribute("aria-busy", "true");
  try {
    const project = await loadExample(id);
    if (!valid(project) || !validStudio(project)) throw Error("This example is not valid.");
    project.example = id;
    setup(project);
    db.projects.push(project);
    try {
      cloud.store(db, true);
    } catch {
      db.projects.pop();
      throw Error("Not enough browser storage. Export and delete a project, then try again.");
    }
    // Keep the current page if the user has moved on while the file was loading.
    if (document.body.className === "home") switchProject(db.projects.length - 1);
    else save();
  } catch (error) {
    toast(error.message);
  } finally {
    card?.removeAttribute("aria-busy");
  }
}
function exampleGallery() {
  return `<section class="examples"><h2>Examples</h2><p>Open one to explore it. You get your own copy to edit.</p>
    <div class="exampleGallery">${exampleProjects.map(([id, name, text, size]) => {
      const opened = db.projects.some((p) => p.example === id);
      return `<button data-example="${id}" onclick="openExample('${id}')"><b>${name}</b><span>${text}</span>
        <small>${size}${opened ? "<i>In My projects</i>" : ""}</small></button>`;
    }).join("")}</div></section>`;
}
