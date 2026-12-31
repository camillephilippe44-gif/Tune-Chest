/**
 * Couleur d'un accord, pour insister dessus. Elle s'écrit comme les décalages, par un signe après le
 * nom de l'accord (js/shared/chord-timing.js) : elle le suit quand on le copie ou le transpose.
 */
import { readChordTiming, setChordColor } from "../chord-timing.js";
import { updateCssVariables } from "../dom.js";
import { createColorPicker, getOwnColor, isOwnColor } from "../own-color/own-color.js";

const NORMAL = "black";
const CHORD_COLORS = [
  { sign: "", name: NORMAL, label: "Noir" },
  { sign: "!", name: "red", label: "Rouge" },
  { sign: "=", name: "blue", label: "Bleu" },
  { sign: "~", name: "green", label: "Vert" },
  { sign: "&", name: "violet", label: "Violet" },
];

const LAST_CHOSEN = "Ma dernière couleur";

/** Couleur écrite après un accord : un nom de CHORD_COLORS, ou `#rrggbb` ; rien en noir. */
export function getColorName(sign) {
  if (sign.startsWith("{")) return `#${sign.slice(1, -1)}`;
  return CHORD_COLORS.find((color) => color.sign === sign && sign)?.name;
}
const writeOwnSign = (color) => `{${color.slice(1)}}`;

/** Montre `element` dans cette couleur : un nom, `#rrggbb`, ou rien. */
export function showColor(element, color) {
  const isOwn = isOwnColor(color);
  if (color) element.dataset.color = isOwn ? "own" : color;
  else delete element.dataset.color;
  updateCssVariables(element, { "--chord-color": isOwn ? color : "" });
}

/** Pastilles à toucher. `chord` : accord à colorer ; `onChange` reçoit de quoi le changer. */
export function createColorDots(chord, onChange) {
  const sign = chord ? readChordTiming(chord).color : null;
  const current = sign ? getColorName(sign) : sign;
  return createDots(current, (color) => {
    const chosen = CHORD_COLORS.find(({ name }) => name === color);
    onChange((written) => setChordColor(written, chosen ? chosen.sign : writeOwnSign(color)));
  });
}

/** Les mêmes pour un titre ; `onChoose` reçoit la couleur, « » pour la couleur normale. */
export const createTextColorDots = (current, onChoose) =>
  createDots(current || "", (color) => onChoose(color === NORMAL ? "" : color));

/** `current` : couleur en place, « » pour la normale, `null` s'il n'y a rien à colorer. */
function createDots(current, onChoose) {
  const last = isOwnColor(current) ? current : getOwnColor();
  const colors = [...CHORD_COLORS, ...(last ? [{ name: last, label: LAST_CHOSEN }] : [])];
  return [...colors.map(createDot), createColorPicker(onChoose)];

  function createDot({ name, label }) {
    const button = document.createElement("button");
    button.className = "chord-color-dot";
    showColor(button, name);
    button.title = label;
    button.ariaLabel = label;
    button.ariaPressed = String(name === (current === "" ? NORMAL : current));
    button.addEventListener("click", () => onChoose(name));
    return button;
  }
}
