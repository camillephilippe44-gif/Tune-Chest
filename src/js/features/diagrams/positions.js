/** Position à montrer pour chaque accord d'une grille. */
import {
  getOpenStrings,
  getUsualPosition,
  listPositions,
  readFrets,
} from "../../shared/legacy-chords.js";
import { stripChordTiming } from "../../shared/chord-timing.js";
import { settings } from "./settings.js";

/** Position choisie dans la grille, sinon l'habituelle de la personne, sinon la plus courante. */
export function pickPosition(grid, name) {
  const { instrument } = settings;
  const chosen = grid.dv?.[instrument]?.[name];
  return (
    (chosen && readFrets(chosen, getOpenStrings(instrument).length)) ||
    getUsualPosition(name) ||
    listPositions(name, instrument)[0] ||
    null
  );
}

/** Garde une position pour cet accord, dans cette grille seulement. */
export function setGridPosition(grid, name, position) {
  const byInstrument = (grid.dv ??= {});
  const positions = (byInstrument[settings.instrument] ??= {});
  positions[name] = position;
}

/** Accords d'une grille, sans doublon, tels que `showChord` les écrit (capo, niveau de détail). */
export function listGridChords(grid, showChord) {
  const names = (grid.m || [])
    .flatMap((measure) => measure || [])
    .filter((chord) => chord && chord !== "%")
    .map((chord) => showChord(stripChordTiming(chord)))
    .filter(Boolean);
  return [...new Set(names)];
}
