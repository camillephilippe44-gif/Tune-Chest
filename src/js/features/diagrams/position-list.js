/** Bas de l'éditeur : positions courantes de l'accord, puis toutes les autres sur le manche. */
import { writeFrets } from "../../shared/legacy-chords.js";
import { drawChord } from "./chord-drawing.js";
import { groupByNeckArea } from "./chord-shape.js";
import { render } from "./templates.js";

const COMMON_COUNT = 6;

export function createPositions(view) {
  const { positions, showsAllPositions } = view.editor;
  if (!positions.length) return "";
  const { content, refs } = render("positions");
  const hasMore = positions.length > COMMON_COUNT;
  refs.title.textContent = hasMore ? "Positions les plus courantes" : "Positions";
  refs.common.append(...createButtons(positions.slice(0, COMMON_COUNT), view));
  if (hasMore && showsAllPositions) {
    refs.others.replaceWith(...createNeckAreas(positions.slice(COMMON_COUNT), view));
  } else {
    refs.others.remove();
  }
  if (!hasMore || showsAllPositions) {
    refs.more.remove();
    return content;
  }
  refs.more.textContent = `▾ Toutes les positions sur le manche (${positions.length})`;
  refs.more.addEventListener("click", () => {
    view.editor.showsAllPositions = true;
    view.redraw();
  });
  return content;
}

function createNeckAreas(positions, view) {
  return groupByNeckArea(positions).map(({ label, positions: list }) => {
    const { content, refs } = render("neck-area");
    refs.title.textContent = label;
    refs.list.append(...createButtons(list, view));
    return content;
  });
}

function createButtons(positions, { editor, redraw }) {
  const current = writeFrets(editor.frets);
  return positions.map((frets) => {
    const { button } = render("chord").refs;
    button.classList.toggle("on", writeFrets(frets) === current);
    button.append(drawChord(editor.name, frets));
    button.addEventListener("click", () => {
      editor.usePosition(frets);
      redraw();
    });
    return button;
  });
}
