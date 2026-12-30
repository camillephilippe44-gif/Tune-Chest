/** Côté affiché : « J'enseigne » ou « J'apprends ». Rien à régler, les fiches le disent. */
import { canTeach } from "../../bridges/common.js";
import { isTester } from "../../bridges/roles.js";
import { findSide, LEARN, listSides } from "../../shared/teaching-sides.js";
import { closeSheet, getSheets, isTeacherOf, normalizeSheet } from "./store.js";

const STORAGE_KEY = "tc_tsd";

const readSheets = () => ({
  hasTaught: getSheets().some(isTeacherOf),
  hasAttended: getSheets().some((sheet) => !isTeacherOf(sheet)),
});
export const listMySides = () =>
  listSides({ canTeach: canTeach(), isTester: isTester(), ...readSheets() });
export const getSide = () =>
  findSide(listMySides(), localStorage.getItem(STORAGE_KEY), readSheets());

export function chooseSide(side) {
  closeSheet();
  try {
    localStorage.setItem(STORAGE_KEY, side);
  } catch (error) {
    console.warn("Côté non retenu", error);
  }
}

export const isLearning = () => getSide() === LEARN;
export const isOnShownSide = (sheet) => isTeacherOf(sheet) !== isLearning();

/** Fiches du côté affiché, avec leur position dans la liste : `[{ sheet, index }]`. */
export const listShownSheets = () =>
  getSheets()
    .map((sheet, index) => ({ sheet: normalizeSheet(sheet), index }))
    .filter(({ sheet }) => isOnShownSide(sheet));
