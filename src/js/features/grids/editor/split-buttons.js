/** Découpages d'une mesure, à choisir avant d'y écrire ses accords. */
import { SPLITS } from "../../../shared/music/bar-places.js";
import { createSplitIcon, splitBar } from "../drawing/diagonal-bar.js";
import { countBeats } from "../model/diagonals.js";
import { BARS, GRID, preferences } from "./preferences.js";

const isThirds = ({ shape }) => shape.includes("/3");

/** Rend la fonction qui redessine les boutons. */
export function mountSplits(container, editor) {
  const { ts: meter } = editor.grid;
  const isTriple = countBeats(meter) === 3;
  const splits = SPLITS.filter((split) => split.shape === "1" || isThirds(split) === isTriple);
  const buttons = splits.map(({ shape, beats }) => {
    const button = document.createElement("button");
    button.append(createSplitIcon(shape));
    button.ariaLabel = `Découper la mesure : ${shape.replace(/,/g, " + ")}`;
    button.title = button.ariaLabel;
    button.addEventListener("click", () => editor.chooseSplit(beats));
    return button;
  });
  container.append(...buttons);

  return () => {
    container.hidden = [BARS, GRID].includes(preferences.tab);
    const { bar } = editor.getPlaces();
    const { shape } = splitBar(bar.length ? bar : [""], meter);
    buttons.forEach((button, index) => {
      const isOn = splits[index].shape === shape;
      button.classList.toggle("p", isOn);
      button.ariaPressed = String(isOn);
    });
  };
}
