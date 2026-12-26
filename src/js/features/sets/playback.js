/** Lecture d'une suite et de ses morceaux, avec ou sans accompagnement. */
import { getSets, playTunes } from "../../bridges/common.js";
import { listChordEvents, playAccompanied, removeChords } from "../../bridges/sets.js";
import { hasGrid } from "../../bridges/tune.js";
import { takeOpening } from "./abc-text.js";
import { listTunes } from "./category.js";
import { applyEnding } from "./ending.js";

const CHORD = /"[A-G][^"]*"/;
/** Pour se rappeler une suite d'une oreille, deux mesures de chaque morceau suffisent. */
const REMINDER_BARS = 2;
/** Court silence entre deux débuts, pour les distinguer. */
export const OPENING_PAUSE = 0.25;

/** Vrai si des accords sont écrits dans la partition. */
export function hasWrittenChords(abc) {
  const text = String(abc || "");
  const music = text.search(/^K:/m);
  return music >= 0 && CHORD.test(text.slice(music));
}

/** Partition à jouer : sans ses accords si l'accompagnement du morceau est coupé. */
export const muteChords = (tune, abc) => (tune?.accOff ? removeChords(abc) : abc);

const listPlayable = (set) => listTunes(set.ids).filter(({ abc }) => abc);

/** Partitions de la suite, avec leurs transitions. */
export const listScores = (set) =>
  listPlayable(set).map((tune) => muteChords(tune, applyEnding(set, tune)));

/** Accords de la grille d'un morceau, ou `null` s'il n'en a pas. */
export function listTuneChords(tune, abc) {
  if (!tune || tune.accOff || !hasGrid(tune)) return null;
  try {
    return listChordEvents(tune, abc);
  } catch (error) {
    console.warn("Grille impossible à jouer", error);
    return null;
  }
}

export function playSet(set) {
  const scores = listScores(set);
  if (set.accOff) playAccompanied(scores.map(removeChords), null);
  else playAccompanied(scores, listAccompaniment(set, scores));
}

/** Sans aucune grille dans la suite, les accords écrits dans les partitions suffisent. */
function listAccompaniment(set, scores) {
  const tunes = listPlayable(set);
  if (!tunes.some(hasGrid)) return null;
  return tunes.map((tune, index) => {
    try {
      return listChordEvents(tune, scores[index]);
    } catch (error) {
      console.warn("Accompagnement impossible", error);
      return [];
    }
  });
}

export const canBeAccompanied = (set) =>
  listTunes(set.ids).some((tune) => hasGrid(tune) || hasWrittenChords(tune.abc));

export const playReminder = (index) =>
  playTunes(
    listPlayable(getSets()[index]).map((tune) =>
      muteChords(tune, takeOpening(tune.abc, REMINDER_BARS)),
    ),
    { pause: OPENING_PAUSE },
  );

export const playWholeTune = (tune) => playTunes([muteChords(tune, tune.abc)]);
