function classDiagram(rows, layout) {
  if (!rows.length) return "<p>Add the first class for this environment.</p>";
  const levels = [],
    nodes = [];
  const palette = {
    classe: "#2864bf",
    configurazione: "#7542bd",
    funzione: "#ac570c",
    dati: "#13805c",
    class: "#2864bf",
    config: "#7542bd",
    function: "#ac570c",
    data: "#13805c",
    "abstract class": "#475d79",
    "your class": "#c02f6b",
    "your config": "#c02f6b",
    "your function": "#c02f6b",
  };
  function visit(parent, depth) {
    rows.forEach(([name, type, attrs, methods, ref, relation, file], id) => {
      if (ref !== parent) return;
      const color = Object.hasOwn(palette, type) ? palette[type] : "#475d79";
      let h = 24,
        body = textAt(146, h, "«" + type + "»", color, 13, 550);
      function section(value, weight, sz, center = false) {
        if (!value) return;
        if (!center) {
          h += 10;
          body += `<path d="M0 ${h}H292" stroke="${color}" opacity=".28"/>`;
        }
        for (const line of lines(value, 260, sz)) {
          h += sz + 7;
          body += textAt(
            center ? 146 : 15,
            h,
            line,
            center ? color : "#30415b",
            sz,
            weight,
            false,
            center ? "middle" : "start",
            value===file?"File":center?"Classe":"code",
          );
        }
        h += 5;
      }
      section(name, 700, 17, true);
      const titleH = h + 9;
      section(attrs, 450, 14);
      section(methods, 550, 14);
      section(file, 450, 12);
      const n = { id, body, h: h + 10, color, titleH, ref, relation };
      nodes[id] = n;
      (levels[depth] ??= []).push(n);
      visit(String(id), depth + 1);
    });
  }
  visit("", 0);
  // Automatic positions first. Saved positions replace them.
  const w = Math.max(...levels.map((l) => l.length)) * 336 + 32;
  let y = 24;
  levels.forEach((level) => {
    level.forEach((n, j) => {
      n.x = (w - level.length * 336) / 2 + 22 + j * 336;
      n.y = y;
    });
    y += Math.max(...level.map((n) => n.h)) + 96;
  });
  if (layout) placeSaved(nodes, layout);
  umlNodes = nodes;
  const box = umlBounds(nodes);
  const cards = nodes
    .map(
      (n) =>
        `<g transform="translate(${n.x} ${n.y})" class="umlNode" data-node="${n.id}" role="button" tabindex="0" onclick="editClass(${n.id})" onkeydown="if(event.key==='Enter')editClass(${n.id})">${rect(0, 0, 292, n.h, n.color, "white", 10, 1.6)}<rect width="292" height="${n.titleH}" rx="10" fill="${n.color}" opacity=".07"/>${n.body}</g>`,
    )
    .join("");
  return `<svg class="modelChart" width="${box.w}" height="${box.h}" viewBox="${box.x} ${box.y} ${box.w} ${box.h}"><g id="umlEdges">${umlEdges(nodes)}</g>${cards}</svg>`;
}
let umlNodes = [];
function umlBounds(nodes) {
  const x = Math.min(...nodes.map((n) => n.x)) - 22,
    y = Math.min(...nodes.map((n) => n.y)) - 24;
  return {
    x,
    y,
    w: Math.max(...nodes.map((n) => n.x)) + 314 - x,
    h: Math.max(...nodes.map((n) => n.y + n.h)) + 24 - y,
  };
}
// Elements added after a manual arrangement go under their parent, in the first free place.
function placeSaved(nodes, layout) {
  const placed = [];
  const place = (n, x, y) => {
    n.x = x;
    n.y = y;
    placed.push(n);
  };
  nodes.forEach((n, i) => layout[i] && place(n, ...layout[i]));
  const waiting = nodes.filter((n, i) => !layout[i]);
  while (waiting.length) {
    const k = Math.max(0, waiting.findIndex((n) => n.ref === "" || placed.includes(nodes[n.ref])));
    const [n] = waiting.splice(k, 1), parent = nodes[n.ref];
    let x = parent ? parent.x : Math.max(...placed.map((p) => p.x), -336) + 336;
    const y = parent ? parent.y + parent.h + 96 : 24;
    let hit;
    while ((hit = placed.find((p) => Math.abs(p.x - x) < 310 && y < p.y + p.h + 20 && p.y < y + n.h + 20)))
      x = hit.x + 336;
    place(n, x, y);
  }
}
// Connect facing sides, so arrows stay readable wherever the boxes are.
function umlEdges(nodes) {
  let html = "";
  for (const n of nodes) {
    if (n.ref === "") continue;
    const p = nodes[n.ref],
      inherit = /estende|extends|inherits/i.test(n.relation);
    const side = (c) =>
      c.y >= p.y + p.h + 40 ? "below" : c.y + c.h + 40 <= p.y ? "above"
        : c.x + 146 < p.x + 146 ? "left" : "right";
    const where = side(n);
    const siblings = nodes
      .filter((v) => v.ref === n.ref && side(v) === where)
      .sort((a, b) => a.x - b.x || a.y - b.y);
    const index = siblings.indexOf(n),
      spread = (index + 1) / (siblings.length + 1) - 0.5;
    let path, tip, turn, lx, ly;
    if (where === "below" || where === "above") {
      const down = where === "below",
        cx = n.x + 146,
        px = p.x + 146 + spread * 240,
        from = down ? n.y : n.y + n.h,
        to = down ? p.y + p.h : p.y,
        s = down ? 1 : -1;
      const gap = Math.abs(from - to);
      const mid = gap < 90 ? (from + to) / 2 : from - s * (52 + (index % 4) * 7);
      path = `M${cx} ${from}V${mid}H${px}V${to + 12 * s}`;
      tip = [px, to];
      turn = down ? 0 : 180;
      lx = cx;
      ly = gap < 90 ? mid : from - s * 29;
    } else {
      const right = where === "right",
        cy = n.y + n.h / 2,
        py = p.y + p.h / 2 + spread * Math.min(200, p.h - 40),
        from = right ? n.x : n.x + 292,
        to = right ? p.x + 292 : p.x,
        s = right ? 1 : -1,
        mid = (from + to) / 2;
      path = `M${from} ${cy}H${mid}V${py}H${to + 12 * s}`;
      tip = [to, py];
      turn = right ? -90 : 90;
      lx = mid;
      ly = (cy + py) / 2;
    }
    html += `<path d="${path}" fill="none" stroke="${p.color}" stroke-width="2" ${inherit ? "" : 'stroke-dasharray="6 4"'}/><path transform="translate(${tip[0]} ${tip[1]}) rotate(${turn})" d="M0 0l-7 13h14Z" fill="${inherit ? "white" : p.color}" stroke="${p.color}" stroke-width="2"/>`;
    if (n.relation) {
      ink.font = "600 14px Inter,Arial";
      const width = Math.min(280, ink.measureText(n.relation).width + 14);
      html +=
        rect(lx - width / 2, ly - 13, width, 26, "none", "#f8faff", 4, 0) +
        textAt(lx, ly + 5, n.relation, p.color, 14, 600);
    }
  }
  return html;
}
