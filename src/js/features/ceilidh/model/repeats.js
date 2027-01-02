/** Morceaux joués deux fois dans un programme, et figures à finir. */
import { normalizeTitle } from "../../../bridges/common.js";
import { describeItem } from "./items.js";
import { countFilledBars, isComplete, isSuspectOn } from "./programs.js";

const UNKNOWN = "?";

/**
 * Des airs différents portent le même nom : le titre ne suffit que si le rythme va aussi, et si rien
 * ne dit que ce sont deux morceaux de The Session.
 */
export function isSameTune(a, b) {
  if (a.id != null && String(a.id) === String(b.id)) return true;
  if (a.tsid && b.tsid) return String(a.tsid) === String(b.tsid);
  if (normalizeTitle(a.title) !== normalizeTitle(b.title)) return false;
  return a.rhythm === b.rhythm || [a.rhythm, b.rhythm].includes(UNKNOWN);
}

/** Chaque morceau du programme et sa place : `{ tune, item, set, figure, number }`. */
export const listPlaces = ({ sets }) =>
  sets.flatMap((set) =>
    set.figs.flatMap((figure, index) =>
      figure.items.flatMap((item) => {
        const tune = describeItem(item);
        return tune ? [{ tune, item, set, figure, number: index + 1 }] : [];
      }),
    ),
  );

/** Où ce morceau est déjà joué ; `exceptItem` : la place que l'on regarde. */
export const findOtherPlace = (program, tune, exceptItem = null) =>
  listPlaces(program).find(
    ({ tune: other, item }) => item !== exceptItem && isSameTune(other, tune),
  );

export const describePlace = ({ set, number }) => `${set.name}, fig. ${number}`;

/**
 * Ce qui reste à corriger, dans l'ordre : `[{ set, place, title | missing | isEmpty | remark }]` ;
 * `isToReview` : marqué pendant la soirée ;
 * `rhythm` et `wanted` pour un morceau d'un autre rythme que la figure.
 */
export function listProblems(program) {
  const problems = [];
  const seen = [];
  const places = listPlaces(program);
  for (const set of program.sets) {
    set.figs.forEach((figure, index) => {
      const place = describePlace({ set, number: index + 1 });
      for (const { tune, item } of places.filter((one) => one.figure === figure)) {
        if (item.rv) problems.push({ set, place, title: tune.title, isToReview: true });
        const first = seen.find((one) => isSameTune(one.tune, tune));
        if (first) problems.push({ set, place, title: tune.title, other: first.place });
        else seen.push({ tune, place });
        if (isSuspectOn(figure.r, tune.rhythm)) {
          problems.push({ set, place, title: tune.title, rhythm: tune.rhythm, wanted: figure.r });
        }
      }
      if (figure.n) problems.push({ set, place, remark: figure.n });
      if (!figure.items.length) problems.push({ set, place, isEmpty: true });
      else if (!isComplete(figure)) {
        problems.push({ set, place, missing: figure.bars - countFilledBars(figure) });
      }
    });
  }
  return problems;
}
