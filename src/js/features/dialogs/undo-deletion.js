/** Suppressions dans le catalogue : faites sans question, avec un bandeau pour les annuler. */
import { findTopWindow, isTyping } from "../../shared/keyboard.js";
import {
  getActiveTab,
  getData,
  openTab,
  readStored,
  saveData,
  stopPlayback,
  toast,
  writeStored,
} from "../../shared/legacy.js";
import { captureDeleted, forgetDeleted } from "../../shared/legacy-trash.js";
import { describeDeletion } from "./questions.js";
import { showUndoBar } from "./undo-bar.js";

/** Nombre de suppressions depuis la dernière synchro (js/features/device-sync/base.js). */
const DELETED_COUNT = "_deln";
/** Le temps que l'écran supprime et enregistre, juste après avoir reçu la réponse. */
const DELETION_DELAY_MS = 40;
const MAX_WINDOWS = 6;
const WITH_OWN_UNDO = ".grid-editor, .score-editor";

let undoLast = null;

/** À appeler juste avant la suppression. */
export function prepareUndo(question) {
  const before = JSON.stringify(getData());
  const deletedCount = readStored(DELETED_COUNT);
  setTimeout(() => offerUndo(question, before, deletedCount), DELETION_DELAY_MS);
}

function offerUndo(question, before, deletedCount) {
  const trashed = captureDeleted(JSON.parse(before));
  const { title, name } = describeDeletion(question);
  const undo = showUndoBar({
    icon: "🗑",
    title,
    detail: name,
    onUndo() {
      undoLast = null;
      restoreCatalogue(JSON.parse(before), deletedCount, trashed);
    },
    onExpire() {
      undoLast = null;
    },
  });
  undoLast = undo;
}

function restoreCatalogue(before, deletedCount, trashed) {
  stopPlayback();
  closeWindows();
  if (trashed.length) forgetDeleted(trashed);
  const data = getData();
  for (const name of Object.keys(data)) delete data[name];
  Object.assign(data, before);
  writeStored(DELETED_COUNT, deletedCount || 0);
  saveData();
  openTab(getActiveTab());
  toast("↩️ Suppression annulée", "");
}

/** Une fenêtre ouverte montrerait encore ce qui était là avant l'annulation. */
function closeWindows() {
  for (let count = 0; count < MAX_WINDOWS; count++) {
    const window = findTopWindow();
    if (!window) return;
    window.querySelector('[aria-label="Fermer"]')?.click();
    window.remove();
  }
}

export function mountUndoShortcut() {
  document.addEventListener("keydown", (event) => {
    const isUndo =
      (event.metaKey || event.ctrlKey) && !event.shiftKey && event.key.toLowerCase() === "z";
    if (!isUndo || !undoLast || isTyping(event)) return;
    if (document.querySelector(WITH_OWN_UNDO)) return;
    event.preventDefault();
    undoLast();
  });
}
