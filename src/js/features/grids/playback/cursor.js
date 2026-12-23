/** Mesure et accord entendus, montrés sur une grille dessinée. */
import { findChordAt } from "../../../shared/chord-timing.js";
import { findPlayedBar } from "./played-bar.js";

export function clearCursor(root) {
  for (const element of root.querySelectorAll(".is-playing")) {
    element.classList.remove("is-playing");
  }
}

/** Rend l'élément et le numéro de la mesure jouée : `{ element, bar }`. */
export function showCursor(root, { grid, score, time, partCount }) {
  const { bar, eighth } = findPlayedBar(grid, score, time, partCount);
  const element = root.querySelector(`.grid-bar[data-bar="${bar}"]`);
  if (!element) return { bar, element: null };
  element.classList.add("is-playing");
  const chords = element.querySelectorAll(".bar-chord");
  if (grid.m[bar].length && chords.length) {
    const index = findChordAt(grid.m[bar], eighth, score.barLength);
    chords[Math.min(chords.length - 1, index)].classList.add("is-playing");
  }
  return { bar, element };
}
