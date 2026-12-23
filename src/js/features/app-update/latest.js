/** Dernière version publiée, lue sur le site. */
import { readLabel, readVersion } from "../../shared/app-version.js";
import { getInstalledLabels } from "../../bridges/common.js";
import { getVersionLabel } from "./version-label.js";

/** Code → numéro affiché de la dernière version vue sur le site. */
const seen = {};

/** Code de la dernière version publiée ; vide hors ligne. */
export async function fetchLatestVersion() {
  try {
    const answer = await fetch(`index.html?c=${Date.now()}`, { cache: "no-store" });
    const page = await answer.text();
    const code = readVersion(page);
    if (code) seen[code] = readLabel(page);
    return code;
  } catch {
    return "";
  }
}

export const describeVersion = (code) =>
  getVersionLabel(code, { ...seen, ...getInstalledLabels() });
