// Display conventions for the Go2 example. The underlying simulator may carry additional state.
const rewardFormula = "Rₜ = Δt × Σᵢ (wᵢ × rᵢ)";
const stateRows = [
  ["base_pos", "", "Posizione della base in metri", "p", "3", "", ""],
  [
    "base_quat",
    "",
    "Orientamento della base come quaternione",
    "Q",
    "4",
    "",
    "",
  ],
  ["base_lin_vel", "", "Velocità lineare della base in m/s", "v", "3", "", ""],
  [
    "base_ang_vel",
    "",
    "Velocità angolare della base in rad/s",
    "ω",
    "3",
    "",
    "",
  ],
  ["joint_pos", "", "Posizioni dei giunti in rad", "q", "12", "", ""],
  ["joint_vel", "", "Velocità dei giunti in rad/s", "q̇", "12", "", ""],
];
const signals = {
  base_ang_vel: ["ω", "", "Velocità angolare della base"],
  projected_gravity: ["g", "", "Gravità nel riferimento della base"],
  joint_pos: ["q", "q − q₀", "Posizione relativa dei giunti"],
  joint_vel: ["q̇", "q̇ − q̇₀", "Velocità relativa dei giunti"],
  last_action: ["aₜ₋₁", "", "Ultimo comando applicato"],
};
const terms = {
  upright: [
    "Orientamento verticale",
    "(1 − g_z) / 2",
    "g_z è la componente verticale della gravità nel riferimento della base. Vale −1 se il robot è diritto.",
  ],
  height: [
    "Altezza raggiunta",
    "clip((h − 0.057) / 0.213, 0, 1) × max(0, −g_z)",
    "h è l’altezza in metri. Il progresso tra 0.057 e 0.270 m conta soltanto quando il robot si orienta verso l’alto.",
  ],
  posture: [
    "Vicinanza alla posa di riferimento",
    "exp(−‖q − q₀‖²) × max(0, −g_z)",
    "q contiene le posizioni dei 12 giunti. q₀ è la posa di riferimento.",
  ],
  standing: [
    "Robot in piedi e stabile",
    "𝟙[standing]",
    "Vale 1 se altezza ≥ 0.24 m, inclinazione ≤ 15°, forza su ciascun piede ≥ 1 N, velocità lineare ≤ 0.3 m/s e angolare ≤ 0.5 rad/s. Altrimenti vale 0.",
  ],
  torques: [
    "Coppie dei motori",
    "‖τ‖²",
    "Somma dei quadrati delle coppie applicate ai giunti.",
  ],
  joint_acc: [
    "Accelerazione dei giunti",
    "‖q̈‖²",
    "Somma dei quadrati delle accelerazioni articolari.",
  ],
  action_rate: [
    "Variazione del comando",
    "‖aₜ − aₜ₋₁‖²",
    "Differenza quadratica tra l’azione corrente e la precedente.",
  ],
  joint_limits: [
    "Superamento dei limiti di posizione",
    "Σⱼ [max(0, qₘᵢₙ,ⱼ − qⱼ) + max(0, qⱼ − qₘₐₓ,ⱼ)]",
    "Per ciascun giunto j si misura l’eccesso oltre i limiti di posizione.",
  ],
  joint_overspeed: [
    "Eccesso di velocità articolare",
    "Σⱼ max(0, |q̇ⱼ| − v_lim,ⱼ)",
    "v_lim,ⱼ indica il limite di velocità del motore j.",
  ],
  trunk_impact: [
    "Impatto sul tronco",
    "Σⱼ max(0, Fⱼ − 150) / 150",
    "Fⱼ è il modulo della forza di contatto in newton. Conta solo la parte oltre 150 N.",
  ],
};
// Upgrade matching sample defaults once, leaving custom rows, weights and formulas intact.
function upgradeSample(p) {
  if (p.notationVersion === 1) return;
  p.notationVersion = 1;
  if (
    !p.views[1].nodes.some((n) => n.id === "ground") ||
    !p.views[0].nodes.some((n) => n.id === "w")
  )
    return;
  const originals = example().views[0].nodes;
  const all = p.views.flatMap((v) => v.nodes);
  for (const env of p.environments) {
    const { fields, overrides } = env.episode;
    for (const n of [
      fields.state,
      ...Object.entries(overrides)
        .filter(([id]) => id.endsWith(":state"))
        .map(([, n]) => n),
    ]) {
      if (n.formula === "s = (p, q, v, ω, qⱼ, vⱼ)" && !n.rows.length) {
        n.rows = structuredClone(stateRows);
        n.formula = "s = (p, Q, v, ω, q, q̇)";
        if (
          n.desc ===
          "Posizione, orientamento e velocità della base e dei giunti"
        )
          n.desc = "Stato fisico del robot";
        n.explanation ||=
          "Il quaternione Q usa quattro componenti per l’orientamento. La tabella riassume lo stato fisico e non include la memoria interna del simulatore.";
      }
    }
    all.push(...Object.values(fields), ...Object.values(overrides));
  }
  for (const n of new Set(all)) {
    const original = originals.find((o) => o.id === n.id && o.type === n.type);
    if (!original) continue;
    if (n.desc === original.desc) n.desc = breakLines(n.desc);
    if (n.formula === original.formula)
      n.formula =
        n.type === "reward"
          ? rewardFormula
          : n.formula.replaceAll(" · ", " × ");
    n.rows = n.rows.map((row) => {
      if(row.length===8)return row;
      const [key, v, desc, symbol, dim, formula, notes] = rowParts(
        row,
        n.type === "reward",
      );
      const old = original.rows.find((r) => r[0] === key);
      if (!old) return row;
      if (n.type === "reward" && Object.hasOwn(terms, key)) {
        const [d, f, note] = terms[key];
        const same = formula === old[2];
        return [
          key,
          v,
          desc || d,
          symbol,
          dim || "1",
          same ? f : formula,
          notes || (same ? note : ""),
        ];
      }
      if (n.type === "obs" && Object.hasOwn(signals, key)) {
        const [sym, f, d] = signals[key];
        return [
          key,
          v,
          desc === old[2]
            ? breakLines(old[2]).replace(old[2].split(" · ")[0], d)
            : desc,
          symbol === "q − q₀" && !formula ? "q" : symbol || sym,
          dim,
          formula || f,
          notes,
        ];
      }
      if (n.type === "action")
        return [key, v, desc, symbol || "aₜ", dim, formula, notes];
      return desc === old[2]
        ? [key, v, breakLines(desc), symbol, dim, formula, notes]
        : row;
    });
  }
}
function breakLines(s) {
  return s.replace(/ *[·•] */g, "\n");
}
function timing(step) {
  const vals = Object.fromEntries(step.rows.map(([k, v]) => [k, v]));
  const dt = Number(
    (vals["sim.dt"] ?? vals["Physics dt"])?.trim().replace(/\s*s$/, "").replace(",", "."),
  );
  const count = Number(vals.decimation ?? vals.Decimation);
  if (dt > 0 && Number.isInteger(count) && count > 0)
    return {
      seconds: +(dt * count).toPrecision(10),
      detail: dt + " s × " + count + " physics steps",
    };
  const hz = Number(
    vals.Controllo?.trim()
      .replace(/\s*Hz$/i, "")
      .replace(",", "."),
  );
  if (hz > 0)
    return { seconds: +(1 / hz).toPrecision(10), detail: "1 / " + hz + " Hz" };
}
function weighted(formula) {
  return [rewardFormula, "rₜ = Δt · ∑ᵢ wᵢ rᵢ"].includes(formula.trim());
}
function rewardGuide(time) {
  return `<section class="guide">
 <table class="reference"><thead><tr><th>Symbol</th><th>Meaning</th><th>How to use it</th></tr></thead><tbody>${rewardRows(
   time,
 )
   .map(
     (row) =>
       "<tr>" + row.map((v) => "<td>" + esc(v) + "</td>").join("") + "</tr>",
   )
   .join("")}</tbody></table>
 <div class="worked"><span>Try a row</span><select id="exampleTerm" aria-label="Sample term"></select><label>Sample rᵢ<input type="number" step="any" id="sampleTerm" value="1"></label><output id="contribution"></output></div>
 </section>`;
}
function updateGuide(rows, time) {
  const guide = $(".guide");
  if (!guide) return;
  guide.hidden = !weighted($("#formula").value);
  $("#weightedPreset").hidden = !!$("#formula").value.trim();
  const select = $("#exampleTerm"),
    sample = $("#sampleTerm");
  guide.querySelector(".worked").hidden = !rows.length;
  if (!rows.length) return;
  const chosen = select.selectedIndex;
  select.innerHTML = rows
    .map(
      (r, i) =>
        "<option>r" +
        sub(i + 1) +
        " — " +
        esc(r.querySelector("[name=variable]").value) +
        "</option>",
    )
    .join("");
  const standing = rows.findIndex(
    (r) => r.querySelector("[name=variable]").value === "standing",
  );
  select.selectedIndex =
    chosen >= 0 ? Math.min(chosen, rows.length - 1) : Math.max(0, standing);
  function calculate() {
    const idx = select.selectedIndex,
      weight = rows[idx].querySelector(".value").value;
    const val = sample.value,
      amount = +(
        (time?.seconds ?? 1) *
        Number(weight) *
        Number(val)
      ).toPrecision(8);
    $("#contribution").textContent =
      weight && val
        ? "Δt × w" +
          sub(idx + 1) +
          " × r" +
          sub(idx + 1) +
          " = " +
          (time ? time.seconds : "Δt") +
          " × " +
          weight +
          " × " +
          val +
          " = " +
          (time ? "" : "Δt × ") +
          amount
        : "Enter a weight and value";
  }
  select.onchange = sample.oninput = calculate;
  calculate();
}
