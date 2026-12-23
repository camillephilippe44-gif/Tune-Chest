/** Suites des inscrits d'une session. */
import { displayTitle } from "../../../shared/legacy.js";
import { importTunes } from "../../../shared/legacy-sessions.js";
import { common } from "../state.js";
import { createNote, render } from "../templates.js";

export function showSharedSets(container, { findOwnTune }) {
  const { sets } = common.repertoire;
  if (sets.length) container.append(...sets.map((shared) => createSet(shared, findOwnTune)));
  else container.append(createNote("Aucune suite pour l’instant."));
}

function createSet({ pseudo, set, tunes }, findOwnTune) {
  const { card, ...refs } = render("common-set").refs;
  refs.name.textContent = set.name;
  refs.pseudo.textContent = pseudo || "?";
  refs.tunes.textContent = tunes
    .map(({ title }) => `${displayTitle(title)}${findOwnTune(title) ? " ✓" : ""}`)
    .join(" → ");
  refs.import.addEventListener("click", () => {
    importTunes(tunes, [{ ...set, ids: tunes.map(({ id }) => id) }], pseudo || "");
  });
  return card;
}
