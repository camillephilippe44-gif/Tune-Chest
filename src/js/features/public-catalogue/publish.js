/** Envoie le catalogue visible par les autres au serveur (table `public_catalogs`). */
import { getAccount, getOpenAccount, setAccount, updateAccount } from "../../services/account.js";
import { getProfileCatalogue } from "../../services/catalogue.js";
import { hashText } from "../../services/hash.js";
import { loadPseudo } from "../../services/members.js";
import { findProfile, getCurrentProfileId } from "../../services/profiles.js";
import { requestServer } from "../../services/server.js";
import { getOtherPublicGrids, getPublicGrid } from "../../bridges/grids.js";
import { getSetCategory, packSong } from "../../bridges/setlists.js";
import { getVersionCode } from "../../bridges/common.js";
import { buildPublicCatalogue } from "./content.js";

const TABLE = "/rest/v1/public_catalogs";
/** Un envoi interrompu, appli mise de côté, ne doit pas bloquer les suivants. */
const TIMEOUT_MS = 60000;
const TOOLS = {
  getGrid: getPublicGrid,
  getOtherGrids: getOtherPublicGrids,
  getCategory: getSetCategory,
  packSong,
};

/** Les envois se suivent : un ancien contenu n'arrive jamais après un plus récent. */
let lastSending = Promise.resolve();
function sendInTurn(send) {
  const sending = lastSending.then(send);
  lastSending = sending.catch(() => {});
  return sending;
}

/** Envoie le catalogue visible s'il a changé, sauf si l'appareil n'a aucun morceau. */
export const publishChanges = () => sendInTurn(() => publish(false));
/** Envoie le catalogue visible tout de suite, même s'il n'a pas changé. */
export const publishNow = () => sendInTurn(() => publish(true));

/** Rend `false` s'il n'y avait rien à publier. */
async function publish(isForced) {
  const account = getOpenAccount();
  if (!account?.pub) return false;
  const profileId = findProfile(account.pub.pid) ? account.pub.pid : getCurrentProfileId();
  const ownCatalogue = getProfileCatalogue(profileId);
  if (!isForced && !ownCatalogue.tunes?.length) return false;
  const catalogue = buildPublicCatalogue(ownCatalogue, TOOLS);
  const hash = hashText(JSON.stringify(catalogue));
  if (!isForced && hash === account.pubh) {
    if (account.pubErr) updateAccount({ pubErr: undefined });
    return true;
  }
  await requestServer(`${TABLE}?on_conflict=user_id`, {
    method: "POST",
    signal: AbortSignal.timeout?.(TIMEOUT_MS),
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({
      user_id: account.uid,
      profile_id: profileId,
      profile_name: findProfile(profileId)?.name || "",
      nt: catalogue.tunes.length,
      ns: catalogue.sets.length,
      data: { ...catalogue, at: Date.now(), av: getVersionCode() },
    }),
  });
  rememberPublication(hash);
  return true;
}

function rememberPublication(hash) {
  const { pubErr, ...account } = getAccount() || {};
  if (account.uid) setAccount({ ...account, pubh: hash, pubAt: Date.now() });
}

/** Montre ou masque son catalogue aux autres musiciens ; `profileId` : le profil à montrer. */
export async function setPublication(isPublic, profileId = getCurrentProfileId()) {
  if (isPublic) {
    if (!(await loadPseudo())) throw new Error("Choisis d’abord ton pseudo (juste au-dessus).");
    forgetPublication({ pub: { pid: profileId } });
    await publishNow();
    return;
  }
  await sendInTurn(hideCatalogue);
}

async function hideCatalogue() {
  await requestServer(`${TABLE}?user_id=eq.${getAccount().uid}`, {
    method: "DELETE",
    headers: { Prefer: "return=minimal" },
  });
  forgetPublication();
}

function forgetPublication(changes = {}) {
  const { pub, pubh, ...account } = getAccount();
  setAccount({ ...account, ...changes });
}

/** Profil publié `{ pid }`, `null` si le catalogue est masqué, `undefined` sans réponse. */
export async function checkPublication() {
  const account = getOpenAccount();
  if (!account?.uid) return null;
  try {
    const path = `${TABLE}?select=profile_id,updated_at&user_id=eq.${account.uid}`;
    const [row] = (await requestServer(path)) || [];
    const pub = row ? { pid: row.profile_id || getCurrentProfileId() } : null;
    updateAccount({ pub });
    return pub;
  } catch {
    return undefined;
  }
}
