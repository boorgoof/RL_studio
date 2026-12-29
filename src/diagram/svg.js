const blue = "#296ecb",
  green = "#105039",
  stateGreen = "#397925",
  stateFill = "#e2f6d5",
  stateBorder = "#68ad4e",
  red = "#c52a42",
  yellow = "#d59300",
  black = "#14171d",
  purple = "#804cce";
const sub = (i) => String(i).replace(/\d/g, (d) => "₀₁₂₃₄₅₆₇₈₉"[d]);
function textAt(
  x,
  y,
  v,
  color = black,
  font = 17,
  bold = 500,
  math = false,
  align = "middle",
  syntax = "",
) {
  return `<text x="${x}" y="${y}" text-anchor="${align}" fill="${color}" font-family="${math ? "Georgia,serif" : "Inter,Arial,sans-serif"}" font-size="${font}" font-weight="${bold}" font-style="${math ? "italic" : "normal"}">${syntax?codeSvg(v,syntax):esc(v)}</text>`;
}
function rect(x, y, w, h, stroke, fill, r = 10, sw = 2) {
  return `<rect class="target" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
}
function link(points, color, head = true, dash = false, large = false) {
  const [x, y] = points.at(-1),
    [u, v] = points.at(-2),
    angle = (Math.atan2(y - v, x - u) * 180) / Math.PI;
  const length = Math.hypot(x - u, y - v) || 1;
  const arrowSize = Math.min(large ? 20 : 10, length * 0.75);
  const shaft = points
    .slice(0, -1)
    .concat([
      [
        x - ((x - u) / length) * arrowSize * 0.8,
        y - ((y - v) / length) * arrowSize * 0.8,
      ],
    ]);
  return (
    `<polyline points="${(head ? shaft : points).join(" ")}" fill="none" stroke="${color}" stroke-linejoin="round" stroke-width="${large ? 4 : 2.4}" ${dash ? 'stroke-dasharray="6 5"' : ""}/>` +
    (head
      ? `<path d="M0 0L-10 -5V5Z" fill="${color}" transform="translate(${x} ${y}) rotate(${angle}) scale(${arrowSize / 10})"/>`
      : "")
  );
}
function hit(code, label, inside) {
  return `<g role="button" tabindex="0" data-go="${code}" aria-label="${esc(label)}"><title>${esc(label)}</title>${inside}</g>`;
}
function pi(x, y, i) {
  return hit(
    "policy:" + i,
    "Edit policy",
    `<circle class="target" cx="${x}" cy="${y}" r="19" fill="${black}" stroke="${black}"/>` +
      textAt(x, y + 7, "π", "white", 26, 500, true),
  );
}
