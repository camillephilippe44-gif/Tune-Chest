/** Remet dans l'ordre du disque les suites importées avant que cet ordre soit connu. */
import { getSets, getTunes, saveData, toast } from "../../../bridges/common.js";
import { loadAlbums, nameAlbum, sortTracks } from "./albums.js";

const SET_NAME = /^(.*) – piste (\S+)$/;

export async function reorderImportedSets() {
  const { albums, hasOrder } = await loadAlbums();
  if (!hasOrder) return;
  const byName = new Map();
  for (const album of albums.values()) {
    byName.set(nameAlbum(album), album);
    if (!byName.has(album.title)) byName.set(album.title, album);
  }
  const count = getSets().filter((set) => reorder(set, byName)).length;
  if (!count) return;
  saveData();
  const sets = count > 1 ? `${count} suites importées` : "1 suite importée";
  toast("📑 Suites remises dans l’ordre", `${sets} depuis la discographie`);
}

/** Rend `true` si l'ordre a changé. Une suite retouchée à la main n'est pas modifiée. */
function reorder(set, byName) {
  const [, albumName, number] = SET_NAME.exec(set.name || "") || [];
  const album = byName.get(albumName);
  if (!album) return false;
  const tracks = album.tracks.filter((track) => String(track.number) === number);
  const order = sortTracks(tracks).map(({ tuneId }) => String(tuneId));
  const tunes = set.ids.map((id) => getTunes().find((tune) => String(tune.id) === String(id)));
  const getPlace = ({ tsid }) => order.indexOf(String(tsid));
  if (order.length < 2 || tunes.some((tune) => !tune?.tsid || getPlace(tune) < 0)) return false;
  const ids = [...tunes].sort((a, b) => getPlace(a) - getPlace(b)).map(({ id }) => id);
  if (ids.join() === set.ids.join()) return false;
  set.ids = ids;
  return true;
}
