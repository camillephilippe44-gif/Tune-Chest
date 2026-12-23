/** Abonnement à un répertoire de groupe : un fichier publié par un musicien à une adresse web. */
import { importReceivedCatalogue } from "../../shared/legacy-messages.js";
import { confirmAction, notify } from "../../shared/legacy.js";
import { readSetting, removeSetting, writeSetting } from "../../shared/storage.js";
import { isCatalogue } from "./received.js";

/** `{ url, h: empreinte du fichier déjà importé, c: date de la dernière vérification }` */
const KEY = "sessioncat_abo";
const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;

export const getSubscription = () => readSetting(KEY, null);
export const unsubscribe = () => removeSetting(KEY);
const remember = (url, fingerprint) => writeSetting(KEY, { url, h: fingerprint, c: Date.now() });

export async function askToSubscribe(url) {
  const question =
    `S’abonner au répertoire de groupe ?\n${url}\n\n` +
    "Tu pourras le mettre à jour d’un seul toucher.";
  if (await confirmAction(question)) await update(url);
}

/** Va chercher le répertoire et l'ajoute au catalogue. Rend `false` s'il est injoignable. */
export async function update(url) {
  try {
    const text = await download(url);
    const content = parseCatalogue(text);
    remember(url, getFingerprint(text));
    importReceivedCatalogue(content);
    return true;
  } catch (error) {
    notify(
      `Impossible de récupérer le répertoire (${error.message}).` +
        " Vérifie la connexion et l’adresse.",
    );
    return false;
  }
}

/** Au démarrage, de temps en temps : prévient si le répertoire a changé, sans rien importer. */
export async function checkForUpdate() {
  const subscription = getSubscription();
  if (!subscription || Date.now() - (subscription.c || 0) < CHECK_INTERVAL_MS) return;
  const { url, h: known } = subscription;
  let text;
  try {
    text = await download(url);
  } catch {
    return; // Pas de connexion : on verra la prochaine fois.
  }
  const fingerprint = getFingerprint(text);
  if (known && known !== fingerprint) {
    notify(
      "📡 Le répertoire du groupe a été mis à jour : onglet « Importer », bouton « Mettre à jour ».",
    );
  }
  // L'ancienne empreinte reste, pour prévenir encore tant que la mise à jour n'est pas faite.
  remember(url, known || fingerprint);
}

async function download(url) {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.text();
}

function parseCatalogue(text) {
  let content;
  try {
    content = JSON.parse(text);
  } catch {
    throw new Error("fichier illisible");
  }
  if (!isCatalogue(content)) throw new Error("format inconnu");
  return content;
}

/** Petite empreinte du texte (djb2), pour savoir s'il a changé. */
export function getFingerprint(text) {
  let hash = 5381;
  for (let index = 0; index < text.length; index++) {
    hash = ((hash << 5) + hash + text.charCodeAt(index)) | 0;
  }
  return `${text.length}:${(hash >>> 0).toString(36)}`;
}
