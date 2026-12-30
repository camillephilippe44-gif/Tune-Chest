/** Sorties d'une setlist : texte, envoi dans l'appli, fichier PDF. */
import { askText, findTune, notify } from "../../bridges/common.js";
import { getItemSet, getSetUid, packSetlist, toPlainText } from "../../bridges/setlists.js";
import { openShareWindow } from "../../bridges/sharing.js";
import { tryToShare } from "../../shared/print/share-file.js";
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
