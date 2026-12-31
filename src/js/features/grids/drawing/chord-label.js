/** Nom d'un accord tel qu'on le lit dans une grille, avec les flèches de ses décalages. */
import { readChordTiming, SILENCE } from "../../../shared/chord-timing.js";
import { getColorName, showColor } from "../../../shared/chord-colors/chord-colors.js";
import { formatChord, isBassBelow } from "../../../shared/chord-notation.js";
import { render } from "../templates.js";

const BEATS = {
  className: "beat-shift",
  early: { symbol: "←", title: "Un temps plus tôt" },
  late: { symbol: "→", title: "Un temps plus tard" },
};
const EIGHTHS = {
  className: "eighth-shift",
  early: { symbol: "◀", title: "Une croche plus tôt" },
  late: { symbol: "▶", title: "Une croche plus tard" },
};

export const createRest = () => render("silence").content.querySelector(".rest");

export function createChordLabel(chord) {
  const { name, eighths, beats, color } = readChordTiming(chord);
  if (name === SILENCE) return render("silence").content;
  const label = document.createDocumentFragment();
  label.append(createName(name));
  addArrow(label, eighths, EIGHTHS);
  addArrow(label, beats, BEATS);
  return color ? createColored(label, getColorName(color)) : label;
}

function createColored(label, colorName) {
  const colored = document.createElement("span");
  colored.className = "chord-in-color";
  showColor(colored, colorName);
  colored.append(label);
  return colored;
}

function createName(name) {
  const match = /^(.+?)\/([A-G][#b]?)$/.exec(name);
  if (!match) return formatChord(name);
  const { content, refs } = render(isBassBelow() ? "chord-with-bass-below" : "chord-with-bass");
  refs.name.replaceWith(formatChord(match[1]));
  refs.bass.append(match[2]);
  return content;
}

/** Une avance s'écrit avant le nom, un retard après. */
function addArrow(label, shift, { className, early, late }) {
  if (!shift) return;
  const { symbol, title } = shift < 0 ? early : late;
  const count = Math.abs(shift);
  const arrow = document.createElement("small");
  arrow.className = className;
  arrow.title = title;
  arrow.textContent = symbol + (count > 1 ? count : "");
  if (shift < 0) label.prepend(arrow);
  else label.append(arrow);
}
