/** Suite en cours d'écriture. Elle survit au changement d'onglet. */
import { displayTitle, findTune, getSets, openTab, saveData } from "../../bridges/common.js";
import { scrollToTop, stopPlayback } from "../../bridges/common.js";
import {
  getCategoryLabel,
  guessCategory,
  joinTitles,
  listTunes,
  shareContexts,
} from "./category.js";
import { keepEndings } from "./ending.js";
import { listIdsToPublish, publishTunes } from "./visibility.js";

const createDraft = () => ({
  name: "",
  ids: [],
  ctx: [],
  num: 0,
  isPrivate: false,
  /** Place de la suite modifiée, ou `null` pour une nouvelle suite. */
  editedIndex: null,
  /** `isAutomatic` : rythme choisi d'après le premier morceau, sans que rien soit cherché. */
  search: { text: "", rhythm: "", key: "", region: "", isAutomatic: false },
});

let draft = createDraft();

export const getDraft = () => draft;
export const isEditingSet = () => draft.editedIndex !== null;
export function resetDraft() {
  draft = createDraft();
}

/** Commence une suite avec ces morceaux. */
export function startSet(ids) {
  draft = { ...createDraft(), ids };
  openTab("sets");
}

/** Ouvre une suite enregistrée pour la modifier. */
export function editSet(index) {
  const { name, num, ids, ctx, priv } = getSets()[index];
  draft = {
    ...createDraft(),
    name,
    num: num || 0,
    ids: [...ids],
    ctx: [...(ctx || [])],
    isPrivate: Boolean(priv),
    editedIndex: index,
  };
  stopPlayback();
  openTab("sets");
  scrollToTop();
}

export function addTune(id) {
  draft.ids.push(id);
  const { search } = draft;
  const rhythm = findTune(id)?.rhythm;
  if (draft.ids.length === 1 && !search.rhythm && rhythm && rhythm !== "?") search.rhythm = rhythm;
  search.isAutomatic = true;
  search.text = "";
}

export const hasTune = (id) => draft.ids.some((other) => String(other) === String(id));

export function removeTune(position) {
  draft.ids.splice(position, 1);
}

/** Échange un morceau avec son voisin ; `offset` : -1 pour monter, 1 pour descendre. */
export function moveTune(position, offset) {
  const target = position + offset;
  if (target < 0 || target >= draft.ids.length) return;
  const { ids } = draft;
  [ids[position], ids[target]] = [ids[target], ids[position]];
}

export const listTitles = () => draft.ids.map((id) => displayTitle(findTune(id)?.title || "?"));

/** Enregistre la suite, puis repart d'une suite vide. Rend le nombre de morceaux rendus publics. */
export function saveDraft() {
  const sets = getSets();
  const previous = isEditingSet() ? sets[draft.editedIndex] : undefined;
  const set = createSet(previous, sets.length + 1);
  if (previous) sets[draft.editedIndex] = set;
  else sets.push(set);
  shareContexts(set);
  const published = publishTunes(listTunes(listIdsToPublish(set, previous)));
  resetDraft();
  saveData();
  return published;
}

function createSet(previous, number) {
  const { name, ids, ctx, num, isPrivate } = draft;
  const category = guessCategory(ids);
  const set = {
    ...previous,
    name: name || joinTitles(ids) || `${getCategoryLabel(category)} ${number}`,
    ids: [...ids],
    cat: category,
    t: previous?.t || Date.now(),
    ctx: [...ctx],
    num: num > 0 ? num : undefined,
    priv: isPrivate ? 1 : undefined,
    tr: previous && keepEndings(previous, ids),
  };
  // Une donnée vide n'est pas enregistrée : la synchro la verrait comme un changement.
  return Object.fromEntries(Object.entries(set).filter(([, value]) => value !== undefined));
}
