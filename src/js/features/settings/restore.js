/** Remet une sauvegarde complète à la place du contenu de l'appareil. */
import { getData, notify } from "../../shared/legacy.js";
import { hasOwnAccount } from "../../shared/legacy-account.js";
import {
  getCatalogueKey,
  getCurrentProfileId,
  getProfiles,
  STORAGE,
} from "../../shared/legacy-profiles.js";

/** Rend `true` si tout est écrit : il faut ensuite recharger l'appli. */
export function restoreFull(backup) {
  try {
    store(STORAGE.previous, getData());
    if (hasOwnAccount()) restoreOwnProfile(backup);
    else if (backup.profiles?.length > 1) restoreProfiles(backup);
    else storeCatalogue(getCatalogueKey(), backup.S);
    if (backup.lang) localStorage.setItem(STORAGE.language, backup.lang);
    if (backup.fv) localStorage.setItem(STORAGE.favorites, backup.fv);
    return true;
  } catch {
    notify("Restauration impossible (stockage plein ?).");
    return false;
  }
}

/** Un profil qui a son propre compte ne touche jamais aux autres profils de l'appareil. */
function restoreOwnProfile({ profiles = [], S: catalogue }) {
  const find = (id) => profiles.find((profile) => profile.id === id);
  const own = find(getCurrentProfileId()) || find("main") || profiles[0];
  storeCatalogue(getCatalogueKey(), own ? own.S : catalogue);
}

function restoreProfiles({ profiles, cur: savedCurrent }) {
  const separate = getProfiles().filter((profile) => profile.acct);
  const restored = profiles.filter(({ id }) => !separate.some((profile) => profile.id === id));
  for (const { id, S: catalogue } of restored) storeCatalogue(STORAGE.catalogueOf(id), catalogue);
  const hasCurrent = restored.some((profile) => profile.id === savedCurrent);
  const list = restored.map(({ id, name, photo }) => ({ id, name, photo: photo || "" }));
  store(STORAGE.profiles, {
    cur: hasCurrent ? savedCurrent : restored[0].id,
    list: [...list, ...separate],
  });
}

function storeCatalogue(key, catalogue) {
  store(key, {
    ctx: ["Session", "Ceilidh"],
    sty: [],
    ...catalogue,
    tunes: catalogue?.tunes || [],
    sets: catalogue?.sets || [],
  });
}

const store = (key, value) => localStorage.setItem(key, JSON.stringify(value));
