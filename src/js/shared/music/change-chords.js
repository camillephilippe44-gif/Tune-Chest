/**
 * Accords d'un morceau qui change de note de départ, de mode, ou des deux. Calcul pur, testé par
 * tests/unit/change-mode.test.mjs.
 *
 * Un accord de la gamme garde son degré : Ré majeur, en La dorien, devient Ré mineur en La mineur.
 * Un accord étranger à la gamme (Mi majeur en La mineur) garde sa couleur.
 */
import { renameChord } from "../chord-timing.js";
import { getNoteNumber, splitChord } from "./chord-names.js";
import { getKeyNoteNames, getSeventhType, listScale } from "./key-chords.js";
import { parseKey, toNote } from "./keys.js";

const MAJOR = "";
const MINOR = "m";
const DIMINISHED = "dim";
/** Ni majeur ni mineur : sus4, quinte à vide. */
const OPEN = "open";
const SEVENTHS = ["7", "m7", "maj7", "m7b5"];

/** `from` et `to` : « A dor », « D min ». Rend une fonction qui change un accord, décalé ou non. */
export function createChordChange(from, to) {
  const source = readKey(from);
  const target = readKey(to);
  const names = getKeyNoteNames(target);
  const name = (interval) => names[toNote(target.note + interval)];
  const moveNote = (interval) => {
    const degree = source.scale.indexOf(interval);
    return name(degree < 0 ? interval : target.scale[degree]);
  };

  function change(text) {
    const chord = splitChord(text);
    if (!chord) return text;
    const readInterval = (note) => toNote(getNoteNumber(note) - source.note);
    const interval = readInterval(chord.root);
    const moved = moveDegree(chord.type, source.scale, target.scale, interval);
    const root = name(moved ? moved.interval : interval);
    const type = moved ? moved.type : chord.type;
    if (!chord.bass) return root + type;
    const bass = (moved ? moveNote : name)(readInterval(chord.bass));
    return bass === root ? root + type : `${root + type}/${bass}`;
  }
  return (chord) => renameChord(chord, change);
}

function readKey(text) {
  const key = parseKey(text);
  return { ...key, scale: listScale(key) };
}

/** `{ interval, type }` dans l'autre gamme ; rien si l'accord n'est pas de la première. */
function moveDegree(type, scale, targetScale, interval) {
  const degree = scale.indexOf(interval);
  const quality = readQuality(type);
  const usual = getTriad(scale, degree);
  if (degree < 0 || (quality !== OPEN && quality !== usual)) return null;

  const isReplaced = usual !== DIMINISHED && getTriad(targetScale, degree) === DIMINISHED;
  // Un accord diminué sonne mal ici : celui d'une tierce plus bas a les mêmes notes, et sa basse.
  const targetDegree = isReplaced ? (degree + 5) % 7 : degree;
  const isUsualSeventh = type === getSeventhType(scale, degree);
  return {
    interval: targetScale[targetDegree],
    type: isUsualSeventh
      ? changeSeventh(type, getSeventhType(targetScale, targetDegree))
      : changeQuality(type, quality, getTriad(targetScale, targetDegree)),
  };
}

/** « G7 » ne devient pas « Gmaj7 », une couleur que personne n'a demandée : plutôt « G ». */
const changeSeventh = (type, wanted) => (type !== "maj7" && wanted === "maj7" ? MAJOR : wanted);

function readQuality(type) {
  if (/^(?:dim|m7b5)/.test(type)) return DIMINISHED;
  if (/^(?:sus|5)|sus/.test(type)) return OPEN;
  return /^m(?!aj)/.test(type) ? MINOR : MAJOR;
}

function getTriad(scale, degree) {
  const seventh = getSeventhType(scale, degree);
  if (seventh === "m7b5") return DIMINISHED;
  return seventh === "m7" ? MINOR : MAJOR;
}

function changeQuality(type, quality, wanted) {
  if (quality === OPEN || quality === wanted) return type;
  if (quality === DIMINISHED) return wanted;
  if (wanted === DIMINISHED) return SEVENTHS.includes(type) ? "m7b5" : DIMINISHED;
  if (wanted === MAJOR) return type.slice(1);
  return MINOR + type.replace(/^maj/, "");
}
