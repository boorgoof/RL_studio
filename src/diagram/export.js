function exportDialog() {
  modal(
    "Export",
    btn("FileJson", "Full project (JSON)", "exportJson()", true, "list") +
      btn("Download", "Current diagram (PNG)", "downloadScene()", true, "list"),
  );
}
async function downloadScene() {
  dlg.close();
  const drawing=scene===-1?timeline(ep().steps,false,null,true):size;
  const image = new Image(),
    out = document.createElement("canvas"),
    s = Math.min(2.5, 12000 / Math.max(drawing.w, drawing.h));
  out.width = Math.round(drawing.w * s);
  out.height = Math.round(drawing.h * s);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${out.width}" height="${out.height}" viewBox="0 0 ${drawing.w} ${drawing.h}">${drawing.html}</svg>`;
  image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  try {
    await image.decode();
    const ctx = out.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(image, 0, 0);
    const a = document.createElement("a");
    a.href = out.toDataURL();
    a.download =
      current().name +
      " - " +
      environment().name +
      " - " +
      (scene < 0 ? "Episode" : scene ? "Step " + scene : "Reset") +
      ".png";
    a.click();
  } catch {
    toast("Could not export the diagram");
  }
}
