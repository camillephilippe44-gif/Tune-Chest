/** Morceaux des autres profils de l'appareil et des musiciens qui partagent leur catalogue. */
import { displayTitle, normalizeTitle } from "../../shared/legacy.js";
import {
  getCurrentProfileId,
  getProfileCatalogue,
  getProfiles,
} from "../../shared/legacy-profiles.js";
import { fetchSharedCatalogs, getMusicianLabel, isConnected } from "../../shared/legacy-search.js";

const UNKNOWN = "?";
/** `null` : pas encore demandés. */
let sharedRecords = null;
let isLoading = false;

export function listProfileTunes() {
  const others = getProfiles().filter(({ id }) => id !== getCurrentProfileId());
  return others.flatMap(({ id, name }) =>
    (getProfileCatalogue(id)?.tunes || [])
      .filter(({ abc, learn }) => abc && !learn)
      .map((tune) => ({
        ...createRecord(tune),
        k: `p|${id}|${tune.id}`,
        prof: id,
        src: `👥 ${name}`,
        title: tune.title,
      })),
  );
}

/** Rend ce qui est déjà là ; `onLoaded()` quand la suite arrive. */
export function listSharedTunes(onLoaded) {
  if (!sharedRecords && !isLoading && isConnected()) load(onLoaded);
  return sharedRecords || [];
}

async function load(onLoaded) {
  isLoading = true;
  try {
    const catalogs = await fetchSharedCatalogs();
    sharedRecords = catalogs.flatMap(createCatalogRecords);
    onLoaded();
  } catch (error) {
    console.warn("Catalogues des musiciens indisponibles", error);
    sharedRecords = [];
  } finally {
    isLoading = false;
  }
}

function createCatalogRecords({ user_id: userId, pseudo, data }) {
  const name = getMusicianLabel(userId, pseudo);
  return (data?.tunes || [])
    .filter((tune) => tune?.abc && tune.title)
    .map((tune) => ({
      ...createRecord(tune),
      k: `c|${userId}|${tune.id}`,
      src: `👥 ${name}`,
      cw: name,
      title: displayTitle(tune.title),
      grid: tune.grid || null,
      galt: tune.galt || null,
    }));
}

/** `ex` : ce qui sera recopié avec le morceau (compositeur et style). */
function createRecord({ title, rhythm, key, abc, comp, sty }) {
  const ex = {};
  if (comp) ex.comp = comp;
  if (sty) ex.sty = sty;
  return { n: normalizeTitle(title), rhythm: rhythm || UNKNOWN, key: key || UNKNOWN, abc, ex };
}
