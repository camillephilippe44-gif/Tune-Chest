/** Passer de ReelMate à Band ou Teach, et retour : même compte, mêmes données sur l'appareil. */
import { getAppPath } from "../../shared/apps.js";
import { canOpenApp } from "./access.js";
import { state } from "./state.js";
import { findSpace } from "./tabs.js";

/** Lu au démarrage de l'autre appli (features/startup/). */
export function openApp(app, tab = "") {
  location.assign(getAppPath(app) + (tab && `#tab=${tab}`));
}

/** L'autre appli à laquelle cet onglet appartient, si la personne y a droit. */
export function findOtherApp(tab) {
  const app = findSpace(tab, state.space);
  return app && app !== state.space && canOpenApp(app) ? app : null;
}
