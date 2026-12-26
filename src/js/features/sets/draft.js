/** Suite en cours d'écriture. Elle survit au changement d'onglet. */
import { displayTitle, findTune, getSets, openTab, saveData } from "../../bridges/common.js";
import { stopPlayback } from "../../bridges/common.js";
import { isWideLayout } from "../../bridges/catalog.js";
import { hasAutomaticName } from "./automatic-name.js";
import { openOnly, openSets } from "./card-state.js";
import {
  getCategoryLabel,
  guessCategory,
  joinTitles,
  listTunes,
  shareContexts,
} from "./category.js";
import { keepForTunes } from "./ending.js";
import { scrollToSet } from "./redraw.js";
import { listIdsToPublish, publishTunes } from "./visibility.js";

const createDraft = () => ({
  name: "",
  ids: [],
  ctx: [],
  num: 0,
  isPrivate: false,
  /** Suite modifiée, ou `null` pour une nouvelle suite. */
  editedSet: null,
  /** `isAutomatic` : rythme choisi d'après le premier morceau, sans que rien soit cherché. */
  search: { text: "", rhythm: "", key: "", region: "", isAutomatic: false },
});

let draft = createDraft();

export const getDraft = () => draft;
export const isEditingSet = () => draft.editedSet !== null;
/**
 * Place de la suite modifiée, ou -1. Elle peut avoir changé de place, ou avoir été remplacée par la
 * synchro : on la retrouve à sa date de création.
 */
export function findEditedIndex() {
  const { editedSet } = draft;
  if (!editedSet) return -1;
  const index = getSets().indexOf(editedSet);
  if (index >= 0 || !editedSet.t) return index;
  return getSets().findIndex(({ t, name }) => t === editedSet.t && name === editedSet.name);
}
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
    // Vide, il sera refait d'après les morceaux.
    name: hasAutomaticName(getSets()[index]) ? "" : name,
    num: num || 0,
    ids: [...ids],
    ctx: [...(ctx || [])],
    isPrivate: Boolean(priv),
    editedSet: getSets()[index],
  };
  // Grand écran : le formulaire prend la colonne de droite ; sinon, il s'ouvre juste sous le nom.
  if (isWideLayout()) openOnly(index);
  else openSets.delete(index);
  stopPlayback();
  openTab("sets");
  scrollToSet(index);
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
  const index = findEditedIndex();
  const previous = sets[index];
  const set = createSet(previous, sets.length + 1);
  if (previous) sets[index] = set;
  else sets.push(set);
  shareContexts(set);
  const published = publishTunes(listTunes(listIdsToPublish(set, previous)));
  resetDraft();
  saveData();
  return published;
}

function createSet(previous, number) {
  const { ids, ctx, num, isPrivate } = draft;
  const name = draft.name.trim();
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
    tr: keepForTunes(previous?.tr, ids),
    kb: keepForTunes(previous?.kb, ids),
  };
  // Une donnée vide n'est pas enregistrée : la synchro la verrait comme un changement.
  return Object.fromEntries(Object.entries(set).filter(([, value]) => value !== undefined));
}
