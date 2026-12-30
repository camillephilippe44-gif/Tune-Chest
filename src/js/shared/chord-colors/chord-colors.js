/**
 * Couleur d'un accord, pour insister dessus. Elle s'écrit comme les décalages, par un signe après le
 * nom de l'accord (js/shared/chord-timing.js) : elle le suit quand on le copie ou le transpose.
 */
import { readChordTiming, setChordColor } from "../chord-timing.js";

const CHORD_COLORS = [
  { sign: "", name: "black", label: "Noir" },
  { sign: "!", name: "red", label: "Rouge" },
  { sign: "=", name: "blue", label: "Bleu" },
  { sign: "~", name: "green", label: "Vert" },
  { sign: "&", name: "violet", label: "Violet" },
];

/** Nom de la couleur, pour le dessin ; rien si l'accord est en noir. */
export const getColorName = (sign) =>
  CHORD_COLORS.find((color) => color.sign === sign && sign)?.name;

/** Pastilles à toucher. `chord` : accord à colorer ; `onChange` reçoit de quoi le changer. */
export function createColorDots(chord, onChange) {
  const current = chord ? readChordTiming(chord).color : null;
  return createDots(
    ({ sign }) => sign === current,
    ({ sign }) => onChange((written) => setChordColor(written, sign)),
  );
}

/** Les mêmes pour un titre : `current` et `onChoose(name)` sont des noms, « » pour la couleur normale. */
export const createTextColorDots = (current, onChoose) =>
  createDots(
    ({ sign, name }) => (sign ? name : "") === (current || ""),
    ({ sign, name }) => onChoose(sign ? name : ""),
  );

function createDots(isCurrent, onChoose) {
  return CHORD_COLORS.map((color) => {
    const { name, label } = color;
    const button = document.createElement("button");
    button.className = "chord-color-dot";
    button.dataset.color = name;
    button.title = label;
    button.ariaLabel = label;
    button.ariaPressed = String(isCurrent(color));
    button.addEventListener("click", () => onChoose(color));
    return button;
  });
}
