/** Suites d'un musicien, avec leurs partitions, à regarder et à écouter avant de les importer. */
import { getMyId } from "../../../bridges/common.js";
import { describeMusician } from "../../../bridges/messages.js";
import { showVisitedSet } from "../../../bridges/musicians.js";
import { importTunes } from "../importing/import-tunes.js";
import { visit } from "../state.js";
import { createSubscribeButton } from "../subscriptions/subscribe-button.js";
import { createNote, render } from "../templates.js";
import { createLearningTest, findKnownTune, isTuneToLearn } from "./own-tunes.js";
import { createSearchField, matchesSearch } from "./search-field.js";
import { createEmptyList, matchesShared } from "./shared-buttons.js";

export function showSets(container, context) {
  const { sets, tunes } = context.catalogue;
  if (!sets.length) {
    container.append(createNote("Pas de suite."));
    return;
  }
  const tunesById = new Map(tunes.map((tune) => [tune.id, tune]));
  const entries = sets.map((set) => ({ set, tunes: set.ids.map((id) => tunesById.get(id)) }));
  const list = document.createElement("div");
  const drawList = () => {
    list.replaceChildren();
    fillList(list, entries, context);
  };
  if (context.musician.user_id !== getMyId()) {
    container.append(createSubscribeButton(context.musician));
  }
  container.append(createSearchField("Rechercher une suite ou un morceau…", drawList), list);
  drawList();
}

function fillList(list, entries, context) {
  const { musician, ownTunes, isKnown, showAll } = context;
  const owner = describeMusician(musician.user_id, musician.pseudo);
  const importSets = (chosen) => {
    const found = new Set(chosen.flatMap(({ tunes }) => tunes.filter(Boolean)));
    importTunes(
      [...found],
      chosen.map(({ set }) => set),
      owner,
    );
  };
  const shown = entries.filter(
    ({ set, tunes }) =>
      matchesShared(set, isKnown) && matchesSearch([set.name, ...tunes.map((tune) => tune?.title)]),
  );
  if (!shown.length) {
    list.append(createEmptyList("Aucune suite ne correspond.", showAll));
    return;
  }
  const missing = shown.filter(({ set }) => !isKnown(set));
  list.append(createToolbar(shown.length, missing, importSets));
  const isLearning = createLearningTest(context.catalogue.tunes);
  for (const { set, tunes } of shown) {
    showVisitedSet(list, {
      set,
      tunes,
      state: getState(set),
      isOwned: (tune) => Boolean(findKnownTune(ownTunes, tune)),
      isToLearn: (tune) => isTuneToLearn(ownTunes, tune),
      isKnown: isKnown(set),
      isLearning: isLearning(set),
      onImport: () => importSets([{ set, tunes }]),
      onImportTune: (tune) => importTunes([tune], [], owner),
    });
  }
}

/** « Tout importer » : les suites affichées que je n'ai pas. */
function createToolbar(count, missing, importSets) {
  const { content, refs } = render("tunes-toolbar");
  refs.count.textContent = `${count} suite${count > 1 ? "s" : ""}`;
  refs.select.remove();
  refs.importAll.textContent = `📥 Tout importer (${missing.length})`;
  refs.importAll.addEventListener("click", () => importSets(missing));
  if (missing.length < 2) refs.importAll.remove();
  return content;
}

function getState({ name, ids }) {
  const key = JSON.stringify([name, ids]);
  if (!visit.sets.has(key)) visit.sets.set(key, { isOpen: false, fullScores: new Set() });
  return visit.sets.get(key);
}
