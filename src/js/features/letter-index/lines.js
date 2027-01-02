/** Lignes de la liste affichée, avec leur lettre : ce que parcourt l'index alphabétique. */
import { getFilters, isSetInView, revealSet } from "../../bridges/catalog.js";
import { findTune, getActiveTab, getScreenRoot, getSets } from "../../bridges/common.js";
import { getFirstLetter } from "../../shared/letter-bar/letters.js";

const HEADINGS = ".gh";
/** Tris de Mes morceaux qui ne suivent pas l'alphabet. */
const OTHER_SORTS = ["added", "oldest", "stars", "lvl"];

/**
 * Rend `{ list, lines, headings }`, ou `null` si l'écran affiché n'a pas d'index.
 * Chaque ligne est `{ letter, element }`, ou `{ letter, reveal }` si elle n'est pas encore dessinée.
 * `headings` : titres qui coupent la liste en groupes, chacun classé de A à Z.
 */
export function readList() {
  switch (getActiveTab()) {
    case "cat":
    case "learn":
    case "kelly":
      return !OTHER_SORTS.includes(getFilters().o)
        ? readCards("list", ".card.tc[data-id]:not(.op)")
        : null;
    case "grid":
      return readCards("gl", ".card[data-id]");
    case "sets":
      return { list: getScreenRoot(), lines: listSets(), headings: [] };
    default:
      return null;
  }
}

function readCards(listId, cardSelector) {
  const list = document.getElementById(listId);
  if (!list) return null;
  const lines = [...list.querySelectorAll(cardSelector)].map((element) => {
    const tune = findTune(element.dataset.id);
    return { letter: tune ? getFirstLetter(tune.title) : "", element };
  });
  return { list, lines, headings: [...list.querySelectorAll(HEADINGS)] };
}

/** Toutes les suites : les groupes fermés s'ouvrent quand on y va. */
function listSets() {
  return getSets()
    .map((set, index) => ({ name: set.name, index, isShown: isSetInView(set) }))
    .filter(({ isShown }) => isShown)
    .sort((a, b) => a.name.localeCompare(b.name, "fr"))
    .map(({ name, index }) => ({ letter: getFirstLetter(name), reveal: () => revealSet(index) }));
}
