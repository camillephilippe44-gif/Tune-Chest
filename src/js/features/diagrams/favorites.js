/** Accords favoris : une banque de positions par instrument, transposées avec la tonalité du morceau. */
import { getData, saveData, toast } from "../../shared/legacy.js";
import { getOpenStrings, parseChord, readFrets, writeFrets } from "../../shared/legacy-chords.js";
import { transposeChord } from "../../shared/music/chord-names.js";
import { transposeShape } from "./move-shape.js";
import { getMajorRoot, settings, strip } from "./settings.js";

const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11];

/** Favoris enregistrés : `{ n, f, kp, ks }` (nom, position, tonalité où ils ont été créés). */
export function listFavorites() {
  const favorites = (getData().dgfav ??= {});
  return (favorites[settings.instrument] ??= []);
}

const findFavorite = (name, position) =>
  listFavorites().findIndex(({ n, f }) => n === name && f === position);

export const isFavorite = (name, position) => findFavorite(name, position) >= 0;

/** Ajoute ou retire un favori. Rend `true` s'il a été ajouté. */
export function toggleFavorite(name, position) {
  const index = findFavorite(name, position);
  if (index >= 0) {
    removeFavorite(index);
    return false;
  }
  const isInGridEditor = Boolean(document.getElementById("gmod"));
  const favorite = { n: name, f: position };
  if (strip.key && isInGridEditor) attachToKey(favorite);
  listFavorites().push(favorite);
  saveData();
  return true;
}

export function removeFavorite(index) {
  listFavorites().splice(index, 1);
  saveData();
}

function attachToKey(favorite) {
  favorite.kp = strip.key.pc;
  favorite.ks = strip.key.sh;
}

const isAttached = (favorite) => favorite.kp != null;

/** Favoris créés avant que les tonalités soient notées. */
export const countUnattached = () => listFavorites().filter((item) => !isAttached(item)).length;

export function attachOldFavorites() {
  if (!strip.key) return;
  listFavorites()
    .filter((favorite) => !isAttached(favorite))
    .forEach(attachToKey);
  saveData();
  toast("📌 Favoris rattachés", "Ils suivront maintenant la tonalité de chaque morceau");
}

/** Favori tel qu'on le propose dans le morceau ouvert : `{ name, position, movedFrom }`. */
export function adaptFavorite(favorite) {
  const { n: name, f: position } = favorite;
  const { key } = strip;
  const semitones =
    settings.favoritesFollowKey && key && isAttached(favorite)
      ? (((key.pc - favorite.kp) % 12) + 12) % 12
      : 0;
  const moved = semitones ? moveFavorite(name, position, semitones) : null;
  return moved ? { ...moved, movedFrom: name } : { name, position };
}

function moveFavorite(name, position, semitones) {
  const openStrings = getOpenStrings(settings.instrument);
  const frets = readFrets(position, openStrings.length);
  const newName = transposeChord(name, semitones);
  const chord = parseChord(newName);
  if (!frets || !chord) return null;

  const majorRoot = getMajorRoot(strip.key);
  const moved = transposeShape(frets, semitones, {
    openStrings,
    chordNotes: new Set(chord.intervals.map((interval) => (chord.root + interval) % 12)),
    scaleNotes: new Set(MAJOR_SCALE.map((interval) => (majorRoot + interval) % 12)),
  });
  return moved && { name: newName, position: writeFrets(moved) };
}

/**
 * Favoris adaptés au morceau, ceux de sa tonalité d'abord.
 * `keyChords` : noms des accords de la tonalité.
 */
export function listAdaptedFavorites(keyChords) {
  const families = new Set(keyChords.map(getChordFamily));
  const favorites = listFavorites().map((favorite, index) => {
    const adapted = adaptFavorite(favorite);
    return { ...adapted, index, isInKey: families.has(getChordFamily(adapted.name)) };
  });
  return [
    ...favorites.filter(({ isInKey }) => isInKey),
    ...favorites.filter(({ isInKey }) => !isInKey),
  ];
}

/** Am, Am7 et Am9 sont de la même famille : même fondamentale, même tierce. */
function getChordFamily(name) {
  const chord = parseChord(name);
  if (!chord) return "";
  const { root, intervals } = chord;
  if (intervals.includes(3)) return `${root}m`;
  return intervals.includes(6) && !intervals.includes(7) ? `${root}d` : String(root);
}
