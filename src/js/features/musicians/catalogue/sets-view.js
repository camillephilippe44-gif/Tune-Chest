/** Suites d'un musicien, avec leurs partitions, à regarder et à écouter avant de les importer. */
import { describeMusician } from "../../../bridges/messages.js";
import { showVisitedSet } from "../../../bridges/musicians.js";
import { importTunes } from "../importing/import-tunes.js";
import { visit } from "../state.js";
import { createNote } from "../templates.js";
import { findKnownTune } from "./own-tunes.js";

export function showSets(container, { musician, catalogue, ownTunes }) {
  const { sets, tunes } = catalogue;
  if (!sets.length) container.append(createNote("Pas de suite."));
  const owner = describeMusician(musician.user_id, musician.pseudo);
  sets.forEach((set, index) => {
    showVisitedSet(container, {
      set,
      tunes: set.ids.map((id) => tunes.find((tune) => tune.id === id)),
      state: getState(index),
      isOwned: (tune) => Boolean(findKnownTune(ownTunes, tune)),
      onImport: (found) => importTunes(found, [set], owner),
    });
  });
}

function getState(index) {
  if (!visit.sets.has(index)) visit.sets.set(index, { isOpen: false, fullScores: new Set() });
  return visit.sets.get(index);
}
