/** Accès à l'appli pour les tests automatiques (tests/smoke.py), et depuis la console du navigateur. */
import { app } from "../../bridges/registry.js";
import { stopPlayback } from "../../bridges/common.js";
import { parseAbc } from "../../bridges/search.js";
import { getCatalogue, saveCatalogue } from "../../services/catalogue.js";
import { VERSION_CODE, VERSION_LABEL } from "../../version.js";

export function openTestAccess() {
  window.ReelMate = {
    app,
    getCatalogue,
    parseAbc,
    saveCatalogue,
    stopPlayback,
    version: { code: VERSION_CODE, label: VERSION_LABEL },
  };
}
