/** Écran Stockage : la place prise par les sons et les vidéos, et de quoi faire le ménage. */
import { provide } from "../../bridges/registry.js";
import { showStorageScreen } from "./screen.js";

// Onglet « sto » (js/bridges/screens.js), ouvert depuis les réglages.
provide({ showStorageScreen });
