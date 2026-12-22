/**
 * Pont vers l'ancien code (js/legacy/ et écrans pas encore réécrits).
 *
 * C'est le SEUL fichier moderne qui a le droit de lire les anciens noms globaux.
 * Quand une fonction ancienne est réécrite, seul ce fichier change.
 */
/* global S, BPM, ctx, save, find, note, norm, fixT, rk, first4, setName, pAbc,
   play, stopA, setBpm, RAbc, tRow, trRender, trClick */

const SCORE_OPTIONS = {
  responsive: "resize",
  add_classes: true,
  wrap: { minSpacing: 1.8, maxSpacing: 2.7, preferredMeasuresPerLine: 4 },
};

/** Rend des fonctions modernes appelables par l'ancien code. */
export function exposeToLegacy(functions) {
  Object.assign(window, functions);
}

/** Zone principale de la page, où chaque écran s'affiche. */
export const getScreenRoot = () => document.getElementById("v");

// Catalogue et suites
export const getTunes = () => S.tunes;
export const findTune = (id) => find(id);
export const normalizeTitle = (title) => norm(title);
export const displayTitle = (title) => fixT(title);
export const compareRhythms = (a, b) => rk(a) - rk(b) || a.localeCompare(b);
export const suggestSetName = (tuneIds) => setName(tuneIds);
export const countSets = () => S.sets.length;
export function addSet(set) {
  S.sets.push(set);
  save();
}

// Messages
export const notify = (message) => note(message);

// Lecture audio
export const getTempo = () => BPM;
export const setTempo = (beatsPerMinute) => setBpm(beatsPerMinute);
export const isPlaying = () => Boolean(ctx);
export const playTunes = (abcList) => play(abcList);
export const stopPlayback = () => stopA();
export const openingBars = (tune) => pAbc(tune, first4(tune.abc));

/** Dessine une partition ; une partition illisible laisse la zone vide. */
export function renderScore(element, abc) {
  try {
    RAbc(element, abc, SCORE_OPTIONS);
  } catch (error) {
    console.warn("Partition illisible", error);
  }
}

// Carte d'un morceau, commune à tous les écrans
/** Crée la carte d'un morceau ; `before` et `after` sont des éléments placés autour du titre. */
export function createTuneRow(tune, { before, after }) {
  const holder = document.createElement("template");
  holder.innerHTML = tRow(tune, { pre: `${before.outerHTML} `, right: after.outerHTML });
  return holder.content;
}
export const renderTuneRows = (container) => trRender(container);
/** Traite un clic sur une carte. Rend `true` si le clic était pour elle. */
export const handleTuneRowClick = (event, refresh) => trClick(event, refresh);
