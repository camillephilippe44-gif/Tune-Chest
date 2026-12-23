/** Ce que l'on cherche : tout, un morceau, un artiste ou un disque. Gardé d'une fois sur l'autre. */
import { readSettingText, writeSettingText } from "../../shared/storage.js";

const STORAGE_KEY = "tc_ssc";
const PLACEHOLDERS = {
  t: "Titre du morceau",
  a: "Nom de l’artiste ou du groupe",
  d: "Titre du disque",
};

let kind = readSettingText(STORAGE_KEY) || "";

export const getSearchKind = () => kind;
export const getPlaceholder = () => PLACEHOLDERS[kind] || "Morceau, artiste ou disque";
/** Les filtres (rythme, tonalité…) ne concernent que les morceaux. */
export const canFilter = () => kind !== "a" && kind !== "d";

export function setSearchKind(newKind) {
  kind = newKind;
  writeSettingText(STORAGE_KEY, kind);
}
