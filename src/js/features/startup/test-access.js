/** Accès aux données pour les tests automatiques (tests/smoke.py). */
import { getCatalogue, saveCatalogue } from "../../services/catalogue.js";
import { parseAbc } from "../../shared/legacy-search.js";
import { exposeToLegacy, stopPlayback } from "../../shared/legacy.js";
import { VERSION_CODE, VERSION_LABEL } from "../../version.js";

export function openTestAccess() {
  exposeToLegacy({
    APPV: VERSION_CODE,
    APPL: VERSION_LABEL,
    S: getCatalogue(),
    parse: parseAbc,
    save: saveCatalogue,
    stopA: stopPlayback,
  });
}
