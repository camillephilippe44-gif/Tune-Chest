/** Révision espacée : écran « Séance du jour » et bandeau de l'onglet « À apprendre ». */
import { provide } from "../../bridges/registry.js";
import { showReviewBanner } from "./banner.js";
import { showReviewScreen } from "./screen.js";

// Appelés par js/bridges/screens.js : onglets « rev » et « learn ».
provide({ showReviewScreen, showReviewBanner });
