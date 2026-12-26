/** Quand publier : presque tout de suite si une suite se cache ou se montre, sinon après une pause. */
import { getOpenAccount, updateAccount } from "../../services/account.js";
import { getCatalogue } from "../../services/catalogue.js";
import { describeVisibility } from "../../shared/visible-tunes.js";
import { publishChanges } from "./publish.js";

/** Le temps de finir une série de modifications. */
const DELAY_MS = 8000;
const URGENT_DELAY_MS = 800;
/** Après une coupure du réseau. */
const RETRY_DELAY_MS = 20000;

let timer = null;
let dueTime = Infinity;
let shownVisibility = describeVisibility(getCatalogue());

export const isPublicationPlanned = () => Boolean(timer);

/** Après un enregistrement. */
export function publishAfterSave() {
  const visibility = describeVisibility(getCatalogue());
  const hasChanged = visibility !== shownVisibility;
  shownVisibility = visibility;
  if (hasChanged) publishSoon();
  else schedulePublication();
}

/** Une publication urgente déjà prévue n'est pas repoussée. */
export function schedulePublication() {
  if (dueTime > Date.now() + URGENT_DELAY_MS) plan(DELAY_MS);
}
export const publishSoon = () => plan(URGENT_DELAY_MS);

function plan(delay) {
  if (!getOpenAccount()?.pub) return;
  cancelPublication();
  dueTime = Date.now() + delay;
  timer = setTimeout(sendPlanned, delay);
}

function cancelPublication() {
  clearTimeout(timer);
  timer = null;
  dueTime = Infinity;
}

/** Envoie ce qui a changé sans attendre ; réessaie plus tard si le réseau a manqué. */
export async function sendPlanned() {
  cancelPublication();
  try {
    await publishChanges();
  } catch (error) {
    updateAccount({ pubErr: String(error?.message || error) });
    const isRefused = Boolean(error?.status);
    if (!isRefused && !timer) plan(RETRY_DELAY_MS);
  }
}
