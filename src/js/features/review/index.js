/** Révision espacée : écran « Séance du jour » et bandeau de l'onglet « À apprendre ». */
import { provide } from "../../bridges/registry.js";
import { showReviewBanner } from "./banner.js";
import { getTodayProgress } from "./session.js";
import { showReviewScreen } from "./screen.js";

// Appelés par js/bridges/screens.js : onglets « rev » et « learn ».
provide({ showReviewScreen, showReviewBanner });
// js/bridges/learn-space.js
provide({ getTodayProgress });
