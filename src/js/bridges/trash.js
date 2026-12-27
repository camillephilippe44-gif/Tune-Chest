/** Corbeille (js/features/trash/). */
import { app } from "./registry.js";

/** Garde ce qui a disparu du catalogue depuis `before`. Promet les numéros des entrées ajoutées. */
export const captureDeleted = (before) => app.trash.captureDeleted(before);
export const forgetDeleted = (ids) => app.trash.forget(ids);
