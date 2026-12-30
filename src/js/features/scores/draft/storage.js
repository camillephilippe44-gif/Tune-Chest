/** Partition en cours d'écriture, gardée sur l'appareil jusqu'à ce qu'elle soit enregistrée. */
import { readSetting, removeSetting, writeSetting } from "../../../shared/storage.js";

const KEY = "sessioncat_draft";

/** `{ k: "tune" | "new" | "rec" | "song" | "free", tid: morceau ou chanson, title, abc, ts: date }` */
export const readDraft = () => readSetting(KEY, null);
export const saveDraft = (draft) => writeSetting(KEY, draft);
export const deleteDraft = () => removeSetting(KEY);
