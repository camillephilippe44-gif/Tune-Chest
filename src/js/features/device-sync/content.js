/** Lit le contenu de l'appareil pour le serveur, et y range ce que le serveur a renvoyé. */
import { hasOwnAccount, listAccountProfiles, schedulePublication } from "../../bridges/account.js";
import {
  getCurrentProfile,
  getCurrentProfileId,
  getProfileCatalogue,
  getProfiles,
  replaceCatalogue,
  selectProfile,
  setProfiles,
  storeCatalogue,
} from "../../bridges/profiles.js";
import { getData } from "../../bridges/common.js";
import { captureDeleted } from "../../bridges/trash.js";
import { copyData } from "../../shared/lists.js";
import { readBase } from "./base.js";
import { moveToMain, packOwnAccount, packProfiles, pickOwnCatalogue } from "./profiles.js";

const EMPTY_CATALOGUE = { tunes: [], sets: [] };
const getProfile = () => getCurrentProfile() || { id: getCurrentProfileId(), name: "Moi" };

export function readContent() {
  if (!hasOwnAccount()) return packProfiles(listAccountProfiles(), getProfileCatalogue);
  return packOwnAccount(getProfile(), getProfileCatalogue(getCurrentProfileId()), readBase());
}

export const normalizeVersion = (version) =>
  hasOwnAccount() ? moveToMain(version, getProfile()) : version;

/** Rend `false` si le profil utilisé n'existe plus : l'appli doit être rechargée. */
export function writeContent(content) {
  const isCurrentKept = hasOwnAccount() ? writeOwnCatalogue(content) : writeProfiles(content);
  schedulePublication();
  return isCurrentKept;
}

function writeOwnCatalogue(content) {
  const catalogue = pickOwnCatalogue(content, getCurrentProfileId());
  if (catalogue) replaceKeepingDeleted(catalogue);
  return true;
}

/** Ce qu'un autre appareil a supprimé va dans la corbeille de celui-ci. */
function replaceKeepingDeleted(catalogue) {
  const before = copyData(getData());
  replaceCatalogue(catalogue);
  captureDeleted(before);
}

function writeProfiles({ profiles: received, data }) {
  const withOwnAccount = getProfiles().filter(({ acct: hasAccount }) => hasAccount);
  const ownIds = new Set(withOwnAccount.map(({ id }) => id));
  const profiles = received
    .filter(({ id }) => !ownIds.has(id))
    .map(({ id, name, photo }) => ({ id, name, photo: photo || "" }));
  if (!profiles.length) return true;

  const currentId = getCurrentProfileId();
  const isCurrentKept = profiles.some(({ id }) => id === currentId);
  for (const { id } of profiles) {
    if (id !== currentId) storeCatalogue(id, data[id] || EMPTY_CATALOGUE);
  }
  setProfiles([...profiles, ...withOwnAccount]);
  selectProfile(isCurrentKept ? currentId : profiles[0].id);
  if (isCurrentKept) replaceKeepingDeleted(data[currentId] || EMPTY_CATALOGUE);
  return isCurrentKept;
}
