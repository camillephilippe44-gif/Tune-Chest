/** Échange les changements des partages avec les autres membres. */
import {
  getActiveTab,
  getMyId,
  isSignedIn,
  refreshCurrentTab,
  saveData,
  toast,
} from "../../bridges/common.js";
import { getKnownPseudo } from "../../bridges/account.js";
import { detach, hasJoined, listShared, saveSharedOnly } from "../../bridges/sharing.js";
import { updateSubstituteCopies } from "../../bridges/band.js";
import { isBandTab, isCourseTab } from "../../bridges/songs.js";
import { isSameData, mergeChanges } from "../../shared/merge.js";
import { copyData } from "../../shared/lists.js";
import { isBusy } from "../../shared/busy.js";
import { readContent, writeContent } from "./content.js";
import { agree, getServerTitle, getWords } from "./kinds.js";
import { fetchDocumentIfChanged, pushDocument } from "./server.js";

const START_DELAY_MS = 3000;
const PERIOD_MS = 45000;
/** Attend la fin d'une série de modifications. */
const SAVE_DELAY_MS = 4000;
/** Quelqu'un d'autre peut envoyer sa version juste avant la nôtre : on recommence. */
const MAX_ATTEMPTS = 4;
const TABS = ["setlist", "live", "kelly"];
/** Le groupe n'est pas remplacé pendant que l'on écrit dedans. */
const BAND_EDITORS = "#gmod, .free-window.is-editing, .lyrics-editor";

/** Setlist d'un groupe ouverte : elle n'est pas remplacée pendant qu'on écrit ou qu'on choisit. */
const BAND_SETLIST = ".band-setlist-page";

let timer = null;
let isSyncing = false;

export function startSharedSync() {
  setTimeout(syncAll, START_DELAY_MS);
  setInterval(() => {
    if (!document.hidden) syncAll();
  }, PERIOD_MS);
}

/** À appeler après chaque enregistrement. */
export function scheduleSharedSync() {
  if (!listShared().length) return;
  clearTimeout(timer);
  timer = setTimeout(syncAll, SAVE_DELAY_MS);
}

export async function syncAll() {
  clearTimeout(timer);
  if (isSyncing || !listShared().length) return;
  isSyncing = true;
  let hasChanged = false;
  try {
    for (const shared of listShared()) {
      if (await syncOne(shared)) hasChanged = true;
    }
    await updateSubstituteCopies();
  } catch (error) {
    // Pas de connexion : ce sera pour la prochaine fois.
    console.warn("Partages non synchronisés", error);
  } finally {
    isSyncing = false;
  }
  if (hasChanged && isShown() && !isBusy()) refreshCurrentTab();
}

const isBeingEdited = ({ band }) => band && document.querySelector(BAND_EDITORS);
/** Ce que la personne écrit peut partir, mais rien ne doit être remplacé sous ses doigts. */
const canReceive = ({ band }) => !(band && document.querySelector(BAND_SETLIST) && isBusy());

const isShown = () => TABS.includes(getActiveTab()) || isBandTab() || isCourseTab();

/** Rend `true` si les autres ont changé quelque chose. */
async function syncOne(shared) {
  if (!isSignedIn() || isBeingEdited(shared)) return false;
  let hasChanged = false;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const { shb: base } = shared;
    const remote = await fetchDocumentIfChanged(shared.sh.id, base?.rev);
    // La personne a pu se mettre à écrire pendant la réponse du serveur.
    if (isBeingEdited(shared)) return hasChanged;
    // Copie : ce que la personne écrit pendant l'envoi partira la fois suivante.
    const local = copyData(readContent(shared));
    if (!remote) {
      keepAsPersonalCopy(shared);
      return false;
    }
    // Le créateur a supprimé son compte : le groupe me revient, je n'en perds pas l'accès.
    if (hasJoined(shared)) shared.jn = 1;
    Object.assign(shared.sh, {
      by: remote.updated_by || "",
      at: remote.updated_at,
      own: remote.owner === getMyId(),
    });

    const isLatest = base?.rev === remote.rev;
    if (!isLatest && !canReceive(shared)) return hasChanged;
    if (isLatest && isSameData(local, base.data)) return hasChanged;
    const merged = isLatest ? local : mergeChanges(base?.data, local, remote.data);
    if (!isSameData(merged, local)) {
      writeContent(shared, merged);
      hasChanged = true;
      // Tout de suite : l'écran ouvert modifierait sinon des objets qui viennent d'être remplacés.
      if (document.querySelector(BAND_SETLIST)) refreshCurrentTab();
    }
    if (!isLatest && isSameData(merged, remote.data)) {
      rememberBase(shared, remote.rev, merged);
      return hasChanged;
    }
    const revision = await pushDocument(shared.sh.id, remote.rev, merged, getServerTitle(shared));
    if (revision > 0) {
      if (isLatest) {
        shared.sh.by = getKnownPseudo() || shared.sh.by;
        shared.sh.at = new Date().toISOString();
      }
      rememberBase(shared, revision, merged);
      return hasChanged;
    }
  }
  return hasChanged;
}

function rememberBase(shared, revision, data) {
  shared.shb = { rev: revision, data: copyData(data) };
  saveSharedOnly();
}

function keepAsPersonalCopy(shared) {
  detach(shared);
  saveData();
  toast(
    `👥 ${getWords(shared).title} plus ${agree(shared, "partagé")}`,
    `« ${shared.name} » est ${agree(shared, "devenu")} ta copie personnelle`,
  );
}
