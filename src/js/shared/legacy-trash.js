/** Pont vers la corbeille (js/features/trash/). */
/* global Trash */

/** Garde ce qui a disparu du catalogue depuis `before`. Rend les numéros des entrées ajoutées. */
export const captureDeleted = (before) => Trash.captureDeleted(before);
export const forgetDeleted = (ids) => Trash.forget(ids);
