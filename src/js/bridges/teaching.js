/** Les deux côtés de ReelMate Teach (js/features/teach/side.js), pour la navigation et la communauté. */
import { TEACHING } from "../shared/apps.js";
import { LEARN } from "../shared/teaching-sides.js";
import { getSpace } from "./common.js";
import { app } from "./registry.js";

const isInTeach = () => getSpace() === TEACHING;
/** Vrai dans Teach, du côté « J'apprends ». */
export const isLearning = () => isInTeach() && app.teachingSides.get() === LEARN;
export const getTeachingSide = () => app.teachingSides.get();
export const listTeachingSides = () => (isInTeach() ? app.teachingSides.list() : []);
export const chooseTeachingSide = (side) => app.teachingSides.choose(side);
