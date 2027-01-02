/** Outil « Vérifier les doublons » des réglages. */
import { provide } from "../../bridges/registry.js";
import { openDuplicates } from "./dialog.js";

// Appelé par js/features/settings/menu.js.
provide({ duplicates: { open: openDuplicates } });
