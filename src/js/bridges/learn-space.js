/** Ce que l'écran Apprendre (js/features/learn-space/) demande aux autres. */
import { app } from "./registry.js";

/** `{ dueCount, doneCount }` : morceaux à réviser aujourd'hui, et déjà faits. */
export const getTodayProgress = () => app.getTodayProgress();
/** Devoirs à faire, dans mes cours. */
export const countMyHomework = () => app.countMyHomework();
export { isLearning } from "./teaching.js";
export { addBandChoice } from "./band-choice.js";
export { matchesQuery, openTraining } from "./tune.js";
