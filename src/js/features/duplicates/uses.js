/** Où un morceau est joué : suites, programmes de céilí, setlists ; et l'échange contre un autre. */
import { changeSetTunes, getData, getSets } from "../../bridges/common.js";
import { listSetsToLearn } from "../../shared/sets-to-learn.js";

/** Les groupes partagés gardent leur propre copie du morceau : on n'y touche pas. */
const listOwnSetlists = ({ setlists = [], bands = [] }) => [
  ...setlists,
  ...bands.filter(({ sh: sharing }) => !sharing).flatMap(({ sls = [] }) => sls),
];

const isTune = (id) => (other) => String(other) === String(id);

const listFigureItems = ({ kelly = [] }, id) =>
  kelly.flatMap(({ sets = [] }) =>
    sets.flatMap(({ figs = [] }) =>
      figs.flatMap(({ items = [] }) => items.filter((item) => isTune(id)(item.id))),
    ),
  );
const listSetlistItems = (data, id) =>
  listOwnSetlists(data).flatMap(({ items = [] }) => items.filter(({ tid }) => isTune(id)(tid)));
const listSetsWith = (sets, id) => sets.filter(({ ids }) => ids.some(isTune(id)));

/** `{ sets, figures, setlists }` : nombre de places. */
export const countUses = ({ id }) => ({
  sets: listSetsWith(getSets(), id).length,
  figures: listFigureItems(getData(), id).length,
  setlists: listSetlistItems(getData(), id).length,
});

/** À enregistrer ensuite. */
export function replaceEverywhere(removed, kept) {
  const change = (ids) => ids.map((id) => (isTune(removed.id)(id) ? kept.id : id));
  for (const set of listSetsWith(getSets(), removed.id)) changeSetTunes(set, change(set.ids));
  for (const set of listSetsWith(listSetsToLearn(), removed.id)) set.ids = change(set.ids);
  for (const item of listFigureItems(getData(), removed.id)) item.id = kept.id;
  for (const item of listSetlistItems(getData(), removed.id)) item.tid = kept.id;
}
