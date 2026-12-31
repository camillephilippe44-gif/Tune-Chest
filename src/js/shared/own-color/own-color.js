/**
 * « Autre couleur » : la palette de l'appareil, pour choisir n'importe quelle couleur. La dernière
 * choisie est gardée, et reste proposée partout.
 */
import { loadTemplates, setCssVariables } from "../dom.js";
import { readSettingText, writeSettingText } from "../storage.js";
import html from "./own-color.html";

const render = loadTemplates(html);
const KEY = "tc_mycolor";
const HEX_COLOR = /^#[0-9a-f]{6}$/;
const FIRST_PROPOSED = "#e8710a";

export const isOwnColor = (color) => HEX_COLOR.test(color || "");

/** Dernière couleur choisie dans la palette, ou rien. */
export function getOwnColor() {
  const color = readSettingText(KEY);
  return isOwnColor(color) ? color : "";
}

/** Bouton de la palette ; `onChoose` reçoit la couleur (`#rrggbb`) une fois la palette fermée. */
export function createColorPicker(onChoose) {
  const { picker, input } = render("own-color").refs;
  let picked = "";
  input.value = getOwnColor() || FIRST_PROPOSED;
  input.addEventListener("input", () => {
    picked = input.value.toLowerCase();
    setCssVariables(picker, { "--picked": picked });
    picker.classList.add("is-picked");
  });
  // Selon l'appareil, la palette se ferme avec l'un ou l'autre.
  for (const type of ["change", "blur"]) input.addEventListener(type, finish);
  return picker;

  function finish() {
    if (!isOwnColor(picked)) return;
    const color = picked;
    picked = "";
    picker.classList.remove("is-picked");
    writeSettingText(KEY, color);
    onChoose(color);
  }
}
