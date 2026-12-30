/** Titres d'une setlist dans le Live, et ceux que j'ai choisi d'ouvrir. */
import { createRandomId } from "../../../shared/ids.js";
import { isOpenedInLive, openInLive } from "../../../services/my-live.js";
import { describeItems, HEADING } from "../setlist-items.js";
import { getFullName } from "./live-names.js";

/** `{ item, line, setlist, name }` pour chaque chanson, morceau ou suite, dans l'ordre. */
export function listTitles(setlist) {
  const lines = describeItems(setlist);
  return setlist.items
    .map((item, index) => ({ item, line: lines[index], setlist, name: getFullName(lines[index]) }))
    .filter(({ item }) => item.k !== HEADING);
}

export const isChosen = ({ item }) => isOpenedInLive(item.uid);

/** À enregistrer ensuite (`saveData`). */
export function choose({ item }, isWanted) {
  item.uid ||= createRandomId("x");
  openInLive(item.uid, isWanted);
}

/** Positions des titres choisis. */
export const listChosen = (titles) =>
  titles.map((_, index) => index).filter((index) => isChosen(titles[index]));
