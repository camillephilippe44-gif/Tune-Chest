/** Ce que l'on cherche : tout, un morceau, un artiste ou un disque. Gardé d'une fois sur l'autre. */
import { exposeToLegacy } from "../../shared/legacy.js";

const STORAGE_KEY = "tc_ssc";
const PLACEHOLDERS = {
  t: "Titre du morceau",
  a: "Nom de l’artiste ou du groupe",
  d: "Titre du disque",
};

let kind = "";
try {
  kind = localStorage.getItem(STORAGE_KEY) || "";
} catch {
  // Stockage bloqué : on cherche partout.
}
publishKind();

export const getSearchKind = () => kind;
export const getPlaceholder = () => PLACEHOLDERS[kind] || "Morceau, artiste ou disque";
/** Les filtres (rythme, tonalité…) ne concernent que les morceaux. */
export const canFilter = () => kind !== "a" && kind !== "d";

export function setSearchKind(newKind) {
  kind = newKind;
  publishKind();
  try {
    localStorage.setItem(STORAGE_KEY, kind);
  } catch (error) {
    console.warn("Stockage plein", error);
  }
}

/** La recherche (js/legacy/08 et 09) lit encore ce choix sous son ancien nom. */
function publishKind() {
  exposeToLegacy({ SSC: kind });
}
