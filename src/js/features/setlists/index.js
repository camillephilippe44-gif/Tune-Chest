/** Setlists de concert (onglet Setlists) et préparation du mode Live (onglet Live). */
import { provide } from "../../bridges/registry.js";
import { goToTab } from "../../bridges/common.js";
import { showLiveScreen } from "./live-screen.js";
import { showSetlistsScreen } from "./screen.js";
import { selectSetlist } from "./state.js";

provide({
  // Appelés par js/bridges/screens.js : onglets « setlist » et « live ».
  showSetlistsScreen,
  showLiveScreen,
  /** Ouvre une setlist, ou la liste si `index` vaut -1. */
  openSetlist(index) {
    selectSetlist(index);
    goToTab("setlist");
  },
});
