const textRows = (rows, n) =>
  Array.isArray(rows) &&
  rows.every(
    (r) =>
      Array.isArray(r) &&
      r.length === n &&
      r.every((v) => typeof v === "string"),
  );
function validTables(n) {
  return (
    (n.showDetails === undefined || typeof n.showDetails === "boolean") &&
    (!n.table || textRows(n.table, 3)) &&
    (!n.columns || textRows(n.columns, 2)) &&
    (n.tableTitle === undefined || typeof n.tableTitle === "string")
  );
}
function validDiagram(e) {
  if (e.schemaVersion === undefined) return !e.run && !e.display && !e.notes;
  return (
    e.schemaVersion === 1 &&
    validAlgorithms(e.algorithms) &&
    e.display &&
    e.notes &&
    e.layouts &&
    Object.values(e.display).every((v) => typeof v === "string") &&
    Object.values(e.notes).every((r) => textRows(r, 3)) &&
    (!e.run || validRun(e.run)) &&
    (e.otherRuns===undefined || (Array.isArray(e.otherRuns) && e.otherRuns.every(validRun)))
  );
}
function validRun(r) {
  return r && (r.firstStep===undefined || (Number.isInteger(r.firstStep)&&r.firstStep>=1&&r.firstStep+r.moves?.length<=501)) && ["algorithm","parameters"].every(k=>r[k]===undefined || typeof r[k]==="string") && Array.isArray(r.moves) && r.moves.length<=500 && (r.columns===undefined
      ? typeof r.metric==="string" && textRows(r.moves,4)
      : Array.isArray(r.columns) && r.columns.every(c=>typeof c==="string" && c.trim()) &&
        textRows(r.moves,3+r.columns.length)) &&
    validFrames(r.frames) && (!r.reset || validFrames([r.reset])) &&
    ["title","start","end","map","legend","description"].every(k=>typeof r[k]==="string");
}
