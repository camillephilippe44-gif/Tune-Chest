/** Sorties d'une setlist : texte, envoi dans l'appli, fichier PDF. */
import { askText, findTune, notify } from "../../bridges/common.js";
import { getItemSet, getSetUid, packSetlist, toPlainText } from "../../bridges/setlists.js";
import { openShareWindow } from "../../bridges/sharing.js";
import { download } from "../../shared/save-file.js";
import { SET, TUNE } from "./items.js";

export async function shareText(setlist) {
  const text = toPlainText(setlist);
  if (await tryToShare({ title: setlist.name, text })) return;
  try {
    await navigator.clipboard.writeText(text);
    notify("Setlist copiée dans le presse-papiers.");
  } catch {
    await askText("Copie la setlist :", text);
  }
}

/** Fenêtre de partage de l'appareil. Rend `true` si elle s'est ouverte, même annulée. */
async function tryToShare(content) {
  if (!navigator.share || (content.files && !navigator.canShare?.(content))) return false;
  try {
    await navigator.share(content);
    return true;
  } catch (error) {
    return error?.name === "AbortError";
  }
}

/** Envoie la setlist à un autre musicien, avec ses suites et ses morceaux. */
export function sendToApp(setlist) {
  if (!setlist.items.length) {
    notify("Setlist vide.");
    return;
  }
  const allSets = setlist.items.filter((item) => item.k === SET).map(getItemSet);
  const sets = [...new Set(allSets.filter(Boolean))];
  sets.forEach(getSetUid);
  const singleTunes = setlist.items.filter((item) => item.k === TUNE).map((item) => item.tid);
  const tuneIds = [...sets.flatMap((set) => set.ids), ...singleTunes].map(String);
  const tunes = [...new Set(tuneIds)].map(findTune).filter(Boolean);
  openShareWindow({ tunes, sets, label: setlist.name, setlist: packSetlist(setlist) });
}

/** Partage un fichier PDF, ou le télécharge si l'appareil ne sait pas le partager. */
export async function sharePdf(name, bytes) {
  const safeName = name.replace(/[^\p{L}\p{N} ._-]/gu, "").trim() || "Setlist";
  const file = new File([bytes], `${safeName}.pdf`, { type: "application/pdf" });
  if (await tryToShare({ files: [file] })) return;
  download(file);
  notify(`PDF créé : ${file.name}`);
}
