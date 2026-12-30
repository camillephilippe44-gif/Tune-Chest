/** Diagrammes posés au-dessus d'une ligne de la grille : chacun à l'aplomb de sa mesure. */
import { createSmallDiagram } from "../../../bridges/diagrams.js";
import { updateCssVariables } from "../../../shared/dom.js";
import { SAME_CHORD, SILENCE, stripChordTiming } from "../../../shared/chord-timing.js";

/**
 * `row` : la ligne dessinée ; `getChords(index)` : accords d'une mesure, tels qu'on les lit. Un
 * accord déjà montré juste avant, sur la même ligne, n'est pas redessiné.
 */
export function createDiagramRow(row, { grid, getChords }) {
  const line = document.createElement("div");
  line.className = "grid-diagram-row";
  let shown = "";
  for (const cell of row.children) {
    const box = document.createElement("div");
    const isBar = cell.matches(".grid-bar");
    box.className = isBar ? "bar-diagrams" : "row-repeat";
    const { widening } = cell.dataset;
    if (widening) updateCssVariables(box, { "--widening": widening });
    const chords = cell.dataset.bar ? getChords(Number(cell.dataset.bar)) : [];
    for (const name of chords.map(stripChordTiming)) {
      if (!name || name === SAME_CHORD || name === SILENCE || name === shown) continue;
      shown = name;
      const diagram = createSmallDiagram(grid, name);
      if (diagram) box.append(diagram);
    }
    line.append(box);
  }
  return line;
}
