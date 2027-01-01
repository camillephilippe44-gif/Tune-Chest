/**
 * Dossier commun aux trois applis, dans Fichiers. Sur iPhone et iPad, chaque icône a sa propre
 * mémoire et ne voit pas celle des autres : la personne montre le dossier, l'appli y prend ce qui lui
 * manque. L'iPhone ne laisse pas une page garder ce dossier ouvert : il faut le montrer à chaque fois.
 */
import { confirmAction, notify, toast } from "../../bridges/common.js";
import {
  hasFileOfSize,
  listMedia,
  restoreRecording,
  restoreVideo,
} from "../../bridges/common-folder.js";
import { formatMegabytes } from "../../shared/media-format.js";
import { readSetting, writeSetting } from "../../shared/storage.js";
import { findSort, readFileName, takeBatch, writeFileName } from "./file-names.js";

const SENT_KEY = "tc_folder";
/** Au-delà, la feuille de partage de l'iPhone peut se fermer toute seule. */
const BATCH_BYTES = 400 * 1048576;

const sumSizes = (items) => items.reduce((total, { size }) => total + size, 0);
export const describeFiles = (items) =>
  `${items.length} fichier${items.length > 1 ? "s" : ""} · ${formatMegabytes(sumSizes(items))}`;

/** Ce qui n'a pas encore été mis dans le dossier depuis cette icône, en un seul envoi. */
export async function prepareSending() {
  const sent = new Set(readSetting(SENT_KEY, []));
  const waiting = (await listMedia()).filter(({ id }) => !sent.has(id));
  return { waiting, batch: takeBatch(waiting, BATCH_BYTES) };
}

/** À appeler dans le geste de la personne : l'iPhone l'exige pour ouvrir le partage. */
export async function sendToFolder({ waiting, batch }) {
  const files = batch.map(
    (item) => new File([item.blob], writeFileName(item, item.extension), { type: item.mime }),
  );
  try {
    await navigator.share({ files });
  } catch (error) {
    if (error.name === "AbortError") return;
    console.warn("Dossier commun", error);
    notify("L’envoi vers Fichiers n’a pas marché. Réessaie, ou envoie-les un par un avec 📤.");
    return;
  }
  rememberSent(batch.map(({ id }) => id));
  const left = waiting.length - batch.length;
  toast("📂 Dossier commun", left ? `Il en reste ${left} : recommence` : "Tout y est");
}

function rememberSent(ids) {
  writeSetting(SENT_KEY, [...new Set([...readSetting(SENT_KEY, []), ...ids])]);
}

/** `onDone` : de nouveaux sons ou de nouvelles vidéos sont arrivés. */
export function chooseFolder(onDone) {
  const input = document.createElement("input");
  input.type = "file";
  input.webkitdirectory = true;
  input.multiple = true;
  input.addEventListener("change", () => takeFromFolder([...input.files], onDone));
  input.click();
}

async function takeFromFolder(files, onDone) {
  const known = new Set((await listMedia()).map(({ id }) => id));
  const media = files
    .filter(({ name }) => !name.startsWith("."))
    .map((file) => ({ file, size: file.size, sort: findSort(file), ...readFileName(file.name) }))
    .filter(({ sort }) => sort);
  // Ce qui est dans le dossier n'a pas à y être renvoyé.
  rememberSent(media.map(({ id }) => id).filter((id) => known.has(id)));
  const missing = [];
  for (const item of media) {
    const isHere = item.id ? known.has(item.id) : await hasFileOfSize(item.size);
    if (!isHere) missing.push(item);
  }
  if (!missing.length) {
    notify(media.length ? "Tout est déjà ici 👍" : "Aucun son ni vidéo dans ce dossier.");
    return;
  }
  const question = `Ajouter ici ${describeFiles(missing)} ? Ils prendront cette place en plus.`;
  if (!(await confirmAction(question))) return;
  const count = await restoreAll(missing);
  toast("📂 Dossier commun", `${count} / ${missing.length} ajoutés`);
  if (count) onDone();
}

/** L'un après l'autre : un téléphone n'a pas la mémoire de tout lire à la fois. */
async function restoreAll(items) {
  let count = 0;
  for (const { file, sort, name, id } of items) {
    const restore = sort === "video" ? restoreVideo : restoreRecording;
    try {
      const restored = await restore(file, { id, name });
      if (!restored) continue;
      count += 1;
      rememberSent([restored.id]);
    } catch (error) {
      console.warn("Fichier du dossier commun non lu", name, error);
    }
  }
  return count;
}
