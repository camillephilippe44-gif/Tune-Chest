/** Révision espacée : écran « Séance du jour » et bandeau de l'onglet « À apprendre ». */
import { exposeToLegacy } from "../../shared/legacy.js";
import { showReviewBanner } from "./banner.js";
import { showReviewScreen } from "./screen.js";

// Appelés par show() (js/legacy/07-catalogue.js) : onglets « rev » et « learn ».
exposeToLegacy({ vRev: showReviewScreen, showReviewBanner });
