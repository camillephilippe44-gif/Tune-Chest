/** Accords d'une même ligne à la même hauteur, au-dessus des barres de croches. */
const MARGIN = 2;
const LINE_CLASS = /abcjs-l(\d+)/;

/** `root` : élément où la partition est dessinée. */
export function alignChords(root) {
  const lines = new Map();
  for (const chord of root?.querySelectorAll?.("text.abcjs-chord") || []) {
    const line = LINE_CLASS.exec(chord.getAttribute("class"))?.[1] || "0";
    lines.set(line, [...(lines.get(line) || []), chord]);
  }
  for (const chords of lines.values()) {
    const heights = chords
      .map((chord) => parseFloat(chord.getAttribute("y")))
      .filter(Number.isFinite);
    if (!heights.length) continue;
    const top = Math.min(...heights) - MARGIN;
    for (const chord of chords) chord.setAttribute("y", top);
  }
}
