/**
 * Corde d'une note dans la tablature. Sans indication, c'est la plus aiguë qui peut jouer la note ;
 * une autre corde est écrite devant la note par le nom de sa note à vide : `!string=D!A`, un signe
 * que les autres logiciels ignorent. Aucun accès à l'écran.
 */
import { fromMidi, readPitch, toMidi, writePitch } from "./pitches.js";

/** Cordes à vide de chaque instrument (numéros MIDI), de la plus aiguë à la plus grave. */
export const STRINGS = {
  man: [76, 69, 62, 55],
  bjo: [76, 69, 62, 55],
  bzk: [74, 69, 62, 55],
  gtr: [76, 71, 67, 62, 57, 52],
  dad: [74, 69, 67, 62, 57, 50],
};
const MARK = /!string=([A-Ga-g])([',]*)!/;
const ALL_MARKS = new RegExp(MARK.source, "g");
const NO_SIGNATURE = {};

export const hasStringMark = (text) => MARK.test(text);

/** Note à vide de la corde écrite, ou `null`. */
export function readStringMark(text) {
  const mark = MARK.exec(text);
  return mark && toMidi(readPitch(mark[1], mark[2]), "", NO_SIGNATURE);
}

/** `openString` : note à vide ; sans elle, l'indication est enlevée. */
export function setStringMark(prefix, openString = null) {
  const others = prefix.replace(ALL_MARKS, "");
  if (openString == null) return others;
  return `${others}!string=${writePitch(fromMidi(openString, NO_SIGNATURE).pitch)}!`;
}

/** Numéro de la corde où la note est écrite ; -1 si l'instrument ne peut pas la jouer. */
export function findString(strings, midi, openString = null) {
  const chosen = strings.indexOf(openString);
  if (chosen >= 0 && openString <= midi) return chosen;
  return strings.findIndex((open) => open <= midi);
}
/** Note à vide à écrire devant la note, ou `null` si la corde est celle choisie sans indication. */
export const getStringToWrite = (strings, midi, string) =>
  findString(strings, midi) === string ? null : strings[string];
