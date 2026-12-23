/** Publie le catalogue visible (table `public_catalogs`), à nouveau quelques secondes après un changement. */
import { getAccount, getOpenAccount, setAccount, updateAccount } from "../../services/account.js";
import { getProfileCatalogue } from "../../services/catalogue.js";
import { hashText } from "../../services/hash.js";
import { loadPseudo } from "../../services/members.js";
import { findProfile, getCurrentProfileId } from "../../services/profiles.js";
import { requestServer } from "../../services/server.js";
import { getOtherPublicGrids, getPublicGrid } from "../../shared/legacy-grids.js";
import { getSetCategory, packSong } from "../../shared/legacy-setlists.js";
import { getVersionCode } from "../../shared/legacy.js";
import { buildPublicCatalogue } from "./content.js";

const TABLE = "/rest/v1/public_catalogs";
const DELAY_MS = 8000;
const TOOLS = {
  getGrid: getPublicGrid,
  getOtherGrids: getOtherPublicGrids,
  getCategory: getSetCategory,
  packSong,
};

let timer = null;
export const isPublicationPlanned = () => Boolean(timer);

export function schedulePublication() {
  if (!getOpenAccount()?.pub) return;
  clearTimeout(timer);
  timer = setTimeout(async () => {
    try {
      await publishChanges();
    } catch (error) {
      updateAccount({ pubErr: String(error?.message || error) });
    }
  }, DELAY_MS);
}

/** Envoie le catalogue visible s'il a changé, et s'il n'est pas vide. */
export const publishChanges = () => publish(false);
/** Envoie le catalogue visible tout de suite, même s'il n'a pas changé. */
export const publishNow = () => publish(true);

/** Rend `false` s'il n'y avait rien à publier. */
async function publish(isForced) {
  clearTimeout(timer);
  timer = null;
  const account = getOpenAccount();
  if (!account?.pub) return false;
  const profileId = findProfile(account.pub.pid) ? account.pub.pid : getCurrentProfileId();
  const catalogue = buildPublicCatalogue(getProfileCatalogue(profileId), TOOLS);
  const hash = hashText(JSON.stringify(catalogue));
  if (!isForced && !catalogue.tunes.length) return false;
  if (!isForced && hash === account.pubh) return true;
  await requestServer(`${TABLE}?on_conflict=user_id`, {
    method: "POST",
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
