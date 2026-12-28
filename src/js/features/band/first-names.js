/** Prénoms des musiciens du groupe, gardés sur l'appareil pour un concert sans réseau. */
import { getMyId, requestServer } from "../../bridges/common.js";
import { readSetting, writeSetting } from "../../shared/storage.js";
import { loadMembers } from "./members.js";

const STORAGE_KEY = "tc_bdn";
/** Le prénom de chaque pseudo. */
const firstNames = readSetting(STORAGE_KEY, {});
/** Groupes déjà demandés depuis l'ouverture de l'appli. */
const askedBands = new Set();

/** Prénom connu, sinon le nom reçu : un pseudo, ou un prénom écrit à la main. */
export const getFirstName = (name) => (Object.hasOwn(firstNames, name) && firstNames[name]) || name;

/** Une demande par groupe et par ouverture ; rend vrai si un prénom a changé. */
export async function loadFirstNames(band) {
  if (!getMyId() || askedBands.has(band.id)) return false;
  askedBands.add(band.id);
  try {
    const members = await loadMembers(band);
    const accounts = [...members.map(({ user_id: userId }) => userId), getMyId()];
    const added = (band.mus || []).map(({ uid }) => uid);
    const ids = [...new Set([...accounts, ...added])].filter(Boolean);
    const path = `/rest/v1/members?select=pseudo,prenom&user_id=in.(${ids.join(",")})`;
    return remember((await requestServer(path)) || []);
  } catch {
    askedBands.delete(band.id);
    return false;
  }
}

function remember(rows) {
  const before = JSON.stringify(firstNames);
  for (const { pseudo, prenom } of rows) {
    if (pseudo) firstNames[pseudo] = (prenom || "").trim();
  }
  if (JSON.stringify(firstNames) === before) return false;
  writeSetting(STORAGE_KEY, firstNames);
  return true;
}
