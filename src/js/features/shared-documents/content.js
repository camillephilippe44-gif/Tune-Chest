/** Contenu d'un partage : ce qui part vers les autres membres, et ce qui en revient. */
import { getSets, getSongs, copySongDetails } from "../../bridges/common.js";
import { getPublicGrid } from "../../bridges/grids.js";
import { getSetCategory } from "../../bridges/setlists.js";
import { findGroupTune } from "../../shared/ceilidh-groups.js";
import { listAllTunes } from "../../shared/ceilidh-tunes.js";
import { copyData } from "../../shared/lists.js";
import { replaceContent } from "../../core/replace-content.js";
import { BAND, getKind, SETLIST } from "./kinds.js";
import { fillBandPool, fillPool } from "./pool.js";

/** Nature d'une setlist dans la corbeille d'un groupe. */
const BINNED_SETLIST = "l";

/** Copie d'un morceau à joindre à un partage : sans notes personnelles. */
export const copyTune = (tune) => ({
  id: String(tune.id),
  title: tune.title,
  ot: tune.ot || undefined,
  rhythm: tune.rhythm,
  key: tune.key,
  pk: tune.pk || undefined,
  parts: tune.parts || 0,
  bars: tune.bars || 0,
  comp: tune.comp || "",
  vs: tune.vs || undefined,
  abc: tune.abc || "",
  grid: getPublicGrid(tune),
});

const copySet = (set) => ({
  uid: set.uid,
  name: set.name,
  ids: set.ids.map(String),
  cat: getSetCategory(set),
  tr: set.tr || undefined,
  kb: set.kb || undefined,
});

const copySong = (song) => ({
  id: song.id,
  title: song.title,
  sub: song.sub || "",
  ty: song.ty || "",
  r: song.r || "",
  ltx: song.ltx || "",
  ...copySongDetails(song),
});

const catalog = {
  findTune(id) {
    const own = copyIfFound(listAllTunes(), (tune) => String(tune.id) === String(id), copyTune);
    const inGroup = own || findGroupTune(id);
    return own || (inGroup && copyTune(inGroup));
  },
  findSet: (uid) => copyIfFound(getSets(), (set) => set.uid === uid, copySet),
  findSong: (id) => copyIfFound(getSongs(), (song) => song.id === id, copySong),
};
function copyIfFound(items, isWanted, copy) {
  const found = items.find(isWanted);
  return found && copy(found);
}

const listBinnedSetlists = ({ bin = [] }) =>
  bin.filter(({ k: kind }) => kind === BINNED_SETLIST).map(({ it: setlist }) => setlist);

/** Contenu à envoyer. */
export function readContent(shared) {
  if (getKind(shared) === BAND) fillBandPool(shared, listBinnedSetlists(shared), catalog);
  else fillPool(shared, catalog);
  if (getKind(shared) === SETLIST) {
    const { name, date = "", lieu = "", info = "", items, pool } = shared;
    return { name, date, lieu, info, items, pool };
  }
  const content = { ...shared };
  delete content.sh;
  delete content.shb;
  delete content.jn;
  return content;
}

/** Remplace le contenu par celui des autres ; le partage lui-même ne change pas. */
export function writeContent(shared, content) {
  const isSetlist = getKind(shared) === SETLIST && (shared.items || !content.sets);
  if (!isSetlist) {
    const { sh: sharing, shb: base, jn: isJoined } = shared;
    replaceContent(shared, copyData(content));
    if (sharing) shared.sh = sharing;
    if (base) shared.shb = base;
    if (isJoined) shared.jn = 1;
    return;
  }
  const { name, date, lieu, info, items, pool } = content;
  Object.assign(shared, {
    name: name || "Setlist",
    date: date || "",
    lieu: lieu || "",
    info: info || "",
    items: copyData(items || []),
    pool: copyData(pool || { t: {}, s: {}, c: {} }),
  });
}
