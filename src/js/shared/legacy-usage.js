/** Pont vers les statistiques d'usage, anonymes (features/admin/usage.js). */
export const countUse = (name) => window.useTick(name);
/** Envoie les erreurs en attente (features/admin/errors-queue.js). */
export const sendErrors = () => window.errFlush();
