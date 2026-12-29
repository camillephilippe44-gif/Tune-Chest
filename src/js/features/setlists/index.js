/** Setlists de concert (onglet Setlists) et préparation du mode Live (onglet Live). */
import { provide } from "../../bridges/registry.js";
import { goToTab } from "../../bridges/common.js";
import { createPresentationTimes } from "./duration/presentation-times.js";
import { createDurationSummary } from "./duration/summary.js";
import { addNote, createItems } from "./editor.js";
import { openFullScreen } from "./full-screen.js";
import { mountListenButton } from "./listen.js";
import { showLiveScreen } from "./live-screen.js";
import { showSetlistsScreen } from "./screen.js";
import { mountPreview } from "./preview/preview.js";
import { EXPORT, openOutputDialog, PRINT } from "./print/output-dialog.js";
import { sendToApp, shareText } from "./share.js";
import { resetItems, selectSetlist } from "./state.js";
import { openReminder } from "./transition/reminder.js";

provide({
  // Appelés par js/bridges/screens.js : onglets « setlist » et « live ».
  showSetlistsScreen,
  showLiveScreen,
  // Setlists d'un groupe (js/bridges/band.js)
  setlistTools: {
    addNote,
    createDurationSummary,
    createItems,
    createPresentationTimes,
    exportPdf: (setlist) => openOutputDialog(setlist, EXPORT),
    printSetlist: (setlist) => openOutputDialog(setlist, PRINT),
    openFullScreen,
    mountListenButton,
    mountPreview,
    openReminder,
    resetItems,
    sendToApp,
    shareText,
  },
  /** Ouvre une setlist, ou la liste si `index` vaut -1. */
  openSetlist(index) {
    selectSetlist(index);
    goToTab("setlist");
  },
});
