/** Règle des croches d'une mesure : montre sur quelle croche tombe chaque accord. */
import {
  countEighths,
  countEighthsPerBeat,
  listChordStarts,
  SAME_CHORD,
  SILENCE,
  stripChordTiming,
} from "../../../shared/chord-timing.js";
import { formatChord } from "../../../shared/chord-notation.js";
import { render } from "../templates.js";
import { createRest } from "./chord-label.js";

const RULE = "chaque accord est placé sur la croche où il commence";

function getBarLength(meter) {
  const [count, unit] = String(meter || "4/4")
    .split("/")
    .map((number) => Number(number) || 4);
  return count / unit;
}

/** `showChord` écrit un accord comme la grille l'affiche (capo compris). */
export function createEighthRuler(bar, meter, showChord) {
  const barLength = getBarLength(meter);
  const eighths = countEighths(barLength);
  const perBeat = countEighthsPerBeat(eighths);
  const starts = listChordStarts(bar, barLength);
  /** Accords commencés dans la mesure d'avant. */
  const early = [];
  const cells = Array.from({ length: eighths }, () => []);
  bar.forEach((chord, index) => {
    if (chord === SAME_CHORD && index > 0) return;
    if (starts[index] < 0) early.push(chord);
    else cells[starts[index]].push(chord);
  });

  const { ruler } = render("eighth-ruler").refs;
  ruler.title = `Les ${eighths} croches de la mesure : ${RULE}`;
  if (early.length) {
    const cell = createCell(early, showChord);
    cell.className = "is-before";
    cell.title = "Dans la mesure d’avant";
    ruler.append(cell);
  }
  cells.forEach((chords, index) => {
    const isBeat = index % perBeat === 0;
    const cell = createCell(chords, showChord);
    cell.classList.toggle("is-beat", isBeat);
    cell.classList.toggle("is-filled", chords.length > 0);
    if (!chords.length) cell.textContent = isBeat ? index / perBeat + 1 : "·";
    ruler.append(cell);
  });
  return ruler;
}

function createCell(chords, showChord) {
  const cell = document.createElement("span");
  for (const chord of chords) {
    const label = document.createElement("i");
    const name = stripChordTiming(showChord(chord));
    label.append(name === SILENCE ? createRest() : formatChord(name));
    cell.append(label);
  }
  return cell;
}
