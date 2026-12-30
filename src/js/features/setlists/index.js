/** Setlists de concert (onglet Setlists) et préparation du mode Live (onglet Live). */
import { provide } from "../../bridges/registry.js";
import { goToTab } from "../../bridges/common.js";
import { createPresentationTimes } from "./duration/presentation-times.js";
import { createDurationSummary } from "./duration/summary.js";
import { addNote, createItems } from "./editor.js";
import { openSetlistExport } from "./export-menu.js";
import { openFullScreen } from "./full-screen.js";
import { mountListenButton } from "./listen.js";
import { showLiveScreen } from "./live-screen.js";
import { showSetlistsScreen } from "./screen.js";
import { mountPreview } from "./preview/preview.js";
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
    openExport: openSetlistExport,
    openFullScreen,
    mountListenButton,
    mountPreview,
    openReminder,
    resetItems,
  },
  /** Ouvre une setlist, ou la liste si `index` vaut -1. */
  openSetlist(index) {
    selectSetlist(index);
    goToTab("setlist");
  },
});
