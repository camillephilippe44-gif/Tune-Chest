/** Clavier de piano et manche : une touche ou une case par note. */
import { setCssVariables } from "../../../../shared/dom.js";
import { getLanguage } from "../../../../shared/legacy.js";
import { getTabInstrument } from "../../../../shared/legacy-scores.js";
import { render } from "../templates.js";

const OCTAVE = 12;
const FIRST_KEY = 55;
const LAST_KEY = 86;
const WHITE_KEYS = [0, 2, 4, 5, 7, 9, 11];
const FRET_COUNT = 12;
const MARKED_FRETS = [3, 5, 7, 9, 12];
const THIN_STRING = 1;
const THICKNESS_RANGE = 1.6;

/** Cordes à vide de chaque instrument, de la plus aiguë à la plus grave. */
const STRINGS = {
  man: [76, 69, 62, 55],
  bjo: [76, 69, 62, 55],
  bzk: [74, 69, 62, 55],
  gtr: [76, 71, 67, 62, 57, 52],
  dad: [74, 69, 67, 62, 57, 50],
};
const NAMES = {
  fr: ["Do", "Do♯", "Ré", "Ré♯", "Mi", "Fa", "Fa♯", "Sol", "Sol♯", "La", "La♯", "Si"],
  en: ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"],
};

/** Cordes de l'instrument choisi pour les tablatures, ou `null` s'il n'a pas de manche. */
export const getStrings = () => STRINGS[getTabInstrument()] || null;

const isEnglish = () => getLanguage() === "en";
const nameKey = (midi) => NAMES[isEnglish() ? "en" : "fr"][midi % OCTAVE];
/** `Fa♯4` */
export const nameKeyAndOctave = (midi) => nameKey(midi) + (Math.floor(midi / OCTAVE) - 1);

export function fillPiano(piano) {
  let whiteCount = 0;
  for (let midi = FIRST_KEY; midi <= LAST_KEY; midi++) {
    const isWhite = WHITE_KEYS.includes(midi % OCTAVE);
    const { content, refs } = render(isWhite ? "white-key" : "black-key");
    refs.key.dataset.midi = midi;
    if (isWhite) refs.name.textContent = nameKeyAndOctave(midi);
    else refs.key.setAttribute("aria-label", nameKeyAndOctave(midi));
    setCssVariables(refs.key, { "--position": whiteCount });
    if (isWhite) whiteCount++;
    piano.append(content);
  }
  setCssVariables(piano, { "--count": whiteCount });
}

export function fillFretboard(fretboard, strings) {
  setCssVariables(fretboard, { "--strings": strings.length });
  fretboard.classList.toggle("has-many-strings", strings.length > 4);
  for (let fret = 1; fret <= FRET_COUNT; fret++) {
    const { content, refs } = render("fret");
    setCssVariables(refs.fret, { "--fret": fret });
    fretboard.append(content);
  }
  for (const fret of MARKED_FRETS) {
    const { content, refs } = render("fret-marker");
    setCssVariables(refs.marker, { "--fret": fret });
    setCssVariables(refs.number, { "--fret": fret });
    refs.number.textContent = fret;
    if (fret === FRET_COUNT) refs.marker.append(refs.marker.firstElementChild.cloneNode());
    fretboard.append(content);
  }
  strings.forEach((openString, index) => addString(fretboard, openString, index, strings.length));
}

function addString(fretboard, openString, index, count) {
  const { content, refs } = render("string-name");
  refs.name.textContent = nameKey(openString);
  setCssVariables(refs.name, { "--string": index + 1 });
  fretboard.append(content);
  const thickness = THIN_STRING + (index * THICKNESS_RANGE) / (count - 1);
  for (let fret = 0; fret <= FRET_COUNT; fret++) {
    const midi = openString + fret;
    const { content: cell, refs: cellRefs } = render("fret-button");
    const { button } = cellRefs;
    Object.assign(button.dataset, { midi, string: index, name: nameKey(midi) });
    button.setAttribute("aria-label", `${nameKey(midi)}, ${nameFret(fret)}`);
    setCssVariables(button, {
      "--fret": fret,
      "--string": index + 1,
      "--thickness": `${thickness.toFixed(2)}px`,
    });
    fretboard.append(cell);
  }
}
function nameFret(fret) {
  if (isEnglish()) return fret ? `fret ${fret}` : "open string";
  return fret ? `case ${fret}` : "corde à vide";
}
