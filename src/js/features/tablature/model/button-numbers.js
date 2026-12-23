/** Écrit sous chaque note le bouton à jouer : `5` en poussant, `(5)` en tirant. */
import { listNotes } from "./abc-notes.js";
import { listButtons } from "./buttons.js";

const OCTAVE = 12;
const OCTAVE_SIGN = "~";
const MISSING_NOTE = "?";
/** Changer de sens du soufflet gêne plus que changer de rang. */
const TURN_COST = 2;
const ROW_COST = 1;

/** Rend la partition annotée, ou inchangée si l'instrument n'a pas de boutons. */
export function addButtonNumbers(abc, instrument) {
  const buttons = listButtons(instrument);
  const notes = buttons.length ? listNotes(abc) : [];
  if (!notes.length) return abc;
  const labels = chooseLabels(
    notes.map(({ pitch }) => pitch),
    buttons,
  );
  const text = String(abc).replace(/\r/g, "");
  let result = "";
  let end = 0;
  notes.forEach(({ position }, index) => {
    result += `${text.slice(end, position)}"_${labels[index]}"`;
    end = position;
  });
  return result + text.slice(end);
}

/** Choisit pour chaque note le bouton le plus proche du précédent. */
export function chooseLabels(pitches, buttons) {
  let previous = { isPulled: false, row: 0 };
  return pitches.map((pitch) => {
    const exact = buttons.filter((button) => button.pitch === pitch);
    const candidates = exact.length
      ? exact
      : buttons.filter((button) => Math.abs(button.pitch - pitch) === OCTAVE);
    if (!candidates.length) return MISSING_NOTE;
    const cost = ({ isPulled, row }) =>
      (isPulled === previous.isPulled ? 0 : TURN_COST) + (row === previous.row ? 0 : ROW_COST);
    previous = candidates.reduce((best, button) => (cost(button) < cost(best) ? button : best));
    const label = previous.isPulled ? `(${previous.label})` : previous.label;
    return exact.length ? label : OCTAVE_SIGN + label;
  });
}
