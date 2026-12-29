function classDiagram(rows) {
  if (!rows.length) return "<p>Add the first class for this environment.</p>";
  const levels = [],
    nodes = [];
  const palette = {
    classe: "#2864bf",
    configurazione: "#7542bd",
    funzione: "#ac570c",
    dati: "#13805c",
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
  const w = Math.max(...levels.map((l) => l.length)) * 336 + 32;
  let y = 24,
    edges = "",
    cards = "";
  levels.forEach((level) => {
    const height = Math.max(...level.map((n) => n.h));
    level.forEach((n, j) => {
      const x = (w - level.length * 336) / 2 + 22 + j * 336;
      n.center = x + 146;
      n.bottom = y + n.h;
      cards += `<g transform="translate(${x} ${y})" class="umlNode" role="button" tabindex="0" onclick="editClass(${n.id})" onkeydown="if(event.key==='Enter')editClass(${n.id})">${rect(0, 0, 292, n.h, n.color, "white", 10, 1.6)}<rect width="292" height="${n.titleH}" rx="10" fill="${n.color}" opacity=".07"/>${n.body}</g>`;
      if (n.ref === "") return;
      const p = nodes[n.ref],
        inherit = /estende|extends|inherits/i.test(n.relation);
      const siblings = level.filter((v) => v.ref === n.ref),
        port =
          p.center +
          ((siblings.indexOf(n) + 1) / (siblings.length + 1) - 0.5) * 240;
      const mid = y - 52 - (siblings.indexOf(n) % 4) * 7,
        tip = p.bottom;
      edges += `<path d="M${n.center} ${y}V${mid}H${port}V${tip + 12}" fill="none" stroke="${p.color}" stroke-width="2" ${inherit ? "" : 'stroke-dasharray="6 4"'}/><path d="M${port} ${tip}l-7 13h14Z" fill="${inherit ? "white" : p.color}" stroke="${p.color}" stroke-width="2"/>`;
      const label = n.relation;
      if (label)
        edges +=
          rect(n.center - 128, y - 42, 256, 26, "none", "#f8faff", 4, 0) +
          textAt(n.center, y - 24, label, p.color, 14, 600);
    });
    y += height + 96;
  });
  return `<svg class="modelChart" width="${w}" height="${y - 72}" viewBox="0 0 ${w} ${y - 72}">${edges}${cards}</svg>`;
}
