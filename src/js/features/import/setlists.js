/** Import des setlists, des chansons et des programmes céilí. Chaque fonction rend le nombre d'ajouts. */
import { listSeparateRepertoires } from "../../shared/ceilidh-groups.js";
import { addCeilidhOnly, findCeilidhOnlyTune } from "../../shared/ceilidh-tunes.js";
import { createTuneId } from "../../core/tunes/tune-id.js";
import {
  addSong,
  copySongDetails,
  getCeilidhPrograms,
  getData,
  getSetlists,
  getSongs,
  importSong,
  normalizeTitle,
} from "../../bridges/common.js";

const COPIED_FIELDS = ["who", "en", "ins", "txt", "nm", "nsub", "title", "sub", "ty", "r"];
const DEFAULT_NAME = "Setlist";

const clone = (value) => JSON.parse(JSON.stringify(value));
const asArray = (value) => (Array.isArray(value) ? value : []);

export function importSetlists({ sl: singleSetlist, setlists }, tuneIds, setIds) {
  let count = 0;
  for (const received of [singleSetlist, ...asArray(setlists)]) {
    if (!Array.isArray(received?.items)) continue;
    const items = received.items.map((item) => toItem(item, tuneIds, setIds)).filter(Boolean);
    if (hasSameSetlist(received, items.length)) continue;
    getSetlists().push({
      id: createTuneId(),
      name: received.name || DEFAULT_NAME,
      date: received.date || "",
      lieu: received.lieu || "",
      info: received.info || "",
      items,
      t: Date.now(),
    });
    count += 1;
  }
  return count;
}

const hasSameSetlist = (received, itemCount) =>
  getSetlists().some(
    (setlist) =>
      setlist.name === (received.name || DEFAULT_NAME) &&
      (setlist.date || "") === (received.date || "") &&
      setlist.items.length === itemCount,
  );

/** `k` : "s" suite, "m" morceau, "c" chanson, "t" texte. Rend `null` si la suite ou le morceau manque. */
function toItem(received, tuneIds, setIds) {
  const item = { k: received.k };
  for (const field of COPIED_FIELDS) if (received[field]) item[field] = received[field];
  if (received.k === "s") {
    if (!setIds[received.u]) return null;
    return { ...item, u: setIds[received.u], n: received.n || "" };
  }
  if (received.k === "m") {
    if (tuneIds[received.tid] == null) return null;
    return { ...item, tid: String(tuneIds[received.tid]), n: received.n || "" };
  }
  if (received.k === "c" && received.song) {
    const song = addSetlistSong(received.song);
    if (song) item.sid = song.id;
  }
  return item;
}

function addSetlistSong(received) {
  const song = addSong(received);
  if (song && received.ltx && !song.ltx) {
    Object.assign(song, { ltx: received.ltx }, clone(copySongDetails(received)));
  }
  return song;
}

export function importSongs({ songs }) {
  let count = 0;
  for (const received of asArray(songs)) {
    if (!importSong(received)) continue;
    count += 1;
    const title = normalizeTitle(received.title);
    const mine = getSongs().find((song) => normalizeTitle(song.title) === title);
    if (mine && received.lnk) mine.lnk = clone(received.lnk);
  }
  return count;
}

/** Morceaux du céilí seulement : ils gardent leur identifiant, connu des programmes. */
function importCeilidhTunes({ ktunes }, tuneIds) {
  for (const received of asArray(ktunes)) {
    if (received?.id == null) continue;
    tuneIds[received.id] = received.id;
    if (!findCeilidhOnlyTune(received.id)) addCeilidhOnly(clone(received));
  }
}

/** Répertoires de groupe ; celui qui porte déjà ce nom reste tel quel. */
function importRepertoires({ kreps: repertoires }) {
  for (const received of asArray(repertoires)) {
    const isKnown = listSeparateRepertoires().some(({ name }) => name === received?.name);
    if (!received?.rep || !received.name || isKnown) continue;
    getData().kreps = [...listSeparateRepertoires(), clone(received)];
  }
}

export function importCeilidhPrograms(received, tuneIds) {
  importCeilidhTunes(received, tuneIds);
  importRepertoires(received);
  return importPrograms(received, tuneIds);
}

function importPrograms({ kelly: programs }, tuneIds) {
  let count = 0;
  for (const received of asArray(programs)) {
    const alreadyThere = getCeilidhPrograms().some((program) => program.name === received?.name);
    if (!received?.name || alreadyThere) continue;
    const program = clone(received);
    const figures = (program.sets || []).flatMap((set) => set.figs || []);
    for (const figure of figures) {
      figure.items = (figure.items || [])
        .filter((item) => tuneIds[item.id] != null || item.t)
        .map((item) => (item.id == null ? item : { ...item, id: tuneIds[item.id] }));
    }
    getCeilidhPrograms().push(program);
    count += 1;
  }
  return count;
}
