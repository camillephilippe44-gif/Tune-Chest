/** Stylet des partitions : couleur, épaisseur (gardées sur l'appareil) et gomme. */
import { INK_COLORS } from "../../shared/ink/known-pen.js";
import { readSetting, writeSetting } from "../../shared/storage.js";

const KEY = "sessioncat_ink";
export const DEFAULT_WIDTH = 4;

const { c: savedColor, w: savedWidth } = readSetting(KEY, {});
export const pen = {
  color: savedColor || INK_COLORS[0],
  width: savedWidth || DEFAULT_WIDTH,
  isErasing: false,
};

export function changePen(change) {
  Object.assign(pen, change);
  writeSetting(KEY, { c: pen.color, w: pen.width });
}
