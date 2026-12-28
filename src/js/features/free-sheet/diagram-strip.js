/** Diagrammes des accords d'une feuille, en haut quand on la lit. */
import { areDiagramsShown, createDiagramStrip } from "../../bridges/diagrams.js";
import { isPlayedChord } from "./bars.js";
import { isBars } from "./elements.js";

/** `showChord` : accord à jouer avec le capo. Rend une liste vide s'il n'y a rien à montrer. */
export function createDiagrams({ e: elements, dv: positions }, showChord) {
  if (!areDiagramsShown()) return [];
  const bars = elements
    .filter(isBars)
    .flatMap(({ m }) => m)
    .map((bar) => bar.filter((chord) => chord === "%" || isPlayedChord(chord)))
    .map((bar) => bar.map(showChord));
  if (!bars.some(({ length }) => length)) return [];
  const strip = document.createElement("div");
  strip.className = "free-diagram-strip";
  strip.append(createDiagramStrip({ m: bars, dv: positions }));
  return [strip];
}
