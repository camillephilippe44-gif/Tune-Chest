/** Range une setlist personnelle dans un groupe. */
import { getBands, getSetlists, saveData, toast, toastWarning } from "../../../bridges/common.js";
import { getMyPseudo } from "../../../bridges/sharing.js";
import { openActionSheet } from "../../../bridges/songs.js";
import { SETLIST } from "../bin.js";
import { normalizeBand } from "../store.js";
import { createSetlist } from "./versions.js";

/** Le même pour tous les membres : une setlist partagée n'est rangée qu'une fois. */
const getStoredId = (documentId) => `d${documentId}`;

export const isAlreadyStored = (band, documentId) =>
  [...band.sls, ...(band.bin || []).filter(({ k }) => k === SETLIST).map(({ it }) => it)].some(
    ({ id }) => id === getStoredId(documentId),
  );

/** Partagée avec d'autres musiciens, elle reste aussi où elle était ; sinon elle change de place. */
export function storeSetlist(band, setlist) {
  const documentId = setlist.sh?.id;
  const id = documentId && getStoredId(documentId);
  const known = id && band.sls.find((other) => other.id === id);
  if (known) return known;

  const stored = createSetlist(setlist, getMyPseudo(), id || undefined);
  band.sls.push(stored);
  addToPool(band, setlist.pool);
  if (!documentId) {
    const setlists = getSetlists();
    setlists.splice(setlists.indexOf(setlist), 1);
  }
  saveData();
  return stored;
}

/** Morceaux reçus avec la setlist, que les autres membres n'ont peut-être pas. */
function addToPool(band, pool) {
  if (!pool) return;
  band.pool ??= {};
  for (const type of ["t", "s", "c"]) band.pool[type] = { ...pool[type], ...band.pool[type] };
}

/** Demande dans quel groupe. */
export function openStoreDialog(setlist, onStored) {
  const bands = getBands();
  if (!bands.length) {
    toastWarning("Crée d’abord un groupe. Pour jouer tout seul, appelle-le par exemple « Solo ».");
    return;
  }
  const store = (band) => {
    normalizeBand(band);
    storeSetlist(band, setlist);
    toast("📋 Setlist rangée dans le groupe", band.name);
    onStored();
  };
  openActionSheet(
    "Dans quel groupe ?",
    bands.map((band) => ({ label: `👥 ${band.name}`, action: () => store(band) })),
  );
}
