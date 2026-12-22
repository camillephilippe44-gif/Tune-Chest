/** Setlists de concert (onglet Setlists) et préparation du mode Live (onglet Live). */
import { exposeToLegacy, goToTab } from "../../shared/legacy.js";
import { showLiveScreen } from "./live-screen.js";
import { showSetlistsScreen } from "./screen.js";
import { selectSetlist } from "./state.js";

exposeToLegacy({
  // Appelés par show() (js/legacy/07-catalogue.js) : onglets « setlist » et « live ».
  vSetlist: showSetlistsScreen,
  vLive: showLiveScreen,
  /** Ouvre une setlist, ou la liste si `index` vaut -1. */
  openSetlist(index) {
    selectSetlist(index);
    goToTab("setlist");
  },
});
