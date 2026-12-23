/**
 * Accords et positions habituels, appris des grilles de la personne. Un accord est retenu par sa
 * place dans la tonalité : ce qu'elle joue souvent en Sol lui est aussi proposé en Ré ou en La.
 */
import { stripChordTiming } from "../../shared/chord-timing.js";
import { getOpenStrings, readFrets } from "../../shared/legacy-chords.js";
import { getInstrument } from "../../shared/legacy-diagrams.js";
import { getTunes } from "../../shared/legacy.js";
import { getNoteNumber, splitChord } from "../../shared/music/chord-names.js";
import { getKeyNoteNames, isMinorMode } from "../../shared/music/key-chords.js";
import { parseKey, toNote } from "../../shared/music/keys.js";
import { listFilledGrids } from "./model/tune-grids.js";

const MAX_CHORDS = 8;
/** Au moins une grille dans le même mode. */
const MIN_SCORE = 3;
const GRID_SCORE = 3;
const SIMILAR_MODE_WEIGHT = 0.3;

const listOwnGrids = (tune) => listFilledGrids(tune).filter(({ from }) => !from);

/** Accords les plus fréquents dans ce mode, écrits dans la tonalité demandée. */
export function listHabitualChords(keyName) {
  const key = parseKey(keyName);
  if (!key) return [];
  const uses = new Map();
  for (const tune of getTunes()) {
    const tuneKey = parseKey(tune.key);
    const weight = tuneKey ? compareModes(tuneKey, key) : 0;
    if (!weight) continue;
    for (const grid of listOwnGrids(tune)) countChords(grid, tuneKey, weight, uses);
  }
  const names = getKeyNoteNames(key);
  const name = (interval) => names[toNote(key.note + interval)];
  return [...uses.values()]
    .map((use) => ({ ...use, score: use.grids * GRID_SCORE + Math.log(1 + use.count) }))
    .filter(({ score }) => score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_CHORDS)
    .map(({ root, type, bass }) => name(root) + type + (bass === null ? "" : `/${name(bass)}`));
}

function compareModes(a, b) {
  if (a.shift === b.shift) return 1;
  return isMinorMode(a) === isMinorMode(b) ? SIMILAR_MODE_WEIGHT : 0;
}

function countChords(grid, key, weight, uses) {
  const seen = new Set();
  for (const chord of grid.m.flat()) {
    const place = chord && locateChord(chord, key);
    if (!place) continue;
    const id = `${place.root}|${place.type}|${place.bass}`;
    if (!uses.has(id)) uses.set(id, { ...place, grids: 0, count: 0 });
    const use = uses.get(id);
    use.count += weight;
    if (!seen.has(id)) use.grids += weight;
    seen.add(id);
  }
}
/** Place de l'accord dans la tonalité : D/F# en Sol → `{ root: 7, type: "", bass: 11 }`. */
function locateChord(name, { note: tonic }) {
  const chord = splitChord(stripChordTiming(name));
  const root = chord && getNoteNumber(chord.root);
  if (chord === null || root === undefined) return null;
  const bass = chord.bass ? toNote(getNoteNumber(chord.bass) - tonic) : null;
  return { root: toNote(root - tonic), type: chord.type, bass };
}

/** Position la plus choisie pour cet accord sur l'instrument en cours, ou `null`. */
export function getUsualPosition(chord) {
  const instrument = getInstrument();
  const counts = new Map();
  for (const grid of getTunes().flatMap(listOwnGrids)) {
    const position = grid.dv?.[instrument]?.[chord];
    if (position) counts.set(position, (counts.get(position) || 0) + 1);
  }
  let best = null;
  for (const [position, count] of counts) {
    if (!best || count > best.count) best = { position, count };
  }
  return best && readFrets(best.position, getOpenStrings(instrument).length);
}
