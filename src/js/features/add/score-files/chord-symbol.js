/** Accord écrit au-dessus de la portée (`<harmony>`). */
import { has, readNumber, readText } from "./xml.js";

const KINDS = {
  major: "",
  minor: "m",
  augmented: "+",
  diminished: "dim",
  dominant: "7",
  "major-seventh": "maj7",
  "minor-seventh": "m7",
  "diminished-seventh": "dim7",
  "half-diminished": "m7b5",
  "suspended-fourth": "sus4",
  "suspended-second": "sus2",
  "major-sixth": "6",
  "minor-sixth": "m6",
  "dominant-ninth": "9",
  "major-ninth": "maj9",
  "minor-ninth": "m9",
  power: "5",
  "augmented-seventh": "+7",
  "minor-major": "m(maj7)",
};

/** « F#m7/C# » ; vide si l'accord n'a pas de fondamentale. */
export function readChord(harmony) {
  const root = readNote(harmony, "root");
  if (!root) return "";
  const bass = readNote(harmony, "bass");
  return root + readKind(harmony) + (bass && `/${bass}`);
}

function readNote(harmony, name) {
  const step = readText(harmony, `${name} > ${name}-step`);
  const alteration = readNumber(harmony, `${name} > ${name}-alter`);
  if (!step || !alteration) return step;
  return step + (alteration > 0 ? "#" : "b");
}

/** Le texte choisi par le logiciel d'origine passe avant le nom du type. */
function readKind(harmony) {
  if (!has(harmony, "kind")) return "";
  const kind = harmony.querySelector("kind");
  return kind.getAttribute("text") || KINDS[kind.textContent.trim()] || "";
}
