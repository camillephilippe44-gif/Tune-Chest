/** Où l'on en est : la liste des programmes, un programme, ou un de ses sets. */
import { readSettingText, writeSettingText } from "../../shared/storage.js";
import { listPrograms } from "./model/programs.js";

export const NONE = -1;

/**
 * Des numéros plutôt que les objets : la synchro peut remplacer tout le catalogue.
 * `includesOthers` : remplir aussi avec les morceaux qui ne sont pas marqués « céilí » ;
 * `showsPast` : anciens céilís dépliés.
 */
export const state = {
  program: NONE,
  set: NONE,
  includesOthers: false,
  showsRepertoire: false,
  showsPast: false,
};

/** Groupe dont on montre les programmes, gardé sur l'appareil ; vide pour tous. */
const GROUP_KEY = "tc_klg";
export const getShownGroup = () => readSettingText(GROUP_KEY) || "";
export const showGroup = (name) => writeSettingText(GROUP_KEY, name);

/** Répertoire de groupe montré (`listRepertoires`), gardé sur l'appareil ; vide pour le mien. */
const REPERTOIRE_KEY = "tc_klr";
export const getShownRepertoire = () => readSettingText(REPERTOIRE_KEY) || "";
export const showRepertoire = (key) => writeSettingText(REPERTOIRE_KEY, key);

export const getOpenProgram = () => listPrograms()[state.program];
export const getOpenSet = () => getOpenProgram()?.sets[state.set];

export function openProgram(index) {
  Object.assign(state, { program: index, set: NONE });
}
