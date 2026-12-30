/** Découpages d'une mesure, à choisir avant d'y écrire ses accords. */
import { SPLITS } from "../../../shared/music/bar-places.js";
import { createSplitIcon, splitBar } from "../drawing/diagonal-bar.js";
import { countBeats } from "../model/diagonals.js";
import { setDiagonal, settings } from "../settings.js";
import { GRID, preferences } from "./preferences.js";

const isThirds = ({ shape }) => shape.includes("/3");

/** Rend la fonction qui redessine les boutons. */
export function mountSplits(container, editor) {
  const { ts: meter } = editor.grid;
  const isTriple = countBeats(meter) === 3;
  const splits = SPLITS.filter((split) => split.shape === "1" || isThirds(split) === isTriple);
  const buttons = splits.map(({ shape, beats }) => {
    const button = document.createElement("button");
    button.ariaLabel = `Découper la mesure : ${shape.replace(/,/g, " + ")}`;
    button.title = button.ariaLabel;
    button.addEventListener("click", () => editor.chooseSplit(beats));
    return button;
  });
  const style = createStyleButton(() => {
    setDiagonal(!settings.isDiagonal);
    editor.redraw();
  });
  container.append(...buttons, style);
  let drawnStyle = null;

  return () => {
    drawIcons();
    style.classList.toggle("p", settings.isDiagonal);
    style.ariaPressed = String(settings.isDiagonal);
    container.hidden = preferences.tab === GRID;
    const { bar } = editor.getPlaces();
    const { shape } = splitBar(bar.length ? bar : [""], meter);
    buttons.forEach((button, index) => {
      const isOn = splits[index].shape === shape;
      button.classList.toggle("p", isOn);
      button.ariaPressed = String(isOn);
    });
  };

  /** Les dessins suivent l'affichage choisi, classique ou en diagonales. */
  function drawIcons() {
    if (drawnStyle === settings.isDiagonal) return;
    drawnStyle = settings.isDiagonal;
    buttons.forEach((button, index) => {
      button.replaceChildren(createSplitIcon(splits[index].shape));
    });
  }
}

/** « ⧄ » : mesures en diagonales, ou cases classiques. */
function createStyleButton(onClick) {
  const button = document.createElement("button");
  button.textContent = "⧄";
  button.title = "Mesures en diagonales, ou cases classiques";
  button.ariaLabel = button.title;
  button.addEventListener("click", onClick);
  return button;
}
