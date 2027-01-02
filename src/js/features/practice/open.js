/** Ce qu'on révise : une setlist, un titre seul, ou plusieurs titres choisis. */
import { getBands } from "../../bridges/common.js";
import { listCeilidhSetlists } from "../../bridges/ceilidh.js";
import { describeItems } from "../../bridges/practice.js";
import { getTitleKey } from "../../services/my-practice.js";
import { getLast, setLast } from "./settings.js";
import { openWindow } from "./window.js";

const HEADING = "t";

/** `[{ item, key, name, setlist }]` ; les titres de partie ne se révisent pas. */
function listTitles(setlist) {
  const lines = describeItems(setlist);
  return setlist.items
    .map((item, index) => ({ item, key: getTitleKey(item), name: lines[index].title, setlist }))
    .filter(({ item }) => item.k !== HEADING);
}

/** `startKey` : titre par lequel commencer ; `onClose` : appelé au retour. */
export function openSetlist(setlist, { startKey, onClose } = {}) {
  const remember = (key, title) => setLast({ l: setlist.id, k: key, n: setlist.name, t: title });
  openWindow({
    name: setlist.name,
    titles: listTitles(setlist),
    startKey,
    onClose,
    onTitle: setlist.id ? remember : undefined,
  });
}

export function openTitles(name, items, { startKey, onClose } = {}) {
  const [item] = items;
  const remember = (key, title) => setLast({ i: item, k: key, n: "", t: title });
  openWindow({
    name,
    titles: listTitles({ name, items }),
    startKey,
    onClose,
    onTitle: items.length === 1 ? remember : undefined,
  });
}

/** `null` si la setlist ou le titre n'existe plus. */
export function findLatest() {
  const last = getLast();
  if (!last) return null;
  const { i: item, l: id, k: startKey, t: title } = last;
  if (item) {
    const exists = getBands().some(
      ({ zs = [], songs = [] }) =>
        zs.some((set) => set.id === item.z) || songs.some((song) => song.id === item.sid),
    );
    const resume = (options) => openTitles(title, [item], options);
    return exists ? { name: "", title, resume } : null;
  }
  const setlist = [...getBands().flatMap(({ sls = [] }) => sls), ...listCeilidhSetlists()].find(
    (other) => other.id === id,
  );
  if (!setlist) return null;
  const resume = (options) => openSetlist(setlist, { ...options, startKey });
  return { name: setlist.name, title, resume };
}
