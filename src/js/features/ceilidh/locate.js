/** Va à la figure d'un morceau et propose de le remplacer, en voyant où il est joué. */
import { notify, saveData } from "../../bridges/common.js";
import { getLineKey } from "./model/knowledge.js";
import { openPicker } from "./picker.js";
import { getOpenProgram, state } from "./state.js";

const LOCATED = "is-located";

/** `line` : voir listKnowledge ; `redraw` affiche le set choisi dans `state`. */
export function replaceInFigure({ key, set: { uid }, number }, redraw) {
  // Une synchro a pu changer le programme depuis : la figure est cherchée de nouveau.
  const { sets } = getOpenProgram();
  const set = sets.find((other) => other.uid === uid);
  const figure = set?.figs[number - 1];
  const replaced = figure?.items.find((item) => getLineKey(item, figure) === key);
  if (!replaced) {
    notify("Ce morceau vient d’être changé par quelqu’un d’autre.");
    return;
  }
  state.set = sets.indexOf(set);
  redraw();
  show(number);
  openPicker(figure, number, {
    replaced,
    onClose() {
      saveData();
      redraw();
      show(number);
    },
  });
}

function show(number) {
  const card = document.querySelectorAll(".ceilidh-figure")[number - 1];
  card?.classList.add(LOCATED);
  card?.scrollIntoView({ block: "center" });
}
