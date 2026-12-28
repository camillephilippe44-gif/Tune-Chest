/** Liste des suites d'un musicien suivi : recherche, puis groupes par rythme. */
import { normalizeTitle } from "../../../bridges/common.js";
import { describeMusician } from "../../../bridges/messages.js";
import {
  createSetGroupHeader,
  groupSetsByCategory,
  showVisitedSet,
} from "../../../bridges/musicians.js";
import {
  createComparison,
  createLearningTest,
  findKnownTune,
  indexOwnTunes,
  isTuneToLearn,
} from "../catalogue/own-tunes.js";
import { importTunes } from "../importing/import-tunes.js";
import { createNote, render } from "../templates.js";
import { findSets, linkTunes } from "./find-sets.js";

/** Ce qui est cherché et déplié chez chaque musicien, tant que l'appli reste ouverte. */
const views = new Map();
function getView(userId) {
  if (!views.has(userId)) views.set(userId, { search: "", openGroups: new Set(), sets: new Map() });
  return views.get(userId);
}

/** Remplit `container`. */
export function createSetList(container, musician, catalogue) {
  const entries = linkTunes(catalogue);
  if (!entries.length) {
    container.replaceChildren(createNote("Pas de suite."));
    return;
  }
  const view = getView(musician.id);
  const { content, refs } = render("subscribed-list");
  const ownTunes = indexOwnTunes();
  const context = {
    view,
    owner: describeMusician(musician.id, musician.name),
    isKnown: createComparison(ownTunes, catalogue).sets,
    isLearning: createLearningTest(catalogue.tunes || []),
    isOwned: (tune) => Boolean(findKnownTune(ownTunes, tune)),
    isToLearn: (tune) => isTuneToLearn(ownTunes, tune),
  };
  const redraw = () => drawGroups(refs, entries, context);
  refs.search.value = view.search;
  refs.search.addEventListener("input", () => {
    view.search = refs.search.value;
    redraw();
  });
  container.replaceChildren(content);
  redraw();
}

function drawGroups(refs, entries, context) {
  const { view } = context;
  const found = findSets(entries, view.search, normalizeTitle);
  const count = found.length;
  refs.count.textContent = `${count} suite${count > 1 ? "s" : ""}`;
  refs.groups.replaceChildren();
  if (!found.length) refs.groups.append(createNote("Aucune suite ne correspond."));
  const groups = groupSetsByCategory(found, ({ set }) => set.cat || "?");
  for (const [category, grouped] of groups) {
    const isOpen = Boolean(view.search) || groups.length === 1 || view.openGroups.has(category);
    const toggleGroup = () => {
      if (!view.openGroups.delete(category)) view.openGroups.add(category);
      drawGroups(refs, entries, context);
    };
    refs.groups.append(createSetGroupHeader(category, grouped.length, isOpen, toggleGroup));
    if (isOpen) for (const entry of grouped) showSet(refs.groups, entry, context);
  }
}

function showSet(container, { set, tunes }, context) {
  const { view, owner, isKnown, isLearning, isOwned, isToLearn } = context;
  showVisitedSet(container, {
    set,
    tunes,
    state: getSetState(view, set),
    isOwned,
    isToLearn,
    isKnown: isKnown(set),
    isLearning: isLearning(set),
    onImport: () => importTunes([...new Set(tunes.filter(Boolean))], [set], owner),
    onImportTune: (tune) => importTunes([tune], [], owner),
  });
}

function getSetState({ sets }, { name, ids }) {
  const key = JSON.stringify([name, ids]);
  if (!sets.has(key)) sets.set(key, { isOpen: false, fullScores: new Set() });
  return sets.get(key);
}
