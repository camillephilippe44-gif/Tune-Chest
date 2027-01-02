/** Sets et figures déjà joués dans les autres programmes, pour les reprendre. */
import { normalizeTitle } from "../../../bridges/common.js";
import { copyData } from "../../../shared/lists.js";
import { getGroup } from "./groups.js";
import { isPlayableOn, listFigureTunes, listPrograms } from "./programs.js";
import { findOtherPlace } from "./repeats.js";

const DETAILS = /\([^)]*\)/g;
const USELESS_WORDS = new Set(["set", "sets", "the"]);

const readWords = (name) =>
  name
    .replace(DETAILS, " ")
    .split(/[^\p{L}\p{N}]+/u)
    .map(normalizeTitle)
    .filter((word) => word && !USELESS_WORDS.has(word));

/** 2 : même nom ; 1 : l'un contient les mots de l'autre (« Caledonian », « Clare Caledonian ») ; 0. */
export function compareNames(a, b) {
  const [first, second] = [readWords(a), readWords(b)].sort((x, y) => x.length - y.length);
  if (!first.length || !first.every((word) => second.includes(word))) return 0;
  return first.length === second.length ? 2 : 1;
}

const getContent = ({ figs }) =>
  JSON.stringify(figs.map(({ r, bars, items }) => [r, bars, items.map(({ id, k }) => [id, k])]));

/** Ceux du même groupe d'abord, puis les plus récents. */
function listOthers(program) {
  const group = getGroup(program);
  return listPrograms()
    .filter((other) => other !== program)
    .sort((a, b) => (getGroup(b) === group) - (getGroup(a) === group) || (b.t || 0) - (a.t || 0));
}

/** Sets qui ont des morceaux, une fois chacun : `[{ set, program }]`. */
export function listPlayedSets(program) {
  const known = new Set();
  return listOthers(program)
    .flatMap((other) => other.sets.map((set) => ({ set, program: other })))
    .filter(({ set }) => {
      const content = getContent(set);
      if (known.has(content) || !set.figs.some(({ items }) => items.length)) return false;
      return known.add(content);
    });
}

/** Ceux dont le nom ressemble, le plus ressemblant d'abord. */
export const findPlayedSets = (program, name) =>
  listPlayedSets(program)
    .map((played) => ({ ...played, likeness: compareNames(played.set.name, name) }))
    .filter(({ likeness }) => likeness)
    .sort((a, b) => b.likeness - a.likeness);

/** Figures déjà remplies, de même durée et de même rythme : `[{ figure, number, set, program }]`. */
export function findPlayedFigures(program, figure) {
  const known = new Set();
  return listPlayedSets(program)
    .flatMap(({ set, program: other }) =>
      set.figs.map((one, index) => ({ figure: one, number: index + 1, set, program: other })),
    )
    .filter(({ figure: { r: rhythm, bars, items } }) => {
      const content = items.map(({ id, k }) => `${id}×${k}`).join();
      if (!content || bars !== figure.bars || !isPlayableOn(figure.r, rhythm)) return false;
      return !known.has(content) && Boolean(known.add(content));
    });
}

/**
 * Copie les morceaux d'une figure jouée ; un morceau déjà pris ailleurs dans le programme est laissé
 * de côté. Rend les titres laissés.
 */
export function reuseFigure(program, figure, { figure: played, program: source }) {
  figure.items = [];
  const left = [];
  for (const { id, k } of played.items) {
    const [tune] = listFigureTunes({ items: [{ id }] });
    if (!tune) continue;
    if (findOtherPlace(program, tune)) left.push(tune.title);
    else figure.items.push({ id, k });
  }
  keepShared(program, source, figure.items);
  return left;
}

/** Remplace les figures d'un set par celles d'un set déjà joué. Rend les titres laissés de côté. */
export function reuseSet(program, set, { set: played, program: source }) {
  set.figs = played.figs.map(({ r, bars }) => ({ r, bars, items: [] }));
  return set.figs.flatMap((figure, index) =>
    reuseFigure(program, figure, { figure: played.figs[index], program: source }),
  );
}

/** Un morceau reçu d'un autre musicien n'est que dans le lot joint à son programme. */
function keepShared(program, { pool }, items) {
  for (const { id } of items) {
    const tune = pool?.t?.[id];
    if (!tune) continue;
    program.pool = { t: {}, s: {}, c: {}, ...program.pool };
    program.pool.t[id] ??= copyData(tune);
  }
}
