// Legacy imports only. New examples come from the Python run.
// Fixed teaching example. Its reference run is independent of editable notes.
let legacyLake;
function getLegacyLake(){
  if(legacyLake)return legacyLake;
  const tiles = "SFFFFHFHFFFHHFFG";
  const directions = ["Left", "Down", "Right", "Up"];
  const q = Array.from({ length: 16 }, () => [0, 0, 0, 0]);
  let seed = 42;
  const random = () =>
    (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  function move(s, a) {
    return [
      s % 4 ? s - 1 : s,
      s < 12 ? s + 4 : s,
      s % 4 < 3 ? s + 1 : s,
      s >= 4 ? s - 4 : s,
    ][a];
  }
  const terminal = (s) => "HG".includes(tiles[s]);
  const best = (s) => q[s].indexOf(Math.max(...q[s]));
  for (let episode = 0; episode < 5000; episode++) {
    let s = 0;
    for (let t = 0; t < 6; t++) {
      const ties = q[s]
        .map((v, a) => a)
        .filter((a) => q[s][a] === Math.max(...q[s]));
      const a =
        random() < 0.3
          ? Math.floor(random() * 4)
          : ties[Math.floor(random() * ties.length)];
      const next = move(s, a);
      const target = terminal(next)
        ? Number(next === 15)
        : 0.9 * Math.max(...q[next]);
      q[s][a] += 0.5 * (target - q[s][a]);
      s = next;
      if (terminal(s)) break;
    }
  }
  const path = [0];
  while (path.length <= 6 && !terminal(path.at(-1))) {
    const s = path.at(-1);
    path.push(move(s, best(s)));
  }
  return legacyLake={ tiles, directions, path, q, best };
}
function lakeNotes(key, i) {
  const { path, q, best, directions } = getLegacyLake();
  const t = ["action", "transition", "reward", "done", "info"].includes(key)
    ? i - 1
    : i;
  const s = path[t],
    next = path[t + 1];
  if (s === undefined) return [];
  const a = best(s),
    end = next === 15;
  if (next === undefined) return [];
  switch (key) {
    case "policy":
      return q[s].map((v, j) => [
        directions[j],
        "Q(" + s + ", " + j + ") = " + v.toFixed(5),
        j === a
          ? "Selected maximum"
          : v === q[s][a]
            ? "Equal value"
            : "Lower value",
      ]);
    case "action":
      return [["Direction", a + " = " + directions[a], "From cell " + s]];
    case "done":
      return [
        ["Terminated", String(end), end ? "Goal reached" : "Continue playing"],
        ["Truncated", "false", "No interruption"],
      ];
    default:
      return [];
  }
}
