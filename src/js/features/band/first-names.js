/**
 * Prénoms des musiciens du groupe, gardés sur l'appareil pour un concert sans réseau. Les données
 * du groupe gardent les pseudos : seul l'affichage change.
 */
import { getMyId, requestServer } from "../../bridges/common.js";
import { readSetting, writeSetting } from "../../shared/storage.js";
import { getMembers, listPseudos, loadMembers } from "./members.js";
import { writeShortName } from "./short-names.js";
import { getBands, view } from "./store.js";

const FIRST_NAMES_KEY = "tc_bdn";
const LAST_NAMES_KEY = "tc_bdl";
/** Le prénom et le nom de chaque pseudo. */
const firstNames = readSetting(FIRST_NAMES_KEY, {});
const lastNames = readSetting(LAST_NAMES_KEY, {});
/** Comptes et pseudos déjà demandés depuis l'ouverture de l'appli. */
const askedIds = new Set();

/** « Rémi, Tom », « ↳ Enchaîner + Rémi »… */
const SEPARATORS = /(\s*[,;&+/]\s*|\s+et\s+)/;

const read = (names, id) => (Object.hasOwn(names, id) && names[id]) || "";
const describe = (id) => ({ id, first: read(firstNames, id), last: read(lastNames, id) });

/** Pseudos et noms écrits à la main du groupe affiché, remplaçants compris. */
function listIds() {
  const band = getBands()[view.c] || getBands()[0];
  if (!band) return [];
  const added = (band.mus || []).filter(({ x: isRemoved }) => !isRemoved).map(({ id }) => id);
  return [...new Set([...listPseudos(band), ...added])];
}

/** Nom à écrire à la place d'un pseudo ; un nom écrit à la main reste tel quel. */
export function getFirstName(id) {
  return id ? writeShortName(describe(id), listIds().map(describe)) : "";
}

/** Le contraire : le pseudo de celui dont on a écrit le prénom, sinon le nom écrit. */
export function findByFirstName(name) {
  const isSame = (id) => getFirstName(id).toLowerCase() === name.toLowerCase();
  return listIds().find(isSame) || name;
}

const changeNames = (text, change) =>
  String(text || "")
    .split(SEPARATORS)
    .map((part, index) => (index % 2 ? part : change(part)))
    .join("");
/** Un texte qui réunit plusieurs musiciens, avec leurs prénoms ; et le contraire. */
export const writeFirstNames = (text) => changeNames(text, getFirstName);
export const readFirstNames = (text) => changeNames(text, findByFirstName);

/** Prénoms d'un groupe ; rend vrai s'il y a du nouveau. */
export async function loadFirstNames(band) {
  const known = getMembers(band);
  const members = known.length ? known : await loadMembers(band);
  const added = (band.mus || []).map(({ uid }) => uid);
  return loadNamesOf([getMyId(), ...members.map(({ user_id: userId }) => userId), ...added]);
}

/** Une seule demande par compte et par ouverture ; rend vrai s'il y a du nouveau. */
export const loadNamesOf = (userIds) => loadNames("user_id", userIds);
/** Pareil, à partir des pseudos : un remplaçant ne connaît pas les comptes du groupe. */
export const loadNamesOfPseudos = (pseudos) => loadNames("pseudo", pseudos);

async function loadNames(column, userIds) {
  if (!getMyId()) return false;
  const missing = [...new Set(userIds)].filter((id) => id && !askedIds.has(id));
  if (!missing.length) return false;
  for (const id of missing) askedIds.add(id);
  try {
    const list = missing.map((id) => encodeURIComponent(JSON.stringify(String(id)))).join(",");
    const path = `/rest/v1/members?select=pseudo,prenom,nom&${column}=in.(${list})`;
    return remember((await requestServer(path)) || []);
  } catch {
    for (const id of missing) askedIds.delete(id);
    return false;
  }
}

function remember(rows) {
  const before = JSON.stringify([firstNames, lastNames]);
  for (const { pseudo, prenom, nom } of rows) {
    if (!pseudo) continue;
    firstNames[pseudo] = (prenom || "").trim();
    lastNames[pseudo] = (nom || "").trim();
  }
  if (JSON.stringify([firstNames, lastNames]) === before) return false;
  writeSetting(FIRST_NAMES_KEY, firstNames);
  writeSetting(LAST_NAMES_KEY, lastNames);
  return true;
}
