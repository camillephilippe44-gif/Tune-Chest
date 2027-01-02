/**
 * Un programme, ou un seul set, vu comme une suite de titres du Live : un par figure, ou un par set.
 * `part` : `{ name, sets }`. Une place : `{ set, figure }`, la figure absente si c'est le set entier.
 */
import { displayTitle, translate } from "../../../bridges/common.js";
import { getRhythmColor } from "../../../bridges/tune.js";
import { getKeyLabel } from "../../../shared/music/tune-keys.js";
import { describeItem, describeTimes, getItemTune } from "../model/items.js";
import { getTempo } from "../model/tempos.js";

const EMPTY = "à remplir";

const describeTempo = (figure, { name }) => `♩\u00a0${getTempo(figure, name)}`;
/** « reel · 128 mes. · ♩ 118 » ; une danse libre n'a pas de durée. */
const describeShape = (figure, set) => {
  const { r: rhythm, bars } = figure;
  return [rhythm, bars ? `${bars} mes.` : "libre", describeTempo(figure, set)].join(" · ");
};
export const getFigureName = (figure, index, set) =>
  [
    `Figure ${index + 1}`,
    figure.r,
    figure.bars && `${figure.bars} mes.`,
    describeTempo(figure, set),
  ]
    .filter(Boolean)
    .join(" · ");
export const getSetName = ({ sets }, set) =>
  sets.length > 1 ? `${sets.indexOf(set) + 1}. ${set.name}` : set.name;

/** Morceaux d'une figure, sans ceux que l'on a supprimés : `[{ item, tune }]`. */
export const listTunes = ({ items }) =>
  items.map((item) => ({ item, tune: describeItem(item) })).filter(({ tune }) => tune);

/** « G maj · 2 parties · ×3 ». */
export function describeTune({ item, tune }) {
  const key = getItemTune(item) ? getKeyLabel(tune) : tune.key;
  const parts = tune.parts && `${tune.parts} partie${tune.parts > 1 ? "s" : ""}`;
  return [key, parts, describeTimes(item)].filter(Boolean).join(" · ");
}

const describeFigure = (figure) =>
  listTunes(figure)
    .map(({ tune }) => displayTitle(tune.title))
    .join(" / ") || translate(EMPTY);

/** `createBody(figures)` : le contenu d'une page, avec `[{ figure, name }]` ; le nom, si c'est un set. */
export function listLines(part, { isBySet, createBody }) {
  if (isBySet) return part.sets.map((set, index) => createSetLine(set, index, createBody));
  return part.sets.flatMap((set) => [
    { isHeading: true, title: getSetName(part, set) },
    ...set.figs.map((figure, index) => createFigureLine(set, { figure, index, createBody })),
  ]);
}

const createSetLine = (set, index, createBody) => ({
  number: index + 1,
  title: set.name,
  detail: set.figs.map(({ r: rhythm, bars }) => `${rhythm} ${bars || ""}`.trim()).join(" · "),
  color: getRhythmColor(set.figs[0]?.r),
  createBody: () =>
    createBody(
      set.figs.map((figure, place) => ({
        figure,
        name: translate(getFigureName(figure, place, set)),
      })),
    ),
});

const createFigureLine = (set, { figure, index, createBody }) => ({
  number: index + 1,
  title: describeFigure(figure),
  name: set.name,
  tag: translate(describeShape(figure, set)),
  remark: figure.n,
  color: getRhythmColor(figure.r),
  createBody: () => createBody([{ figure }]),
});

// Places : les mêmes, que les titres soient des figures ou des sets
const listPlaces = ({ sets }, isBySet) =>
  isBySet
    ? sets.map((set) => ({ set }))
    : sets.flatMap((set) => set.figs.map((figure) => ({ set, figure })));
export const getPlace = (part, isBySet, title) => listPlaces(part, isBySet)[title];

/** Position du titre à cette place ; -1 si elle n'existe plus. */
export const findTitle = (part, isBySet, { set, figure }) =>
  listPlaces(part, isBySet).findIndex(
    (place) => place.set === set && (isBySet || !figure || place.figure === figure),
  );
