/**
 * Avancement des reconnaissances, par enregistrement :
 * `{ st: état, p: part faite, segs, w: fenêtres, items: pistes, ok: vérifié, small: sans la base }`.
 */
import { readStored, writeStored } from "../../../bridges/common.js";
import { readSettingText, writeSettingText } from "../../../shared/storage.js";

const STORAGE_NAME = "_scan";
const AUTO_KEY = "tc_scan";
export const RUNNING = "run";
export const PAUSED = "pause";
export const DONE = "done";
export const FAILED = "err";

/** Reconnaître les morceaux dès la fin de l'enregistrement : oui, sauf réglage contraire. */
export const isAutomaticScanOn = () => readSettingText(AUTO_KEY) !== "0";
export const enableAutomaticScan = (isOn) => writeSettingText(AUTO_KEY, isOn ? "1" : "0");

const readScans = () => readStored(STORAGE_NAME) || {};
export const getScan = (id) => readScans()[id] || null;
export const saveScan = (id, scan) => writeStored(STORAGE_NAME, { ...readScans(), [id]: scan });
export function forgetScan(id) {
  const { [id]: forgotten, ...others } = readScans();
  if (forgotten) writeStored(STORAGE_NAME, others);
}
/** La personne a vérifié les morceaux proposés. */
export const markReviewed = (id) => saveScan(id, { ...getScan(id), ok: 1 });
