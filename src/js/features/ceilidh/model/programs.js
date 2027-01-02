/**
 * Programmes de céilí, enregistrés dans le catalogue (`kelly`). Un programme contient des sets
 * (`sets`), chaque set des figures (`figs`) : `{ r: rythme, bars, items, n: remarque }`, `bars` à 0 pour
 * une danse sans durée fixe ; les morceaux (`items`) sont décrits dans items.js.
 */
import { getCollection } from "../../../bridges/common.js";
import { countItemBars, getItemTune } from "./items.js";
import { sortRepertoires } from "../../../shared/ceilidh-groups.js";
import { isCeilidhTune, listAllTunes, listCeilidhTunes } from "../../../shared/ceilidh-tunes.js";

const NEW_FIGURE = { rhythm: "reel", bars: 128 };
/** Rythmes qui se jouent sur les mêmes figures. */
const EQUIVALENT_RHYTHMS = {
  reel: ["single reel"],
  jig: ["slide", "single jig"],
  slide: ["jig"],
};

export function listPrograms() {
  const programs = getCollection("kelly");
  sortRepertoires(programs);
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

/** Ajoute un set à remplir ; `figures` : `[{ rhythm, bars }]`. Rend le set. */
export function addSet(program, { name, figures }) {
  // Deux sets peuvent porter le même nom : la synchro les distingue par `uid`.
  const uid = `${Date.now()}-${program.sets.length}`;
  const set = {
    uid,
    name: name || `Set ${program.sets.length + 1}`,
    figs: figures.map(createFigure),
  };
  program.sets.push(set);
  return set;
}

export const countCeilidhTunes = () => listCeilidhTunes().length;

/** Sans morceau marqué « céilí », tous ceux du bon rythme sont utilisés. */
export const usesAllTunes = (includesOthers) => includesOthers || !countCeilidhTunes();

export const isPlayableOn = (rhythm, tuneRhythm) =>
  tuneRhythm === rhythm || Boolean(EQUIVALENT_RHYTHMS[rhythm]?.includes(tuneRhythm));

/**
 * Un air du même nom a pu se glisser là : autre rythme, ou jig dans une figure de slides. Un slide
 * dans une figure de jigs est courant.
 */
export const isSuspectOn = (rhythm, tuneRhythm) =>
  Boolean(tuneRhythm && tuneRhythm !== "?") &&
  (!isPlayableOn(rhythm, tuneRhythm) || (rhythm === "slide" && tuneRhythm === "jig"));

export const listPlayableTunes = (figure, allTunes) =>
  listAllTunes().filter(
    (tune) =>
      tune.abc &&
      !tune.learn &&
      tune.bars > 0 &&
      isPlayableOn(figure.r, tune.rhythm) &&
      (allTunes || isCeilidhTune(tune)),
  );

// Mesures
const sum = (numbers) => numbers.reduce((total, number) => total + number, 0);
export const countFilledBars = ({ items }) => sum(items.map(countItemBars));
export const isComplete = (figure) =>
  figure.items.length > 0 && (!figure.bars || countFilledBars(figure) === figure.bars);

/** `{ figures, bars, complete }` : nombre de figures, de mesures, et de figures bien remplies. */
export function describeFigures(figures) {
  return {
    figures: figures.length,
    bars: sum(figures.map(({ bars }) => bars)),
    complete: figures.filter(isComplete).length,
  };
}
/** Un set où il faut compter les parties : une figure au moins a une durée précise. */
export const isTimed = ({ figs }) => figs.some(({ bars }) => bars);

export const listFigures = ({ sets }) => sets.flatMap(({ figs }) => figs);

// Morceaux
export const listFigureTunes = ({ items }) => items.map(getItemTune).filter(Boolean);
export const listScores = (figures) =>
  figures
    .flatMap(listFigureTunes)
    .map(({ abc }) => abc)
    .filter(Boolean);

// Un morceau supprimé
const hasId = (id) => (item) => String(item.id) === String(id);
export const isInPrograms = (id) =>
  listPrograms()
    .flatMap(listFigures)
    .some(({ items }) => items.some(hasId(id)));
/** Le retire de toutes les figures. */
export function dropTune(id) {
  for (const figure of listPrograms().flatMap(listFigures)) {
    figure.items = figure.items.filter((item) => !hasId(id)(item));
  }
}
