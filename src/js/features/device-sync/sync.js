/** Synchro : échange les changements du catalogue avec les autres appareils du compte. */
import { describeError, toast } from "../../shared/legacy.js";
import { getAccount, updateAccount } from "../../shared/legacy-account.js";
import { isSameData, mergeChanges } from "../../shared/merge.js";
import { forgetDeletions, readBase, readDeletions, writeBase } from "./base.js";
import { normalizeVersion, readContent, writeContent } from "./content.js";
import { isValid } from "./profiles.js";
import { askToKeepDevice, askToTakeAccount } from "./questions.js";
import { redrawWhenPossible } from "./redraw.js";
import { countLost, countTunes, isLargeLoss, isSuspicious } from "./safety.js";
import { fetchRevision, fetchVersion, pushVersion } from "./server.js";

/** Un autre appareil peut envoyer sa version juste avant la nôtre : on recommence. */
const MAX_ATTEMPTS = 4;
/** Attend la fin d'une série de modifications. */
const SAVE_DELAY_MS = 5000;

let isSyncing = false;
let timer = null;

export function isSyncOn() {
  const account = getAccount();
  return Boolean(account && !account.dead && account.sync);
}

/** À appeler après chaque enregistrement. */
export function scheduleSync() {
  if (!isSyncOn()) return;
  clearTimeout(timer);
  timer = setTimeout(syncNow, SAVE_DELAY_MS);
}
export const isSyncPlanned = () => Boolean(timer);

/**
 * Rend `true` si l'appareil et le compte ont le même contenu.
 * `isFirst` : compare tout, même si le compte n'a pas changé ;
 * `replacesDevice` : prend la version du compte sans rien garder de l'appareil.
 */
export async function syncNow({ isFirst = false, replacesDevice = false } = {}) {
  if (!isSyncOn() || isSyncing) return false;
  clearTimeout(timer);
  timer = null;
  isSyncing = true;
  try {
    return await exchange({ isFirst, replacesDevice });
  } catch (error) {
    updateAccount({ serr: describeError(error) });
    return false;
  } finally {
    isSyncing = false;
  }
}

async function exchange({ isFirst, replacesDevice }) {
  const quick = isFirst ? {} : await sendOwnChanges();
  if (quick.isDone) return true;
  for (let attempt = quick.isTried ? 1 : 0; attempt < MAX_ATTEMPTS; attempt++) {
    const base = normalizeVersion(readBase());
    const local = readContent();
    const remote = normalizeVersion(await fetchVersion());
    if (!remote) {
      if (await send(0, local)) return true;
      continue;
    }
    const plan = { base, local, remote, replacesDevice, isProtected: quick.isSuspicious };
    const result = await choose(plan);
    if (!result) return false;

    const { rescued } = result;
    const content = isValid(result.content) ? result.content : remote.data;
    if (!isSameData(content, local)) applyContent(content);
    if (rescued > 0) announceRescue(rescued);
    if (isSameData(content, remote.data)) {
      finish(remote.rev, content);
      return true;
    }
    if (await send(remote.rev, content)) return true;
  }
  return false;
}

/** Le plus souvent, le compte n'a pas changé : il suffit d'envoyer ce qui a changé ici. */
async function sendOwnChanges() {
  const base = normalizeVersion(readBase());
  if (!base) return {};
  const local = readContent();
  if ((await fetchRevision()) !== base.rev) return {};
  if (isSameData(local, base.data)) return { isDone: true };
  if (isSuspicious(local, base.data, readDeletions())) return { isTried: true, isSuspicious: true };
  return { isTried: true, isDone: await send(base.rev, local) };
}

/** Rend `{ content, rescued }`, ou rien si la personne préfère ne rien changer. */
async function choose({ base, local, remote, replacesDevice, isProtected }) {
  const deviceCount = countTunes(local);
  const accountCount = countTunes(remote.data);
  if (replacesDevice) return { content: remote.data, rescued: 0 };

  let { content, rescued } =
    deviceCount === 0 && accountCount > 0
      ? { content: remote.data, rescued: 0 }
      : mergeSafely(base, local, remote, isProtected);
  const mergedCount = countTunes(content);
  if (isLargeLoss(deviceCount, mergedCount) && (await askToKeepDevice(deviceCount, accountCount))) {
    return { content: local, rescued };
  }
  if (isLargeLoss(accountCount, mergedCount) && isLargeLoss(accountCount, deviceCount)) {
    if (!(await askToTakeAccount(deviceCount, accountCount))) return null;
    content = remote.data;
  }
  return { content, rescued };
}

/** Si trop de morceaux du compte disparaissaient, on les garde tous. */
function mergeSafely(base, local, remote, isProtected) {
  const merged = mergeChanges(base?.data, local, remote.data);
  if (!isProtected && !isSuspicious(merged, remote.data, readDeletions())) {
    return { content: merged, rescued: 0 };
  }
  const content = mergeChanges(undefined, local, remote.data);
  const rescued = countLost(merged, remote.data).lost - countLost(content, remote.data).lost;
  return { content, rescued };
}

/** Le profil utilisé a pu être supprimé sur un autre appareil : l'appli repart alors du premier. */
function applyContent(content) {
  if (writeContent(content)) redrawWhenPossible();
  else location.reload();
}

async function send(revision, content) {
  const newRevision = await pushVersion(revision, content);
  if (!(newRevision > 0)) return false;
  finish(newRevision, content);
  return true;
}

function finish(revision, content) {
  writeBase({ rev: revision, data: content });
  forgetDeletions();
  updateAccount({ slast: Date.now(), serr: undefined });
}

function announceRescue(count) {
  const s = count > 1 ? "s" : "";
  const text = `${count} morceau${count > 1 ? "x" : ""} absent${s} de cet appareil récupéré${s}`;
  toast("🛟 Synchro protégée", `${text} depuis ton compte`);
}
