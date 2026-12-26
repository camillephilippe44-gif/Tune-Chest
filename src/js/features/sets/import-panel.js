/** « 📥 Importer une suite » : depuis un fichier reçu, ou un autre profil de l'appareil. */
import { countSets, notify } from "../../bridges/common.js";
import { importReceived } from "../../bridges/sets.js";
import { openProfileCopy } from "./other-profile.js";

export function fillImport({ showImport, importPanel, file, copyFromProfile }) {
  const setOpen = (isOpen) => {
    importPanel.hidden = !isOpen;
    showImport.textContent = `📥 Importer une suite ${isOpen ? "▴" : "▾"}`;
  };
  setOpen(false);
  showImport.addEventListener("click", () => setOpen(importPanel.hidden));
  file.addEventListener("change", () => importFile(file));
  copyFromProfile.addEventListener("click", openProfileCopy);
}

async function importFile(input) {
  const [file] = input.files;
  if (!file) return;
  const received = await readReceived(file);
  input.value = "";
  if (!received) {
    notify("Ce fichier n’est pas une suite ReelMate.");
    return;
  }
  const countBefore = countSets();
  const isImported = await importReceived(received);
  if (isImported && countSets() === countBefore) notify("Cette suite est déjà dans ton catalogue.");
}

async function readReceived(file) {
  try {
    const received = JSON.parse(await file.text());
    const isSet = Array.isArray(received?.tunes) && Array.isArray(received.sets);
    return isSet && received.sets.length ? received : null;
  } catch {
    return null;
  }
}
