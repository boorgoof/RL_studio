const types = {
  reset: ["Reset", "RotateCcw", "#2966ea", "#edf4ff"],
  obs: ["Observation", "Eye", "#079669", "#e6faf2"],
  policy: ["Policy", "Network", "#8150e9", "#f3eeff"],
  action: ["Action", "Zap", "#db8405", "#fff6e3"],
  step: ["Step", "FastForward", "#2566de", "#eaf3ff"],
  reward: ["Reward", "Trophy", "#de5090", "#fff0f7"],
  done: ["Termination", "Flag", "#e24c50", "#ffefef"],
  info: ["Info", "Info", "#0899b2", "#e7fafd"],
  custom: ["Custom", "Box", "#637089", "#eff2f7"],
};
const uid = () => Math.random().toString(36).slice(2, 12);
const node = (
  id,
  type,
  x,
  y,
  desc = "",
  rows = [],
  formula = "",
  name = types[type][0],
) => ({ id, type, x, y, desc, rows, formula, name });
const graph = (nodes, edges) => ({ nodes, edges });
const project = (name) => ({
  name,
  views: [graph([], []), graph([], []), graph([], [])],
});
function example() {
  const p = project("Go2 Fall Recovery");
  const obs = node("o", "obs", 350, 0, "", [
    [
      "base_ang_vel",
      "3",
      "Velocità angolare della base · rumore uniforme ±0.2",
    ],
    ["projected_gravity", "3", "Gravità nel frame della base · rumore ±0.05"],
    [
      "joint_pos",
      "12",
      "Posizioni relative ai valori di default · rumore ±0.01",
    ],
    ["joint_vel", "12", "Velocità relative dei giunti · rumore ±1.5"],
    ["last_action", "12", "Ultima azione applicata (actions)"],
  ]);
  const reset = node("r", "reset", 0, 30, "Inizializza la posa del robot", [
    ["Posa a terra", "50%", "Dal dataset di training"],
    ["Caduta libera", "50%", "Altezza casuale da 0.35 a 0.60 m"],
  ]);
  const policy = node(
    "p",
    "policy",
    700,
    -1,
    "MLP  ·  256 → 128 → 128",
    [],
    "aₜ = πθ(oₜ)",
  );
  const action = node(
    "a",
    "action",
    700,
    342,
    "Target di posizione dei giunti",
    [["joint_pos", "12", "Offset angolare per i 12 motori del Go2"]],
    "q* = q₀ + 0.5 · aₜ",
  );
  const step = node("s", "step", 350, 338, "Avanza la simulazione", [
    ["Physics dt", "0.005 s", "Passo del simulatore"],
    ["Decimation", "4", "Passi fisici per azione"],
    ["Controllo", "50 Hz", "Un’azione ogni 20 ms"],
  ]);
  const reward = node(
    "w",
    "reward",
    0,
    272,
    "",
    [
      ["upright", "1", "(1 − g_z) / 2"],
      ["height", "1", "clip((h − 0.057) / 0.213, 0, 1) · max(0, −g_z)"],
      ["posture", "0.5", "exp(−‖q − q₀‖²) · max(0, −g_z)"],
      ["standing", "2", "Indicatore di postura eretta, contatto e stabilità"],
      ["torques", "-2e-5", "‖τ‖²"],
      ["joint_acc", "-2.5e-7", "‖q̈‖²"],
      ["action_rate", "-0.01", "‖aₜ − aₜ₋₁‖²"],
      ["joint_limits", "-1", "Violazione dei limiti articolari"],
      ["joint_overspeed", "-0.1", "Σ max(0, |v| − v_lim)"],
      ["trunk_impact", "-0.5", "Σ max(0, F − 150) / 150"],
    ],
    "rₜ = Δt · ∑ᵢ wᵢ rᵢ",
  );
  const done = node("d", "done", 0, 452, "", [
    ["Timeout", "6 s", "300 step a 50 Hz · truncated"],
    [
      "Stato invalido",
      "h > 1 m",
      "Oppure NaN nella posizione della base · terminated",
    ],
  ]);
  p.views[0] = graph(
    [reset, obs, policy, action, step, reward, done],
    [
      ["r", "R", "o", "L", "o₀"],
      ["o", "R", "p", "L", "oₜ"],
      ["p", "B", "a", "T", "aₜ"],
      ["a", "L", "s", "R", "aₜ"],
      ["s", "T", "o", "B", "oₜ₊₁"],
      ["s", "L", "w", "R", ""],
      ["s", "L", "d", "R", ""],
    ],
  );
  p.views[1] = graph(
    [
      node(
        "start",
        "reset",
        0,
        178,
        "Campiona la posa iniziale",
        [],
        "reset_mixed()",
      ),
      node(
        "ground",
        "custom",
        350,
        0,
        "fallen_poses_train.npz",
        [
          ["Quota", "50%"],
          ["Yaw", "casuale"],
          ["Velocità", "0"],
        ],
        "",
        "Posa a terra",
      ),
      node(
        "drop",
        "custom",
        350,
        300,
        "Orientamento uniforme su SO(3)",
        [
          ["Quota", "50%"],
          ["Altezza", "0.35 – 0.6 m"],
          ["Offset giunti", "±0.8 rad"],
        ],
        "",
        "Caduta libera",
      ),
      { ...obs, x: 700, y: 123 },
    ],
    [
      ["start", "R", "ground", "L", ""],
      ["start", "R", "drop", "L", ""],
      ["ground", "R", "o", "L", ""],
      ["drop", "R", "o", "L", ""],
    ],
  );
  p.views[2] = graph(
    [
      { ...action, x: 0, y: 168 },
      { ...step, y: 150 },
      { ...obs, x: 700, y: 0 },
      { ...reward, x: 700, y: 290 },
      { ...done, x: 700, y: 470 },
    ],
    [
      ["a", "R", "s", "L", "aₜ"],
      ["s", "R", "o", "L", ""],
      ["s", "R", "w", "L", ""],
      ["s", "R", "d", "L", ""],
    ],
  );
  return structuredClone(p);
}
