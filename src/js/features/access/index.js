/** Page d'accès à Band et Teach, et annonce de ces applis à qui avait leur espace dans ReelMate. */
import { provide } from "../../bridges/registry.js";
import { announceMove } from "./moved.js";
import { refresh, showScreen } from "./screen.js";

/** Laisse le serveur dire à quelles applis la personne a droit. */
const ANNOUNCEMENT_DELAY_MS = 4000;

provide({ access: { showScreen, refresh } });
setTimeout(announceMove, ANNOUNCEMENT_DELAY_MS);
