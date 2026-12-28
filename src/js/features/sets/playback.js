/** Lecture d'une suite et de ses morceaux, avec ou sans accompagnement. */
import { getSets, playTunes, saveData } from "../../bridges/common.js";
import { listChordEvents, openTraining, removeChords } from "../../bridges/sets.js";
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

const keepPlayable = (tunes) => tunes.filter(({ abc }) => abc);
const listPlayable = (set) => keepPlayable(listTunes(set.ids));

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

/**
 * Ouvre la suite dans « S'entraîner » : partitions entières, chaque morceau plusieurs fois.
 * `tunes` : ses morceaux, s'ils ne sont pas à moi.
 */
export function openSetTraining(set, tunes = listTunes(set.ids)) {
  const pieces = keepPlayable(tunes).map((tune) => ({
    tune: set.accOff ? { ...tune, accOff: true } : tune,
    abc: prepareAbc(set, tune, tune.abc),
    lastAbc: prepareAbc(set, tune, applyEnding(set, tune)),
    // Ce qui s'affiche : la suite joue toujours la version préférée, avec sa transition à la fin.
    score: tune.abc,
    lastScore: applyEnding(set, tune),
    speed: set.sp?.[tune.id] || 100,
    onSpeed: (speed) => setOwnSpeed(set, tune.id, speed),
  }));
  openTraining(set.name, pieces);
}
const prepareAbc = (set, tune, abc) => (set.accOff ? removeChords(abc) : muteChords(tune, abc));

/** Vitesse d'un seul morceau de la suite, en pour cent ; 100 : comme les autres du même rythme. */
function setOwnSpeed(set, tuneId, speed) {
  const { [tuneId]: _previous, ...speeds } = set.sp || {};
  if (speed !== 100) speeds[tuneId] = speed;
  if (Object.keys(speeds).length) set.sp = speeds;
  else delete set.sp;
  saveData();
}

export const canBeAccompanied = (set) =>
  listTunes(set.ids).some((tune) => hasGrid(tune) || hasWrittenChords(tune.abc));

export const playReminder = (index) => playOpenings(listTunes(getSets()[index].ids));
export const playOpenings = (tunes) =>
  playTunes(
    keepPlayable(tunes).map((tune) => muteChords(tune, takeOpening(tune.abc, REMINDER_BARS))),
    { pause: OPENING_PAUSE },
  );

export const playWholeTune = (tune) => playTunes([muteChords(tune, tune.abc)]);
