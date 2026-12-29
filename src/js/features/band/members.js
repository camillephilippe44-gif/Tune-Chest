/** Membres d'un groupe partagé, gardés sur l'appareil pour s'afficher aussi hors ligne. */
import { requestServer } from "../../bridges/common.js";
import { getMyPseudo } from "../../bridges/sharing.js";
import { readSetting, writeSetting } from "../../shared/storage.js";

const MEMBERS_KEY = "tc_bdm";

/** `{ identifiant du partage: [{ user_id, pseudo, role, status }] }` */
export const knownMembers = readSetting(MEMBERS_KEY, {});

export const getMembers = (band) => knownMembers[band.sh?.id] || [];

/** Demande la liste au serveur ; `onChange` est appelée si elle a changé. */
export async function loadMembers(band, onChange = () => {}) {
  const documentId = band?.sh?.id;
  if (!documentId) return [];
  try {
    const columns = "select=user_id,pseudo,role,status";
    const path = `/rest/v1/doc_members?${columns}&doc_id=eq.${documentId}&order=created_at`;
    const members = (await requestServer(path)) || [];
    if (JSON.stringify(members) !== JSON.stringify(knownMembers[documentId])) {
      knownMembers[documentId] = members;
      writeSetting(MEMBERS_KEY, knownMembers);
      onChange();
    }
    return members;
  } catch {
    return getMembers(band);
  }
}

/** Ceux dont on attend une réponse : les membres, sans un remplaçant qui serait resté membre. */
export const listHolders = (band) =>
  listPseudos(band).filter((name) => !band.mus?.some(({ id, sub }) => id === name && sub));

/** Pseudos des membres, tels que le serveur les donne : les mêmes chez tout le monde. */
export const listMemberPseudos = (band) =>
  getMembers(band)
    .map(({ pseudo }) => pseudo)
    .filter(Boolean);

/** Pseudos des membres, dont le mien. */
export function listPseudos(band) {
  const pseudos = listMemberPseudos(band);
  const mine = getMyPseudo();
  return mine && !pseudos.includes(mine) ? [mine, ...pseudos] : pseudos;
}
