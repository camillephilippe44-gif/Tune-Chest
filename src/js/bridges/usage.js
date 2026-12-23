/** Statistiques d'usage, anonymes (js/features/admin/usage.js). */
import { app } from "./registry.js";
export const countUse = (name) => app.countUse(name);
/** Envoie les erreurs en attente (features/admin/errors-queue.js). */
export const sendErrors = () => app.sendErrors();
