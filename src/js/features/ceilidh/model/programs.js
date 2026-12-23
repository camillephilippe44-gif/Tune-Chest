/**
 * Programmes de céilí, enregistrés dans le catalogue (`kelly`). Un programme contient des sets
 * (`sets`), chaque set des figures (`figs`) : `{ r: rythme, bars, items: [{ id, k: nombre de fois }] }`.
 */
import { findTune, getCollection, getTunes, normalizeTitle } from "../../../bridges/common.js";
import { chooseTunes } from "./fill-figure.js";
import { KNOWN_SETS } from "./known-sets.js";

const NEW_FIGURE = { rhythm: "reel", bars: 128 };
/** Rythmes qui se jouent sur les mêmes figures. */
const EQUIVALENT_RHYTHMS = {
  reel: ["single reel"],
  jig: ["slide", "single jig"],
  slide: ["jig"],
};

export function listPrograms() {
  const programs = getCollection("kelly");
  for (const program of programs) {
    // Dans les anciennes versions, un programme n'avait qu'un set.
    if (program.figs && !program.sets) {
      program.sets = [{ name: program.name, figs: program.figs }];
      delete program.figs;
    }
  }
  return programs;
}

export function createProgram(name) {
  const now = Date.now();
  const program = { id: now, name, sets: [], t: now };
  listPrograms().push(program);
  return program;
}

const createFigure = ({ rhythm, bars }) => ({ r: rhythm, bars, items: [] });
export const createNewFigure = () => createFigure(NEW_FIGURE);

/** `knownSet` : numéro dans `KNOWN_SETS`, ou rien pour un set vide. */
export function addSet(program, knownSet) {
  const known = KNOWN_SETS[knownSet];
  const figures = known ? known.figures : [NEW_FIGURE];
  const name = known ? known.name : `Set ${program.sets.length + 1}`;
  program.sets.push({ name, figs: figures.map(createFigure) });
}

/** Morceau marqué « 💃 jouable en céilí ». */
export const isCeilidhTune = (tune) => Boolean(tune?.kl);
export const countCeilidhTunes = () => getTunes().filter(isCeilidhTune).length;

/** Sans morceau marqué « céilí », tous ceux du bon rythme sont utilisés. */
export const usesAllTunes = (includesOthers) => includesOthers || !countCeilidhTunes();

export const isPlayableOn = (rhythm, tuneRhythm) =>
  tuneRhythm === rhythm || Boolean(EQUIVALENT_RHYTHMS[rhythm]?.includes(tuneRhythm));

export const listPlayableTunes = (figure, allTunes) =>
  getTunes().filter(
    (tune) =>
      tune.abc &&
      !tune.learn &&
      tune.bars > 0 &&
      isPlayableOn(figure.r, tune.rhythm) &&
      (allTunes || isCeilidhTune(tune)),
  );

// Mesures
const sum = (numbers) => numbers.reduce((total, number) => total + number, 0);
export const countItemBars = ({ id, k: times }) => (findTune(id)?.bars || 0) * (times || 1);
export const countFilledBars = ({ items }) => sum(items.map(countItemBars));
export const isComplete = (figure) =>
  figure.items.length > 0 && countFilledBars(figure) === figure.bars;

/** `{ figures, bars, complete }` : nombre de figures, de mesures, et de figures bien remplies. */
export function describeFigures(figures) {
  return {
    figures: figures.length,
    bars: sum(figures.map(({ bars }) => bars)),
    complete: figures.filter(isComplete).length,
  };
}
export const listFigures = ({ sets }) => sets.flatMap(({ figs }) => figs);

// Morceaux
export const listFigureTunes = ({ items }) => items.map(({ id }) => findTune(id)).filter(Boolean);
export const listScores = (figures) =>
  figures
    .flatMap(listFigureTunes)
    .map(({ abc }) => abc)
    .filter(Boolean);

/**
 * Remplit une figure au hasard, si possible sans reprendre un morceau du reste du programme.
 * Rend `false` si les mesures ne tombent pas juste.
 */
export function fillFigure(figure, program, includesOthers) {
  const others = listFigures(program).filter((other) => other !== figure);
  const used = new Set(others.flatMap(listFigureTunes).map(({ title }) => normalizeTitle(title)));
  const tunes = listPlayableTunes(figure, usesAllTunes(includesOthers));
  const unused = tunes.filter(({ title }) => !used.has(normalizeTitle(title)));
  const choice = chooseTunes(figure.bars, unused) || chooseTunes(figure.bars, tunes);
  figure.items = choice?.items || [];
  return choice?.gap === 0;
}

/** Vide des figures puis les remplit. Rend le nombre de celles qui ne tombent pas juste. */
export function refillFigures(figures, program, includesOthers) {
  for (const figure of figures) figure.items = [];
  return figures.filter((figure) => !fillFigure(figure, program, includesOthers)).length;
}
