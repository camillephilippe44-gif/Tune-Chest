/** Où chercher les versions d'un morceau : mes morceaux, The Session, les autres musiciens. */
import { getTunes } from "../../../bridges/common.js";
import { fetchFriendCatalogs, isSameTune, loadSessionVersions } from "../../../bridges/tune.js";
import { FRIENDS, listTuneVersions, MINE, SESSION } from "./versions-found.js";

const NO_DATABASE =
  "The Session : la base n’est pas chargée sur cet appareil. Charge-la dans « Ajouter un morceau ».";

/** Chaque source répond à son rythme ; une erreur porte un texte à montrer. */
export const createSearches = (tune) => [
  { source: MINE, load: () => findMine(tune) },
  { source: SESSION, load: () => findOnSession(tune) },
  { source: FRIENDS, load: () => findAtFriends(tune) },
];

const findMine = async (tune) =>
  getTunes()
    .filter((own) => isSameTune(own, tune))
    .flatMap((own) => listTuneVersions(own, MINE, "Mes morceaux"));

async function findOnSession(tune) {
  const { versions, isLoaded } = await loadSessionVersions(tune);
  if (!isLoaded) throw new Error(NO_DATABASE);
  return versions.map((version, index) => ({
    source: SESSION,
    name: `The Session ${index + 1}`,
    tune: version,
  }));
}

async function findAtFriends(tune) {
  const catalogs = await fetchFriendCatalogs();
  return catalogs.flatMap(({ name, tunes }) =>
    tunes
      .filter((other) => isSameTune(other, tune))
      .flatMap((other) => listTuneVersions(other, FRIENDS, name)),
  );
}
