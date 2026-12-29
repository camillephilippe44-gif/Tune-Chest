/** Diagrammes des accords d'une feuille, en haut quand on la lit. */
import { areDiagramsShown, createDiagramStrip } from "../../bridges/diagrams.js";
import { isPlayedChord } from "../../shared/music/bar-places.js";
import { isBars } from "./elements.js";

/** `showChord(id, chord)` : accord à jouer avec le capo. Rend une liste vide sans accord. */
export function createDiagrams({ e: elements, dv: positions }, showChord) {
  if (!areDiagramsShown()) return [];
  const bars = elements
    .filter(isBars)
    .flatMap(({ id, m }) => m.map((bar) => listPlayed(bar).map((chord) => showChord(id, chord))));
  if (!bars.some(({ length }) => length)) return [];
  const strip = document.createElement("div");
  strip.className = "free-diagram-strip";
  strip.append(createDiagramStrip({ m: bars, dv: positions }));
  return [strip];
}

const listPlayed = (bar) => bar.filter((chord) => chord === "%" || isPlayedChord(chord));
