/** Mes feuilles libres, à moi seul : partition ou grille d'une suite, d'un morceau, d'une chanson. */
import { openActionSheet } from "../../bridges/songs.js";
import { FREE_GRID, FREE_SCORE } from "../../services/my-practice.js";
import { getMySheet } from "../../services/my-scores.js";
import { getSheetId } from "./subject.js";
import { openFreeSheet } from "./window.js";

const CHOICES = [
  {
    part: FREE_SCORE,
    label: "🎻 Partition libre",
    detail: "Quelques portées, des titres, du texte",
  },
  { part: FREE_GRID, label: "🎸 Grille libre", detail: "Des accords écrits vite, sans partition" },
];

/** `options` : celles de `openFreeSheet`. */
export const openMySheet = (key, part, options) => openFreeSheet(getSheetId(key, part), options);

export function chooseMySheet(key, options) {
  openActionSheet(
    options.title,
    CHOICES.map(({ part, label, detail }) => ({
      label: getMySheet(key, part) ? `${label} ✓` : label,
      detail,
      action: () => openMySheet(key, part, options),
    })),
  );
}
