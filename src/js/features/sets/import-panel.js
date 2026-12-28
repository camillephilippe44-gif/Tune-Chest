/** « 📥 Importer » : des suites ou des chansons d'un fichier reçu, ou une suite d'un autre profil. */
import { countSets, getSongs, notify } from "../../bridges/common.js";
import { importReceived } from "../../bridges/sets.js";
import { openProfileCopy } from "./other-profile.js";

export function fillImport({ showImport, importPanel, file, copyFromProfile }) {
  const setOpen = (isOpen) => {
    importPanel.hidden = !isOpen;
    showImport.textContent = `📥 Importer une suite ou des chansons ${isOpen ? "▴" : "▾"}`;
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
    notify("Ce fichier ne contient ni suite ni chanson ReelMate.");
    return;
  }
  const countAll = () => countSets() + getSongs().length;
  const countBefore = countAll();
  const isImported = await importReceived(received);
  if (isImported && countAll() === countBefore) notify("Tout est déjà dans ton catalogue.");
}

async function readReceived(file) {
  try {
    const received = JSON.parse(await file.text());
    const isCatalogue = Array.isArray(received?.tunes) && Array.isArray(received.sets);
    const hasContent = received?.sets?.length || received?.songs?.length;
    return isCatalogue && hasContent ? received : null;
  } catch {
    return null;
  }
}
