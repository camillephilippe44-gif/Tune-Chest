/** Invitations d'un groupe, gardées sur l'appareil pour s'afficher aussi hors ligne. */
import { readSetting, writeSetting } from "../../../shared/storage.js";
import { fetchCalls } from "./server.js";

const CALLS_KEY = "tc_bdg";
/** `{ identifiant du partage: [invitation] }` */
const knownCalls = readSetting(CALLS_KEY, {});

export const getCalls = (band) => knownCalls[band.sh?.id] || [];

/** Demande la liste au serveur ; rend `true` si elle a changé. Échoue sans connexion. */
export async function loadCalls(band) {
  const documentId = band.sh?.id;
  if (!documentId) return false;
  const calls = await fetchCalls(documentId);
  if (JSON.stringify(calls) === JSON.stringify(getCalls(band))) return false;
  knownCalls[documentId] = calls;
  writeSetting(CALLS_KEY, knownCalls);
  return true;
}
