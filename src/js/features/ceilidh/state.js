/** Où l'on en est : la liste des programmes, un programme, ou un de ses sets. */
import { listPrograms } from "./model/programs.js";

export const NONE = -1;

/**
 * Des numéros plutôt que les objets : la synchro peut remplacer tout le catalogue.
 * `includesOthers` : remplir aussi avec les morceaux qui ne sont pas marqués « céilí ».
 */
export const state = { program: NONE, set: NONE, includesOthers: false };

export const getOpenProgram = () => listPrograms()[state.program];
export const getOpenSet = () => getOpenProgram()?.sets[state.set];

export function openProgram(index) {
  Object.assign(state, { program: index, set: NONE });
}
