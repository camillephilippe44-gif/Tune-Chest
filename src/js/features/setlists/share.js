/** Sorties d'une setlist : texte, envoi dans l'appli, PDF. */
import { askText, findTune, notify } from "../../shared/legacy.js";
import {
  describeEvent,
  describeItems,
  getItemSet,
  getSetUid,
  packSetlist,
  toPlainText,
} from "../../shared/legacy-setlists.js";
import { openShareWindow } from "../../shared/legacy-sharing.js";
import { SET, TUNE } from "./items.js";
import { createSetlistPdf } from "./pdf.js";

const DOWNLOAD_DELAY_MS = 4000;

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

export async function exportPdf(setlist) {
  const safeName = setlist.name.replace(/[^\p{L}\p{N} ._-]/gu, "").trim() || "Setlist";
  const bytes = createSetlistPdf({
    name: setlist.name,
    event: describeEvent(setlist),
    lines: describeItems(setlist),
  });
  const file = new File([bytes], `${safeName}.pdf`, { type: "application/pdf" });
  if (await tryToShare({ files: [file] })) return;
  download(file);
  notify(`PDF créé : ${file.name}`);
}

function download(file) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  document.body.append(link);
  link.click();
  setTimeout(() => {
    link.remove();
    URL.revokeObjectURL(link.href);
  }, DOWNLOAD_DELAY_MS);
}
